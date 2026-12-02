# LILAX Labs firmware download setup

LILAX uses the public IPSW.info metadata API to search Apple devices and firmware. Its firmware URLs point directly to Apple's CDN. LILAX does not proxy or host multi-gigabyte Apple firmware files.

Xiaomi metadata is read through the included Cloudflare Worker. The Worker calls the public Xiaomi Community global ROM catalogue endpoints documented by the open-source XiaomiFirmwareUpdater implementation. Recovery packages are filtered to `.zip` files; Fastboot packages are listed from Xiaomi's Fastboot package feed. It returns only metadata and verified HTTPS download URLs on Xiaomi-owned domains. Firmware bytes are downloaded directly from the Xiaomi CDN; they are not streamed through Cloudflare Workers or GitHub Pages.

## 1. Deploy the Cloudflare Worker

1. Install Node.js and Wrangler, or open the Cloudflare Workers dashboard.
2. Authenticate Wrangler with your Cloudflare account, then deploy from the `backend` folder using the included `wrangler.toml`:

   ```bash
   npx wrangler login
   npx wrangler deploy
   ```

3. The Worker name in `wrangler.toml` is `lilax-unknown-finder`. Cloudflare will show its HTTPS Worker URL, such as `https://lilax-unknown-finder.<account>.workers.dev`.
4. Keep `ALLOWED_ORIGIN` set to `https://noname404-code3.github.io`. If you later use a custom domain for LILAX, update that variable to the exact site origin (scheme + hostname, no path).
5. You do not need Twilio credentials to use Xiaomi firmware search. Twilio secrets are needed only for the optional Unknown Finder network validation route.

## 2. Configure the website

Open `config.js` and set `firmwareApiBase` to the Worker base URL, without a trailing slash:

```js
window.LILAX_CONFIG = Object.freeze({
  phoneLookupEndpoint: "",
  firmwareApiBase: "https://lilax-unknown-finder.<account>.workers.dev"
});
```

If `phoneLookupEndpoint` is already set to the same Worker's `/lookup` route, the website can infer the base URL, but setting `firmwareApiBase` explicitly is clearer.

Commit and push the updated files to GitHub Pages.

## 3. Available Worker endpoints

- `GET /health` — health check.
- `GET /firmware/xiaomi/devices` — Xiaomi Community device names and IDs.
- `GET /firmware/xiaomi/roms/{deviceId}` — stable and developer ROM ZIP metadata and direct file URLs for one device.
- `GET /firmware/xiaomi/fastboot` — public Fastboot package metadata and direct file URLs.

Xiaomi catalogue requests are limited to 60 per minute per visitor IP. The optional number lookup route has its own 10-per-minute limit.

- `POST /lookup` — optional Twilio Lookup v2 Basic route (requires server-side Twilio API key and secret).

The Xiaomi catalogue endpoints are cached for 15 minutes by Cloudflare. The frontend restricts displayed download links to HTTPS Apple/Xiaomi CDN hostnames.

## Direct downloads and limits

The download buttons initiate the firmware file download from the original manufacturer CDN. The browser may show the manufacturer CDN hostname in its download UI, but it does not open a third-party firmware catalogue page. This is necessary because GitHub Pages is static hosting and firmware archives can be several gigabytes; proxying those archives through GitHub Pages or a serverless Worker is not a reliable hosting design.

## Important flashing warning

Always match the exact product model, codename, region, package type, and version. Apple firmware must be compatible with the selected device and normally signed by Apple for standard restore workflows. Xiaomi Recovery ZIP and Fastboot packages are not interchangeable. Unlocking a bootloader or flashing firmware can erase data and may make a device unusable. Back up the device first and use vendor instructions.

## Data sources

- Apple metadata API: <https://ipsw.info/api/docs>
- Apple firmware source references: <https://ipsw.me/> and <https://ipswbeta.dev/>
- Xiaomi global catalogue: <https://c.mi.com/global/miuidownload/index>
- Xiaomi package catalogue references: <https://xmfirmwareupdater.com/> and <https://mifirmware.com/>
- Xiaomi API implementation reference: <https://github.com/XiaomiFirmwareUpdater/miui-updates-tracker>

The Xiaomi Community endpoints are public website endpoints rather than a versioned public developer API. They may change without notice. If Xiaomi changes them, the Worker returns an error message and the site does not invent download links.
