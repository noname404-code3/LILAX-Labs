# LILAX Labs V14 — Low-power rendering fix

- Removed Lenis and its always-running RAF loop; scrolling now uses the browser's native compositor path.
- Removed the duplicate full-viewport wallpaper, fixed grid overlay, cursor aura, city parallax, 3D tilt, blur reveals, and large-area backdrop filters.
- Kept one static hero background and the existing weather, music, and five tools; removed reveal observers and per-scroll nav resizing.
- Reduced snowfall to 5 particles on desktop and 2 on mobile (fewer on detected low-power devices); removed particle glow and perpetual pointer animation.
- Pointer breeze now updates a small number of CSS variables only when the pointer moves.
- Added content-visibility for long off-screen sections, reduced the music visualizer to five lightweight bars, and kept reduced-motion support.

This is a code-level performance pass. Test on the target computer after deployment because GPU usage depends on the browser, graphics driver, hardware acceleration setting, and display.
