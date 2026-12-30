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

const SPACING = 1.3 // gap between craters, as a multiple of their combined radii
const BACK = -0.05 // the far side is never seen, so craters stay in front of this z

/**
 * Describe an edition. Angles are in radians on a unit sphere, camera on +z.
 * Each crater has a center `c`, radius `r`, depth, flat-floor share, and rim height and width.
 */
export function describeEdition(lunation) {
  const random = seeded(lunation)
  const between = (lo, hi) => lo + (hi - lo) * random()

  const count = Math.round(between(25, 40))
  const large = Math.round(between(2, 5))
  const medium = Math.round(between(6, 11))
  const depth = between(0.08, 0.115) // relative to crater radius
  const floor = between(0.6, 0.72)
  const rimWidth = between(0.1, 0.17)

  const craters = []
  for (let i = 0; i < count; i++) {
    let r = i < large ? between(0.19, 0.3) : i < large + medium ? between(0.09, 0.15) : between(0.04, 0.07)
    let c
    for (let tries = 1; ; tries++) {
      const z = between(BACK, 1)
      const turn = between(0, 2 * Math.PI)
      const flat = Math.sqrt(1 - z * z)
      c = [flat * Math.cos(turn), flat * Math.sin(turn), z]
      if (craters.every((o) => angleBetween(o.c, c) > (o.r + r) * SPACING)) break
      if (tries % 60 === 0) r *= 0.9 // crowded: settle for a smaller one
    }
    craters.push({
      c,
      r,
      depth: r * depth * between(0.85, 1.15),
      floor,
      rim: r * depth * between(0.08, 0.14),
      rimWidth,
    })
  }

  const warmth = between(-1, 1)
  const shade = between(0.975, 1)
  const tint = [shade, shade * (1 - 0.006 * warmth), shade * (1 - 0.009 * (1 + warmth))]
  return { craters, tint }
}

export function angleBetween(a, b) {
  return Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))
}
