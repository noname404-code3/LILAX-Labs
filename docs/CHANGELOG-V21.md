# LILAX Labs V21 — Whiplash header wordmark

- Converted the header's LILAX text into five individually indexed letters using the `fx-smear` class and inline `--i` values.
- Applied the Whiplash keyframes: 2.9s duration, `.16,.9,.3,1` easing, 70ms per-letter stagger, specified smear/squash/hold/exit stages, and pink/cyan accent tokens.
- Kept the existing circular brand mark and `回路 / LABS` subtitle unchanged.
- Resized the display font to 16px to fit the existing header while retaining the supplied motion, timing, and colours.
- Added a reduced-motion rule that shows the letters without animation.
- No JavaScript or external dependency was added for the effect.
- Bumped the service-worker shell cache from v20 to v21.
