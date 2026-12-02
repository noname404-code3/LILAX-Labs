# LILAX Labs — V10.2 Static Download Manager

A static GitHub Pages workspace for LILAX products and browser-based tools, with a full-site aurora photograph, winter snowfall, and a browser-only Download Manager.

## What's included

- **IP & Privacy:** public IP, approximate geolocation, ISP, organization, ASN, timezone, IP version, browser-visible characteristics, and a WebRTC candidate check.
- **Speed Test:** ping, jitter, download and upload measurements using Cloudflare's public speed-test endpoints, with a live SVG gauge, XHR progress events, bounded timeouts, and recovery from stalled requests. This uses their public test servers; LILAX does not need a Cloudflare account, domain, Worker or backend.
- **Download Manager:** accepts direct HTTPS file URLs. It streams in-page with live progress when the source permits browser CORS access; otherwise it offers a native browser download. On supported Chromium browsers, streamed data is written directly to a user-selected file.
- **Windows & Office:** Windows 10/11 ISO rows and Office Click-to-Run installer links fetched from public Massgrave documentation. Selected links can be handed to the Download Manager.
- **Apple Firmware:** live device search and Apple firmware/build selection with signing status, version, file size and available checksums. Apple firmware links can be sent to the Download Manager or opened directly from Apple's CDN.
- **Unknown Finder:** local international numbering-plan parsing and formatting using libphonenumber-js max metadata. It does not identify subscribers or scrape Truecaller.
- **LILAX products:** existing LILAX VPN product and release links.

## Download Manager behaviour and limits

The Download Manager uses browser `fetch()` to read the source response in chunks. On HTTPS pages in browsers supporting the File System Access API (notably Chromium-based browsers), it writes each chunk directly to a file selected by the visitor. This avoids accumulating multi-gigabyte files in page memory. Other browsers use an in-memory fallback capped at 150 MiB.

A file host must allow cross-origin browser requests (CORS) for LILAX to read the response. If the source blocks CORS, the website cannot bypass that restriction without a separate server-side relay. In this no-backend version, LILAX shows a **Download directly** link and lets the browser manage the transfer. The browser may show its own progress UI, but LILAX cannot display in-page speed, percentage, size or ETA for a transfer it cannot read. Some source hosts may also require login, expire links, or block the download.

Exact in-page percentage, remaining bytes and ETA require a readable `Content-Length` header. Transfer speed is measured throughput, not a promise of acceleration. Session data usage counts only bytes streamed by the LILAX page, not native browser fallback downloads or traffic from other apps.

## Deploy

1. Upload the project files to the root of your GitHub repository.
2. Keep `.github/workflows/deploy.yml` enabled.
3. Push to `main`; GitHub Actions publishes the static site to GitHub Pages.

No frontend build step or backend deployment is required. Publish the site over HTTPS for browser APIs such as Save File.

## External services and limitations

- Public IP and approximate network metadata: [IPWho.is](https://ipwho.is/).
- Speed measurements: [Cloudflare Speed Test](https://github.com/cloudflare/speedtest). Displayed ping is browser HTTP round-trip time, not ICMP echo latency.
- Windows / Office links: [Massgrave public documentation](https://github.com/massgravel/massgrave.dev).
- Apple firmware metadata: [IPSW.info API](https://ipsw.info/api/docs), referenced against [IPSW.me](https://ipsw.me/) and [IPSW Beta](https://ipswbeta.dev/). Firmware bytes are supplied by Apple's CDN; LILAX does not mirror large files.
- Phone-number parsing: [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js).

A static browser page cannot reliably perform definitive DNS resolver leak, proxy-port scanning, IP blacklist, data-center reputation, or network-header checks. Windows 10 resources are identified as archived because Windows 10 reached end of support on October 14, 2025. Always verify firmware model, signing status, edition, language, architecture and file integrity before installation.

## Privacy

LILAX does not run its own backend or store downloaded files. The browser requests IP metadata from IPWho.is, speed-test data from Cloudflare's public test endpoints, Windows/Office documentation from GitHub, and Apple firmware metadata from IPSW.info. When CORS permits, downloads are streamed directly from their source to the visitor's browser. When CORS does not permit, the direct link is handed to the browser. Phone numbers are parsed locally and are not sent to a LILAX backend.
