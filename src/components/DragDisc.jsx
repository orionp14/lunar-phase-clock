import { useRef } from 'react'
import { dragDate } from '../utils/dragDate.js'
import { CAMERA_DISTANCE, MOON_IN_CANVAS } from '../utils/view.js'

const STILL = 70 // ms without movement before letting go means no coast

/** Invisible disc over the moon. Dragging it spins the ball and moves time; letting go coasts. */
export default function DragDisc({ displayDate, onDrag, onRelease }) {
  const grab = useRef(null)

  const start = (e) => {
    if (e.button !== 0 || grab.current) return
    const box = e.currentTarget.getBoundingClientRect()
    const radius = box.width / 2
    const centerX = box.left + radius
    const y = (e.clientY - box.top - radius) / radius
    // Half the disc's width at the height of the hand, so the edge also tracks off-center.
    const reach = radius * Math.sqrt(Math.max(0.25, 1 - y * y))
    grab.current = {
      id: e.pointerId,
      centerX,
      reach,
      from: (e.clientX - centerX) / reach,
      ms: displayDate.current,
      trail: [],
    }
    onDrag(displayDate.current) // catch it if it is still turning
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.dataset.dragging = ''
  }
  const move = (e) => {
    const g = grab.current
    if (g?.id !== e.pointerId) return
    onDrag(dragDate(g.ms, g.from, (e.clientX - g.centerX) / g.reach, CAMERA_DISTANCE))
    g.trail.push({ at: e.timeStamp, ms: displayDate.current })
    while (g.trail.length > 2 && e.timeStamp - g.trail[0].at > STILL) g.trail.shift()
  }
  const end = (e) => {
    const g = grab.current
    if (g?.id !== e.pointerId) return
    grab.current = null
    const [first, last] = [g.trail[0], g.trail.at(-1)]
    const moving = e.type === 'pointerup' && g.trail.length > 1 && last.at > first.at && e.timeStamp - last.at < STILL
    if (moving) onRelease((last.ms - first.ms) / (last.at - first.at))
    delete e.currentTarget.dataset.dragging
  }

  return (
    <div
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      className="drag-disc"
      style={{ width: `${MOON_IN_CANVAS * 100}%` }}
    />
  )
}
