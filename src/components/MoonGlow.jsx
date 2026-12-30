import { useLayoutEffect, useRef } from 'react'
import { drawGlow, GLOW_REACH, glowAt } from '../utils/glow.js'
import { getMoon } from '../utils/lunarMath.js'
import { pose } from '../utils/view.js'

/** Moonlight on the dark behind the moon. It leans to the lit side and grows with the phase. */
export default function MoonGlow({ displayDate, redraws }) {
  const holder = useRef()

  useLayoutEffect(() => {
    const css = getComputedStyle(document.documentElement)
    const glow = drawGlow(1200, css.getPropertyValue('--glow'), parseFloat(css.getPropertyValue('--glow-strength')))
    holder.current.replaceChildren(glow)
    const place = () => {
      const { angle, illumination } = getMoon(displayDate.current)
      const { x, y, light } = glowAt(pose(angle).sun, illumination)
      const share = 50 / GLOW_REACH // percent of the glow's width in a moon radius
      glow.style.transform = `translate(${x * share}%, ${y * share}%)`
      glow.style.opacity = light
    }
    place()
    redraws.add(place)
    return () => redraws.delete(place)
  }, [displayDate, redraws])

  return <div className="glow" ref={holder} />
}
