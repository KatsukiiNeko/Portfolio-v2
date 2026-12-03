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

export const CONFIG = {
  seed: 20251008,

  figScale: 1.6,
  hostFill: 0.76,
  camera: { fov: 38, near: 0.1, far: 60 },

  palette: {
    sage: "#8ca986",
    sageBright: "#b4ccb0",
    sageInk: "#2b4027",
    sand: "#eadfcf",
    sandWarm: "#f7f1e6",
    sandInk: "#6d5b45",
    starInk: "#1d2a1b",
    dustGrey: "#a9a595",
  },

  astrolabe: {
    planeSize: 6.8,
    contourFreq: 4.9,
    contourDrift: 0.055,
    ringInner: 2.04,
    ringOuter: 2.18,
    darkOpacity: 0.92,
    lightOpacity: 0.88,
  },

  sim: {
    bootDelayMs: 50,
    fadeInSec: 1.25,
    gravity: 0.34,
    swirl: 0.56,
    damping: 0.42,
    pointerForce: 0.65,
    streakScale: 0.14,
  },

  stars: {
    baseSize: 52,
    fieldSize: 13,
    exposure: 1.18,
  },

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
  depth: { span: 3.1, startDeg: 6, fullDeg: 30, ease: 3.4, sideYawDeg: 54, sidePitchDeg: 9 },

  hot: { ease: 10 },
  themeEase: 6.5,

  parallax: { camera: 0.11, fieldFollow: 0.03, damping: 3.2, radius: 0.24 },

  sway: { yawDeg: 2.0, pitchDeg: 1.2, periodsSec: [47, 71] },
  drift: { yawDeg: 12, pitchDeg: 4.5, periodsSec: [40, 53] },

  lines: { widthPx: 1.35, featherPx: 0.85, gap: 0.06, alpha: 0.62, traceDur: 0.95, traceStagger: 0.14 },
  pulse: { enabled: true, periodSec: 7.5 },
  reveal: { starsSec: 1.2, linesSec: 0.95, astroSec: 1.5, fieldDelay: 0.9, fieldSec: 1.0 },

  tiers: {
    desktop: { dprCap: 1.75, simSize: 64, field: 260, spikes: true, sizeMul: 1.0 },
    tablet: { dprCap: 1.5, simSize: 48, field: 160, spikes: true, sizeMul: 1.04 },
    mobile: { dprCap: 1.25, simSize: 32, field: 96, spikes: false, sizeMul: 1.14 },
  },

  quality: { warmupFrames: 24, sampleFrames: 55, highFrameMs: 22, lowFrameMs: 11, dprStep: 0.25, recheckMs: 2000 },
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
const clampN = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function softClamp(v: number, limit: number): number {
  const a = Math.abs(v)
  const knee = limit * 0.7
  if (a <= knee) return v
  return Math.sign(v) * (knee + (limit - knee) * Math.tanh((a - knee) / (limit - knee)))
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

// Shared GLSL snippet: exact sRGB transfer & valid premultiplied alpha output for both dark and light themes.
const GLSL_COLOR_HELPERS = `
vec3 linToSrgb(vec3 c) {
  vec3 cl = max(c, vec3(0.0));
  vec3 lo = cl * 12.92;
  vec3 hi = 1.055 * pow(cl, vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), cl));
}
vec4 composePremul(vec3 darkLin, vec3 lightInkLin, float lightCover, float theme) {
  vec3 dOut = linToSrgb(1.0 - exp(-max(darkLin, vec3(0.0))));
  float dAlpha = clamp(max(dOut.r, max(dOut.g, dOut.b)), 0.0, 1.0);
  float lAlpha = clamp(lightCover, 0.0, 1.0);
  vec3 lOut = linToSrgb(lightInkLin) * lAlpha;
  return mix(vec4(dOut, dAlpha), vec4(lOut, lAlpha), theme);
}
`

// Constant-index edge lookup (GLSL ES 1.00 safe, zero dynamic array indexing).
const GLSL_EDGE_LOOKUP = `
void getLibraEdge(float sel, vec3 s0, vec3 s1, vec3 s2, vec3 s3, vec3 s4, out vec3 a, out vec3 b) {
  a = s0; b = s1;
  if (sel > 0.2) { a = s1; b = s2; }
  if (sel > 0.4) { a = s2; b = s3; }
  if (sel > 0.6) { a = s3; b = s4; }
  if (sel > 0.8) { a = s4; b = s1; }
}
`

// ---------------------------------------------------------------------------
// 1. Equipotential & Astrolabe Caustic Field (Analytic 5-Body Gravity + Dial)
// ---------------------------------------------------------------------------
const ASTRO_VERT = `
varying vec2 vLocal;
void main() {
  vLocal = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const ASTRO_FRAG = `
${GLSL_COLOR_HELPERS}
uniform float uTime;
uniform float uReveal;
uniform float uTheme;
uniform float uDepth;
uniform float uQuality;
uniform float uScrollFade;
uniform float uWorldPerPx;
uniform float uTilt;
uniform float uContourFreq;
uniform float uContourDrift;
uniform float uRingInner;
uniform float uRingOuter;
uniform vec3 uStarFlat[5];
uniform float uStarFlux[5];
uniform float uStarHot[5];
uniform vec2 uPointerLocal;
uniform vec3 uSageDark;
uniform vec3 uSandDark;
uniform vec3 uSageInk;
uniform vec3 uSandInk;

varying vec2 vLocal;

void main() {
  vec2 p = vLocal;
  float r = length(p);
  float envMask = 1.0 - smoothstep(2.02, 3.08, r);
  if (envMask < 0.001) discard;

  // Radial engraving reveal from center outward on load
  float revRad = uReveal * 3.45;
  float revMask = 1.0 - smoothstep(revRad - 0.55, revRad, r);
  float mask = envMask * revMask * uScrollFade;
  if (mask < 0.001) discard;

  float wpx = max(uWorldPerPx, 0.0015);

  // Exact 5-body gravitational potential & analytic gradient (gives exact world-space contour width!)
  float phi = 0.0;
  vec2 grad = vec2(0.0);
  float hotWave = 0.0;
  float footprints = 0.0;

  for (int i = 0; i < 5; i++) {
    vec2 d = p - uStarFlat[i].xy;
    float dLen = length(d);
    float r2 = dLen * dLen + 0.055;
    float invR = inversesqrt(r2);
    float w = (0.36 + 0.64 * pow(uStarFlux[i], 0.52)) * (1.0 + 0.50 * uStarHot[i]);
    phi += w * invR;
    grad += -w * d * (invR * invR * invR);

    // Subtle expanding resonance ring when a project star is hovered or focused
    float hot = uStarHot[i];
    if (hot > 0.005) {
      float ph = fract(uTime * 0.36);
      float rr = 0.14 + ph * 1.35;
      float ringD = abs(dLen - rr) / wpx;
      float ring = (1.0 - smoothstep(0.0, 2.2, ringD)) * (1.0 - ph);
      float retD = abs(dLen - 0.19) / wpx;
      float reticle = 1.0 - smoothstep(0.0, 1.5, retD);
      hotWave += hot * (ring * 0.75 + reticle * 0.9);
    }

    // Sky-plane footprint markers revealed when stars lift off into 3D real distances
    if (uDepth > 0.02) {
      float fpD = abs(dLen - 0.075) / wpx;
      float fpCross = (1.0 - smoothstep(0.0, 1.1, abs(d.x) / wpx)) * step(abs(d.y), 0.11)
                    + (1.0 - smoothstep(0.0, 1.1, abs(d.y) / wpx)) * step(abs(d.x), 0.11);
      footprints += ((1.0 - smoothstep(0.0, 1.35, fpD)) + fpCross * 0.35) * smoothstep(0.02, 0.35, uDepth);
    }
  }

  // Pointer acts as a gentle gravitational test mass tilting the contours of the Scales
  float hasPtr = step(length(uPointerLocal), 8.0);
  vec2 dp = p - uPointerLocal;
  float rp2 = dot(dp, dp) + 0.16;
  float invRp = inversesqrt(rp2);
  phi += hasPtr * 0.24 * invRp;
  grad += hasPtr * (-0.24 * dp * (invRp * invRp * invRp));

  // Analytic anti-aliased log-equipotential contours (zero fwidth quad artifacts!)
  float logPhi = log(max(phi, 1e-4)) * uContourFreq - uTime * uContourDrift;
  float gradLog = max(length(grad) * (uContourFreq / max(phi, 1e-4)), 0.08);
  float cellDistWorld = abs(fract(logPhi - 0.5) - 0.5) / gradLog;
  float minorContour = (1.0 - smoothstep(0.0, 1.25, cellDistWorld / wpx)) * smoothstep(0.45, 1.1, phi);

  float majorLog = logPhi * 0.25;
  float majorDistWorld = abs(fract(majorLog - 0.5) - 0.5) / (gradLog * 0.25);
  float majorContour = (1.0 - smoothstep(0.0, 1.55, majorDistWorld / wpx)) * smoothstep(0.55, 1.2, phi);

  // Lagrange saddle caustics: regions of elevated potential where net force approaches zero (equilibrium!)
  float gradMag = length(grad);
  float saddle = exp(-gradMag * 3.4) * smoothstep(0.95, 2.0, phi) * smoothstep(4.6, 2.3, phi);

  float caustic = 0.0;
  if (uQuality > 0.6) {
    float angG = atan(grad.y, grad.x + 1e-6);
    float w1 = sin(phi * 11.5 - uTime * 0.55 + angG * 2.0);
    float w2 = sin(phi * 7.8 + uTime * 0.38 - r * 2.6);
    caustic = pow(max(0.0, w1 * w2), 2.0) * smoothstep(1.15, 2.7, phi) * smoothstep(2.4, 0.7, r) * 0.34;
  }

  // Calibrated Astrolabe Balance Meridian Dial around perimeter
  float ct = cos(uTilt);
  float st = sin(uTilt);
  vec2 pr = vec2(ct * p.x - st * p.y, st * p.x + ct * p.y);
  float ang = atan(pr.y, pr.x + 1e-6);
  float twoPi = 6.2831853;

  float arcInner = 1.0 - smoothstep(0.0, 1.25, abs(r - uRingInner) / wpx);
  float arcOuter = 1.0 - smoothstep(0.0, 1.1, abs(r - uRingOuter) / wpx);
  // Subtle opening gaps at top/bottom for airy composition
  float arcCut = smoothstep(0.14, 0.42, abs(cos(ang)));
  float rings = (arcInner * 0.55 + arcOuter * 0.32) * (0.35 + 0.65 * arcCut);

  // 72 minor (5 deg) and 12 major (30 deg zodiacal) vernier ticks between inner & outer rings
  float inBand = step(uRingInner, r) * step(r, uRingOuter);
  float inHalfBand = step(uRingInner, r) * step(r, mix(uRingInner, uRingOuter, 0.52));
  float minorArcPx = abs(fract((ang / twoPi) * 72.0 + 0.5) - 0.5) * (twoPi * r / 72.0) / wpx;
  float majorArcPx = abs(fract((ang / twoPi) * 12.0 + 0.5) - 0.5) * (twoPi * r / 12.0) / wpx;
  float ticks = ((1.0 - smoothstep(0.0, 1.05, minorArcPx)) * inHalfBand * 0.42
              + (1.0 - smoothstep(0.0, 1.35, majorArcPx)) * inBand * 0.85) * (0.4 + 0.6 * arcCut);

  // Subtle equilibrium fulcrum marks at east/west poles of the balance dial
  float beamBand = step(uRingOuter + 0.04, r) * step(r, uRingOuter + 0.22);
  float beamPx = abs(pr.y) / wpx;
  float beamMarks = (1.0 - smoothstep(0.0, 1.25, beamPx)) * beamBand * 0.75;

  float dial = rings + ticks + beamMarks;

  // Compose dark (luminous obsidian astrolabe) & light (botanical ink chart on warm sand vellum)
  vec3 darkCol = uSageDark * (minorContour * 0.21 + saddle * 0.26 + caustic * 0.24 + rings * 0.22)
               + uSandDark * (majorContour * 0.28 + ticks * 0.32 + beamMarks * 0.42 + hotWave * 0.55 + footprints * 0.38);
  // Subtle basin glow in dark mode (tightly bounded around the stars)
  darkCol += mix(uSageDark, uSandDark, 0.35) * smoothstep(1.1, 3.2, phi) * 0.055;
  darkCol *= mask;

  float sageCov = (minorContour * 0.16 + saddle * 0.14 + caustic * 0.10 + rings * 0.18 + footprints * 0.28) * mask;
  float sandCov = (majorContour * 0.22 + ticks * 0.24 + beamMarks * 0.34 + hotWave * 0.44) * mask;
  float totalCov = clamp(sageCov + sandCov, 0.0, 0.58);
  vec3 inkCol = mix(uSageInk, uSandInk, clamp(sandCov / max(totalCov, 1e-4), 0.0, 1.0));

  gl_FragColor = composePremul(darkCol, inkCol, totalCov, uTheme);
}
`

// ---------------------------------------------------------------------------
// 2. GPGPU Ping-Pong Symplectic 5-Body Geodesic Simulator
// ---------------------------------------------------------------------------
const SIM_QUAD_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const SIM_INIT_POS_FRAG = `
${GLSL_EDGE_LOOKUP}
uniform sampler2D uSeedTex;
uniform vec3 uStarPos[5];
varying vec2 vUv;

void main() {
  vec4 sd = texture2D(uSeedTex, vUv);
  vec3 a, b;
  getLibraEdge(sd.x, uStarPos[0], uStarPos[1], uStarPos[2], uStarPos[3], uStarPos[4], a, b);
  vec3 p = mix(a, b, sd.y);
  float ang = sd.z * 6.2831853;
  float rad = 0.06 + pow(sd.w, 0.7) * 0.65;
  p.xy += vec2(cos(ang), sin(ang)) * rad;
  p.z += (sd.z - 0.5) * 0.25;
  // .w stores remaining normalized lifetime (0..1)
  gl_FragColor = vec4(p, fract(sd.x * 7.13 + sd.w));
}
`

const SIM_INIT_VEL_FRAG = `
${GLSL_EDGE_LOOKUP}
uniform sampler2D uSeedTex;
uniform vec3 uStarPos[5];
varying vec2 vUv;

void main() {
  vec4 sd = texture2D(uSeedTex, vUv);
  vec3 a, b;
  getLibraEdge(sd.x, uStarPos[0], uStarPos[1], uStarPos[2], uStarPos[3], uStarPos[4], a, b);
  vec3 d = b - a;
  float l = max(length(d), 1e-4);
  vec3 tangent = d / l;
  vec3 perp = vec3(-tangent.y, tangent.x, 0.0);
  vec3 vel = (tangent * (0.28 + 0.25 * sd.y) + perp * (sd.z - 0.5) * 0.22);
  gl_FragColor = vec4(vel, 0.5);
}
`

const SIM_VEL_FRAG = `
${GLSL_EDGE_LOOKUP}
uniform sampler2D uPosTex;
uniform sampler2D uVelTex;
uniform sampler2D uSeedTex;
uniform vec3 uStarPos[5];
uniform float uStarFlux[5];
uniform float uStarHot[5];
uniform vec2 uPointerLocal;
uniform float uDt;
uniform float uTime;
uniform float uDepth;
uniform float uGravity;
uniform float uSwirl;
uniform float uDamping;
uniform float uPointerForce;

varying vec2 vUv;

void main() {
  vec4 posData = texture2D(uPosTex, vUv);
  vec4 velData = texture2D(uVelTex, vUv);
  vec4 sd = texture2D(uSeedTex, vUv);
  vec3 pos = posData.xyz;
  vec3 vel = velData.xyz;
  float age = posData.w;

  // Freshly respawned particle: align along its assigned Libra edge
  if (age > 0.985) {
    vec3 a, b;
    getLibraEdge(sd.x, uStarPos[0], uStarPos[1], uStarPos[2], uStarPos[3], uStarPos[4], a, b);
    vec3 dir = b - a;
    float l = max(length(dir), 1e-4);
    dir /= l;
    vec3 perp = vec3(-dir.y, dir.x, (sd.z - 0.5) * 0.35 * uDepth);
    vel = dir * (0.24 + 0.26 * sd.y) + perp * ((sd.w - 0.5) * 0.24);
    gl_FragColor = vec4(vel, 0.35);
    return;
  }

  vec3 acc = vec3(0.0);
  float energy = 0.0;
  for (int i = 0; i < 5; i++) {
    vec3 d = uStarPos[i] - pos;
    float r2 = dot(d, d) + 0.14;
    float invR = inversesqrt(r2);
    float invR3 = invR * invR * invR;
    float w = (0.42 + 0.58 * pow(uStarFlux[i], 0.5)) * (1.0 + 0.65 * uStarHot[i]);
    // Radial gravity + orbital swirl (cross with z-axis) creates graceful lensing ribbons
    vec3 radial = d * (uGravity * w * invR3);
    float spinSign = mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0;
    vec3 tang = vec3(-d.y, d.x, d.z * 0.35 * uDepth) * (uSwirl * spinSign * w * invR * invR);
    acc += radial + tang;
    energy += w * invR;
  }

  // Pointer test mass gently curves nearby geodesic streams
  float hasPtr = step(length(uPointerLocal), 8.0);
  vec3 dp = pos - vec3(uPointerLocal, 0.0);
  float rp2 = dot(dp, dp) + 0.22;
  float invRp3 = pow(rp2, -1.5);
  vec3 ptrSwirl = vec3(-dp.y, dp.x, 0.0) * 0.55 + dp * 0.45;
  acc += hasPtr * ptrSwirl * (uPointerForce * invRp3);

  // Soft harmonic confinement to keep streams inside the Libra astrolabe basin
  float r = length(pos.xy);
  if (r > 1.75) {
    acc.xy -= pos.xy * ((r - 1.75) * 0.55);
  }
  // Keep z gently tethered to the active depth envelope
  float zPull = mix(1.8, 0.25, uDepth);
  acc.z -= pos.z * zPull;

  // Mild harmonic breath so streams never freeze into static limit cycles
  acc.xy += vec2(sin(pos.y * 1.9 + uTime * 0.35), cos(pos.x * 1.9 - uTime * 0.29)) * 0.06;

  vel += acc * uDt;
  vel *= exp(-uDamping * uDt);

  float spd = length(vel);
  if (spd > 1.65) vel *= 1.65 / spd;
  gl_FragColor = vec4(vel, clamp(energy * 0.16, 0.0, 1.0));
}
`

const SIM_POS_FRAG = `
${GLSL_EDGE_LOOKUP}
uniform sampler2D uPosTex;
uniform sampler2D uVelTex;
uniform sampler2D uSeedTex;
uniform vec3 uStarPos[5];
uniform float uDt;
uniform float uTime;
uniform float uDepth;

varying vec2 vUv;

void main() {
  vec4 posData = texture2D(uPosTex, vUv);
  vec4 velData = texture2D(uVelTex, vUv);
  vec4 sd = texture2D(uSeedTex, vUv);

  vec3 pos = posData.xyz + velData.xyz * uDt;
  float lifeRate = 0.095 + 0.085 * sd.w;
  float age = posData.w - uDt * lifeRate;

  if (age <= 0.0 || length(pos) > 3.15) {
    vec3 a, b;
    float edgeSel = fract(sd.x + floor(uTime * 0.17 + sd.z * 5.0) * 0.2);
    getLibraEdge(edgeSel, uStarPos[0], uStarPos[1], uStarPos[2], uStarPos[3], uStarPos[4], a, b);
    float along = fract(sd.y + uTime * 0.07);
    pos = mix(a, b, along);
    float ang = sd.z * 6.2831853 + uTime * 0.3;
    float spread = 0.04 + pow(sd.w, 1.4) * 0.36;
    pos.xy += vec2(cos(ang), sin(ang)) * spread;
    pos.z += (sd.y - 0.5) * (0.06 + 0.22 * uDepth);
    age = 1.0;
  }

  gl_FragColor = vec4(pos, age);
}
`

// ---------------------------------------------------------------------------
// 3. Instanced Velocity-Aligned Geodesic Filament Renderer (GPGPU + Fallback)
// ---------------------------------------------------------------------------
const STREAM_VERT = `
${GLSL_EDGE_LOOKUP}
attribute vec2 aQuad;
attribute vec2 aRef;
attribute vec4 aMeta;

uniform sampler2D uPosTex;
uniform sampler2D uVelTex;
uniform float uUseGpu;
uniform vec3 uStarPos[5];
uniform vec2 uResolution;
uniform float uDpr;
uniform float uTime;
uniform float uReveal;
uniform float uStreakScale;
uniform float uDepth;

varying vec2 vQuad;
varying float vLife;
varying float vEnergy;
varying float vTone;

void main() {
  vec3 pos;
  vec3 vel;
  float age;
  float energy;

  if (uUseGpu > 0.5) {
    vec4 pd = texture2D(uPosTex, aRef);
    vec4 vd = texture2D(uVelTex, aRef);
    pos = pd.xyz;
    vel = vd.xyz;
    age = pd.w;
    energy = vd.w;
  } else {
    // Analytic geodesic fallback (also used for static reduced-motion frame)
    vec3 a, b;
    getLibraEdge(aMeta.x, uStarPos[0], uStarPos[1], uStarPos[2], uStarPos[3], uStarPos[4], a, b);
    float t = fract(aMeta.y + uTime * (0.045 + 0.04 * aMeta.z));
    vec3 chord = b - a;
    float len = max(length(chord), 1e-4);
    vec3 dir = chord / len;
    vec3 perp = vec3(-dir.y, dir.x, 0.0);
    float arch = sin(t * 3.14159265) * (aMeta.w - 0.5) * 0.95;
    float wave = sin(t * 6.2831853 + aMeta.z * 6.2831) * 0.12;
    pos = mix(a, b, t) + perp * (arch + wave);
    pos.z += (aMeta.z - 0.5) * 0.18 * (0.3 + uDepth);
    vel = dir * 0.55 + perp * (cos(t * 3.14159265) * (aMeta.w - 0.5) * 0.65);
    age = t;
    energy = 0.45 + 0.35 * sin(t * 3.14159265);
  }

  float radialFade = 1.0 - smoothstep(1.95, 2.85, length(pos.xy));
  float lifeFade = sin(clamp(age, 0.0, 1.0) * 3.14159265);
  float vis = radialFade * lifeFade * uReveal;

  vec3 tailPos = pos - vel * (uStreakScale * (0.55 + 0.85 * aMeta.z));
  vec4 cHead = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  vec4 cTail = projectionMatrix * modelViewMatrix * vec4(tailPos, 1.0);

  vec2 sHead = (cHead.xy / max(cHead.w, 1e-4)) * uResolution * 0.5;
  vec2 sTail = (cTail.xy / max(cTail.w, 1e-4)) * uResolution * 0.5;
  vec2 seg = sHead - sTail;
  float segLen = length(seg);
  vec2 fwd = segLen > 0.25 ? seg / segLen : vec2(1.0, 0.0);
  vec2 side = vec2(-fwd.y, fwd.x);

  float halfLen = clamp(segLen * 0.5, 1.4 * uDpr, 24.0 * uDpr);
  float halfWid = (0.75 + 0.55 * aMeta.z) * uDpr;

  vec4 cCenter = mix(cTail, cHead, 0.5);
  vec2 offsetPx = fwd * (aQuad.x * halfLen) + side * (aQuad.y * halfWid);

  gl_Position = cCenter;
  gl_Position.xy += (offsetPx * 2.0 / uResolution) * cCenter.w;
  if (vis < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);

  vQuad = aQuad;
  vLife = vis;
  vEnergy = energy;
  vTone = aMeta.w;
}
`

const STREAM_FRAG = `
${GLSL_COLOR_HELPERS}
uniform float uTheme;
uniform float uScrollFade;
uniform vec3 uSageDark;
uniform vec3 uSandDark;
uniform vec3 uSageInk;
uniform vec3 uSandInk;

varying vec2 vQuad;
varying float vLife;
varying float vEnergy;
varying float vTone;

void main() {
  // Tapered calligraphic stroke: crisp leading tip (+x), gentle tail (-x)
  float across = exp(-vQuad.y * vQuad.y * 4.2);
  float along = smoothstep(-1.0, 0.35, vQuad.x) * (1.0 - smoothstep(0.55, 1.0, vQuad.x));
  float headGlow = exp(-pow((vQuad.x - 0.55) / 0.32, 2.0)) * 0.55;
  float shape = across * (along + headGlow * across) * vLife * uScrollFade;
  if (shape < 0.005) discard;

  float sandMix = clamp(vTone * 0.65 + vEnergy * 0.5, 0.0, 1.0);
  vec3 darkCol = mix(uSageDark, uSandDark, sandMix) * shape * (0.42 + 0.58 * vEnergy);
  vec3 inkCol = mix(uSageInk, uSandInk, sandMix * 0.7);
  float inkCov = shape * (0.28 + 0.24 * vEnergy);

  gl_FragColor = composePremul(darkCol, inkCol, inkCov, uTheme);
}
`

// ---------------------------------------------------------------------------
// 4. Primary Libra Stars (Airy Disk + B-V Corona + Optical Diffraction)
// ---------------------------------------------------------------------------
const STAR_VERT = `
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

varying vec3 vTint;
varying float vI;
varying float vSpike;
varying float vFlux;
varying float vHot;

float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453); }

