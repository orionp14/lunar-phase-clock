import { useEffect, useRef, useState } from 'react'
import { FIRST_DATE, LAST_DATE, noonOf, toDate } from '../utils/dates.js'

const DAY = 86400000
const PAUSE = 700 // ms without typing before a date that may be half changed is taken as meant
const SIZE = { month: 2, day: 2, year: 4 }
const HINT = { month: 'MM', day: 'DD', year: 'YYYY' }
const NAME = { month: 'Month', day: 'Day', year: 'Year' }
const LIMITS = `${FIRST_DATE.slice(0, 4)} to ${LAST_DATE.slice(0, 4)} only`

// The order people here write a date in.
const ORDER = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: '2-digit', day: '2-digit' })
  .formatToParts(0)
  .map((part) => part.type)
  .filter((type) => type in SIZE)

const split = (date) => {
  const [year = '', month = '', day = ''] = date?.split('-') ?? []
  return { year, month, day }
}

/** One step up or down in a part of a date, such as the same day next month. */
function step(date, part, by) {
  const next = new Date(noonOf(date))
  if (part === 'day') return toDate(+next + by * DAY)
  const day = next.getUTCDate()
  next.setUTCDate(1)
  if (part === 'month') next.setUTCMonth(next.getUTCMonth() + by)
  else next.setUTCFullYear(next.getUTCFullYear() + by)
  const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate()
  next.setUTCDate(Math.min(day, last))
  return toDate(+next)
}

/**
 * Type a date straight through; the moon goes there as soon as its last part is complete.
 * `start` is the date to change, if there is one.
 */
export default function DateField({ start, onFind, onClose }) {
  const [parts, setParts] = useState(() => split(start))
  const [problem, setProblem] = useState(null)
  const boxes = useRef({}).current
  const shown = useRef(start) // where the moon is, or is going
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])

  const move = (part, by) => {
    const next = boxes[ORDER[ORDER.indexOf(part) + by]]
    next?.focus()
    return Boolean(next)
  }

  /** Show `next`, and go there once typing pauses. */
  const changeSoon = (next) => {
    clearTimeout(timer.current)
    setParts(next)
    setProblem(null)
    timer.current = setTimeout(() => change(next), PAUSE)
  }

  /** Show `next`, and go there if it is a whole date. Returns whether it is. */
  const change = (next, asked = false) => {
    clearTimeout(timer.current)
    setParts(next)
    const whole = next.year.length === 4 && +next.month && +next.day
    const date = `${next.year}-${next.month.padStart(2, '0')}-${next.day.padStart(2, '0')}`
    const good = whole && noonOf(date) !== null
    if (good && date !== shown.current) {
      shown.current = date
      onFind(date)
    }
    if (good || (!whole && !asked)) setProblem(null)
    else if (!whole) setProblem('Not finished')
    else setProblem(Number.isNaN(Date.parse(date)) || toDate(Date.parse(date)) !== date ? 'No such day' : LIMITS)
    return good
  }

  /** Take what was typed in `part`. Digits it has no room for run on into the next. */
  const type = (part, text) => {
    let digits = text.replace(/\D/g, '')
    if (digits.length < parts[part].length) {
      changeSoon({ ...parts, [part]: digits })
      return
    }
    const next = { ...parts }
    let at = ORDER.indexOf(part)
    for (; digits && at < ORDER.length; at++) {
      const here = ORDER[at]
      // No month starts with 2 to 9, and no day with 4 to 9, so those are finished already.
      const alone = +digits[0] > { month: 1, day: 3, year: 9 }[here]
      next[here] = alone ? `0${digits[0]}` : digits.slice(0, SIZE[here])
      digits = digits.slice(alone ? 1 : SIZE[here])
      if (next[here].length < SIZE[here]) break
    }
    if (at === ORDER.length) change(next)
    else changeSoon(next)
    boxes[ORDER[Math.min(at, ORDER.length - 1)]].focus()
  }

  const onKeyDown = (part) => (e) => {
    const { value, selectionStart: from, selectionEnd: to } = e.currentTarget
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const now = `${parts.year}-${parts.month}-${parts.day}`
      const next = noonOf(now) === null ? toDate(Date.now()) : step(now, part, e.key === 'ArrowUp' ? 1 : -1)
      if (noonOf(next) !== null) change(split(next))
    } else if (e.key === 'Backspace' && !value) {
      if (move(part, -1)) e.preventDefault()
    } else if (e.key === 'ArrowLeft' && to === 0) {
      if (move(part, -1)) e.preventDefault()
    } else if ((e.key === 'ArrowRight' && from === value.length) || (/^[/.\- ]$/.test(e.key) && value)) {
      if (move(part, 1) || e.key !== 'ArrowRight') e.preventDefault()
    }
  }

  const onPaste = (e) => {
    const numbers = e.clipboardData.getData('text').match(/\d+/g) ?? []
    if (numbers.length !== 3) return
    e.preventDefault()
    const order = numbers[0].length === 4 ? ['year', 'month', 'day'] : ORDER
    const next = Object.fromEntries(order.map((part, i) => [part, numbers[i].padStart(2, '0').slice(0, SIZE[part])]))
    change(next)
  }

  return (
    <form
      className="date-field"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (change(parts, true)) onClose()
      }}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="date-boxes" role="group" aria-label="Date of your moon" data-problem={problem ? '' : undefined}>
        {ORDER.map((part, i) => (
          <span key={part}>
            {i > 0 && <i aria-hidden="true">/</i>}
            <input
              ref={(box) => {
                boxes[part] = box
              }}
              className={part}
              autoFocus={i === 0}
              inputMode="numeric"
              autoComplete="off"
              aria-label={NAME[part]}
              aria-describedby="date-help"
              aria-invalid={problem ? true : undefined}
              placeholder={HINT[part]}
              value={parts[part]}
              onChange={(e) => type(part, e.target.value)}
              onKeyDown={onKeyDown(part)}
              onPaste={onPaste}
              onFocus={(e) => e.target.select()}
            />
          </span>
        ))}
      </div>
      <p id="date-help" className="date-help" role="status">{problem}</p>
      <button type="submit" className="unseen" tabIndex={-1}>Show this moon</button>
    </form>
  )
}
