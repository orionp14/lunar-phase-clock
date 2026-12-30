import { expect, it } from 'vitest'
import { phasePath } from './phasePath.js'

/** Lit width along the equator, from the path's own flags: [left, right]. */
function litSpan(path) {
  const [, edge, across, back] = path.match(/A1 1 0 0 (\d) 0 1A([\d.]+) 1 0 0 (\d) 0 -1Z/)
  // Sweep 1 going down is the right side; sweep 1 going up is the left side.
  const limb = edge === '1' ? 1 : -1
  const shadow = back === '1' ? -across : +across
  return [Math.min(limb, shadow), Math.max(limb, shadow)]
}

it('lights the correct side by the correct amount', () => {
  for (const angle of [1, 45, 89, 91, 135, 179, 181, 225, 269, 271, 315, 359]) {
    const [left, right] = litSpan(phasePath(angle))
    expect((right - left) / 2).toBeCloseTo((1 - Math.cos((angle * Math.PI) / 180)) / 2, 3)
    if (angle < 180) expect(right).toBe(1)
    else expect(left).toBe(-1)
  }
})