void main() {
  vec3 pos = mix(position, aDeep, uDepth);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  // Keep apparent size anchored to the sky plane while stars slide in true depth.
  float sizeDist = max(0.5, -(modelViewMatrix * vec4(position, 1.0)).z);

  float st = (1.0 - clamp(aFlux, 0.0, 1.0)) * 0.45;
  float seq = clamp((uReveal - st) / 0.55, 0.0, 1.0);

  // Calm atmospheric scintillation (< 1.2 Hz, never harsh flashing)
  float s = aSeed * 6.2831;
  float tw = 0.55 * sin(uTime * (1.8 + 2.2 * aSeed) + s * 3.0)
           + 0.30 * sin(uTime * (3.1 + 2.4 * aSeed) + s * 7.0)
           + 0.15 * sin(uTime * (0.9 + 1.1 * aSeed) + s * 11.0);
  float amp = mix(0.12, 0.05, clamp(aFlux, 0.0, 1.0));
  float tw01 = 1.0 + uTwinkle * (amp * tw);

  vec2 ndc = gl_Position.xy / max(gl_Position.w, 1e-4);
  float hasPointer = step(abs(uPointerNDC.x), 4.0);
  float near = smoothstep(uPointerRadius, 0.0, length((ndc - uPointerNDC) * vec2(uAspect, 1.0))) * hasPointer;

  vI = (0.38 + 0.62 * pow(aFlux, 0.55)) * tw01 * seq * (1.0 + 0.28 * near) * (1.0 + 0.75 * aHot);
  vTint = aTint;
  vSpike = max(aSpike, aHot * 0.85);
  vFlux = clamp(aFlux, 0.0, 1.0);
  vHot = aHot;

  float size = uSizeBase * (0.42 + 0.58 * pow(aFlux, 0.40)) * (1.0 + 0.07 * (tw01 - 1.0) + 0.14 * near) * (1.0 + 0.32 * aHot);
  gl_PointSize = clamp(size * uPixelRatio * (uRefDist / sizeDist), 3.0, uMaxPoint);
}
`

const STAR_FRAG = `
${GLSL_COLOR_HELPERS}
uniform vec3 uHalo;
uniform float uExposure;
uniform float uTheme;
uniform vec3 uInk;
uniform vec3 uSageInk;

