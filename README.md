# LILAX Labs — Official Index + V21 Whiplash Wordmark

This package uses the user's supplied official `index.html` as the authoritative website page. Its CSS and application JavaScript are embedded in that file; the older `style.css` and `script.js` assets from the V19 archive are retained for reference but are not loaded by this official index.

## V20 and V21 updates

- Replaced the archive's previous page with the supplied official index, preserving its sections, five-tool layout, Ottawa weather, footer credit, and existing visual design.
- Fixed the navigation header to the top of the viewport. The page measures the header height at runtime so the mobile two-row navigation reserves the correct space and does not cover content.
- Rebuilt Santa's flight using the Web Animations API: a five-second horizontal flight across the entire viewport, randomized left/right direction and vertical lane, with an approximately 8–12 second start-to-start interval. The animation is hidden while the browser tab is in the background.
- Kept the snowfall as a fixed full-viewport overlay so it remains visible while scrolling. Flake count and pixel ratio are capped for performance, and animation pauses when the tab is hidden.
- Kept the official page's existing LIVE SYSTEMS display as ping only; no clock was added beside it. The standalone local clock and footer content remain as supplied.
- The official index retains the five tools from your supplied page.

## Deploy

1. Extract the ZIP.
2. Replace the contents of your GitHub repository with the contents of `LILAX-Labs-main/`.
3. Commit and push to `main` (or your configured GitHub Pages deployment branch).
4. Open the site and perform a hard refresh (`Ctrl+F5`) so the updated page is loaded.

No Cloudflare Worker or custom backend is required for these UI changes.

## Included assets

The official index uses `assets/winter-aurora.webp` as its cinematic background. Other legacy assets and documentation from the supplied V19 archive are retained, but the official page is self-contained for CSS and application JavaScript.


## V21 wordmark update

- Replaced only the header's static LILAX text with the five-letter `fx-smear` Whiplash wordmark; the circular logo and `回路 / LABS` subtitle remain unchanged.
- The wordmark uses the supplied staggered 2.9-second CSS keyframes, pink/cyan accent tokens, and `prefers-reduced-motion` fallback.
- No JavaScript or external animation library was added for the effect. The 16px wordmark sizing keeps the existing compact header layout.
- Bumped the service-worker shell cache to v21 so the new index is fetched after deployment.


## Latest update — V22

V22 adds the CSS-only Limelight nav animation, removes Santa, and restores the Windows/Office and Apple firmware selection/download panels. See `docs/CHANGELOG-V22.md`.


## Latest update — V23

V23 replaces the loader title with the CSS-only Loud effect and every Limelight navigation label with the CSS-only Glitchcore RGB-slice effect. Both respect reduced-motion preferences. The Windows/Office and Apple firmware download workspaces remain from V22; Santa remains removed. See `docs/CHANGELOG-V23.md`.


## Latest update — V24

V24 adds CSS-only Bisect, Teletype, Cipher, Pendulum and Topographic text treatments across the hero, tool directory, workspace headings and footer. Reduced-motion settings disable the animations. See `docs/CHANGELOG-V24.md`.


## Latest update — V25

V25 replaces the Cipher treatment on all tool headings with the CSS-only Pew-Pew effect, including per-letter impact sparks, LILAX lavender/cyan accents, responsive sizing, and reduced-motion support. The hero, navigation, footer and Windows/Apple download tools remain as in V24. See `docs/CHANGELOG-V25.md`.


## V29 update

- Apple firmware now loads full IPSW and OTA history from the dedicated IPSW.info archive endpoints, includes unsigned older packages by default, and provides separate beta IPSW and beta OTA catalogue paths through IPSWDL.
- Beta lookup has a browser-safe OTA fallback and a documented external beta browser for unavailable beta builds. Direct Apple CDN links are validated as HTTPS.
- Products page/navigation removed; the LILAX VPN installer remains under Downloads.
- Added mobile collapsible navigation and responsive layouts, plus About, Privacy Policy and Terms & Conditions sections.
- About headings use the CSS-only Gold-Foil treatment.
