import * as THREE from "three"

export type HeroThree = { destroy: () => void }

/** A linked star: a real button laid over the canvas that calls `onSelect(id)` when pressed. */
export type HeroStarLink = { star: PrimaryKey; id: string; label: string }
export type HeroOptions = { links?: readonly HeroStarLink[]; onSelect?: (id: string) => void }

type Tier = "desktop" | "tablet" | "mobile"
type Rng = () => number

type PrimaryStarDef = {
  hip: number
  name: string
  desig: string
  mag: number
  bv: number
  ly: number
  v: readonly [number, number, number]
}

// J2000 unit vectors on the celestial sphere (Hipparcos / HYG v4.1). Astronomical data — do not adjust.
// ly: distance in light-years (HYG v4.1 `dist` in parsecs x 3.26156, rounded). Used only by the depth view.
const PRIMARY_LIBRA_STARS = {
  theta: { hip: 77853, name: "", desig: "θ Lib", mag: 4.13, bv: 1.003, ly: 169, v: [-0.501005, -0.28785, 0.816172] },
  gamma: { hip: 76333, name: "Zubenelhakrabi", desig: "γ Lib", mag: 3.91, bv: 1.007, ly: 163, v: [-0.569927, -0.255269, 0.781038] },
  beta: { hip: 74785, name: "Zubeneschamali", desig: "β Lib", mag: 2.61, bv: -0.071, ly: 185, v: [-0.644004, -0.163032, 0.747449] },
  alpha2: { hip: 72622, name: "Zubenelgenubi", desig: "α² Lib", mag: 2.75, bv: 0.147, ly: 76, v: [-0.706074, -0.276338, 0.651995] },
  sigma: { hip: 73714, name: "Brachium", desig: "σ Lib", mag: 3.25, bv: 1.674, ly: 288, v: [-0.627922, -0.427073, 0.650632] },
} satisfies Record<string, PrimaryStarDef>

export type PrimaryKey = keyof typeof PRIMARY_LIBRA_STARS

const PRIMARY_ORDER = ["theta", "gamma", "beta", "alpha2", "sigma"] as const

// Stellarium modern stick figure: θ → γ → β → α² → σ → γ (quadrilateral closed at γ).
const LIBRA_LINES = [
  ["theta", "gamma"],
  ["gamma", "beta"],
  ["beta", "alpha2"],
  ["alpha2", "sigma"],
  ["sigma", "gamma"],
] as const satisfies readonly (readonly [PrimaryKey, PrimaryKey])[]

// Real Libra-region stars outside the stick figure (mag < 5 field rule): background only, no lines.
const BACKGROUND_LIBRA_STARS = {
  upsilon: { desig: "υ Lib", mag: 3.6, bv: 1.361, v: [-0.515138, -0.471552, 0.715731], z: -2.4 },
  tau: { desig: "τ Lib", mag: 3.66, bv: -0.177, v: [-0.502001, -0.496637, 0.708059], z: -3.1 },
} satisfies Record<string, { desig: string; mag: number; bv: number; v: readonly [number, number, number]; z: number }>

// Gnomonic projection onto the figure plane: camera-facing from +z, east on the left,
// reproducing the apparent-sky arrangement of the IAU Libra chart without mirroring.
const CENTROID: readonly [number, number, number] = [-0.614905, -0.284279, 0.73558]
const TAN_SCALE = 11.42

