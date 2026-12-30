import { Component, lazy, Suspense, useState } from 'react'
import DragDisc from './DragDisc.jsx'
import MoonGlow from './MoonGlow.jsx'
import PhaseDisc from './PhaseDisc.jsx'

// Three.js is most of the site's weight, so it loads after the page is already readable.
const MoonScene = lazy(() => import('./MoonScene.jsx'))

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch {
    return false
  }
}

/** If the scene fails to load or start, render nothing and let the flat disc stay. */
class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** The moon at the time in the `displayDate` ref. Run every function in `redraws` after changing it. */
export default function Moon({ displayDate, redraws, onDrag, onRelease, capture }) {
  const [webgl] = useState(hasWebGL)
  const [drawn, setDrawn] = useState(false) // the 3D moon is on screen

  return (
    <div className="moon" aria-hidden="true">
      <MoonGlow displayDate={displayDate} redraws={redraws} />
      <PhaseDisc covered={drawn} displayDate={displayDate} redraws={redraws} />
      {webgl && (
        <SceneBoundary onFail={() => setDrawn(false)}>
          <div className="scene" data-drawn={drawn}>
            <Suspense>
              <MoonScene displayDate={displayDate} redraws={redraws} onDrawn={setDrawn} capture={capture} />
            </Suspense>
          </div>
        </SceneBoundary>
      )}
      <DragDisc displayDate={displayDate} onDrag={onDrag} onRelease={onRelease} />
    </div>
  )
}
