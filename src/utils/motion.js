const query = '(prefers-reduced-motion: reduce)'

export const reducedMotion = () => matchMedia(query).matches

/** Run `react` whenever the visitor changes the setting. Returns an unsubscribe. */
export function onMotionChange(react) {
  const list = matchMedia(query)
  list.addEventListener('change', react)
  return () => list.removeEventListener('change', react)
}