varying vec3 vTint;
varying float vI;
varying float vSpike;
varying float vFlux;
varying float vHot;

void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;

  float edge = 1.0 - smoothstep(0.58, 1.0, r);
  float coreR = mix(0.13, 0.09, vFlux);
  float core = exp(-pow(r / coreR, 2.0));
  // Subtle optical Airy first diffraction ring around bright or hovered stars
  float airy = exp(-pow((r - 0.34) / 0.045, 2.0)) * (0.14 * vFlux + 0.36 * vHot) * edge;
  float glow = exp(-r * mix(5.5, 3.3, vFlux)) * edge;

  vec2 q = abs(p);
  float spikes = (exp(-q.x * 42.0) * exp(-q.y * 2.4) + exp(-q.y * 42.0) * exp(-q.x * 2.4)) * edge * vSpike;
  // Secondary diagonal micro-ticks when hovered
  vec2 d = abs(vec2(p.x + p.y, p.x - p.y) * 0.7071);
  float diag = (exp(-d.x * 46.0) * exp(-d.y * 4.2) + exp(-d.y * 46.0) * exp(-d.x * 4.2)) * edge * vHot * 0.55;

  vec3 spikeCol = mix(vTint, vec3(1.0), 0.72);
  vec3 darkCol = vTint * (core * (1.45 + 1.85 * vFlux) + glow * (0.16 + 0.28 * vFlux))
               + spikeCol * (spikes * (0.14 + 0.14 * vFlux) + diag * 0.22 + airy * 0.85)
               + uHalo * glow * (0.18 + 0.24 * vFlux);
  darkCol *= vI * uExposure;

  float inkLum = (core * (1.6 + 1.8 * vFlux) + glow * (0.08 + 0.12 * vFlux)
                + (spikes + diag) * 0.26 + airy * 0.65) * vI * uExposure;
  float inkCov = 1.0 - exp(-inkLum);
  vec3 inkCol = mix(uInk, uSageInk, clamp((airy + glow * 0.4) * 1.2, 0.0, 0.65));

  gl_FragColor = composePremul(darkCol, inkCol, inkCov, uTheme);
}
`

// ---------------------------------------------------------------------------
// 5. Harmonic Libra Tension Edges
// ---------------------------------------------------------------------------
const LINE_VERT = `
attribute vec3 aOther;
attribute float aSide;
attribute float aAlong;
attribute float aFade;
attribute float aSeg;
attribute float aDelay;
attribute float aDur;
attribute vec3 aDeepPos;
attribute vec3 aDeepOther;
attribute float aEdgeHot;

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
varying float vEdgeHot;

void main() {
  vec3 p0 = mix(position, aDeepPos, uDepth);
  vec3 p1 = mix(aOther, aDeepOther, uDepth);
  vec4 c0 = projectionMatrix * modelViewMatrix * vec4(p0, 1.0);
  vec4 c1 = projectionMatrix * modelViewMatrix * vec4(p1, 1.0);
  vec2 delta = (c1.xy / max(c1.w, 1e-4) - c0.xy / max(c0.w, 1e-4)) * uResolution;
  float len = length(delta);
  vec2 dir = len > 1e-4 ? delta / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);

  float boost = 1.0 + 0.35 * aEdgeHot;
  gl_Position = c0;
  gl_Position.xy += nrm * aSide * (((uHalfPx * boost) + uFeatherPx) * 2.0 / uResolution) * c0.w;

  vLocal = p0;
  vAlong = aAlong;
  vAcross = aSide;
  vFade = aFade;
  vSeg = aSeg;
  vProg = clamp((uTrace - aDelay) / aDur, 0.0, 1.0);
  vEdgeHot = aEdgeHot;
}
`

const LINE_FRAG = `
${GLSL_COLOR_HELPERS}
uniform float uTheme;
uniform float uTime;
uniform float uScrollFade;
uniform vec3 uLineDark;
uniform vec3 uHighlightDark;
uniform vec3 uLineInk;
uniform float uLineAlpha;
uniform float uPulseEnabled;
uniform vec2 uPulse;
uniform vec3 uStarPos[5];
uniform float uStarFlux[5];
uniform float uHalfPx;
uniform float uFeatherPx;

varying vec3 vLocal;
varying float vAlong;
varying float vAcross;
varying float vFade;
varying float vSeg;
varying float vProg;
varying float vEdgeHot;

