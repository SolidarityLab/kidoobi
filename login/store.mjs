// What the node remembers. On disk: accounts, public keys, hashes of recovery codes, the node's own
// secrets. Never on disk: which site a person entered or when. Running logins live in memory only.
import { DatabaseSync } from 'node:sqlite';
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const b64 = (n) => randomBytes(n).toString('base64url');
const hash = (code) => createHash('sha256').update(code).digest('hex');
// Written by hand from paper, so case, spaces and dashes do not matter.
const normalise = (code) => String(code).toLowerCase().replace(/[^0-9a-f]/g, '');

export function openStore(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, 'login.db'));
  chmodSync(join(dir, 'login.db'), 0o600);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS account (id TEXT PRIMARY KEY, recovery TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS passkey (
      id TEXT PRIMARY KEY,
      account TEXT NOT NULL REFERENCES account(id) ON DELETE CASCADE,
      public_key BLOB NOT NULL, counter INTEGER NOT NULL, transports TEXT NOT NULL);
  `);

  function insertPasskey(account, k) {
    db.prepare('INSERT INTO passkey VALUES (?, ?, ?, ?, ?)')
      .run(k.id, account, k.publicKey, k.counter, JSON.stringify(k.transports ?? []));
  }
  function atomic(work) {
    db.exec('BEGIN IMMEDIATE');
    try { const r = work(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  function newCode() {
    const code = randomBytes(16).toString('hex');
    return { code: code.match(/.{4}/g).join('-'), hash: hash(code) };
  }

  return {
    createAccount(passkey) {
      const account = b64(24), recovery = newCode();
      atomic(() => {
        db.prepare('INSERT INTO account VALUES (?, ?)').run(account, recovery.hash);
        insertPasskey(account, passkey);
      });
      return { account, recoveryCode: recovery.code };
    },
    accountByRecovery: (code) =>
      db.prepare('SELECT id FROM account WHERE recovery = ?').get(hash(normalise(code)))?.id,
    // The old phone is treated as lost: its keys stop working and the code is replaced.
    recover(code, passkey) {
      const next = newCode();
      return atomic(() => {
        const row = db.prepare('UPDATE account SET recovery = ? WHERE recovery = ? RETURNING id')
          .get(next.hash, hash(normalise(code)));
        if (!row) return undefined;
        db.prepare('DELETE FROM passkey WHERE account = ?').run(row.id);
        insertPasskey(row.id, passkey);
        return { account: row.id, recoveryCode: next.code };
      });
    },
    passkey(id) {
      const r = db.prepare('SELECT * FROM passkey WHERE id = ?').get(id);
      return r && { id: r.id, account: r.account, publicKey: new Uint8Array(r.public_key),
        counter: r.counter, transports: JSON.parse(r.transports) };
    },
    setCounter: (id, counter) => db.prepare('UPDATE passkey SET counter = ? WHERE id = ?').run(counter, id),
    hasAccount: (id) => Boolean(db.prepare('SELECT 1 FROM account WHERE id = ?').get(id)),
    close: () => db.close(),
  };
}

// The signing key, the cookie key and the salt of the per-site numbers. Losing the salt gives every
// person a new number at every site, so this file belongs in the backup together with login.db.
export function loadSecrets(dir) {
  const file = join(dir, 'secrets.json');
  if (!existsSync(file)) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    writeFileSync(file, JSON.stringify({
      jwks: { keys: [{ ...privateKey.export({ format: 'jwk' }), use: 'sig', alg: 'RS256', kid: b64(8) }] },
      cookieKeys: [b64(32)], pairwiseSalt: b64(32),
    }), { mode: 0o600, flag: 'wx' });
  }
  return JSON.parse(readFileSync(file, 'utf8'));
}

// oidc-provider storage kept in memory. A restart only interrupts logins that are under way.
export function memoryAdapter() {
  const items = new Map();
  const live = (key) => {
    const item = items.get(key);
    if (item && item.expires <= Date.now()) { items.delete(key); return undefined; }
    return item?.payload;
  };
  setInterval(() => { for (const key of items.keys()) live(key); }, 60_000).unref();
  return class MemoryAdapter {
    constructor(model) { this.model = model; }
    key(id) { return `${this.model}:${id}`; }
    async upsert(id, payload, expiresIn) {
      items.set(this.key(id), { payload, expires: expiresIn ? Date.now() + expiresIn * 1000 : Infinity });
    }
    async find(id) { return live(this.key(id)); }
    async findByUid(uid) {
      for (const [key, { payload }] of items) {
        if (key.startsWith(`${this.model}:`) && payload.uid === uid) return live(key);
      }
      return undefined;
    }
    async findByUserCode() { return undefined; }
    async consume(id) {
      const payload = live(this.key(id));
      if (payload) payload.consumed = Math.floor(Date.now() / 1000);
    }
    async destroy(id) { items.delete(this.key(id)); }
    async revokeByGrantId(grantId) {
      for (const [key, { payload }] of items) if (payload.grantId === grantId) items.delete(key);
    }
  };
}
