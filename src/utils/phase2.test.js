import { describe, expect, it } from 'vitest'
import { angleBetween, describeEdition } from './craters.js'
import { dragDate } from './dragDate.js'
import { getEdition } from './editions.js'
import { elongation, nextPhase } from './lunarMath.js'

const DAY = 86400000
const START = Date.UTC(2026, 11, 30)

describe('editions', () => {
  it('has 25 to 40 separate craters, repeatable from the number alone', () => {
    for (let n = 1; n <= 2201; n += 11) {
      const { craters } = describeEdition(n)
      expect(craters.length).toBeGreaterThanOrEqual(25)
      expect(craters.length).toBeLessThanOrEqual(40)
      craters.forEach((a, i) => {
        for (const b of craters.slice(i + 1)) expect(angleBetween(a.c, b.c)).toBeGreaterThan(a.r + b.r)
      })
      expect(describeEdition(n)).toEqual(describeEdition(n))
    }
    expect(describeEdition(1286)).not.toEqual(describeEdition(1287))
  })

  it('has clean geometry and one shared outline', () => {
    const [a, b] = [1286, 1287].map((n) => getEdition(n).geometry.attributes)
    for (let i = 0; i < a.position.count; i++) {
      const size = Math.hypot(a.position.getX(i), a.position.getY(i), a.position.getZ(i))
      const normal = Math.hypot(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i))
      if (!(size > 0.9 && size < 1.05 && Math.abs(normal - 1) < 1e-4)) throw new Error(`vertex ${i}`)
      if (Math.abs(a.position.getZ(i)) < 0.14 && a.position.getX(i) !== b.position.getX(i)) throw new Error(`outline ${i}`)
    }
  })
})

describe('dragging', () => {
  it('keeps the shadow edge under the hand', () => {
    for (let d = 0; d < 60; d += 1.7) {
      const start = START + d * DAY
      const edge = (ms) => Math.cos(((elongation(ms) % 180) * Math.PI) / 180)
      const from = edge(start)
      for (const to of [-0.95, -0.4, 0, 0.6, 0.95]) expect(edge(dragDate(start, from, to))).toBeCloseTo(to, 3)
    }
  })

  it('allows for perspective: the ball point under the hand projects back to the hand', () => {
    const d = 10
    const outline = 1 / Math.sqrt(1 - 1 / d ** 2)
    const start = nextPhase(START, 90) // shadow edge at the center
    for (const to of [-0.9, -0.5, 0.3, 0.9]) {
      const lon = (elongation(dragDate(start, 0, to, d)) * Math.PI) / 180
      expect(Math.cos(lon) / (1 - Math.sin(lon) / d) / outline).toBeCloseTo(to, 3)
    }
  })

  it('goes forward to the left, back to the right, half a cycle across', () => {
    const newMoon = nextPhase(START, 0)
    expect(Math.abs(dragDate(newMoon, 1, -1) - nextPhase(newMoon + DAY, 180))).toBeLessThan(60000)
    expect(dragDate(START, 0, -0.5)).toBeGreaterThan(START)
    expect(dragDate(START, 0, 0.5)).toBeLessThan(START)
    expect(dragDate(START, 0.3, 0.3)).toBeCloseTo(START, -2)
  })
})
