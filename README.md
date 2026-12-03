# LILAX Labs — V15

V15 adds a full-site winter scene, horizontal Ottawa weather dashboard, lightweight section reveals, snowfall, animated LED footer wordmark, and offline/cache support. See `docs/CHANGELOG-V15.md`.

# LILAX Labs — V12 Cinematic Motion Edition

A static GitHub Pages workspace with a dark cinematic interface, winter aurora background, Ottawa weather dashboard, compact music player, and five browser-based tool areas.

## What's included

- **Ottawa Weather:** current conditions, feels-like temperature, today's high/low, humidity, wind, gusts, precipitation, visibility, cloud cover, pressure, dew point, UV index, six hourly points, a seven-day forecast, sunrise and sunset. Weather data refreshes every 15 minutes from Open-Meteo using the Ottawa coordinates from the supplied MSN location. The MSN page is linked inside the card for its full forecast.
- **Background Music:** the supplied `assets/lilax-weather-track.mp3` is bundled locally. The compact player includes play/pause, animated visualizer, elapsed time, duration, seeking, mute and looping. The page attempts audible autoplay on load/refresh and retries on the visitor’s first pointer or keyboard interaction if the browser blocks it.
- **IP & Privacy:** public IP and network metadata, browser details, and privacy checks.
- **Speed Test:** ping, jitter, download and upload measurements using Cloudflare's public speed-test endpoints. This requires no Cloudflare account, Worker, domain or backend.
- **Windows & Office:** Windows ISO and Office download resources fetched from public upstream documentation; links open directly at their sources.
- **Apple Firmware:** Apple device/build search, signing status, version, file size and direct Apple CDN links.
- **Unknown Finder:** local phone-number parsing and formatting using libphonenumber-js. It does not identify subscribers or scrape Truecaller.
- **LILAX VPN:** product and official GitHub release links.

## Downloads in this version

The standalone in-page Download Manager has been removed. Windows/Office resources and Apple firmware files are still available as direct upstream links, and the LILAX VPN installer remains linked from the product/download sections. The website does not proxy, mirror, queue or track file transfers.

## Weather source and attribution

The weather panel uses the Open-Meteo forecast API with Ottawa coordinates (45.4204, -75.6924), local timezone `America/Toronto`, metric units, and a seven-day horizon. The exact MSN Weather page supplied for Ottawa is linked in the card. The embedded weather values are supplied by Open-Meteo, not scraped from MSN.

## Deploy

1. Upload the project contents to the root of your GitHub repository.
2. Keep `.github/workflows/deploy.yml` enabled.
3. Push to `main`; GitHub Actions publishes the static site to GitHub Pages.
4. Open the site over HTTPS. Weather refresh uses the visitor's browser to request the public Open-Meteo endpoint.

No frontend build step, Cloudflare Worker or custom backend is required.

## External services and limitations

- Public IP and approximate network metadata: [IPWho.is](https://ipwho.is/).
- Speed measurements: [Cloudflare Speed Test](https://github.com/cloudflare/speedtest). Displayed ping is browser HTTP round-trip time, not ICMP echo latency.
- Weather: [Open-Meteo](https://open-meteo.com/) with the [MSN Ottawa forecast](https://www.msn.com/en-ph/weather/forecast/in-Ottawa,Ontario?loc=eyJsIjoiT3R0YXdhIiwiciI6Ik9udGFyaW8iLCJyMiI6Ik90dGF3YSIsImMiOiJDYW5hZGEiLCJpIjoiQ0EiLCJ0IjoxMDIsImciOiJlbi1waCIsIngiOiItNzUuNjkyNCIsInkiOiI0NS40MjA0In0%3D&weadegreetype=C) as an additional forecast page.
- Windows / Office links: [Massgrave public documentation](https://github.com/massgravel/massgrave.dev).
- Apple firmware metadata: [IPSW.info API](https://ipsw.info/api/docs), [IPSW.me](https://ipsw.me/) and [IPSW Beta](https://ipswbeta.dev/). Firmware bytes are supplied by Apple's CDN; LILAX does not mirror firmware files.
- Phone-number parsing: [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js).

A static browser page cannot reliably perform definitive DNS resolver leak, proxy-port scanning, IP blacklist, data-center reputation, or network-header checks. Number-format validity does not prove a subscriber identity or active number.

## Music rights

The MP3 supplied for this project is included in `assets/lilax-weather-track.mp3`. Before publishing the site publicly, make sure you have the necessary rights or permission to distribute and play this recording.

## Privacy

LILAX has no custom backend and does not store visitor files. The browser requests IP metadata from IPWho.is, speed-test data from Cloudflare's public test endpoints, weather data from Open-Meteo, resource documentation from GitHub, and Apple firmware metadata from IPSW.info. Phone-number formatting runs locally in the browser.


## V12 cinematic motion and soundtrack

- A restrained city-at-night 3D perspective grid shifts with page scroll.
- Sections use staggered reveal transitions; the header compacts as the visitor scrolls; navigation includes a transition curtain and the page has a chapter progress rail.
- Cards use gentle pointer-based tilt and lighting on desktop. Touch layouts and `prefers-reduced-motion` are supported.
- The soundtrack attempts audible autoplay on page load and refresh. Browser autoplay rules can reject this; the first click/tap or keyboard action then starts playback automatically.

The motion language is an original LILAX implementation inspired by the KAIRO demo's scroll-led night-city presentation. It does not reuse KAIRO branding or photographs.


## V14 motion update

See [`docs/CHANGELOG-V14.md`](docs/CHANGELOG-V14.md) for the Lenis smooth-scroll and performance changes.


## V14 performance mode

V14 removes Lenis and uses native browser scrolling to avoid a permanent animation loop. Large fixed wallpapers, backdrop blur, pointer aura, 3D tilt, and city parallax are disabled. Snow is reduced to 5 desktop / 2 mobile dots with event-driven pointer breeze; no JavaScript scroll listeners or animated scroll indicators remain. See `docs/CHANGELOG-V14.md`.
