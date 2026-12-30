const HOUR = 3600000

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
})
const eventParts = { month: 'short', day: 'numeric', hour: 'numeric' }
const hourOnly = new Intl.DateTimeFormat(undefined, eventParts)
// "1 PM" reads as a time by itself, but a 24-hour "13" needs its ":00".
const eventFormat = hourOnly.resolvedOptions().hour12
  ? hourOnly
  : new Intl.DateTimeFormat(undefined, { ...eventParts, minute: '2-digit' })

const dayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
})

const markFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

/** The day of a new or full moon, on the scrubber. */
export const formatMark = (ms) => markFormat.format(ms)
/** A chosen date, the same in every time zone. */
export const formatDay = (ms) => dayFormat.format(ms)
/** The selected moment, in the viewer's time zone. */
export const formatDate = (ms) => dateFormat.format(ms)
/** An upcoming new or full moon, always within a month or so, so no year.
 *  To the nearest hour of the viewer's clock, since the maths can be 40 minutes out. */
export function formatEvent(date) {
  const hour = new Date(Number(date) + HOUR / 2)
  hour.setMinutes(0, 0, 0)
  return eventFormat.format(hour)
}
export const formatPercent = (share) => `${(share * 100).toFixed(1)}%`
export const formatAge = (days) => `${days.toFixed(1)} days`
