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
