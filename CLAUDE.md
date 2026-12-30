# Lunar Phase Clock: working rules

Read BRIEF.md before starting. Build one phase at a time, then stop and show the result.

- `src/utils/lunarMath.js` is finished and tested. Do not rewrite it or swap in a fixed synodic cycle. Run `npm test` if you touch it.
- Every readout and the sun light come from `getMoon(displayDate)`. No second source of phase.
- All colors, type and spacing come from `src/styles/tokens.css`. Change a token, not a one-off value.
- `lunation` from `getMoon` is both the edition number on screen and the only crater seed. Never use `Math.random()` for the moon.
- Animate the date, never the phase angle, or the light spins backward across new moon.
- Per-frame values live in refs, not React state.
- `astronomy-engine` is for tests only.
- No network requests, image textures, Framer Motion or Tailwind. Ask before adding any dependency, drei included.
- Look at the page in a browser at 375x667 and 1440x900 before calling a phase done.
- If `reference/` contains images, match their mood, not their layout or content.
