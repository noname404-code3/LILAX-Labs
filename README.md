# LILAX Labs — V8 Digital District

A static GitHub Pages workspace for LILAX products and browser-based tools, redesigned as a cinematic editorial digital district.

## What's included

- **IP & Privacy:** public IP, approximate geolocation, ISP, organization, ASN, timezone, IP version, browser-visible characteristics, and a WebRTC candidate check.
- **Speed Test:** ping, jitter, download and upload measurements using Cloudflare's public speed-test endpoints, with a live SVG gauge, XHR progress events, bounded timeouts, and recovery from stalled requests.
- **Windows & Office:** current Windows 10/11 ISO rows and Office Click-to-Run installer links fetched from the public `massgravel/massgrave.dev` documentation repository at page load and refreshed every 30 minutes while open.
- **Apple Firmware:** live device search and Apple firmware/build selection with signing status, version, file size and available checksums. Download buttons link directly to Apple's CDN.
- **Unknown Finder:** browser-side international numbering-plan parsing and formatting using libphonenumber-js max metadata. An optional Cloudflare Worker can connect Twilio Lookup v2 Basic for online number-format validation. It does not invent caller identities or scrape Truecaller.
- **LILAX products:** existing LILAX VPN product and download links.

## V8 interface redesign

The V8 visual system takes inspiration from the referenced KAIRO demo's editorial structure and motion language: an arrival/loading sequence, compact district navigation, local time/status details, large cinematic headline, scroll-led section reveals, gallery-like tool directory cards, and a three-part “still broadcasting” feature section. All LILAX copy, tools, product links and firmware workflows remain original.

- Dark-only midnight-violet interface with cyan and lavender highlights.
- Atmospheric aurora/city-grid scene, ambient haze, neon detail, and subtle pointer glow.
- Scroll progress, cinematic anchor transitions, staged reveals, and animated directory cards.
- Five distinct tool cards lead into the in-page instrument workspace.
- Responsive desktop, tablet and mobile layouts.
- Snowfall through December 31, 2026 (Sri Lanka time), plus Christmas 2026 and New Year 2027 countdowns.
- Reduced-motion preferences are respected.

## Deploy

1. Upload the project files to the root of your GitHub repository.
2. Keep the GitHub Pages workflow at `.github/workflows/deploy.yml` enabled.
3. Push to the `main` branch. GitHub Actions publishes the static site to GitHub Pages.

No frontend build step is required. Apple firmware search works directly from the browser. Optional Twilio number verification uses the included Cloudflare Worker. Use the published HTTPS address for browser APIs and clipboard access.

## External services and limitations

- Public IP and approximate network metadata: [IPWho.is](https://ipwho.is/). Its free endpoint has shared usage limits and does not include all paid VPN/proxy/Tor reputation fields.
- Speed measurements: [Cloudflare Speed Test](https://github.com/cloudflare/speedtest). Displayed ping is browser HTTP round-trip time, not ICMP echo latency.
- Windows / Office links: [Massgrave public documentation](https://github.com/massgravel/massgrave.dev).
- Apple firmware metadata: [IPSW.info API](https://ipsw.info/api/docs), referenced against [IPSW.me](https://ipsw.me/) and [IPSW Beta](https://ipswbeta.dev/). Firmware bytes are downloaded from Apple CDN URLs; LILAX does not mirror large files.
- Phone number parsing: [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js). Optional remote validation: [Twilio Lookup v2](https://www.twilio.com/docs/lookup/v2-api).

A static browser page cannot reliably perform definitive DNS resolver leak, proxy-port scanning, IP blacklist, data-center reputation, or network-header checks. Those need dedicated backend services or paid API access. WebRTC results can vary because browsers may hide local candidates through privacy protections.

Windows 10 resources are identified as archived because Windows 10 reached end of support on October 14, 2025. Always verify device model, firmware signing status, edition, language, architecture and file integrity before installing or restoring software.

## Privacy

The site does not store IP data or browser fingerprint information on a LILAX server. The visitor's browser requests metadata from IPWho.is and test traffic from Cloudflare when the relevant tools are used. Windows / Office panels fetch public documentation from GitHub's raw content host. Apple device metadata is requested from IPSW.info. Download bytes are fetched directly from Apple's CDN. Phone numbers are processed locally unless the visitor explicitly selects the optional online check, which sends the normalized number to Twilio through the configured Worker.

Never place Twilio credentials in `config.js` or browser JavaScript. See [`docs/UNKNOWN-FINDER-SETUP.md`](docs/UNKNOWN-FINDER-SETUP.md) and [`docs/FIRMWARE-DOWNLOAD-SETUP.md`](docs/FIRMWARE-DOWNLOAD-SETUP.md).