void main() {
  float L = 0.0;
  for (int i = 0; i < 5; i++) {
    float d = distance(vLocal, uStarPos[i]);
    L += uStarFlux[i] / (1.0 + (d * d) / 0.85);
  }

  float ends = smoothstep(0.0, vFade, vAlong) * (1.0 - smoothstep(1.0 - vFade, 1.0, vAlong));
  float halfW = uHalfPx * (1.0 + 0.35 * vEdgeHot);
  float dPx = abs(vAcross) * (halfW + uFeatherPx);
  float across = 1.0 - smoothstep(max(halfW - uFeatherPx, 0.0), halfW + uFeatherPx, dPx);
  float seen = 1.0 - smoothstep(vProg - 0.06, vProg, vAlong);
  float head = exp(-pow((vAlong - vProg) / 0.04, 2.0)) * step(0.001, vProg) * step(vProg, 0.999);

  // Subtle standing harmonic shimmer when a connected project star is hovered
  float harm = 1.0 + 0.28 * vEdgeHot * (0.5 + 0.5 * sin(vAlong * 18.8495 - uTime * 3.0));
  float a = uLineAlpha * (0.56 + 0.72 * min(L, 1.5)) * (1.0 + 0.55 * vEdgeHot) * harm * ends * across * seen * uScrollFade;

  float pulse = exp(-pow((vAlong - uPulse.y) / 0.055, 2.0))
              * step(0.5, uPulseEnabled) * (1.0 - step(0.5, abs(vSeg - uPulse.x)));

  vec3 darkCol = uLineDark * a + uHighlightDark * (head * 0.55 + pulse * 0.85 + vEdgeHot * 0.16 * ends) * across * uScrollFade;
  float inkCov = clamp(a * 1.15 + (head * 0.45 + pulse * 0.45) * across * uScrollFade, 0.0, 0.85);

  gl_FragColor = composePremul(darkCol * 1.15, uLineInk, inkCov, uTheme);
}
`

// ---------------------------------------------------------------------------
// 6. 3D Depth Sightline Vernier Rails (Emerge during "Real distances" / Drag)
// ---------------------------------------------------------------------------
const TETHER_VERT = `
attribute vec3 aOtherFlat;
attribute vec3 aDeep;
attribute vec3 aOtherDeep;
attribute float aIsEnd;
attribute float aSide;
attribute float aAlong;

uniform vec2 uResolution;
uniform float uHalfPx;
uniform float uFeatherPx;
uniform float uDepth;

varying float vAlong;
varying float vAcross;
varying float vLen;

void main() {
  vec3 pFlat = position;
  vec3 pDeep = mix(pFlat, aDeep, uDepth);
  vec3 oFlat = aOtherFlat;
  vec3 oDeep = mix(oFlat, aOtherDeep, uDepth);

  vec3 p0 = aIsEnd > 0.5 ? pDeep : pFlat;
  vec3 p1 = aIsEnd > 0.5 ? oFlat : oDeep;
  vLen = distance(pFlat, pDeep);

  vec4 c0 = projectionMatrix * modelViewMatrix * vec4(p0, 1.0);
  vec4 c1 = projectionMatrix * modelViewMatrix * vec4(p1, 1.0);
  vec2 delta = (c1.xy / max(c1.w, 1e-4) - c0.xy / max(c0.w, 1e-4)) * uResolution;
  float len = length(delta);
  vec2 dir = len > 1e-4 ? delta / len : vec2(0.0, 1.0);
  vec2 nrm = vec2(-dir.y, dir.x);

  gl_Position = c0;
  gl_Position.xy += nrm * aSide * ((uHalfPx + uFeatherPx) * 2.0 / uResolution) * c0.w;

  vAlong = aAlong;
  vAcross = aSide;
}
`

const TETHER_FRAG = `
${GLSL_COLOR_HELPERS}
uniform float uDepth;
uniform float uTheme;
uniform float uScrollFade;
uniform vec3 uSandDark;
uniform vec3 uSandInk;
uniform float uHalfPx;
uniform float uFeatherPx;

varying float vAlong;
varying float vAcross;
varying float vLen;

void main() {
  float vis = smoothstep(0.05, 0.35, uDepth) * smoothstep(0.04, 0.20, vLen) * uScrollFade;
  if (vis < 0.005) discard;

  float dPx = abs(vAcross) * (uHalfPx + uFeatherPx);
  float across = 1.0 - smoothstep(max(uHalfPx - uFeatherPx, 0.0), uHalfPx + uFeatherPx, dPx);
  // Crisp vernier dashes scaled by real depth span
  float dashPhase = fract(vAlong * max(6.0, vLen * 12.0));
  float dash = smoothstep(0.15, 0.25, dashPhase) * (1.0 - smoothstep(0.70, 0.80, dashPhase));
  float ends = smoothstep(0.03, 0.14, vAlong) * (1.0 - smoothstep(0.86, 0.97, vAlong));
  float a = across * (0.25 + 0.75 * dash) * ends * vis;

  gl_FragColor = composePremul(uSandDark * a * 0.58, uSandInk, a * 0.52, uTheme);
}
`

// ---------------------------------------------------------------------------
// 7. Deep-Sky Background Field (Includes real υ Lib & τ Lib + Text-Zone Mask)
// ---------------------------------------------------------------------------
const FIELD_VERT = `
attribute float aSeed;
attribute vec3 aTint;
attribute float aFlux;

uniform float uTime;
uniform float uPixelRatio;
uniform float uSizeBase;
uniform float uRefDist;
uniform float uTwinkle;
uniform float uReveal;
uniform vec4 uHostNDC;

varying vec3 vTint;
varying float vI;

void main() {
  vec3 p = position;
  float s = aSeed * 6.2831;
  p.x += sin(uTime * 0.029 + s) * 0.012;
  p.y += cos(uTime * 0.021 + s * 1.7) * 0.012;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  // Attenuate peripheral stars outside the host column so headline & buttons stay high-contrast
  vec2 ndc = gl_Position.xy / max(gl_Position.w, 1e-4);
  vec2 dHost = (ndc - uHostNDC.xy) / max(uHostNDC.zw, vec2(0.18));
  float textGuard = mix(0.32, 1.0, 1.0 - smoothstep(0.85, 1.95, length(dHost)));

  float tw = 0.6 * sin(uTime * (1.7 + 2.1 * aSeed) + s * 3.0) + 0.4 * sin(uTime * (3.2 + 2.4 * aSeed) + s * 7.0);
  float tw01 = 1.0 + uTwinkle * 0.06 * tw;

  vI = (0.09 + 0.36 * pow(aFlux, 0.92)) * tw01 * uReveal * textGuard;
  vTint = aTint;

  float size = uSizeBase * (0.28 + 0.40 * sqrt(aFlux));
  gl_PointSize = clamp(size * uPixelRatio * (uRefDist / max(0.5, -mv.z)), 1.5, 6.0 + 5.5 * smoothstep(0.35, 1.0, aFlux));
}
`

const FIELD_FRAG = `
${GLSL_COLOR_HELPERS}
uniform float uExposure;
uniform float uTheme;
uniform float uScrollFade;
uniform vec3 uSageInk;

varying vec3 vTint;
varying float vI;

