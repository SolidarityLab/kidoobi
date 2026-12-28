// Everything Levro keeps lives here, on this device only: one encrypted record in IndexedDB.
// Without a lock the key lies next to the record. With a lock the key is stored only wrapped, once
// by the passkey (WebAuthn PRF) and once by the spare code.
const b64 = (bytes) => { let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
const EMPTY = () => ({ cards: [], log: [] });
const LOG_LIMIT = 2000;

let db; // undefined when the browser refuses storage: then everything is in memory only
const memory = new Map();
const tx = (mode, run) => new Promise((resolve, reject) => {
  const t = db.transaction('kv', mode), request = run(t.objectStore('kv'));
  t.oncomplete = () => resolve(request?.result);
  t.onerror = t.onabort = () => reject(t.error);
});
const get = (k) => (db ? tx('readonly', (s) => s.get(k)) : memory.get(k));
// All in one transaction, so a crash can never leave a record without the key that opens it.
const put = (entries) => {
  if (!db) { for (const [k, v] of Object.entries(entries)) v === undefined ? memory.delete(k) : memory.set(k, v); return; }
  return tx('readwrite', (s) => { for (const [k, v] of Object.entries(entries)) v === undefined ? s.delete(k) : s.put(v, k); });
};

const encrypt = async (key, bytes) => {
  const iv = random(12);
  return { iv, data: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes) };
};
const decrypt = (key, { iv, data }) => crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
const newKey = () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
const importKey = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['encrypt', 'decrypt']);
const seal = (key, value) => encrypt(key, new TextEncoder().encode(JSON.stringify(value)));
const unseal = async (key, box) => JSON.parse(new TextDecoder().decode(await decrypt(key, box)));

let key;
// One writer at a time across windows. A frame without storage has no locks either, and needs none.
const alone = (run) => (db && navigator.locks ? navigator.locks.request('levro', run) : run());
const channel = 'BroadcastChannel' in self ? new BroadcastChannel('levro') : undefined;
export const vault = {
  data: EMPTY(), locked: false, hasLock: false, persistent: false,
  onchange: () => {},

  async open() {
    try {
      db = await new Promise((resolve, reject) => {
        const r = indexedDB.open('levro', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => resolve(r.result);
        r.onerror = r.onblocked = () => reject(r.error);
      });
      this.persistent = true;
    } catch { db = undefined; }
    if (channel) channel.onmessage = ({ data }) => (data === 'lock' ? location.reload() : this.reload());
    this.hasLock = !!(await get('lock'));
    if (this.hasLock) { this.locked = true; return; }
    key = await get('key');
    if (!key) { key = await newKey(); await put({ key, data: await seal(key, EMPTY()) }); }
    await this.load();
  },
  async load() { this.data = await unseal(key, await get('data')); },
  async reload() { if (!this.locked) { await this.load(); this.onchange(); } },

  // Reads again before writing, so two open windows never overwrite each other.
  async change(edit) {
    const run = async () => {
      await this.load();
      const result = edit(this.data);
      this.data.log.splice(LOG_LIMIT);
      await put({ data: await seal(key, this.data) });
      return result;
    };
    const result = await alone(run);
    channel?.postMessage('change');
    return result;
  },

  async lock() {
    const salt = random(32);
    const created = await navigator.credentials.create({ publicKey: {
      challenge: random(32), rp: { name: 'Левро' },
      user: { id: random(32), name: 'Левро на този телефон', displayName: 'Левро на този телефон' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
      extensions: { prf: { eval: { first: salt } } },
    } });
    const result = created.getClientExtensionResults().prf;
    if (!result?.enabled && !result?.results?.first) throw new Error('no_prf');
    const id = new Uint8Array(created.rawId);
    const secret = result.results?.first ?? await fingerSecret(id, salt);
    const code = [...random(20)].map((b) => CODE_LETTERS[b & 31]).join('').replace(/.{5}(?=.)/g, '$&-');
    const next = await newKey(); // a new key: the old one was stored in the open
    const raw = await crypto.subtle.exportKey('raw', next);
    const box = { id, salt, byFinger: await encrypt(await wrapKey(secret), raw), byCode: await encrypt(await codeKey(code, salt), raw) };
    // Stored only by confirm(), after the person has written the code down.
    return { code, confirm: async () => {
      const run = async () => { await this.load(); await put({ lock: box, key: undefined, data: await seal(next, this.data) }); };
      await alone(run);
      key = next; this.hasLock = true;
      channel?.postMessage('lock');
    } };
  },
  async unlock(code) {
    const box = await get('lock');
    const wrap = code ? await codeKey(code, box.salt) : await wrapKey(await fingerSecret(box.id, box.salt));
    key = await importKey(await decrypt(wrap, code ? box.byCode : box.byFinger));
    await this.load();
    this.locked = false;
  },
  async removeLock() { await put({ key, lock: undefined }); this.hasLock = false; channel?.postMessage('lock'); },
  async wipe() {
    key = await newKey(); this.data = EMPTY();
    await put({ key, lock: undefined, data: await seal(key, this.data) });
    this.locked = this.hasLock = false;
    channel?.postMessage('lock');
  },
};

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0, 1
const wrapKey = async (secret) => crypto.subtle.deriveKey(
  { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: new TextEncoder().encode('levro lock v1') },
  await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']),
  { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const passwordKey = async (password, salt) => crypto.subtle.deriveKey(
  { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600_000 },
  await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']),
  { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const codeKey = (code, salt) => passwordKey(code.toUpperCase().replace(/[^A-Z0-9]/g, ''), salt);
async function fingerSecret(id, salt) {
  const got = await navigator.credentials.get({ publicKey: {
    challenge: random(32), allowCredentials: [{ type: 'public-key', id }], userVerification: 'required',
    extensions: { prf: { eval: { first: salt } } },
  } });
  const secret = got.getClientExtensionResults().prf?.results?.first;
  if (!secret) throw new Error('no_prf');
  return secret;
}

export async function makeBackup(password) {
  const salt = random(16), box = await seal(await passwordKey(password, salt), vault.data);
  return JSON.stringify({ levro: 1, salt: b64(salt), iv: b64(box.iv), data: b64(box.data) });
}
export async function readBackup(text, password) {
  const file = JSON.parse(text);
  if (file.levro !== 1) throw new Error('not_backup');
  return unseal(await passwordKey(password, unb64(file.salt)), { iv: unb64(file.iv), data: unb64(file.data) });
}
