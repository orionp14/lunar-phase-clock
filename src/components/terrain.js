import { BackSide, CubeCamera, HalfFloatType, LinearMipmapLinearFilter, Mesh, Scene, ShaderMaterial, SphereGeometry, WebGLCubeRenderTarget } from 'three'

/**
 * Terrain that is the same on every edition: unevenness at several scales, small craters
 * and broad darker plains. It never changes, so it is worked out once into a cube map, which also keeps
 * it from shimmering as the ball turns. Slope in xyz, brightness in w.
 */
const TERRAIN = /* glsl */ `
  varying vec3 vPoint;
  uniform float pixel;

  float hash( vec3 p ) {
    p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
    p += dot( p, p.yxz + 33.33 );
    return fract( ( p.x + p.y ) * p.z );
  }

  // Value noise from -1 to 1 in x, its slope in yzw.
  vec4 noise( vec3 p ) {
    vec3 i = floor( p );
    vec3 f = p - i;
    vec3 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
    vec3 du = 30.0 * f * f * ( f * ( f - 2.0 ) + 1.0 );
    float a = hash( i ), b = hash( i + vec3( 1, 0, 0 ) ), c = hash( i + vec3( 0, 1, 0 ) ), d = hash( i + vec3( 1, 1, 0 ) );
    float e = hash( i + vec3( 0, 0, 1 ) ), g = hash( i + vec3( 1, 0, 1 ) ), h = hash( i + vec3( 0, 1, 1 ) ), k = hash( i + vec3( 1, 1, 1 ) );
    float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g;
    float k7 = b - a + c - d + e - g - h + k;
    float value = a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z;
    vec3 slope = du * vec3(
      k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z,
      k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x,
      k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y );
    return vec4( value * 2.0 - 1.0, slope * 2.0 );
  }

  // Craters of about one size, at most one per cell: slope in xyz, pale dust in w.
  vec4 field( vec3 p, float size, float share ) {
    vec3 q = p * size;
    vec3 cell = floor( q );
    float pick = hash( cell + 71.0 );
    if ( pick > share ) return vec4( 0.0 );
    vec3 away = q - cell - 0.32 - 0.36 * vec3( hash( cell + 11.0 ), hash( cell + 23.0 ), hash( cell + 37.0 ) );
    float age = hash( cell + 53.0 );
    float r = mix( 0.09, 0.3, pow( hash( cell + 97.0 ), 2.0 ) );
    float d = max( length( away ), 1e-4 );
    float t = d / r;
    t *= 1.0 + 0.03 * dot( sin( away * ( 4.0 / r ) + cell ), vec3( 1.0 ) );
    float seen = 1.0 - smoothstep( 0.12, 0.45, pixel * size / r );
    float bowl = pow( max( t, 1e-3 ), 2.6 );
    float rise = t < 1.0 ? 5.2 * bowl / max( t, 1e-3 ) * ( 1.0 - bowl ) : - 1.4 * ( t - 1.0 ) * exp( - 4.0 * ( t - 1.0 ) );
    float fits = 1.0 - smoothstep( 0.22, 0.32, d ); // fade out before the cell ends
    return seen * vec4( mix( 0.17, 0.045, age ) * rise * mix( 1.0, fits, step( 1.0, t ) ) * away / d, step( age, 0.1 ) * exp( - 1.6 * t ) * fits );
  }

  float layers( vec3 p ) {
    float sum = 0.0, strength = 0.5;
    for ( int k = 0; k < 6; k ++ ) {
      sum += strength * noise( p ).x;
      p = p.yzx * 2.13 + 3.7;
      strength *= 0.55;
    }
    return sum;
  }

  void main() {
    // Turned so that the widest plains face us at full moon.
    const mat3 FRONT = mat3( 0.342, 0.0, 0.94, 0.0, 1.0, 0.0, - 0.94, 0.0, 0.342 );
    vec3 p = FRONT * normalize( vPoint );
    vec3 slope = vec3( 0.0 );
    float glaze;
    // Unevenness at every scale, each finer and fainter, until the screen cannot show it.
    float size = 2.3;
    float strength = 0.021;
    float grain = 0.0;
    for ( int k = 0; k < 6; k ++ ) {
      float visible = 1.0 - smoothstep( 0.3, 0.8, pixel * size );
      if ( visible <= 0.0 ) break;
      vec4 n = noise( p * size + 9.7 );
      slope += n.yzw * strength * visible;
      grain += n.x * visible;
      size *= 2.17;
      strength *= 0.99;
    }

    // Broad plains of darker rock with ragged shores. They are younger, so smoother too.
    vec3 bend = vec3( noise( p * 2.1 + 5.0 ).x, noise( p * 2.1 + 15.0 ).x, noise( p * 2.1 + 25.0 ).x );
    float land = layers( p * 1.25 + 0.12 * bend + 2.6 );
    float plains = smoothstep( - 0.13, 0.13, land );
    float dust = 0.0;
    slope *= 1.0 - 0.45 * plains;

    // Craters from wide to tiny. Each layer is turned, so the cells never line up.
    const mat3 TURN = mat3( 0.36, 0.48, - 0.8, - 0.8, 0.6, 0.0, 0.48, 0.64, 0.6 );
    mat3 turn = TURN;
    float scale = 4.3;
    for ( int k = 0; k < 8; k ++ ) {
      vec4 f = field( turn * p, scale, mix( 0.8, 0.4, plains ) );
      slope += f.xyz * turn;
      dust += f.w;
      turn = TURN * turn;
      scale *= 1.55;
    }

    glaze = 1.0 - 0.27 * plains + 0.17 * layers( p * 3.7 + 8.0 ) + 0.012 * grain + 0.2 * dust;

    gl_FragColor = vec4( ( slope - p * dot( slope, p ) ) * FRONT, glaze );
  }
`

export function bakeTerrain(renderer, size) {
  const target = new WebGLCubeRenderTarget(size, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    anisotropy: 4,
  })
  const material = new ShaderMaterial({
    side: BackSide,
    uniforms: { pixel: { value: Math.PI / 2 / size } },
    vertexShader: 'varying vec3 vPoint;\nvoid main() { vPoint = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: TERRAIN,
  })
  const geometry = new SphereGeometry(1, 64, 32)
  const scene = new Scene()
  scene.add(new Mesh(geometry, material))
  new CubeCamera(0.1, 2, target).update(renderer, scene)
  geometry.dispose()
  material.dispose()
  return target
}
