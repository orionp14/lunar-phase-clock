import { describe, expect, it } from 'vitest'
import { angleBetween, cratersAt, describeEdition, MAX_CRATERS } from './craters.js'
import { dragDate } from './dragDate.js'
import { elongation, nextPhase, sunDirection } from './lunarMath.js'
import { pose, SPIN } from './view.js'

const DAY = 86400000
const START = Date.UTC(2026, 11, 30)

const RAD = Math.PI / 180

describe('editions', () => {
  it('has separate, pressable craters, repeatable from the number alone', () => {
    for (let n = 1; n <= 2202; n += 7) {
      const craters = describeEdition(n)
      expect(craters.length).toBeGreaterThanOrEqual(54)
      expect(craters.length).toBeLessThanOrEqual(72)
      craters.forEach((a, i) => {
        expect(Math.hypot(...a.c)).toBeCloseTo(1, 6)
        const sound = a.r > 0.005 && a.r < 0.24 && a.depth > 0.05 && a.depth < 0.25 && a.floor > 2 && a.apron > 0 && a.bright >= 0
        if (!sound) throw new Error(`edition ${n}`)
        for (const b of craters.slice(i + 1)) if (angleBetween(a.c, b.c) <= a.r + b.r) throw new Error(`overlap in ${n}`)
      })
    }
    const before = structuredClone(describeEdition(1286))
    for (let n = 1; n < 12; n++) describeEdition(n)
    expect(describeEdition(1286)).toEqual(before)
    expect(describeEdition(1286)).not.toEqual(describeEdition(1287))
  })

  it('changes craters only behind the ball', () => {
    // How far toward the viewer a crater's nearest point is, at a phase angle.
    const front = ({ c, r }, angle) => {
      const { turn } = pose(angle)
      return Math.asin(-c[0] * Math.sin(turn) + c[2] * Math.cos(turn)) + r
    }
    for (const n of [1, 773, 1286, 2201]) {
      let last = cratersAt(n, 180)
      let changes = 0
      for (let step = 1; step <= 1440; step++) {
        const angle = (180 + step / 4) % 360
        const now = cratersAt(step / 4 < 180 ? n : n + 1, angle)
        expect(now.length).toBeLessThanOrEqual(MAX_CRATERS)
        for (const k of [...last.filter((k) => !now.includes(k)), ...now.filter((k) => !last.includes(k))]) {
          changes++
          if (front(k, angle) > -5 * RAD) throw new Error(`seen to change at ${angle} in ${n}: ${front(k, angle) / RAD}`)
        }
        last = now
      }
      expect(changes).toBeGreaterThan(60)
    }
  })
})

describe('pose', () => {
  it('lights the right share, never from below, and meets itself at new moon', () => {
    for (let angle = 0; angle < 360; angle += 7) {
      const { sun } = pose(angle)
      expect(sun[2]).toBeCloseTo(sunDirection(angle)[2], 9)
      expect(sun[1]).toBeGreaterThanOrEqual(-1e-12)
      expect(Math.sign(sun[0])).toBe(Math.sign(sunDirection(angle)[0]))
    }
    expect(Math.cos(pose(360).turn)).toBeCloseTo(Math.cos(pose(0).turn), 9)
  })
})

describe('dragging', () => {
  // Where a point of the ball appears across the disc after the date changes.
  const across = (lon, d) => {
    const outline = 1 / Math.sqrt(1 - 1 / d ** 2)
    return Math.sin(lon) / (1 - Math.cos(lon) / d) / outline
  }
  const turnOf = (ms) => pose(elongation(ms)).turn

  it('keeps the grabbed point of the surface under the hand, perspective included', () => {
    const d = 10
    for (let day = 0; day < 60; day += 3.7) {
      const start = START + day * DAY
      for (const to of [-0.9, -0.5, 0, 0.3, 0.9]) {
        const turned = turnOf(dragDate(start, 0, to, d)) - turnOf(start) // the grabbed point began in the middle
        expect(across(turned, d)).toBeCloseTo(to, 3)
      }
    }
  })

  it('goes forward to the left, back to the right, half a turn across', () => {
    const newMoon = nextPhase(START, 0)
    const end = nextPhase(newMoon + DAY, 180 / SPIN)
    expect(Math.abs(dragDate(newMoon, 1, -1) - end)).toBeLessThan(60000)
    expect(dragDate(START, 0, -0.5)).toBeGreaterThan(START)
    expect(dragDate(START, 0, 0.5)).toBeLessThan(START)
    expect(dragDate(START, 0.3, 0.3)).toBeCloseTo(START, -2)
  })
})