void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;
  float edge = 1.0 - smoothstep(0.55, 1.0, r);
  float core = exp(-pow(r / 0.14, 2.0));
  float glow = exp(-r * 4.2) * edge;

  float shape = (core * 1.2 + glow * 0.16) * vI * uScrollFade;
  vec3 darkCol = vTint * shape * uExposure;
  float inkCov = clamp(shape * 0.42, 0.0, 0.38);

  gl_FragColor = composePremul(darkCol, uSageInk, inkCov, uTheme);
}
`

// ---------------------------------------------------------------------------
// Procedural Geometry Builders
// ---------------------------------------------------------------------------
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
    const len = Math.max(1e-4, Math.hypot(dx, dy, dz))
    const g = cfg.gap
    const sx = a.x + (dx / len) * g
    const sy = a.y + (dy / len) * g
    const sz = a.z + (dz / len) * g
    const ex = b.x - (dx / len) * g
    const ey = b.y - (dy / len) * g
    const ez = b.z - (dz / len) * g
    const delay = s * cfg.traceStagger
    const dur = cfg.traceDur
    const fade = Math.min(0.18, Math.max(0.03, 0.16 / len))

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

function buildTetherGeometry(flatV: readonly THREE.Vector3[]) {
  const n = flatV.length
  const positions = new Float32Array(n * 4 * 3)
  const otherFlat = new Float32Array(n * 4 * 3)
  const deep = new Float32Array(n * 4 * 3)
  const otherDeep = new Float32Array(n * 4 * 3)
  const isEndAttr = new Float32Array(n * 4)
  const sides = new Float32Array(n * 4)
  const alongs = new Float32Array(n * 4)
  const idx: number[] = []

  for (let s = 0; s < n; s++) {
    const f = flatV[s]
    const b = s * 4
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
    for (let v = 0; v < 4; v++) {
      const i = b + v
      const isEnd = v >= 2
      positions[i * 3] = f.x
      positions[i * 3 + 1] = f.y
      positions[i * 3 + 2] = f.z
      otherFlat[i * 3] = f.x
      otherFlat[i * 3 + 1] = f.y
      otherFlat[i * 3 + 2] = f.z
      deep[i * 3] = f.x
      deep[i * 3 + 1] = f.y
      deep[i * 3 + 2] = f.z
      otherDeep[i * 3] = f.x
      otherDeep[i * 3 + 1] = f.y
      otherDeep[i * 3 + 2] = f.z
      isEndAttr[i] = isEnd ? 1 : 0
      sides[i] = v === 0 || v === 2 ? -1 : 1
      alongs[i] = isEnd ? 1 : 0
    }
  }

  const geo = new THREE.BufferGeometry()
  const deepBuf = new THREE.BufferAttribute(deep, 3)
  const otherDeepBuf = new THREE.BufferAttribute(otherDeep, 3)
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  geo.setAttribute("aOtherFlat", new THREE.BufferAttribute(otherFlat, 3))
  geo.setAttribute("aDeep", deepBuf)
  geo.setAttribute("aOtherDeep", otherDeepBuf)
  geo.setAttribute("aIsEnd", new THREE.BufferAttribute(isEndAttr, 1))
  geo.setAttribute("aSide", new THREE.BufferAttribute(sides, 1))
  geo.setAttribute("aAlong", new THREE.BufferAttribute(alongs, 1))
  geo.setIndex(idx)
  return { geo, deepBuf, otherDeepBuf }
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
  const base = new THREE.Color(CONFIG.palette.sandWarm)
  const warm = new THREE.Color("#f3e3cc")
  const cool = new THREE.Color("#dce8d7")
  const grey = new THREE.Color(CONFIG.palette.dustGrey)
  const c = new THREE.Color()

  const fovHalf = THREE.MathUtils.degToRad(CONFIG.camera.fov / 2)
  for (let i = 0; i < count; i++) {
    const shell = i % 3
    const dist = camZ + 5 + shell * 6 + rng() * 6
    const halfH = dist * Math.tan(fovHalf) * 1.25
    const halfW = halfH * Math.max(aspect, 1) * 1.1
    positions[i * 3] = (rng() * 2 - 1) * halfW
    positions[i * 3 + 1] = (rng() * 2 - 1) * halfH
    positions[i * 3 + 2] = camZ - dist
    seeds[i] = rng()
    flux[i] = rng() < 0.05 ? 0.45 + rng() * 0.45 : Math.pow(rng(), 2.3)
    const pick = rng()
    c.copy(pick < 0.7 ? base : pick < 0.88 ? warm : cool)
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

function buildStreamGeometry(simSize: number): THREE.InstancedBufferGeometry {
  const count = simSize * simSize
  const rng = mulberry32(CONFIG.seed + 7)
  const geo = new THREE.InstancedBufferGeometry()
  geo.instanceCount = count

  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])
  geo.setAttribute("aQuad", new THREE.BufferAttribute(quad, 2))
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3))
  geo.setIndex([0, 1, 2, 2, 1, 3])

  const refs = new Float32Array(count * 2)
  const meta = new Float32Array(count * 4)
  for (let y = 0; y < simSize; y++) {
    for (let x = 0; x < simSize; x++) {
      const i = y * simSize + x
      refs[i * 2] = (x + 0.5) / simSize
      refs[i * 2 + 1] = (y + 0.5) / simSize
      meta[i * 4] = rng()
      meta[i * 4 + 1] = rng()
      meta[i * 4 + 2] = rng()
      meta[i * 4 + 3] = rng()
    }
  }

  geo.setAttribute("aRef", new THREE.InstancedBufferAttribute(refs, 2))
  geo.setAttribute("aMeta", new THREE.InstancedBufferAttribute(meta, 4))
  return geo
}

function buildSeedTexture(simSize: number): THREE.DataTexture {
  const rng = mulberry32(CONFIG.seed + 13)
  const data = new Uint8Array(simSize * simSize * 4)
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.floor(rng() * 256)
  }
  const tex = new THREE.DataTexture(data, simSize, simSize, THREE.RGBAFormat, THREE.UnsignedByteType)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return tex
}

function probeFloatRenderTargetType(renderer: THREE.WebGLRenderer): THREE.TextureDataType | null {
  try {
    const gl = renderer.getContext()
    const vtxUnits = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) as number
    if (!vtxUnits || vtxUnits < 2) return null

    gl.getExtension("EXT_color_buffer_float")
    gl.getExtension("EXT_color_buffer_half_float")

    const candidates: THREE.TextureDataType[] = [THREE.HalfFloatType, THREE.FloatType]
    for (const type of candidates) {
      const rt = new THREE.WebGLRenderTarget(2, 2, {
        type,
        format: THREE.RGBAFormat,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false,
      })
      try {
        renderer.setRenderTarget(rt)
        const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
        renderer.setRenderTarget(null)
        rt.dispose()
        gl.getError()
        if (status === gl.FRAMEBUFFER_COMPLETE) return type
      } catch {
        renderer.setRenderTarget(null)
        rt.dispose()
      }
    }
  } catch {
    return null
  }
  return null
}

// ---------------------------------------------------------------------------
// Main Scene Initializer
// ---------------------------------------------------------------------------
let active: { host: HTMLElement; destroy: () => void } | null = null

function pickTier(): Tier {
  const w = window.innerWidth
  if (w < 768) return "mobile"
  if (w < 1100) return "tablet"
  return "desktop"
}

type DragState = "idle" | "dragging" | "inertia"

type GpuSimResources = {
  simSize: number
  texType: THREE.TextureDataType
  posRT: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]
  velRT: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]
  ping: number
  seedTex: THREE.DataTexture
  quadGeo: THREE.PlaneGeometry
  simScene: THREE.Scene
  simCam: THREE.OrthographicCamera
  simMesh: THREE.Mesh
  initPosMat: THREE.ShaderMaterial
  initVelMat: THREE.ShaderMaterial
  velMat: THREE.ShaderMaterial
  posMat: THREE.ShaderMaterial
  seedAll: () => void
  stepSim: (dt: number) => void
  dispose: () => void
}

export function initHeroThree(host: HTMLElement, opts: HeroOptions = {}): HeroThree | null {
  if (active) {
    if (active.host === host) return active
    active.destroy()
    active = null
  }
  if (typeof window === "undefined" || typeof document === "undefined") return null

  const tierName = pickTier()
  const tier = CONFIG.tiers[tierName]

  const heroEl = (host.closest("#hero") as HTMLElement | null) ?? host
  const fovHalfRad = THREE.MathUtils.degToRad(CONFIG.camera.fov / 2)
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
      stencil: false,
      depth: false,
    })
    if (!renderer.getContext()) {
      renderer.dispose()
      return null
    }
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

  // Palette colors in linear space (THREE.Color converts hex sRGB -> linear automatically in r152+)
  const sageDark = new THREE.Color(CONFIG.palette.sage)
  const sageBright = new THREE.Color(CONFIG.palette.sageBright)
  const sandDark = new THREE.Color(CONFIG.palette.sand)
  const sandWarm = new THREE.Color(CONFIG.palette.sandWarm)
  const sageInk = new THREE.Color(CONFIG.palette.sageInk)
  const sandInk = new THREE.Color(CONFIG.palette.sandInk)
  const starInk = new THREE.Color(CONFIG.palette.starInk)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, CONFIG.camera.near, CONFIG.camera.far)

  const root = new THREE.Group()
  const pivot = new THREE.Group()
  pivot.rotation.order = "YXZ"
  const gFig = new THREE.Group()
  pivot.add(gFig)
  root.add(pivot)
  scene.add(root)

  // Star data & depth vectors
  const nStars = PRIMARY_ORDER.length
  const flatV = PRIMARY_ORDER.map(k => new THREE.Vector3(PRIMARY_SCENE[k].x, PRIMARY_SCENE[k].y, PRIMARY_SCENE[k].z))
  const deepV = flatV.map(v => v.clone())
  const liveStarPos = flatV.map(v => v.clone())
  const starFluxArr = PRIMARY_ORDER.map(k => magToFlux(PRIMARY_SCENE[k].mag))
  const starHotArr = [0, 0, 0, 0, 0]
  const deepScene = {} as Record<PrimaryKey, { x: number; y: number; z: number }>
  PRIMARY_ORDER.forEach((k, i) => {
    deepScene[k] = deepV[i]
  })

  // Shared premultiplied alpha blending works identically for dark (screen/luminous) and light (ink) themes!
  const premulBlend = {
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  } as const

  // 1. Equipotential Astrolabe Plate (Stage 0 — renders on Frame 1)
  const astroGeo = new THREE.PlaneGeometry(CONFIG.astrolabe.planeSize, CONFIG.astrolabe.planeSize, 1, 1)
  const astroMat = new THREE.ShaderMaterial({
    ...premulBlend,
    side: THREE.DoubleSide,
    vertexShader: ASTRO_VERT,
    fragmentShader: ASTRO_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uTheme: { value: 0 },
      uDepth: { value: 0 },
      uQuality: { value: 1 },
      uScrollFade: { value: 1 },
      uWorldPerPx: { value: 0.008 },
      uTilt: { value: 0 },
      uContourFreq: { value: CONFIG.astrolabe.contourFreq },
      uContourDrift: { value: CONFIG.astrolabe.contourDrift },
      uRingInner: { value: CONFIG.astrolabe.ringInner },
      uRingOuter: { value: CONFIG.astrolabe.ringOuter },
      uStarFlat: { value: flatV },
      uStarFlux: { value: starFluxArr },
      uStarHot: { value: starHotArr },
      uPointerLocal: { value: new THREE.Vector2(99, 99) },
      uSageDark: { value: sageDark },
      uSandDark: { value: sandDark },
      uSageInk: { value: sageInk },
      uSandInk: { value: sandInk },
    },
  })
  const astroMesh = new THREE.Mesh(astroGeo, astroMat)
  astroMesh.position.z = -0.04
  astroMesh.renderOrder = 1
  astroMesh.frustumCulled = false
  gFig.add(astroMesh)

  // 2. Primary Libra Stars (Stage 0)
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

  let maxPoint = 64
  try {
    const gl = renderer.getContext()
    const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null
    if (range && range.length >= 2) maxPoint = Math.min(128, Math.max(20, range[1]))
  } catch {
    // keep conservative default
  }

  const starMat = new THREE.ShaderMaterial({
    ...premulBlend,
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dprState.value },
      uSizeBase: { value: CONFIG.stars.baseSize * tier.sizeMul },
      uRefDist: { value: 6 },
      uTwinkle: { value: 1 },
      uReveal: { value: 0 },
      uDepth: { value: 0 },
      uPointerNDC: { value: new THREE.Vector2(9, 9) },
      uAspect: { value: 1 },
      uPointerRadius: { value: CONFIG.parallax.radius },
      uMaxPoint: { value: maxPoint },
      uHalo: { value: sageDark },
      uExposure: { value: CONFIG.stars.exposure },
      uTheme: { value: 0 },
      uInk: { value: starInk },
      uSageInk: { value: sageInk },
    },
  })
  const starPts = new THREE.Points(starGeo, starMat)
  starPts.renderOrder = 5
  starPts.frustumCulled = false
  gFig.add(starPts)

  // 3. Harmonic Libra Tension Edges (Stage 0)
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
  const edgeHotAttr = new THREE.BufferAttribute(new Float32Array(LIBRA_LINES.length * 4), 1)
  lineGeo.setAttribute("aDeepPos", lineDeepPos)
  lineGeo.setAttribute("aDeepOther", lineDeepOther)
  lineGeo.setAttribute("aEdgeHot", edgeHotAttr)
  const lineIdx: number[] = []
  for (let s = 0; s < LIBRA_LINES.length; s++) {
    const b = s * 4
    lineIdx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
  }
  lineGeo.setIndex(lineIdx)

  const lineMat = new THREE.ShaderMaterial({
    ...premulBlend,
    side: THREE.DoubleSide,
    vertexShader: LINE_VERT,
    fragmentShader: LINE_FRAG,
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uHalfPx: { value: CONFIG.lines.widthPx },
      uFeatherPx: { value: CONFIG.lines.featherPx },
      uTrace: { value: 0 },
      uDepth: { value: 0 },
      uTheme: { value: 0 },
      uTime: { value: 0 },
      uScrollFade: { value: 1 },
      uLineDark: { value: sageBright },
      uHighlightDark: { value: sandWarm },
      uLineInk: { value: sageInk },
      uLineAlpha: { value: CONFIG.lines.alpha },
      uPulseEnabled: { value: 0 },
      uPulse: { value: new THREE.Vector2(-1, -1) },
      uStarPos: { value: liveStarPos },
      uStarFlux: { value: starFluxArr },
    },
  })
  const linesMesh = new THREE.Mesh(lineGeo, lineMat)
  linesMesh.renderOrder = 3
  linesMesh.frustumCulled = false
  gFig.add(linesMesh)

  // 4. 3D Depth Sightline Vernier Rails (Stage 0)
  const tethers = buildTetherGeometry(flatV)
  const tetherMat = new THREE.ShaderMaterial({
    ...premulBlend,
    side: THREE.DoubleSide,
    vertexShader: TETHER_VERT,
    fragmentShader: TETHER_FRAG,
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uHalfPx: { value: 0.9 },
      uFeatherPx: { value: 0.7 },
      uDepth: { value: 0 },
      uTheme: { value: 0 },
      uScrollFade: { value: 1 },
      uSandDark: { value: sandDark },
      uSandInk: { value: sandInk },
    },
  })
  const tetherMesh = new THREE.Mesh(tethers.geo, tetherMat)
  tetherMesh.renderOrder = 4
  tetherMesh.frustumCulled = false
  gFig.add(tetherMesh)

  // 5. Deep-Sky Background Field (Stage 0, attenuated over headline/CTA area)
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
    ...premulBlend,
    vertexShader: FIELD_VERT,
    fragmentShader: FIELD_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dprState.value },
      uSizeBase: { value: CONFIG.stars.fieldSize },
      uRefDist: { value: 6 },
      uTwinkle: { value: 1 },
      uReveal: { value: 0 },
      uExposure: { value: CONFIG.stars.exposure },
      uTheme: { value: 0 },
      uScrollFade: { value: 1 },
      uSageInk: { value: sageInk },
      uHostNDC: { value: new THREE.Vector4(0.4, 0, 0.5, 0.7) },
    },
  })
  const fieldPts = new THREE.Points(fieldGeo, fieldMat)
  fieldPts.renderOrder = 0
  fieldPts.frustumCulled = false
  scene.add(fieldPts)

  // 6. Stage-1 Deferred GPGPU Geodesic Filament Stream (Boots AFTER first frame!)
  const dummyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType)
  dummyTex.needsUpdate = true

  let streamGeo: THREE.InstancedBufferGeometry | null = null
  let streamMat: THREE.ShaderMaterial | null = null
  let streamMesh: THREE.Mesh | null = null
  let gpuSim: GpuSimResources | null = null
  let streamBooted = false
  let streamBootTime = 0
  let bootTimer: number | null = null
  let destroyed = false
  let simFrameSkip = 1
  let simTickCounter = 0

  const geometries: THREE.BufferGeometry[] = [astroGeo, starGeo, lineGeo, tethers.geo, fieldGeo]
  const materials: THREE.ShaderMaterial[] = [astroMat, starMat, lineMat, tetherMat, fieldMat]
  const textures: THREE.Texture[] = [dummyTex]

  const initGpuSim = (simSize: number, texType: THREE.TextureDataType): GpuSimResources => {
    const rtOpts: THREE.RenderTargetOptions = {
      type: texType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    }
    const posRT: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] = [
      new THREE.WebGLRenderTarget(simSize, simSize, rtOpts),
      new THREE.WebGLRenderTarget(simSize, simSize, rtOpts),
    ]
    const velRT: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] = [
      new THREE.WebGLRenderTarget(simSize, simSize, rtOpts),
      new THREE.WebGLRenderTarget(simSize, simSize, rtOpts),
    ]
    const seedTex = buildSeedTexture(simSize)
    const quadGeo = new THREE.PlaneGeometry(2, 2)
    const simScene = new THREE.Scene()
    const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const initPosMat = new THREE.ShaderMaterial({
      vertexShader: SIM_QUAD_VERT,
      fragmentShader: SIM_INIT_POS_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uSeedTex: { value: seedTex },
        uStarPos: { value: liveStarPos },
      },
    })
    const initVelMat = new THREE.ShaderMaterial({
      vertexShader: SIM_QUAD_VERT,
      fragmentShader: SIM_INIT_VEL_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uSeedTex: { value: seedTex },
        uStarPos: { value: liveStarPos },
      },
    })
    const velMat = new THREE.ShaderMaterial({
      vertexShader: SIM_QUAD_VERT,
      fragmentShader: SIM_VEL_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPosTex: { value: posRT[0].texture },
        uVelTex: { value: velRT[0].texture },
        uSeedTex: { value: seedTex },
        uStarPos: { value: liveStarPos },
        uStarFlux: { value: starFluxArr },
        uStarHot: { value: starHotArr },
        uPointerLocal: { value: astroMat.uniforms.uPointerLocal.value },
        uDt: { value: 0.016 },
        uTime: { value: 0 },
        uDepth: { value: 0 },
        uGravity: { value: CONFIG.sim.gravity },
        uSwirl: { value: CONFIG.sim.swirl },
        uDamping: { value: CONFIG.sim.damping },
        uPointerForce: { value: CONFIG.sim.pointerForce },
      },
    })
    const posMat = new THREE.ShaderMaterial({
      vertexShader: SIM_QUAD_VERT,
      fragmentShader: SIM_POS_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPosTex: { value: posRT[0].texture },
        uVelTex: { value: velRT[0].texture },
        uSeedTex: { value: seedTex },
        uStarPos: { value: liveStarPos },
        uDt: { value: 0.016 },
        uTime: { value: 0 },
        uDepth: { value: 0 },
      },
    })

    const simMesh = new THREE.Mesh(quadGeo, initPosMat)
    simMesh.frustumCulled = false
    simScene.add(simMesh)

    const res: GpuSimResources = {
      simSize,
      texType,
      posRT,
      velRT,
      ping: 0,
      seedTex,
      quadGeo,
      simScene,
      simCam,
      simMesh,
      initPosMat,
      initVelMat,
      velMat,
      posMat,
      seedAll() {
        const prevTarget = renderer.getRenderTarget()
        simMesh.material = initPosMat
        renderer.setRenderTarget(posRT[0])
        renderer.render(simScene, simCam)
        renderer.setRenderTarget(posRT[1])
        renderer.render(simScene, simCam)

        simMesh.material = initVelMat
        renderer.setRenderTarget(velRT[0])
        renderer.render(simScene, simCam)
        renderer.setRenderTarget(velRT[1])
        renderer.render(simScene, simCam)

        renderer.setRenderTarget(prevTarget)
        res.ping = 0
      },
      stepSim(dt: number) {
        const read = res.ping
        const write = 1 - read
        const prevTarget = renderer.getRenderTarget()

        velMat.uniforms.uPosTex.value = posRT[read].texture
        velMat.uniforms.uVelTex.value = velRT[read].texture
        velMat.uniforms.uDt.value = dt
        velMat.uniforms.uTime.value = time
        velMat.uniforms.uDepth.value = depthCur
        simMesh.material = velMat
        renderer.setRenderTarget(velRT[write])
        renderer.render(simScene, simCam)

        posMat.uniforms.uPosTex.value = posRT[read].texture
        posMat.uniforms.uVelTex.value = velRT[write].texture
        posMat.uniforms.uDt.value = dt
        posMat.uniforms.uTime.value = time
        posMat.uniforms.uDepth.value = depthCur
        simMesh.material = posMat
        renderer.setRenderTarget(posRT[write])
        renderer.render(simScene, simCam)

        renderer.setRenderTarget(prevTarget)
        res.ping = write
      },
      dispose() {
        posRT[0].dispose()
        posRT[1].dispose()
        velRT[0].dispose()
        velRT[1].dispose()
        seedTex.dispose()
        quadGeo.dispose()
        initPosMat.dispose()
        initVelMat.dispose()
        velMat.dispose()
        posMat.dispose()
      },
    }

    res.seedAll()
    return res
  }

  const bootStreamStage = () => {
    if (destroyed || streamBooted || contextLost) return
    streamBooted = true
    streamBootTime = time

    const simSize = tier.simSize
    streamGeo = buildStreamGeometry(simSize)
    geometries.push(streamGeo)

    const texType = reduced ? null : probeFloatRenderTargetType(renderer)
    if (texType !== null) {
      gpuSim = initGpuSim(simSize, texType)
      // Pre-warm a few silent steps so ribbons already curve smoothly as they fade in
      for (let i = 0; i < 12; i++) gpuSim.stepSim(0.025)
    }

    const res = renderer.getDrawingBufferSize(new THREE.Vector2())
    streamMat = new THREE.ShaderMaterial({
      ...premulBlend,
      side: THREE.DoubleSide,
      vertexShader: STREAM_VERT,
      fragmentShader: STREAM_FRAG,
      uniforms: {
        uPosTex: { value: gpuSim ? gpuSim.posRT[gpuSim.ping].texture : dummyTex },
        uVelTex: { value: gpuSim ? gpuSim.velRT[gpuSim.ping].texture : dummyTex },
        uUseGpu: { value: gpuSim ? 1 : 0 },
        uStarPos: { value: liveStarPos },
        uResolution: { value: res },
        uDpr: { value: dprState.value },
        uTime: { value: time },
        uReveal: { value: reduced ? 1 : 0 },
        uStreakScale: { value: CONFIG.sim.streakScale },
        uDepth: { value: depthCur },
        uTheme: { value: themeCur },
        uScrollFade: { value: 1 - heroProgress * 0.72 },
        uSageDark: { value: sageDark },
        uSandDark: { value: sandDark },
        uSageInk: { value: sageInk },
        uSandInk: { value: sandInk },
      },
    })
    materials.push(streamMat)

    streamMesh = new THREE.Mesh(streamGeo, streamMat)
    streamMesh.renderOrder = 2
    streamMesh.frustumCulled = false
    gFig.add(streamMesh)

    if (reduced) step(0)
  }

  // Compute true-distance 3D sightline endpoints whenever hero/host layout changes
  const earth = new THREE.Vector3()
  const updateDeep = () => {
    earth.set(-root.position.x, -root.position.y, baseCamZ)
    PRIMARY_ORDER.forEach((k, i) => {
      const f = flatV[i]
      const z = DEPTH_Z[k]
      const t = (earth.z - z) / Math.max(1e-3, earth.z - f.z)
      deepV[i].set(earth.x + (f.x - earth.x) * t, earth.y + (f.y - earth.y) * t, z)
      deepAttr.setXYZ(i, deepV[i].x, deepV[i].y, deepV[i].z)
      for (let v = 0; v < 4; v++) {
        tethers.deepBuf.setXYZ(i * 4 + v, deepV[i].x, deepV[i].y, deepV[i].z)
        tethers.otherDeepBuf.setXYZ(i * 4 + v, deepV[i].x, deepV[i].y, deepV[i].z)
      }
    })
    deepAttr.needsUpdate = true
    tethers.deepBuf.needsUpdate = true
    tethers.otherDeepBuf.needsUpdate = true

    const lbDeep = buildLines(CONFIG.lines, k => deepScene[k])
    ;(lineDeepPos.array as Float32Array).set(lbDeep.positions)
    ;(lineDeepOther.array as Float32Array).set(lbDeep.others)
    lineDeepPos.needsUpdate = true
    lineDeepOther.needsUpdate = true
  }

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

  // Adaptive quality governor state
  let emaFrameMs = 16
  let govState: "warmup" | "measure" = "warmup"
  let govCount = 0
  let lastGovChange = 0
  let qualityLevel = 3 // 3 = full, 2 = reduced particles, 1 = half-rate sim, 0 = reduced caustic detail

  let surfaceW = 1
  let surfaceH = 1
  const pointerTarget = { x: 9, y: 9 }
  const pointerCur = { x: 9, y: 9 }
  const rect = { left: 0, top: 0, width: 1, height: 1 }

  const isLight = () => document.documentElement.getAttribute("data-theme") === "light"
  let themeTarget = isLight() ? 1 : 0
  let themeCur = themeTarget

  // Accessible HTML overlay buttons over the canvas (keyboard reachable, preserved class contract)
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

  const hoverFlag = new Uint8Array(nStars)
  const focusFlag = new Uint8Array(nStars)
  const hotTarget = new Float32Array(nStars)
  const hotCur = new Float32Array(nStars)
  let hoverAny = false
  let holdSide = false
  let depthCur = 0
  let tiltCur = 0

  const applyTheme = () => {
    themeTarget = isLight() ? 1 : 0
    if (reduced) {
      themeCur = themeTarget
      step(0)
    }
  }

  const applyComposition = () => {
    const aspect = surfaceW / surfaceH
    const visH = 2 * baseCamZ * Math.tan(fovHalfRad)
    const visW = visH * aspect
    const hr = heroEl.getBoundingClientRect()
    const nr = host.getBoundingClientRect()
    const ndcX = (((nr.left + nr.width / 2) - (hr.left + hr.width / 2)) / Math.max(1, hr.width)) * 2
    const ndcY = -((((nr.top + nr.height / 2) - (hr.top + hr.height / 2)) / Math.max(1, hr.height)) * 2)
    const halfW = (nr.width / Math.max(1, hr.width))
    const halfH = (nr.height / Math.max(1, hr.height))

    root.position.set((ndcX * visW) / 2, (ndcY * visH) / 2, 0)
    fieldMat.uniforms.uHostNDC.value.set(ndcX, ndcY, halfW, halfH)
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
    tetherMat.uniforms.uResolution.value.copy(res)
    tetherMat.uniforms.uHalfPx.value = 0.85 * dprState.value
    tetherMat.uniforms.uFeatherPx.value = 0.7 * dprState.value
    starMat.uniforms.uPixelRatio.value = dprState.value
    fieldMat.uniforms.uPixelRatio.value = dprState.value
    starMat.uniforms.uAspect.value = aspect
    if (streamMat) {
      streamMat.uniforms.uResolution.value.copy(res)
      streamMat.uniforms.uDpr.value = dprState.value
    }

    baseCamZ = fitCamZ()
    camera.position.z = baseCamZ
    starMat.uniforms.uRefDist.value = baseCamZ
    fieldMat.uniforms.uRefDist.value = baseCamZ
    astroMat.uniforms.uWorldPerPx.value = (2 * baseCamZ * Math.tan(fovHalfRad)) / surfaceH
    applyComposition()

    if (reduced) step(0)
  }

  const applyQualityTier = () => {
    const maxCount = tier.simSize * tier.simSize
    if (qualityLevel >= 3) {
      astroMat.uniforms.uQuality.value = 1.0
      simFrameSkip = 1
      if (streamGeo) streamGeo.instanceCount = maxCount
    } else if (qualityLevel === 2) {
      astroMat.uniforms.uQuality.value = 1.0
      simFrameSkip = 1
      if (streamGeo) streamGeo.instanceCount = Math.round(maxCount * 0.65)
    } else if (qualityLevel === 1) {
      astroMat.uniforms.uQuality.value = 0.8
      simFrameSkip = 2
      if (streamGeo) streamGeo.instanceCount = Math.round(maxCount * 0.5)
    } else {
      astroMat.uniforms.uQuality.value = 0.4
      simFrameSkip = 2
      if (streamGeo) streamGeo.instanceCount = Math.round(maxCount * 0.35)
    }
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
    justDragged: false,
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
    drag.justDragged = false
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
      drag.justDragged = true
      drag.state = "dragging"
      try {
        host.setPointerCapture(e.pointerId)
      } catch {
        // ignore if pointer already released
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
      if (!destroyed) applyScroll()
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

  // Reusable math objects for zero-GC ray-plane pointer projection & button placement
  const tmpV = new THREE.Vector3()
  const rayOrig = new THREE.Vector3()
  const rayDir = new THREE.Vector3()
  const invPivotMat = new THREE.Matrix4()
  const pointerLocalCur = new THREE.Vector2(99, 99)
  let lastReveal = -1
  let lastApart = false

  const projectPointerToPlate = (hasPtr: boolean, dt: number) => {
    if (!hasPtr) {
      pointerLocalCur.set(99, 99)
      astroMat.uniforms.uPointerLocal.value.set(99, 99)
      return
    }
    pivot.updateMatrixWorld(true)
    invPivotMat.copy(pivot.matrixWorld).invert()
    rayOrig.copy(camera.position).applyMatrix4(invPivotMat)
    rayDir.set(pointerCur.x, pointerCur.y, 0.5).unproject(camera).sub(camera.position).normalize()
    rayDir.transformDirection(invPivotMat)

    if (Math.abs(rayDir.z) > 1e-4) {
      const t = -rayOrig.z / rayDir.z
      if (t > 0) {
        const lx = rayOrig.x + rayDir.x * t
        const ly = rayOrig.y + rayDir.y * t
        if (pointerLocalCur.x > 50) {
          pointerLocalCur.set(lx, ly)
        } else {
          const e = dt > 0 ? 1 - Math.exp(-8.5 * dt) : 1
          pointerLocalCur.x += (lx - pointerLocalCur.x) * e
          pointerLocalCur.y += (ly - pointerLocalCur.y) * e
        }
        astroMat.uniforms.uPointerLocal.value.copy(pointerLocalCur)
        return
      }
    }
    astroMat.uniforms.uPointerLocal.value.set(99, 99)
  }

  const updateOverlay = () => {
    if (!starBtns.length) return
    camera.updateMatrixWorld()
    starPts.updateWorldMatrix(true, false)
    for (const b of starBtns) {
      tmpV.copy(liveStarPos[b.idx]).applyMatrix4(starPts.matrixWorld).project(camera)
      const px = (tmpV.x * 0.5 + 0.5) * surfaceW
      const py = (-tmpV.y * 0.5 + 0.5) * surfaceH
      b.el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`
    }
    const rv = reduced ? 1 : clamp01((time - 1.1) / 0.75)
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

  const revealCurve = (t: number) => (reduced ? 1 : Math.pow(clamp01(t / CONFIG.reveal.starsSec), 0.62))
  const TRACE_TOTAL = 1 + (LIBRA_LINES.length - 1) * CONFIG.lines.traceStagger
  const traceCurve = (t: number) =>
    reduced ? TRACE_TOTAL : clamp01((t - CONFIG.reveal.starsSec * 0.38) / CONFIG.reveal.linesSec) * TRACE_TOTAL

  const pulseHead = (t: number) => {
    if (pulseSeg < 0 || reduced) return -1
    const ph = ((t - 1) % CONFIG.pulse.periodSec) / CONFIG.pulse.periodSec
    return ph >= 0 && ph <= 0.36 ? ph / 0.36 : -1
  }

  const pickPulseSegment = () => {
    if (!CONFIG.pulse.enabled || reduced) {
      pulseSeg = -1
      return
    }
    pulseSeg = (pulseSeg + 2) % LIBRA_LINES.length
  }

  let lastPulseChange = 0
  const updatePulse = () => {
    if (time - lastPulseChange > CONFIG.pulse.periodSec) {
      lastPulseChange = time
      pickPulseSegment()
    }
  }

  // Precompute edge endpoint indices for hover propagation
  const edgeIndices = LIBRA_LINES.map(([a, b]) => [PRIMARY_ORDER.indexOf(a), PRIMARY_ORDER.indexOf(b)] as const)

  const step = (dt: number) => {
    time += dt

    // Smooth dark <-> light theme crossfade
    const themeK = dt > 0 ? 1 - Math.exp(-CONFIG.themeEase * dt) : 1
    themeCur += (themeTarget - themeCur) * themeK
    if (Math.abs(themeTarget - themeCur) < 0.002) themeCur = themeTarget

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
    drag.rawYaw = clampN(drag.rawYaw, -maxY * 1.6, maxY * 1.6)
    drag.rawPitch = clampN(drag.rawPitch, -maxP * 1.6, maxP * 1.6)
    const followEase = dt > 0 ? 1 - Math.exp(-c.follow * dt) : 1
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

    // Depth morph tracks manual rotation / "Real distances" toggle
    const depthGoal = sstep(depthStart, depthFull, Math.hypot(drag.yaw, drag.pitch))
    depthCur += (depthGoal - depthCur) * (dt > 0 ? 1 - Math.exp(-CONFIG.depth.ease * dt) : 1)

    const hk = dt > 0 ? 1 - Math.exp(-CONFIG.hot.ease * dt) : 1
    for (let i = 0; i < nStars; i++) {
      hotCur[i] += (hotTarget[i] - hotCur[i]) * hk
      hotAttr.setX(i, hotCur[i])
      starHotArr[i] = hotCur[i]
      liveStarPos[i].lerpVectors(flatV[i], deepV[i], depthCur)
    }
    hotAttr.needsUpdate = true

    for (let s = 0; s < edgeIndices.length; s++) {
      const [ia, ib] = edgeIndices[s]
      const eh = Math.max(hotCur[ia], hotCur[ib])
      const b = s * 4
      edgeHotAttr.setX(b, eh)
      edgeHotAttr.setX(b + 1, eh)
      edgeHotAttr.setX(b + 2, eh)
      edgeHotAttr.setX(b + 3, eh)
    }
    edgeHotAttr.needsUpdate = true

    const hasPointer = pointerTarget.x < 8 && !coarse && !reduced && dt > 0
    if (hasPointer) {
      if (pointerCur.x > 8) {
        pointerCur.x = pointerTarget.x
        pointerCur.y = pointerTarget.y
      }
      const e = 1 - Math.exp(-CONFIG.parallax.damping * dt)
      pointerCur.x += (pointerTarget.x - pointerCur.x) * e
      pointerCur.y += (pointerTarget.y - pointerCur.y) * e
    }

    const scrollFade = 1 - heroProgress * 0.72
    camera.position.x = hasPointer ? pointerCur.x * CONFIG.parallax.camera : 0
    camera.position.y = hasPointer ? -pointerCur.y * CONFIG.parallax.camera : 0
    camera.position.z = baseCamZ + heroProgress * 1.4
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()

    projectPointerToPlate(hasPointer, dt)

    // Balance dial gently responds to pointer horizontal weight & drag yaw
    const tiltTarget = reduced
      ? 0
      : clampN(
          (pointerLocalCur.x < 20 ? pointerLocalCur.x * 0.055 : 0) + drag.yaw * 0.22 + Math.sin(time * 0.28) * 0.025,
          -0.28,
          0.28,
        )
    tiltCur += (tiltTarget - tiltCur) * (dt > 0 ? 1 - Math.exp(-3.5 * dt) : 1)

    // Update Stage 0 shaders
    astroMat.uniforms.uTime.value = time
    astroMat.uniforms.uReveal.value = reduced ? 1 : sstep(0, CONFIG.reveal.astroSec, time)
    astroMat.uniforms.uTheme.value = themeCur
    astroMat.uniforms.uDepth.value = depthCur
    astroMat.uniforms.uScrollFade.value = scrollFade
    astroMat.uniforms.uTilt.value = tiltCur
    astroMat.uniforms.uWorldPerPx.value = (2 * camera.position.z * Math.tan(fovHalfRad)) / Math.max(1, surfaceH)

    starMat.uniforms.uTime.value = time
    starMat.uniforms.uReveal.value = revealCurve(time)
    starMat.uniforms.uDepth.value = depthCur
    starMat.uniforms.uTheme.value = themeCur
    starMat.uniforms.uTwinkle.value = reduced || heroProgress > 0.4 ? 0 : 1
    starMat.uniforms.uPointerNDC.value.set(hasPointer ? pointerCur.x : 9, hasPointer ? pointerCur.y : 9)
    starMat.uniforms.uExposure.value = CONFIG.stars.exposure * scrollFade

    lineMat.uniforms.uTime.value = time
    lineMat.uniforms.uTrace.value = traceCurve(time)
    lineMat.uniforms.uDepth.value = depthCur
    lineMat.uniforms.uTheme.value = themeCur
    lineMat.uniforms.uScrollFade.value = scrollFade
    lineMat.uniforms.uPulseEnabled.value = pulseSeg >= 0 && !reduced ? 1 : 0
    lineMat.uniforms.uPulse.value.set(pulseSeg, pulseHead(time))

    tetherMat.uniforms.uDepth.value = depthCur
    tetherMat.uniforms.uTheme.value = themeCur
    tetherMat.uniforms.uScrollFade.value = scrollFade

    fieldMat.uniforms.uTime.value = time
    fieldMat.uniforms.uReveal.value = reduced ? 1 : clamp01((time - CONFIG.reveal.fieldDelay) / CONFIG.reveal.fieldSec)
    fieldMat.uniforms.uTheme.value = themeCur
    fieldMat.uniforms.uScrollFade.value = scrollFade
    fieldMat.uniforms.uTwinkle.value = reduced || heroProgress > 0.4 ? 0 : 1

    // Step & update Stage 1 GPGPU Geodesic Filament Stream
    if (streamMat) {
      if (gpuSim && !reduced && dt > 0) {
        simTickCounter++
        if (simTickCounter % simFrameSkip === 0) {
          gpuSim.stepSim(Math.min(dt * simFrameSkip, 0.033))
          streamMat.uniforms.uPosTex.value = gpuSim.posRT[gpuSim.ping].texture
          streamMat.uniforms.uVelTex.value = gpuSim.velRT[gpuSim.ping].texture
        }
      }
      streamMat.uniforms.uTime.value = time
      streamMat.uniforms.uDepth.value = depthCur
      streamMat.uniforms.uTheme.value = themeCur
      streamMat.uniforms.uScrollFade.value = scrollFade
      streamMat.uniforms.uReveal.value = reduced ? 1 : sstep(0, CONFIG.sim.fadeInSec, time - streamBootTime)
    }

    updateOverlay()
    renderer.render(scene, camera)
  }

  const canRunLoop = () => !destroyed && !reduced && heroVisible && !docHidden && !contextLost

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    prevNow = 0
  }

  const tick = () => {
    raf = 0
    if (!canRunLoop()) return
    raf = requestAnimationFrame(tick)

    const now = performance.now()
    const dt = prevNow ? Math.min((now - prevNow) / 1000, 0.05) : 0.016
    prevNow = now

    // Adaptive quality governor: steps down DPR, then particle count / sim cadence / caustic detail
    if (govState === "warmup") {
      govCount++
      if (govCount >= CONFIG.quality.warmupFrames) {
        govState = "measure"
        govCount = 0
        emaFrameMs = 16
      }
    } else {
      if (dt > 0) emaFrameMs += (dt * 1000 - emaFrameMs) * 0.06
      govCount++
      if (govCount >= CONFIG.quality.sampleFrames && now - lastGovChange > CONFIG.quality.recheckMs) {
        govCount = 0
        if (emaFrameMs > CONFIG.quality.highFrameMs) {
          if (dprState.value > 1) {
            dprState.value = Math.max(1, dprState.value - CONFIG.quality.dprStep)
            renderer.setPixelRatio(dprState.value)
            applySize()
          } else if (qualityLevel > 0) {
            qualityLevel--
            applyQualityTier()
          }
          lastGovChange = now
        } else if (emaFrameMs < CONFIG.quality.lowFrameMs && qualityLevel < 3) {
          qualityLevel++
          applyQualityTier()
          lastGovChange = now
        }
      }
    }

    updatePulse()
    step(dt)
  }

  const ensureLoop = () => {
    if (!canRunLoop() || raf) return
    prevNow = 0
    raf = requestAnimationFrame(tick)
  }

  const applyMotionMode = () => {
    depthBtn.hidden = reduced
    updateCursor(false)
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
      themeCur = themeTarget
      if (streamMat) streamMat.uniforms.uUseGpu.value = 0
      step(0)
    } else {
      if (streamMat && gpuSim) streamMat.uniforms.uUseGpu.value = 1
      ensureLoop()
    }
  }

  // Observers & listeners (managed via AbortController for leak-free cleanup)
  const ac = new AbortController()
  const { signal } = ac

  let resizeQueued = false
  const resizeObserver = new ResizeObserver(() => {
    if (resizeQueued || destroyed) return
    resizeQueued = true
    requestAnimationFrame(() => {
      resizeQueued = false
      if (destroyed) return
      applySize()
      readRect()
    })
  })
  resizeObserver.observe(heroEl)
  resizeObserver.observe(host)

  const io = new IntersectionObserver(
    entries => {
      heroVisible = entries[0]?.isIntersecting ?? true
      if (heroVisible) ensureLoop()
      else stopLoop()
    },
    { threshold: 0 },
  )
  io.observe(heroEl)

  const themeObs = new MutationObserver(() => applyTheme())
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })

  document.addEventListener(
    "visibilitychange",
    () => {
      docHidden = document.visibilityState === "hidden"
      if (docHidden) stopLoop()
      else ensureLoop()
    },
    { signal },
  )
  reduceMql.addEventListener(
    "change",
    () => {
      reduced = reduceMql.matches
      applyMotionMode()
    },
    { signal },
  )

  window.addEventListener("scroll", onScroll, { passive: true, signal })
  window.addEventListener("pointermove", onPointerMove, { passive: true, signal })
  window.addEventListener("blur", onDragUp, { signal })
  window.addEventListener("pointerup", onDragUp, { signal })
  window.addEventListener("pointercancel", onDragUp, { signal })
  host.addEventListener("pointerdown", onPointerDown, { signal })
  host.addEventListener("pointermove", onDragMove, { signal })
  heroEl.addEventListener("pointerleave", onPointerLeave, { signal })

  for (const b of starBtns) {
    b.el.addEventListener(
      "click",
      () => {
        if (drag.justDragged) {
          drag.justDragged = false
          return
        }
        opts.onSelect?.(b.id)
      },
      { signal },
    )
    b.el.addEventListener(
      "pointerenter",
      () => {
        hoverFlag[b.idx] = 1
        refreshHot(b.idx)
      },
      { signal },
    )
    b.el.addEventListener(
      "pointerleave",
      () => {
        hoverFlag[b.idx] = 0
        refreshHot(b.idx)
      },
      { signal },
    )
    b.el.addEventListener(
      "focus",
      () => {
        focusFlag[b.idx] = b.el.matches(":focus-visible") ? 1 : 0
        refreshHot(b.idx)
      },
      { signal },
    )
    b.el.addEventListener(
      "blur",
      () => {
        focusFlag[b.idx] = 0
        refreshHot(b.idx)
      },
      { signal },
    )
    b.el.addEventListener("pointerdown", onPointerDown, { signal })
    b.el.addEventListener("pointermove", onDragMove, { signal })
  }
  depthBtn.addEventListener("click", () => setSide(!holdSide), { signal })

  canvas.addEventListener(
    "webglcontextlost",
    e => {
      e.preventDefault()
      contextLost = true
      stopLoop()
    },
    { signal },
  )
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      contextLost = false
      // Re-allocate & re-seed GPGPU ping-pong render targets after context loss
      if (gpuSim && streamMat) {
        const { simSize, texType } = gpuSim
        gpuSim.dispose()
        gpuSim = initGpuSim(simSize, texType)
        streamMat.uniforms.uPosTex.value = gpuSim.posRT[gpuSim.ping].texture
        streamMat.uniforms.uVelTex.value = gpuSim.velRT[gpuSim.ping].texture
      }
      applySize()
      applyTheme()
      if (reduced) step(0)
      else ensureLoop()
    },
    { signal },
  )

  // Fast Frame-1 Boot: render Stage 0 immediately, then schedule Stage 1 GPGPU simulation
  readRect()
  applySize()
  applyTheme()
  step(0)
  applyMotionMode()

  bootTimer = window.setTimeout(() => {
    bootTimer = null
    bootStreamStage()
  }, CONFIG.sim.bootDelayMs)

  const destroy = () => {
    destroyed = true
    if (active && active.host === host) active = null
    if (bootTimer !== null) {
      window.clearTimeout(bootTimer)
      bootTimer = null
    }
    stopLoop()
    ac.abort()
    resizeObserver.disconnect()
    io.disconnect()
    themeObs.disconnect()

    if (gpuSim) {
      gpuSim.dispose()
      gpuSim = null
    }
    for (const g of geometries) g.dispose()
    for (const m of materials) m.dispose()
    for (const t of textures) t.dispose()
    renderer.dispose()

    canvas.remove()
    overlay.remove()
    heroEl.style.removeProperty("isolation")
    host.style.removeProperty("cursor")
    host.style.removeProperty("touch-action")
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
