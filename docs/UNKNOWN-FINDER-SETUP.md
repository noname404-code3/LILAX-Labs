# LILAX Unknown Finder — real lookup setup

## What works immediately on GitHub Pages

The browser tool uses the pinned `libphonenumber-js` **max metadata** bundle to parse and validate international phone-number formats. It displays country/region, flag, calling code, E.164, international and national formatting, and the numbering-plan line type when metadata can classify it. National-format entries default to Sri Lanka (`LK`) but can be changed in the country selector.

This is real numbering-plan analysis, not subscriber identification. It cannot prove that a SIM is active, locate a device, identify the current owner, or determine spam reputation. Carrier cannot safely be guessed from a mobile prefix because number portability may move a number between networks.

## Enable an actual online validation request (Twilio Lookup v2 Basic)

The repository includes `backend/worker.js`, a Cloudflare Worker proxy. It keeps Twilio credentials server-side and returns only basic number validation/formatting fields. The frontend sends the number only after the visitor clicks **Online verification**. Basic Lookup is for number formatting/validation, not caller identity, spam scoring, live reachability or subscriber ownership.

1. Create/sign in to a Twilio account and create an API Key SID and API Key Secret in the Twilio Console. Use an API key rather than putting your account Auth Token in the website.
2. Install Wrangler 4.36.0 or newer (`npm install -g wrangler`) and authenticate (`wrangler login`). The included `backend/wrangler.toml` also configures a Cloudflare rate-limit binding (`10` requests per minute per visitor IP). Change `namespace_id` to a positive integer unique within your Cloudflare account if it conflicts with another binding. The Cloudflare rate limiter is approximate and local to each Cloudflare location; visitors sharing a public IP can share a limit.
3. From the `backend` folder, deploy with `wrangler deploy`.
4. Add the credentials as Worker secrets (never as plain variables):

   ```sh
   wrangler secret put TWILIO_API_KEY
   wrangler secret put TWILIO_API_SECRET
   ```

5. Keep `ALLOWED_ORIGIN` set to `https://noname404-code3.github.io` (the website origin, not the `/LILAX-Labs/` path). If your Pages domain changes, update it.
6. Copy the deployed Worker URL, then open the root `config.js` and set `phoneLookupEndpoint` to that HTTPS Worker URL, for example `https://lilax-unknown-finder.YOUR-SUBDOMAIN.workers.dev`.
7. Commit and push `config.js`. The **Online verification** button will become enabled after the new site deploys.
8. Open `https://YOUR-WORKER/health` from your LILAX website to check that the Worker is alive and has credentials configured. The page's own Online verification button is the final end-to-end test.

The Worker accepts only POST `/lookup` requests, enforces the configured website origin, validates E.164 input, returns minimal fields, and uses the configured Cloudflare Rate Limiting binding (`LOOKUP_LIMITER`). Keep the allowed origin restricted to the LILAX Pages site; do not use `*`. CORS is not authentication, so the rate limit is important for controlling casual abuse of the public endpoint.

### What Twilio Basic Lookup returns

Twilio documents Basic Lookup as a free formatting/validation request. It returns fields such as the E.164 number, calling-country code, country code, national format, and a `valid` flag. The Worker intentionally requests only Basic Lookup; it does **not** request paid add-on fields.

Carrier/line-type intelligence and caller-name data are separate packages and may be paid or country-limited. Twilio says Caller Name (CNAM) is supported only for US carriers, so it is not a solution for caller-name identification of Sri Lankan numbers. Do not display a missing caller name as “unknown owner” or “safe”.

## TruecallerJS archive

The supplied unofficial TruecallerJS ZIP is not used by this frontend or Worker. Its OTP/installation credential flow and undocumented endpoints are not an authorized public integration. The site keeps an official Truecaller handoff for user-initiated searches. To show Truecaller results inside LILAX, obtain prior written approval and an applicable API agreement from Truecaller, then build an integration against the approved API contract.

## Privacy

- Local analysis is done in the visitor's browser; the number is not sent to LILAX or the phone-number library CDN.
- Online verification sends the normalized number to the configured LILAX Worker and then to Twilio only after the visitor clicks the button.
- The Worker returns only basic validation/formatting fields and does not log phone numbers in application code.
- The official Truecaller handoff is a separate user-initiated action.
- Do not use lookup information to harass, threaten, stalk, or publish another person's private information.

## Documentation

- [libphonenumber-js on npm](https://www.npmjs.com/package/libphonenumber-js)
- [Twilio Lookup v2 Quickstart](https://www.twilio.com/docs/lookup/quickstart)
- [Twilio Lookup v2 API](https://www.twilio.com/docs/lookup/v2-api)
- [Truecaller Terms of Service](https://www.truecaller.com/terms-of-service)
