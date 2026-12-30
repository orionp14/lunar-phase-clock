import { SPIN } from './view.js'

// Everything that makes one edition different from another, derived only from its number.

/** Small seeded generator (mulberry32). The same edition number always gives the same moon. */
function seeded(seed) {
  let a = Math.imul(seed, 0x9e3779b1) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const MAX_CRATERS = 96 // room for two editions at once, during a changeover
const SPACING = 1.3 // gap between craters, as a multiple of their combined radii
const POLE = 0.92 // keep clear of the poles, which never turn out of sight

const cache = new Map()

/**
 * The craters of an edition, on a unit sphere that spins about y. Each has a center `c` and
 * radius `r`. `depth` is in radii, `floor` is how flat the bottom is, `apron` the slope outside
 * the edge, and `bright` the pale dust thrown out by a young impact.
 */
export function describeEdition(lunation) {
  if (cache.has(lunation)) return cache.get(lunation)
  const random = seeded(lunation)
  const between = (lo, hi) => lo + (hi - lo) * random()

  // 25 to 40 on show at a time: the other half is turned away.
  const count = Math.round(between(54, 72))
  const large = Math.round(between(3, 6))
  const medium = Math.round(between(12, 18))
  const press = between(0.9, 1.1) // one maker's hand per edition

  const craters = []
  for (let i = 0; i < count; i++) {
    // Squaring favors the small end, as in nature: many small, few large.
    let r = i < large ? between(0.11, 0.16) : i < large + medium ? 0.06 + 0.06 * random() ** 2 : 0.016 + 0.032 * random() ** 2
    let c
    for (let tries = 1; ; tries++) {
      const y = between(-POLE, POLE)
      const turn = between(0, 2 * Math.PI)
      const flat = Math.sqrt(1 - y * y)
      c = [flat * Math.sin(turn), y, flat * Math.cos(turn)]
      if (craters.every((o) => angleBetween(o.c, c) > (o.r + r) * SPACING)) break
      if (tries % 60 === 0) r *= 0.9 // crowded: settle for a smaller one
    }
    // Old craters are worn shallow. A few young ones are still dusted white.
    const age = random()
    // Not the wide ones, nor near the poles, where streaks would show as editions change.
    const dusty = r < 0.07 && Math.abs(c[1]) < 0.7
    const depth = press * (0.2 - 0.11 * age) * (1 - 2.6 * Math.max(0, r - 0.05))
    craters.push({ c, r, depth, floor: 2.3 + 9 * r, apron: 1.6 * depth, bright: dusty ? 0.18 * Math.max(0, 1 - 5 * age) : 0 })
  }
  if (cache.size > 8) cache.clear()
  cache.set(lunation, craters)
  return craters
}

const DEG = 180 / Math.PI

/**
 * The craters on the ball at a phase angle. Around new moon one edition gives way to the next,
 * and each crater is exchanged as it passes behind the ball, so nothing is ever seen to change.
 */
export function cratersAt(lunation, angle) {
  const waxing = angle < 180
  const since = waxing ? angle : angle - 360 // degrees from the nearest new moon
  const reach = 180 / SPIN
  if (Math.abs(since) >= reach) return describeEdition(lunation)

  const gone = ({ c }) => {
    const behind = (Math.atan2(c[0], c[2]) * DEG - 180) / SPIN // when it is exactly behind
    return since >= behind + (behind < -reach ? 2 * reach : 0)
  }
  const old = describeEdition(waxing ? lunation - 1 : lunation).filter((k) => !gone(k))
  const fresh = describeEdition(waxing ? lunation : lunation + 1).filter(
    (k) => gone(k) && old.every((o) => angleBetween(o.c, k.c) > (o.r + k.r) * 1.15),
  )
  return [...old, ...fresh]
}

export function angleBetween(a, b) {
  return Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))
}
