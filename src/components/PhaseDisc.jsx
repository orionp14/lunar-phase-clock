import { useLayoutEffect, useRef } from 'react'
import { getMoon } from '../utils/lunarMath.js'
import { phasePath } from '../utils/phasePath.js'
import { MOON_IN_CANVAS, pose } from '../utils/view.js'

const HALF = 1 / MOON_IN_CANVAS

/** Flat moon, shown until the 3D one is ready and wherever WebGL is unavailable. */
export default function PhaseDisc({ covered, displayDate, redraws }) {
  const lit = useRef()

  useLayoutEffect(() => {
    const draw = () => {
      const { angle } = getMoon(displayDate.current)
      lit.current.setAttribute('d', phasePath(angle))
      lit.current.setAttribute('transform', `rotate(${(-pose(angle).lean * 180) / Math.PI})`)
    }
    draw()
    redraws.add(draw)
    return () => redraws.delete(draw)
  }, [displayDate, redraws])

  return (
    <svg className="phase-disc" data-covered={covered} viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`}>
      <circle r="1" />
      <path ref={lit} />
    </svg>
  )
}
