/**
 * SVG path of the lit part of a unit disc for a phase angle: down the lit edge, then back
 * up the shadow edge, which is half an ellipse. Waxing is lit on the right.
 */
export function phasePath(angle) {
  const across = Math.cos((angle * Math.PI) / 180)
  const waxing = angle < 180
  const edge = waxing ? 1 : 0
  const back = across > 0 === waxing ? 0 : 1
  return `M0 -1A1 1 0 0 ${edge} 0 1A${Math.abs(across).toFixed(4)} 1 0 0 ${back} 0 -1Z`
}
