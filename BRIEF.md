# Lunar Phase Clock

One screen, no scroll. The current moon phase as a finely detailed moon on near-black, with a few quiet words around it. Clean, smooth and simple. Runs entirely client-side.

All five build phases are finished. This describes the design as built.

## The idea

Astronomers number every lunar cycle. Each number here produces its own moon, a numbered edition that exists for about 29.5 days and is never repeated. The cycle that began on 8 December 2026 (Phoenix time) is No. 1286. Around new moon one edition gives way to the next, and each crater is exchanged while it is behind the ball, so nothing is ever seen to change.

The real moon always shows the same face. This one spins, on purpose.

## Look

The background is dark graphite. The moon is pale and matte, with real-looking terrain, and its dark side stays readable. A faint, gradual glow lies behind it, leaning to the lit side and growing with the phase. No stars, glass, cards or pills.

Type is Geist, large for the phase name and small for everything else, with Geist Mono for dates on the ruler and for the poster's data. The accent color appears only on the ruler's handle, focus rings and date errors.

When in doubt, show less.

## Layout

- **Top:** edition number on the left, the date in the center, plain text actions on the right. On phones the date has its own line below.
- **Center:** the moon, filling 91% of the space it has, or all of it on short screens. It must never overlap text.
- **Bottom:** phase name on the left and two facts on the right, percent lit and age in days. Beneath them, the ruler.
- Respect safe-area insets. Enlarged text gets the layout of a smaller screen.

The next full and new moon are dated on the ruler, and spelled out only for screen readers. While on today, everything refreshes once a minute, in the viewer's time zone.

## Moon

- A smooth ball. Craters, their shadows and the light are worked out per pixel. Finer terrain is baked once into a cube map.
- 54 to 72 craters per edition, about half on show at a time: a few wide, many small. They have no raised lips, which look like suction cups. Wide ones flatten as the shadow edge crosses them, or they look like bites.
- The ball spins twice per cycle while the lamp moves slowly round, so the surface rolls through the shadow edge.
- `flat` rendering, no tone mapping, so the albedo stays on its token. The unlit side lands near `--moon-dark-target`.
- Camera and sun are not affected by the pointer. Parallax leans the ball only, 3 degrees at most.

## Editions

- The crater seed is `lunation`. The same number gives the same moon on every device and visit.
- Editions vary in crater count, size, placement and depth. The broad dark plains are the same on all of them, so they look like one series.

## Interaction

- **Drag the moon.** The surface follows the hand and time moves with it: left goes forward, right goes back. Letting go mid-movement coasts to a stop. A plain click does nothing.
- **Ruler.** 30 days either side of its center, built on a native range input. Arrow keys move a day, with Shift an hour, page keys a week. Its spoken value is the date and phase name.
- **Change the date.** The date, or `Find your moon`, turns into a field in place. Accepts 18 January 1923 (the first full day of No. 1) to 31 December 2100. The moon goes there when the date is complete or typing pauses, never to a half-typed date. Enter or Escape closes it.
- **Today** appears only when away from today, and glides back.
- The phase name dissolves from one to the next.
- `displayDate` eases toward `targetDate` and drives everything on screen. Long jumps start within a cycle of their end.
- With reduced motion on: no easing, coasting, parallax or entrance.
- Render on demand only. An idle page draws no frames.
- If WebGL is unavailable, a flat SVG phase disc uses the same angle.

## Links and posters

- A chosen date stands for noon UTC, so a link gives the same moon in every time zone.
- `Copy link` creates `?date=YYYY-MM-DD`. The address bar holds a date only after a link is opened or copied. Invalid dates are ignored.
- `Save poster` downloads a 1080x1350 PNG: the moon, edition number, phase name and date, rendered at export size.

## Before calling a change done

Nothing overlaps at 320x568, 375x667, 768x1024, 844x390 or 1440x900, with the date field open and its longest error showing. It works by keyboard alone. There are no network requests beyond the site's own files. `npm test` and `npm run build` pass.

## Still to do

- Try it on a real phone, and in Safari and Firefox.
- Publish to GitHub Pages. `.github/workflows/publish.yml` does it on every push to main.

## Not in v1

Southern hemisphere view, location, moonrise times, sound, stars, orbit controls.
