import { expect, it } from 'vitest'
import { dateInLink, EARLIEST, FIRST_DATE, LAST_DATE, linkFor, noonOf, toDate } from './dates.js'
import { getMoon } from './lunarMath.js'

it('reads real dates in range as noon UTC', () => {
  expect(noonOf('1985-07-04')).toBe(Date.UTC(1985, 6, 4, 12))
  expect(toDate(noonOf(FIRST_DATE))).toBe(FIRST_DATE)
  expect(toDate(noonOf(LAST_DATE))).toBe(LAST_DATE)
  expect(noonOf('2024-02-29')).not.toBeNull()
})

it('ignores everything else', () => {
  const bad = ['', null, undefined, '1923-01-17', '2101-01-01', '2023-02-29', '2024-02-30', '2024-13-01',
    '2024-1-1', '04-07-1985', 'today', '1985-07-04T00:00', '+12024-01-01']
  for (const date of bad) expect(noonOf(date)).toBeNull()
  expect(dateInLink('?date=nope')).toBeNull()
  expect(dateInLink('')).toBeNull()
})

it('starts at No. 1', () => {
  expect(getMoon(EARLIEST).lunation).toBe(1)
  expect(getMoon(noonOf(FIRST_DATE)).lunation).toBe(1)
})

it('makes links that read back, and removes them', () => {
  const link = linkFor('1985-07-04', 'https://example.test/clock/?a=1&date=2000-01-01#x')
  expect(link).toBe('https://example.test/clock/?a=1&date=1985-07-04')
  expect(dateInLink(new URL(link).search)).toBe('1985-07-04')
  expect(linkFor(null, link)).toBe('https://example.test/clock/?a=1')
})
