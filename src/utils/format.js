const HOUR = 3600000

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
})
const eventFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
})

const dayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
})

/** A chosen date, the same in every time zone. */
export const formatDay = (ms) => dayFormat.format(ms)
/** The selected moment, in the viewer's time zone. */
export const formatDate = (ms) => dateFormat.format(ms)
/** An upcoming new or full moon, always within a month or so, so no year. */
export const formatEvent = (ms) => eventFormat.format(ms)
export const formatPercent = (share) => `${(share * 100).toFixed(1)}%`
export const formatAge = (days) => `${days.toFixed(1)} days`

/** Whole days and hours left, for example "22d 16h". */
export function formatWait(ms) {
  const hours = Math.max(0, Math.floor(ms / HOUR))
  return `${Math.floor(hours / 24)}d ${hours % 24}h`
}
