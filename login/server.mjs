import { readFileSync } from 'node:fs';
import { createLoginNode } from './node.mjs';

const { ISSUER, CLIENTS_FILE, DATA_DIR = './data', PORT = '8090' } = process.env;
if (!ISSUER || !CLIENTS_FILE) throw new Error('Set ISSUER (https://id.example.org) and CLIENTS_FILE (see README.md)');
const server = createLoginNode({ issuer: ISSUER, dataDir: DATA_DIR, clients: JSON.parse(readFileSync(CLIENTS_FILE, 'utf8')) });
server.listen(Number(PORT), () => console.log(`Levro login node ${ISSUER} on port ${PORT}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
