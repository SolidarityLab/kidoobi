# Login with Levro (test version)

A login button like "Login with Google", without the name and the email. The person confirms with a
fingerprint, face or PIN on their own device; the site receives a number that only that site knows.

The node is a standard OpenID Connect provider, so a site connects with any OpenID Connect library.
It is built on [`oidc-provider`](https://github.com/panva/node-oidc-provider) and
[SimpleWebAuthn](https://simplewebauthn.dev) (both MIT).

## Try it

```sh
npm ci
npm run demo
```

Open http://red.localhost:4001 and http://blue.localhost:4002: two sites, one node. The same person
gets a different number at each.

`npm test` runs the whole path in Chromium with a virtual fingerprint reader. It needs Playwright
(for a global install: `NODE_PATH=$(npm root -g) npm test`).

## What the node keeps

| Kept on disk (`DATA_DIR`) | Not kept on disk |
|---|---|
| random account id | name, email, fingerprint |
| public key, its counter | which site was entered, and when |
| hash of the recovery code | the recovery code itself |

While a login is running, the node knows in memory which site it is for. Whoever operates the node
could record that, so the operator still has to be trusted. A reverse proxy in front must not log
requests either: the client id is in the URL.

## Run a node

| Variable | Meaning |
|---|---|
| `ISSUER` | the public address, for example `https://id.syndical.eu`. **Permanent:** passkeys are bound to this host name and stop working if it changes. |
| `CLIENTS_FILE` | JSON list of sites, see below |
| `DATA_DIR` | `login.db` and `secrets.json`. Back up both: without `secrets.json` everyone gets new numbers. |
| `PORT` | default 8090 |

Behind a TLS proxy that sets `X-Forwarded-Proto` and `X-Forwarded-Host`; the port must not be
reachable directly. One process only, because logins under way live in memory.

```json
[{ "client_id": "kidoobi", "client_name": "Kidoobi", "client_secret": "…",
   "redirect_uris": ["https://kidoobi.io/callback"] }]
```

The number of a person at a site is derived from the host of the redirect address. Changing that host
changes the numbers, unless `sector_identifier_uri` is set.

The image also holds the demo site: `node demo/server.mjs` with `NAME`, `ORIGIN`, `ISSUER`,
`CLIENT_ID` and `CLIENT_SECRET`.

## Not done yet

- adding a second device while the first still works (today: the recovery code, which replaces the old keys);
- deleting an account;
- rate limits on registration;
- one person, one account: a person can register as many times as they like;
- trust between nodes, so that a site accepts nodes it was not configured with;
- a security review by someone else.
