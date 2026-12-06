;(function(){
/* Gallery architecture, ornament and framed-painting assembly — the riad
   hang. Everything is real geometry: horseshoe portals, recessed mihrab
   niches, mitred multi-band frames with strapwork relief, stretched canvas
   planes, brass picture lights, zellige floors, a carved-cedar dome. */
'use strict';

const ROOM = {
  halfW: 8,        // side walls at x = ±8
  height: 7.4,
  zFront: 24,      // entrance wall
  zBack: -30,      // far wall
  /* slots 0-6 run deep to the far end, 7-11 hang the front half of the room */
  panelZs: [-4, -8, -12, -16, -20, -24, -28, 0, 4, 8, 12, 16],
  panelW: 2.7,
  panelH: 3.3,
  panelCY: 2.05,   // panel centre height
  wallX: 7.85      // recessed painting surface plane
};

const CLERESTORY = { w: 1.54, h: 0.94, cy: 5.96, frontCy: 6.46, frontH: 0.78 };

/* the plaster each recess is finished with, handed out so the corruption can
   cut through it: one material per panel, built as the panels are */
const panelBacks = [];

/* ------------------------------------------------------------- texture util */

function canvasTexture(canvas, opts) {
  opts = opts || {};
  const t = new THREE.CanvasTexture(canvas);
  /* r160 throws inside ColorManagement.getPrimaries if colorSpace is undefined;
     non-colour maps must get an explicit linear space. */
  t.colorSpace = opts.data ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = opts.wrap || THREE.ClampToEdgeWrapping;
  if (opts.repeat) { t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = opts.anisotropy || 1;
  return t;
}

function noiseCanvas(W, H, base, amp, rnd, blobs) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const v = base + (rnd() - 0.5) * amp;
    const b = Math.max(0, Math.min(255, v * 255));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = b;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (blobs) {
    for (let i = 0; i < blobs; i++) {
      const x = rnd() * W, y = rnd() * H, r = W * (0.03 + rnd() * 0.18);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const up = rnd() > 0.45;
      g.addColorStop(0, up ? 'rgba(255,255,255,.30)' : 'rgba(0,0,0,.26)');
      g.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  return c;
}

/* Geometric strapwork relief — interlaced eight-point stars over a running
   diamond lattice, the carved-plaster vocabulary that replaces the acanthus.
   Same height-map contract as before: light stands proud, dark is cut away. */
function strapReliefCanvas(periodPx, H, seed) {
  const W = periodPx * 8;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const rnd = Art.mulberry32(seed);
  ctx.fillStyle = '#7a7a7a'; ctx.fillRect(0, 0, W, H);
  const star = (cx, cy, r) => {
    for (const rot of [0, Math.PI / 4]) {
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = rot + k * Math.PI / 2 + Math.PI / 4;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = '#565656'; ctx.lineWidth = H * 0.10; ctx.stroke();
      ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = H * 0.05; ctx.stroke();
    }
  };
  for (let k = 0; k < 8; k++) star((k + 0.5) * periodPx, H * 0.5, periodPx * 0.30);
  /* the lattice runs edge to edge and ties the stars into one band */
  for (const dir of [1, -1]) {
    for (let x = -H; x < W + H; x += periodPx * 0.5) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + dir * H, H);
      ctx.strokeStyle = '#5e5e5e'; ctx.lineWidth = H * 0.07; ctx.stroke();
      ctx.strokeStyle = '#dcdcdc'; ctx.lineWidth = H * 0.035; ctx.stroke();
    }
  }
  /* beads along the sight edge, flat fillets top and bottom */
  for (let x = periodPx * 0.5; x < W; x += periodPx) {
    const g = ctx.createRadialGradient(x, H * 0.1, 0, x, H * 0.1, H * 0.09);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#9a9a9a'); g.addColorStop(1, '#6f6f6f');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, H * 0.1, H * 0.09, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#d2d2d2'; ctx.fillRect(0, 0, W, H * 0.04);
  ctx.fillStyle = '#8e8e8e'; ctx.fillRect(0, H * 0.955, W, H * 0.045);
  return c;
}

/* Fassi zellige: eight-pointed stars set in a dark lattice over clay. Cut in
   four tones of the same pit — slate, stone, graphite, bone — so the floor
   reads as carved inlay rather than a spill of paint. Built as a 2x2 block of
   panels so the grout grid reads at walking scale. */
function zelligeCanvases(seed, rnd) {
  const S = 1024, half = S / 2;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const cols = ['#4f5a5e', '#6b6558', '#3a3833', '#c3baa4'];
  ctx.fillStyle = '#171512'; ctx.fillRect(0, 0, S, S);
  for (let pi = 0; pi < 4; pi++) {
    const x0 = (pi % 2) * half, y0 = (pi >> 1) * half;
    ctx.fillStyle = '#c2bfb6';
    ctx.fillRect(x0 + 5, y0 + 5, half - 10, half - 10);
    const n = 3, cell = (half - 10) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const cx = x0 + 5 + (i + 0.5) * cell, cy = y0 + 5 + (j + 0.5) * cell;
      const col = cols[(i + j + pi) % 4];
      for (const rot of [0, Math.PI / 4]) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = rot + k * Math.PI / 2 + Math.PI / 4;
          const x = cx + Math.cos(a) * cell * 0.47, y = cy + Math.sin(a) * cell * 0.47;
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = '#171512'; ctx.lineWidth = cell * 0.045; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, cy, cell * 0.08, 0, 7);
      ctx.fillStyle = '#d8d5cf'; ctx.fill();
    }
    /* tonal wear so no panel is flat */
    for (let i = 0; i < 14; i++) {
      const x = x0 + rnd() * half, y = y0 + rnd() * half, r = half * (0.05 + rnd() * 0.12);
      const bg = ctx.createRadialGradient(x, y, 0, x, y, r);
      bg.addColorStop(0, rnd() > 0.5 ? 'rgba(255,248,230,.10)' : 'rgba(20,16,10,.12)');
      bg.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = bg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 0.14;
  ctx.drawImage(noiseCanvas(512, 512, 0.5, 0.7, rnd, 0), 0, 0, S, S);
  ctx.globalAlpha = 1;
  /* grout lines make the panel grid (2x2 panels per texture repeat) */
  ctx.strokeStyle = 'rgba(28,24,18,.6)'; ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, S / 2, S / 2);
  ctx.strokeRect(S / 2, 0, S / 2, S / 2);
  ctx.strokeRect(0, S / 2, S / 2, S / 2);
  ctx.strokeRect(S / 2, S / 2, S / 2, S / 2);

  const rough = noiseCanvas(512, 512, 0.22, 0.28, rnd, 60);
  const rctx = rough.getContext('2d');
  rctx.globalCompositeOperation = 'source-over';
  rctx.fillStyle = 'rgba(255,255,255,.34)';
  /* hand-polished glaze on the star faces, matt along the grout */
  rctx.fillRect(0, 0, S, S);
  rctx.globalCompositeOperation = 'multiply';
  rctx.drawImage(c, 0, 0, 512, 512);
  return { color: c, rough: rough };
}

/* Tadelakt with a picture-light wash and a carved niche, baked into the
   recess. */
function panelBackCanvas(wPx, hPx, seed) {
  const c = document.createElement('canvas');
  c.width = wPx; c.height = hPx;
  const ctx = c.getContext('2d');
  const rnd = Art.mulberry32(seed);
  const g = ctx.createLinearGradient(0, 0, 0, hPx);
  g.addColorStop(0, '#f1efe8'); g.addColorStop(0.35, '#e6e3db'); g.addColorStop(1, '#cdc9c0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, wPx, hPx);
  /* light pool from the fixture above */
  ctx.globalCompositeOperation = 'lighter';
  const cx = wPx * 0.5, cy = -hPx * 0.06, r = wPx * 0.95;
  const pg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  pg.addColorStop(0, 'rgba(255,226,170,.42)');
  pg.addColorStop(0.45, 'rgba(255,214,158,.14)');
  pg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pg; ctx.fillRect(0, 0, wPx, hPx);
  ctx.globalCompositeOperation = 'source-over';
  /* Shadow cast by the frame. The recess still has to sit in the wall, so the
     drop stays — but at half the depth it used to be. Read at walking distance
     the old bands were the single largest contributor to "the walls are dirty":
     a multiply at 0.46 grey, tiled once per panel, twenty-four times in the
     room. Baked shadow is only allowed to say *which way the light comes
     from*. */
  ctx.globalCompositeOperation = 'multiply';
  const fw = wPx * 0.62, fh = hPx * 0.78;
  const fx = (wPx - fw) / 2, fy = (hPx - fh) / 2;
  const sg = ctx.createLinearGradient(0, fy, 0, fy + hPx * 0.2);
  sg.addColorStop(0, 'rgba(255,255,255,1)'); sg.addColorStop(1, 'rgba(216,206,190,1)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, fy, wPx, hPx * 0.2);
  /* soft drop under and to the right of the frame */
  const dg = ctx.createLinearGradient(fx + fw, 0, fx + fw + wPx * 0.12, 0);
  dg.addColorStop(0, 'rgba(176,164,144,1)'); dg.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.fillStyle = dg; ctx.fillRect(fx + fw, fy - hPx * 0.05, wPx * 0.12, fh + hPx * 0.15);
  const bg = ctx.createLinearGradient(0, fy + fh, 0, fy + fh + hPx * 0.14);
  bg.addColorStop(0, 'rgba(172,158,134,1)'); bg.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.fillStyle = bg; ctx.fillRect(fx - wPx * 0.06, fy + fh, fw + wPx * 0.12, hPx * 0.14);
  ctx.globalCompositeOperation = 'source-over';
  /* the niche: a horseshoe struck around the picture in the recess's own
     plaster — the same profile as the portals, so the room speaks one language
     at every scale. Canvas y runs down, so the arc is written flipped. */
  const aw = fw * 0.66, rr = aw * 1.08, th = Math.acos(aw / rr);
  const ncy = fy + fh * 0.4;
  ctx.beginPath();
  ctx.moveTo(cx - aw, fy + fh + hPx * 0.055);
  ctx.lineTo(cx - aw, ncy + rr * Math.sin(th));
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI + th - (Math.PI + 2 * th) * i / 40;
    ctx.lineTo(cx + rr * Math.cos(a), ncy - rr * Math.sin(a));
  }
  ctx.lineTo(cx + aw, fy + fh + hPx * 0.055);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,246,224,.07)';
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(126,104,68,.34)'; ctx.lineWidth = wPx * 0.014;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,214,.20)'; ctx.lineWidth = wPx * 0.005;
  ctx.stroke();
  /* plaster tooth */
  ctx.globalAlpha = 0.05;
  ctx.drawImage(noiseCanvas(256, 256, 0.5, 0.55, rnd, 0), 0, 0, wPx, hPx);
  ctx.globalAlpha = 1;
  return c;
}

function wallCanvas(seed, wPx, hPx, tone) {
  const c = document.createElement('canvas');
  c.width = wPx; c.height = hPx;
  const ctx = c.getContext('2d');
  const rnd = Art.mulberry32(seed);
  const g = ctx.createLinearGradient(0, 0, 0, hPx);
  g.addColorStop(0, tone[0]); g.addColorStop(0.55, tone[1]); g.addColorStop(1, tone[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, wPx, hPx);
  /* Plaster, not staining. The pass used to throw 22 blooms, half of them dark,
     tiled six times across the wall — which read as damp at the far end of the
     room. A clean wall gets a few soft lights, no darks, and a much fainter
     tooth; the gradient below is what carries the floor-to-cornice falloff. */
  for (let i = 0; i < 7; i++) {
    const x = rnd() * wPx, y = rnd() * hPx, r = wPx * (0.06 + rnd() * 0.14);
    const bg = ctx.createRadialGradient(x, y, 0, x, y, r);
    bg.addColorStop(0, 'rgba(255,252,244,.055)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = bg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 0.045;
  ctx.drawImage(noiseCanvas(384, 384, 0.5, 0.55, rnd, 0), 0, 0, wPx, hPx);
  ctx.globalAlpha = 1;
  return c;
}

/* ---------------------------------------------------------------- materials */

function buildMaterials(renderer, rnd) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const zellige = zelligeCanvases(1, rnd);
  const zelligeMap = canvasTexture(zellige.color, { repeat: [16 / 2.7, 54 / 2.7], anisotropy: maxAniso });
  zelligeMap.wrapS = zelligeMap.wrapT = THREE.RepeatWrapping;
  const zelligeRough = canvasTexture(zellige.rough, { data: true, repeat: [16 / 2.7, 54 / 2.7] });
  zelligeRough.wrapS = zelligeRough.wrapT = THREE.RepeatWrapping;

  const floor = new THREE.MeshStandardMaterial({
    map: zelligeMap, roughnessMap: zelligeRough, roughness: 0.22, metalness: 0.0,
    envMapIntensity: 0.9, color: 0xffffff
  });

  /* repeat 1 vertically so the plaster gradient runs floor -> cornice once.
     Tadelakt is a warm white, not a mustard — the yellow cast is off it. */
  const wallTone = ['#f2ebdf', '#e5dac8', '#cbbca5'];
  const wallMat = new THREE.MeshStandardMaterial({
    map: canvasTexture(wallCanvas(7, 1024, 512, wallTone), { repeat: [6, 1] }),
    roughness: 0.82, metalness: 0, envMapIntensity: 0.66
  });
  wallMat.map.wrapS = wallMat.map.wrapT = THREE.RepeatWrapping;

  const trimTone = ['#f6f0e6', '#ebe1d1', '#d6c8b3'];
  const trimMat = new THREE.MeshStandardMaterial({
    map: canvasTexture(wallCanvas(11, 512, 512, trimTone)),
    roughness: 0.76, metalness: 0, envMapIntensity: 0.70
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    map: canvasTexture(wallCanvas(23, 512, 512, ['#f5efe3', '#ebe3d3', '#d7cab5'])),
    roughness: 0.88, metalness: 0, envMapIntensity: 0.62,
    emissive: 0x7d6b53, emissiveIntensity: 0.42
  });

  /* three frame finishes, all with real relief */
  const relief = strapReliefCanvas(128, 96, 5);
  const reliefN = Art.normalFromHeight(relief, 1.7);

  function frameMaterial(cfg) {
    const rough = noiseCanvas(256, 256, cfg.rough, cfg.roughVar, rnd, 70);
    const m = new THREE.MeshStandardMaterial({
      color: cfg.color, metalness: cfg.metalness, roughness: 1,
      roughnessMap: canvasTexture(rough, { data: true, wrap: THREE.RepeatWrapping }),
      normalMap: canvasTexture(reliefN, { data: true, wrap: THREE.RepeatWrapping }),
      normalScale: new THREE.Vector2(cfg.relief, cfg.relief),
      envMapIntensity: cfg.env
    });
    /* The swept ring hands back real dimensions: one texture unit is one
       moulding tile, so the carving is the same size on a miniature panel as on
       a monumental canvas. Only the grain wants tiling finer than the leaf. */
    m.roughnessMap.repeat.set(3.5, 3.5);
    return m;
  }

  const frames = {
    /* saffron gold leaf over carved cedar — the framer's gesso, not brass */
    gilt: frameMaterial({ color: 0xc08a2a, metalness: 0.85, rough: 0.36, roughVar: 0.30, relief: 1.35, env: 1.1 }),
    /* deep cedar, unpainted, the timber the marabouts' doors are cut from */
    darkGilt: frameMaterial({ color: 0x5d3a16, metalness: 0.3, rough: 0.52, roughVar: 0.26, relief: 1.2, env: 0.7 }),
    /* Majorelle lacquer: the one finish in the room that is a colour, not a
       metal */
    ebonized: frameMaterial({ color: 0x253268, metalness: 0.25, rough: 0.4, roughVar: 0.22, relief: 0.9, env: 0.8 }),
    /* hammered copper, patinated at the edges */
    bronze: frameMaterial({ color: 0x7c4a26, metalness: 0.82, rough: 0.42, roughVar: 0.3, relief: 1.1, env: 0.9 })
  };

  const brass = new THREE.MeshStandardMaterial({
    color: 0xa98544, metalness: 0.94, roughness: 0.28, envMapIntensity: 1.2
  });
  const brassHot = new THREE.MeshStandardMaterial({
    color: 0xe6bf78, metalness: 0.88, roughness: 0.22, emissive: 0xffc066, emissiveIntensity: 1.22
  });

  /* Glazed terracotta for the vessels: the same pit glazes the floor is cut
     with, thrown on a lathe instead of set in stone. */
  const chisel = canvasTexture(Art.normalFromHeight(noiseCanvas(256, 256, 0.5, 0.3, rnd, 110), 0.6),
    { data: true, wrap: THREE.RepeatWrapping, repeat: [3, 3] });
  const bustMat = new THREE.MeshPhysicalMaterial({
    color: 0xdfd9cc, roughness: 0.24, metalness: 0,
    normalMap: chisel, normalScale: new THREE.Vector2(0.18, 0.18),
    clearcoat: 0.8, clearcoatRoughness: 0.16, envMapIntensity: 1.0,
    sheen: 0.2, sheenColor: new THREE.Color(0xcfc9bb)
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x8a5a30, metalness: 0.9, roughness: 0.42,
    normalMap: chisel, normalScale: new THREE.Vector2(0.26, 0.26),
    envMapIntensity: 1.15
  });
  const stoneTrim = new THREE.MeshStandardMaterial({ color: 0xb5b1a6, roughness: 0.5, metalness: 0, envMapIntensity: 0.5 });

  return { floor, wallMat, trimMat, ceilingMat, frames, brass, brassHot, bustMat, bronzeMat, stoneTrim, maxAniso, reliefN };
}

/* ------------------------------------------------------------- environment */

function makeEnvironment(renderer) {
  /* Warm Moroccan Riad HDR: golden skylight above + amber fanous lantern speculars */
  const W = 128, H = 64;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ae8a5c'); g.addColorStop(0.3, '#684f35');
  g.addColorStop(0.54, '#473624'); g.addColorStop(1, '#211810');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,228,174,.98)';
  ctx.fillRect(0, H * 0.02, W, H * 0.10);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) * W / 12, y = H * 0.42;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, W * 0.062);
    rg.addColorStop(0, 'rgba(255,188,102,.90)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - W * 0.07, y - H * 0.3, W * 0.14, H * 0.6);
  }
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const env = pmrem.fromEquirectangular(tex);
  pmrem.dispose();
  tex.dispose();
  return env.texture;
}

/* ------------------------------------------------------------- architecture */

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = false; m.receiveShadow = true;
  return m;
}

