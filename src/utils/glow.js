/** How far the glow reaches, in moon radii. */
export const GLOW_REACH = 3.4

/** A soft round light in `color`, `pixels` across. Finely speckled, or a dark screen shows bands. */
export function drawGlow(pixels, color, strength) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pixels
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.fillStyle = color
  c.fillRect(0, 0, 1, 1)
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data
  const image = c.createImageData(pixels, pixels)
  let speck = 1
  for (let y = 0, i = 0; y < pixels; y++) {
    for (let x = 0; x < pixels; x++, i += 4) {
      const away = (Math.hypot(x + 0.5 - pixels / 2, y + 0.5 - pixels / 2) / (pixels / 2)) * GLOW_REACH
      const edge = Math.max(0, 1 - away / GLOW_REACH)
      const light = strength * Math.min(1, Math.exp(-0.75 * (away - 0.9))) * edge * edge * (3 - 2 * edge)
      speck = (speck * 48271) % 2147483647
      image.data[i] = r
      image.data[i + 1] = g
      image.data[i + 2] = b
      image.data[i + 3] = Math.max(0, light * 255 + Math.min(4, light * 510) * (speck / 2147483647 - 0.5))
    }
  }
  c.putImageData(image, 0, 0)
  return canvas
}

/** Where the glow sits, in moon radii, and how bright it is, from 0 to 1. */
export function glowAt(sun, illumination) {
  return { x: 0.3 * sun[0], y: -0.3 * sun[1], light: 0.12 + 0.88 * Math.sqrt(illumination) }
}
