import { phasePath } from './phasePath.js'
import { MOON_IN_CANVAS } from './view.js'

const WIDTH = 1080
const HEIGHT = 1350

/**
 * Draw the poster and return it as a PNG blob. `renderMoon(pixels)` returns a square canvas
 * with the 3D moon at that size; without it the flat moon is drawn.
 */
export async function makePoster({ moon, date, renderMoon }) {
  const css = getComputedStyle(document.documentElement)
  const token = (name) => css.getPropertyValue(name).trim()
  const size = (name) => parseFloat(token(name))
  const margin = size('--poster-margin')
  const display = size('--poster-display')
  const diameter = size('--poster-moon')
  const edition = `No. ${moon.lunation}`
  const words = moon.phaseName.split(' ')

  const [thin, thick] = [size('--wght-new'), size('--wght-full')]
  const nameFont = `${Math.round(thin + (thick - thin) * moon.illumination)} ${display}px ${token('--font')}`
  const editionFont = `500 ${size('--poster-edition')}px ${token('--font')}`
  const dateFont = `500 ${size('--poster-date')}px ${token('--font')}`
  await Promise.all([[nameFont, moon.phaseName], [editionFont, edition], [dateFont, date]].map((f) => document.fonts.load(...f)))

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const c = canvas.getContext('2d')
  c.fillStyle = token('--bg')
  c.fillRect(0, 0, WIDTH, HEIGHT)

  // Moon, centered between the name and the date.
  const nameBottom = margin + display * 0.95 * 2
  const dateTop = HEIGHT - margin - size('--poster-date') * 2
  const middle = (nameBottom + dateTop) / 2
  const side = diameter / MOON_IN_CANVAS
  if (renderMoon) {
    c.imageSmoothingQuality = 'high'
    c.drawImage(renderMoon(side * 2), (WIDTH - side) / 2, middle - side / 2, side, side)
  } else {
    c.save()
    c.translate(WIDTH / 2, middle)
    c.scale(diameter / 2, diameter / 2)
    c.fillStyle = token('--moon-dark-target')
    c.fill(new Path2D('M0 -1A1 1 0 0 1 0 1A1 1 0 0 1 0 -1Z'))
    c.fillStyle = token('--moon-albedo')
    c.fill(new Path2D(phasePath(moon.angle)))
    c.restore()
  }

  c.fillStyle = token('--ink')
  c.font = editionFont
  c.textAlign = 'right'
  const capHeight = (text) => c.measureText(text).actualBoundingBoxAscent
  c.fillText(edition, WIDTH - margin, margin + capHeight('N'))
  c.textAlign = 'left'

  c.font = nameFont
  c.letterSpacing = `${parseFloat(token('--track-display')) * display}px`
  const top = margin + capHeight('N')
  words.forEach((word, line) => c.fillText(word, margin, top + line * display * 0.95))
  c.letterSpacing = '0px'

  c.fillStyle = token('--hairline')
  c.fillRect(margin, dateTop, WIDTH - 2 * margin, 2)
  c.fillStyle = token('--ink')
  c.font = dateFont
  c.fillText(date, margin, HEIGHT - margin)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('poster: no image'))), 'image/png')
  })
}

export function download(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