/* The horseshoe: two jambs and an arc whose radius overshoots half the
   opening, so the curve bulges past the cheeks before it closes — the
   profile every Moroccan doorway keeps. Points run [x, y] from the floor at
   y = 0; `springY` is the arc's centre height, so the crown sits at
   springY + r. */
function horseshoePts(ow, springY, bulge, n) {
  const r = ow * (1 + bulge);
  const th = Math.acos(Math.min(1, ow / r));
  const pts = [[-ow, 0], [-ow, springY - r * Math.sin(th)]];
  for (let i = 1; i <= n; i++) {
    const a = Math.PI + th - (Math.PI + 2 * th) * i / n;
    pts.push([r * Math.cos(a), springY + r * Math.sin(a)]);
  }
  pts.push([ow, springY - r * Math.sin(th)], [ow, 0]);
  return pts;
}

/* A carved band following the arch: the ring between the opening and one
   offset outward by `t`, walked as a single closed loop — the same rule the
   frames follow, one cut, no mitre lines to hide. */
function archBandGeo(ow, springY, bulge, t, depth) {
  const r1 = ow * (1 + bulge), r2 = r1 + t;
  const th1 = Math.acos(Math.min(1, ow / r1));
  const th2 = Math.acos(Math.min(1, (ow + t) / r2));
  const ow2 = ow + t;
  const arc = (r, th, rev) => {
    const out = [];
    for (let i = 0; i <= 40; i++) {
      const k = rev ? 40 - i : i;
      const a = Math.PI + th - (Math.PI + 2 * th) * k / 40;
      out.push([r * Math.cos(a), springY + r * Math.sin(a)]);
    }
    return out;
  };
  const y1 = springY - r1 * Math.sin(th1);
  const y2 = springY - r2 * Math.sin(th2);
  const loop = [[-ow2, 0], [-ow2, y2]]
    .concat(arc(r2, th2, false), [[ow2, y2], [ow2, 0], [ow, 0], [ow, y1]],
      arc(r1, th1, true), [[-ow, y1], [-ow, 0]]);
  const s = new THREE.Shape();
  s.moveTo(loop[0][0], loop[0][1]);
  for (let i = 1; i < loop.length; i++) s.lineTo(loop[i][0], loop[i][1]);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  /* ExtrudeGeometry writes world-unit UVs; the band wants its plaster fitted
     once across its own width and height instead. */
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (uv.getX(i) + ow2) / (2 * ow2), uv.getY(i) / (springY + r2));
  return geo;
}

/* The same fix for the cut portal wall: repeat the wall canvas at roughly the
   spacing the flat side walls use (a tile every ~2.7 m across, one gradient
   up the height). */
function wallGeoUV(geo) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * (6 / (ROOM.halfW * 2)), uv.getY(i) / ROOM.height);
}


function buildSideWall(matWall, matTrim, side, windowZs) {
  /* side: -1 = left wall (normal +x), +1 = right wall (normal -x) */
  const g = new THREE.Group();
  const x = side * ROOM.halfW;
  const len = ROOM.zFront - ROOM.zBack;
  const zc = (ROOM.zFront + ROOM.zBack) / 2;
  const wx = x + side * 0.15;

  /* Cut clean rectangular clerestory window openings just under ceiling height */
  const wzs = (windowZs || []).slice().sort((a, b) => a - b);
  if (!wzs.length) {
    g.add(box(0.3, ROOM.height, len, matWall, wx, ROOM.height / 2, zc));
  } else {
    const yLo = CLERESTORY.cy - CLERESTORY.h / 2;
    const yHi = CLERESTORY.cy + CLERESTORY.h / 2;
    const hw = CLERESTORY.w / 2;
    g.add(box(0.3, yLo, len, matWall, wx, yLo / 2, zc));
    g.add(box(0.3, ROOM.height - yHi, len, matWall, wx, (ROOM.height + yHi) / 2, zc));
    let curZ = ROOM.zBack;
    for (const wz of wzs) {
      const a = curZ, b = wz - hw;
      if (b > a + 0.01) g.add(box(0.3, CLERESTORY.h, b - a, matWall, wx, CLERESTORY.cy, (a + b) / 2));
      curZ = wz + hw;
    }
    if (ROOM.zFront > curZ + 0.01) {
      g.add(box(0.3, CLERESTORY.h, ROOM.zFront - curZ, matWall, wx, CLERESTORY.cy, (ROOM.zFront + curZ) / 2));
    }
  }

  /* pilasters between panels + at both ends */
  const zs = ROOM.panelZs.slice().sort((a, b) => a - b);
  const pilasterZs = [ROOM.zFront - 1.2];
  for (let i = 0; i < zs.length - 1; i++) pilasterZs.push((zs[i] + zs[i + 1]) / 2);
  pilasterZs.push(ROOM.zBack + 1.2);
  for (const pz of pilasterZs) {
    g.add(box(0.22, ROOM.height - 1.27, 0.58, matTrim, x - side * 0.11, (ROOM.height - 0.23) / 2, pz));
    g.add(box(0.28, 0.34, 0.76, matTrim, x - side * 0.14, ROOM.height - 0.6, pz));
    g.add(box(0.26, 0.54, 0.72, matTrim, x - side * 0.13, 0.27, pz));
  }

  /* skirting and picture rail runs */
  g.add(box(0.20, 0.50, len, matTrim, x - side * 0.10, 0.25, zc));
  g.add(box(0.12, 0.10, len, matTrim, x - side * 0.06, 0.53, zc));
  g.add(box(0.14, 0.22, len, matTrim, x - side * 0.07, ROOM.height - 0.5, zc));
  return g;
}

