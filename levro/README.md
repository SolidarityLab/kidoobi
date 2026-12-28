# Levro

The person's side of Levro: a site that installs on the phone and keeps tickets, vouchers, memberships and
cards with a barcode. The other side, `#institucii`, shows institutions what they can connect and says for
each API whether it works today.

There is no server and no account. `dist/` is static files, served as they are.

## What it does

- Adds a card from the camera, a photo, a `.pkpass` / `.pkpasses` file, a link, or a typed number. On Android a
  file or photo can also be shared to Levro from another app.
- Shows the code, counts uses, and keeps a history of what happened, without card numbers.
- Opens without a network.
- Locks with a fingerprint: the key that opens the cards is stored only wrapped, by a passkey (WebAuthn PRF)
  and by a spare code. Without a lock, anyone who can open the phone can open the cards.
- Saves a copy to a file encrypted with a password (PBKDF2, AES-GCM), and restores it.

The count of uses is the person's own note. The real balance of a voucher is kept by the L-euro depositary.

## Issuing a card with a link

The card is an unsigned `pass.json`, base64url encoded, after `#pass=`. Browsers do not send that part to a server.

```js
const pass = {
  formatVersion: 1, organizationName: 'Kitchen', description: 'Lunch', coupon: {},
  barcodes: [{ format: 'PKBarcodeFormatQR', message: 'ABC-1', messageEncoding: 'utf-8' }],
  expirationDate: '2027-01-31',
  userInfo: { levro: { kind: 'voucher', uses: { total: 10, left: 10 } } },   // optional
};
const link = 'https://…/#pass=' + Buffer.from(JSON.stringify(pass)).toString('base64url');
```

The person sees the card and decides whether to keep it. The issuer's name is only what the pass says.

## Work on it

`npm ci && npm run build` writes `dist/`; commit it with every change. `npm run build -- preview` writes
`preview/`, for a framed page: no service worker, no page policy.

`npm test` drives the built site in Chromium with a virtual fingerprint reader and a camera that sees a QR code.
It needs Playwright (for a global install: `NODE_PATH=$(npm root -g) npm test`).

Passkeys and stored cards belong to the host name. After a change of address people move with a copy file.

## Not done yet

- verifying the signature of a `.pkpass`, or of any issuer;
- OpenID4VCI and OpenID4VP;
- reading a voucher from an L-euro account;
- tapping a reader (NFC): needs a native app and the issuer's agreement;
- a security review by someone else.

Libraries: zxing-wasm (MIT), fflate (MIT), lucide-static (ISC), Manrope (OFL).
