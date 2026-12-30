import { describe, expect, it } from 'vitest'
import * as Astro from 'astronomy-engine' // dev-only reference, never import in app code
import { getMoon, phaseName, sunDirection } from './lunarMath.js'

const DAY = 86400000
const HOUR = 3600000
const START = Date.UTC(2026, 0, 1)
const END = Date.UTC(2032, 0, 1)

describe('lunarMath against astronomy-engine, 2026-2031', () => {
  it('illumination is within 1 point', () => {
    let worst = 0
    for (let t = START; t < END; t += DAY / 4) {
      const truth = (1 - Math.cos((Astro.MoonPhase(new Date(t)) * Math.PI) / 180)) / 2
      worst = Math.max(worst, Math.abs(getMoon(t).illumination - truth))
    }
    expect(worst).toBeLessThan(0.01)
  })

  it('next new and full moons are within 1 hour and always ahead', () => {
    for (const [key, target] of [['nextNewMoon', 0], ['nextFullMoon', 180]]) {
      let event = Astro.SearchMoonPhase(target, new Date(START), 40).date
      while (+event < END) {
        const got = getMoon(+event - 10 * DAY)[key]
        expect(Math.abs(got - event)).toBeLessThan(HOUR)
        event = Astro.SearchMoonPhase(target, new Date(+event + 5 * DAY), 40).date
      }
      for (let t = START; t < END; t += DAY / 3) {
        const wait = getMoon(t)[key] - t
        expect(wait).toBeGreaterThan(0)
        expect(wait).toBeLessThan(30 * DAY)
      }
    }
  })

  it('age stays inside one cycle', () => {
    for (let t = START; t < END; t += DAY / 3) {
      const { ageDays } = getMoon(t)
      expect(ageDays).toBeGreaterThanOrEqual(0)
      expect(ageDays).toBeLessThan(30)
    }
  })
})

it('numbers lunations without gaps or repeats, 1923-2100', () => {
  let event = Astro.SearchMoonPhase(0, new Date(Date.UTC(1923, 0, 10)), 40).date
  for (let n = 1; +event < Date.UTC(2101, 0, 1); n++) {
    expect(getMoon(+event + 2 * HOUR).lunation).toBe(n)
    const next = Astro.SearchMoonPhase(0, new Date(+event + 5 * DAY), 40).date
    expect(getMoon(+next - 2 * HOUR).lunation).toBe(n)
    event = next
  }
})

it('names phases', () => {
  expect([0, 45, 90, 135, 180, 225, 270, 315, 359].map(phaseName)).toEqual([
    'New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
    'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent', 'New Moon',
  ])
})

it('lights the right side at first quarter and the front at full', () => {
  expect(sunDirection(90)[0]).toBeCloseTo(1)
  expect(sunDirection(180)[2]).toBeCloseTo(1)
})

it('reads last quarter on 30 Dec 2026', () => {
  const m = getMoon(Date.UTC(2026, 11, 30, 20, 4))
  expect(m.phaseName).toBe('Last Quarter')
  expect(m.illumination).toBeCloseTo(0.495, 2)
  expect(m.lunation).toBe(1286)
})
