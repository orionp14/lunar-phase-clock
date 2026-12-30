import { expect, it } from 'vitest'
import { formatAge, formatEvent, formatPercent, formatWait } from './format.js'
import { getMoon } from './lunarMath.js'

const HOUR = 3600000

it('formats readouts', () => {
  expect(formatPercent(0.4956)).toBe('49.6%')
  expect(formatAge(21.84)).toBe('21.8 days')
  expect(formatWait((22 * 24 + 16.9) * HOUR)).toBe('22d 16h')
  expect(formatWait(8 * 24 * HOUR + 1)).toBe('8d 0h')
  expect(formatWait(-5)).toBe('0d 0h')
})

it('rounds events to the nearest hour', () => {
  const { nextFullMoon } = getMoon(Date.UTC(1985, 6, 4, 12)) // a Date, at 21:45 UTC
  expect(formatEvent(nextFullMoon)).toBe(formatEvent(nextFullMoon.getTime()))
  expect(formatEvent(nextFullMoon)).toBe(formatEvent(Date.UTC(1985, 6, 31, 22)))
  const oneOClock = new Date(2026, 1, 9, 13).getTime()
  expect(formatEvent(oneOClock + 0.4 * HOUR)).toBe(formatEvent(oneOClock))
  expect(formatEvent(oneOClock - 0.4 * HOUR)).toBe(formatEvent(oneOClock))
  expect(formatEvent(oneOClock + 0.6 * HOUR)).toBe(formatEvent(oneOClock + HOUR))
  expect(formatEvent(new Date(2026, 1, 9, 23, 45).getTime())).toBe(formatEvent(new Date(2026, 1, 10).getTime()))
})
