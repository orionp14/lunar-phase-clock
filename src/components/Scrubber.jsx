import { memo, useMemo } from 'react'
import { DAY, RANGE } from '../hooks/useMoonTime.js'
import { formatMark } from '../utils/format.js'
import { nextPhase } from '../utils/lunarMath.js'

const place = (days) => ({ left: `${((days + RANGE) / (2 * RANGE)) * 100}%` })
const TICKS = Array.from({ length: 2 * RANGE + 1 }, (_, i) => i - RANGE)

function phasesInRange(center, angle) {
  const found = []
  const end = center + RANGE * DAY
  for (let ms = nextPhase(center - RANGE * DAY, angle); ms <= end; ms = nextPhase(ms + DAY, angle)) {
    found.push((ms - center) / DAY)
  }
  return found
}

/** Native range input over a ruler of days, with new and full moons marked. */
export default memo(function Scrubber({ ref, center, goTo, nudge }) {
  const marks = useMemo(
    () => [
      ...phasesInRange(center, 0).map((days) => ({ days, kind: 'new' })),
      ...phasesInRange(center, 180).map((days) => ({ days, kind: 'full' })),
    ],
    [center],
  )

  // A day per arrow key, an hour with Shift, a week per page key. Home and End are native.
  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const step = e.shiftKey ? DAY / 24 : DAY
    const moves = {
      ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: 7 * DAY, PageDown: -7 * DAY,
    }
    if (!(e.key in moves)) return
    e.preventDefault()
    nudge(moves[e.key])
  }

  return (
    <div className="scrubber">
      <div className="ruler" aria-hidden="true">
        {TICKS.map((day) => (
          <i key={day} className={day === 0 ? 'tick today' : day % 5 ? 'tick' : 'tick fifth'} style={place(day)} />
        ))}
        {marks.map(({ days, kind }) => (
          <span key={`${kind}${Math.round(days)}`} className={`mark ${kind}`} style={place(days)}>
            <span data-edge={days < 3 - RANGE ? 'start' : days > RANGE - 3 ? 'end' : undefined}>{formatMark(center + days * DAY)}</span>
          </span>
        ))}
      </div>
      <input
        ref={ref}
        type="range"
        aria-label="Date"
        min={-RANGE}
        max={RANGE}
        step="any"
        defaultValue={0}
        onKeyDown={onKeyDown}
        onInput={(e) => goTo(center + Number(e.currentTarget.value) * DAY)}
      />
    </div>
  )
})
