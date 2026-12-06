;(function(){
/* Creative Moroccan Moucharabieh Glitch — Signature-Safe Aside Edition.
 *
 * Instead of ripping barcode combs through the middle of the painting, each
 * exhibit's digital fracture is pushed ASIDE to the outer corner/flank of the
 * frame moulding and surrounding mihrab plaster recess, with an ironclad
 * sanctuary mask protecting the canvas and every Moroccan signature.
 *
 * Where the fracture blooms aside from the art, the frame and tadelakt wall
 * dissolve into a true mathematical Moroccan moucharabieh lattice — interlaced
 * eight-pointed khatam stars and sebka lozenges separated by carved ribs —
 * revealing a glowing zellige-star bitmap matrix and neon strapwork rims in
 * each project's own accent colour. */
'use strict';

const MAX = 8;
const NEON = 1;
const COVER = 2.65;

const LUM = [0.299, 0.587, 0.114];
const lumOf = c => c[0] * LUM[0] + c[1] * LUM[1] + c[2] * LUM[2];
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const NEUTRAL = {
  tint: [1, 0.96, 0.88],
  bleed: [0.34, 0.28, 0.52],
  rimA: [1.45, 0.85, 0.25],
  rimB: [0.25, 0.55, 1.35]
};
const AT = {
  tint: 0.82,
  bleed: lumOf(NEUTRAL.bleed),
  rimA: lumOf(NEUTRAL.rimA),
  rimB: lumOf(NEUTRAL.rimB)
};
const PEAK = 1.38;

function scaleTo(c, target) {
  const k = Math.min(target / Math.max(lumOf(c), 1e-4),
                     PEAK / Math.max(c[0], c[1], c[2], 1e-4));
  return [c[0] * k, c[1] * k, c[2] * k];
}

function palette(hex) {
  if (hex === undefined) return NEUTRAL;
  const c = new THREE.Color().setRGB(
    s2l(((hex >> 16) & 255) / 255),
    s2l(((hex >> 8) & 255) / 255),
    s2l((hex & 255) / 255),
    THREE.LinearSRGBColorSpace
  );
  const own = [c.r, c.g, c.b];
  return {
    tint: scaleTo(own, AT.tint),
    bleed: scaleTo(own, AT.bleed),
    rimA: scaleTo(own, AT.rimA),
    rimB: scaleTo(own, AT.rimB)
  };
}

const v3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const rnd = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

/* ------------------------------------------- Moucharabieh star-lattice SDF */

const CHUNK = `
#define TAU 6.2831853
#define MPI 3.14159265

uniform mat4 uTearM[${MAX}];     /* world -> picture plane, in metres */
uniform vec2 uTearP[${MAX}];     /* cluster radius R, structure seed */
uniform vec2 uTearC[${MAX}];     /* aside cluster centre, in picture coords */
uniform vec2 uTearSafe[${MAX}];  /* half-size (hw, hh) of protected artwork */
uniform int uTearCount;
uniform float uCut;

float mHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

/* Signed distance to a regular 8-pointed Moroccan khatam star (two crossed
   squares rotated 45 deg), negative inside the star aperture. */
float sdKhatam8(vec2 p, float r) {
  vec2 a = abs(p) - vec2(r);
  float sq1 = max(a.x, a.y);
  vec2 pr = vec2(p.x + p.y, p.y - p.x) * 0.70710678;
  vec2 b = abs(pr) - vec2(r);
  float sq2 = max(b.x, b.y);
  return min(sq1, sq2);
}

/* Signed distance to a stepped sebka lozenge at cell corners. */
float sdLozenge(vec2 p, float r) {
  vec2 q = abs(p);
  return (q.x + q.y) * 0.70710678 - r;
}

/* Protected sanctuary over the canvas so the artwork & Moroccan signature
   remain 100% untouched. Only the outermost 7% corner tip may ever be kissed,
   while the main cluster blooms across the frame moulding and mihrab wall. */
float sanctuaryGuard(vec2 qPic, vec2 safeHalf) {
  vec2 n = abs(qPic) / max(vec2(0.05), safeHalf);
  /* superellipse covering 94% of the canvas width & height */
  float d = pow(n.x, 3.2) + pow(n.y, 3.2);
  return d < 0.88 ? 1.0 : 0.0;
}

/* Procedural Moucharabieh cluster field centered at uTearC (off to the side):
   tiles space into carved khatam stars & corner lozenges, gated by an organic
   stepped cluster envelope that shifts peripheral cells on each beat uCut. */
float tearField(vec2 dLocal, vec2 qPic, float R, float st, vec2 safeHalf) {
  /* Never cut inside the artwork's protected signature sanctuary */
  if (sanctuaryGuard(qPic, safeHalf) > 0.5) return 1.0;

  /* Tile pitch ~8.2 cm so each star reads crisply as carved mashrabiya */
  float pitch = clamp(R * 0.21, 0.068, 0.105);
  /* Slight 45-deg Andalusian axis option per work */
  float ang = floor(mHash(vec2(st, 3.7)) * 2.0) * (MPI * 0.25);
  float ca = cos(ang), sa = sin(ang);
  vec2 gPos = mat2(ca, -sa, sa, ca) * dLocal;

  vec2 cellId = floor(gPos / pitch + 0.5);
  vec2 local = gPos - cellId * pitch;

  /* Envelope shaped as an asymmetric diagonal cascade hugging the frame flank */
  vec2 skew = vec2(dLocal.x * 0.82, dLocal.y * 0.62);
  float distN = length(skew) / max(0.08, R);
  float cellRnd = mHash(cellId + vec2(st * 11.3, st * 5.7));
  float beatRnd = mHash(cellId * 1.7 + vec2(uCut * 7.13 + st, uCut * 3.91));

  /* Core cells near the frame edge stay active; outer peripheral stars breathe on beat */
  float reach = 1.05 - 0.52 * cellRnd + 0.20 * step(0.58, beatRnd);
  if (distN > reach) return 0.25;

  /* Alternate full khatam stars with ring-stars (keeping a solid rosette core!) */
  float starR = pitch * (0.29 + 0.06 * step(0.45, cellRnd));
  float dStar = sdKhatam8(local, starR);
  if (cellRnd > 0.52) {
    /* Carved inner rosette island so it reads as intricate lattice, not a blank hole */
    float innerCore = sdKhatam8(local, starR * 0.44);
    dStar = max(dStar, -innerCore);
  }

  /* Corner sebka diamond satellites between 4 neighbouring stars */
  vec2 cornerId = floor(gPos / pitch);
  vec2 cornerLocal = gPos - (cornerId + 0.5) * pitch;
  float cRnd = mHash(cornerId + vec2(19.1 + st, 41.7));
  float cDist = length(((cornerId + 0.5) * pitch)) / max(0.08, R);
  float dCorner = 1.0;
  if (cDist < reach * 0.92 && cRnd > 0.32) {
    dCorner = sdLozenge(cornerLocal, pitch * 0.155);
  }

  return min(dStar, dCorner);
}
`;

const CUT = `
void tearCut(vec3 wp) {
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uTearCount) break;
    vec3 q = (uTearM[i] * vec4(wp, 1.0)).xyz;
    if (q.z < -0.62 || q.z > 0.42) continue;
    vec2 d = q.xy - uTearC[i];
    if (length(d) > uTearP[i].x * ${COVER}) continue;
    if (tearField(d, q.xy, uTearP[i].x, uTearP[i].y, uTearSafe[i]) < 0.0) discard;
  }
}
`;

const uniforms = {
  uTearM: { value: Array.from({ length: MAX }, () => new THREE.Matrix4()) },
  uTearP: { value: Array.from({ length: MAX }, () => new THREE.Vector2(0, 0)) },
  uTearC: { value: Array.from({ length: MAX }, () => new THREE.Vector2(0, 0)) },
  uTearSafe: { value: Array.from({ length: MAX }, () => new THREE.Vector2(1, 1)) },
  uTearCount: { value: 0 },
  uCut: { value: 0 }
};

const base = [];
const fringes = [];
const ghosts = [];

function radius(e) {
  return (e.w + e.h) * 0.165;
}
function seed(e) { return ((e.seed || 1) % 997) * 0.137; }

/* Place each work's moucharabieh glitch ASIDE on an outer corner/flank of the
   frame & adjacent mihrab wall, away from the caption card and away from the art! */
function asideOffset(e, idx) {
  /* Alternate upper-outer and lower-outer corners so every stop feels curated */
  const sx = (idx % 2 === 0) ? -1 : 1;
  const sy = (idx % 3 === 0) ? 1 : -1;
  return {
    cx: sx * (e.w * 0.56 + 0.14),
    cy: sy * (e.h * 0.38 + 0.06)
  };
}

function register(group, e) {
  const i = uniforms.uTearCount.value;
  if (i >= MAX) return;
  group.updateWorldMatrix(true, false);
  const m = new THREE.Matrix4().copy(group.matrixWorld).invert();
  uniforms.uTearM.value[i].copy(m);
  const r = radius(e), sd = seed(e);
  const pos = e._asidePos || asideOffset(e, i);
  uniforms.uTearP.value[i].set(r, sd);
  uniforms.uTearC.value[i].set(pos.cx, pos.cy);
  uniforms.uTearSafe.value[i].set(e.w * 0.485, e.h * 0.485);
  base[i] = { r, sd, cx: pos.cx, cy: pos.cy };
  fringes[i] = e._fringe;
  ghosts[i] = e._ghost;
  uniforms.uTearCount.value = i + 1;
}

/* ------------------------------------------------- patching scene materials */

const patched = new WeakSet();

function patch(mat) {
  if (!mat || patched.has(mat)) return mat;
  patched.add(mat);
  mat.customProgramCacheKey = () => 'moucharabieh_aside';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec3 vTearW;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      'vTearW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#include <project_vertex>');
    shader.fragmentShader = 'varying vec3 vTearW;\n' + CHUNK + CUT +
      shader.fragmentShader.replace('#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n\ttearCut( vTearW );');
  };
  mat.needsUpdate = true;
  return mat;
}

