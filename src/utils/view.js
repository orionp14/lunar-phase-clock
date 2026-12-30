// How the moon sits in its square canvas. The scene and the drag maths must agree on this.
// The page sizes the square so that the moon is 56% of the smaller viewport side.

export const MOON_IN_CANVAS = 0.9 // diameter as a share of the canvas, leaving room for soft edges

// A 20 degree lens over the whole page, cropped to the canvas.
const PAGE_FOV = 20
const MOON_ON_PAGE = 0.56
const halfMoon = Math.atan(MOON_ON_PAGE * Math.tan((PAGE_FOV * Math.PI) / 360))

export const CAMERA_DISTANCE = 1 / Math.sin(halfMoon) // in moon radii
export const CANVAS_FOV = (Math.atan(Math.tan(halfMoon) / MOON_IN_CANVAS) * 360) / Math.PI