function buildPanel(matTrim, matWall, side, z, seed) {
  /* raised recessed surround standing proud of the wall plane */
  const g = new THREE.Group();
  const x = side * (ROOM.halfW - 0.08);
  const pw = ROOM.panelW, ph = ROOM.panelH, cy = ROOM.panelCY;
  const front = side * (ROOM.halfW - 0.13);

  /* back plane with baked picture light + cast shadow */
  const backTex = canvasTexture(panelBackCanvas(512, 640, seed));
  const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.94, metalness: 0, envMapIntensity: 0.35 });
  panelBacks.push(backMat);
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), backMat);
  bp.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  bp.position.set(front, cy, z);
  bp.receiveShadow = true;
  g.add(bp);

  /* recess reveal frames (four boards with a window cut out) */
  const surround = new THREE.Group();
  const t = 0.34;
  surround.position.set(x, cy, z);
  const mk = (w, h, px, py) => box(0.16, h, w, matTrim, 0, py, px);
  surround.add(mk(pw + t * 2, t, 0, (ph + t) / 2));
  surround.add(mk(pw + t * 2, t, 0, -(ph + t) / 2));
  surround.add(mk(t, ph, (pw + t) / 2, 0));
  surround.add(mk(t, ph, -(pw + t) / 2, 0));
  /* shadow line bead just inside the reveal */
  g.add(surround);
  /* the mihrab band: a carved horseshoe framing the whole recess, resting cleanly
     on top of the skirting and standing proud of the surround */
  const band = new THREE.Mesh(archBandGeo(pw / 2 + 0.12, 1.94, 0.08, 0.20, 0.08), matTrim);
  band.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  band.position.set(side * (ROOM.halfW - 0.11), 0.50, z);
  g.add(band);
  return g;
}

function buildEndWalls(matWall, matTrim, hasFrontWindow) {
  const g = new THREE.Group();
  const len = ROOM.halfW * 2;
  /* entrance wall, cut by a real horseshoe portal (+ rectangular clerestory window above) */
  const zf = ROOM.zFront;
  const openW = 4.6, spring = 3.1;
  const s = new THREE.Shape();
  s.moveTo(-ROOM.halfW, 0); s.lineTo(ROOM.halfW, 0);
  s.lineTo(ROOM.halfW, ROOM.height); s.lineTo(-ROOM.halfW, ROOM.height);
  s.closePath();
  const hole = new THREE.Path();
  const hp = horseshoePts(openW / 2, spring, 0.08, 40);
  hole.moveTo(hp[0][0], hp[0][1]);
  for (let i = 1; i < hp.length; i++) hole.lineTo(hp[i][0], hp[i][1]);
  hole.closePath();
  s.holes.push(hole);
  if (hasFrontWindow !== false) {
    const wh = new THREE.Path();
    const hw = CLERESTORY.w / 2, y0 = CLERESTORY.frontCy - CLERESTORY.frontH / 2, y1 = CLERESTORY.frontCy + CLERESTORY.frontH / 2;
    wh.moveTo(-hw, y0); wh.lineTo(-hw, y1); wh.lineTo(hw, y1); wh.lineTo(hw, y0);
    wh.closePath();
    s.holes.push(wh);
  }
  const portalGeo = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
  wallGeoUV(portalGeo);
  const portal = new THREE.Mesh(portalGeo, matWall);
  portal.position.set(0, 0, zf);
  portal.receiveShadow = true;
  g.add(portal);
  /* the carved band round the opening, standing proud into the room, and a
     keystone at the crown where the two curves would meet */
  const band = new THREE.Mesh(archBandGeo(openW / 2 + 0.08, spring, 0.08, 0.36, 0.14), matTrim);
  band.position.set(0, 0, zf - 0.14);
  g.add(band);
  g.add(box(0.5, 0.6, 0.32, matTrim, 0, spring + openW / 2 * 1.08 + 0.14, zf - 0.12));
  /* passage beyond the portal, softly lit */
  const passageMat = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.95, emissive: 0x3a2a18, emissiveIntensity: 0.55 });
  g.add(box(openW, spring + openW / 2 * 1.16, 0.2, passageMat, 0, (spring + openW / 2 * 1.16) / 2, zf + 1.6));
  g.add(box(0.3, spring + 2, 2.2, matWall, -openW / 2, (spring + 2) / 2, zf + 1.1));
  g.add(box(0.3, spring + 2, 2.2, matWall, openW / 2, (spring + 2) / 2, zf + 1.1));

  /* far wall with a central monumental painting panel */
  const zb = ROOM.zBack;
  g.add(box(len, ROOM.height, 0.5, matWall, 0, ROOM.height / 2, zb - 0.25));
  g.add(box(len - 0.41, 0.5, 0.3, matTrim, 0, 0.25, zb + 0.16));
  g.add(box(len, 0.6, 0.34, matTrim, 0, ROOM.height - 0.7, zb + 0.17));
  /* pilasters on the end wall */
  for (const px of [-6.4, -3.6, 3.6, 6.4]) {
    g.add(box(0.5, ROOM.height - 1.2, 0.18, matTrim, px, (ROOM.height - 1.2) / 2 + 0.3, zb + 0.1));
  }
  /* A flush backboard behind the end-wall picture, so the destination piece is
     not tacked straight onto the plaster. Two plates rather than four mitred
     bars: overlapping bars meet coplanar at the corners and fight in the depth
     buffer. Sized to the canvas that hangs here, plus its frame and plaque. */
  g.add(box(2.5, 3.15, 0.06, matTrim, 0, 2.0, zb + 0.07));
  g.add(box(2.12, 2.78, 0.06, matTrim, 0, 2.0, zb + 0.13));
  return g;
}

/* ── the carved ceiling, cut from a real lattice ──────────────────────────
   patterns.js holds six moucharabieh families, each built the way the
   craftsman builds it: draw a polygon, draw the same polygon turned on its own
   centre, and let the crossings be the pattern. The screen here is that net
   extruded rather than a motif punched into a plate, and three things about it
   follow from the geometry instead of from taste.

   A band is one strap from wall to wall, not a dozen pieces set end to end.
   Where two collinear straps meet their top faces coincide exactly, and the
   depth buffer has no answer for that — it shimmers along the seam for the
   whole length of the band. So the cut segments are grouped by the infinite
   line they lie on and unioned before anything is built.

   Where two straps cross they are never at the same height. The level a strap
   sits at is its family, plus which construction inside that family it is —
   the rising diagonal or the falling one, the upright square or the turned —
   plus, for a repeated motif, the parity of the cell it was stamped from. Six
   levels, every pair of tops and bottoms at least two centimetres apart. Two
   straps of one level can then only be copies of one construction lying
   parallel, and parallel straps do not cross.

   Edges are straps of plaster, so a closed outline — a star, a lozenge, a
   seal — stays a ring with the recess visible through it, and its corners are
   mitred by running the two offset outlines round, because a butt joint at
   every point of a sixteen-cornered star leaves a notch as wide as the strap. */

/* metres handed to one pixel of the craftsman's cell, so each family keeps the
   density the site draws it at: khatam lands at 2.5 m, the sixteen-petal
   rosette at 2.9 */
const CEIL_SCALE = 0.026;
const CEIL_ID = (window.location.search.match(/[?&]ceil=([\w-]+)/) || [])[1] || 'shabaka';

/* how far a strap may run past the last opening, to disappear under the margin
   plaster rather than stop short of the wall behind it */
const CEIL_PAD = 0.4;

/** The carved field, cut to a whole number of cells: the plaster takes what is
 *  left, so the border is a motif edge on all four sides instead of a motif
 *  sliced in half on two of them. Returns the field and the unit it is tiled
 *  with, which buildCeiling needs to set its own margin from. */
function ceilField(patId, maxW, maxL) {
  const pat = window.PATTERNS.byId(patId);
  const C = Math.round(pat.cell * CEIL_SCALE * 1000) / 1000;
  const u = pat.draw(C);
  const ni = Math.max(1, Math.floor((maxW + 2 * CEIL_PAD) / u.w));
  const nj = Math.max(1, Math.floor((maxL + 2 * CEIL_PAD) / u.h));
  return { u, fw: ni * u.w - 2 * CEIL_PAD, fl: nj * u.h - 2 * CEIL_PAD };
}

/* The web at the crown, the construction lines cut back under it, the ties and
   seals raised proud of both — and the over-and-under of a woven net inside
   each of those, so [top, bottom] of every pair differs from every other. A
   slab 0.16 deep, one step of 0.03 between the six: at that pitch every face in
   the ceiling is at least a centimetre from every face it could ever meet, and
   a strap half as wide as it is thick still reads as carved plaster. */
const PLANE = [
  [0.190, 0.030], [0.160, 0.000],
  [0.130, -0.030], [0.100, -0.060],
  [0.070, -0.090], [0.040, -0.120]
];

/* half the strap's width, per family, as a share of the cell. The bands of a
   45° net stand a cell over two root-two apart, so a family at a tenth of the
   cell covers under a third of the plane and the two of them crossed leave the
   lozenge of recess open in the middle — which is the whole point of a screen.
   The motifs are the second and third constructions, cut narrower so the small
   square inside a stepped lozenge does not fill the lozenge. */
const STRAP_W = [0.052, 0.034, 0.026];

/* The gauge for the ground. Sebka and shubbak are line interlaces: their motifs
   are drawn to cross one another, so at the width a khatam ceiling can carry
   every strap touches its neighbour and the whole net fuses into one flat
   surface with pinholes for recess. They are cut narrower, and a thin strap is
   shallow too — a rib six centimetres wide cannot be sixteen deep. The rest of
   the grounds stand at full gauge, where the relief reads from the floor.
   The same rule takes the twelve-point star and the banded star: a point is
   only a point if the plaster of the two edges that make it leaves a channel
   between them, and at the notch depth these two are cut to, the full gauge
   strap fills its own point and the star comes back as a disc. Hazb needs no
   such care — its octagons meet flat on flat, so the strap has the whole edge
   to itself. The measured web is cut hardest of all, to the three per cent of
   the cell the panel's own straps actually are: at the gauge a khatam ceiling
   carries, its twelve tangent lines would fuse into one flat slab and the star
   would vanish. */
const GAUGE = { sebka: 0.45, shubbak: 0.62, rosette12: 0.8,
  khatam12: 0.55, itidal: 0.55, mubakkar: 0.8, shabaka: 0.29 };

/* the plaster's grain falls once per this many metres */
const GRAIN = 1.62;

/** Which way a strap runs, folded flat so a line and its reverse are one:
 *  anything within 22.5° of vertical passes under everything else, which is
 *  what makes a net at forty-five degrees read as woven rather than as grid. */
function strand(dx, dz) {
  let th = Math.atan2(dz, dx) * 180 / Math.PI;
  if (th < 0) th += 180;
  return th >= 67.5 && th < 157.5 ? 1 : 0;
}

/** A face: four corners in cyclic order and the normal they are lit by. The
 *  winding is whatever turns that normal outward, so the builder never has to
 *  reason about which way round a given polygon came out of patterns.js. UVs
 *  come from the plan, which lays the grain once per GRAIN metres across the
 *  whole ceiling and lets a reveal take one tone down its height rather than a
 *  smeared streak. */
function face(P, N, U, q, n) {
  const e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]];
  const e2 = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2],
    e1[0] * e2[1] - e1[1] * e2[0]];
  const o = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0
    ? [q[0], q[3], q[2], q[1]] : q;
  const tri = (a, b, c) => {
    for (const v of [a, b, c]) {
      P.push(v[0], v[1], v[2]);
      N.push(n[0], n[1], n[2]);
      U.push(v[0] / GRAIN, v[2] / GRAIN);
    }
  };
  tri(o[0], o[1], o[2]);
  tri(o[0], o[2], o[3]);
}

/** One straight strap of plaster, `s` half as wide as it is tall, running from
 *  A to B between the two heights. Both ends are capped: a strap does stop in
 *  open field where it meets a motif, and the caps it hides inside its
 *  neighbours are interior faces that cost nothing to draw. */
