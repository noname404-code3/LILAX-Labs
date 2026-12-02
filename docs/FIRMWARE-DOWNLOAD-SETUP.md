# LILAX Labs — Apple Firmware and Service Setup

## Apple firmware downloads

The Apple Firmware panel retrieves live device/build metadata in the browser and displays verified Apple CDN URLs. Firmware files are downloaded directly from Apple's CDN; LILAX does not mirror, repackage, or proxy multi-gigabyte IPSW files. No backend is required for Apple catalogue browsing.

The interface displays device family, version, build number, signing state, file size, and checksums when supplied by the metadata source. Always confirm the exact hardware identifier before downloading. For normal restore workflows, use a build Apple currently signs for that device.

Reference catalogues: [IPSW.me](https://ipsw.me/) and [IPSW Beta](https://ipswbeta.dev/).

## Optional Unknown Finder remote validation

The included Cloudflare Worker supports only the optional Twilio Lookup v2 Basic number validation route. It does not perform caller-name discovery or Truecaller searches.

1. Install Wrangler and authenticate: `npx wrangler login`.
2. In `backend/`, deploy with `npx wrangler deploy`.
3. Add `TWILIO_API_KEY` and `TWILIO_API_SECRET` as Worker secrets using `npx wrangler secret put`. Never put these secrets in `config.js` or browser code.
4. Set the public Worker `/lookup` URL as `phoneLookupEndpoint` in `config.js`.

The Worker restricts requests to the configured GitHub Pages origin and applies a per-IP rate limit. If you do not configure it, local numbering-plan analysis continues to work.

## Firmware safety

Firmware files can be large. Direct vendor CDN downloads avoid GitHub Pages and Worker storage/transfer limits. Confirm the exact device model, restore method and signing status before installing firmware; back up important data first.
