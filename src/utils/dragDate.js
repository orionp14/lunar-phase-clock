import { elongation } from './lunarMath.js'
import { SPIN } from './view.js'

const MS_PER_DEG = (29.53058867 * 86400000) / 360 // mean rate: first guess and solver slope only
const signed = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180

/**
 * Longitude under the hand, in degrees from the right edge. `u` runs from 1 at the right
 * edge of the disc to -1 at the left. `distance` is the camera's, in moon radii: a nearby
 * camera magnifies the middle of the ball, so follow the line of sight to the surface.
 * Past the edge, continue at a steady rate.
 */
function sweep(u, distance) {
  const w = 1 / distance
  const s = Math.min(1, Math.max(-1, u))
  const t = (1 - w * Math.sqrt(1 - s * s)) / (1 + (s * s * w * w) / (1 - w * w))
  const x = (t * s) / Math.sqrt(1 - w * w)
  return (Math.acos(Math.min(1, Math.max(-1, x))) * 180) / Math.PI + (s - u) * 90
}

/**
 * The date after dragging from `from` to `to` (disc units) starting at `startMs`.
 * The surface turns with the hand, like a globe. The Moon does not move at a constant rate, so
 * solve for the date that has the wanted phase.
 */
export function dragDate(startMs, from, to, distance = Infinity) {
  const turn = (sweep(to, distance) - sweep(from, distance)) / SPIN
  const target = elongation(startMs) + turn
  let ms = startMs + turn * MS_PER_DEG
  for (let i = 0; i < 8; i++) ms -= signed(elongation(ms) - target) * MS_PER_DEG
  return ms
}