function strapBox(P, N, U, ax, az, bx, bz, s, y0, y1) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  if (L < 1e-4) return;
  const nx = -dz / L * s, nz = dx / L * s;
  const lo = (px, pz) => [px, y0, pz], hi = (px, pz) => [px, y1, pz];
  const l0 = [ax + nx, az + nz], r0 = [ax - nx, az - nz];
  const l1 = [bx + nx, bz + nz], r1 = [bx - nx, bz - nz];
  const ux = -dz / L, uz = dx / L;
  face(P, N, U, [hi(l0[0], l0[1]), hi(l1[0], l1[1]), hi(r1[0], r1[1]), hi(r0[0], r0[1])], [0, 1, 0]);
  face(P, N, U, [lo(l0[0], l0[1]), lo(r0[0], r0[1]), lo(r1[0], r1[1]), lo(l1[0], l1[1])], [0, -1, 0]);
  face(P, N, U, [lo(l0[0], l0[1]), lo(l1[0], l1[1]), hi(l1[0], l1[1]), hi(l0[0], l0[1])], [ux, 0, uz]);
  face(P, N, U, [lo(r0[0], r0[1]), lo(r1[0], r1[1]), hi(r1[0], r1[1]), hi(r0[0], r0[1])], [-ux, 0, -uz]);
  face(P, N, U, [lo(l0[0], l0[1]), lo(r0[0], r0[1]), hi(r0[0], r0[1]), hi(l0[0], l0[1])], [-dx / L, 0, -dz / L]);
  face(P, N, U, [lo(l1[0], l1[1]), lo(r1[0], r1[1]), hi(r1[0], r1[1]), hi(l1[0], l1[1])], [dx / L, 0, dz / L]);
}

/** A closed outline as a ring of plaster: the loop offset by ±s at every edge,
 *  the two outlines meeting at mitre points on the corners, then lofted
 *  between the heights. Whichever side grows the polygon is the outside. */
function strapRing(P, N, U, pts, ox, oz, s, y0, y1) {
  const n = pts.length;
  const cen = [0, 0];
  pts.forEach(p => { cen[0] += p[0] / n; cen[1] += p[1] / n; });
  const ed = pts.map((p, i) => {
    const q = pts[(i + 1) % n];
    const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1;
    /* the face normal that points away from the middle of the motif */
    let ux = -dz / L, uz = dx / L;
    const mx = (p[0] + q[0]) / 2 - cen[0], mz = (p[1] + q[1]) / 2 - cen[1];
    if (ux * mx + uz * mz < 0) { ux = -ux; uz = -uz; }
    return { p, dx: dx / L, dz: dz / L, ux, uz };
  });
  /* the offset line of edge i on side k, then the mitre where two of them meet */
  const outline = (k) => ed.map((e, i) => {
    const a = ed[(i + n - 1) % n];
    const pa = [a.p[0] + k * s * a.ux, a.p[1] + k * s * a.uz];
    const pb = [e.p[0] + k * s * e.ux, e.p[1] + k * s * e.uz];
    const den = a.dx * e.dz - a.dz * e.dx;
    if (Math.abs(den) < 1e-6) return [pb[0] + ox, pb[1] + oz];
    const t = ((pb[0] - pa[0]) * e.dz - (pb[1] - pa[1]) * e.dx) / den;
    return [pa[0] + t * a.dx + ox, pa[1] + t * a.dz + oz];
  });
  const side = (o) => {
    let A = 0;
    for (let i = 0; i < n; i++) { const p = o[i], q = o[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
    return A / 2;
  };
  let out = outline(1), inn = outline(-1);
  if (Math.abs(side(out)) < Math.abs(side(inn))) { const t = out; out = inn; inn = t; }
  const UP = [0, 1, 0], DN = [0, -1, 0];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, e = ed[i];
    const oA = out[i], oB = out[j], iA = inn[i], iB = inn[j];
    face(P, N, U, [[oA[0], y1, oA[1]], [oB[0], y1, oB[1]], [iB[0], y1, iB[1]], [iA[0], y1, iA[1]]], UP);
    face(P, N, U, [[oA[0], y0, oA[1]], [iA[0], y0, iA[1]], [iB[0], y0, iB[1]], [oB[0], y0, oB[1]]], DN);
    face(P, N, U, [[oA[0], y0, oA[1]], [oB[0], y0, oB[1]], [oB[0], y1, oB[1]], [oA[0], y1, oA[1]]], [e.ux, 0, e.uz]);
    face(P, N, U, [[iA[0], y0, iA[1]], [iB[0], y0, iB[1]], [iB[0], y1, iB[1]], [iA[0], y1, iA[1]]], [-e.ux, 0, -e.uz]);
  }
}

/** The part of AB inside the rect, or nothing at all. */
function clipSeg(ax, az, bx, bz, x0, x1, z0, z1) {
  const dx = bx - ax, dz = bz - az;
  const p = [-dx, dx, -dz, dz];
  const q = [ax - x0, x1 - ax, az - z0, z1 - az];
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 4; k++) {
    if (Math.abs(p[k]) < 1e-12) { if (q[k] < 0) return null; continue; }
    const t = q[k] / p[k];
    if (p[k] < 0) { if (t > t1) return null; if (t > t0) t0 = t; }
    else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  return [ax + dx * t0, az + dz * t0, ax + dx * t1, az + dz * t1];
}

/**
 * The screen: `patId`'s lattice tiled across a field FW by FL metres and
 * extruded, in one geometry whose origin is the middle of the field. Everything
 * at one height goes into one mesh, so the ceiling is a single draw call the
 * sun can cast through.
 */
function latticeGeo(patId, FW, FL) {
  const pat = window.PATTERNS.byId(patId);
  const C = Math.round(pat.cell * CEIL_SCALE * 1000) / 1000;
  const G = GAUGE[pat.id] || 1;
  const u = pat.draw(C);
  /* the strap's full half-width, and the pair of heights a plane sits between,
     both cut to the gauge of the ground */
  const strapW = (fam) => STRAP_W[Math.min(fam, 2)] * C * G;
  const hx = FW / 2, hz = FL / 2;
  /* the field's border is the margin plaster, so a strap may run a little past
     the last opening rather than stop short of the wall behind it */
  const PAD = CEIL_PAD, x0 = -hx - PAD, x1 = hx + PAD, z0 = -hz - PAD, z1 = hz + PAD;

  /* A polygon's own edges share their end vertices with each other and with
     nothing else, so within a family a closed outline has two edges at every
     vertex while a band, cut off by the cell's rim, keeps a loose end. */
  const at = new Map();
  const link = (v, fam, k) => {
    const key = fam + '|' + v;
    let l = at.get(key);
    if (!l) at.set(key, l = []);
    l.push(k);
  };
  u.edges.forEach(([a, b, f], k) => { link(a, f, k); link(b, f, k); });

  /* Two constructions meet at a vertex and only one of them is a strap that
     turns there. A polygon's corner has exactly one other edge of its family
     to carry on through; a crossing in a band net has the straight continuation
     plus the other family's two, and a chain that arrives at one of those stops
     — the line-union below welds the pieces into the long strap anyway, which
     is what the net is, while a polygon walks on until it shuts. */
  const done = new Array(u.edges.length).fill(false);
  const isOpen = new Set();
  const rings = [], lines = new Map();
  const ord = new Map(), next = {};
  u.edges.forEach(([a0, b0, fam], k0) => {
    if (done[k0]) return;
    done[k0] = true;
    const chain = [k0], list = [a0, b0];
    let closed = false;
    for (let dir = 0; dir < 2 && !closed; dir++) {
      let v = dir ? b0 : a0;
      const stop = dir ? a0 : b0;
      for (;;) {
        const left = (at.get(fam + '|' + v) || []).filter(k => !done[k]);
        if (!left.length || (left.length > 1 && v !== stop)) break;
        const nx = left[0];
        done[nx] = true; chain.push(nx);
        const e = u.edges[nx];
        const w = e[0] === v ? e[1] : e[0];
        if (dir) list.push(w); else list.unshift(w);
        v = w;
        if (v === stop) { closed = true; break; }
      }
    }
    if (!closed) { chain.forEach(k => isOpen.add(k)); return; }
    /* translated copies of one polygon are one construction; the same polygon
       turned on its centre is the next one, and the two must not share a level */
    const first = u.pts[list[0]];
    const sig = list.map(vi => {
      const p = u.pts[vi];
      return Math.round((p[0] - first[0]) * 1e3) + ',' + Math.round((p[1] - first[1]) * 1e3);
    }).join(' ');
    const key = fam + '|' + sig;
    if (!ord.has(key)) {
      next[fam] = next[fam] || 0;
      ord.set(key, next[fam]++);
    }
    rings.push({ fam, ord: ord.get(key), pts: list.slice(0, -1).map(vi => u.pts[vi]) });
  });

  const P = [], N = [], U = [];
  const plane = (slot) => { const p = PLANE[Math.min(slot, 5)]; return [p[0] * G, p[1] * G]; };
  /* one stamp of the unit per cell, the cells reaching one past the field on
     every side so a motif centred outside still arrives complete inside it */
  const ni = Math.round((FW + 2 * PAD) / u.w), nj = Math.round((FL + 2 * PAD) / u.h);
  const mid = rings.map(R => {
    const w = strapW(R.fam);
    const mx = R.pts.reduce((s, p) => s + p[0], 0) / R.pts.length;
    const mz = R.pts.reduce((s, p) => s + p[1], 0) / R.pts.length;
    const rad = R.pts.reduce((s, p) => Math.max(s, Math.hypot(p[0] - mx, p[1] - mz)), 0) + w;
    return [mx, mz, rad];
  });
  const stamp = (i, j) => [x0 + i * u.w, z0 + j * u.h];
  for (let j = 0; j < nj; j++) {
    for (let i = 0; i < ni; i++) {
      const [ox, oz] = stamp(i, j);
      for (let r = 0; r < rings.length; r++) {
        /* a motif is one piece, so it is kept whole or left out entirely: a
           clipped star at the wall would end in the open room rather than in
           the cornice */
        if (Math.abs(mid[r][0] + ox) + mid[r][2] > hx + PAD ||
          Math.abs(mid[r][1] + oz) + mid[r][2] > hz + PAD) continue;
        const R = rings[r], w = strapW(R.fam);
        const tb = plane(Math.min(R.fam, 2) * 2 + (R.ord + i + j) % 2);
        strapRing(P, N, U, R.pts, ox, oz, w, tb[1], tb[0]);
      }
    }
  }

  /* Every cut of an open edge lands on one infinite line, and the line is the
     strap: keyed by family, direction and distance from the origin, so the
     copies from all the cells union into one run instead of meeting end to
     end. Rounded, because the same line reached from two cells differs in the
     fourteenth decimal and would otherwise be two lines. */
  for (let j = 0; j < nj; j++) {
    for (let i = 0; i < ni; i++) {
      const [ox, oz] = stamp(i, j);
      u.edges.forEach(([a, b, f], k) => {
        if (!isOpen.has(k)) return;
        const A = u.pts[a], B = u.pts[b];
        const c = clipSeg(A[0] + ox, A[1] + oz, B[0] + ox, B[1] + oz, x0, x1, z0, z1);
        if (!c) return;
        const dx = c[2] - c[0], dz = c[3] - c[1], L = Math.hypot(dx, dz);
        if (L < 1e-4) return;
        let ux = dx / L, uz = dz / L;
        if (uz < -1e-9 || (Math.abs(uz) < 1e-9 && ux < 0)) { ux = -ux; uz = -uz; }
        const cc = ux * c[1] - uz * c[0];
        const key = f + '|' + Math.round(ux * 1e4) + ',' + Math.round(uz * 1e4) +
          '|' + Math.round(cc * 1e3);
        let grp = lines.get(key);
        if (!grp) lines.set(key, grp = { fam: f, ux, uz, cc, iv: [] });
        const t = (px, pz) => ux * px + uz * pz;
        grp.iv.push([Math.min(t(c[0], c[1]), t(c[2], c[3])), Math.max(t(c[0], c[1]), t(c[2], c[3]))]);
      });
    }
  }

  for (const grp of lines.values()) {
    grp.iv.sort((p, q) => p[0] - q[0]);
    /* the joint between two collinear straps is two coincident faces, and the
       depth buffer fights over every pixel of it, so the intervals merge */
    const run = [];
    for (const iv of grp.iv) {
      const last = run[run.length - 1];
      if (last && iv[0] <= last[1] + 1e-4) last[1] = Math.max(last[1], iv[1]);
      else run.push([iv[0], iv[1]]);
    }
    const tb = plane(grp.fam * 2 + strand(grp.ux, grp.uz));
    /* a point on the line, at parameter t along it and off it by its intercept */
    const on = (t) => [grp.ux * t - grp.uz * grp.cc, grp.uz * t + grp.ux * grp.cc];
    for (const [t0, t1] of run) {
      const A = on(t0), B = on(t1);
      strapBox(P, N, U, A[0], A[1], B[0], B[1],
        strapW(grp.fam), tb[1], tb[0]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.userData = { tris: P.length / 9, cell: C, unit: u.w + '×' + u.h };
  return geo;
}

function buildCeiling(matCeil, matTrim) {
  const g = new THREE.Group();
  const len = ROOM.zFront - ROOM.zBack, zc = (ROOM.zFront + ROOM.zBack) / 2;
  const y = ROOM.height;
  const RISE = 0.62, MARGIN_MIN = 0.62;
  /* the field is a whole number of cells inside the least plaster, so what is
     left over becomes the margin and the border reads the same on all four
     sides */
  const field = ceilField(CEIL_ID, ROOM.halfW * 2 - 2 * MARGIN_MIN, len - 2 * MARGIN_MIN);
  const fw = field.fw, fl = field.fl;
  const mgX = (ROOM.halfW * 2 - fw) / 2, mgZ = (len - fl) / 2;

  /* The light box's lid. box() never casts, and the sun is above all of
     this, so raising the slab costs no daylight. */
  g.add(box(ROOM.halfW * 2, 0.4, len, matCeil, 0, y + RISE + 0.4, zc));

  /* The recess behind the carving. Two plates: the dark one spans the room and
     is what the plaster margin reads against, and the lit one is the daylight
     panel the screen is cut out of.

     The lit panel is the field's whole-cell extent, not the field plus an
     arbitrary pad. The lattice is laid from the far edge of the pad, so a
     panel sized to the field alone ends half a pad inside the grid it is
     supposed to sit behind and the last row of openings goes dark. */
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x3a352d });
  g.add(box(ROOM.halfW * 2, 0.06, len, skyMat, 0, y + RISE - 0.04, zc));
  /* driven past the bloom threshold on purpose: the panel is the sun, and a
     sun that does not bloom is a grey card. The grade pass and the vignette
     hold the rest of the room down so this is the brightest thing in frame. */
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xb89a6c });
  g.add(box(fw + 2 * CEIL_PAD, 0.04, fl + 2 * CEIL_PAD, glowMat, 0, y + RISE - 0.12, zc));
  /* the coda has to reach these: they are unlit, so the plaster's emissive
     lift does nothing for them and they would stay dark in a white ceiling */
  g.userData.lantern = [skyMat, glowMat];

  /* The screen, in one geometry: the field's lattice extruded, so the carved
     plane is a single draw call the sun casts through and no joint inside it
     has two faces at the same depth. The grain is a plan map, which wants the
     plaster to tile rather than run out at its edge. */
  /* The screen is the old Moroccan moucharabieh lattice from the supplied
     drawing, carved in white plaster as four stepped layers: the face nearest
     the visitor is the narrowest strap and each layer behind it is wider, so the
     relief reads as a bevelled, chiselled net that parallaxes as you walk. A
     shared normal map rounds the arrises; the higher the layer, the darker its
     tint, which stands in for the occlusion inside the cut. */
  const TILE = 3.4;   /* metres per 4x4 star repeat */
  const lw = fw + 2 * CEIL_PAD, ll = fl + 2 * CEIL_PAD;
  const tl = new THREE.TextureLoader();
  const mkTex = (src, srgb) => {
    const t = tl.load(src);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.repeat.set(lw / TILE, ll / TILE);
    t.offset.set(0.5, 0.5);
    return t;
  };
  const nTex = mkTex('images/ceiling_n.png', false);
  const tints = [0xd9d3c6, 0xc2baa8, 0xa89f8a, 0x8c836f];
  const latticeLayers = [];
  for (let k = 0; k < 4; k++) {
    const m = new THREE.MeshStandardMaterial({
      map: mkTex('images/ceiling_w' + k + '.png', true), normalMap: nTex,
      normalScale: new THREE.Vector2(0.9, 0.9), alphaTest: 0.45, side: THREE.DoubleSide,
      color: tints[k], roughness: 0.82, metalness: 0,
      emissive: 0xe9dcc0, emissiveIntensity: 0.07 - k * 0.015
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(lw, ll), m);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(0, y + 0.0 + k * 0.024, zc);
    mesh.castShadow = k === 0;
    g.add(mesh);
    latticeLayers.push(m);
  }
  g.userData.latticeMat = latticeLayers[0];

  /* the margin between the field and the walls, closed with plain plaster: it
     stands proud of the tallest strap and drops below the deepest one, so the
     straps that run past the field to reach it end inside the cornice instead of
     in the open room. The side runs take the corners; the end runs stop short of
     them, and all four are measured from the middle of the room, not from zero */
  for (const s of [-1, 1])
    g.add(box(mgX, 0.62, len, matCeil, s * (ROOM.halfW - mgX / 2), y + 0.10, zc));
  for (const s of [-1, 1])
    g.add(box(fw - 0.01, 0.62, mgZ, matCeil, 0, y + 0.10, zc + s * (len / 2 - mgZ / 2)));

  /* cove strip around the room */
  g.add(box(ROOM.halfW * 2 - 1.63, 0.42, 0.42, matTrim, 0, y - 0.2, ROOM.zFront - 0.6));
  g.add(box(ROOM.halfW * 2 - 1.63, 0.42, 0.42, matTrim, 0, y - 0.2, ROOM.zBack + 0.6));
  for (const s of [-1, 1]) g.add(box(0.42, 0.42, len, matTrim, s * (ROOM.halfW - 0.6), y - 0.2, zc));
  return g;
}

/* -------------------------------------------------------------- sculpture */


/* -------------------------------------------------------------- sculpture */

/**
 * Turned vessel. A human figure cannot be modelled from primitives without
 * reading as a snowman, so the gallery's freestanding pieces are the objects a
 * lathe profile genuinely renders well: foot, stem, shoulder, neck, everted
 * rim, thrown hollow, with applied handles and a lid.
 * Origin at the foot of the vessel, ~1.0 m to the finial.
 */
function buildUrn(mat, o) {
  o = o || {};
  const g = new THREE.Group();
  const add = (m) => { m.receiveShadow = true; g.add(m); return m; };
  const P = (x, y) => new THREE.Vector2(x, y);

  /* the wall is thrown down the outside and back up the inside, so the mouth
     has a true thickness and the hollow catches light */
  const body = [
    P(0, 0), P(0.185, 0), P(0.2, 0.035), P(0.152, 0.07), P(0.1, 0.115),
    P(0.092, 0.175), P(0.14, 0.245), P(0.207, 0.335), P(0.238, 0.44),
    P(0.24, 0.53), P(0.216, 0.63), P(0.166, 0.705), P(0.122, 0.755),
    P(0.108, 0.815), P(0.112, 0.86), P(0.15, 0.9), P(0.162, 0.93),
    P(0.15, 0.942), P(0.128, 0.94), P(0.114, 0.9), P(0.098, 0.84),
    P(0.094, 0.77), P(0.12, 0.7), P(0.15, 0.62), P(0.02, 0.6), P(0, 0.58)
  ];
  add(new THREE.Mesh(new THREE.LatheGeometry(body, 44), mat));

  /* an applied band at the shoulder breaks the silhouette the way turning does */
  const band = add(new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.013, 8, 44), mat));
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.505;

  for (const s of [-1, 1]) {
    const handle = add(new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.021, 8, 22, Math.PI * 1.15), mat));
    handle.position.set(s * 0.225, 0.63, 0);
    handle.rotation.set(0, Math.PI / 2, s * 0.62 - 0.32);
  }

  if (o.lid !== false) {
    /* the conical lid of a tagine, thrown tall, finished with a pinch knob:
       the gallery's freestanding pieces are the cookware a riad actually
       keeps, and a cone is the one silhouette a lathe profile nails */
    const lid = [
      P(0, 0.945), P(0.15, 0.945), P(0.148, 0.972), P(0.112, 0.995),
      P(0.104, 1.06), P(0.088, 1.24), P(0.068, 1.42), P(0.052, 1.545),
      P(0.058, 1.575), P(0.044, 1.6), P(0.046, 1.66), P(0.062, 1.7),
      P(0.05, 1.73), P(0.03, 1.745), P(0.028, 1.8), P(0.04, 1.835),
      P(0.03, 1.86), P(0, 1.87)
    ];
    add(new THREE.Mesh(new THREE.LatheGeometry(lid, 40), mat));
  }
  return g;
}

