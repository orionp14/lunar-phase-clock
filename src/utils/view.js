// How the moon sits in its square canvas and how it turns. The scene, the drag maths and the
// flat fallback must agree on this.

export const MOON_IN_CANVAS = 0.9 // diameter as a share of the canvas, leaving room for soft edges

// A long lens: 20 degrees over a view the moon fills 56% of, cropped to the canvas.
const PAGE_FOV = 20
const MOON_ON_PAGE = 0.56
const halfMoon = Math.atan(MOON_ON_PAGE * Math.tan((PAGE_FOV * Math.PI) / 360))

export const CAMERA_DISTANCE = 1 / Math.sin(halfMoon) // in moon radii
export const CANVAS_FOV = (Math.atan(Math.tan(halfMoon) / MOON_IN_CANVAS) * 360) / Math.PI

const RAD = Math.PI / 180
const LEAN = 14 * RAD
const TILT = 10 * RAD

/** Turns the ball makes per lunar cycle. Whole, so it meets itself at each new moon. */
export const SPIN = 2

/**
 * How the moon stands at a phase angle. The ball spins under the lamp like a globe while the
 * lamp itself moves slowly round, so the surface always rolls through the shadow edge.
 * The lamp sits a little high at the quarters; the share of the disc that is lit is unchanged.
 */
export function pose(angle) {
  const x = Math.sin(angle * RAD)
  const lean = LEAN * x
  return { turn: -SPIN * angle * RAD, tilt: TILT, lean, sun: [x * Math.cos(lean), x * Math.sin(lean), -Math.cos(angle * RAD)] }
}
