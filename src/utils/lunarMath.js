// Moon phase from the Sun-Moon elongation (mean value + main periodic terms, Meeus).
// 0 = new, 90 = first quarter, 180 = full, 270 = last quarter.
// Everything on screen, including the light direction, must derive from this one angle.

const DAY = 86400000
const RAD = Math.PI / 180
const SYNODIC = 29.53058867 // mean cycle: used only as a first guess and a solver slope
const DEG_PER_MS = 360 / (SYNODIC * DAY)

const mod360 = (x) => ((x % 360) + 360) % 360
const signed = (x) => mod360(x + 180) - 180
const sin = (deg) => Math.sin(deg * RAD)

/** Sun-Moon elongation in degrees, 0 to 360. */
export function elongation(ms) {
  const T = (ms / DAY + 2440587.5 - 2451545) / 36525
  const D = 297.8501921 + 445267.1114034 * T // mean elongation
  const Ms = 357.5291092 + 35999.0502909 * T // Sun's mean anomaly
  const Mm = 134.9633964 + 477198.8675055 * T // Moon's mean anomaly
  return mod360(
    D + 6.289 * sin(Mm) - 2.1 * sin(Ms) + 1.274 * sin(2 * D - Mm) +
      0.658 * sin(2 * D) + 0.214 * sin(2 * Mm) + 0.11 * sin(D),
  )
}

function refine(ms, target) {
  for (let i = 0; i < 12; i++) ms -= signed(elongation(ms) - target) / DEG_PER_MS
  return ms
}

/** First moment after `ms` when the elongation reaches `target` degrees. */
export function nextPhase(ms, target) {
  const guess = ms + mod360(target - elongation(ms)) / DEG_PER_MS
  const t = refine(guess, target)
  return t > ms ? t : refine(t + SYNODIC * DAY, target)
}

/** Most recent new moon at or before `ms`. */
export function previousNewMoon(ms) {
  const t = refine(ms - elongation(ms) / DEG_PER_MS, 0)
  return t <= ms ? t : refine(t - SYNODIC * DAY, 0)
}

const EPOCH_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) // new moon that began lunation 953

/** Brown Lunation Number: 1 began on 17 Jan 1923. Used as the edition number and crater seed. */
export function lunationNumber(ms) {
  return Math.round((previousNewMoon(ms) - EPOCH_NEW_MOON) / (SYNODIC * DAY)) + 953
}

const NAMES = [
  'New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
  'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent',
]
const WINDOW = 6.1 // degrees, about half a day either side of a principal phase

export function phaseName(angle) {
  const quarter = Math.round(angle / 90)
  if (Math.abs(angle - quarter * 90) <= WINDOW) return NAMES[(quarter % 4) * 2]
  return NAMES[Math.floor(angle / 90) * 2 + 1]
}

/** Unit vector from moon to sun. Camera on +z, north up. First quarter is lit on the right. */
export function sunDirection(angle) {
  return [Math.sin(angle * RAD), 0, -Math.cos(angle * RAD)]
}

export function getMoon(date) {
  const ms = +date
  const angle = elongation(ms)
  return {
    angle,
    phaseName: phaseName(angle),
    lunation: lunationNumber(ms),
    illumination: (1 - Math.cos(angle * RAD)) / 2, // 0 to 1
    ageDays: (ms - previousNewMoon(ms)) / DAY,
    nextNewMoon: new Date(nextPhase(ms, 0)),
    nextFullMoon: new Date(nextPhase(ms, 180)),
    sunDirection: sunDirection(angle),
  }
}
