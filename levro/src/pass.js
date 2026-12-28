// Cards come in as the open pass.json format (.pkpass files, links) and leave Levro's own shape here.
// Nothing in a pass is trusted: every value is checked and cut to size.
import { strFromU8, unzipSync } from 'fflate';

export const KINDS = { voucher: 'Ваучер', ticket: 'Билет', member: 'Членство', card: 'Карта' };
export const FORMATS = {
  QRCode: 'QR код', Code128: 'Code 128', EAN13: 'EAN-13', EAN8: 'EAN-8', PDF417: 'PDF417', Aztec: 'Aztec',
  DataMatrix: 'Data Matrix', Code39: 'Code 39', ITF: 'ITF', Codabar: 'Codabar', UPCA: 'UPC-A',
};
const PASS_FORMATS = {
  PKBarcodeFormatQR: 'QRCode', PKBarcodeFormatPDF417: 'PDF417', PKBarcodeFormatAztec: 'Aztec', PKBarcodeFormatCode128: 'Code128',
};
const STYLES = { boardingPass: 'ticket', eventTicket: 'ticket', coupon: 'voucher', storeCard: 'card', generic: 'card' };
const MAX_FILE = 10e6, MAX_LOGO = 150e3;

const text = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');
const whole = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : undefined);
const date = (v) => {
  const s = text(v, 40);
  return /^\d{4}-\d\d-\d\d(T\d\d:\d\d.*)?$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : '';
};

/** The one gate for every card, whatever it came from (form, file, link, backup). */
export function clean(c) {
  const total = whole(c.uses?.total, 1, 9999);
  const code = c.code && text(c.code.text, 4000);
  return {
    id: typeof c.id === 'string' && /^[a-f0-9]{32}$/.test(c.id) ? c.id : crypto.randomUUID().replaceAll('-', ''),
    kind: Object.hasOwn(KINDS, c.kind) ? c.kind : 'card',
    title: text(c.title, 80) || 'Без име',
    issuer: text(c.issuer, 80),
    code: code ? {
      text: code, format: Object.hasOwn(FORMATS, c.code.format) ? c.code.format : 'QRCode',
      ...(c.code.latin1 === true && { latin1: true }), ...(c.code.binary === true && { binary: true }),
    } : null,
    alt: text(c.alt, 120),
    starts: date(c.starts), until: date(c.until),
    uses: total ? { total, left: whole(c.uses.left, 0, total) ?? total } : null,
    fields: (Array.isArray(c.fields) ? c.fields : []).slice(0, 40)
      .map((f) => ({ label: text(f?.label, 60), value: text(f?.value, 1000) })).filter((f) => f.value),
    logo: /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c.logo ?? '') && c.logo.length < MAX_LOGO * 1.4 ? c.logo : '',
    source: ['hand', 'scan', 'file', 'link'].includes(c.source) ? c.source : 'hand',
    sample: c.sample === true, fresh: c.fresh === true, void: c.void === true,
    added: whole(c.added, 0, 9e15) ?? Date.now(),
  };
}

const formatDate = (v, style) => (style && style !== 'PKDateStyleNone' && date(v)
  ? new Date(v).toLocaleDateString('bg-BG', { day: 'numeric', month: 'long', year: 'numeric' }) : v);