function buildPlinth(matTrim, matStone, round, h) {
  const g = new THREE.Group();
  if (round) {
    g.add(box(0.78, 0.08, 0.78, matStone, 0, 0.04, 0));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, h - 0.16, 24), matTrim);
    stem.position.y = (h - 0.16) / 2 + 0.08;
    stem.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.08, 24), matStone);
    cap.position.y = h - 0.04;
    cap.receiveShadow = true;
    g.add(stem, cap);
  } else {
    g.add(box(0.62, 0.09, 0.62, matStone, 0, 0.045, 0));
    g.add(box(0.5, h - 0.22, 0.5, matTrim, 0, (h - 0.22) / 2 + 0.09, 0));
    g.add(box(0.58, 0.06, 0.58, matStone, 0, h - 0.12, 0));
    g.add(box(0.52, 0.03, 0.52, matStone, 0, h - 0.075, 0));
  }
  return g;
}

function buildFurniture(mats) {
  const g = new THREE.Group();
  /* benches */
  for (const bz of [-9.5, -21.5]) {
    const b = new THREE.Group();
    b.add(box(0.9, 0.16, 3.4, mats.stoneTrim, 0, 0.46, 0));
    b.add(box(0.7, 0.4, 0.5, mats.trimMat, 0, 0.2, -1.3));
    b.add(box(0.7, 0.4, 0.5, mats.trimMat, 0, 0.2, 1.3));
    b.position.set(0, 0, bz);
    g.add(b);
  }
  /* Freestanding pieces sit on the gallery's centre line and at its two ends.
     The walk stays within ~1.3 m of the walls while it studies a picture, so
     nothing between the visitor and a canvas, and nothing in a picture shot. */
  const set = [
    { x: -2.6, z: -14, mat: mats.bustMat, plinth: 0.55, round: true, scale: 0.78 },
    { x: 2.6, z: -14, mat: mats.bronzeMat, plinth: 0.55, round: true, scale: 0.78 },
    { x: -5.3, z: -27.6, mat: mats.bronzeMat, plinth: 0.95 },
    { x: 5.3, z: -27.6, mat: mats.bustMat, plinth: 0.95 }
  ];
  for (const s of set) {
    const stand = new THREE.Group();
    stand.add(buildPlinth(mats.trimMat, mats.stoneTrim, s.round, s.plinth));
    const work = buildUrn(s.mat);
    work.position.y = s.plinth;
    if (s.scale) work.scale.setScalar(s.scale);
    stand.add(work);
    stand.position.set(s.x, 0, s.z);
    g.add(stand);
  }
  /* Stanchions ring the two pieces that stand in the middle of the walk, which is
     what they are for in a real gallery; the pairs against the end wall need none.
     Each ring is narrower than the gap between the sculpture island and the
     visitor's lane, so no rope ever crosses a picture shot. */
  const post = (x, z) => {
    for (const [geo, y] of [
      [new THREE.CylinderGeometry(0.035, 0.05, 0.72, 10), 0.36],
      [new THREE.SphereGeometry(0.05, 12, 8), 0.75],
      [new THREE.CylinderGeometry(0.11, 0.13, 0.025, 14), 0.013]
    ]) {
      const m = new THREE.Mesh(geo, mats.brass);
      m.position.set(x, y, z);
      g.add(m);
    }
  };
  const span = (ax, az, bx, bz) => {
    const dir = new THREE.Vector3(bx - ax, 0, bz - az);
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, dir.length(), 8), mats.brass);
    /* a cylinder is built along +y, so swing it onto the span rather than
       guessing at euler order */
    rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    rope.position.set((ax + bx) / 2, 0.56, (az + bz) / 2);
    g.add(rope);
  };
  for (const s of [-1, 1]) {
    const q = 0.95, cx = s * 2.6, cz = -14;
    for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) post(cx + px * q, cz + pz * q);
    span(cx - q, cz - q, cx + q, cz - q);
    span(cx + q, cz - q, cx + q, cz + q);
    span(cx + q, cz + q, cx - q, cz + q);
    span(cx - q, cz + q, cx - q, cz - q);
  }
  return g;
}