function projectLib(v: readonly [number, number, number]): { x: number; y: number; z: number } {
  const rl = Math.hypot(CENTROID[2], CENTROID[0])
  const right = [-CENTROID[2] / rl, 0, CENTROID[0] / rl]
  const up = [
    right[1] * CENTROID[2] - right[2] * CENTROID[1],
    right[2] * CENTROID[0] - right[0] * CENTROID[2],
    right[0] * CENTROID[1] - right[1] * CENTROID[0],
  ]
  const d = v[0] * CENTROID[0] + v[1] * CENTROID[1] + v[2] * CENTROID[2]
  return {
    x: ((v[0] * right[0] + v[1] * right[1] + v[2] * right[2]) / d) * TAN_SCALE,
    y: ((v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / d) * TAN_SCALE,
    z: -(1 - d) * TAN_SCALE,
  }
}

type SceneStar = PrimaryStarDef & { x: number; y: number; z: number }

const PRIMARY_SCENE = {} as Record<PrimaryKey, SceneStar>
for (const key of PRIMARY_ORDER) {
  PRIMARY_SCENE[key] = { ...PRIMARY_LIBRA_STARS[key], ...projectLib(PRIMARY_LIBRA_STARS[key].v) }
}

const CONFIG = {
  seed: 20251008,

  figScale: 1.6,
  hostFill: 0.78, // share of the host box the figure spans
  camera: { fov: 38, near: 0.1, far: 60 },

  palette: {
    starWhite: "#f7f2e9",
    violet: "#8ca986",
    violetLight: "#a4bd9f",
    violetDeep: "#6f8f69",
    highlight: "#f4ede2",
    dustGrey: "#a9a595",
  },

  sweep: { baseSize: 46, fieldSize: 16 },

  twinkle: { ampBright: 0.06, ampDim: 0.16, burstAmp: 0.3 },

  drag: {
    sensitivity: 1.0,
    follow: 9.0,
    maxYaw: 70,
    maxPitch: 35,
    friction: 3.5,
    minFling: 0.25,
    stopSpeed: 0.02,
    returnToFront: true,
    returnDelay: 3.5,
    returnRate: 1.8,
    deadzonePx: 4,
  },

  // Depth view: turning the figure slides each star to its real distance (span = total depth, scene units).
  depth: { span: 3.0, startDeg: 6, fullDeg: 30, ease: 3.2, sideYawDeg: 54, sidePitchDeg: 9 },

  hot: { ease: 10 },

  parallax: { camera: 0.12, fieldFollow: 0.03, decorStaticFollow: 0.015, decorFollow: 0.06, damping: 3.0, radius: 0.22 },

  sway: { yawDeg: 2.2, pitchDeg: 1.4, periodsSec: [47, 71] },

  drift: { yawDeg: 14, pitchDeg: 5, periodsSec: [40, 53] },

  aura: { alpha: 0.05, periodSec: 26 },

  lighting: { exposure: 1.15, haloR0: 0.9, hazeAlpha: 0.006 },

  lines: { widthPx: 1.4, featherPx: 0.8, gap: 0.05, alpha: 0.55, traceDur: 1.0, traceStagger: 0.16 },

  pulse: { enabled: true, periodSec: 8.0 },

  haze: { periodSec: 20, wob: 0.1 },

  reveal: { starsSec: 1.4, linesSec: 1.0, fieldDelay: 1.6, fieldSec: 1.0 },

  tiers: {
    desktop: { dprCap: 1.75, field: 520, spikes: true, haze: true, decor: 14, sizeMul: 1 },
    tablet: { dprCap: 1.5, field: 300, spikes: true, haze: true, decor: 9, sizeMul: 1 },
    mobile: { dprCap: 1.25, field: 170, spikes: false, haze: false, decor: 5, sizeMul: 1.14 },
  },

  quality: { warmupFrames: 20, sampleFrames: 60, frameMs: 22, dprStep: 0.25, recheckMs: 2000 },
}

const FIG_SCALE = CONFIG.figScale

// Depth of each star from its real distance: the nearest in front of the figure's plane, the farthest behind.
const DEPTH_Z = (() => {
  const lys = PRIMARY_ORDER.map(k => PRIMARY_SCENE[k].ly)
  const lo = Math.min(...lys)
  const hi = Math.max(...lys)
  const out = {} as Record<PrimaryKey, number>
  for (const k of PRIMARY_ORDER) out[k] = (CONFIG.depth.span * ((lo + hi) / 2 - PRIMARY_SCENE[k].ly)) / (hi - lo)
  return out
})()

// Where each star's label sits, chosen to stay clear of the figure's lines.
const STAR_SIDE: Record<PrimaryKey, string> = { theta: "b", gamma: "tl", beta: "t", alpha2: "l", sigma: "b" }

function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const MAG_REF = 2.61
const magToFlux = (mag: number) => Math.pow(10, -0.4 * (mag - MAG_REF))
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

function softClamp(v: number, limit: number): number {
  const a = Math.abs(v)
  const knee = limit * 0.7
  if (a <= knee) return v
  return Math.sign(v) * (knee + (limit - knee) * Math.tanh((a - knee) / (limit - knee)))
}

const clampN = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Star colours follow the real B-V colour index, mapped into the sage and sand palette:
// hot stars sage-white, Sun-like stars sand-white, cool giants amber sand.
const BV_STOPS: readonly (readonly [number, string])[] = [
  [-0.2, "#c7dfc3"],
  [0.15, "#e2ebd9"],
  [0.6, "#f1ebdd"],
  [1.0, "#e9d6b9"],
  [1.7, "#d9a56f"],
]
const BV_COLORS = BV_STOPS.map(([, hex]) => new THREE.Color(hex))

function bvToPalette(bv: number): THREE.Color {
  const v = clampN(bv, BV_STOPS[0][0], BV_STOPS[BV_STOPS.length - 1][0])
  for (let i = 1; i < BV_STOPS.length; i++) {
    if (v <= BV_STOPS[i][0]) {
      const t = (v - BV_STOPS[i - 1][0]) / (BV_STOPS[i][0] - BV_STOPS[i - 1][0])
      return BV_COLORS[i - 1].clone().lerp(BV_COLORS[i], t)
    }
  }
  return BV_COLORS[BV_COLORS.length - 1].clone()
}

const STAR_VERT =  `
attribute float aFlux;
attribute float aSeed;
attribute vec3 aTint;
attribute float aSpike;
attribute vec3 aDeep;
attribute float aHot;

uniform float uTime;
uniform float uPixelRatio;
uniform float uSizeBase;
uniform float uRefDist;
uniform float uTwinkle;
uniform float uReveal;
uniform float uDepth;
uniform vec2 uPointerNDC;
uniform float uAspect;
uniform float uPointerRadius;
uniform float uMaxPoint;
uniform float uMode;   
uniform vec3 uInk;
uniform vec3 uLightPos[6];
uniform float uLightFlux[6];

varying vec3 vTint;
varying float vI;
varying float vSpike;
varying float vFlux;

float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453); }

void main() {
  vec3 pos = mix(position, aDeep, uDepth);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  // Size follows the flat position, so a star keeps its apparent size while it slides in depth.
  float sizeDist = -(modelViewMatrix * vec4(position, 1.0)).z;

  float st = (1.0 - clamp(aFlux, 0.0, 1.0)) * 0.5;
  float seq = clamp((uReveal - st) / 0.5, 0.0, 1.0);

  float s = aSeed * 6.2831;
  float tw = 0.50 * sin(uTime * (3.5 + 6.0 * aSeed) + s * 3.0)
           + 0.30 * sin(uTime * (7.0 + 7.0 * aSeed) + s * 7.0)
           + 0.20 * sin(uTime * (1.6 + 2.0 * aSeed) + s * 11.0);
  float amp = mix(0.16, 0.06, clamp(aFlux, 0.0, 1.0));

  float period = 6.0 + 9.0 * hash11(aSeed * 91.7);
  float tt = uTime + aSeed * period;
  float cycle = floor(tt / period);
  float ph = tt - cycle * period;
  float fire = step(0.45, hash11(cycle + aSeed * 57.3));
  float burst = fire * exp(-pow((ph - 0.25) / 0.14, 2.0)) * 0.30;
  float tw01 = 1.0 + uTwinkle * (amp * tw + burst * (tw * 0.5 + 0.5));

  vec2 ndc = gl_Position.xy / gl_Position.w;
  float hasPointer = step(abs(uPointerNDC.x), 4.0);
  float near = smoothstep(uPointerRadius, 0.0, length((ndc - uPointerNDC) * vec2(uAspect, 1.0))) * hasPointer;

  float lightSum = 0.0;
  for (int i = 0; i < 6; i++) {
    lightSum += uLightFlux[i] / (1.0 + pow(distance(pos, uLightPos[i]), 2.0) / 0.81);
  }

  vI = (0.26 + 0.74 * pow(aFlux, 0.62)) * (1.0 + 0.30 * min(lightSum, 1.2)) * tw01 * seq * (1.0 + 0.35 * near) * (1.0 + 0.9 * aHot);
  vTint = aTint;
  vSpike = max(aSpike, aHot * 0.7);
  vFlux = clamp(aFlux, 0.0, 1.0);

  float size = uSizeBase * (0.34 + 0.66 * pow(aFlux, 0.42)) * (1.0 + 0.10 * (tw01 - 1.0) + 0.15 * near) * (1.0 + 0.3 * aHot);
  gl_PointSize = clamp(size * uPixelRatio * (uRefDist / sizeDist), 2.0, uMaxPoint);
}
`

const STAR_FRAG =  `
uniform vec3 uHalo;
uniform float uExposure;
uniform float uMode;
uniform vec3 uInk;

varying vec3 vTint;
varying float vI;
varying float vSpike;
varying float vFlux;

void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;
  float edge = 1.0 - smoothstep(0.55, 1.0, r);
  float coreR = mix(0.13, 0.085, vFlux);
  float core = exp(-pow(r / coreR, 2.0));
  float glow = exp(-r * mix(6.0, 3.4, vFlux)) * edge;
  vec2 q = abs(p);
  float spikes = (exp(-q.x * 38.0) * exp(-q.y * 2.6) + exp(-q.y * 38.0) * exp(-q.x * 2.6)) * edge * vSpike;

  vec3 spikeTint = mix(mix(vTint, vec3(1.0), 0.75), uInk, uMode);
  vec3 coreTint = mix(vTint, uInk, uMode);

  vec3 col = coreTint * (core * (1.3 + 1.9 * vFlux) + glow * (0.14 + 0.30 * vFlux))
           + spikeTint * spikes * (0.08 + 0.10 * vFlux)
           + uHalo * glow * (0.16 + 0.26 * vFlux) * mix(1.0, 0.7, uMode);
  col *= vI;
  col = 1.0 - exp(-col * uExposure);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>

  gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), 0.0, 1.0);

  // Light theme: a dark ink cannot double as its own alpha, so intensity sets coverage.
  if (uMode > 0.5) {
    float lum = core * (1.3 + 1.9 * vFlux) + glow * (0.07 + 0.15 * vFlux) + spikes * (0.08 + 0.10 * vFlux);
    float cover = 1.0 - exp(-lum * vI * uExposure);
    gl_FragColor = vec4(linearToOutputTexel(vec4(uInk, 1.0)).rgb * cover, cover);
  }
}
`

const LINE_VERT =  `
attribute vec3 aOther;
attribute float aSide;
attribute float aAlong;
attribute float aFade;
attribute float aSeg;
attribute float aDelay;
attribute float aDur;
attribute vec3 aDeepPos;
attribute vec3 aDeepOther;

uniform vec2 uResolution;
uniform float uHalfPx;
uniform float uFeatherPx;
uniform float uTrace;
uniform float uDepth;

varying vec3 vLocal;
varying float vAlong;
varying float vAcross;
varying float vFade;
varying float vSeg;
varying float vProg;

void main() {
  vec3 p0 = mix(position, aDeepPos, uDepth);
  vec3 p1 = mix(aOther, aDeepOther, uDepth);
  vec4 c0 = projectionMatrix * modelViewMatrix * vec4(p0, 1.0);
  vec4 c1 = projectionMatrix * modelViewMatrix * vec4(p1, 1.0);
  vec2 dir = normalize((c1.xy / c1.w - c0.xy / c0.w) * uResolution);
  vec2 nrm = vec2(-dir.y, dir.x);
  gl_Position = c0;
  gl_Position.xy += nrm * aSide * ((uHalfPx + uFeatherPx) / uResolution) * c0.w;
  vLocal = p0;
  vAlong = aAlong;
  vAcross = aSide;
  vFade = aFade;
  vSeg = aSeg;
  vProg = clamp((uTrace - aDelay) / aDur, 0.0, 1.0);
}
`

const LINE_FRAG =  `
uniform float uMode;
uniform vec3 uLine;
uniform vec3 uHighlight;
uniform float uLineAlpha;
uniform float uR0;
uniform float uPulseEnabled;
uniform vec2 uPulse;
uniform vec3 uStarPos[13];
uniform float uStarFlux[13];
uniform float uHalfPx;
uniform float uFeatherPx;

varying vec3 vLocal;
varying float vAlong;
varying float vAcross;
varying float vFade;
varying float vSeg;
varying float vProg;

void main() {

  float L = 0.0;
  for (int i = 0; i < 13; i++) {
    float d = distance(vLocal, uStarPos[i]);
    L += uStarFlux[i] / (1.0 + (d * d) / (uR0 * uR0));
  }
  float ends = smoothstep(0.0, vFade, vAlong) * (1.0 - smoothstep(1.0 - vFade, 1.0, vAlong));
  float dPx = abs(vAcross) * (uHalfPx + uFeatherPx);
  float across = 1.0 - smoothstep(max(uHalfPx - uFeatherPx, 0.0), uHalfPx + uFeatherPx, dPx);
  float seen = 1.0 - smoothstep(vProg - 0.06, vProg, vAlong);
  float head = exp(-pow((vAlong - vProg) / 0.04, 2.0)) * step(0.001, vProg) * step(vProg, 0.999);

  float a = uLineAlpha * (0.55 + 0.9 * min(L, 1.6)) * ends * across * seen;
  vec3 col = uLine * a;

  float pulse = exp(-pow((vAlong - uPulse.y) / 0.05, 2.0))
              * step(0.5, uPulseEnabled) * (1.0 - step(0.5, abs(vSeg - uPulse.x)));
  col += uHighlight * (head * 0.5 + pulse * 0.8) * across;

  col = 1.0 - exp(-col * 1.15);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), 0.0, 1.0);

  if (uMode > 0.5) {
    float cover = clamp(a * 1.2 + (head * 0.5 + pulse * 0.5) * across, 0.0, 1.0);
    gl_FragColor = vec4(linearToOutputTexel(vec4(uLine, 1.0)).rgb * cover, cover);
  }
}
`

const FIELD_VERT =  `
attribute float aSeed;
attribute vec3 aTint;
attribute float aFlux;

uniform float uTime;
uniform float uPixelRatio;
uniform float uSizeBase;
uniform float uRefDist;
uniform float uTwinkle;
uniform float uReveal;

varying vec3 vTint;
varying float vI;

void main() {
  vec3 p = position;
  float s = aSeed * 6.2831;
  p.x += sin(uTime * 0.031 + s) * 0.012;
  p.y += cos(uTime * 0.023 + s * 1.7) * 0.012;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float tw = 0.6 * sin(uTime * (2.2 + 3.5 * aSeed) + s * 3.0) + 0.4 * sin(uTime * (5.5 + 4.0 * aSeed) + s * 7.0);
  float tw01 = 1.0 + uTwinkle * 0.08 * tw;

  vI = (0.11 + 0.45 * pow(aFlux, 0.92)) * tw01 * uReveal;
  vTint = aTint;

  float size = uSizeBase * (0.28 + 0.42 * sqrt(aFlux));
  gl_PointSize = clamp(size * uPixelRatio * (uRefDist / -mv.z), 1.5, 7.0 + 7.0 * smoothstep(0.35, 1.0, aFlux));
}
`

const FIELD_FRAG =  `
uniform float uExposure;
uniform vec3 uTintMul;
varying vec3 vTint;
varying float vI;

void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;
  float edge = 1.0 - smoothstep(0.55, 1.0, r);
  float core = exp(-pow(r / 0.13, 2.0));
  float glow = exp(-r * 4.0) * edge;

  vec3 col = vTint * uTintMul * (core * 1.3 + glow * 0.18) * vI;
  col = 1.0 - exp(-col * uExposure);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), 0.0, 1.0);
}
`

const HAZE_VERT =  `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const HAZE_FRAG =  `
uniform vec3 uColor;
uniform float uAlpha;
varying vec2 vUv;

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float a = exp(-r * r * 3.4) * uAlpha * (1.0 - smoothstep(0.55, 0.95, r));
  gl_FragColor = vec4(uColor * a, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), 0.0, 1.0);
}
`

type StarBuild = {
  positions: Float32Array
  flux: Float32Array
  seeds: Float32Array
  tints: Float32Array
  spikes: Float32Array
  count: number
}

function buildPrimary(spikesOn: boolean): StarBuild {
  const rng = mulberry32(CONFIG.seed)
  const count = PRIMARY_ORDER.length
  const positions = new Float32Array(count * 3)
  const flux = new Float32Array(count)
  const seeds = new Float32Array(count)
  const tints = new Float32Array(count * 3)
  const spikes = new Float32Array(count)

  PRIMARY_ORDER.forEach((key, i) => {
    const d = PRIMARY_SCENE[key]
    positions[i * 3] = d.x
    positions[i * 3 + 1] = d.y
    positions[i * 3 + 2] = d.z
    flux[i] = magToFlux(d.mag)
    seeds[i] = rng()
    const c = bvToPalette(d.bv)
    tints[i * 3] = c.r
    tints[i * 3 + 1] = c.g
    tints[i * 3 + 2] = c.b
    spikes[i] = spikesOn && d.mag < 3.0 ? Math.min(1, flux[i]) : 0
  })

  return { positions, flux, seeds, tints, spikes, count }
}

// Faint decorative stars scattered around the figure (own layer, no lines, dimmer than
// any primary). The brightest among them act as secondary light sources for the figure.
// The first `staticCount` stars ignore drag entirely; the rest drift very slightly.
function buildDecor(count: number): StarBuild & { staticCount: number } {
  const rng = mulberry32(CONFIG.seed + 2)
  const staticCount = count - Math.max(1, Math.round(count * 0.25))
  const positions = new Float32Array(count * 3)
  const flux = new Float32Array(count)
  const seeds = new Float32Array(count)
  const tints = new Float32Array(count * 3)
  const spikes = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2
    const rad = 1.5 + Math.pow(rng(), 1.4) * 1.9
    positions[i * 3] = Math.cos(ang) * rad * 1.15
    positions[i * 3 + 1] = Math.sin(ang) * rad * 0.85
    positions[i * 3 + 2] = -0.4 - rng() * 1.5
    flux[i] = Math.pow(rng(), 2.2) * 0.22
    seeds[i] = rng()
    const c = bvToPalette(-0.1 + rng() * 1.4)
    tints[i * 3] = c.r
    tints[i * 3 + 1] = c.g
    tints[i * 3 + 2] = c.b
  }

  return { positions, flux, seeds, tints, spikes, count, staticCount }
}

type LineBuild = {
  positions: Float32Array
  others: Float32Array
  sides: Float32Array
  alongs: Float32Array
  fades: Float32Array
  segs: Float32Array
  delays: Float32Array
  durs: Float32Array
}

function buildLines(
  cfg: typeof CONFIG.lines,
  at: (k: PrimaryKey) => { x: number; y: number; z: number } = k => PRIMARY_SCENE[k],
): LineBuild {
  const n = LIBRA_LINES.length
  const positions = new Float32Array(n * 4 * 3)
  const others = new Float32Array(n * 4 * 3)
  const sides = new Float32Array(n * 4)
  const alongs = new Float32Array(n * 4)
  const fades = new Float32Array(n * 4)
  const segs = new Float32Array(n * 4)
  const delays = new Float32Array(n * 4)
  const durs = new Float32Array(n * 4)

  for (let s = 0; s < n; s++) {
    const [aKey, bKey] = LIBRA_LINES[s]
    const a = at(aKey)
    const b = at(bKey)
    const dx = b.x - a.x
    const dy = b.y - a.y
    const dz = b.z - a.z
    const len = Math.hypot(dx, dy, dz)
    const g = cfg.gap
    const sx = a.x + (dx / len) * g
    const sy = a.y + (dy / len) * g
    const sz = a.z + (dz / len) * g
    const ex = b.x - (dx / len) * g
    const ey = b.y - (dy / len) * g
    const ez = b.z - (dz / len) * g
    const delay = s * cfg.traceStagger
    const dur = cfg.traceDur
    const fade = Math.min(0.18, Math.max(0.03, 0.16 / Math.max(len, 1e-4)))

    for (let v = 0; v < 4; v++) {
      const i = s * 4 + v
      const isEnd = v >= 2
      positions[i * 3] = isEnd ? ex : sx
      positions[i * 3 + 1] = isEnd ? ey : sy
      positions[i * 3 + 2] = isEnd ? ez : sz
      others[i * 3] = isEnd ? sx : ex
      others[i * 3 + 1] = isEnd ? sy : ey
      others[i * 3 + 2] = isEnd ? sz : ez
      sides[i] = v === 0 || v === 2 ? -1 : 1
      alongs[i] = isEnd ? 1 : 0
      fades[i] = fade
      segs[i] = s
      delays[i] = delay
      durs[i] = dur
    }
  }
  return { positions, others, sides, alongs, fades, segs, delays, durs }
}

type FieldBuild = { positions: Float32Array; seeds: Float32Array; tints: Float32Array; flux: Float32Array }

function buildField(count: number, camZ: number, aspect: number): FieldBuild {
  const rng = mulberry32(CONFIG.seed + 1)
  const catalog = Object.values(BACKGROUND_LIBRA_STARS)
  const total = count + catalog.length
  const positions = new Float32Array(total * 3)
  const seeds = new Float32Array(total)
  const tints = new Float32Array(total * 3)
  const flux = new Float32Array(total)
  const base = new THREE.Color(CONFIG.palette.starWhite)
  const warm = new THREE.Color("#ffe9cf")
  const cool = new THREE.Color("#e4eedf")
  const grey = new THREE.Color(CONFIG.palette.dustGrey)
  const c = new THREE.Color()

  const fovHalf = THREE.MathUtils.degToRad(CONFIG.camera.fov / 2)
  for (let i = 0; i < count; i++) {
    const shell = i % 3
    const dist = camZ + 5 + shell * 6 + rng() * 6
    const halfH = dist * Math.tan(fovHalf) * 1.3
    const halfW = halfH * Math.max(aspect, 1) * 1.15
    positions[i * 3] = (rng() * 2 - 1) * halfW
    positions[i * 3 + 1] = (rng() * 2 - 1) * halfH
    positions[i * 3 + 2] = camZ - dist
    seeds[i] = rng()
    flux[i] = rng() < 0.06 ? 0.5 + rng() * 0.5 : Math.pow(rng(), 2.2)
    const pick = rng()
    c.copy(pick < 0.7 ? base : pick < 0.9 ? warm : cool)
    c.lerp(grey, 0.5)
    tints[i * 3] = c.r
    tints[i * 3 + 1] = c.g
    tints[i * 3 + 2] = c.b
  }

  catalog.forEach((e, j) => {
    const i = count + j
    const p = projectLib(e.v)
    positions[i * 3] = p.x
    positions[i * 3 + 1] = p.y
    positions[i * 3 + 2] = e.z
    seeds[i] = rng()
    flux[i] = magToFlux(e.mag)
    c.copy(bvToPalette(e.bv)).lerp(grey, 0.35)
    tints[i * 3] = c.r
    tints[i * 3 + 1] = c.g
    tints[i * 3 + 2] = c.b
  })

  return { positions, seeds, tints, flux }
}

let active: { host: HTMLElement; destroy: () => void } | null = null

function pickTier(): Tier {
  const w = window.innerWidth
  if (w < 768) return "mobile"
  if (w < 1100) return "tablet"
  return "desktop"
}

type DragState = "idle" | "dragging" | "inertia"

export function initHeroThree(host: HTMLElement, opts: HeroOptions = {}): HeroThree | null {
  if (active) {
    if (active.host === host) return active
    active.destroy()
    active = null
  }
  if (typeof window === "undefined") return null

  const tierName = pickTier()
  const tier = CONFIG.tiers[tierName]

  const heroEl = (host.closest("#hero") as HTMLElement | null) ?? host
  const fovHalfRad = THREE.MathUtils.degToRad(CONFIG.camera.fov / 2)
  // Frame the figure to the host box, whatever the height of the hero around it.
  const fitCamZ = () => {
    const box = Math.max(1, Math.min(host.clientWidth, host.clientHeight))
    return (FIG_SCALE * Math.max(1, heroEl.clientHeight)) / (CONFIG.hostFill * box * Math.tan(fovHalfRad))
  }
  let baseCamZ = fitCamZ()

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: "high-performance",
      stencil: true,
      depth: true,
    })
  } catch {
    return null
  }
  const canvas = renderer.domElement
  canvas.className = "hero-canvas"
  canvas.style.pointerEvents = "none"
  canvas.style.position = "absolute"
  canvas.style.inset = "0"
  canvas.style.zIndex = "-1"
  canvas.style.touchAction = "pan-y"
  canvas.style.display = "block"
  host.style.touchAction = "pan-y"
  heroEl.style.isolation = "isolate"
  heroEl.appendChild(canvas)

  const dprState = { value: Math.min(window.devicePixelRatio || 1, tier.dprCap) }
  renderer.setPixelRatio(dprState.value)
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const halo = new THREE.Color(CONFIG.palette.violet)
  const lineColor = new THREE.Color(CONFIG.palette.violetLight)
  const violetDeep = new THREE.Color(CONFIG.palette.violetDeep)
  const highlight = new THREE.Color(CONFIG.palette.highlight)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, CONFIG.camera.near, CONFIG.camera.far)

  const root = new THREE.Group()
  const pivot = new THREE.Group()
  pivot.rotation.order = "YXZ"
  const gFig = new THREE.Group()
  const gCreative = new THREE.Group()
  pivot.add(gFig, gCreative)
  const gDecorStatic = new THREE.Group()
  const gDecorDrift = new THREE.Group()
  root.add(pivot, gDecorStatic, gDecorDrift)
  scene.add(root)

  const stars = buildPrimary(tier.spikes)
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute("position", new THREE.BufferAttribute(stars.positions, 3))
  starGeo.setAttribute("aFlux", new THREE.BufferAttribute(stars.flux, 1))
  starGeo.setAttribute("aSeed", new THREE.BufferAttribute(stars.seeds, 1))
  starGeo.setAttribute("aTint", new THREE.BufferAttribute(stars.tints, 3))
  starGeo.setAttribute("aSpike", new THREE.BufferAttribute(stars.spikes, 1))
  const deepAttr = new THREE.BufferAttribute(new Float32Array(stars.positions), 3)
  const hotAttr = new THREE.BufferAttribute(new Float32Array(stars.count), 1)
  starGeo.setAttribute("aDeep", deepAttr)
  starGeo.setAttribute("aHot", hotAttr)

  const decor = buildDecor(tier.decor)
  const mkDecorGeo = (offset: number, n: number) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(decor.positions.slice(offset * 3, (offset + n) * 3), 3))
    g.setAttribute("aFlux", new THREE.BufferAttribute(decor.flux.slice(offset, offset + n), 1))
    g.setAttribute("aSeed", new THREE.BufferAttribute(decor.seeds.slice(offset, offset + n), 1))
    g.setAttribute("aTint", new THREE.BufferAttribute(decor.tints.slice(offset * 3, (offset + n) * 3), 3))
    g.setAttribute("aSpike", new THREE.BufferAttribute(decor.spikes.slice(offset, offset + n), 1))
    g.setAttribute("aDeep", new THREE.BufferAttribute(decor.positions.slice(offset * 3, (offset + n) * 3), 3))
    g.setAttribute("aHot", new THREE.BufferAttribute(new Float32Array(n), 1))
    return g
  }
  const decorGeoStatic = mkDecorGeo(0, decor.staticCount)
  const decorGeoDrift = mkDecorGeo(decor.staticCount, decor.count - decor.staticCount)

  const lightIdx = Array.from(decor.flux.keys()).sort((a, b) => decor.flux[b] - decor.flux[a])
  const decorVec = (i: number) => new THREE.Vector3(decor.positions[i * 3], decor.positions[i * 3 + 1], decor.positions[i * 3 + 2])
  const uLightPos = lightIdx.slice(0, 6).map(decorVec)
  const uLightFlux = lightIdx.slice(0, 6).map(i => decor.flux[i])
  while (uLightPos.length < 6) {
    uLightPos.push(new THREE.Vector3(1e4, 1e4, 1e4))
    uLightFlux.push(0)
  }

  let maxPoint = 64
  try {
    const gl = renderer.getContext() as WebGLRenderingContext
    const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null
    if (range && range.length >= 2) maxPoint = Math.min(128, Math.max(16, range[1]))
  } catch {
  }

  const starMat = new THREE.ShaderMaterial({
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dprState.value },
      uSizeBase: { value: CONFIG.sweep.baseSize * tier.sizeMul },
      uRefDist: { value: 6 },
      uTwinkle: { value: 1 },
      uReveal: { value: 0 },
      uDepth: { value: 0 },
      uPointerNDC: { value: new THREE.Vector2(9, 9) },
      uAspect: { value: 1 },
      uPointerRadius: { value: CONFIG.parallax.radius },
      uMaxPoint: { value: maxPoint },
      uHalo: { value: halo },
      uExposure: { value: CONFIG.lighting.exposure },
      uMode: { value: 0 },
      uInk: { value: new THREE.Color("#1f2b1c") },
      uLightPos: { value: uLightPos },
      uLightFlux: { value: uLightFlux },
    },
  })
  const starPts = new THREE.Points(starGeo, starMat)
  starPts.frustumCulled = false
  gFig.add(starPts)

  const decorStatic = new THREE.Points(decorGeoStatic, starMat)
  decorStatic.frustumCulled = false
  gDecorStatic.add(decorStatic)

  const decorDrift = new THREE.Points(decorGeoDrift, starMat)
  decorDrift.frustumCulled = false
  gDecorDrift.add(decorDrift)

  const lb = buildLines(CONFIG.lines)
  const lineGeo = new THREE.BufferGeometry()
  lineGeo.setAttribute("position", new THREE.BufferAttribute(lb.positions, 3))
  lineGeo.setAttribute("aOther", new THREE.BufferAttribute(lb.others, 3))
  lineGeo.setAttribute("aSide", new THREE.BufferAttribute(lb.sides, 1))
  lineGeo.setAttribute("aAlong", new THREE.BufferAttribute(lb.alongs, 1))
  lineGeo.setAttribute("aFade", new THREE.BufferAttribute(lb.fades, 1))
  lineGeo.setAttribute("aSeg", new THREE.BufferAttribute(lb.segs, 1))
  lineGeo.setAttribute("aDelay", new THREE.BufferAttribute(lb.delays, 1))
  lineGeo.setAttribute("aDur", new THREE.BufferAttribute(lb.durs, 1))
  const lineDeepPos = new THREE.BufferAttribute(new Float32Array(lb.positions), 3)
  const lineDeepOther = new THREE.BufferAttribute(new Float32Array(lb.others), 3)
  lineGeo.setAttribute("aDeepPos", lineDeepPos)
  lineGeo.setAttribute("aDeepOther", lineDeepOther)
  const idx: number[] = []
  for (let s = 0; s < LIBRA_LINES.length; s++) {
    const b = s * 4
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
  }
  lineGeo.setIndex(idx)

  const uStarPos: THREE.Vector3[] = []
  const uStarFlux: number[] = []
  for (const key of PRIMARY_ORDER) {
    const d = PRIMARY_SCENE[key]
    uStarPos.push(new THREE.Vector3(d.x, d.y, d.z))
    uStarFlux.push(magToFlux(d.mag))
  }
  for (const i of lightIdx.slice(0, 8)) {
    uStarPos.push(decorVec(i))
    uStarFlux.push(decor.flux[i])
  }
  while (uStarPos.length < 13) {
    uStarPos.push(new THREE.Vector3(1e4, 1e4, 1e4))
    uStarFlux.push(0)
  }

  // Depth view. Each star slides along its line of sight from Earth (the camera) to a depth set by its real
  // distance. The front view is therefore unchanged; only turning the figure shows the third dimension.
  const flatV = PRIMARY_ORDER.map(k => new THREE.Vector3(PRIMARY_SCENE[k].x, PRIMARY_SCENE[k].y, PRIMARY_SCENE[k].z))
  const deepV = flatV.map(v => v.clone())
  const deepScene = {} as Record<PrimaryKey, { x: number; y: number; z: number }>
  PRIMARY_ORDER.forEach((k, i) => {
    deepScene[k] = deepV[i]
  })
  const earth = new THREE.Vector3()
  const updateDeep = () => {
    earth.set(-root.position.x, -root.position.y, baseCamZ)
    PRIMARY_ORDER.forEach((k, i) => {
      const f = flatV[i]
      const z = DEPTH_Z[k]
      const t = (earth.z - z) / Math.max(1e-3, earth.z - f.z)
      deepV[i].set(earth.x + (f.x - earth.x) * t, earth.y + (f.y - earth.y) * t, z)
      deepAttr.setXYZ(i, deepV[i].x, deepV[i].y, deepV[i].z)
    })
    deepAttr.needsUpdate = true
    const lbDeep = buildLines(CONFIG.lines, k => deepScene[k])
    ;(lineDeepPos.array as Float32Array).set(lbDeep.positions)
    ;(lineDeepOther.array as Float32Array).set(lbDeep.others)
    lineDeepPos.needsUpdate = true
    lineDeepOther.needsUpdate = true
  }

  const lineMat = new THREE.ShaderMaterial({
    vertexShader: LINE_VERT,
    fragmentShader: LINE_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uHalfPx: { value: CONFIG.lines.widthPx },
      uFeatherPx: { value: CONFIG.lines.featherPx },
      uTrace: { value: 0 },
      uDepth: { value: 0 },
      uMode: { value: 0 },
      uLine: { value: lineColor },
      uHighlight: { value: highlight },
      uLineAlpha: { value: CONFIG.lines.alpha },
      uR0: { value: CONFIG.lighting.haloR0 },
      uPulseEnabled: { value: 0 },
      uPulse: { value: new THREE.Vector2(-1, -1) },
      uStarPos: { value: uStarPos },
      uStarFlux: { value: uStarFlux },
    },
  })
  const lines = new THREE.Mesh(lineGeo, lineMat)
  lines.frustumCulled = false
  gFig.add(lines)

  let hazeMat: THREE.ShaderMaterial | null = null
  if (tier.haze) {
    const hazeGeo = new THREE.PlaneGeometry(5.5, 5.5)
    hazeMat = new THREE.ShaderMaterial({
      vertexShader: HAZE_VERT,
      fragmentShader: HAZE_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      uniforms: {
        uColor: { value: violetDeep },
        uAlpha: { value: 0 },
      },
    })
    const haze = new THREE.Mesh(hazeGeo, hazeMat)
    haze.position.set(0.1, 0.55, -1.5)
    haze.renderOrder = -1
    haze.frustumCulled = false
    root.add(haze)
  }

  const auraLobes: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; x: number; y: number; alpha: number; driftR: number; driftPeriod: number; phase: number }[] = []
  const auraGeos: THREE.BufferGeometry[] = []
  const auraMats: THREE.ShaderMaterial[] = []
  const mkAuraLobe = (
    size: [number, number],
    pos: [number, number, number],
    color: THREE.Color,
    alpha: number,
    driftR: number,
    driftPeriod: number,
    phase: number,
  ) => {
    const geo = new THREE.PlaneGeometry(size[0], size[1])
    const mat = new THREE.ShaderMaterial({
      vertexShader: HAZE_VERT,
      fragmentShader: HAZE_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      uniforms: {
        uColor: { value: color },
        uAlpha: { value: alpha },
      },
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(pos[0], pos[1], pos[2])
    mesh.renderOrder = -1
    mesh.frustumCulled = false
    root.add(mesh)
    auraLobes.push({ mesh, mat, x: pos[0], y: pos[1], alpha, driftR, driftPeriod, phase })
    auraGeos.push(geo)
    auraMats.push(mat)
  }

  mkAuraLobe([5.0, 4.6], [-0.1, -0.25, -0.9], halo, 0.05, 0.35, 38, 0)
  mkAuraLobe([3.4, 3.0], [0.9, 0.6, -1.3], violetDeep, 0.035, 0.5, 53, 2.1)

  const fb = buildField(
    tier.field,
    baseCamZ,
    Math.max(1, heroEl.clientWidth) / Math.max(1, heroEl.clientHeight),
  )
  const fieldGeo = new THREE.BufferGeometry()
  fieldGeo.setAttribute("position", new THREE.BufferAttribute(fb.positions, 3))
  fieldGeo.setAttribute("aSeed", new THREE.BufferAttribute(fb.seeds, 1))
  fieldGeo.setAttribute("aTint", new THREE.BufferAttribute(fb.tints, 3))
  fieldGeo.setAttribute("aFlux", new THREE.BufferAttribute(fb.flux, 1))
  const fieldMat = new THREE.ShaderMaterial({
    vertexShader: FIELD_VERT,
    fragmentShader: FIELD_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dprState.value },
      uSizeBase: { value: CONFIG.sweep.fieldSize },
      uRefDist: { value: 6 },
      uTwinkle: { value: 1 },
      uReveal: { value: 0 },
      uExposure: { value: CONFIG.lighting.exposure },
      uTintMul: { value: new THREE.Color(1, 1, 1) },
    },
  })
  const fieldPts = new THREE.Points(fieldGeo, fieldMat)
  fieldPts.frustumCulled = false
  scene.add(fieldPts)

  const coarse = window.matchMedia("(pointer: coarse)").matches
  const reduceMql = window.matchMedia("(prefers-reduced-motion: reduce)")
  let reduced = reduceMql.matches

  let time = 0
  let heroProgress = 0
  let heroVisible = true
  let docHidden = document.visibilityState === "hidden"
  let contextLost = false
  let raf = 0
  let prevNow = 0
  let pulseSeg = -1
  let emaFrameMs = 16
  let govState: "warmup" | "measure" = "warmup"
  let govCount = 0
  let lastStepDown = 0

  let surfaceW = 1
  let surfaceH = 1
  const pointerTarget = { x: 9, y: 9 }
  const pointerCur = { x: 9, y: 9 }
  const rect = { left: 0, top: 0, width: 1, height: 1 }

  // Star buttons and the depth switch are real DOM laid over the canvas: keyboard reachable, 44px targets.
  const links = opts.links ?? []
  const overlay = document.createElement("div")
  overlay.className = "star-links"
  overlay.setAttribute("role", "group")
  overlay.setAttribute("aria-label", "Libra stars, one for each project")
  overlay.dataset.apart = "false"
  overlay.style.opacity = "0"
  const starBtns: { el: HTMLButtonElement; idx: number; id: string }[] = []
  for (const link of links) {
    const idx = PRIMARY_ORDER.indexOf(link.star)
    if (idx < 0) continue
    const def = PRIMARY_LIBRA_STARS[link.star]
    const el = document.createElement("button")
    el.type = "button"
    el.className = "star-link"
    el.dataset.side = STAR_SIDE[link.star]
    el.setAttribute(
      "aria-label",
      `Go to ${link.label}. Star ${def.name || "θ Librae"}, ${def.ly} light-years from Earth.`,
    )
    const ring = document.createElement("span")
    ring.className = "star-link-ring"
    ring.setAttribute("aria-hidden", "true")
    const text = document.createElement("span")
    text.className = "star-link-text"
    text.setAttribute("aria-hidden", "true")
    const nameEl = document.createElement("span")
    nameEl.className = "star-link-name"
    nameEl.textContent = link.label
    const distEl = document.createElement("span")
    distEl.className = "star-link-dist"
    distEl.textContent = `${def.ly} ly`
    text.append(nameEl, distEl)
    el.append(ring, text)
    overlay.appendChild(el)
    starBtns.push({ el, idx, id: link.id })
  }
  const depthBtn = document.createElement("button")
  depthBtn.type = "button"
  depthBtn.className = "star-depth"
  depthBtn.textContent = "Real distances"
  depthBtn.setAttribute("aria-pressed", "false")
  if (starBtns.length) {
    overlay.appendChild(depthBtn)
    heroEl.appendChild(overlay)
  }

  const nStars = PRIMARY_ORDER.length
  const hoverFlag = new Uint8Array(nStars)
  const focusFlag = new Uint8Array(nStars)
  const hotTarget = new Float32Array(nStars)
  const hotCur = new Float32Array(nStars)
  let hoverAny = false
  let holdSide = false
  let depthCur = 0

  const materials = [starMat, lineMat, fieldMat, ...auraMats]
  const geometries = [starGeo, decorGeoStatic, decorGeoDrift, lineGeo, fieldGeo, ...auraGeos]
  if (hazeMat) materials.push(hazeMat)

  const accentInk = new THREE.Color("#3d5737")
  const isLight = () => document.documentElement.getAttribute("data-theme") === "light"

  const applyTheme = () => {
    const light = isLight()
    starMat.uniforms.uMode.value = light ? 1 : 0
    fieldMat.uniforms.uTintMul.value.setScalar(light ? 0.6 : 1)
    lineMat.uniforms.uMode.value = light ? 1 : 0
    lineMat.uniforms.uLine.value = light ? accentInk : lineColor
    lineMat.uniforms.uHighlight.value = light ? accentInk : highlight
    const dst = light ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor
    for (const m of materials) {
      m.blendDst = dst
      m.needsUpdate = true
    }
    if (reduced) step(0)
  }

  const applyComposition = () => {
    const aspect = surfaceW / surfaceH
    const visH = 2 * baseCamZ * Math.tan(fovHalfRad)
    const visW = visH * aspect
    const hr = heroEl.getBoundingClientRect()
    const nr = host.getBoundingClientRect()
    const ndcX = (((nr.left + nr.width / 2) - (hr.left + hr.width / 2)) / Math.max(1, hr.width)) * 2
    const ndcY = -((((nr.top + nr.height / 2) - (hr.top + hr.height / 2)) / Math.max(1, hr.height)) * 2)
    root.position.set((ndcX * visW) / 2, (ndcY * visH) / 2, 0)
    overlay.style.setProperty("--host-x", `${nr.left - hr.left}px`)
    overlay.style.setProperty("--host-y", `${nr.top - hr.top}px`)
    overlay.style.setProperty("--host-w", `${nr.width}px`)
    overlay.style.setProperty("--host-h", `${nr.height}px`)
    overlay.dataset.compact = String(nr.height < 220)
    updateDeep()
  }

  const applySize = () => {
    surfaceW = Math.max(1, heroEl.clientWidth)
    surfaceH = Math.max(1, heroEl.clientHeight)
    const aspect = surfaceW / surfaceH

    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.setSize(surfaceW, surfaceH)

    const res = renderer.getDrawingBufferSize(new THREE.Vector2())
    lineMat.uniforms.uResolution.value.copy(res)
    lineMat.uniforms.uHalfPx.value = CONFIG.lines.widthPx * dprState.value
    lineMat.uniforms.uFeatherPx.value = CONFIG.lines.featherPx * dprState.value
    starMat.uniforms.uPixelRatio.value = dprState.value
    fieldMat.uniforms.uPixelRatio.value = dprState.value
    starMat.uniforms.uAspect.value = aspect

    baseCamZ = fitCamZ()
    camera.position.z = baseCamZ
    starMat.uniforms.uRefDist.value = baseCamZ
    fieldMat.uniforms.uRefDist.value = baseCamZ
    applyComposition()

    if (reduced) step(0)
  }

  const drag = {
    state: "idle" as DragState,
    rawYaw: 0,
    rawPitch: 0,
    vYaw: 0,
    vPitch: 0,
    yaw: 0,
    pitch: 0,
    idleFor: 0,
    id: null as number | null,
    sx: 0,
    sy: 0,
    lx: 0,
    ly: 0,
    lt: 0,
    captured: false,
    pointerDown: false,
  }

  const radPerPx = () =>
    (CONFIG.drag.sensitivity * Math.PI * 0.8) /
    Math.min(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight))

  const updateCursor = (grabbing: boolean) => {
    host.style.cursor = reduced && !coarse ? "default" : grabbing ? "grabbing" : coarse ? "default" : "grab"
  }

  const onPointerDown = (e: PointerEvent) => {
    if (reduced) return
    if (e.pointerType === "mouse" && e.button !== 0) return
    if (drag.id !== null) return
    if (holdSide) {
      holdSide = false
      depthBtn.setAttribute("aria-pressed", "false")
    }
    drag.id = e.pointerId
    drag.pointerDown = true
    drag.sx = e.clientX
    drag.sy = e.clientY
    drag.vYaw = 0
    drag.vPitch = 0
    drag.rawYaw = drag.yaw
    drag.rawPitch = drag.pitch
    drag.state = "idle"
    drag.idleFor = 0
  }

  const onDragMove = (e: PointerEvent) => {
    if (reduced) return
    if (e.pointerId !== drag.id) return
    if (!drag.captured) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < CONFIG.drag.deadzonePx) return
      drag.captured = true
      drag.state = "dragging"
      try {
        host.setPointerCapture(e.pointerId)
      } catch {
      }
      drag.lx = e.clientX
      drag.ly = e.clientY
      drag.lt = e.timeStamp
      updateCursor(true)
      return
    }
    const k = radPerPx()
    const dx = e.clientX - drag.lx
    const dy = e.clientY - drag.ly
    const dts = Math.max(1, e.timeStamp - drag.lt) / 1000
    drag.rawYaw += dx * k
    if (e.pointerType !== "touch") drag.rawPitch += dy * k
    drag.vYaw += ((dx * k) / dts - drag.vYaw) * 0.35
    drag.vPitch += (((e.pointerType !== "touch" ? dy * k : 0) / dts) - drag.vPitch) * 0.35
    drag.lx = e.clientX
    drag.ly = e.clientY
    drag.lt = e.timeStamp
  }

  const onDragUp = () => {
    if (drag.state === "dragging") {
      const speed = Math.hypot(drag.vYaw, drag.vPitch)
      drag.state = speed > CONFIG.drag.minFling ? "inertia" : "idle"
      drag.idleFor = 0
    }
    drag.id = null
    drag.captured = false
    drag.pointerDown = false
    updateCursor(false)
  }

  const onPointerLeave = () => {
    pointerTarget.x = 9
    pointerTarget.y = 9
  }

  const onPointerMove = (e: PointerEvent) => {
    pointerTarget.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    pointerTarget.y = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
  }

  let scrollQueued = false
  const readRect = () => {
    const r = heroEl.getBoundingClientRect()
    rect.left = r.left
    rect.top = r.top
    rect.width = r.width
    rect.height = r.height
  }

  const applyScroll = () => {
    readRect()
    heroProgress = clamp01(-rect.top / Math.max(1, rect.height))
  }

  const onScroll = () => {
    if (scrollQueued) return
    scrollQueued = true
    requestAnimationFrame(() => {
      scrollQueued = false
      applyScroll()
    })
  }

  const sway = CONFIG.sway
  const swayYawW = THREE.MathUtils.degToRad(sway.yawDeg)
  const swayPitchW = THREE.MathUtils.degToRad(sway.pitchDeg)
  const drift = CONFIG.drift
  const driftYawW = THREE.MathUtils.degToRad(drift.yawDeg)
  const driftPitchW = THREE.MathUtils.degToRad(drift.pitchDeg)
  const TWO_PI = Math.PI * 2
  const depthStart = THREE.MathUtils.degToRad(CONFIG.depth.startDeg)
  const depthFull = THREE.MathUtils.degToRad(CONFIG.depth.fullDeg)
  const sideYaw = THREE.MathUtils.degToRad(CONFIG.depth.sideYawDeg)
  const sidePitch = THREE.MathUtils.degToRad(CONFIG.depth.sidePitchDeg)

  const refreshHot = (idx: number) => {
    hotTarget[idx] = hoverFlag[idx] || focusFlag[idx] ? 1 : 0
    hoverAny = hotTarget.some(v => v > 0)
    if (reduced) step(0)
  }

  const setSide = (on: boolean) => {
    if (reduced) return
    holdSide = on
    depthBtn.setAttribute("aria-pressed", String(on))
    if (on) {
      drag.state = "idle"
      drag.vYaw = 0
      drag.vPitch = 0
      drag.idleFor = 0
    } else {
      drag.idleFor = CONFIG.drag.returnDelay + 1
    }
  }

  const tmpV = new THREE.Vector3()
  let lastReveal = -1
  let lastApart = false
  const updateOverlay = () => {
    if (!starBtns.length) return
    camera.updateMatrixWorld()
    starPts.updateWorldMatrix(true, false)
    for (const b of starBtns) {
      tmpV.lerpVectors(flatV[b.idx], deepV[b.idx], depthCur).applyMatrix4(starPts.matrixWorld).project(camera)
      const px = (tmpV.x * 0.5 + 0.5) * surfaceW
      const py = (-tmpV.y * 0.5 + 0.5) * surfaceH
      b.el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`
    }
    const rv = reduced ? 1 : clamp01((time - 1.4) / 0.8)
    if (rv !== lastReveal) {
      overlay.style.opacity = String(rv)
      lastReveal = rv
    }
    const apart = depthCur > 0.35
    if (apart !== lastApart) {
      overlay.dataset.apart = String(apart)
      lastApart = apart
    }
  }

  const step = (dt: number) => {
    time += dt

    const c = CONFIG.drag
    const maxY = THREE.MathUtils.degToRad(c.maxYaw)
    const maxP = THREE.MathUtils.degToRad(c.maxPitch)
    if (drag.state === "inertia") {
      const f = Math.exp(-c.friction * dt)
      drag.vYaw *= f
      drag.vPitch *= f
      drag.rawYaw += drag.vYaw * dt
      drag.rawPitch += drag.vPitch * dt
      if (Math.hypot(drag.vYaw, drag.vPitch) < c.stopSpeed) {
        drag.state = "idle"
        drag.idleFor = 0
      }
    } else if (drag.state === "idle" && !drag.pointerDown) {
      const e = 1 - Math.exp(-c.returnRate * dt)
      if (holdSide) {
        drag.rawYaw += (sideYaw - drag.rawYaw) * e
        drag.rawPitch += (sidePitch - drag.rawPitch) * e
      } else {
        if (!hoverAny) drag.idleFor += dt
        if (c.returnToFront && drag.idleFor > c.returnDelay) {
          drag.rawYaw += (0 - drag.rawYaw) * e
          drag.rawPitch += (0 - drag.rawPitch) * e
        }
      }
    }
    drag.rawYaw = Math.max(-maxY * 1.6, Math.min(maxY * 1.6, drag.rawYaw))
    drag.rawPitch = Math.max(-maxP * 1.6, Math.min(maxP * 1.6, drag.rawPitch))
    const followEase = 1 - Math.exp(-c.follow * dt)
    drag.yaw += (softClamp(drag.rawYaw, maxY) - drag.yaw) * followEase
    drag.pitch += (softClamp(drag.rawPitch, maxP) - drag.pitch) * followEase

    let swayYaw = 0
    let swayPitch = 0
    let driftYaw = 0
    let driftPitch = 0
    if (!reduced && dt > 0) {
      swayYaw = Math.sin((time * TWO_PI) / sway.periodsSec[0]) * swayYawW
      swayPitch = Math.sin((time * TWO_PI) / sway.periodsSec[1]) * swayPitchW
      driftYaw = Math.sin((time * TWO_PI) / drift.periodsSec[0]) * driftYawW
      driftPitch = Math.sin((time * TWO_PI) / drift.periodsSec[1]) * driftPitchW
    }
    pivot.rotation.set(drag.pitch + swayPitch + driftPitch, drag.yaw + swayYaw + driftYaw, 0)
    fieldPts.rotation.set(
      pivot.rotation.x * CONFIG.parallax.fieldFollow,
      pivot.rotation.y * CONFIG.parallax.fieldFollow,
      0,
    )
    gDecorStatic.rotation.set(
      pivot.rotation.x * CONFIG.parallax.decorStaticFollow,
      pivot.rotation.y * CONFIG.parallax.decorStaticFollow,
      0,
    )
    gDecorDrift.rotation.set(
      pivot.rotation.x * CONFIG.parallax.decorFollow,
      pivot.rotation.y * CONFIG.parallax.decorFollow,
      0,
    )

    // Depth follows how far the viewer has turned the figure; idle sway and drift stay flat.
    const depthGoal = sstep(depthStart, depthFull, Math.hypot(drag.yaw, drag.pitch))
    depthCur += (depthGoal - depthCur) * (dt > 0 ? 1 - Math.exp(-CONFIG.depth.ease * dt) : 1)
    const hk = dt > 0 ? 1 - Math.exp(-CONFIG.hot.ease * dt) : 1
    for (let i = 0; i < nStars; i++) {
      hotCur[i] += (hotTarget[i] - hotCur[i]) * hk
      hotAttr.setX(i, hotCur[i])
    }
    hotAttr.needsUpdate = true
    starMat.uniforms.uDepth.value = depthCur
    lineMat.uniforms.uDepth.value = depthCur
    for (let i = 0; i < nStars; i++) uStarPos[i].lerpVectors(flatV[i], deepV[i], depthCur)

    const hasPointer = pointerTarget.x < 8 && !coarse && !reduced && dt > 0
    if (hasPointer) {
      if (pointerCur.x > 8) pointerCur.x = pointerTarget.x
      const e = 1 - Math.exp(-CONFIG.parallax.damping * dt)
      pointerCur.x += (pointerTarget.x - pointerCur.x) * e
      pointerCur.y += (pointerTarget.y - pointerCur.y) * e
    }

    starMat.uniforms.uTime.value = time
    starMat.uniforms.uReveal.value = revealCurve(time)
    starMat.uniforms.uTwinkle.value = reduced || heroProgress > 0.4 ? 0 : 1
    starMat.uniforms.uPointerNDC.value.set(hasPointer ? pointerCur.x : 9, hasPointer ? pointerCur.y : 9)
    starMat.uniforms.uExposure.value = CONFIG.lighting.exposure * (1 - heroProgress * 0.7)

    lineMat.uniforms.uTrace.value = traceCurve(time)
    lineMat.uniforms.uPulseEnabled.value = pulseSeg >= 0 && !reduced ? 1 : 0
    lineMat.uniforms.uPulse.value.set(pulseSeg, pulseHead(time))

    fieldMat.uniforms.uTime.value = time
    fieldMat.uniforms.uReveal.value = clamp01((time - CONFIG.reveal.fieldDelay) / CONFIG.reveal.fieldSec)
    fieldMat.uniforms.uTwinkle.value = reduced || heroProgress > 0.4 ? 0 : 1

    if (hazeMat) {
      hazeMat.uniforms.uAlpha.value =
        CONFIG.lighting.hazeAlpha * (1 + CONFIG.haze.wob * Math.sin((time * TWO_PI) / CONFIG.haze.periodSec)) * (1 - heroProgress)
    }

    for (const lobe of auraLobes) {
      const a = (time * TWO_PI) / lobe.driftPeriod + lobe.phase
      lobe.mesh.position.set(
        lobe.x + Math.cos(a) * lobe.driftR,
        lobe.y + Math.sin(a * 0.7) * lobe.driftR * 0.6,
        lobe.mesh.position.z,
      )
      lobe.mat.uniforms.uAlpha.value =
        lobe.alpha * (1 + CONFIG.haze.wob * Math.sin((time * TWO_PI) / CONFIG.aura.periodSec + lobe.phase)) * (1 - heroProgress)
    }

    camera.position.x = hasPointer ? pointerCur.x * CONFIG.parallax.camera : 0
    camera.position.y = hasPointer ? -pointerCur.y * CONFIG.parallax.camera : 0
    camera.position.z = baseCamZ + heroProgress * 1.4
    camera.lookAt(0, 0, 0)
    updateOverlay()

    renderer.render(scene, camera)
  }

  const revealCurve = (t: number) => (reduced ? 1 : Math.pow(clamp01(t / CONFIG.reveal.starsSec), 0.6))
  const TRACE_TOTAL = 1 + (LIBRA_LINES.length - 1) * CONFIG.lines.traceStagger
  const traceCurve = (t: number) =>
    reduced
      ? TRACE_TOTAL
      : clamp01((t - CONFIG.reveal.starsSec * 0.5) / CONFIG.reveal.linesSec) * TRACE_TOTAL

  const pulseHead = (t: number) => {
    if (pulseSeg < 0 || reduced) return -1
    const ph = ((t - 1) % CONFIG.pulse.periodSec) / CONFIG.pulse.periodSec
    return ph >= 0 && ph <= 0.35 ? ph / 0.35 : -1
  }

  const pickPulseSegment = () => {
    if (!CONFIG.pulse.enabled || reduced) {
      pulseSeg = -1
      return
    }
    pulseSeg = (pulseSeg + 2) % LIBRA_LINES.length
  }

  let lastPulseChange = 0
  const updatePulse = (now: number) => {
    if (time - lastPulseChange > CONFIG.pulse.periodSec) {
      lastPulseChange = time
      pickPulseSegment()
    }
    void now
  }

  const tick = () => {
    raf = requestAnimationFrame(tick)
    if (!heroVisible || docHidden || contextLost) {
      prevNow = 0
      return
    }
    const now = performance.now()
    const dt = prevNow ? Math.min((now - prevNow) / 1000, 0.05) : 0.016
    prevNow = now

    if (govState === "warmup") {
      govCount++
      if (govCount >= CONFIG.quality.warmupFrames) {
        govState = "measure"
        govCount = 0
        emaFrameMs = 16
      }
    } else {
      if (dt > 0) emaFrameMs += (dt * 1000 - emaFrameMs) * 0.05
      govCount++
      if (govCount >= CONFIG.quality.sampleFrames && now - lastStepDown > CONFIG.quality.recheckMs) {
        govCount = 0
        if (emaFrameMs > CONFIG.quality.frameMs && dprState.value > 1) {
          dprState.value = Math.max(1, dprState.value - CONFIG.quality.dprStep)
          renderer.setPixelRatio(dprState.value)
          applySize()
          lastStepDown = now
        }
      }
    }

    updatePulse(now)
    step(dt)
  }

  const startLoop = () => {
    if (raf || reduced) return
    prevNow = 0
    time = 0
    lastPulseChange = 0
    pulseSeg = -1
    raf = requestAnimationFrame(tick)
  }

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    prevNow = 0
  }

  const applyMotionMode = () => {
    depthBtn.hidden = reduced
    if (reduced) {
      holdSide = false
      depthBtn.setAttribute("aria-pressed", "false")
      stopLoop()
      drag.state = "idle"
      drag.rawYaw = 0
      drag.rawPitch = 0
      drag.yaw = 0
      drag.pitch = 0
      pivot.rotation.set(0, 0, 0)
      fieldPts.rotation.set(0, 0, 0)
      gDecorStatic.rotation.set(0, 0, 0)
      gDecorDrift.rotation.set(0, 0, 0)
      step(0)
    } else {
      startLoop()
    }
  }

  let resizeQueued = false
  const resizeObserver = new ResizeObserver(() => {
    if (resizeQueued) return
    resizeQueued = true
    requestAnimationFrame(() => {
      resizeQueued = false
      applySize()
      readRect()
    })
  })
  resizeObserver.observe(heroEl)
  resizeObserver.observe(host)

  const io = new IntersectionObserver(
    entries => {
      heroVisible = entries[0].isIntersecting
      if (heroVisible) prevNow = 0
    },
    { threshold: 0 },
  )
  io.observe(heroEl)

  const onVisibility = () => {
    docHidden = document.visibilityState === "hidden"
    if (!docHidden) prevNow = 0
  }
  const onContextLost = (e: Event) => {
    e.preventDefault()
    contextLost = true
    prevNow = 0
  }
  const onContextRestored = () => {
    contextLost = false
    prevNow = 0
  }

  document.addEventListener("visibilitychange", onVisibility)
  reduceMql.addEventListener("change", onReduceChange)

  const themeObs = new MutationObserver(() => applyTheme())
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  window.addEventListener("scroll", onScroll, { passive: true })
  window.addEventListener("pointermove", onPointerMove, { passive: true })
  window.addEventListener("blur", onDragUp)
  host.addEventListener("pointerdown", onPointerDown)
  host.addEventListener("pointermove", onDragMove)
  heroEl.addEventListener("pointerleave", onPointerLeave)
  window.addEventListener("pointerup", onDragUp)
  window.addEventListener("pointercancel", onDragUp)
  for (const b of starBtns) {
    b.el.addEventListener("click", () => opts.onSelect?.(b.id))
    b.el.addEventListener("pointerenter", () => {
      hoverFlag[b.idx] = 1
      refreshHot(b.idx)
    })
    b.el.addEventListener("pointerleave", () => {
      hoverFlag[b.idx] = 0
      refreshHot(b.idx)
    })
    b.el.addEventListener("focus", () => {
      focusFlag[b.idx] = b.el.matches(":focus-visible") ? 1 : 0
      refreshHot(b.idx)
    })
    b.el.addEventListener("blur", () => {
      focusFlag[b.idx] = 0
      refreshHot(b.idx)
    })
    // A drag that starts on a star still turns the figure.
    b.el.addEventListener("pointerdown", onPointerDown)
    b.el.addEventListener("pointermove", onDragMove)
  }
  depthBtn.addEventListener("click", () => setSide(!holdSide))
  canvas.addEventListener("webglcontextlost", onContextLost, false)
  canvas.addEventListener("webglcontextrestored", onContextRestored, false)

  function onReduceChange() {
    reduced = reduceMql.matches
    applyMotionMode()
  }

  readRect()
  applySize()
  applyTheme()
  applyMotionMode()

  const destroy = () => {
    if (active && active.host === host) active = null
    stopLoop()
    resizeObserver.disconnect()
    io.disconnect()
    themeObs.disconnect()
    document.removeEventListener("visibilitychange", onVisibility)
    reduceMql.removeEventListener("change", onReduceChange)
    window.removeEventListener("scroll", onScroll)
    window.removeEventListener("pointermove", onPointerMove)
    window.removeEventListener("blur", onDragUp)
    host.removeEventListener("pointerdown", onPointerDown)
    host.removeEventListener("pointermove", onDragMove)
    heroEl.removeEventListener("pointerleave", onPointerLeave)
    window.removeEventListener("pointerup", onDragUp)
    window.removeEventListener("pointercancel", onDragUp)
    canvas.removeEventListener("webglcontextlost", onContextLost)
    canvas.removeEventListener("webglcontextrestored", onContextRestored)
    for (const g of geometries) g.dispose()
    for (const m of materials) m.dispose()
    renderer.dispose()
    canvas.remove()
    overlay.remove()
    heroEl.style.removeProperty("isolation")
  }

  active = { host, destroy }
  return active
}