export function fromPassJson(pass, { strings = {}, logo = '', source }) {
  if (!pass || typeof pass !== 'object') throw new Error('not_pass');
  const style = Object.keys(STYLES).find((s) => pass[s] && typeof pass[s] === 'object');
  if (!style && !pass.barcodes && !pass.barcode) throw new Error('not_pass');
  const say = (v) => (typeof v === 'string' && Object.hasOwn(strings, v) ? strings[v] : v);
  const fields = ['headerFields', 'primaryFields', 'secondaryFields', 'auxiliaryFields', 'backFields']
    .flatMap((group) => (Array.isArray(pass[style]?.[group]) ? pass[style][group] : []))
    .map((f) => ({ label: say(f?.label), value: formatDate(say(f?.value), f?.dateStyle) }));
  const list = Array.isArray(pass.barcodes) ? pass.barcodes : [pass.barcode];
  const code = list.find((b) => Object.hasOwn(PASS_FORMATS, b?.format));
  const own = pass.userInfo?.levro;
  const when = Array.isArray(pass.relevantDates) ? pass.relevantDates[0]?.startDate ?? pass.relevantDates[0]?.date : undefined;
  return clean({
    kind: own?.kind ?? STYLES[style], title: say(pass.description) || say(pass.logoText), issuer: say(pass.organizationName),
    code: code && { text: code.message, format: PASS_FORMATS[code.format], latin1: /8859-1/.test(code.messageEncoding ?? '') },
    alt: say(code?.altText), starts: pass.relevantDate ?? when, until: pass.expirationDate, void: pass.voided === true,
    uses: own?.uses, fields, logo, source, fresh: true,
  });
}

export function toPassJson(c) {
  const style = { ticket: 'eventTicket', voucher: 'coupon', member: 'generic', card: 'storeCard' }[c.kind];
  return {
    formatVersion: 1, // no identifiers: they matter only in a signed file and would make the QR code denser
    organizationName: c.issuer, description: c.title, [style]: {},
    ...(c.code && { barcodes: [{ format: 'PKBarcodeFormatQR', message: c.code.text, messageEncoding: 'utf-8' }] }),
    ...(c.until && { expirationDate: c.until }),
    userInfo: { levro: { kind: c.kind, ...(c.uses && { uses: c.uses }) } },
  };
}

// The pass travels after the #, which browsers do not send to any server.
export const toLink = (base, card) => {
  const bytes = new TextEncoder().encode(JSON.stringify(toPassJson(card)));
  return `${base}#pass=${btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
};
export function fromLink(hash) {
  const raw = hash.slice('#pass='.length);
  if (raw.length > 12_000) throw new Error('not_pass');
  const bytes = Uint8Array.from(atob(raw.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
  return fromPassJson(JSON.parse(new TextDecoder().decode(bytes)), { source: 'link' });
}

/** A .pkpass, or a .pkpasses with several of them. */
export function fromPkpass(bytes, depth = 0) {
  if (bytes.length > MAX_FILE) throw new Error('too_big');
  let room = MAX_FILE;
  const wanted = /^(pass\.json|(bg|en)\.lproj\/pass\.strings|(icon|logo)(@2x)?\.png|.*\.pkpass)$/;
  const files = unzipSync(bytes, { filter: (f) => {
    if (!wanted.test(f.name)) return false;
    if ((room -= f.originalSize) < 0) throw new Error('too_big');
    return true;
  } });
  if (!files['pass.json']) {
    const inner = Object.keys(files).filter((n) => n.endsWith('.pkpass'));
    if (depth || !inner.length) throw new Error('not_pass');
    return inner.flatMap((n) => fromPkpass(files[n], 1));
  }
  const strings = files['bg.lproj/pass.strings'] ?? files['en.lproj/pass.strings'];
  const image = ['icon@2x.png', 'icon.png', 'logo.png'].map((n) => files[n]).find((f) => f && f.length < MAX_LOGO);
  let logo = '';
  if (image) { let s = ''; for (const b of image) s += String.fromCharCode(b); logo = `data:image/png;base64,${btoa(s)}`; }
  return [fromPassJson(JSON.parse(strFromU8(files['pass.json'])), { strings: strings ? parseStrings(strings) : {}, logo, source: 'file' })];
}

function parseStrings(bytes) {
  const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';
  const out = {}, unescape = (s) => s.replace(/\\(.)/gs, (_, c) => (c === 'n' ? '\n' : c));
  for (const [, k, v] of new TextDecoder(encoding).decode(bytes).matchAll(/"((?:\\.|[^"\\])*)"\s*=\s*"((?:\\.|[^"\\])*)"\s*;/gs)) out[unescape(k)] = unescape(v);
  return out;
}
