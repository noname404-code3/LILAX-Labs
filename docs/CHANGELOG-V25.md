# LILAX Labs V25 — Pew-Pew Tool Headings

- Replaced the Cipher animation on all five home tool cards and all five tool workspace headings with the CSS-only Pew-Pew letter-fire and impact-spark effect.
- Each heading uses per-character markup with sequential `--i` indices and a matching accessible label.
- Preserved the site palette: `--ink` is the pale foreground, `--ink-2` maps to LILAX violet, and `--ink-3` maps to LILAX cyan.
- Added responsive heading-size overrides so the animation fits the existing card and workspace layouts. The keyframe timing, stagger interval, motion, spark and colour behavior follow the supplied effect.
- Added a `prefers-reduced-motion: reduce` fallback that displays stable text without spark effects.
- Bumped the service-worker shell cache from v24 to v25. All V24 hero, navigation, footer and Windows/Apple download functionality remains unchanged.

## Deploy

Replace the repository contents with this ZIP's `LILAX-Labs-main/` contents and push to the GitHub Pages deployment branch. Hard-refresh the site after deployment.