/* ------------------------------------------------------------------- frames */

/**
 * A frame is a moulding, not a stack of steps. One cross-section is swept
 * around the opening in four mitred lengths, the way a framer cuts it: each
 * length is the same section extruded along its own axis, so two of them
 * meeting at a corner share one 45° face, the joint is exact, and the profile
 * turns the corner with the timber instead of sliding round it. That corner is
 * the whole tell -- a flat texture over a box says *printed*, four mitres say
 * *carved from one length of wood*.
 *
 * A section is a closed loop of [u, z]: u stands out from the sight edge in
 * metres, z runs along the depth as a fraction of the frame's own depth, 0 at
 * the panel and 1 at the front. Walk it from the inner back corner, out along
 * the front, round the outer edge and home again along the wall.
 */

/* Chaikin corner-cutting, on the closed loop: two passes take the dozen ruled
   lines a framer's profile gauge gives him and leave the cyma and the ovolo a
   gouge actually cuts, at four times the points and no more authoring. */
function chaikin(p) {
  const o = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
           [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
  }
  return o;
}

/* The four lengths, each written so its (along, out, depth) basis has the same
   handedness as the section's own -- otherwise two sides of the ring come out
   inside out and no amount of normal fixing hides it. */
function sidePoint(s, a, u, y, hw, hh, zz) {
  if (s === 0) return [a, hh + u, zz];
  if (s === 1) return [-a, -(hh + u), zz];
  if (s === 2) return [hw + u, -a, zz];
  return [-(hw + u), a, zz];
}

/** The ring: four swept lengths, each closed at both mitre faces. */
function ringGeometry(hw, hh, secIn, D) {
  /* Walk the section counter-clockwise, whatever order the preset was authored
     in. The swept band's normal comes out (dz, -du), which is the outward one
     for a counter-clockwise loop and the inward one for a clockwise one -- so
     one reversal here fixes the winding of every side at once, and leaves the
     texture coordinates turned the same way as the wood they sit on. */
  let area = 0;
  for (let i = 0; i < secIn.length; i++) {
    const p = secIn[i], q = secIn[(i + 1) % secIn.length];
    area += p[0] * q[1] - q[0] * p[1];
  }
  const sec = area > 0 ? secIn : secIn.slice().reverse();
  const v = [], t = [];
  const n = sec.length;
  let arc = 0;
  const arcs = [0];
  for (let i = 1; i <= n; i++) {
    const p = sec[i - 1], q = sec[i % n];
    arc += Math.hypot(q[0] - p[0], (q[1] - p[1]) * D);
    arcs.push(arc);
  }
  /* One copy of the carving laid across the whole section, measured from the
     sight edge whichever way the loop ended up being walked: the bead row falls
     on the canvas, the leaf on the crest, the egg-and-dart at the wall. Along
     the length it repeats at a period tied to the timber's own depth, so a slim
     modern section carries a small leaf and a monumental one a big one. */
  const vv = area > 0 ? (i => arcs[i] / arc) : (i => 1 - arcs[i] / arc);
  const RUN = 3 * D;
  for (let s = 0; s < 4; s++) {
    const half = u => (s < 2 ? hw + u : hh + u);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [u0, z0] = sec[i], [u1, z1] = sec[j];
      const L0 = half(u0), L1 = half(u1);
      const A = sidePoint(s, -L0, u0, z0, hw, hh, z0 * D);
      const B = sidePoint(s, L0, u0, z0, hw, hh, z0 * D);
      const C = sidePoint(s, -L1, u1, z1, hw, hh, z1 * D);
      const E = sidePoint(s, L1, u1, z1, hw, hh, z1 * D);
      v.push(...A, ...C, ...B, ...B, ...C, ...E);
      const a0 = vv(i), a1 = vv(j);
      t.push(-L0, a0, -L1, a1, L0, a0, L0, a0, -L1, a1, L1, a1);
    }
    /* the mitre faces. Both lengths of a pair carry one, so each corner is
       plugged exactly once and the two faces that meet there are the same
       plane -- invisible from anywhere the eye can get to. They look out of
       opposite ends of the length, though, so one of the two fans has to run
       backwards or that corner gets plugged inside out. */
    let cu = 0, cz = 0;
    for (const [u, z] of sec) { cu += u / n; cz += z / n; }
    for (const sign of [-1, 1]) {
      const m = sidePoint(s, sign * half(cu), cu, cz, hw, hh, cz * D);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const [u0, z0] = sec[i], [u1, z1] = sec[j];
        const A = sidePoint(s, sign * half(u0), u0, z0, hw, hh, z0 * D);
        const B = sidePoint(s, sign * half(u1), u1, z1, hw, hh, z1 * D);
        const [p, q] = sign > 0 ? [A, B] : [B, A];
        const [ap, aq] = sign > 0 ? [vv(i), vv(j)] : [vv(j), vv(i)];
        v.push(...m, ...p, ...q);
        t.push(0, ap, 0, ap, 0, aq);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(v), tex = new Float32Array(t);
  for (let i = 0; i < tex.length; i += 2) tex[i] /= RUN;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(tex, 2));
  g.computeVertexNormals();
  return g;
}

/**
 * One picture's frame: the moulding and the panel it hangs on. Cut to the size
 * of the picture -- a small panel gets a proportionally narrower frame than a
 * monumental canvas.
 */
function buildFrame(matFrame, w, h, cfg) {
  const g = new THREE.Group();
  const scale = Math.max(0.6, Math.min(1.25, (w + h) / 3.4));
  const D = (cfg.depth || 0.13) * scale;
  const hw = w / 2, hh = h / 2;
  const sec = sectionOf(cfg.section, scale, cfg.smooth);
  const U = sec.reduce((m, p) => Math.max(m, p[0]), 0);

  const ring = new THREE.Mesh(ringGeometry(hw, hh, sec, D), matFrame);
  ring.castShadow = true; ring.receiveShadow = true;
  g.add(ring);

  const bb = new THREE.Mesh(
    new THREE.BoxGeometry(2 * (hw + U), 2 * (hh + U), 0.03 * scale), matFrame);
  bb.position.z = -0.008;
  bb.receiveShadow = true;
  g.add(bb);
  return g;
}

/* Sections are authored at the size a museum frame is actually cut, in metres
   out from the sight edge; `scale` then trims the whole thing to the picture. */
function sectionOf(sec, scale, iters) {
  let p = sec;
  for (let i = 0; i < (iters === undefined ? 2 : iters); i++) p = chaikin(p);
  return p.map(([u, z]) => [u * scale, z]);
}

const FRAME_PRESETS = {
  /* A carved giltwood section: a bead at the sight edge, a cyma recta rising to
     the crest, and an ovolo falling away to a rounded back. The crest sits at
     the front, so the light runs up the moulding and stops. */
  ornate: {
    depth: 0.135,
    section: [
      [0, 0.00], [0, 0.30], [0.010, 0.50], [0.026, 0.72], [0.046, 0.90],
      [0.070, 1.00], [0.094, 0.93], [0.112, 0.76], [0.126, 0.55],
      [0.134, 0.32], [0.136, 0.14], [0.130, 0.04], [0.118, 0.00]
    ]
  },
  /* Imperial: a broad flat fillet band running around the room, and the front
     edge standing higher at the outside than at the picture, so the canvas
     sits down in a well and the sight edge throws it into shadow. */
  roman: {
    depth: 0.12,
    section: [
      [0, 0.00], [0, 0.26], [0.012, 0.46], [0.030, 0.56], [0.075, 0.58],
      [0.120, 0.62], [0.146, 0.78], [0.158, 1.00], [0.162, 0.70],
      [0.160, 0.30], [0.152, 0.10], [0.140, 0.00]
    ]
  },
  /* A slim flat section with the outer corner taken off square: what a modern
     hang uses, and the only one here that does not pretend to be carved. */
  plain: {
    depth: 0.085,
    section: [
      [0, 0.00], [0, 0.52], [0.008, 0.86], [0.022, 1.00], [0.048, 1.00],
      [0.066, 0.92], [0.074, 0.66], [0.075, 0.30], [0.072, 0.08], [0.062, 0.00]
    ]
  },
  /* The monumental: a double ogee, two crests with a channel cut between them,
     deep enough that the second one is in shadow by the time you have walked
     past it. Big canvas, big timber. */
  baroque: {
    depth: 0.16,
    section: [
      [0, 0.00], [0, 0.34], [0.014, 0.52], [0.022, 0.74], [0.038, 0.92],
      [0.062, 1.00], [0.084, 0.88], [0.098, 0.70], [0.112, 0.86],
      [0.132, 1.00], [0.156, 0.86], [0.170, 0.58], [0.175, 0.30],
      [0.170, 0.10], [0.156, 0.00]
    ]
  }
};

/* ------------------------------------------------------- painting surfaces */

function buildPaintingMesh(painting, material) {
  /* stretched canvas: scalloped edges, slight overall buckle */
  const { w, h } = painting;
  const geo = new THREE.PlaneGeometry(w, h, Math.max(8, Math.round(w * 12)), Math.max(8, Math.round(h * 12)));
  const pos = geo.attributes.position;
  const rnd = Art.mulberry32(painting.seed || 1);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const ex = Math.max(0, Math.abs(x) - w / 2 + 0.03) / 0.03;
    const ey = Math.max(0, Math.abs(y) - h / 2 + 0.03) / 0.03;
    const edge = Math.pow(Math.max(ex, ey), 2);
    pos.setZ(i, -edge * 0.012 + Math.sin(x * 30 + y * 21) * 0.0007 + (rnd() - 0.5) * 0.0004);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/* Brass picture light centered above a frame. */
/* Additive spill card for the picture fixtures: a square canvas whose radial
   gradient reaches alpha 0 at its inscribed ellipse, so scaling the plane
   non-uniformly cannot leave a hard rectangular edge. */
let _poolTex = null;
function lightPoolTexture() {
  if (_poolTex) return _poolTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S * 0.34, 0, S / 2, S * 0.34, S * 0.5);
  g.addColorStop(0, 'rgba(255,226,176,0.15)');
  g.addColorStop(0.35, 'rgba(255,214,158,0.075)');
  g.addColorStop(0.72, 'rgba(232,186,126,0.022)');
  g.addColorStop(1, 'rgba(200,150,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  _poolTex = new THREE.CanvasTexture(c);
  _poolTex.colorSpace = THREE.SRGBColorSpace;
  return _poolTex;
}

/* ----------------------------------- Moroccan pierced-brass fanous lamps */

let _piercedTex = null;
function piercedBrassTexture() {
  if (_piercedTex) return _piercedTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, '#b58d42'); g.addColorStop(0.5, '#8f6b2c'); g.addColorStop(1, '#6e501e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);

  /* punch 8-point khatam star & pinprick filigree holes so inner amber light shines through */
  ctx.globalCompositeOperation = 'destination-out';
  const punchStar = (cx, cy, r) => {
    for (const rot of [0, Math.PI / 4]) {
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = rot + k * Math.PI / 2 + Math.PI / 4;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }
  };
  const cols = 4, rows = 3;
  for (let iy = 0; iy < rows; iy++) {
    for (let ix = 0; ix < cols; ix++) {
      const cx = (ix + 0.5) * (S / cols), cy = (iy + 0.5) * (S / rows);
      punchStar(cx, cy, S * 0.058);
      for (let p = 0; p < 8; p++) {
        const a = p * Math.PI / 4;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * S * 0.088, cy + Math.sin(a) * S * 0.088, 2.8, 0, 7);
        ctx.fill();
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  _piercedTex = canvasTexture(c, { wrap: THREE.RepeatWrapping });
  return _piercedTex;
}

let _piercedMat = null;
function getPiercedBrassMat() {
  if (_piercedMat) return _piercedMat;
  _piercedMat = new THREE.MeshStandardMaterial({
    map: piercedBrassTexture(), alphaTest: 0.45, side: THREE.DoubleSide,
    color: 0xd4aa58, metalness: 0.92, roughness: 0.30, envMapIntensity: 1.2
  });
  return _piercedMat;
}

/* Builds one suspended octagonal Moroccan pierced-brass fanous lantern of scale `s`
   with its top suspension ring at local y = 0 and hanging down along -y. */
function buildFanousUnit(matBrass, matBrassHot, s) {
  const g = new THREE.Group();
  const pMat = getPiercedBrassMat();
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffd68a });

  /* top suspension ring + scalloped conical dome cap */
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032 * s, 0.006 * s, 6, 14), matBrass);
  ring.position.y = -0.025 * s;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * s, 0.068 * s, 0.07 * s, 8), matBrass);
  neck.position.y = -0.08 * s;
  const dome = new THREE.Mesh(new THREE.ConeGeometry(0.165 * s, 0.16 * s, 8, 1, true), pMat);
  dome.position.y = -0.18 * s;
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(0.172 * s, 0.155 * s, 0.028 * s, 8), matBrass);
  cornice.position.y = -0.265 * s;

  /* 8-sided pierced-brass filigree drum + warm glowing amber candle core inside */
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.148 * s, 0.118 * s, 0.28 * s, 8, 1, true), pMat);
  body.position.y = -0.415 * s;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.092 * s, 0.076 * s, 0.22 * s, 10), coreMat);
  core.position.y = -0.415 * s;
  const flameHalo = new THREE.Mesh(new THREE.SphereGeometry(0.065 * s, 10, 8), matBrassHot);
  flameHalo.position.y = -0.41 * s;

  /* tapered lower cup + turned Moroccan teardrop finial */
  const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(0.126 * s, 0.105 * s, 0.026 * s, 8), matBrass);
  baseRim.position.y = -0.565 * s;
  const cup = new THREE.Mesh(new THREE.ConeGeometry(0.105 * s, 0.11 * s, 8), matBrass);
  cup.rotation.x = Math.PI;
  cup.position.y = -0.63 * s;
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.024 * s, 10, 8), matBrass);
  bead.position.y = -0.70 * s;
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.016 * s, 0.065 * s, 8), matBrass);
  spike.rotation.x = Math.PI;
  spike.position.y = -0.74 * s;

  g.add(ring, neck, dome, cornice, body, core, flameHalo, baseRim, cup, bead, spike);
  return g;
}

