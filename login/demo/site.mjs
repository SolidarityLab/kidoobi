// A small site with a "Login with Levro" button. Everything Levro-specific is the issuer address:
// the rest is the ordinary openid-client library.
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import * as oidc from 'openid-client';

export async function createDemoSite({ name, origin, issuer, clientId, clientSecret }) {
  const redirectUri = `${origin}/callback`;
  let config; // discovered on first use, so the site can start before the node
  const discover = async () => (config ??= await oidc.discovery(new URL(issuer), clientId, clientSecret, undefined,
    issuer.startsWith('http:') ? { execute: [oidc.allowInsecureRequests] } : undefined));
  const sessions = new Map();
  const cookie = clientId.replace(/\W/g, '_');
  const page = (body) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:15vh auto;padding:0 20px}a.levro{display:inline-block;padding:12px 20px;border-radius:10px;background:#6a35c9;color:#fff;font-weight:600;text-decoration:none}code{overflow-wrap:anywhere}</style><h1>${name}</h1>${body}</html>`;

  return createServer(async (req, res) => {
    const url = new URL(req.url, origin);
    const sid = req.headers.cookie?.match(new RegExp(`(?:^|; )${cookie}=([\\w-]+)`))?.[1];
    const html = (status, body) => { res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(page(body)); };
    const go = (to, id) => {
      const flags = `Path=/; HttpOnly; SameSite=Lax${origin.startsWith('https:') ? '; Secure' : ''}`;
      res.writeHead(303, { Location: to, ...(id && { 'Set-Cookie': `${cookie}=${id}; ${flags}` }) });
      res.end();
    };
    try {
      if (url.pathname === '/login') {
        const verifier = oidc.randomPKCECodeVerifier(), state = oidc.randomState(), nonce = oidc.randomNonce();
        const to = oidc.buildAuthorizationUrl(await discover(), {
          redirect_uri: redirectUri, scope: 'openid', state, nonce,
          code_challenge: await oidc.calculatePKCECodeChallenge(verifier), code_challenge_method: 'S256',
        });
        const id = randomBytes(24).toString('base64url');
        sessions.set(id, { verifier, state, nonce });
        return go(to.href, id);
      }
      if (url.pathname === '/callback') {
        const pending = sessions.get(sid);
        sessions.delete(sid);
        if (!pending?.state) return html(400, '<p>No login under way.</p><a href="/">Back</a>');
        if (url.searchParams.has('error')) return html(200, '<p>Login cancelled.</p><a href="/">Back</a>');
        const tokens = await oidc.authorizationCodeGrant(await discover(), url, {
          pkceCodeVerifier: pending.verifier, expectedState: pending.state, expectedNonce: pending.nonce,
        });
        const id = randomBytes(24).toString('base64url');
        sessions.set(id, { claims: tokens.claims() });
        return go('/', id);
      }
      if (url.pathname === '/logout') { sessions.delete(sid); return go('/'); }
      if (url.pathname !== '/') return html(404, '<p>Not found.</p>');
      const claims = sessions.get(sid)?.claims;
      return html(200, claims
        ? `<p>You are in. All this site knows about you:</p><p><code id="sub">${claims.sub}</code></p><p><a href="/logout">Log out</a></p>`
        : '<p><a class="levro" href="/login">Login with Levro</a></p>');
    } catch (err) {
      console.error(name, err.message);
      return html(502, '<p>Login failed.</p><a href="/">Back</a>');
    }
  });
}
