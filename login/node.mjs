// A Levro login node: an OpenID Connect provider whose only way in is a passkey.
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import Provider, { interactionPolicy } from 'oidc-provider';
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { loadSecrets, memoryAdapter, openStore } from './store.mjs';
import { errorPage, loginPage } from './page.mjs';

const FIVE_MINUTES = 300;
const asset = (path, type) => ({ type, body: readFileSync(new URL(path, import.meta.url)) });
const ASSETS = {
  '/assets/login.js': asset('./assets/login.js', 'text/javascript'),
  '/assets/login.css': asset('./assets/login.css', 'text/css'),
  '/assets/webauthn.js': asset('./node_modules/@simplewebauthn/browser/dist/bundle/index.umd.min.js', 'text/javascript'),
};

class Refused extends Error {
  constructor(code, status = 400) { super(code); this.status = status; }
}

export function createLoginNode({ issuer, dataDir, clients }) {
  const origin = new URL(issuer).origin;
  if (issuer !== origin) throw new Error('ISSUER must be a bare origin, for example https://id.example.org');
  const secure = origin.startsWith('https:');
  const rpID = new URL(origin).hostname;
  const store = openStore(dataDir);
  const secrets = loadSecrets(dataDir);

  // Every login asks for the finger again: a session left open at the node never signs anyone in.
  const policy = interactionPolicy.base();
  policy.get('login').checks.add(new interactionPolicy.Check('fresh_passkey', 'passkey required',
    (ctx) => !ctx.oidc.result?.login));

  const provider = new Provider(origin, {
    adapter: memoryAdapter(),
    clients: clients.map((c) => ({
      ...c, subject_type: 'pairwise', response_types: ['code'], grant_types: ['authorization_code'],
    })),
    jwks: secrets.jwks,
    cookies: { keys: secrets.cookieKeys },
    subjectTypes: ['pairwise'],
    responseTypes: ['code'],
    scopes: ['openid'],
    claims: { openid: ['sub'] },
    pkce: { required: () => true },
    // Two sites get unrelated numbers for the same person and cannot compare their lists.
    pairwiseIdentifier: (ctx, account, client) =>
      createHmac('sha256', secrets.pairwiseSalt).update(`${client.sectorIdentifier}\0${account}`).digest('base64url'),
    findAccount: (ctx, id) => (store.hasAccount(id) ? { accountId: id, claims: () => ({ sub: id }) } : undefined),
    // Nothing but the number is ever released, so there is no consent to ask for.
    loadExistingGrant: async (ctx) => {
      const grant = new ctx.oidc.provider.Grant({
        clientId: ctx.oidc.client.clientId, accountId: ctx.oidc.session.accountId,
      });
      grant.addOIDCScope('openid');
      await grant.save();
      return grant;
    },
    interactions: { policy, url: (ctx, interaction) => `/interaction/${interaction.uid}` },
    features: { devInteractions: { enabled: false }, rpInitiatedLogout: { enabled: false } },
    ttl: {
      Interaction: FIVE_MINUTES, Session: FIVE_MINUTES, Grant: FIVE_MINUTES,
      AuthorizationCode: 60, AccessToken: FIVE_MINUTES, IdToken: FIVE_MINUTES,
    },
    renderError: (ctx, out) => { ctx.type = 'html'; ctx.body = errorPage(ctx.get('accept-language'), out.error); },
  });
  provider.proxy = secure; // behind Caddy, which terminates TLS
  provider.on('server_error', (ctx, err) => console.error('server_error', err));

  // One open WebAuthn challenge per login, used once.
  const challenges = new Map();
  setInterval(() => {
    for (const [uid, c] of challenges) if (c.expires < Date.now()) challenges.delete(uid);
  }, 60_000).unref();
  const remember = (uid, purpose, options, extra) => {
    challenges.set(uid, { purpose, challenge: options.challenge, expires: Date.now() + FIVE_MINUTES * 1000, ...extra });
    return options;
  };
  const take = (uid, purpose) => {
    const c = challenges.get(uid);
    challenges.delete(uid);
    if (!c || c.purpose !== purpose || c.expires < Date.now()) throw new Refused('expired');
    return c;
  };

  const steps = {
    'login/options': async (uid) => remember(uid, 'login', await generateAuthenticationOptions({
      rpID, userVerification: 'required',
    })),
    'login/verify': async (uid, body, finish) => {
      const { challenge } = take(uid, 'login');
      const key = store.passkey(String(body.response?.id));
      if (!key) throw new Refused('unknown_key');
      const { verified, authenticationInfo } = await verifyAuthenticationResponse({
        response: body.response, expectedChallenge: challenge, expectedOrigin: origin, expectedRPID: rpID,
        credential: key, requireUserVerification: true,
      });
      if (!verified) throw new Refused('not_verified');
      store.setCounter(key.id, authenticationInfo.newCounter);
      return { next: await finish(key.account) };
    },
    'register/options': async (uid, body) => {
      const recoveryCode = body.recoveryCode ? String(body.recoveryCode) : undefined;
      if (recoveryCode && !store.accountByRecovery(recoveryCode)) throw new Refused('unknown_code');
      const label = `Levro ${new Date().toISOString().slice(0, 10)}`;
      return remember(uid, 'register', await generateRegistrationOptions({
        rpName: 'Levro', rpID, userName: label, userDisplayName: label, userID: randomBytes(32),
        attestationType: 'none',
        authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
      }), { recoveryCode });
    },
    'register/verify': async (uid, body, finish) => {
      const { challenge, recoveryCode } = take(uid, 'register');
      const { verified, registrationInfo } = await verifyRegistrationResponse({
        response: body.response, expectedChallenge: challenge, expectedOrigin: origin, expectedRPID: rpID,
        requireUserVerification: true,
      });
      if (!verified) throw new Refused('not_verified');
      const passkey = registrationInfo.credential;
      const made = recoveryCode ? store.recover(recoveryCode, passkey) : store.createAccount(passkey);
      if (!made) throw new Refused('unknown_code');
      return { recoveryCode: made.recoveryCode, next: await finish(made.account) };
    },
  };

  const oidc = provider.callback();
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, origin);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    const send = (status, type, body) => {
      res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
      res.end(body);
    };
    const json = (status, value) => send(status, 'application/json', JSON.stringify(value));
    try {
      if (pathname === '/health') return json(200, { ok: true });
      if (ASSETS[pathname]) return send(200, ASSETS[pathname].type, ASSETS[pathname].body);

      const m = pathname.match(/^\/interaction\/([\w-]+)(?:\/([\w/]+))?$/);
      if (!m) return oidc(req, res);

      res.setHeader('Content-Security-Policy',
        "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
      const [, uid, step] = m;
      const interaction = await provider.interactionDetails(req, res).catch(() => undefined);
      if (interaction?.uid !== uid) {
        if (step) throw new Refused('expired');
        return send(400, 'text/html', errorPage(req.headers['accept-language'], 'expired'));
      }
      const client = await provider.Client.find(interaction.params.client_id);
      if (!step && req.method === 'GET') {
        return send(200, 'text/html', loginPage(req.headers['accept-language'], {
          uid, site: client.clientName ?? client.clientId, host: new URL(interaction.params.redirect_uri).host,
        }));
      }
      if (req.method !== 'POST') throw new Refused('not_found', 404);
      if (req.headers.origin !== origin) throw new Refused('wrong_origin', 403);
      const finish = (result) => provider.interactionResult(req, res, result, { mergeWithLastSubmission: false });
      if (step === 'cancel') return json(200, { next: await finish({ error: 'access_denied' }) });
      if (!Object.hasOwn(steps, step ?? '')) throw new Refused('not_found', 404);
      const body = await readJson(req);
      return json(200, await steps[step](uid, body, (accountId) =>
        finish({ login: { accountId, remember: false, amr: ['pop', 'user'] } })));
    } catch (err) {
      // Messages of the WebAuthn library say which check failed; they carry no personal data.
      if (!(err instanceof Refused)) console.error(pathname.split('/').slice(3).join('/'), err.message);
      if (!res.headersSent) json(err.status ?? 400, { error: err instanceof Refused ? err.message : 'not_verified' });
    }
  });
  server.on('close', () => store.close());
  return server;
}

async function readJson(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 32_768) throw new Refused('too_large', 413);
  }
  try { return JSON.parse(text || '{}') ?? {}; } catch { throw new Refused('bad_json'); }
}
