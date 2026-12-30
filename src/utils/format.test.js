import { expect, it } from 'vitest'
import { formatAge, formatPercent, formatWait } from './format.js'

const HOUR = 3600000

it('formats readouts', () => {
  expect(formatPercent(0.4956)).toBe('49.6%')
  expect(formatAge(21.84)).toBe('21.8 days')
  expect(formatWait((22 * 24 + 16.9) * HOUR)).toBe('22d 16h')
  expect(formatWait(8 * 24 * HOUR + 1)).toBe('8d 0h')
  expect(formatWait(-5)).toBe('0d 0h')
})
