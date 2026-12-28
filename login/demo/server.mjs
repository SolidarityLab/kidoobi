// One demo site on its own, for a public test. See demo/site.mjs.
import { createDemoSite } from './site.mjs';

const { NAME, ORIGIN, ISSUER, CLIENT_ID, CLIENT_SECRET, PORT = '8091' } = process.env;
for (const [key, value] of Object.entries({ NAME, ORIGIN, ISSUER, CLIENT_ID, CLIENT_SECRET })) {
  if (!value) throw new Error(`Set ${key}`);
}
const server = await createDemoSite({ name: NAME, origin: ORIGIN, issuer: ISSUER, clientId: CLIENT_ID, clientSecret: CLIENT_SECRET });
server.listen(Number(PORT), () => console.log(`${NAME} ${ORIGIN} on port ${PORT}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
