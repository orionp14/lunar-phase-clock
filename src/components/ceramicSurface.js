import { ShaderChunk } from 'three'
import { MAX_CRATERS } from '../utils/craters.js'
import { bakeTerrain } from './terrain.js'

/**
 * The moon's surface and light, worked out per pixel on a smooth ball: pressed craters that
 * cast shadows, over the finer terrain from terrain.js.
 * Everything is measured on the ball itself, so it spins with the mesh.
 */

// 0 is a plain shaded ball, 1 is a flat disc at full moon where craters disappear.
const FLATNESS = 0.62

const PARS = /* glsl */ `
  centroid varying vec3 vSurface;
  uniform mat3 normalMatrix;
  uniform vec4 craterPlace[ ${MAX_CRATERS} ]; // center, radius
  uniform vec4 craterShape[ ${MAX_CRATERS} ]; // depth in radii, flatness of the floor, apron slope, brightness
  uniform int craterCount;
  uniform samplerCube terrain; // slope and brightness of everything finer, from terrain.js

  vec3 ball;     // direction from the center, in view space, ignoring all relief
  float shadow;  // 1 in the open, 0 where a crater wall blocks the sun
  float glaze;   // how much light the surface returns here, about 1

  /** Works out shadow and glaze, and returns the surface normal, for a point on the unit ball. */
  vec3 pressedClay( vec3 p, vec3 sun, float seen ) {
    float pixel = length( fwidth( p ) );
    // Seen edge-on, relief would turn away from the camera and speckle the outline.
    float show = smoothstep( 0.1, 0.45, seen );
    vec3 slope = vec3( 0.0 );
    shadow = 1.0;
    float bright = 0.0;

    for ( int i = 0; i < ${MAX_CRATERS}; i ++ ) {
      if ( i >= craterCount ) break;
      vec3 c = craterPlace[ i ].xyz;
      float r = craterPlace[ i ].w;
      vec4 shape = craterShape[ i ];
      vec3 away = p - c;
      float t = length( away ) / r;
      if ( shape.w > 0.0 && t < 6.0 ) {
        // Pale dust thrown out in streaks by a young impact.
        vec3 way = away / max( t * r, 1e-5 );
        float streak = 0.5 + 0.5 * sin( dot( way, vec3( 9.0, 7.0, 8.0 ) ) + 2.5 * sin( dot( way, vec3( - 11.0, 13.0, 6.0 ) ) + 40.0 * c.x ) );
        float far = max( t - 0.8, 0.0 );
        bright += shape.w * ( exp( - 2.4 * far ) + 0.75 * streak * streak * exp( - 0.75 * far ) ) * ( 1.0 - smoothstep( 3.0, 6.0, t ) );
      }
      if ( t >= 2.4 ) continue;
      // A wide hollow right on the shadow line would look like a bite out of the light, so it is
      // pressed more gently while the line passes over it.
      float press = 1.0 - 0.75 * smoothstep( 0.06, 0.11, r ) * ( 1.0 - smoothstep( 0.12, 0.45, abs( dot( sun, c ) ) ) );
      // No outline is a perfect circle.
      t *= 1.0 + 0.02 * dot( sin( p * ( 2.6 / r ) + c * 40.0 ), vec3( 1.0 ) ) + 0.011 * dot( sin( p.yzx * ( 6.1 / r ) + c * 90.0 ), vec3( 1.0 ) );

      // A hollow that steepens toward the edge and rounds over into the ground, with no raised
      // lip: a lip catches the light all the way round and looks like a suction cup.
      float rise;
      if ( t < 1.0 ) {
        float bowl = pow( max( t, 1e-3 ), shape.y );
        float height = - shape.x * ( 1.0 - bowl ) * ( 1.0 - bowl );
        rise = 2.0 * shape.x * shape.y * bowl / max( t, 1e-3 ) * ( 1.0 - bowl );

        // Look toward the sun from here. Does the edge stand in the way?
        vec3 along = sun - c * dot( sun, c );
        float reach = max( length( along ), 1e-4 );
        float b = dot( away / r, along / reach );
        float toEdge = - b + sqrt( max( 0.0, 1.0 - t * t + b * b ) );
        // Under a very low sun the hollow counts as shallower, or a crater on the shadow line
        // would fill with black and look bitten out of the moon.
        float up = dot( sun, p ) / reach;
        float open = smoothstep( - 0.1, 0.02, height * mix( 0.3, 1.0, smoothstep( 0.0, 0.4, up ) ) + toEdge * up );
        shadow = min( shadow, mix( 1.0, open, ( 0.9 - 2.6 * max( r - 0.05, 0.0 ) ) * press ) );
      } else {
        rise = - shape.z * ( t - 1.0 ) * exp( - 4.0 * ( t - 1.0 ) ); // ejecta, falling gently away
      }
      // Soften edges finer than a pixel or two, or small craters shimmer.
      rise *= press * ( 1.0 - smoothstep( 0.12, 0.5, pixel / r ) );
      slope += rise * away / max( t * r, 1e-5 );
    }

    vec4 ground = textureCube( terrain, p );
    slope += ground.xyz;
    glaze = ground.w * ( 1.0 + bright );
    shadow = mix( 1.0, shadow, show );

    slope = ( slope - p * dot( slope, p ) ) * show;
    return normalize( p - slope );
  }
`

