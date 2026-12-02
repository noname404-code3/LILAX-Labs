# LILAX Labs — V10 Winter Download Manager

A static GitHub Pages workspace for LILAX products and browser-based tools, with a full-site aurora photograph, restrained winter snowfall, and an in-page download manager.

## What's included

- **IP & Privacy:** public IP, approximate geolocation, ISP, organization, ASN, timezone, IP version, browser-visible characteristics, and a WebRTC candidate check.
- **Speed Test:** ping, jitter, download and upload measurements using Cloudflare's public speed-test endpoints, with a live SVG gauge, XHR progress events, bounded timeouts, and recovery from stalled requests.
- **Download Manager:** accepts a direct HTTPS file URL, tries direct browser streaming first, and can retry CORS-blocked requests through an optional, allow-listed Cloudflare Worker relay. Streams to a user-selected file on supported Chromium browsers and shows downloaded bytes, total size, remaining bytes, average transfer speed, ETA, percent progress and session data usage.
- **Windows & Office:** current Windows 10/11 ISO rows and Office Click-to-Run installer links fetched from public Massgrave documentation. The selected ISO and Office package links can be handed to the in-page Download Manager.
- **Apple Firmware:** live device search and Apple firmware/build selection with signing status, version, file size and available checksums. Apple firmware links can be sent to the Download Manager or opened directly from Apple's CDN.
- **Unknown Finder:** browser-side international numbering-plan parsing and formatting using libphonenumber-js max metadata. An optional Cloudflare Worker can connect Twilio Lookup v2 Basic for online number-format validation. It does not invent caller identities or scrape Truecaller.
- **LILAX products:** existing LILAX VPN product and release links.

## V10 interface updates

- Full-site winter aurora photograph with a dark readability overlay.
- Snowfall effect on desktop and mobile, respecting reduced-motion preferences.
- Dark-only midnight-violet interface with consistent card and control colours.
- Six tool stations in a single in-page workspace.
- Responsive layout for desktop, tablet and mobile.

## Download Manager behaviour and limits

The Download Manager performs a browser `fetch()` and reads the response stream in chunks. On HTTPS pages in browsers supporting the File System Access API (notably Chromium-based browsers), it writes each chunk directly to a file selected by the visitor. This avoids accumulating a multi-gigabyte firmware image in page memory.

A file host must allow cross-origin browser requests (CORS) for direct browser streaming. If it blocks CORS, the optional Cloudflare Worker relay can stream allow-listed Apple and Microsoft hosts through a same-origin-enabled LILAX endpoint. The relay rejects non-allow-listed domains and re-checks redirects; add other trusted domains to `ALLOWED_DOWNLOAD_HOSTS` before using them. The source must expose `Content-Length` for an exact total size, percentage, remaining size and ETA. If a source also blocks the Worker, requires sign-in, or serves expired links, LILAX displays a direct-link fallback. If File System Access is unavailable, the in-page memory fallback is capped at 150 MiB; larger files use the direct-link fallback.

The meter's speed is the average throughput observed during the current transfer, refreshed as chunks arrive. Session data usage counts the bytes received by the Download Manager during this page session only. It is not a meter of all traffic used by other browser tabs or applications. When the optional relay is used, the Cloudflare Worker passes the file stream through without persisting it; the source URL and request metadata are processed by Cloudflare. The download rate depends on the source server, the visitor's connection, browser support, CORS policy and any source-side throttling; the website cannot force a remote server to deliver at a particular speed.

## Deploy

1. Upload the project files to the root of your GitHub repository.
2. Keep the GitHub Pages workflow at `.github/workflows/deploy.yml` enabled.
3. Push to the `main` branch. GitHub Actions publishes the static site to GitHub Pages.

No frontend build step is required. Use the published HTTPS address for browser APIs such as Save File. Deploy `backend/worker.js` with Wrangler to enable both the optional Download Manager CORS relay and optional Twilio number validation; follow `docs/DOWNLOAD-MANAGER.md` for relay configuration.

## External services and limitations

- Public IP and approximate network metadata: [IPWho.is](https://ipwho.is/). Its free endpoint has shared usage limits and does not include all paid VPN/proxy/Tor reputation fields.
- Speed measurements: [Cloudflare Speed Test](https://github.com/cloudflare/speedtest). Displayed ping is browser HTTP round-trip time, not ICMP echo latency.
- Windows / Office links: [Massgrave public documentation](https://github.com/massgravel/massgrave.dev).
- Apple firmware metadata: [IPSW.info API](https://ipsw.info/api/docs), referenced against [IPSW.me](https://ipsw.me/) and [IPSW Beta](https://ipswbeta.dev/). Firmware bytes are supplied by Apple's CDN URLs; LILAX does not mirror large files.
- Phone number parsing: [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js). Optional remote validation: [Twilio Lookup v2](https://www.twilio.com/docs/lookup/v2-api).

A static browser page cannot reliably perform definitive DNS resolver leak, proxy-port scanning, IP blacklist, data-center reputation, or network-header checks. Those need dedicated backend services or paid API access. WebRTC results can vary because browsers may hide local candidates through privacy protections.

Windows 10 resources are identified as archived because Windows 10 reached end of support on October 14, 2025. Always verify device model, firmware signing status, edition, language, architecture and file integrity before installing or restoring software.

## Privacy

The site does not store IP data or browser fingerprint information on a LILAX server. The visitor's browser requests metadata from IPWho.is and test traffic from Cloudflare when the relevant tools are used. Windows / Office panels fetch public documentation from GitHub's raw content host. Apple device metadata is requested from IPSW.info. Download data is fetched directly by the visitor's browser when CORS permits it. When the optional relay is configured, the Cloudflare Worker streams approved file hosts through without storing the downloaded file; Cloudflare processes the request and transfer metadata. Phone numbers are processed locally unless the visitor explicitly selects the optional online check, which sends the normalized number to Twilio through the configured Worker.

Never place Twilio credentials in `config.js` or browser JavaScript. See [`docs/UNKNOWN-FINDER-SETUP.md`](docs/UNKNOWN-FINDER-SETUP.md) and [`docs/FIRMWARE-DOWNLOAD-SETUP.md`](docs/FIRMWARE-DOWNLOAD-SETUP.md).
