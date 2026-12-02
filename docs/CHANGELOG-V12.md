# LILAX Labs V12 — KAIRO-inspired cinematic motion

- Expanded reveal transitions to the hero, Ottawa weather and music cards, product cards, tool directory, workspace, downloads and footer.
- Added a pseudo-3D city street grid and layered skyline with separate scroll-parallax depths.
- Added a chapter progress rail, compacting sticky navigation, page transition curtain, cursor light aura and subtle pointer-based 3D card tilt.
- Enabled a page-load/refresh autoplay attempt for the bundled MP3. If audible autoplay is rejected by the browser, the first pointer or keyboard interaction attempts playback.
- Added asset query versioning (`?v=12`) to the main CSS and JavaScript to reduce stale GitHub Pages cache issues.
- Respects reduced-motion preferences; touch devices skip cursor and tilt effects.
- No third-party KAIRO assets or branding copied. Existing Ottawa weather, tools and download links are retained.

**Autoplay limitation:** Audible autoplay is controlled by each visitor's browser. The site cannot override a browser's media-engagement policy; this release attempts autoplay and starts on first interaction as fallback.
