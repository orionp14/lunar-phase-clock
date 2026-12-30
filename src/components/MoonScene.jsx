import { memo, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Color, WebGLRenderer } from 'three'
import { cratersAt } from '../utils/craters.js'
import { getMoon } from '../utils/lunarMath.js'
import { CAMERA_DISTANCE, CANVAS_FOV, pose } from '../utils/view.js'
import { ceramicSurface, layTerrain, showCraters } from './ceramicSurface.js'
import { useParallax } from './useParallax.js'

// Three.js divides diffuse light by pi, so an intensity of pi returns the albedo itself.
const FULL = Math.PI

function readPalette() {
  const css = getComputedStyle(document.documentElement)
  const token = (name) => new Color(css.getPropertyValue(name).trim())
  return { albedo: token('--moon-albedo'), dark: token('--moon-dark-target') }
}

/** Draw the scene once at `pixels` square on its own canvas, for the poster. */
function renderAt(pixels, scene, camera) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(pixels, pixels, false)
  const restore = layTerrain(renderer, 1024) // graphics memory is not shared between canvases
  renderer.render(scene, camera)
  restore()
  const copy = document.createElement('canvas')
  copy.width = copy.height = pixels
  copy.getContext('2d').drawImage(renderer.domElement, 0, 0)
  renderer.dispose()
  renderer.forceContextLoss()
  return copy
}

function Moon({ displayDate, redraws, onDrawn, capture }) {
  const palette = useMemo(readPalette, [])
  const stand = useRef() // leans with the mouse
  const mesh = useRef() // turns with the date
  const material = useRef()
  const ambient = useRef()
  const sun = useRef()
  const started = useRef(false)
  const gl = useThree((s) => s.gl)
  const canvas = gl.domElement
  const invalidate = useThree((s) => s.invalidate)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useParallax(stand)

  useEffect(() => {
    const redraw = () => invalidate()
    redraws.add(redraw)
    return () => redraws.delete(redraw)
  }, [redraws, invalidate])

  // Phones drop graphics memory in the background. Three.js rebuilds it, but asks for no frame.
  useEffect(() => {
    const lost = () => onDrawn(false)
    const restored = () => {
      started.current = false
      invalidate()
    }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [canvas, invalidate, onDrawn])

  const update = () => {
    const moon = getMoon(displayDate.current)
    const { turn, tilt, sun: lamp } = pose(moon.angle)
    sun.current.position.set(...lamp)
    mesh.current.rotation.set(0, turn, tilt, 'ZYX')
    showCraters(cratersAt(moon.lunation, moon.angle), turn)
    if (started.current) return
    started.current = true
    layTerrain(gl, gl.domElement.width > 800 ? 1024 : 512)
    requestAnimationFrame(() => onDrawn(true)) // after this frame is drawn

    // Ambient alone lands on --moon-dark-target. Ambient plus a face-on sun lands on the albedo.
    const { albedo, dark } = palette
    material.current.color.copy(albedo)
    const fill = ambient.current.color.setRGB(dark.r / albedo.r, dark.g / albedo.g, dark.b / albedo.b)
    sun.current.color.setRGB(1 - fill.r, 1 - fill.g, 1 - fill.b)
  }
  useFrame(update)

  useEffect(() => {
    capture.current = (pixels) => {
      update()
      const lean = stand.current.rotation.clone()
      stand.current.rotation.set(0, 0, 0) // no parallax on paper
      const picture = renderAt(pixels, scene, camera)
      stand.current.rotation.copy(lean)
      return picture
    }
    return () => {
      capture.current = null
    }
  })

  return (
    <>
      <ambientLight ref={ambient} intensity={FULL} />
      <directionalLight ref={sun} intensity={FULL} />
      <group ref={stand}>
        <mesh ref={mesh}>
          <icosahedronGeometry args={[1, 48]} />
          <meshStandardMaterial ref={material} roughness={1} metalness={0} dithering onBeforeCompile={ceramicSurface} />
        </mesh>
      </group>
    </>
  )
}

/** The ceramic moon. Reports through `onDrawn` when it appears and if the browser takes WebGL away. */
export default memo(function MoonScene({ displayDate, redraws, onDrawn, capture }) {
  return (
    // `flat` turns tone mapping off, so the albedo stays on its token.
    <Canvas flat frameloop="demand" dpr={[1, 2]} camera={{ fov: CANVAS_FOV, position: [0, 0, CAMERA_DISTANCE] }}>
      <Moon displayDate={displayDate} redraws={redraws} onDrawn={onDrawn} capture={capture} />
    </Canvas>
  )
})
