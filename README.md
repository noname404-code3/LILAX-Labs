# LILAX Labs — V19

V18 removes the background soundtrack and the unwanted clock/date displays from the LIVE SYSTEMS strip and footer. The arrival panel keeps its standalone Ottawa matrix clock, while LIVE SYSTEMS displays only the web ping. This release also removes the unused audio asset and its service-worker cache entry.

A static GitHub Pages workspace with a fixed navigation header, dark cinematic interface, winter aurora background, persistent snowfall, randomized Santa sleigh flybys, Ottawa weather dashboard, and five browser-based tools.

## What's included

- **LIVE SYSTEMS:** a lightweight HTTP round-trip measurement to the current GitHub Pages origin, refreshed every 30 seconds. This is browser HTTP latency, not ICMP ping. Values are green at 0–100 ms, yellow above 100 through 250 ms, and red above 250 ms.
- **Ottawa Weather:** current conditions, feels-like temperature, today's high/low, humidity, wind, gusts, precipitation, visibility, cloud cover, pressure, dew point, UV index, six hourly points, a seven-day forecast, sunrise and sunset. Weather data refreshes from Open-Meteo using the Ottawa coordinates and local timezone. The MSN page is linked inside the card for its full forecast.
- **IP & Privacy:** public IP and network metadata, browser details, privacy checks and a best-effort animated country flag from Wikimedia Commons with an emoji fallback.
- **Speed Test:** ping, jitter, download and upload measurements using Cloudflare's public speed-test endpoints. This requires no Cloudflare account, Worker, domain or backend.
- **Windows & Office:** Windows ISO and Office download resources fetched from public upstream documentation; links open directly at their sources.
- **Apple Firmware:** Apple device/build search, signing status, version, file size and direct Apple CDN links.
- **Unknown Finder:** local phone-number parsing and formatting using libphonenumber-js. It does not identify subscribers or scrape Truecaller.
- **LILAX VPN:** product and official GitHub release links.

## Downloads

The standalone in-page Download Manager has been removed. Windows/Office resources and Apple firmware files remain direct upstream links, and the LILAX VPN installer remains linked from the product/download sections. The website does not proxy, mirror, queue or track file transfers.

## Weather source and attribution

The weather panel uses the Open-Meteo forecast API with Ottawa coordinates (45.4204, -75.6924), local timezone `America/Toronto`, metric units, and a seven-day horizon. The exact MSN Weather page supplied for Ottawa is linked in the card. Embedded weather values are supplied by Open-Meteo, not scraped from MSN.

## Deploy

1. Upload the project contents to the root of your GitHub repository.
2. Keep `.github/workflows/deploy.yml` enabled.
3. Push to `main`; GitHub Actions publishes the static site to GitHub Pages.
4. Open the site over HTTPS. The browser requests weather and public metadata from their upstream services.

No frontend build step, Cloudflare Worker or custom backend is required.

## External services and limitations

- Public IP and approximate network metadata: [IPWho.is](https://ipwho.is/).
- Country flag images: Wikimedia Commons API; availability and naming are best effort, with an emoji fallback.
- LIVE SYSTEMS ping: HTTP HEAD response time from the current page origin; this is not an ICMP echo test.
- Speed measurements: [Cloudflare Speed Test](https://github.com/cloudflare/speedtest).
- Weather: [Open-Meteo](https://open-meteo.com/) with the [MSN Ottawa forecast](https://www.msn.com/en-ph/weather/forecast/in-Ottawa,Ontario?loc=eyJsIjoiT3R0YXdhIiwiciI6Ik90dGF3YSIsImMiOiJDYW5hZGEiLCJpIjoiQ0EiLCJ0IjoxMDIsImciOiJlbi1waCIsIngiOiItNzUuNjkyNCIsInkiOiI0NS40MjA0In0%3D&weadegreetype=C) as an additional forecast page.
- Windows / Office links: [Massgrave public documentation](https://github.com/massgravel/massgrave.dev).
- Apple firmware metadata: [IPSW.info API](https://ipsw.info/api/docs), [IPSW.me](https://ipsw.me/) and [IPSW Beta](https://ipswbeta.dev/). Firmware bytes are supplied by Apple's CDN; LILAX does not mirror firmware files.
- Phone-number parsing: [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js).

A static browser page cannot reliably perform definitive DNS resolver leak, proxy-port scanning, IP blacklist, data-center reputation, or network-header checks. Number-format validity does not prove a subscriber identity or active number.

## Privacy

LILAX has no custom backend and does not store visitor files. The browser requests IP metadata from IPWho.is, speed-test data from Cloudflare's public test endpoints, weather data from Open-Meteo, resource documentation from GitHub, flag data from Wikimedia Commons, and Apple firmware metadata from IPSW.info. Phone-number formatting runs locally in the browser. No background music or audio autoplay is included. V19 fixes the header at the top of the viewport and removes the former email-lookup instrument.