/* Moroccan pierced-brass fanous picture lamp above each artwork (replaces the
   modern cylindrical bar): carved wall rosette, curved wrought-brass arabesque
   scroll arm, hanging pierced-brass fanous lantern, and warm filigree light pool. */
function buildPictureLight(matBrass, matBrassHot, w, topY) {
  const g = new THREE.Group();

  /* octagonal carved brass wall medallion */
  const rosA = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.022, 8), matBrass);
  rosA.rotation.x = Math.PI / 2;
  rosA.position.set(0, 0.16, 0.01);
  const rosB = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.032, 8), matBrass);
  rosB.rotation.x = Math.PI / 2;
  rosB.position.set(0, 0.16, 0.025);
  g.add(rosA, rosB);

  /* graceful Moroccan S-scroll wrought-brass bracket arm curving out over the frame */
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.16, 0.02),
    new THREE.Vector3(0, 0.24, 0.11),
    new THREE.Vector3(0, 0.27, 0.23),
    new THREE.Vector3(0, 0.22, 0.30)
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.012, 8, false), matBrass);
  g.add(arm);

  /* decorative under-scroll arabesque curl */
  const curlCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.09, 0.02),
    new THREE.Vector3(0, 0.13, 0.10),
    new THREE.Vector3(0, 0.21, 0.17),
    new THREE.Vector3(0, 0.17, 0.12)
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curlCurve, 14, 0.0075, 6, false), matBrass));

  /* flanking brass arabesque wing scrolls for wider canvases */
  const wingSpan = Math.min(0.46, w * 0.32);
  for (const sgn of [-1, 1]) {
    const wc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.16, 0.03),
      new THREE.Vector3(sgn * wingSpan * 0.55, 0.19, 0.09),
      new THREE.Vector3(sgn * wingSpan, 0.14, 0.13)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(wc, 12, 0.007, 6, false), matBrass));
    /* petite side drop finials on wide frames */
    const drop = buildFanousUnit(matBrass, matBrassHot, 0.36);
    drop.position.set(sgn * wingSpan, 0.14, 0.13);
    g.add(drop);
  }

  /* central suspended pierced-brass Moroccan fanous lantern */
  const lantern = buildFanousUnit(matBrass, matBrassHot, 0.62);
  lantern.position.set(0, 0.22, 0.30);
  g.add(lantern);

  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.max(1.6, w * 2.4), 1.85),
    new THREE.MeshBasicMaterial({
      map: lightPoolTexture(), transparent: true, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, opacity: 0.16
    })
  );
  pool.position.set(0, -0.34, 0.13);
  pool.renderOrder = 3;
  g.userData.lightPool = pool;
  g.add(pool);
  g.position.set(0, topY, 0.02);
  return g;
}

/* Grand suspended Moroccan Thuraya / Fanous chandeliers along the gallery axis
   + pierced-brass Moroccan mihrab wall sconces along the pilasters. */
function buildMoroccanGalleryLamps(mats) {
  const g = new THREE.Group();
  const pMat = getPiercedBrassMat();
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffd992 });

  /* 1. Four suspended Riad chandeliers along the central axis */
  for (const cz of [14.5, 2.5, -9.5, -21.0]) {
    const ch = new THREE.Group();
    const topY = ROOM.height + 0.02;
    const dropLen = 1.18;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.09, 8), mats.brass);
    canopy.rotation.x = Math.PI;
    canopy.position.y = topY - 0.04;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, dropLen, 8), mats.brass);
    chain.position.y = topY - dropLen / 2;
    ch.add(canopy, chain);

    const anchorY = topY - dropLen;
    /* central royal fanous drum */
    const mainFanous = buildFanousUnit(mats.brass, mats.brassHot, 1.38);
    mainFanous.position.y = anchorY;
    ch.add(mainFanous);

    /* octagonal brass thuraya wheel carrying 6 petite satellite fanous drops */
    const wheelY = anchorY - 0.36;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.013, 8, 24), mats.brass);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = wheelY;
    ch.add(wheel);
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      const rx = Math.cos(a) * 0.46, rz = Math.sin(a) * 0.46;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.46, 6), mats.brass);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = -a;
      spoke.position.set(rx * 0.5, wheelY, rz * 0.5);
      const mini = buildFanousUnit(mats.brass, mats.brassHot, 0.44);
      mini.position.set(rx, wheelY, rz);
      ch.add(spoke, mini);
    }

    const lamp = new THREE.PointLight(0xffbe68, 7.5, 16, 2);
    lamp.position.set(0, wheelY - 0.15, 0);
    ch.add(lamp);
    ch.position.set(0, 0, cz);
    g.add(ch);
  }

  /* 2. Pierced-brass Moroccan mihrab wall sconces on alternating pilasters */
  for (const side of [-1, 1]) {
    for (const pz of [14, 6, -2, -10, -18]) {
      const sc = new THREE.Group();
      const x = side * (ROOM.halfW - 0.20);
      const backPlate = box(0.025, 0.38, 0.22, mats.brass, 0, 2.74, 0);
      /* half-octagonal pierced brass sconce shield + conical brass crest */
      const shield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.088, 0.26, 6, 1, true, 0, Math.PI),
        pMat
      );
      shield.rotation.y = side < 0 ? 0 : Math.PI;
      shield.position.set(-side * 0.02, 2.74, 0);
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.13, 6, 1, false, 0, Math.PI), mats.brass);
      crest.rotation.y = side < 0 ? 0 : Math.PI;
      crest.position.set(-side * 0.02, 2.93, 0);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.12, 6, 1, false, 0, Math.PI), mats.brass);
      tail.rotation.x = Math.PI;
      tail.rotation.y = side < 0 ? Math.PI : 0;
      tail.position.set(-side * 0.02, 2.55, 0);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), coreMat);
      inner.position.set(-side * 0.05, 2.74, 0);
      sc.add(backPlate, shield, crest, tail, inner);

      if (Math.abs(pz) === 6 || pz === -18) {
        const wl = new THREE.PointLight(0xffb85e, 3.2, 7.5, 2);
        wl.position.set(-side * 0.22, 2.74, 0);
        sc.add(wl);
      }
      sc.position.set(x, 0, pz);
      g.add(sc);
    }
  }
  return g;
}

/* ---------------- High rectangular shubbak windows opposite each artwork */

function exteriorSkyCanvas(W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffe8aa');
  g.addColorStop(0.55, '#ffcc74');
  g.addColorStop(1, '#f4a24e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sg = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, W * 0.52);
  sg.addColorStop(0, 'rgba(255,253,238,1)');
  sg.addColorStop(0.45, 'rgba(255,232,176,.75)');
  sg.addColorStop(1, 'rgba(255,180,88,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
  return c;
}

function clerestoryLeafTex(colA, colB) {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.beginPath();
  ctx.moveTo(S * 0.5, S * 0.96);
  ctx.bezierCurveTo(S * 0.12, S * 0.80, S * 0.10, S * 0.38, S * 0.5, S * 0.04);
  ctx.bezierCurveTo(S * 0.90, S * 0.38, S * 0.88, S * 0.80, S * 0.5, S * 0.96);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, S, S * 0.6, 0);
  g.addColorStop(0, colA); g.addColorStop(1, colB);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(218,242,152,.5)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(S * 0.5, S * 0.94); ctx.lineTo(S * 0.5, S * 0.08); ctx.stroke();
  return canvasTexture(c, {});
}

function makeCurvedLeafGeo() {
  const geo = new THREE.PlaneGeometry(1, 1.35, 2, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, Math.abs(x) * 0.22 - Math.pow((y + 0.67) / 1.35, 2) * 0.26);
  }
  geo.translate(0, 0.60, 0);
  geo.computeVertexNormals();
  return geo;
}

let _beamTex = null;
function clerestoryBeamTex() {
  if (_beamTex) return _beamTex;
  const W = 192, H = 384;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  /* y=0 is at the high rectangular window, y=H lands softly on the opposite art */
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const env = Math.sin(Math.min(1, v * 6.0) * Math.PI * 0.5) * (0.92 - 0.58 * v) * Math.sin((1 - v * 0.82) * Math.PI * 0.5);
    const g = ctx.createLinearGradient(0, y, W, y);
    g.addColorStop(0, 'rgba(255,204,116,0)');
    g.addColorStop(0.24, 'rgba(255,212,132,' + (env * 0.032).toFixed(4) + ')');
    g.addColorStop(0.50, 'rgba(255,228,162,' + (env * 0.062).toFixed(4) + ')');
    g.addColorStop(0.76, 'rgba(255,212,132,' + (env * 0.032).toFixed(4) + ')');
    g.addColorStop(1, 'rgba(255,204,116,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, W, 1);
  }
  _beamTex = canvasTexture(c, {});
  return _beamTex;
}

let _shubbakLandingTex = null;
function shubbakLandingTex() {
  if (_shubbakLandingTex) return _shubbakLandingTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  /* Warm rectangular sunlight patch landing squarely over the artwork, with
     soft blurred shubbak grille shadow bars visible on the outer plaster margin */
  const g = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.08, S * 0.5, S * 0.5, S * 0.49);
  g.addColorStop(0, 'rgba(255,224,158,.055)');
  g.addColorStop(0.55, 'rgba(255,210,134,.042)');
  g.addColorStop(0.84, 'rgba(245,188,104,.018)');
  g.addColorStop(1, 'rgba(220,160,80,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  /* Subtle outer-edge shubbak grille bars (kept clear of the middle 62% so the painting itself isn't striped) */
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 5;
  for (const f of [0.22, 0.36, 0.64, 0.78]) {
    ctx.beginPath(); ctx.moveTo(S * f, S * 0.08); ctx.lineTo(S * f, S * 0.22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S * f, S * 0.78); ctx.lineTo(S * f, S * 0.92); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  _shubbakLandingTex = canvasTexture(c, {});
  return _shubbakLandingTex;
}