const NORMAL = /* glsl */ `
  #include <normal_fragment_maps>
  vec3 onBall = normalize( vSurface );
  ball = normalize( normalMatrix * onBall );
  float seen = dot( ball, normalize( vViewPosition ) );
  normal = normalize( normalMatrix * pressedClay( onBall, normalize( directionalLights[ 0 ].direction * normalMatrix ), seen ) );
`

// Real lunar dust, and a dry unglazed surface, stay bright right to the edge when lit
// from the front. Comparing the sun angle with the view angle gives that: where the
// surface faces the sun at least as much as the viewer, it is fully lit.
// The view angle ignores relief, so crater walls still shade at full moon.
// `day` lets a high rim just past the shadow edge catch the sun, but nothing deeper in the dark.
const LIGHT = /* glsl */ `
  float across = dot( ball, directLight.direction );
  float facing = min( dotNL / max( dot( ball, geometryViewDir ), 0.02 ), 1.0 );
  float day = smoothstep( - 0.07, 0.07, across );
  float lit = mix( dotNL, 1.0 - pow( 1.0 - facing, 1.35 ), ${FLATNESS.toFixed(2)} );
  lit *= day * shadow * glaze;
  lit *= 0.8 + 0.2 * sqrt( max( dot( ball, geometryViewDir ), 0.0 ) ); // falls off a little toward the outline, for roundness
  // Low light warms a little as it scatters.
  vec3 irradiance = lit * directLight.color * mix( vec3( 1.0, 0.965, 0.92 ), vec3( 1.0 ), smoothstep( 0.0, 0.5, lit ) );
`

// The unlit side: a soft fill from above and opposite the lamp, as earthlight would give. It
// shapes the ball and picks out the same relief the sun does.
const DARK = /* glsl */ `
  #include <lights_fragment_end>
  vec3 lamp = directionalLights[ 0 ].direction;
  vec3 fill = normalize( vec3( - 0.7 * lamp.x, 0.55, 0.62 ) );
  float form = 0.5 + 0.5 * dot( ball, fill );
  float detail = dot( normal - ball, fill );
  float rim = 1.0 - max( dot( ball, geometryViewDir ), 0.0 );
  reflectedLight.indirectDiffuse *= glaze * ( max( 0.0, 0.36 + 1.05 * form * form ) * max( 0.0, 1.0 + 2.1 * detail ) + 0.6 * rim * rim * rim * form );
`

function swap(source, find, put) {
  if (!source.includes(find)) throw new Error(`ceramicSurface: Three.js no longer has "${find}", update the patch`)
  return source.replace(find, () => put)
}

/** Shared by the screen and the poster. Set by `showCraters`. */
const uniforms = {
  craterPlace: { value: new Float32Array(MAX_CRATERS * 4) },
  craterShape: { value: new Float32Array(MAX_CRATERS * 4) },
  craterCount: { value: 0 },
  terrain: { value: null },
}

/** Prepare the fine terrain for a renderer. Returns a function that puts the previous one back. */
export function layTerrain(renderer, size) {
  const previous = uniforms.terrain.value
  const target = bakeTerrain(renderer, size)
  uniforms.terrain.value = target.texture
  return () => {
    uniforms.terrain.value = previous
    target.dispose()
  }
}

/** Put craters, from `cratersAt`, on the moon, leaving out those behind it at `turn`. */
export function showCraters(craters, turn) {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)]
  const facing = craters.filter(({ c, r }) => c[2] * cos - c[0] * sin > -0.2 - 6 * r)
  facing.forEach(({ c, r, depth, floor, apron, bright }, i) => {
    uniforms.craterPlace.value.set([...c, r], i * 4)
    uniforms.craterShape.value.set([depth, floor, apron, bright], i * 4)
  })
  uniforms.craterCount.value = facing.length
}

/** `onBeforeCompile` for the moon's MeshStandardMaterial. */
export function ceramicSurface(shader) {
  Object.assign(shader.uniforms, uniforms)
  shader.vertexShader = swap(
    `centroid varying vec3 vSurface;\n${shader.vertexShader}`,
    '#include <begin_vertex>',
    '#include <begin_vertex>\nvSurface = position;',
  )
  let source = PARS + shader.fragmentShader
  source = swap(source, '#include <normal_fragment_maps>', NORMAL)
  source = swap(source, '#include <lights_fragment_end>', DARK)
  shader.fragmentShader = swap(
    source,
    '#include <lights_physical_pars_fragment>',
    swap(ShaderChunk.lights_physical_pars_fragment, 'vec3 irradiance = dotNL * directLight.color;', LIGHT),
  )
}
