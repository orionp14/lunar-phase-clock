// Dates chosen by the visitor, as YYYY-MM-DD. Each stands for noon UTC, so a link gives the
// same moon in every time zone.

const DAY = 86400000
export const FIRST_DATE = '1923-01-18' // the first full day of No. 1
export const LAST_DATE = '2100-12-31'
export const EARLIEST = Date.parse(`${FIRST_DATE}T00:00:00Z`)
export const LATEST = Date.parse(`${LAST_DATE}T00:00:00Z`) + DAY - 1

export const toDate = (ms) => new Date(ms).toISOString().slice(0, 10)

/** Noon UTC on a chosen date, or null if it is not a real date in range. */
export function noonOf(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return null
  const ms = Date.parse(`${date}T12:00:00Z`)
  if (Number.isNaN(ms) || toDate(ms) !== date) return null // 30 February and the like
  return ms >= EARLIEST && ms <= LATEST ? ms : null
}

/** The chosen date in a link, or null. */
export function dateInLink(search) {
  const date = new URLSearchParams(search).get('date')
  return noonOf(date) === null ? null : date
}

/** This page's address with a date, or without one if `date` is null. */
export function linkFor(date, href) {
  const url = new URL(href)
  url.hash = ''
  url.searchParams.delete('date')
  if (date) url.searchParams.set('date', date)
  return url.href
}
