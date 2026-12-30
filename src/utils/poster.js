import { drawGlow, GLOW_REACH, glowAt } from './glow.js'
import { phasePath } from './phasePath.js'
import { MOON_IN_CANVAS, pose } from './view.js'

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
  const nameFont = `400 ${display}px ${token('--font')}`
  const dataFont = `400 ${size('--poster-text')}px ${token('--mono')}`
  await Promise.all([[nameFont, moon.phaseName], [dataFont, edition + date]].map((f) => document.fonts.load(...f)))

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const c = canvas.getContext('2d')
  c.fillStyle = token('--bg')
  c.fillRect(0, 0, WIDTH, HEIGHT)

  // Edition and date above, the moon between, the name below.
  const middle = (HEIGHT - display * 0.55) / 2
  const side = diameter / MOON_IN_CANVAS
  const { x, y, light } = glowAt(pose(moon.angle).sun, moon.illumination)
  const wide = Math.round(diameter * GLOW_REACH)
  c.globalAlpha = light
  c.drawImage(drawGlow(wide, token('--glow'), size('--glow-strength')), (WIDTH - wide + x * diameter) / 2, middle + (y * diameter - wide) / 2)
  c.globalAlpha = 1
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
    c.rotate(-pose(moon.angle).lean)
    c.fill(new Path2D(phasePath(moon.angle)))
    c.restore()
  }

  const track = (name, font) => (c.letterSpacing = `${parseFloat(token(name)) * size(font)}px`)
  c.font = dataFont
  track('--track-data', '--poster-text')
  const top = margin + c.measureText('N').actualBoundingBoxAscent
  c.fillStyle = token('--ink')
  c.fillText(edition, margin, top)
  c.textAlign = 'right'
  c.fillStyle = token('--ink-soft')
  c.fillText(date, WIDTH - margin, top)

  c.textAlign = 'left'
  c.fillStyle = token('--ink')
  c.font = nameFont
  track('--track-display', '--poster-display')
  c.fillText(moon.phaseName, margin - display * 0.05, HEIGHT - margin)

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
