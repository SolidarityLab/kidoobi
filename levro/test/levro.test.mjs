// The built site in Chromium, as on a phone, with a virtual fingerprint reader and a camera that sees a QR code.
// Needs Playwright (a global install will do): NODE_PATH=$(npm root -g) npm test
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { strToU8, zipSync } from 'fflate';

const { chromium } = createRequire(import.meta.url)('playwright');
const dist = new URL('../dist/', import.meta.url);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const dir = mkdtempSync(join(tmpdir(), 'levro-'));
const PHONE = { viewport: { width: 390, height: 844 }, locale: 'bg-BG', acceptDownloads: true };
let server, base, browser;

before(async () => {
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname.slice(1) || 'index.html';
    try { const body = readFileSync(new URL(path, dist)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] }); res.end(body); } catch { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}/`;
  // Draw a QR code with the app itself, then use its picture as the test photo and the camera image.
  browser = await chromium.launch();
  const page = await (await browser.newContext({ ...PHONE, viewport: { width: 640, height: 900 } })).newPage();
  page.setDefaultTimeout(8000);
  await page.goto(base);
  await type(page, { title: 'Снимка', number: 'CAMERA-42', format: 'QRCode' });
  await page.click('text=Снимка');
  await page.locator('.code img').screenshot({ path: join(dir, 'code.png') });
  await page.setViewportSize({ width: 640, height: 480 });
  await page.setContent(`<body style="margin:0;background:#fff;display:grid;place-items:center;height:480px"><img width="300" src="data:image/png;base64,${readFileSync(join(dir, 'code.png')).toString('base64')}">`);
  await page.screenshot({ path: join(dir, 'camera.mjpeg'), type: 'jpeg' });
  await browser.close();
  browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${join(dir, 'camera.mjpeg')}`] });
});
after(async () => { await browser?.close(); server?.close(); rmSync(dir, { recursive: true, force: true }); });

async function phone(options = {}) {
  const context = await browser.newContext({ ...PHONE, ...options }), page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  await page.goto(base);
  await page.waitForSelector('h1');
  return page;
}
async function type(page, { title, number, format, total }) {
  await page.goto(`${base}#dobavi`);
  await page.click('text=Напиши номера');
  await page.fill('#title', title);
  if (number) await page.fill('#number', number);
  if (format) await page.selectOption('#format', format);
  if (total) await page.fill('#total', String(total));
  await page.click('button[type=submit]');
}
const tiles = (page) => page.locator('.tile strong').allTextContents();

test('a typed card is kept after a reload, counts its uses and writes them in the history', async () => {
  const page = await phone();
  await type(page, { title: 'Обяд', number: '5901234123457', format: 'EAN13', total: 2 });
  await page.waitForSelector('.tile');
  await page.reload();
  assert.deepEqual(await tiles(page), ['Обяд']);
  await page.click('text=Обяд');
  await page.waitForSelector('.code img');
  await page.click('text=Използвах едно');
  await page.waitForSelector('text=1 от 2');
  await page.click('text=Върни едно');
  await page.waitForSelector('text=2 от 2');
  await page.goto(`${base}#hronologia`);
  const log = await page.textContent('.log');
  for (const word of ['добавена', 'кодът е отворен', 'отбелязано ползване', 'върнато ползване']) assert.match(log, new RegExp(word));
  assert.doesNotMatch(log, /5901234123457/);
  assert.deepEqual(page.errors, []);
});

test('a number that cannot be that kind of code is refused before it is saved', async () => {
  const page = await phone();
  await type(page, { title: 'Грешка', number: '123ABC', format: 'EAN13' });
  await page.waitForSelector('.error:not(:empty)');
  await page.goto(`${base}#prava`);
  assert.equal(await page.locator('.tile').count(), 0);
});

test('a code is read from a photo and from the camera', async () => {
  const page = await phone();
  await page.goto(`${base}#dobavi`);
  await page.setInputFiles('#file', join(dir, 'code.png'));
  await page.waitForSelector('#number');
  assert.equal(await page.inputValue('#number'), 'CAMERA-42');
  assert.equal(await page.inputValue('#format'), 'QRCode');
  await page.goto(`${base}#dobavi`);
  await page.click('text=Сканирай');
  await page.waitForSelector('#number', { timeout: 15_000 });
  assert.equal(await page.inputValue('#number'), 'CAMERA-42');
});

test('a .pkpass file is read, and its text stays text', async () => {
  const page = await phone();
  const pass = { formatVersion: 1, description: 'd', organizationName: '<img src=x onerror=alert(1)>', expirationDate: '2099-05-01T10:00:00+03:00',
    eventTicket: { primaryFields: [{ key: 'a', label: 'seat', value: 'A12' }] }, barcodes: [{ format: 'PKBarcodeFormatAztec', message: 'T-1', messageEncoding: 'iso-8859-1' }] };
  const file = zipSync({ 'pass.json': strToU8(JSON.stringify(pass)), 'bg.lproj/pass.strings': strToU8('"d" = "Концерт";\n"seat" = "Място";'), 'signature': strToU8('x') });
  await page.goto(`${base}#dobavi`);
  await page.setInputFiles('#file', { name: 'a.pkpass', mimeType: 'application/vnd.apple.pkpass', buffer: Buffer.from(file) });
  await page.click('text=Запази');
  await page.click('text=Концерт');
  await page.waitForSelector('.code img');
  assert.match(await page.textContent('main'), /Място\s*A12/);
  assert.match(await page.textContent('main'), /<img src=x/);
  await page.goto(`${base}#dobavi`);
  await page.setInputFiles('#file', { name: 'b.pkpass', mimeType: '', buffer: Buffer.from('not a zip') });
  await page.waitForSelector('text=не е карта');
  assert.deepEqual(page.errors, []);
});

