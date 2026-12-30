# Lunar Phase Clock

One screen, no scroll. The current moon phase as a matte ceramic object, set with Swiss editorial typography. Runs entirely client-side.

## The idea

Astronomers number every lunar cycle. Each number here produces its own ceramic moon, a numbered edition that exists for about 29.5 days and is never repeated. The cycle that began on 8 December 2026 (Phoenix time) is No. 1286. The object changes at new moon, when it cannot be seen changing.

The real moon always shows the same face. This one does not, on purpose.

## Look

The background is a mid-tone warm grey, so the lit side reads lighter than the page and the unlit side reads darker. The moon should feel like an unglazed ceramic piece photographed under one hard lamp: smooth, simplified, tactile. It is not a realistic moon and not a cartoon. No glow, stars, gradients, glass or cards.

Type is one family, large against small, aligned to a hairline grid. The accent color appears only on the scrubber marker and focus rings.

## Layout

- **Top left:** phase name in display type, with the selected date beneath it.
- **Top right:** edition number, `No. 1286`, set like a catalogue entry. The `Reset to today` pill sits beneath it, only when the selected date is not today.
- **Center:** the moon, diameter about 56% of the smaller viewport side. It must never overlap text.
- **Bottom:** date scrubber, then four readouts below it in one row. On narrow screens the readouts become 2x2.
- Hairlines separate regions. Respect safe-area insets.

## Readouts

All are relative to the selected date.

| Label | Value | Second line |
|---|---|---|
| Illumination | 49.6% | |
| Lunar age | 21.8 days | |
| Next full moon | 22d 16h | actual date |
| Next new moon | 8d 0h | actual date |

Show times in the viewer's local time zone. While on today, refresh once a minute.

## Moon

- Icosphere, displaced once per edition. Merge vertices before computing normals, or it will look faceted.
- 25 to 40 craters, placed by a seeded generator: a few large, more small, spaced so they do not pile up. Each has a flat recessed floor, a soft wall and a slight raised rim. Mostly clean surface.
- `MeshStandardMaterial`, roughness 1, metalness 0. No toon material.
- One directional sun placed along `sunDirection`. Low fill from an `AmbientLight` only (a hemisphere light would reveal craters in the dark), tuned so the unlit side lands near `--moon-dark-target` and the disc stays visible at new moon.
- Tone mapping must not shift the albedo away from its token.
- Long lens (fov about 20). Camera and sun are not affected by the pointer. Parallax rotates the moon mesh only, 3 degrees at most.
- The canvas is transparent over `--bg`.

## Editions

- The crater seed is `lunation`. The same number gives the same object on every device and visit.
- Editions vary within one family: crater count, size mix, placement, depth and rim softness. Glaze tint may shift very slightly around `--moon-albedo`, but must not be noticeable on the unlit side. They should look like one maker's series.
- Keep displacement shallow enough that the outline barely changes between editions, because the outline is the one thing visible during the swap.
- Swap geometry when `lunation` of `displayDate` changes. No fade or transition; the dark hides it.
- Generate the editions in scrub range ahead of time, during idle, and cache them. Dispose of ones no longer needed.

## Type that waxes and wanes

The phase name's weight follows illumination from `--wght-new` to `--wght-full`. Set `font-weight` on the element after the `font` shorthand. Reserve the width of the longest name at full weight so nothing around it moves. Weight follows `displayDate`, not the raw input.

## Interaction

- **Drag the moon.** Dragging across the disc moves time, and the shadow edge follows the hand. Dragging left goes forward, dragging right goes back. One full diameter is half a cycle, about 14.8 days. It drives the same `targetDate` as the scrubber, with the same limits. Use pointer capture, a grab cursor and `touch-action: none` on the disc, and pause parallax while dragging. Release stops where it is, with no momentum.
- Scrubber covers 30 days either side of today, with day ticks and a stronger tick at today. Mark new and full moons on it.
- Build it on a native range input so touch and arrow keys work. Its spoken value is the date and phase name.
- `targetDate` follows the input. `displayDate` eases toward it, except while dragging the moon, when it follows directly. `displayDate` drives the scene and the readouts.
- Reset glides `displayDate` back in 900ms or less. The moon visibly runs through its phases on the way.
- With reduced motion on: no easing and no parallax.
- Render on demand only. An idle page should draw no frames.
- If WebGL is unavailable, show a flat SVG phase disc using the same angle.

## Build order

**Phase 1: moon and light.** Plain sphere, sun, fill, temporary slider.
Done when: first quarter is lit on the right, last quarter on the left, full is evenly lit, new is still visible.

**Phase 2: the object.** Craters, material, light balance, numbered editions, dragging the moon. Spend the most time here.
Done when: screenshots at new, crescent, quarter, gibbous and full all look like the same ceramic piece, editions 1284 to 1288 side by side look like one series but are clearly different, the swap at new moon cannot be spotted, and the shadow edge stays with the pointer while dragging.

**Phase 3: type and controls.** Layout, edition number, readouts, scrubber, reset, type weight.
Done when: nothing overlaps at 375x667, 768x1024 or 1440x900, digits do not jitter while scrubbing, the changing headline weight moves nothing else, and it works by keyboard alone.

**Phase 4: polish.** Parallax, reduced motion, fallback, performance.
Done when: scrubbing stays smooth on a mid-range phone, there are no network requests beyond the site's own files, and `npm test` and `npm run build` pass.

**Phase 5: find your moon.** Start only after phase 4 is approved.
- A quiet `Find your moon` control opens a single date field. Accept 18 January 1923 (the first full day of No. 1) to 31 December 2100.
- Use noon UTC for the chosen date, so a link gives the same moon in every time zone, and show the date exactly as chosen. The scrubber recenters on it, and `Reset to today` returns to the live clock.
- `Copy link` creates `?date=YYYY-MM-DD`. Opening one shows that date directly. Do not put the date in the address bar until the visitor copies a link. Ignore invalid dates.
- `Save poster` downloads a 1080x1350 PNG: the moon, edition number, phase name and date on `--bg`. Render the scene at export size rather than enlarging the screen.

Done when: a copied link shows the same date, phase and edition in another browser, and the poster is sharp with nothing clipped for the longest phase name.

## Not in v1

Southern hemisphere view, location, moonrise times, momentum, sound, stars, glow, orbit controls.
