# LILAX Labs V13 — Smooth Motion & Performance

- Added Lenis 1.3.29 smooth scrolling with a native-scroll fallback if the CDN is unavailable.
- Removed scroll-linked full-screen parallax transforms and large-card 3D pointer tilt.
- Replaced per-scroll section measurement with IntersectionObserver chapter tracking.
- Simplified reveal transitions: no blur filters and no persistent will-change layers.
- Reduced snow particles to 30 desktop / 14 mobile and reduced particle glow.
- Added requestAnimationFrame-coalesced pointer breeze that gently moves snowflakes at varied depths.
- Kept the hero art and city details visually stable to avoid scroll jitter.
- Honours prefers-reduced-motion and leaves native scrolling enabled when motion is reduced or Lenis fails to load.
- Cache-busted CSS and JavaScript to v13.
