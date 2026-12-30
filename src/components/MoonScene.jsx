import { memo, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Color, WebGLRenderer } from 'three'
import { getEdition, prepareEditions } from '../utils/editions.js'
import { getMoon } from '../utils/lunarMath.js'
import { CAMERA_DISTANCE, CANVAS_FOV } from '../utils/view.js'
import { ceramicLight } from './ceramicLight.js'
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
  renderer.render(scene, camera)
  const copy = document.createElement('canvas')
  copy.width = copy.height = pixels
  copy.getContext('2d').drawImage(renderer.domElement, 0, 0)
  renderer.dispose()
  renderer.forceContextLoss()
  return copy
}

function Moon({ displayDate, redraws, onDrawn, capture }) {
  const palette = useMemo(readPalette, [])
  const mesh = useRef()
  const material = useRef()
  const ambient = useRef()
  const sun = useRef()
  const shown = useRef(null)
  const canvas = useThree((s) => s.gl.domElement)
  const invalidate = useThree((s) => s.invalidate)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useParallax(mesh)

  useEffect(() => {
    const redraw = () => invalidate()
    redraws.add(redraw)
    return () => redraws.delete(redraw)
  }, [redraws, invalidate])

  // Phones drop graphics memory in the background. Three.js rebuilds it, but asks for no frame.
  useEffect(() => {
    const lost = () => onDrawn(false)
    const restored = () => {
      shown.current = null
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
    sun.current.position.set(...moon.sunDirection)
    if (shown.current === moon.lunation) return
    if (shown.current === null) requestAnimationFrame(() => onDrawn(true)) // after this frame is drawn

    shown.current = moon.lunation
    const { geometry, tint } = getEdition(moon.lunation)
    mesh.current.geometry = geometry
    const { albedo, dark } = palette
    const glaze = material.current.color.setRGB(albedo.r * tint[0], albedo.g * tint[1], albedo.b * tint[2])
    // Ambient alone lands on --moon-dark-target whatever the glaze, so the tint cannot be
    // seen in the dark. Ambient plus a face-on sun lands on the glaze.
    const fill = ambient.current.color.setRGB(dark.r / glaze.r, dark.g / glaze.g, dark.b / glaze.b)
    sun.current.color.setRGB(1 - fill.r, 1 - fill.g, 1 - fill.b)
  }
  useFrame(update)

  useEffect(() => {
    capture.current = (pixels) => {
      update()
      const lean = mesh.current.rotation.clone()
      mesh.current.rotation.set(0, 0, 0) // no parallax on paper
      const picture = renderAt(pixels, scene, camera)
      mesh.current.rotation.copy(lean)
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
      <mesh ref={mesh}>
        <meshStandardMaterial ref={material} roughness={1} metalness={0} onBeforeCompile={ceramicLight} />
      </mesh>
    </>
  )
}

/** The ceramic moon. Reports through `onDrawn` when it appears and if the browser takes WebGL away. */
export default memo(function MoonScene({ displayDate, redraws, firstEdition, lastEdition, onDrawn, capture }) {
  useEffect(() => prepareEditions(firstEdition, lastEdition), [firstEdition, lastEdition])

  return (
    // `flat` turns tone mapping off, so the albedo stays on its token.
    <Canvas flat frameloop="demand" dpr={[1, 2]} camera={{ fov: CANVAS_FOV, position: [0, 0, CAMERA_DISTANCE] }}>
      <Moon displayDate={displayDate} redraws={redraws} onDrawn={onDrawn} capture={capture} />
    </Canvas>
  )
})
