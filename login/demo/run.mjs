// One node and two sites on this computer. Open http://red.localhost:4001 and http://blue.localhost:4002.
import { randomBytes } from 'node:crypto';
import { createLoginNode } from '../node.mjs';
import { createDemoSite } from './site.mjs';

export async function startDemo({ dataDir, port = 4000 }) {
  const issuer = `http://localhost:${port}`;
  const sites = ['Red', 'Blue'].map((name, i) => ({
    name: `${name} site`, clientId: `${name.toLowerCase()}-site`, clientSecret: randomBytes(32).toString('base64url'),
    origin: `http://${name.toLowerCase()}.localhost:${port + 1 + i}`,
  }));
  const node = createLoginNode({ issuer, dataDir, clients: sites.map((s) => ({
    client_id: s.clientId, client_secret: s.clientSecret, client_name: s.name, redirect_uris: [`${s.origin}/callback`],
  })) });
  const servers = [node, ...await Promise.all(sites.map((s) => createDemoSite({ ...s, issuer })))];
  await Promise.all(servers.map((s, i) => new Promise((done, fail) => { s.once('error', fail); s.listen(port + i, done); })));
  return { issuer, sites, close: () => Promise.all(servers.map((s) => new Promise((done) => { s.close(done); s.closeAllConnections(); }))) };
}

if (process.argv[1] === import.meta.filename) {
  const { issuer, sites } = await startDemo({ dataDir: process.env.DATA_DIR ?? './data' });
  console.log(`Node ${issuer}\n${sites.map((s) => `${s.name} ${s.origin}`).join('\n')}`);
}
