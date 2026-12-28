// Reading and drawing barcodes. The two wasm files are fetched on first use and kept for offline.
import { prepareZXingModule as prepareReader, readBarcodes } from 'zxing-wasm/reader';
import { prepareZXingModule as prepareWriter, writeBarcode } from 'zxing-wasm/writer';
import { FORMATS } from './pass.js';

const locateFile = (path) => new URL(path, document.baseURI).href;
prepareReader({ overrides: { locateFile } });
prepareWriter({ overrides: { locateFile } });

const FAMILY = { QRCodeModel1: 'QRCode', QRCodeModel2: 'QRCode', AztecCode: 'Aztec', Code39Std: 'Code39', Code39Ext: 'Code39', ITF14: 'ITF', ISBN: 'EAN13', CompactPDF417: 'PDF417' };

export async function readCode(image) {
  const [found] = (await readBarcodes(image, { formats: Object.keys(FORMATS), tryHarder: true, maxNumberOfSymbols: 1 }))
    .filter((r) => r.isValid && r.text);
  if (!found) return null;
  const format = FAMILY[found.format] ?? found.format;
  if (!Object.hasOwn(FORMATS, format)) return null;
  const binary = found.contentType === 'Binary';
  return binary ? { format, binary, text: btoa(String.fromCharCode(...found.bytes)) } : { format, text: found.text };
}

export async function drawCode({ text, format, latin1, binary }) {
  const bytes = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const input = binary ? bytes(atob(text)) : latin1 && /[\x80-\xff]/.test(text) && !/[^\x00-\xff]/.test(text) ? bytes(text) : text;
  const { svg, error } = await writeBarcode(input, { format, scale: 4 });
  if (error || !svg) throw new Error(error || 'not_drawn');
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
