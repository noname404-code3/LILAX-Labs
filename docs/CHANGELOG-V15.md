# V15 — Full-Site Winter + Horizontal Weather

- Restored one static, darkened winter background across the full page; removed the duplicate hero background layer.
- Moved Ottawa weather into a full-width horizontal dashboard directly below the hero headline/status row.
- Reorganized the dashboard into current conditions, weather metrics, hourly and seven-day forecast columns.
- Added small condition-specific icon motion for clear, cloud, rain, snow and storm states.
- Added one-shot IntersectionObserver reveal transitions without scroll event polling or a continuous animation loop.
- Reintroduced restrained snowfall with a capped particle count and transform-only animation.
- Added an animated LED/matrix LILAX footer wordmark with a Knight-Rider-like scanner.
- Added a service worker for versioned app-shell caching, offline navigation fallback and stale-while-revalidate Ottawa weather data.
- Added localStorage weather fallback for browsers where the service worker or Cache API is unavailable.

## V16 patch — Ottawa matrix clock, web ping, mobile footer and animated flags
- Fixed all hero and footer clocks to `America/Toronto` in 12-hour format with HH/MM/SS color-coded matrix digits.
- Added a 30-second same-origin HTTP round-trip display under LIVE SYSTEMS. Green: 0–100 ms; yellow: 101–250 ms; red: over 250 ms. This is browser HTTP latency, not ICMP ping.
- Kept the DEV BY OSAxERROR credit visible on mobile.
- Increased lightweight snow particle counts and ensured the snowfall layer remains visible above the page without blocking interaction.
- Added Wikimedia Commons animated GIF flag lookup for detected IP countries, with a uniform 64px square display frame and emoji fallback when Commons has no matching GIF or is unavailable. Flags link to their Commons file page when resolved.
- Bumped app asset and service-worker cache version to v16.

- Countries without a suitable animated GIF in Wikimedia Commons retain a gently animated emoji fallback so every detected country still has a visible flag indicator.

## V17 — Interface cleanup

Removed background audio and the music player, removed the clock beside LIVE SYSTEMS and the date/time from the footer, and left only the web ping in the LIVE SYSTEMS strip. See `CHANGELOG-V17.md`.
