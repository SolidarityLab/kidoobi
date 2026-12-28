// End to end in Chromium with a virtual fingerprint reader. Needs Playwright (a global install will do).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startDemo } from '../demo/run.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dataDir = mkdtempSync(join(tmpdir(), 'levro-'));
let demo, browser, red, blue;

before(async () => {
  demo = await startDemo({ dataDir, port: 4100 });
  [red, blue] = demo.sites.map((s) => s.origin);
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); await demo?.close(); rmSync(dataDir, { recursive: true, force: true }); });

async function device({ verified = true } = {}) {
  const context = await browser.newContext({ locale: 'en-GB' });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
    protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true,
    isUserVerified: verified, automaticPresenceSimulation: true,
  } });
  return { page, context, cdp, authenticatorId };
}
const open = async (page, site) => { await page.goto(site); await page.click('a.levro'); };
const number = (page) => page.textContent('#sub');
async function register(page, site) {
  await open(page, site);
  await page.click('#register');
  const code = await page.textContent('#new-code:not(:empty)');
  await page.click('#saved');
  return { code, sub: await number(page) };
}
async function login(page, site) {
  await open(page, site);
  await page.click('#login');
  return number(page);
}

test('the same person has a stable number per site and unrelated numbers across sites', async () => {
  const { page } = await device();
  const first = await register(page, red);
  await page.click('text=Log out');
  assert.equal(await login(page, red), first.sub);
  const other = await login(page, blue);
  assert.notEqual(other, first.sub);
  const second = await register((await device()).page, red);
  assert.notEqual(second.sub, first.sub);
});

test('a second login asks for the finger again', async () => {
  const { page } = await device();
  await register(page, red);
  await open(page, blue);
  assert.match(page.url(), /\/interaction\//);
  assert.ok(await page.isVisible('#login'));
});

test('a device that does not verify the person is refused', async () => {
  const { page } = await device({ verified: false });
  await open(page, red);
  await page.click('#register');
  await page.waitForSelector('#message:not(:empty)');
  assert.ok(await page.isHidden('#save'));
});

test('the recovery code moves the account to a new phone, once, and stops the old one', async () => {
  const old = await device(), fresh = await device(), third = await device();
  const { code, sub } = await register(old.page, red);
  const recover = async (page, typed) => {
    await open(page, red);
    await page.click('#lost');
    await page.fill('#code', typed);
    await page.click('#use-code');
  };
  await recover(fresh.page, code.toUpperCase().replaceAll('-', ' '));
  assert.notEqual(await fresh.page.textContent('#new-code:not(:empty)'), code);
  await fresh.page.click('#saved');
  assert.equal(await number(fresh.page), sub);
  await recover(third.page, code);
  assert.match(await third.page.textContent('#message:not(:empty)'), /not valid/);
  await old.page.click('text=Log out');
  await open(old.page, red);
  await old.page.click('#login');
  assert.match(await old.page.textContent('#message:not(:empty)'), /does not know/);
});

test('cancel returns to the site without a login', async () => {
  const { page } = await device();
  await open(page, red);
  await page.click('#cancel');
  await page.waitForSelector('text=Login cancelled');
});

test('requests from another origin or without the login cookie are refused', async () => {
  const { page, context } = await device();
  await open(page, red);
  const url = `${page.url()}/login/options`;
  assert.equal((await context.request.post(url, { headers: { origin: red }, data: {} })).status(), 403);
  assert.equal((await fetch(url, { method: 'POST', headers: { origin: demo.issuer }, body: '{}' })).status, 400);
  assert.equal((await context.request.post(url, { headers: { origin: demo.issuer }, data: {} })).status(), 200);
});

test('the protocol refuses unknown return addresses and missing PKCE', async () => {
  const ask = async (change) => {
    const url = new URL('/auth', demo.issuer);
    url.search = new URLSearchParams({ client_id: 'red-site', response_type: 'code', scope: 'openid',
      redirect_uri: `${red}/callback`, code_challenge: 'x'.repeat(43), code_challenge_method: 'S256', ...change });
    return fetch(url, { redirect: 'manual' });
  };
  assert.match((await ask({})).headers.get('location'), /^\/interaction\/|\/interaction\//);
  const elsewhere = await ask({ redirect_uri: 'https://evil.example/callback' });
  assert.equal(elsewhere.status, 400);
  assert.equal(elsewhere.headers.get('location'), null);
  const url = new URL('/auth', demo.issuer);
  url.search = new URLSearchParams({ client_id: 'red-site', response_type: 'code', scope: 'openid', redirect_uri: `${red}/callback` });
  assert.match((await fetch(url, { redirect: 'manual' })).headers.get('location'), /error=invalid_request/);
});

test('nothing on disk says which site was entered, and no recovery code is stored', async () => {
  const { page } = await device();
  const { code, sub } = await register(page, red);
  const disk = readdirSync(dataDir).map((f) => readFileSync(join(dataDir, f), 'latin1')).join('');
  assert.ok(disk.length > 1000);
  for (const secret of ['red-site', 'red.localhost', sub, code, code.replaceAll('-', '')]) assert.ok(!disk.includes(secret), secret);
});
