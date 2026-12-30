import { reducedMotion } from './motion.js'

const SETTLE = 90 // ms a name must hold before it shows, so fast travel does not flicker
const CURVE = 'cubic-bezier(0.2, 0.7, 0.2, 1)'

/** Change the text of `title`: the old name dissolves as the new one comes into focus. */
export function changeTitle(title, text) {
  if (title.wanted === text) return
  const first = title.wanted === undefined
  title.wanted = text
  clearTimeout(title.waiting)
  if (first) title.replaceChildren(nameOf(text))
  else title.waiting = setTimeout(() => dissolve(title, text), SETTLE)
}

function nameOf(text) {
  const span = document.createElement('span')
  span.textContent = text
  return span
}

function dissolve(title, text) {
  const old = title.lastElementChild
  if (old.textContent === text) return
  const next = nameOf(text)
  if (reducedMotion()) {
    title.replaceChildren(next)
    return
  }
  title.replaceChildren(old, next)
  old.setAttribute('aria-hidden', 'true')
  old.animate({ opacity: 0, filter: 'blur(6px)' }, { duration: 220, easing: 'ease-out', fill: 'forwards' }).onfinish = () => old.remove()
  next.animate(
    { opacity: [0, 1], filter: ['blur(8px)', 'blur(0)'], transform: ['translateY(0.1em)', 'none'] },
    { duration: 480, delay: 80, easing: CURVE, fill: 'backwards' },
  )
}