export const libraDebug = {
  stars: PRIMARY_LIBRA_STARS,
  lines: LIBRA_LINES,
  depth: DEPTH_Z,
  assertShape() {
    const sep = (a: PrimaryKey, b: PrimaryKey) => {
      const A = PRIMARY_LIBRA_STARS[a].v
      const B = PRIMARY_LIBRA_STARS[b].v
      return (Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]) * 180) / Math.PI
    }
    const want: [PrimaryKey, PrimaryKey, number][] = [
      ["theta", "gamma", 4.8109],
      ["gamma", "beta", 7.0505],
      ["beta", "alpha2", 9.2134],
      ["alpha2", "sigma", 9.7403],
      ["sigma", "gamma", 12.8238],
    ]
    for (const [a, b, w] of want) {
      const got = sep(a, b)
      console.assert(Math.abs(got - w) < 0.05, `${a}-${b} separation ≈ ${w}°`, got)
    }
    console.assert(LIBRA_LINES.length === 5, "exactly five figure segments")
    const ys = PRIMARY_ORDER.map(k => PRIMARY_SCENE[k].y)
    const h = Math.max(...ys) - Math.min(...ys)
    console.assert(Math.abs(h - 3.2) < 0.1, "figure height ≈ 3.2 scene units", h)
  },
}