/* Builds a normal rectangular clerestory window just under the ceiling height
   opposite each artwork, fitted with an old turned-wood Moroccan shubbak grille,
   exterior branches & leaves growing IN from outside through the grille, and
   warm sunlight beams + SpotLights landing directly on each artwork. */
function buildClerestoryWindows(paintings, mats, rnd) {
  const root = new THREE.Group();

  const skyTex = canvasTexture(exteriorSkyCanvas(256, 160), {});
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, color: new THREE.Color(1.38, 1.20, 0.92) });
  const revealMat = new THREE.MeshStandardMaterial({
    color: 0xe6d6bc, roughness: 0.88, metalness: 0, emissive: 0x6b4a26, emissiveIntensity: 0.32
  });
  const oldWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3b2414, roughness: 0.84, metalness: 0.06, envMapIntensity: 0.55
  });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x46321e, roughness: 0.92, metalness: 0 });
  const leafGeo = makeCurvedLeafGeo();
  const leafMats = [
    ['#21491b', '#447e34'],
    ['#2d5d24', '#5d9a3e'],
    ['#3c702c', '#7eb449'],
    ['#4a7d30', '#96c656']  /* backlit exterior sun-leaves */
  ].map(([a, b], idx) => new THREE.MeshStandardMaterial({
    map: clerestoryLeafTex(a, b), alphaTest: 0.38, side: THREE.DoubleSide,
    roughness: 0.52, metalness: 0.02,
    emissive: idx >= 2 ? 0x3d5216 : 0x1b2b0d, emissiveIntensity: 0.36
  }));

  const beamTex = clerestoryBeamTex();
  const landTex = shubbakLandingTex();

  paintings.forEach((e, idx) => {
    const isFront = e.wall === 'F';
    const W = CLERESTORY.w;
    const H = isFront ? CLERESTORY.frontH : CLERESTORY.h;

    /* Window position on the exact opposite wall of artwork `e` */
    let wx, wy, wz, rotY;
    if (isFront) {
      wx = 0; wy = CLERESTORY.frontCy; wz = ROOM.zFront;
      rotY = Math.PI; /* local +z points -Z into the room, -z points +Z outside */
    } else {
      const wSide = -e.side; /* opposite wall! */
      wx = wSide * ROOM.halfW; wy = CLERESTORY.cy; wz = e.z;
      rotY = wSide < 0 ? Math.PI / 2 : -Math.PI / 2; /* local +z points into the room */
    }

    const win = new THREE.Group();
    win.position.set(wx, wy, wz);
    win.rotation.y = rotY;

    /* 1. Recessed exterior chamber (local z = 0 back to -0.46) + glowing exterior sky */
    const d = 0.46;
    win.add(box(W + 0.16, 0.08, d, revealMat, 0, H / 2 + 0.04, -d / 2));
    win.add(box(W + 0.16, 0.08, d, revealMat, 0, -H / 2 - 0.04, -d / 2));
    win.add(box(0.08, H + 0.16, d, revealMat, -W / 2 - 0.04, 0, -d / 2));
    win.add(box(0.08, H + 0.16, d, revealMat, W / 2 + 0.04, 0, -d / 2));
    const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.08, H + 0.08), skyMat);
    skyPlane.position.set(0, 0, -0.43);
    win.add(skyPlane);

    /* 2. Normal rectangular aged cedarwood window casing & weathered sill */
    const ft = 0.065;
    win.add(box(W + ft * 2 + 0.08, ft, 0.16, oldWoodMat, 0, H / 2 + ft / 2, 0.02));
    win.add(box(W + ft * 2 + 0.14, ft * 1.15, 0.22, oldWoodMat, 0, -H / 2 - ft / 2, 0.04)); /* sill */
    win.add(box(ft, H, 0.15, oldWoodMat, -W / 2 - ft / 2, 0, 0.02));
    win.add(box(ft, H, 0.15, oldWoodMat, W / 2 + ft / 2, 0, 0.02));

    /* 3. Old Moroccan shubbak window grille (turned wooden spindles + cylindrical/spherical bosses) */
    const gz = -0.17;
    const nV = 7, nH = 3;
    const vPos = [], hPos = [];
    for (let i = 1; i <= nV; i++) {
      const sx = -W / 2 + (W * i) / (nV + 1);
      vPos.push(sx);
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, H, 8), oldWoodMat);
      sp.position.set(sx, 0, gz);
      win.add(sp);
    }
    for (let j = 1; j <= nH; j++) {
      const sy = -H / 2 + (H * j) / (nH + 1);
      hPos.push(sy);
      const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, W, 8), oldWoodMat);
      rl.rotation.z = Math.PI / 2;
      rl.position.set(0, sy, gz);
      win.add(rl);
    }
    /* turned shubbak bobbins & bosses at every crossing + mid-span beads */
    const bossGeo = new THREE.SphereGeometry(0.021, 8, 6);
    const bobbinGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.042, 8);
    for (const sx of vPos) {
      for (const sy of hPos) {
        const b = new THREE.Mesh(bossGeo, oldWoodMat);
        b.position.set(sx, sy, gz);
        win.add(b);
      }
      for (let j = 0; j <= nH; j++) {
        const my = -H / 2 + (H * (j + 0.5)) / (nH + 1);
        const bob = new THREE.Mesh(bobbinGeo, oldWoodMat);
        bob.position.set(sx, my, gz);
        win.add(bob);
      }
    }

    /* 4. Exterior branches & sunlit green leaves coming IN from outside (local z = -0.37 -> +0.06)
       through the gaps of the old shubbak window grille! */
    const extBranches = [
      /* upper-left exterior branch reaching down and inward through the shubbak bars */
      [[-W * 0.44, H * 0.46, -0.37], [-W * 0.30, H * 0.26, -0.24], [-W * 0.18, H * 0.08, -0.06], [-W * 0.12, -H * 0.08, 0.05]],
      /* upper-right exterior branch reaching inward */
      [[W * 0.42, H * 0.45, -0.36], [W * 0.26, H * 0.22, -0.22], [W * 0.14, H * 0.04, -0.05], [W * 0.08, -H * 0.10, 0.04]],
      /* top-centre exterior vine peeking over the upper shubbak rail from outside */
      [[-W * 0.08, H * 0.48, -0.38], [0.02, H * 0.30, -0.20], [0.06, H * 0.16, -0.04]],
      /* side exterior sprig coming in from the lower corner */
      [[(idx % 2 ? 1 : -1) * W * 0.46, -H * 0.12, -0.36], [(idx % 2 ? 1 : -1) * W * 0.28, -H * 0.20, -0.16], [(idx % 2 ? 1 : -1) * W * 0.16, -H * 0.26, 0.02]]
    ];
    extBranches.forEach((pts, bi) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      win.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, bi < 2 ? 0.013 : 0.009, 6, false), barkMat));
      const leafN = bi < 2 ? 18 : 11;
      for (let k = 0; k < leafN; k++) {
        const t = (k + rnd() * 0.6) / leafN;
        const pt = curve.getPoint(Math.min(1, t));
        const lf = new THREE.Mesh(leafGeo, leafMats[Math.floor(rnd() * leafMats.length)]);
        const sz = (0.068 + rnd() * 0.055) * (1.05 - t * 0.2);
        lf.scale.set(sz, sz * (0.9 + rnd() * 0.25), sz);
        lf.position.set(pt.x + (rnd() - 0.5) * 0.07, pt.y + (rnd() - 0.5) * 0.06, pt.z + (rnd() - 0.5) * 0.04);
        /* orient leaves reaching inward (+z) and drooping naturally */
        lf.rotation.set(0.65 + rnd() * 0.75, (rnd() - 0.5) * 1.8, (rnd() - 0.5) * 1.4);
        win.add(lf);
      }
    });

    root.add(win);

    /* 5. Make the window's warm Moroccan sunlight land directly on its opposite artwork! */
    const artTarget = new THREE.Vector3(isFront ? 0 : e.side * ROOM.wallX, e.cy, e.z);
    const beamOrigin = isFront
      ? new THREE.Vector3(0, CLERESTORY.frontCy - 0.1, -17.5) /* emerges beneath the carved ceiling lattice onto La Joconde */
      : new THREE.Vector3(wx - (-e.side) * 0.06, wy - 0.06, wz);

    /* Volumetric sunbeam shaft tapering onto the artwork */
    const bVec = beamOrigin.clone().sub(artTarget); /* points UP from art to window */
    const bLen = bVec.length();
    const bMid = beamOrigin.clone().add(artTarget).multiplyScalar(0.5);
    const bQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), bVec.clone().normalize());
    const artSpan = Math.max(e.w, e.h) * 1.25;

    for (const roll of [0, 1.05]) {
      const sg = new THREE.PlaneGeometry(1, bLen, 1, 1);
      const sp = sg.attributes.position;
      for (let k = 0; k < sp.count; k++) {
        const atWin = sp.getY(k) > 0;
        sp.setX(k, sp.getX(k) * (atWin ? W * 0.92 : artSpan));
      }
      sg.computeVertexNormals();
      const bm = new THREE.MeshBasicMaterial({
        map: beamTex, transparent: true, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide, opacity: roll === 0 ? 0.20 : 0.12
      });
      const shaft = new THREE.Mesh(sg, bm);
      shaft.position.copy(bMid);
      shaft.quaternion.copy(bQuat)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll));
      shaft.renderOrder = 4;
      root.add(shaft);
    }

    /* Dedicated SpotLight from the window direction landing squarely on the artwork */
    /* Museum framing projector: a warm 3000 K spot hung from the ceiling coffer
       ~1.9 m out from the wall (the classic 30-degree gallery aiming angle), its
       cone sized to just overfill the frame, with a soft penumbra so the pool
       melts into the wall instead of ending in a hard stage edge. */
    const k = (e.light != null ? e.light : 1);
    const projOrigin = isFront
      ? new THREE.Vector3(0, ROOM.height - 0.48, e.z + 2.55)
      : new THREE.Vector3(e.side * (ROOM.wallX - 1.65), ROOM.height - 0.48, e.z);
    const projDist = projOrigin.distanceTo(artTarget);
    const projHalf = Math.atan((Math.hypot(e.w, e.h) * 0.5 * 1.08) / projDist);
    const winSpot = new THREE.SpotLight(0xfff5e6, 20.0 * k, 16, Math.min(0.88, projHalf * 1.05), 0.48, 1.2);
    winSpot.position.copy(projOrigin);
    winSpot.target.position.copy(artTarget);
    root.add(winSpot, winSpot.target);
    /* a fine fill from the opposite quarter keeps the shadow side of the
       impasto readable without flattening the modelling */
    const fillSpot = new THREE.SpotLight(0xffedd6, 5.0 * k, 16, Math.min(0.95, projHalf * 1.25), 0.9, 1.2);
    fillSpot.position.set(isFront ? 1.6 : e.side * (ROOM.wallX - 3.2), ROOM.height - 0.7, e.z + (isFront ? 3.2 : 1.7));
    fillSpot.target.position.copy(artTarget);
    root.add(fillSpot, fillSpot.target);

    /* Projected rectangular shubbak window sunlight patch resting over the artwork */
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(e.w + 0.95, e.h + 0.85),
      new THREE.MeshBasicMaterial({
        map: landTex, transparent: true, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide, opacity: 0.04 * k
      })
    );
    if (isFront) {
      patch.position.set(0, e.cy, e.z + 0.055);
    } else {
      patch.position.set(e.side * (ROOM.wallX - 0.055), e.cy, e.z);
      patch.rotation.y = e.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    patch.renderOrder = 3;
    root.add(patch);
  });

  return root;
}

window.Museum = {
  ROOM, CLERESTORY, buildMaterials, makeEnvironment, buildSideWall, buildPanel, buildEndWalls,
  buildCeiling, buildFurniture, buildMoroccanGalleryLamps, buildClerestoryWindows,
  buildFrame, buildPictureLight, FRAME_PRESETS,
  buildPaintingMesh, canvasTexture, noiseCanvas, wallCanvas, panelBackCanvas,
  zelligeCanvases, strapReliefCanvas, horseshoePts, archBandGeo, panelBacks
};

})();
