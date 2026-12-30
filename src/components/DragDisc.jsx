import { useRef } from 'react'
import { dragDate } from '../utils/dragDate.js'
import { CAMERA_DISTANCE, MOON_IN_CANVAS } from '../utils/view.js'

/** Invisible disc over the moon. Dragging it moves time, and the shadow edge follows the hand. */
export default function DragDisc({ displayDate, onDrag }) {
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
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.dataset.dragging = ''
  }
  const move = (e) => {
    const g = grab.current
    if (g?.id === e.pointerId) onDrag(dragDate(g.ms, g.from, (e.clientX - g.centerX) / g.reach, CAMERA_DISTANCE))
  }
  const end = (e) => {
    if (grab.current?.id !== e.pointerId) return
    grab.current = null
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
