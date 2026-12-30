import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import FindMoon from './components/FindMoon.jsx'
import Moon from './components/Moon.jsx'
import Scrubber from './components/Scrubber.jsx'
import { DAY, RANGE, useMoonTime } from './hooks/useMoonTime.js'
import { dateInLink, linkFor, noonOf, toDate } from './utils/dates.js'
import { formatAge, formatDate, formatDay, formatEvent, formatPercent, formatWait } from './utils/format.js'
import { getMoon, phaseName } from './utils/lunarMath.js'
import { download, makePoster } from './utils/poster.js'

const ALL_NAMES = [0, 45, 90, 135, 180, 225, 270, 315].map(phaseName)
const READOUTS = [
  ['illumination', 'Illumination'],
  ['age', 'Lunar age'],
  ['full', 'Next full moon'],
  ['new', 'Next new moon'],
]

export default function App() {
  // Text that changes every frame is written straight to these elements.
  const parts = useRef({}).current
  const [redraws] = useState(() => new Set()) // whichever moons are on screen
  const part = (name) => (element) => {
    parts[name] = element
  }

  const paint = ({ display, thumb, target, center, found }) => {
    const format = found ? formatDay : formatDate
    const moon = getMoon(display)
    const write = (name, text) => {
      if (parts[name].textContent !== text) parts[name].textContent = text
    }
    const [first, second] = moon.phaseName.split(' ')
    write('first', first)
    write('second', second)
    parts.name.style.setProperty('--lit', moon.illumination)
    write('date', format(display))
    write('edition', `No. ${moon.lunation}`)
    write('illumination', formatPercent(moon.illumination))
    write('age', formatAge(moon.ageDays))
    write('full', formatWait(moon.nextFullMoon - display))
    write('fullDate', formatEvent(moon.nextFullMoon))
    write('new', formatWait(moon.nextNewMoon - display))
    write('newDate', formatEvent(moon.nextNewMoon))
    parts.slider.value = (thumb - center) / DAY
    if (parts.spoken !== target) {
      parts.spoken = target
      parts.slider.setAttribute('aria-valuetext', `${format(target)}, ${getMoon(target).phaseName}`)
    }
    for (const redraw of redraws) redraw()
  }

  const capture = useRef(null) // draws the 3D moon at any size, when there is one
  const [linkedDate] = useState(() => dateInLink(location.search))
  const { center, found, live, displayDate, time } = useMoonTime(paint, linkedDate)
  useLayoutEffect(() => time.repaint(), [time])

  const goTo = useCallback((ms) => time.goTo(ms), [time])
  const nudge = useCallback((ms) => time.nudge(ms), [time])
  const drag = useCallback((ms) => time.goTo(ms, true), [time])

  // The address bar holds a date only after the visitor opens or copies a link.
  const setAddress = (date) => history.replaceState(null, '', linkFor(date, location.href))
  const find = (date) => {
    setAddress(null)
    time.find(date)
  }
  const copyLink = async () => {
    const date = toDate(time.settle())
    time.goTo(noonOf(date), true) // show exactly what the link will show
    setAddress(date)
    try {
      await navigator.clipboard.writeText(location.href)
      return 'Copied'
    } catch {
      return 'Link is in the address bar'
    }
  }
  const savePoster = async () => {
    const ms = time.settle()
    const moon = getMoon(ms)
    try {
      const poster = await makePoster({ moon, date: formatDay(ms), renderMoon: capture.current })
      download(poster, `moon-${moon.lunation}-${toDate(ms)}.png`)
      return 'Saved'
    } catch {
      return 'Could not save'
    }
  }
  const reset = () => {
    setAddress(null)
    time.reset()
    parts.slider.focus({ focusVisible: false }) // the pill is about to hide, so keep the keyboard's place
  }

  return (
    <main className="clock">
      <header className="heading">
        <h1 className="phase" ref={part('name')}>
          <span ref={part('first')} /> <span ref={part('second')} />
        </h1>
        {/* Invisible copies at full weight hold the width of the longest name. */}
        <div className="phase-room" aria-hidden="true">
          {ALL_NAMES.map((name) => (
            <span key={name}>{name.replace(' ', '\n')}</span>
          ))}
        </div>
        <p className="date" ref={part('date')} />
        <FindMoon found={found} onFind={find} onCopy={copyLink} onSave={savePoster} />
      </header>

      <div className="catalogue">
        <p className="edition" ref={part('edition')} />
        <button type="button" className="reset" data-shown={!live} onClick={reset}>
          Reset to today
        </button>
      </div>

      <div className="stage">
        <Moon
          displayDate={displayDate}
          redraws={redraws}
          firstEdition={getMoon(center - RANGE * DAY).lunation}
          lastEdition={getMoon(center + RANGE * DAY).lunation}
          onDrag={drag}
          capture={capture}
        />
      </div>

      <div className="controls">
        <Scrubber ref={part('slider')} center={center} goTo={goTo} nudge={nudge} />
        <dl className="readouts">
          {READOUTS.map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd className="value" ref={part(key)} />
              {(key === 'full' || key === 'new') && <dd ref={part(`${key}Date`)} />}
            </div>
          ))}
        </dl>
      </div>
    </main>
  )
}
