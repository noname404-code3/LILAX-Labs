# LILAX Labs V6 — change log

- Replaced the speed test request handling with XHR progress events, single-run protection, an overall request timeout, and a 30-second no-data timeout. Failed runs show an error and unlock the test button for retry.
- Added live Apple device search and IPSW/OTA build results using the IPSW.info metadata API, with signing status, build, size, release date, checksum fields, and direct Apple CDN download links.
- Added Xiaomi Recovery ZIP and Fastboot ROM search through the included Cloudflare Worker. The Worker reads Xiaomi Community metadata, filters Recovery downloads to ZIP files, validates Xiaomi CDN hostnames, caches catalogue results, and applies a per-IP request limit.
- Added a persistent light/dark theme toggle, winter aurora image background, soft neon headline treatment, and snowfall through December 31, 2026 (Asia/Colombo).
- Added live countdowns to Christmas 2026 and New Year 2027.
- Clipped the decorative ticker and ambient elements so the page no longer gains horizontal overflow on desktop or mobile.
- Added setup documentation for deploying the Cloudflare Worker and configuring `firmwareApiBase`.

## Download behavior

LILAX does not mirror multi-gigabyte firmware. The page performs device and build selection in its own interface, then initiates a direct download from the original Apple or Xiaomi CDN URL. This avoids sending users to firmware catalogue pages while keeping the binary transfer on the vendor's file infrastructure.
