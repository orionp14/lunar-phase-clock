import { BufferAttribute, BufferGeometry } from 'three'
import { describeEdition } from './craters.js'

const SEGMENTS = 128 // subdivisions per icosahedron edge
const FAR_SIDE = -0.15 // faces behind this z are never visible, so they are left out

const G = (1 + Math.sqrt(5)) / 2
const CORNERS = [
  [-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G],
  [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1],
]
const FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4],
  [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8],
  [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
]

/** Icosphere whose faces share vertices from the start, so there is nothing to merge. */
function buildSphere() {
  const points = []
  const index = []
  const shared = new Map() // vertices on icosahedron edges belong to several faces

  const add = (face, a, b, c) => {
    const [p, q, r] = [CORNERS[face[0]], CORNERS[face[1]], CORNERS[face[2]]]
    const x = p[0] * a + q[0] * b + r[0] * c
    const y = p[1] * a + q[1] * b + r[1] * c
    const z = p[2] * a + q[2] * b + r[2] * c
    const length = Math.sqrt(x * x + y * y + z * z)
    return points.push(x / length, y / length, z / length) / 3 - 1
  }
  const vertex = (face, a, b, c) => {
    if (a && b && c) return add(face, a, b, c) // inside the face, so not shared
    const weights = [a, b, c]
    const used = [0, 1, 2].filter((k) => weights[k]).sort((p, q) => face[p] - face[q])
    const key = used.map((k) => `${face[k]}*${weights[k]}`).join('+')
    if (!shared.has(key)) shared.set(key, add(face, a, b, c))
    return shared.get(key)
  }
  const triangle = (a, b, c) => {
    if (Math.max(points[a * 3 + 2], points[b * 3 + 2], points[c * 3 + 2]) > FAR_SIDE) index.push(a, b, c)
  }

  for (const face of FACES) {
    const rows = []
    for (let i = 0; i <= SEGMENTS; i++) {
      rows.push([])
      for (let j = 0; j <= SEGMENTS - i; j++) rows[i].push(vertex(face, SEGMENTS - i - j, i, j))
    }
    for (let i = 0; i < SEGMENTS; i++) {
      for (let j = 0; j < SEGMENTS - i; j++) {
        triangle(rows[i][j], rows[i + 1][j], rows[i][j + 1])
        if (j < SEGMENTS - i - 1) triangle(rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1])
      }
    }
  }

  // Keep only the vertices the remaining faces use.
  const renumbered = new Int32Array(points.length / 3).fill(-1)
  const kept = []
  for (let k = 0; k < index.length; k++) {
    const old = index[k]
    if (renumbered[old] < 0) {
      renumbered[old] = kept.length / 3
      kept.push(points[old * 3], points[old * 3 + 1], points[old * 3 + 2])
    }
    index[k] = renumbered[old]
  }
  return { points: new Float32Array(kept), index: new BufferAttribute(new Uint32Array(index), 1) }
}

const smoothstep = (lo, hi, x) => {
  const s = Math.min(1, Math.max(0, (x - lo) / (hi - lo)))
  return s * s * (3 - 2 * s)
}

/**
 * Press an edition's craters into the sphere. Normals come from the exact slope of the
 * relief. The relief itself fades out toward the edge of the disc, so every edition has
 * the same outline and the swap at new moon has nothing to give it away.
 */
function buildEdition(lunation, sphere) {
  const { craters, tint } = describeEdition(lunation)
  const marks = craters.map((k) => {
    const reach = 1.05 + 3 * k.rimWidth
    return { ...k, reach, near: Math.cos(k.r * reach) }
  })
  const { points } = sphere
  const position = new Float32Array(points.length)
  const normal = new Float32Array(points.length)

  for (let v = 0; v < points.length; v += 3) {
    const x = points[v]
    const y = points[v + 1]
    const z = points[v + 2]
    let height = 0
    let sx = 0
    let sy = 0
    let sz = 0

    for (const { c, r, depth, floor, rim, rimWidth, near } of marks) {
      const cos = x * c[0] + y * c[1] + z * c[2]
      if (cos <= near) continue
      const angle = Math.acos(Math.min(1, cos))
      const t = angle / r
      const s = Math.min(1, Math.max(0, (t - floor) / (1 - floor)))
      const u = (t - 1.05) / rimWidth
      const ridge = rim * Math.exp(-u * u)
      height += -depth * (1 - s * s * (3 - 2 * s)) + ridge
      const sin = Math.sin(angle)
      if (sin < 1e-5) continue
      const slope = ((depth * 6 * s * (1 - s)) / (1 - floor) - (2 * u * ridge) / rimWidth) / r / sin
      sx += slope * (x * cos - c[0])
      sy += slope * (y * cos - c[1])
      sz += slope * (z * cos - c[2])
    }

    // Seen edge-on, a crater wall would turn away from the camera and leave dark specks.
    const show = smoothstep(0.1, 0.62, z)
    sx *= show
    sy *= show
    sz *= show

    const size = 1 + height * smoothstep(0.15, 0.5, z)
    position[v] = x * size
    position[v + 1] = y * size
    position[v + 2] = z * size
    const nx = x * (1 + height) - sx
    const ny = y * (1 + height) - sy
    const nz = z * (1 + height) - sz
    const length = Math.hypot(nx, ny, nz)
    normal[v] = nx / length
    normal[v + 1] = ny / length
    normal[v + 2] = nz / length
  }

  const geometry = new BufferGeometry()
  geometry.setIndex(sphere.index)
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('normal', new BufferAttribute(normal, 3))
  return { geometry, tint }
}

let sphere
const cache = new Map()

/** The geometry and glaze tint of one edition, built on first use. */
export function getEdition(lunation) {
  if (!cache.has(lunation)) {
    sphere ??= buildSphere()
    cache.set(lunation, buildEdition(lunation, sphere))
  }
  return cache.get(lunation)
}

const idle = globalThis.requestIdleCallback ?? ((run) => setTimeout(run, 50))
const cancelIdle = globalThis.cancelIdleCallback ?? clearTimeout

/** Build editions `first` to `last` one per idle moment and drop all others. Returns a cancel. */
export function prepareEditions(first, last) {
  for (const [lunation, { geometry }] of cache) {
    if (lunation >= first && lunation <= last) continue
    geometry.dispose()
    cache.delete(lunation)
  }
  let next = first
  let handle = idle(function build() {
    while (cache.has(next)) next++
    if (next > last) return
    getEdition(next)
    handle = idle(build)
  })
  return () => cancelIdle(handle)
}
