import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import Moon from './components/Moon.jsx'
import Scrubber from './components/Scrubber.jsx'
import { DAY, useMoonTime } from './hooks/useMoonTime.js'
import { dateInLink, linkFor, noonOf, toDate } from './utils/dates.js'
import { formatAge, formatDate, formatDay, formatEvent, formatPercent } from './utils/format.js'
import { getMoon } from './utils/lunarMath.js'
import { download, makePoster } from './utils/poster.js'
import { changeTitle } from './utils/titleChange.js'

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
    changeTitle(parts.name, moon.phaseName)
    write('date', format(display))
    write('edition', `No. ${moon.lunation}`)
    write('lit', formatPercent(moon.illumination))
    write('age', formatAge(moon.ageDays))
    write('next', `Next full moon ${formatEvent(moon.nextFullMoon)}. Next new moon ${formatEvent(moon.nextNewMoon)}.`)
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
  const release = useCallback((speed) => time.release(speed), [time])

  // The address bar holds a date only after the visitor opens or copies a link.
  const setAddress = (date) => history.replaceState(null, '', linkFor(date, location.href))
  const find = (date) => {
    setAddress(null)
    time.find(date)
  }
  const dayShown = () => toDate(time.asked())
  const copyLink = async () => {
    const date = toDate(time.settle())
    time.goTo(noonOf(date), true) // show exactly what the link will show
    setAddress(date)
    try {
      await navigator.clipboard.writeText(location.href)
      return 'Copied'
    } catch {
      return 'In the URL'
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
    parts.slider.focus({ focusVisible: false }) // the button is about to go, so keep the keyboard's place
  }

  return (
    <main className="clock">
      <Header part={part} found={found} live={live} dayShown={dayShown} onFind={find} onCopy={copyLink} onSave={savePoster} onReset={reset} />

      <div className="stage">
        <Moon displayDate={displayDate} redraws={redraws} onDrag={drag} onRelease={release} capture={capture} />
      </div>

      <h1 className="name" ref={part('name')} />
      <div className="facts">
        <p><b ref={part('lit')} /> lit</p>
        <p><b ref={part('age')} /> old</p>
        <p className="unseen" ref={part('next')} />
      </div>

      <Scrubber ref={part('slider')} center={center} goTo={goTo} nudge={nudge} />
    </main>
  )
}
