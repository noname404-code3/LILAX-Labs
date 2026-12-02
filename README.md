# LILAX Labs — V6 Winter Firmware Edition

A static GitHub Pages site for LILAX products and browser-based network tools.

## What's included

- **IP & Privacy:** public IP, approximate geolocation, ISP, organization, ASN, timezone, IP version, browser-visible characteristics, and a WebRTC candidate check.
- **Speed Test:** ping, jitter, download and upload measurements using Cloudflare's public speed-test endpoints, with a live SVG gauge, XHR progress events, bounded timeouts, and reliable recovery from stalled requests.
- **Windows & Office:** current Windows 10/11 ISO rows and Office Click-to-Run installer links are fetched from the public `massgravel/massgrave.dev` documentation repository at page load. The page also refreshes this feed every 30 minutes while open.
- **Unknown Finder:** performs real global numbering-plan parsing/validation using libphonenumber-js max metadata, showing country/flag, calling code, E.164 and national formatting, and number type when available. An optional Cloudflare Worker connects Twilio Lookup v2 Basic for a live external validity check. Truecaller is only a user-initiated official handoff; there is no private subscriber-name database.
- **LILAX products:** existing LILAX VPN product and download links.

## Interface

The interface uses light lavender and dark neon-lavender themes, a winter aurora background, responsive layouts, and seasonal snow/countdowns. Snow ends at the start of January 1, 2027 (Sri Lanka time). The header includes Christmas 2026 and New Year 2027 countdowns.

## Deploy

1. Upload the project files to the root of your GitHub repository.
2. Keep the GitHub Pages workflow at `.github/workflows/deploy.yml` enabled.
3. Push to the `main` branch. GitHub Actions publishes the static site to GitHub Pages.

No build step is required for GitHub Pages. Apple firmware search works in the browser. Xiaomi live catalogue search requires the included Cloudflare Worker to be deployed and `firmwareApiBase` configured in `config.js`; optional Twilio number verification uses the same Worker. Use the published HTTPS address for browser APIs and clipboard access.

## External services and limitations

- Public IP and approximate network metadata: [IPWho.is](https://ipwho.is/). The free endpoint is limited to 1,000 requests per day per visitor IP / shared website origin and does not include its VPN, proxy, Tor, or hosting reputation fields.
- Speed measurements: [Cloudflare Speed Test](https://github.com/cloudflare/speedtest).
- Windows / Office resource links: upstream Markdown files in [Massgrave's public documentation repository](https://github.com/massgravel/massgrave.dev).

The site does not copy or host Windows or Office installers. It reads the upstream link tables and sends visitors to the source-provided destinations. Windows LTSC documentation is linked separately. Windows 10 resources are identified as archived because Windows 10 reached end of support on October 14, 2025. Massgrave notes that Office online installers fetch the latest Click-to-Run build, while offline images can lag by several months.

A static browser page cannot reliably perform the full set of checks offered by a dedicated server-side privacy diagnostic service. In particular, definitive DNS resolver leak, proxy-port scanning, IP blacklist, data-center reputation, and network-header checks require additional backend services or paid API access. The UI links to specialist checks rather than displaying fabricated results. WebRTC results can vary because browsers may hide local candidates using mDNS or other privacy protections.

The speed test transfers approximately 12 MiB down and 5 MiB up, plus small latency probes. The displayed ping is browser HTTP round-trip time to Cloudflare, not ICMP echo latency. Jitter is the mean absolute difference between consecutive probe times. Results vary with Wi-Fi, device load, ISP routing, and test-server conditions.

## Privacy

The site does not store IP data or browser fingerprint information on a LILAX server. The visitor's browser requests metadata from IPWho.is and test traffic from Cloudflare when the relevant tools are used. The Windows / Office panel fetches public documentation from GitHub's raw content host. Apple device metadata is requested from IPSW.info; Xiaomi catalogue metadata passes through the LILAX Worker to Xiaomi's public Community catalogue. Download bytes are fetched directly by the visitor's browser from the relevant manufacturer CDN. These services receive the usual connection information needed to serve the requests.


## Firmware download center

- **Apple Firmware:** device search and firmware/build selection powered by the IPSW.info metadata API, referenced against IPSW.me and IPSW Beta. The UI displays version, build, signing state, file size, release date and available checksums. Download buttons link directly to Apple's CDN file URLs.
- **Xiaomi Firmware:** device selection, Recovery/ROM ZIP packages and Fastboot packages using Xiaomi's global Community firmware catalogue through the included Cloudflare Worker. The API integration follows the public endpoints used by the open-source XiaomiFirmwareUpdater project. Download buttons link directly to trusted Xiaomi CDN file URLs.
- **No third-party catalogue redirect in the selection flow:** users search and select devices inside LILAX. The actual multi-gigabyte files remain hosted on the manufacturer CDN; LILAX does not mirror or proxy those binaries because GitHub Pages and a serverless Worker are not appropriate storage for multi-gigabyte firmware.
- Reference sources: IPSW.me, IPSW Beta, Xiaomi Community, XM Firmware Updater, and MiFirmware.

Deploy the Worker and configure `firmwareApiBase` in `config.js` to enable Xiaomi live search. Apple catalogue search works directly from the browser. See [`docs/FIRMWARE-DOWNLOAD-SETUP.md`](docs/FIRMWARE-DOWNLOAD-SETUP.md). Always verify exact model, codename, region and package type before flashing.


## Unknown Finder and supplied TruecallerJS archive

The supplied `truecallerjs` 2.2.0 archive was reviewed. It is an unofficial Node.js client that uses OTP onboarding and undocumented Truecaller endpoints. It is not embedded in the static website because that would expose bearer credentials and would not meet Truecaller's current requirements for approved API/application use. The website instead provides a privacy-first, single-number validation and handoff to the official [Truecaller reverse phone lookup](https://www.truecaller.com/reverse-phone-number-lookup). See [`docs/TRUECALLERJS-REVIEW.md`](docs/TRUECALLERJS-REVIEW.md) for the code review notes.


## Unknown Finder V5

The Unknown Finder now has browser-side international phone metadata analysis that works without API credentials. It validates number-plan structure and formats numbers, but does not confirm active service or identify a subscriber. The optional `backend/worker.js` Cloudflare Worker provides a secure proxy to Twilio Lookup v2 Basic. Deploy it and set the URL in `config.js` to enable the **Online verification** button. Setup details are in [`docs/UNKNOWN-FINDER-SETUP.md`](docs/UNKNOWN-FINDER-SETUP.md). Never place Twilio credentials in `config.js` or browser JavaScript.
