import { ShaderChunk } from 'three'

const LIGHTS = '#include <lights_physical_pars_fragment>'
const LAMBERT = 'vec3 irradiance = dotNL * directLight.color;'

// 0 is a plain shaded ball, 1 is a flat disc at full moon where craters disappear.
const FLATNESS = 0.7

// Real lunar dust, and a dry unglazed surface, stay bright right to the edge when lit
// from the front. Comparing the sun angle with the view angle gives that: where the
// surface faces the sun at least as much as the viewer, it is fully lit.
// The view angle ignores craters, so their walls still shade at full moon.
// `day` is the shape of the whole ball, ignoring craters. It keeps crater walls past the
// shadow edge from catching light, so nothing shows in the dark or at new moon.
const CERAMIC = /* glsl */ `
  vec3 ball = normalize( vBall );
  float facing = min( dotNL / max( dot( ball, geometryViewDir ), 0.02 ), 1.0 );
  float day = smoothstep( 0.0, 0.1, dot( ball, directLight.direction ) );
  float lit = day * mix( dotNL, 1.0 - pow( 1.0 - facing, 1.4 ), ${FLATNESS.toFixed(2)} );
  vec3 irradiance = lit * directLight.color;
`

function swap(source, find, put) {
  if (!source.includes(find)) throw new Error(`ceramicLight: Three.js no longer has "${find}", update the patch`)
  return source.replace(find, put)
}

/** `onBeforeCompile` for the moon's MeshStandardMaterial. */
export function ceramicLight(shader) {
  shader.vertexShader = swap(
    `centroid varying vec3 vBall;\n${shader.vertexShader}`,
    '#include <begin_vertex>',
    '#include <begin_vertex>\nvBall = normalMatrix * position;',
  )
  shader.fragmentShader = swap(
    `centroid varying vec3 vBall;\n${shader.fragmentShader}`,
    LIGHTS,
    swap(ShaderChunk.lights_physical_pars_fragment, LAMBERT, CERAMIC),
  )
}
