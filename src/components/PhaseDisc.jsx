import { useLayoutEffect, useRef } from 'react'
import { getMoon } from '../utils/lunarMath.js'
import { phasePath } from '../utils/phasePath.js'
import { MOON_IN_CANVAS } from '../utils/view.js'

const HALF = 1 / MOON_IN_CANVAS

/** Flat moon, shown until the 3D one is ready and wherever WebGL is unavailable. */
export default function PhaseDisc({ displayDate, redraws }) {
  const lit = useRef()

  useLayoutEffect(() => {
    const draw = () => lit.current.setAttribute('d', phasePath(getMoon(displayDate.current).angle))
    draw()
    redraws.add(draw)
    return () => redraws.delete(draw)
  }, [displayDate, redraws])

  return (
    <svg className="phase-disc" viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`}>
      <circle r="1" />
      <path ref={lit} />
    </svg>
  )
}