test('an institution makes a link and another phone accepts the card', async () => {
  const page = await phone({ viewport: { width: 1200, height: 900 } });
  await page.goto(`${base}#institucii`);
  await page.click('text=Направи връзка');
  await page.locator('.made img').screenshot({ path: join(dir, 'link.png') });
  const link = await page.textContent('.made output');
  const other = await phone();
  await other.goto(link);
  await other.click('text=Запази');
  await other.waitForSelector('.tile .dot');
  assert.doesNotMatch(other.url(), /pass=/);
  await other.click('.tile');
  await other.waitForSelector('text=10 от 10');
  await other.goto(`${base}#dobavi`);
  await other.setInputFiles('#file', join(dir, 'link.png')); // the QR code holds the same link
  await other.waitForSelector('#number');
  assert.equal(await other.inputValue('#number'), link);
  await other.goto(`${base}#pass=broken`);
  await other.waitForSelector('text=Няма нова карта');
});

test('the lock keeps the cards unreadable until the finger or the spare code', async () => {
  const page = await phone(), cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal',
    hasResidentKey: true, hasUserVerification: true, isUserVerified: true, hasPrf: true, automaticPresenceSimulation: true } });
  await type(page, { title: 'Тайна', number: 'SECRET' });
  await page.waitForSelector('.tile');
  await page.goto(`${base}#nastroyki`);
  await page.click('text=Заключи с отпечатък');
  const code = await page.textContent('.panel output');
  await page.click('text=Записах го');
  await page.waitForSelector('text=вече се отваря с отпечатък');
  await page.goto(base);
  await page.reload();
  await page.waitForSelector('text=Отключи');
  assert.doesNotMatch(await page.textContent('body'), /Тайна/);
  const kept = await page.evaluate(() => new Promise((r) => { const o = indexedDB.open('levro'); o.onsuccess = () => { const q = o.result.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => r(q.result); }; }));
  assert.deepEqual(kept.sort(), ['data', 'lock']);
  await page.click('text=Отключи');
  await page.waitForSelector('text=Тайна');
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified: false });
  await page.reload();
  await page.click('text=Отключи');
  await page.waitForSelector('text=Не беше потвърдено');
  await page.click('summary');
  await page.fill('#code', 'WRONG');
  await page.click('text=Отвори');
  await page.waitForSelector('text=Кодът не е верен');
  await page.fill('#code', code.toLowerCase());
  await page.click('text=Отвори');
  await page.waitForSelector('text=Тайна');
});

test('a backup opens on another phone only with its password', async () => {
  const page = await phone();
  await type(page, { title: 'Пренесена', number: 'MOVE-1' });
  await page.waitForSelector('.tile');
  await page.goto(`${base}#nastroyki`);
  await page.fill('#password', 'dulga-parola');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('text=Запази копие')]);
  const path = join(dir, 'kopie.levro');
  await download.saveAs(path);
  assert.doesNotMatch(readFileSync(path, 'utf8'), /MOVE-1/);
  const other = await phone();
  await other.goto(`${base}#nastroyki`);
  await other.fill('#password', 'greshna-parola');
  await other.setInputFiles('#restore', path);
  await other.waitForSelector('text=Провери паролата');
  await other.fill('#password', 'dulga-parola');
  await other.setInputFiles('#restore', path);
  await other.waitForSelector('text=Копието е върнато');
  await other.goto(`${base}#prava`);
  assert.deepEqual(await tiles(other), ['Пренесена']);
});

test('it opens without a network, and takes a file shared from another app', async () => {
  const page = await phone();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await type(page, { title: 'Офлайн', number: 'OFF-1' });
  await page.waitForSelector('.tile');
  await page.context().setOffline(true);
  await page.reload();
  await page.click('text=Офлайн');
  await page.waitForSelector('.code img');
  await page.evaluate(async (png) => {
    const body = new FormData();
    body.append('file', new File([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], 'c.png', { type: 'image/png' }));
    await fetch('./share', { method: 'POST', body, redirect: 'manual' });
  }, readFileSync(join(dir, 'code.png')).toString('base64'));
  await page.goto(`${base}#prieto`);
  await page.reload();
  await page.waitForSelector('#number');
  assert.equal(await page.inputValue('#number'), 'CAMERA-42');
});

test('two open windows do not overwrite each other', async () => {
  const page = await phone(), second = await page.context().newPage();
  await second.goto(base);
  await second.waitForSelector('h1');
  await type(page, { title: 'Едно', number: '1' });
  await type(second, { title: 'Две', number: '2' });
  await second.waitForSelector('text=Едно');
  await page.waitForSelector('text=Две');
});
