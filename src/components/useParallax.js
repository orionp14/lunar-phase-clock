import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { onMotionChange, reducedMotion } from '../utils/motion.js'

const MOST = (3 * Math.PI) / 180
const SETTLE = 0.16 // seconds
const STILL = 1e-4

/** Lean the mesh a little toward the mouse. Camera and sun stay put, so the phase does not change. */
export function useParallax(mesh) {
  const invalidate = useThree((s) => s.invalidate)
  const lean = useRef({ x: 0, y: 0, toX: 0, toY: 0 }).current

  useEffect(() => {
    const aim = (x, y) => {
      const reach = Math.max(1, Math.hypot(x, y)) // a circle, so corners do not lean further
      lean.toX = x / reach
      lean.toY = y / reach
      invalidate()
    }
    const move = (e) => {
      // A pressed button means the moon or the scrubber is being dragged.
      if (e.pointerType === 'touch' || e.buttons || reducedMotion()) return
      aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
    }
    const hold = () => aim(lean.x, lean.y)
    const rest = () => aim(0, 0)
    const page = document.documentElement

    addEventListener('pointermove', move)
    addEventListener('pointerdown', hold)
    page.addEventListener('pointerleave', rest)
    const forget = onMotionChange(rest)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', hold)
      page.removeEventListener('pointerleave', rest)
      forget()
    }
  }, [invalidate, lean])

  useFrame((_, delta) => {
    const gapX = lean.toX - lean.x
    const gapY = lean.toY - lean.y
    if (gapX === 0 && gapY === 0) return
    const done = reducedMotion() || Math.hypot(gapX, gapY) < STILL
    // The first frame after a pause reports the whole pause, so cap it.
    const share = done ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) / SETTLE)
    lean.x = done ? lean.toX : lean.x + gapX * share
    lean.y = done ? lean.toY : lean.y + gapY * share
    mesh.current.rotation.set(lean.y * MOST, lean.x * MOST, 0)
    if (!done) invalidate()
  })
}
