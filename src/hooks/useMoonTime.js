import { useEffect, useMemo, useRef, useState } from 'react'
import { EARLIEST, LATEST, noonOf } from '../utils/dates.js'
import { elongation, nextPhase } from '../utils/lunarMath.js'
import { reducedMotion } from '../utils/motion.js'

export const DAY = 86400000
export const RANGE = 30 // days either side of the scrubber's center
const MINUTE = 60000
const FOLLOW = 70 // ms, how closely the display trails the scrubber
const COAST = 340 // ms, how slowly the ball comes to rest after a throw
const FARTHEST = 9 * DAY // of one throw

const glideTime = (distance) => 700 + 25 * Math.min(30, Math.abs(distance) / DAY) // ms
const glideCurve = (t) => 1 - (1 - t ** 1.6) ** 3.2 // eases in, then settles slowly

/**
 * Where a glide to `to` begins. A jump of years would flash through hundreds of editions, so
 * it starts within a cycle of its end instead, at the phase now showing: the light carries on.
 */
function glideStart(from, to) {
  if (Math.abs(to - from) <= 2 * RANGE * DAY) return from
  const cycleBefore = to - 29 * DAY
  return nextPhase(to > from ? cycleBefore : to, elongation(from))
}

/**
 * Two times: `target` is what the visitor asked for, `displayDate` eases toward it and drives
 * everything on screen. Neither is React state. `center` is the middle of the scrubber: the
 * present, or noon UTC on a `found` date. `paint({ display, thumb, target, center, found })`
 * runs on every change. `center`, `found` and `live` are state because they change rarely.
 */
export function useMoonTime(paint, linkedDate) {
  const [center, setCenter] = useState(() => noonOf(linkedDate) ?? Date.now())
  const [found, setFound] = useState(linkedDate)
  const [live, setLive] = useState(!linkedDate) // following the clock
  const displayDate = useRef(center)
  const latestPaint = useRef(paint)
  latestPaint.current = paint

  const time = useMemo(() => {
    const t = { center, target: center, found: linkedDate, frame: 0, following: false, speed: 0, ease: FOLLOW }

    const show = (ms, thumb) => {
      displayDate.current = ms
      latestPaint.current({ display: ms, thumb, target: t.target, center: t.center, found: t.found })
    }
    const stop = () => {
      cancelAnimationFrame(t.frame)
      t.frame = 0
      t.speed = 0
    }
    const animate = (step) => {
      cancelAnimationFrame(t.frame)
      const tick = (at) => {
        t.frame = step(at) ? requestAnimationFrame(tick) : 0
      }
      t.frame = requestAnimationFrame(tick)
    }

    // A critically damped spring: starts and stops without a jerk and never overshoots.
    const follow = () => {
      let last
      animate((at) => {
        const elapsed = last === undefined ? 16 : at - last
        last = at
        const gap = displayDate.current - t.target
        const pull = t.speed + gap / t.ease
        const fade = Math.exp(-elapsed / t.ease)
        const left = (gap + pull * elapsed) * fade
        t.speed = pull * fade - left / t.ease
        const done = Math.abs(left) < MINUTE && Math.abs(t.speed) * 100 < MINUTE
        if (done) t.speed = 0
        const now = done ? t.target : t.target + left
        show(now, t.ease === COAST ? now : t.target)
        return !done
      })
      t.following = true
    }

    /** Move the scrubber's center and glide the moon to it. */
    const recenter = (ms, date) => {
      t.center = t.target = ms
      t.found = date
      setCenter(ms)
      setFound(date)
      setLive(!date)
      if (reducedMotion()) {
        stop()
        show(ms, ms)
        return
      }
      const from = glideStart(displayDate.current, ms)
      const length = glideTime(ms - from)
      t.speed = 0
      let start
      animate((at) => {
        start ??= at
        const share = Math.min(1, (at - start) / length)
        const now = share === 1 ? t.target : from + (t.target - from) * glideCurve(share)
        show(now, now)
        return share < 1
      })
      t.following = false
    }

    return {
      /** Go to `ms`, eased unless `direct`. Stays inside the scrubber and the known editions. */
      goTo(ms, direct = false) {
        const first = Math.max(EARLIEST, t.center - RANGE * DAY)
        const last = Math.min(LATEST, t.center + RANGE * DAY)
        t.target = Math.min(last, Math.max(first, ms))
        if (Math.abs(t.target - t.center) < MINUTE) t.target = t.center
        setLive(!t.found && t.target === t.center)
        if (direct || reducedMotion()) {
          stop()
          show(t.target, t.target)
        } else {
          t.ease = FOLLOW
          if (!t.frame || !t.following) follow()
        }
      },
      /** Let go of the ball at `speed`, in ms of date per ms. It coasts to a stop. */
      release(speed) {
        if (reducedMotion()) return
        const reach = Math.min(FARTHEST, Math.max(-FARTHEST, speed * COAST))
        const from = displayDate.current
        this.goTo(from + reach)
        t.ease = COAST
        t.speed = (t.target - from) / COAST // exactly enough to arrive
      },
      /** Step from the last requested time, so quick key presses add up. */
      nudge(ms) {
        this.goTo(t.target + ms)
      },
      /** The time asked for, which the moon may still be on its way to. */
      asked: () => t.target,
      /** End any animation now and return the settled time. */
      settle() {
        stop()
        show(t.target, t.target)
        return t.target
      },
      /** Center on a chosen date. */
      find: (date) => recenter(noonOf(date), date),
      /** Glide back to the live clock. */
      reset: () => recenter(Date.now(), null),
      /** Catch up with the clock. Leaves a running animation alone. */
      refresh() {
        if (t.frame) return
        t.center = t.target = Date.now()
        setCenter(t.center)
        show(t.center, t.center)
      },
      repaint: () => show(displayDate.current, t.target),
      stop,
    }
  }, [])

  useEffect(() => {
    if (!live) return
    let timer
    const wait = () => {
      timer = setTimeout(() => {
        time.refresh()
        wait()
      }, MINUTE - (Date.now() % MINUTE))
    }
    const wake = () => document.visibilityState === 'visible' && time.refresh()
    wait()
    document.addEventListener('visibilitychange', wake)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [live, time])

  useEffect(() => time.stop, [time])

  return { center, found, live, displayDate, time }
}