/* --------------------------------------- Zellige / Moucharabieh ghost plate */

function moucharabiehGhostTexture(seedVal) {
  const S = 512;
  const out = document.createElement('canvas');
  out.width = out.height = S;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, S, S);

  /* Intricate luminous geometric star-and-strapwork matrix revealed inside the
     carved moucharabieh apertures beside the frame */
  const N = 12, cell = S / N;
  for (let iy = 0; iy <= N; iy++) {
    for (let ix = 0; ix <= N; ix++) {
      const cx = ix * cell, cy = iy * cell;
      const h = rnd(ix * 17.3 + iy * 31.7 + seedVal);
      ctx.strokeStyle = h > 0.35 ? '#ebe5d8' : '#7a756c';
      ctx.lineWidth = 1.8;
      for (const rot of [0, Math.PI / 4]) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = rot + k * Math.PI / 2 + Math.PI / 4;
          const rr = cell * 0.44;
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      if (h > 0.48) {
        ctx.fillStyle = '#f2ede2';
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(out);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const FLAT_VERT = 'varying vec2 vUv; void main(){ vUv = uv;' +
  ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';

const GHOST_FRAG = CHUNK + `
uniform sampler2D uMap;
uniform vec2 uSize;
uniform float uR;
uniform float uSeed;
uniform vec2 uC;
uniform vec2 uSafe;
uniform float uNeon;
uniform float uShift;
uniform vec3 uTint;
uniform vec3 uBleed;
varying vec2 vUv;

void main() {
  vec2 qPic = (vUv - 0.5) * uSize;
  vec2 dLocal = qPic - uC;
  if (length(dLocal) > uR * ${COVER}) discard;
  /* Strictly confine the dark void & glowing zellige-star matrix to the carved
     moucharabieh star apertures themselves so no rectangle ever shows on the wall! */
  float d = tearField(dLocal, qPic, uR, uSeed, uSafe);
  if (d > 0.0) discard;

  vec2 uv = vUv + vec2(uShift * 0.015, -uShift * 0.010);
  float c = texture2D(uMap, uv).r;
  float c2 = texture2D(uMap, uv + vec2(0.005, 0.004)).r;
  vec3 col = vec3(0.012, 0.010, 0.014) + (c * uTint + max(0.0, c2 - c) * uBleed * 1.6) * uNeon;
  gl_FragColor = vec4(col, 1.0);
}`;

function bitmapMesh(e, spanW, spanH) {
  const o = e.glitch || {};
  const pal = palette(o.hue || (e.work && e.work.accent));
  const tex = moucharabiehGhostTexture(e.seed || 1);
  const pos = e._asidePos;
  const mat = new THREE.ShaderMaterial({
    vertexShader: FLAT_VERT,
    fragmentShader: GHOST_FRAG,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: tex },
      uSize: { value: new THREE.Vector2(spanW, spanH) },
      uTearM: uniforms.uTearM,
      uTearP: uniforms.uTearP,
      uTearC: uniforms.uTearC,
      uTearSafe: uniforms.uTearSafe,
      uTearCount: uniforms.uTearCount,
      uCut: uniforms.uCut,
      uR: { value: radius(e) },
      uSeed: { value: seed(e) },
      uC: { value: new THREE.Vector2(pos.cx, pos.cy) },
      uSafe: { value: new THREE.Vector2(e.w * 0.485, e.h * 0.485) },
      uTint: { value: v3(pal.tint) },
      uBleed: { value: v3(pal.bleed) },
      uNeon: { value: 1.05 },
      uShift: { value: 0 }
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(spanW, spanH), mat);
  /* Sits 2 cm behind the picture plane inside the carved star holes */
  m.position.z = -0.02;
  e._ghost = mat;
  return m;
}

function voidMesh(spanW, spanH, z) {
  /* Deep void backing behind the entire wall thickness so looking steeply into
     a carved star hole never sees across into void sky */
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(spanW + 0.4, spanH + 0.4),
    new THREE.MeshBasicMaterial({ color: 0x050406 })
  );
  m.position.z = z;
  return m;
}

/* ------------------------------------------- Neon Moucharabieh strapwork rim */

const FRINGE_FRAG = CHUNK + `
uniform vec2 uSize;
uniform float uR;
uniform float uSeed;
uniform vec2 uC;
uniform vec2 uSafe;
uniform float uGain;
uniform float uJit;
uniform vec3 uRimA;
uniform vec3 uRimB;
varying vec2 vUv;

void main() {
  vec2 qPic = (vUv - 0.5) * uSize;
  vec2 dLocal = qPic - uC;
  if (length(dLocal) > uR * ${COVER}) discard;
  if (sanctuaryGuard(qPic, uSafe) > 0.5) discard;

  float d = tearField(dLocal, qPic, uR, uSeed, uSafe);
  /* Trace both lips of every carved khatam star with a fine glowing strapwork hairline,
     plus a faint holographic star-web aura slightly further out along the wall! */
  float w = 0.0055 * (1.0 + 0.25 * uJit);
  float innerRim = exp(-pow(abs(d + w * 0.5) / w, 2.0));
  float outerHalo = exp(-pow(abs(d - w * 1.4) / (w * 1.9), 2.0)) * 0.42;
  vec3 col = (uRimA * innerRim + uRimB * outerHalo) * 0.72 * uGain;
  if (max(col.r, max(col.g, col.b)) < 0.004) discard;
  gl_FragColor = vec4(col, 1.0);
}`;

function fringeMesh(e, spanW, spanH, z) {
  const g = e.glitch || {};
  const pal = palette(g.hue || (e.work && e.work.accent));
  const pos = e._asidePos;
  const mat = new THREE.ShaderMaterial({
    vertexShader: FLAT_VERT,
    fragmentShader: FRINGE_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: {
      uSize: { value: new THREE.Vector2(spanW, spanH) },
      uTearM: uniforms.uTearM,
      uTearP: uniforms.uTearP,
      uTearC: uniforms.uTearC,
      uTearSafe: uniforms.uTearSafe,
      uTearCount: uniforms.uTearCount,
      uCut: uniforms.uCut,
      uR: { value: radius(e) },
      uSeed: { value: seed(e) },
      uC: { value: new THREE.Vector2(pos.cx, pos.cy) },
      uSafe: { value: new THREE.Vector2(e.w * 0.485, e.h * 0.485) },
      uGain: { value: 1 },
      uJit: { value: 0 },
      uRimA: { value: v3(pal.rimA) },
      uRimB: { value: v3(pal.rimB) }
    }
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(spanW, spanH), mat);
  mesh.position.z = z;
  mesh.renderOrder = 3;
  return mesh;
}

let _buildIdx = 0;
function build(group, e, srcCanvas, opts) {
  e._asidePos = asideOffset(e, _buildIdx++);
  const reach = radius(e) * COVER;
  const spanW = e.w + 2 * (Math.abs(e._asidePos.cx) + reach - e.w * 0.5) + 0.5;
  const spanH = e.h + 2 * (Math.abs(e._asidePos.cy) + reach - e.h * 0.5) + 0.5;

  e._void = voidMesh(spanW, spanH, (opts && opts.voidZ) || -0.5);
  group.add(e._void);
  e._ghostMesh = bitmapMesh(e, spanW, spanH);
  group.add(e._ghostMesh);

  e._fringe = null;
  e._fringeMesh = null;
  if (NEON) {
    /* Seated flush with the wall/frame plane so glowing khatam rims trace the cut */
    const f = fringeMesh(e, spanW, spanH, 0.045);
    group.add(f);
    e._fringe = f.material;
    e._fringeMesh = f;
  }
}

const STEP = 3.8;
const POP = 0.16;

function tick(t, frozen) {
  const step = frozen ? 0 : Math.floor(t / STEP);
  const into = frozen ? POP : (t % STEP);
  const pop = Math.max(0, 1 - into / POP);
  const r = rnd(step * 91.7);
  const gain = 1 + pop * (0.14 + 0.22 * r);
  const jit = pop * 0.6 * (r - 0.5);

  uniforms.uCut.value = frozen ? 0 : step % 7;
  for (let i = 0; i < base.length; i++) {
    const b = base[i], P = uniforms.uTearP.value[i], C = uniforms.uTearC.value[i];
    if (frozen) {
      P.set(b.r, b.sd);
      C.set(b.cx, b.cy);
    } else {
      P.set(b.r * (0.94 + 0.08 * rnd(step * 5.3 + i * 17.9)), b.sd);
      /* gentle stepped drift along the frame margin, never encroaching on the art */
      const shiftY = ((step % 5) - 2) * 0.028;
      C.set(b.cx, b.cy + shiftY);
    }
    const u = fringes[i] && fringes[i].uniforms;
    if (u) {
      u.uGain.value = gain;
      u.uJit.value = jit;
      u.uC.value.copy(C);
    }
    const gh = ghosts[i] && ghosts[i].uniforms;
    if (gh) {
      gh.uShift.value = frozen ? 0 : (step % 4) + pop * 0.8;
      if (gh.uC) gh.uC.value.copy(C);
    }
  }
}

window.Glitch = { register, patch, build, bitmapTexture: moucharabiehGhostTexture, palette, tick, uniforms };

})();
