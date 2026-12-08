# LILAX Labs V22 — Limelight Navigation & Download Restoration

- Added the CSS-only Limelight sweep to every navigation topic, using LILAX lavender/cyan theme tokens. Honors `prefers-reduced-motion`.
- Removed Santa markup, styling, and animation code completely. Existing lightweight snowfall remains.
- Restored the V19 Windows/Office selection-and-download workflow, including edition, version, language, and architecture selectors.
- Restored the V19 Apple firmware workflow: device search, firmware version filter, signed-build filter, IPSW and OTA lists, and verified Apple CDN links.
- Added isolated `downloads.js` so Windows/Apple integrations do not conflict with the page's existing inline tools.
- Windows and Office metadata load from the public Massgrave documentation feeds. Apple metadata loads from the CORS-enabled IPSW.info API; binary firmware downloads remain direct from Apple's CDN.
- Bumped the service-worker shell cache to V22 and pre-cached the new download script.

## Hosting and backend notes

This project remains compatible with static GitHub Pages hosting and does not require Cloudflare or private API keys. The website reads public upstream metadata endpoints from the visitor's browser. Large ISO/firmware bytes are downloaded from the original source/CDN and are not proxied by LILAX.
