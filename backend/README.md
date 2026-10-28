# Triple Down enquiry delivery

Prepared Worker for the Orbit preview. No deployment or real email is implied by these files. Legal entity, privacy text, final production domain and public team roles remain to confirm.

## Transport and secrets

The only sender is `tripledown@morecro.com` and the only recipient is `systems@tripledown.group`. The validated visitor address becomes `Reply-To`. Neither recipient nor sender can be supplied by the browser. No mailing-list subscription or automatic customer reply is created.

The Worker connects to `mail-eu.smtp2go.com:465` using Cloudflare TCP sockets with TLS enabled from the first byte. It uses an existing SMTP relay username/password, not an SMTP2GO API key or dashboard password. Both `SMTP_USERNAME` and `SMTP_PASSWORD` must be configured as Worker secrets by the main agent. Never place their values in commands, source files, browser code, screenshots or receipts. The existing verified Morecro sender domain must remain ready; this configuration does not assume a verified `tripledown.group` sender.

Success means the relay returned SMTP `250` after the message data. It is not proof of inbox delivery. A disconnect or timeout after sending data can leave delivery uncertain. Do not automatically retry an uncertain request; reconcile the labelled reference/provider activity first. Socket opening and protocol steps time out, the entire SMTP exchange has a 25-second deadline, and the socket is closed after every attempt. No application log contains enquiry data, credentials or SMTP replies. Worker observability is disabled in the supplied config; provider/platform processing and retention still require appropriate privacy disclosure.

## Browser contract

Exact allowed origins are `https://frompaulxam-gif.github.io`, `http://127.0.0.1:4173` and `http://localhost:4173`. An origin contains no path, so the GitHub allowance covers other pages on that same user origin. CORS and Origin checks are browser controls, not authentication or proof of a human visitor. There are no wildcard origins or cookies.

1. Fetch `GET /nonce` with the browser's normal Origin header and `credentials: 'omit'`. Read `{ok:true, nonce, expiresAt}`. Do this when the visitor is ready to submit, since the token expires after ten minutes.
2. Send `POST /enquiry`, `Content-Type: application/json`, `credentials: 'omit'`, with the JSON shape below. The entire UTF-8 body must be at most 16 KiB.
3. A successful response is `{ok:true,id}` after relay acceptance. An error is `{ok:false,error,message,fields?}` with a non-2xx status. Preserve filled fields on errors. Never display success solely because a fetch completed.

```json
{
  "name": "Visitor name",
  "email": "visitor@example.com",
  "message": "The visitor's enquiry",
  "business": "Optional business",
  "profile": "Optional business profile",
  "services": ["Optional service"],
  "timing": "Optional timing",
  "budget": "Optional budget",
  "website": "",
  "nonce": "value from GET /nonce"
}
```

Limits: name 100 characters, email 254, message 8,000, business/profile 160 each, timing/budget 120 each, and at most ten services of 100 characters each. Name, email, message and nonce are required; remaining fields are optional. `website` is a honeypot and must stay empty. Unknown fields are rejected. Header controls and invalid email syntax are rejected. The message is UTF-8 plain text transported as base64 MIME, with SMTP dot stuffing. No visitor content is interpreted as HTML.

The optional boolean `test:true` produces the fixed subject `[TEST] Triple Down website form delivery test`, uses the same fixed recipient, and labels the body. It does not grant permission to send additional tests. The authorised labelled test is for the main agent to perform and reconcile once after configuration. Arbitrary subject, sender and recipient fields are not accepted.

## Abuse controls and limits

The config supplies Cloudflare rate-limit bindings: three requests per minute per hashed connecting IP and operation, and thirty requests per minute per operation across the site. These bindings are approximate and separate at each Cloudflare location; shared IPs can be limited together. Missing or failed bindings fail closed. No database, queue, paid resource or extra API key is configured. Confirm the proposed namespace IDs `2026102801` and `2026102802` do not already serve unrelated Workers before deployment.

Nonces are random, timestamped and signed for the requesting origin using the existing SMTP secret as HMAC key, with a distinct purpose prefix. Replays are rejected within one live isolate; replay suppression is bounded and is not durable across isolates, restarts or Cloudflare locations. This is neither global idempotency nor bot authentication. A bot can obtain a new nonce and spoof Origin outside a browser. Stronger verified-human protection or a strict global quota would require a separately agreed mechanism.

## Main-agent setup and checks

The installed Wrangler 4.86.0 supports the documented `ratelimits` configuration. An existing OAuth session was read successfully for the configured account; deployment permissions and actual Worker runtime remain to test. Use the existing CLI, configure the two secrets privately, and deploy this config only within the current task authority. No DNS change is required for a `workers.dev` endpoint. Keep the endpoint disabled in the frontend until configuration is ready, then verify one authorised labelled test and its actual recipient outcome. Do not treat local mocks as a live TLS or delivery test.

Run the network-free protocol and request tests:

```sh
node --experimental-vm-modules --test backend/enquiry-worker.test.mjs
```

Primary implementation references, checked 28 October 2026:

- [Cloudflare TCP sockets](https://developers.cloudflare.com/workers/runtime-apis/tcp-sockets/): `connect`, immediate TLS, readable/writable streams and socket close.
- [SMTP2GO SMTP relay](https://developers.smtp2go.com/docs/smtp-relay): relay credentials, verified senders, SSL port 465 and the EU/UK hostname.
- [Cloudflare rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/): Wrangler 4.36+ binding syntax, limits and location/accuracy caveats.
