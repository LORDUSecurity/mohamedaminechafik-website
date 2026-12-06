/* ────────────────────────────────────────────────────────── day-glaze.js ──
   Daylight ceramic glazing, procedural PBR-style material maps, cohesive
   per-set pack coloring, choreographed laying animation, and sunlit cursor
   shimmer consuming MASH_DAY piece-sets.

   - Five-color ceramic palettes translated directly from the five dark-mode
     INKS (`lamp`, `indigo`, `verda`, `ember`, `seal`), plus one optional neutral
     filler (`offwhite`, `charcoal`, `umber`, `auto`, or `none`).
   - By default (`Solid Sets`), each piece set receives the exact number of
     colors it needs (one unified glaze per set), while choosing a color pack
     or randomizing rolls a fresh permutation across sets so each roll shifts
     which pack hues dress which stars and bands.
   - Pre-baked periodic 256x256 material maps composited with physical cut-stone
     bevel lighting and dual settled offscreen buffers (background layer +
     foreground stones).
   - Daylight cursor effect: moving the pointer sweeps a warm sunlit specular
     glaze reflection across nearby cut stones and highlights the hovered piece;
     clicking ripples a localized re-glaze wave outward. */
(function () {
  'use strict';

  const STORAGE_KEY = 'lordu.dayglaze.v3';

  /* Disciplined architectural Moroccan mineral zellij palettes — cohesive
     tonal families paired with clean limestone filler for gallery restraint */
  const DAY_PALETTES = {
    lamp:   ['#c9a227', '#a68218', '#e3cf8b', '#4d5561', '#cbc3b2'],
    indigo: ['#234a7c', '#436da3', '#7d9fc7', '#2b394d', '#d4dde8'],
    verda:  ['#1e6456', '#3d8475', '#7db0a4', '#26423d', '#d4e3de'],
    ember:  ['#9b3b30', '#bc6456', '#d69d8e', '#3c3330', '#e3d6cf'],
    seal:   ['#242830', '#484f5c', '#7c8491', '#c7cbd1', '#b59224']
  };

  const FILLERS = {
    auto:     { name: 'Auto filler', title: 'Pairs clean gallery limestone white (or obsidian for Seal) on the ground set' },
    offwhite: { name: 'Limestone',   hex: '#f6f6f2', title: 'Clean Fez limestone-white filler' },
    charcoal: { name: 'Charcoal',    hex: '#20242b', title: 'Deep manganese charcoal filler' },
    umber:    { name: 'Stone umber', hex: '#7a7064', title: 'Muted architectural stone umber filler' },
    none:     { name: 'No filler',   hex: null,      title: 'Distribute glaze tones across every set' }
  };

  const TEXTURES = [
    { v: 'glaze',   name: 'Fez Kiln Glaze',  title: 'Glossy kiln-pooled enamel with hand-cut ceramic bevels' },
    { v: 'crackle', name: 'Antique Crackle', title: 'Cellular aged faience craquelure with warm glaze depth' },
    { v: 'marble',  name: 'Veined Marble',   title: 'Domain-warped calcite & mineral stone veins' },
    { v: 'stone',   name: 'Chiselled Stone', title: 'Natural porous limestone with sunlit tool-cut bevels' },
    { v: 'clay',    name: 'Tadelakt Clay',   title: 'Burnished earthen plaster mottling with mineral grog' },
    { v: 'relief',  name: 'Carved Relief',   title: 'Molded recessed ceramic basin with cast rim shadow' }
  ];

  const ANIMS = [
    { v: 'wave',    name: 'Diagonal Wave',  title: 'Sweeping diagonal masonry wave corner to corner' },
    { v: 'bloom',   name: 'Radial Bloom',   title: 'Expands outward in a ring from the hero centerpiece' },
    { v: 'sets',    name: 'By Piece Set',   title: 'Maalem order: focal stars first, surrounds next, ground last' },
    { v: 'rows',    name: 'Courses',        title: 'Serpentine horizontal courses swept row by row' },
    { v: 'scatter', name: 'Kiln Sparkle',   title: 'Seeded organic mosaic scatter settling from top to bottom' }
  ];

  const COLORINGS = [
    { v: 'set',     name: 'Solid Sets',    title: 'One unified ink color per set, shuffled fresh across the chosen pack on each roll' },
    { v: 'shuffle', name: 'Shuffled Sets', title: 'Pieces within each chromatic set alternate between assigned ink glazes' },
    { v: 'mosaic',  name: 'Full Mosaic',   title: 'Shuffles all 5 ink glazes freely across every chromatic stone' }
  ];

  const DEFAULTS = {
    filler:   'auto',
    coloring: 'set',
    tex:      'crackle',
    anim:     'wave',
    line:     220,
    relief:   76,
    kiln:     20,
    pace:     3.0,
    seed:     0x5A17
  };

  const state = loadState();

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function loadState() {
    const s = Object.assign({}, DEFAULTS);
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (FILLERS[raw.filler]) s.filler = raw.filler;
        if (COLORINGS.some(o => o.v === raw.coloring)) s.coloring = raw.coloring;
        if (TEXTURES.some(o => o.v === raw.tex)) s.tex = raw.tex;
        if (ANIMS.some(o => o.v === raw.anim)) s.anim = raw.anim;
        if (Number.isFinite(+raw.line))   s.line   = clamp(+raw.line, 40, 220);
        if (Number.isFinite(+raw.relief)) s.relief = clamp(+raw.relief, 0, 100);
        if (Number.isFinite(+raw.kiln))   s.kiln   = clamp(+raw.kiln, 0, 100);
        if (Number.isFinite(+raw.pace))   s.pace   = clamp(+raw.pace, 1.0, 7.0);
        if (Number.isFinite(+raw.seed))   s.seed   = (raw.seed | 0) & 0xffff;
      }
    } catch (e) { /* ignore storage restrictions */ }
    return s;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  /* ── Color conversion helpers ────────────────────────────────────────── */
  function hexToRgb(hex) {
    let h = String(hex || '#e2b714').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const l = (mx + mn) * 0.5;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }

  function hslCss(h, s, l, a) {
    const hh = ((h % 360) + 360) % 360;
    const ss = clamp(s * 100, 0, 100);
    const ll = clamp(l * 100, 0, 100);
    return a == null
      ? 'hsl(' + hh.toFixed(1) + ' ' + ss.toFixed(1) + '% ' + ll.toFixed(1) + '%)'
      : 'hsla(' + hh.toFixed(1) + ' ' + ss.toFixed(1) + '% ' + ll.toFixed(1) + '% / ' + clamp(a, 0, 1).toFixed(3) + ')';
  }

  function hslToHex(h, s, l) {
    const hh = (((h % 360) + 360) % 360) / 360;
    const ss = clamp(s, 0, 1), ll = clamp(l, 0, 1);
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    const hue = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const r = Math.round(hue(hh + 1 / 3) * 255);
    const g = Math.round(hue(hh) * 255);
    const b = Math.round(hue(hh - 1 / 3) * 255);
    return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  function paletteFor(inkName) {
    return (DAY_PALETTES[inkName] || DAY_PALETTES.lamp).slice();
  }

  function resolveFillerHex(inkName) {
    const f = state.filler;
    if (f === 'none') return null;
    if (f === 'auto') {
      return inkName === 'seal' ? FILLERS.charcoal.hex : FILLERS.offwhite.hex;
    }
    return (FILLERS[f] && FILLERS[f].hex) || FILLERS.offwhite.hex;
  }

  function hash3(a, b, c) {
    let h = ((a * 374761393) + (b * 668265263) + (c * 2147483647)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* Deterministically permute the chosen pack's colors per (seed, inkName) */
  function permutedPalette(glazes, seed, inkName) {
    const arr = glazes.slice();
    let inkHash = 17;
    const str = String(inkName || 'lamp');
    for (let i = 0; i < str.length; i++) inkHash = (inkHash * 31 + str.charCodeAt(i)) | 0;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = ((hash3(seed, inkHash, i) * (i + 1)) | 0) % (i + 1);
      const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  /* ── Set-role mapping & cohesive per-set pack color assignment ───────── */
  const GROUND_BY_PATTERN = {
    'star-cross': 'salib',
    'sebka':      'ktaf',
    'shubbak':    'shamsa',
    'rosette12':  'lawza',
    'rosette16':  'warka',
    'khatam12':   'saft',
    'itidal':     'sharit',
    'mubakkar':   'lawza',
    'kawkab':     'lawza',
    'sitt':       'lawza',
    'qusur':      'mihrab',
    'zellij':     'petal',
    'najm':       'farj',
    'warda12':    'field',
    'musaddas':   'dawwar',
    'nakhla':     'farj'
  };

  function buildColorPlan(m, inkName) {
    const glazes = paletteFor(inkName);
    const perm = permutedPalette(glazes, state.seed, inkName);
    const fillerHex = resolveFillerHex(inkName);
    const sets = m.sets || [];

    const stats = new Map();
    for (let i = 0; i < sets.length; i++) {
      stats.set(sets[i].id, { id: sets[i].id, count: 0, totalArea: 0, order: i });
    }
    for (let i = 0; i < m.pieces.length; i++) {
      const p = m.pieces[i];
      const st = stats.get(p.set);
      if (st) { st.count++; st.totalArea += p.area; }
    }

    let groundId = GROUND_BY_PATTERN[m.id];
    if (!groundId || !stats.has(groundId) || stats.get(groundId).count === 0) {
      groundId = sets.length >= 2 ? sets[sets.length - 1].id : null;
    }

    const mode = state.coloring; // 'set' (default) | 'shuffle' | 'mosaic'
    const activeSets = sets.map(s => stats.get(s.id)).filter(st => st && st.count > 0);
    const chromaticSets = activeSets.filter(st => !(fillerHex && st.id === groundId));

    const colorsBySet = new Map();
    const setOrderRank = new Map();

    if (mode === 'mosaic') {
      chromaticSets.forEach((st, idx) => {
        setOrderRank.set(st.id, idx);
        colorsBySet.set(st.id, perm);
      });
    } else if (mode === 'shuffle') {
      const nC = chromaticSets.length;
      const nG = perm.length;
      chromaticSets.forEach((st, idx) => {
        setOrderRank.set(st.id, idx);
        if (nC === 1) colorsBySet.set(st.id, perm);
        else {
          const a = perm[idx % nG], b = perm[(idx + 2) % nG];
          colorsBySet.set(st.id, a === b ? [a] : [a, b]);
        }
      });
    } else {
      // 'set' (default): assign each set ONLY its single unified color,
      // freshly drawn from the permuted ink pack per roll / pack pick!
      chromaticSets.forEach((st, idx) => {
        setOrderRank.set(st.id, idx);
        let hex = perm[idx % perm.length];
        if (idx >= perm.length) {
          const [r, g, b] = hexToRgb(hex);
          const [h, s, l] = rgbToHsl(r, g, b);
          hex = hslToHex(h + 10, clamp(s * 0.88, 0.22, 0.85), l > 0.48 ? l - 0.14 : l + 0.15);
        }
        colorsBySet.set(st.id, [hex]);
      });
    }

    if (fillerHex && groundId) {
      colorsBySet.set(groundId, [fillerHex]);
      setOrderRank.set(groundId, chromaticSets.length + 2);
    }

    return { glazes, perm, fillerHex, groundId, mode, colorsBySet, setOrderRank };
  }

  function setSwatches(m, inkName) {
    if (!m || !m.sets) return [];
    const ink = inkName || (window.FIELD && FIELD.params.ink) || 'lamp';
    const plan = buildColorPlan(m, ink);
    return m.sets.map(s => {
      const cols = plan.colorsBySet.get(s.id) || [plan.perm[0]];
      return {
        id: s.id,
        name: s.name,
        ar: s.ar,
        count: s.count,
        mode: cols.length > 1 ? 'mix' : 'solid',
        colors: cols
      };
    });
  }

  /* ── Periodic 256x256 procedural PBR-style material maps ─────────────── */
  const MAP_SIZE = 256;
  const mapCache = new Map();

  function hash2i(ix, iy, seed) {
    let h = ((ix * 374761393) + (iy * 668265263) + (seed * 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function periodicNoise(u, v, period, seed) {
    const x = ((u % 1) + 1) % 1 * period;
    const y = ((v % 1) + 1) % 1 * period;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
    const xp = ((x0 % period) + period) % period;
    const yp = ((y0 % period) + period) % period;
    const n00 = hash2i(xp, yp, seed), n10 = hash2i(x1, yp, seed);
    const n01 = hash2i(xp, y1, seed), n11 = hash2i(x1, y1, seed);
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  function periodicFbm(u, v, basePeriod, seed) {
    let sum = 0, amp = 0.55, per = basePeriod, norm = 0;
    for (let o = 0; o < 4; o++) {
      sum += amp * periodicNoise(u, v, per, seed + o * 17);
      norm += amp;
      amp *= 0.5;
      per *= 2;
    }
    return sum / norm;
  }

  function buildMaterialMap(kind) {
    const c = document.createElement('canvas');
    c.width = MAP_SIZE;
    c.height = MAP_SIZE;
    const cx = c.getContext('2d');
    const img = cx.createImageData(MAP_SIZE, MAP_SIZE);
    const d = img.data;

    const isVoronoiCrack = (kind === 'crackle' || kind === 'microcrackle');
    const CELL_N = kind === 'microcrackle' ? 5 : 7;
    let cellSeeds = null;
    if (isVoronoiCrack) {
      const seedSalt = kind === 'microcrackle' ? 307 : 101;
      cellSeeds = [];
      for (let cy = 0; cy < CELL_N; cy++) {
        for (let cx0 = 0; cx0 < CELL_N; cx0++) {
          cellSeeds.push([
            cx0 + 0.16 + hash2i(cx0, cy, seedSalt) * 0.68,
            cy + 0.16 + hash2i(cx0, cy, seedSalt + 102) * 0.68
          ]);
        }
      }
    }

    for (let py = 0; py < MAP_SIZE; py++) {
      const v = py / MAP_SIZE;
      for (let px = 0; px < MAP_SIZE; px++) {
        const u = px / MAP_SIZE;
        const idx = (py * MAP_SIZE + px) * 4;

        if (kind === 'glaze') {
          const f1 = periodicFbm(u, v, 5, 11);
          const f2 = periodicFbm(u + 0.37, v + 0.61, 14, 29);
          const hole = hash2i(px, py, 97) > 0.9978 ? -0.45 : 0;
          const v0 = clamp((f1 * 0.68 + f2 * 0.32 - 0.5) * 1.9 + hole, -0.5, 0.5);
          if (v0 >= 0) {
            d[idx] = 255; d[idx + 1] = 250; d[idx + 2] = 236;
            d[idx + 3] = Math.round(v0 * 115);
          } else {
            d[idx] = 24; d[idx + 1] = 17; d[idx + 2] = 10;
            d[idx + 3] = Math.round(-v0 * 135);
          }
        } else if (isVoronoiCrack) {
          const wu = u + (periodicFbm(u, v, 4, 31) - 0.5) * 0.045;
          const wv = v + (periodicFbm(u + 0.5, v + 0.2, 4, 47) - 0.5) * 0.045;
          const gx = ((wu % 1) + 1) % 1 * CELL_N;
          const gy = ((wv % 1) + 1) % 1 * CELL_N;
          const ix = Math.floor(gx), iy = Math.floor(gy);
          let d1 = 99, d2 = 99;
          for (let oy = -1; oy <= 1; oy++) {
            const cy0 = ((iy + oy) % CELL_N + CELL_N) % CELL_N;
            for (let ox = -1; ox <= 1; ox++) {
              const cx0 = ((ix + ox) % CELL_N + CELL_N) % CELL_N;
              const s = cellSeeds[cy0 * CELL_N + cx0];
              const dx = (s[0] + Math.floor((ix + ox) / CELL_N) * CELL_N) - gx;
              const dy = (s[1] + Math.floor((iy + oy) / CELL_N) * CELL_N) - gy;
              const dist = Math.hypot(dx, dy);
              if (dist < d1) { d2 = d1; d1 = dist; }
              else if (dist < d2) { d2 = dist; }
            }
          }
          const edge = d2 - d1;
          const thin = kind === 'microcrackle' ? 0.042 : 0.060;
          const crack = clamp(1 - edge / thin, 0, 1);
          const refract = crack < 0.08 ? clamp(1 - Math.abs(edge - (thin + 0.025)) / 0.024, 0, 1) * 0.34 : 0;
          const stain = kind === 'crackle' ? clamp(1 - edge / 0.14, 0, 1) * 0.20 : 0;
          if (refract > crack) {
            d[idx] = 255; d[idx + 1] = 250; d[idx + 2] = 238;
            d[idx + 3] = Math.round(refract * 255);
          } else {
            const alpha = clamp(crack * (kind === 'microcrackle' ? 0.62 : 0.72) + stain, 0, 0.80);
            d[idx] = 32; d[idx + 1] = 22; d[idx + 2] = 12;
            d[idx + 3] = Math.round(alpha * 255);
          }
        } else if (kind === 'marble') {
          const warp = periodicFbm(u, v, 4, 71);
          const fine = periodicFbm(u + warp * 0.22, v - warp * 0.18, 8, 83);
          const phase = (u * 2.0 + v * 1.0 + warp * 2.3 + fine * 0.9) * Math.PI;
          const wave = Math.abs(Math.sin(phase));
          const vein = Math.pow(clamp(1 - wave, 0, 1), 6.5);
          const cloud = (fine - 0.48) * 0.32;
          if (vein > 0.08) {
            d[idx] = 255; d[idx + 1] = 251; d[idx + 2] = 242;
            d[idx + 3] = Math.round(clamp(vein * 0.78, 0, 0.78) * 255);
          } else if (cloud >= 0) {
            d[idx] = 250; d[idx + 1] = 244; d[idx + 2] = 232;
            d[idx + 3] = Math.round(clamp(cloud * 0.9, 0, 0.35) * 255);
          } else {
            d[idx] = 28; d[idx + 1] = 22; d[idx + 2] = 16;
            d[idx + 3] = Math.round(clamp(-cloud * 1.1, 0, 0.38) * 255);
          }
        } else if (kind === 'stone') {
          const f = periodicFbm(u, v, 8, 121);
          const grain = (hash2i(px, py, 137) - 0.5) * 0.42;
          const stria = (Math.sin((u * 14 + v * 14 + f * 1.2) * Math.PI * 2) * 0.5 + 0.5) * 0.12 - 0.06;
          const pit = hash2i(px, py, 149) > 0.992 ? -0.35 : 0;
          const val = (f - 0.5) * 0.55 + grain + stria + pit;
          if (val >= 0) {
            d[idx] = 255; d[idx + 1] = 250; d[idx + 2] = 238;
            d[idx + 3] = Math.round(clamp(val * 0.55, 0, 0.32) * 255);
          } else {
            d[idx] = 28; d[idx + 1] = 22; d[idx + 2] = 14;
            d[idx + 3] = Math.round(clamp(-val * 0.68, 0, 0.40) * 255);
          }
        } else {
          const f = periodicFbm(u, v, 4, 173);
          const grog = (hash2i(px, py, 181) > 0.986) ? (hash2i(px, py, 193) > 0.5 ? 0.34 : -0.36) : 0;
          const val = (f - 0.5) * 0.64 + grog;
          if (val >= 0) {
            d[idx] = 255; d[idx + 1] = 250; d[idx + 2] = 240;
            d[idx + 3] = Math.round(clamp(val * 0.5, 0, 0.28) * 255);
          } else {
            d[idx] = 36; d[idx + 1] = 25; d[idx + 2] = 16;
            d[idx + 3] = Math.round(clamp(-val * 0.6, 0, 0.34) * 255);
          }
        }
      }
    }
    cx.putImageData(img, 0, 0);
    mapCache.set(kind, { canvas: c, pat: null });
    return mapCache.get(kind);
  }

  function getMaterialMap(kind) {
    return mapCache.get(kind) || buildMaterialMap(kind);
  }

  function stampMaterialMap(ctx, kind, st, rad, alpha, scaleFactor) {
    const rec = getMaterialMap(kind);
    if (!rec.pat) rec.pat = ctx.createPattern(rec.canvas, 'repeat');
    const ox = -hash3(st.seed, 5, 19) * MAP_SIZE;
    const oy = -hash3(st.seed, 7, 31) * MAP_SIZE;
    const rot = hash3(st.seed, 11, 59) * Math.PI * 2;
    const sc = scaleFactor || 0.52;
    const cov = rad / sc + 6;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.translate(st.cx, st.cy);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.translate(ox, oy);
    ctx.fillStyle = rec.pat;
    ctx.fillRect(-ox - cov, -oy - cov, cov * 2, cov * 2);
    ctx.restore();
  }

  /* ── Physical per-stone clipped shader & 3D cut bevels ───────────────── */
  function tracePoly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  function drawBevel(ctx, pts, strength, luma) {
    if (strength <= 0.05) return;
    ctx.save();
    ctx.translate(1.25, 1.25);
    tracePoly(ctx, pts);
    ctx.strokeStyle = 'rgba(255, 250, 236, ' + (0.46 * strength).toFixed(3) + ')';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(-1.25, -1.25);
    tracePoly(ctx, pts);
    ctx.strokeStyle = 'rgba(24, 16, 10, ' + ((luma > 0.5 ? 0.28 : 0.40) * strength).toFixed(3) + ')';
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.restore();

    tracePoly(ctx, pts);
    ctx.strokeStyle = 'rgba(22, 14, 8, ' + (0.20 * strength).toFixed(3) + ')';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  function drawStoneTexture(ctx, st, scale, alpha) {
    const tex = state.tex;
    const rel = state.relief / 100;
    const cx = st.cx, cy = st.cy;
    const pts = scale < 0.999
      ? st.pts.map(([x, y]) => [cx + (x - cx) * scale, cy + (y - cy) * scale])
      : st.pts;
    const rad = Math.max(4, st.rad * scale);
    const [h, s, l] = st.hsl;

    ctx.save();
    if (alpha < 0.999) ctx.globalAlpha = alpha;
    tracePoly(ctx, pts);
    ctx.fillStyle = st.baseCss;
    ctx.fill();
    ctx.clip();

    if (tex === 'glaze') {
      const dome = ctx.createRadialGradient(
        cx - rad * 0.28, cy - rad * 0.28, rad * 0.05,
        cx + rad * 0.1,  cy + rad * 0.1,  rad * 1.15
      );
      dome.addColorStop(0, hslCss(h - 3, clamp(s * 0.78, 0, 1), clamp(l + 0.17 * rel, 0, 0.97), 0.75));
      dome.addColorStop(0.55, 'rgba(255,255,255,0)');
      dome.addColorStop(1, hslCss(h + 4, clamp(s * 1.1, 0, 1), clamp(l - 0.17 * rel, 0.04, 1), 0.72));
      ctx.fillStyle = dome;
      ctx.fillRect(cx - rad - 2, cy - rad - 2, rad * 2 + 4, rad * 2 + 4);

      stampMaterialMap(ctx, 'glaze', st, rad, 0.92 * rel);
      stampMaterialMap(ctx, 'microcrackle', st, rad, 0.52 * rel, 0.54);
      drawBevel(ctx, pts, 0.95 * rel, l);
    } else if (tex === 'crackle') {
      const dome = ctx.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
      dome.addColorStop(0, hslCss(h, clamp(s * 0.85, 0, 1), clamp(l + 0.12 * rel, 0, 0.96), 0.65));
      dome.addColorStop(1, hslCss(h, clamp(s * 1.05, 0, 1), clamp(l - 0.14 * rel, 0.04, 1), 0.65));
      ctx.fillStyle = dome;
      ctx.fillRect(cx - rad - 2, cy - rad - 2, rad * 2 + 4, rad * 2 + 4);

      stampMaterialMap(ctx, 'glaze', st, rad, 0.45 * rel, 0.48);
      stampMaterialMap(ctx, 'crackle', st, rad, 0.94 * rel, 0.42);
      drawBevel(ctx, pts, 0.85 * rel, l);
    } else if (tex === 'marble') {
      const shine = ctx.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
      shine.addColorStop(0, hslCss(h, clamp(s * 0.82, 0, 1), clamp(l + 0.09 * rel, 0, 0.96), 0.5));
      shine.addColorStop(1, hslCss(h, clamp(s * 1.04, 0, 1), clamp(l - 0.10 * rel, 0.04, 1), 0.5));
      ctx.fillStyle = shine;
      ctx.fillRect(cx - rad - 2, cy - rad - 2, rad * 2 + 4, rad * 2 + 4);

      stampMaterialMap(ctx, 'marble', st, rad, 0.95 * rel);
      drawBevel(ctx, pts, 0.78 * rel, l);
    } else if (tex === 'stone') {
      const lightDirX = -0.72, lightDirY = -0.69;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const mx = (a[0] + b[0]) * 0.5 - cx;
        const my = (a[1] + b[1]) * 0.5 - cy;
        const mLen = Math.hypot(mx, my) || 1;
        const dot = (mx / mLen) * lightDirX + (my / mLen) * lightDirY;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.closePath();
        const dl = dot * 0.14 * rel;
        ctx.fillStyle = dot > 0
          ? hslCss(h, clamp(s * 0.86, 0, 1), clamp(l + dl, 0, 0.95), 0.65)
          : hslCss(h, clamp(s * 1.04, 0, 1), clamp(l + dl, 0.05, 1), 0.65);
        ctx.fill();
      }
      stampMaterialMap(ctx, 'stone', st, rad, 0.95 * rel);
      stampMaterialMap(ctx, 'microcrackle', st, rad, 0.32 * rel, 0.62);
      drawBevel(ctx, pts, 0.90 * rel, l);
    } else if (tex === 'clay') {
      stampMaterialMap(ctx, 'clay', st, rad, 0.98 * rel);
      if (rel > 0.12) {
        const wax = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad * 1.05);
        wax.addColorStop(0, hslCss(h, clamp(s * 0.88, 0, 1), clamp(l + 0.07 * rel, 0, 0.94), 0.4));
        wax.addColorStop(1, 'rgba(32, 20, 10, ' + (0.18 * rel).toFixed(3) + ')');
        ctx.fillStyle = wax;
        ctx.fillRect(cx - rad - 2, cy - rad - 2, rad * 2 + 4, rad * 2 + 4);
      }
      drawBevel(ctx, pts, 0.42 * rel, l);
    } else if (tex === 'relief') {
      stampMaterialMap(ctx, 'glaze', st, rad, 0.65 * rel);
      drawBevel(ctx, pts, 0.9 * rel, l);

      if (pts.length >= 3 && rad > 7) {
        const inner = pts.map(([x, y]) => [cx + (x - cx) * 0.68, cy + (y - cy) * 0.68]);
        tracePoly(ctx, inner);
        ctx.fillStyle = hslCss(h + 6, clamp(s * 0.95, 0, 1), clamp(l - 0.08 * rel, 0.05, 0.92));
        ctx.fill();

        ctx.save();
        ctx.clip();
        stampMaterialMap(ctx, 'glaze', st, rad * 0.8, 0.72 * rel);
        stampMaterialMap(ctx, 'microcrackle', st, rad * 0.8, 0.42 * rel, 0.54);
        ctx.save();
        ctx.translate(1.8, 1.8);
        tracePoly(ctx, inner);
        ctx.strokeStyle = 'rgba(20, 12, 6, ' + (0.48 * rel).toFixed(3) + ')';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.translate(-1.3, -1.3);
        tracePoly(ctx, inner);
        ctx.strokeStyle = 'rgba(255, 250, 238, ' + (0.42 * rel).toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /* ── Canvas runtime, dual buffers, & sunlit cursor shimmer ───────────── */
  let canvas = null, ctx = null;
  let bgCanvas = null, bgCtx = null;
  let fgCanvas = null, fgCtx = null;
  let cw = 0, ch = 0, dpr = 1;
  let stones = [];
  let hasLayer0 = false;
  let active = false;
  let pointerEnabled = true;
  let rafId = 0;
  let animStart = 0;
  let sig = '';

  let ptrX = -9999, ptrY = -9999;
  let ptrLastMove = 0;
  let ptrAlpha = 0;

  const reducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pointInPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1];
      const xj = pts[j][0], yj = pts[j][1];
      const hit = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  function ensureOffscreen(wPx, hPx) {
    if (!bgCanvas) {
      bgCanvas = document.createElement('canvas');
      bgCtx = bgCanvas.getContext('2d');
      fgCanvas = document.createElement('canvas');
      fgCtx = fgCanvas.getContext('2d');
    }
    if (bgCanvas.width !== wPx || bgCanvas.height !== hPx) {
      bgCanvas.width = wPx; bgCanvas.height = hPx;
      fgCanvas.width = wPx; fgCanvas.height = hPx;
    }
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgCtx.clearRect(0, 0, cw, ch);
    fgCtx.clearRect(0, 0, cw, ch);
  }

  function assignStones(m, inkName) {
    const plan = buildColorPlan(m, inkName);
    const kiln = state.kiln / 100;
    const colsStart = -1, rowsStart = -1;
    const colsEnd = Math.ceil(cw / m.w) + 1;
    const rowsEnd = Math.ceil(ch / m.h) + 1;
    const heroCx = cw * 0.44, heroCy = ch * 0.34;
    const maxDist = Math.hypot(Math.max(heroCx, cw - heroCx), Math.max(heroCy, ch - heroCy)) || 1;

    const tplMeta = m.pieces.map((p, idx) => {
      let maxR = 0, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < p.v.length; i++) {
        const vx = p.v[i][0], vy = p.v[i][1];
        const d = Math.hypot(vx - p.cx, vy - p.cy);
        if (d > maxR) maxR = d;
        if (vx < minX) minX = vx; if (vx > maxX) maxX = vx;
        if (vy < minY) minY = vy; if (vy > maxY) maxY = vy;
      }
      const isFarjBg = (m.id === 'nakhla' && p.set === 'farj');
      return {
        idx, p, maxR, minX, maxX, minY, maxY,
        layer: isFarjBg ? 0 : 1,
        setRank: plan.setOrderRank.get(p.set) ?? 0
      };
    });

    const out = [];
    hasLayer0 = false;
    const totalRanks = Math.max(1, (m.sets ? m.sets.length : 1));

    for (let oy = rowsStart; oy <= rowsEnd; oy++) {
      const sy = oy * m.h;
      for (let ox = colsStart; ox <= colsEnd; ox++) {
        const sx = ox * m.w;
        for (let k = 0; k < tplMeta.length; k++) {
          const tm = tplMeta[k];
          if (tm.maxX + sx < -2 || tm.minX + sx > cw + 2 ||
              tm.maxY + sy < -2 || tm.minY + sy > ch + 2) continue;

          const p = tm.p;
          const seed = (((ox + 53) * 73856093) ^ ((oy + 97) * 19349663) ^ ((k + 13) * 83492791) ^ state.seed) | 0;
          const pool = plan.colorsBySet.get(p.set) || [plan.perm[0]];
          let hex;
          if (pool.length === 1) {
            hex = pool[0];
          } else {
            const pick = ((hash3(seed, k, ox ^ oy) * pool.length) | 0) % pool.length;
            hex = pool[pick];
          }

          const [r, g, b] = hexToRgb(hex);
          let [h, s, l] = rgbToHsl(r, g, b);
          if (kiln > 0.01) {
            const j1 = (hash3(seed, 3, 17) - 0.5) * 2;
            const j2 = (hash3(seed, 9, 43) - 0.5) * 2;
            h += j1 * 5.0 * kiln;
            s = clamp(s + j2 * 0.08 * kiln, 0.02, 0.92);
            l = clamp(l + j1 * 0.06 * kiln, 0.08, 0.92);
          }

          const cx = p.cx + sx, cy = p.cy + sy;
          const pts = p.v.map(([vx, vy]) => [vx + sx, vy + sy]);
          if (tm.layer === 0) hasLayer0 = true;

          let ord = 0;
          if (state.anim === 'wave') {
            ord = clamp((cx / cw) * 0.64 + (cy / ch) * 0.36, 0, 1);
          } else if (state.anim === 'bloom') {
            ord = clamp(Math.hypot(cx - heroCx, cy - heroCy) / maxDist, 0, 1);
          } else if (state.anim === 'sets') {
            const distF = clamp(Math.hypot(cx - heroCx, cy - heroCy) / maxDist, 0, 1);
            ord = clamp((tm.setRank / totalRanks) * 0.72 + distF * 0.28, 0, 1);
          } else if (state.anim === 'rows') {
            const band = clamp(cy / ch, 0, 1);
            const rowIdx = Math.floor(cy / Math.max(24, m.h * 0.45));
            const along = (rowIdx & 1) ? 1 - clamp(cx / cw, 0, 1) : clamp(cx / cw, 0, 1);
            ord = clamp(band * 0.86 + along * 0.14, 0, 1);
          } else {
            ord = clamp(hash3(seed, 19, 89) * 0.74 + clamp(cy / ch, 0, 1) * 0.26, 0, 1);
          }

          out.push({
            pts, cx, cy,
            rad: tm.maxR,
            area: p.area,
            layer: tm.layer,
            hsl: [h, s, l],
            baseCss: hslCss(h, s, l),
            seed,
            ord,
            start: 0,
            dur: 0.26,
            settled: false
          });
        }
      }
    }

    out.sort((a, b) => (a.layer - b.layer) || (b.area - a.area));
    const span = Math.max(0.35, state.pace - 0.28);
    for (let i = 0; i < out.length; i++) {
      out[i].start = out[i].ord * span;
    }
    return out;
  }

  function resizeCanvas() {
    if (!canvas) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, canvas.clientWidth || (window.innerWidth + 264));
    const h = Math.max(1, canvas.clientHeight || (window.innerHeight + 264));
    const wPx = Math.round(w * dpr), hPx = Math.round(h * dpr);
    const changed = (w !== cw || h !== ch || canvas.width !== wPx || canvas.height !== hPx);
    cw = w; ch = h;
    if (canvas.width !== wPx || canvas.height !== hPx) {
      canvas.width = wPx;
      canvas.height = hPx;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ensureOffscreen(wPx, hPx);
    return changed;
  }

  function drawCursorShimmer(nowMs) {
    if (!pointerEnabled || reducedMotion() || ptrX < -100 || ptrY < -100) {
      ptrAlpha = 0;
      return false;
    }
    const idleMs = nowMs - ptrLastMove;
    const target = idleMs < 360 ? 1 : Math.max(0, 1 - (idleMs - 360) / 340);
    ptrAlpha += (target - ptrAlpha) * 0.22;
    if (target === 0 && ptrAlpha < 0.008) { ptrAlpha = 0; return false; }

    const reach = 175;
    let hovered = null;
    for (let i = stones.length - 1; i >= 0; i--) {
      const st = stones[i];
      if (!st.settled) continue;
      const lim = reach + st.rad;
      const dx = st.cx - ptrX, dy = st.cy - ptrY;
      if (dx > lim || dx < -lim || dy > lim || dy < -lim) continue;
      const d = Math.hypot(dx, dy);
      if (d > lim) continue;

      if (!hovered && d <= st.rad * 1.15 && pointInPoly(ptrX, ptrY, st.pts)) {
        hovered = st;
      }
      const f = clamp(1 - d / (reach + st.rad * 0.5), 0, 1);
      if (f <= 0.02) continue;

      ctx.save();
      tracePoly(ctx, st.pts);
      ctx.clip();
      const rg = ctx.createRadialGradient(ptrX, ptrY, 0, st.cx, st.cy, Math.max(24, st.rad * 1.4));
      rg.addColorStop(0, 'rgba(255, 246, 198, ' + (0.28 * f * f * ptrAlpha).toFixed(3) + ')');
      rg.addColorStop(0.55, 'rgba(255, 232, 145, ' + (0.11 * f * ptrAlpha).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(255, 244, 210, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(st.cx - st.rad - 2, st.cy - st.rad - 2, st.rad * 2 + 4, st.rad * 2 + 4);
      ctx.restore();
    }

    if (hovered) {
      ctx.save();
      tracePoly(ctx, hovered.pts);
      ctx.strokeStyle = 'rgba(255, 240, 170, ' + (0.72 * ptrAlpha).toFixed(3) + ')';
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();
    }
    return ptrAlpha > 0.008;
  }

  function composeFrame(elapsed, nowMs) {
    if (!canvas || !ctx) return true;
    ctx.clearRect(0, 0, cw, ch);

    let pending = 0;
    const activeL0 = [], activeL1 = [];

    for (let i = 0; i < stones.length; i++) {
      const st = stones[i];
      if (st.settled) continue;
      if (elapsed < st.start) { pending++; continue; }
      const u = (elapsed - st.start) / st.dur;
      if (u >= 1) {
        st.settled = true;
        drawStoneTexture(st.layer === 0 ? bgCtx : fgCtx, st, 1, 1);
      } else {
        pending++;
        const e = 1 - Math.pow(1 - u, 3);
        const item = { st, sc: 0.62 + 0.38 * e, al: clamp(u * 1.45, 0, 1) };
        if (st.layer === 0) activeL0.push(item);
        else activeL1.push(item);
      }
    }

    if (hasLayer0) ctx.drawImage(bgCanvas, 0, 0, cw, ch);
    for (let i = 0; i < activeL0.length; i++) {
      const it = activeL0[i];
      drawStoneTexture(ctx, it.st, it.sc, it.al);
    }
    ctx.drawImage(fgCanvas, 0, 0, cw, ch);
    for (let i = 0; i < activeL1.length; i++) {
      const it = activeL1[i];
      drawStoneTexture(ctx, it.st, it.sc, it.al);
    }

    const shimmerActive = drawCursorShimmer(nowMs);
    return pending === 0 && !shimmerActive;
  }

  function stampAllImmediate() {
    if (!canvas || !ctx) return;
    bgCtx.clearRect(0, 0, cw, ch);
    fgCtx.clearRect(0, 0, cw, ch);
    for (let i = 0; i < stones.length; i++) {
      const st = stones[i];
      st.settled = true;
      drawStoneTexture(st.layer === 0 ? bgCtx : fgCtx, st, 1, 1);
    }
    ctx.clearRect(0, 0, cw, ch);
    if (hasLayer0) ctx.drawImage(bgCanvas, 0, 0, cw, ch);
    ctx.drawImage(fgCanvas, 0, 0, cw, ch);
  }

  function tick(now) {
    rafId = 0;
    if (!active || !canvas || document.hidden) return;
    const elapsed = Math.max(0, (now - animStart) / 1000);
    const done = composeFrame(elapsed, now);
    if (!done && !document.hidden) rafId = requestAnimationFrame(tick);
  }

  function kickRaf() {
    if (!rafId && active && canvas && !document.hidden) rafId = requestAnimationFrame(tick);
  }

  function stopAnim() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  function sync(opts) {
    const o = opts || {};
    if (!canvas || !active || !window.MASH_DAY) return;
    if (!document.documentElement.classList.contains('day')) return;
    const fp = (window.FIELD && FIELD.params) || { pattern: 'kawkab', cell: 132, ink: 'lamp' };
    const m = MASH_DAY.get(fp.pattern, fp.cell);
    const nextSig = [m.id, m.cell, fp.ink, state.filler, state.coloring, state.tex, state.anim,
      state.relief, state.kiln, state.pace, state.seed, canvas.clientWidth, canvas.clientHeight].join('|');

    if (!o.force && nextSig === sig) return;
    sig = nextSig;

    stopAnim();
    resizeCanvas();
    stones = assignStones(m, fp.ink);

    if (o.animate === false || reducedMotion()) {
      stampAllImmediate();
    } else {
      animStart = performance.now();
      kickRaf();
    }
  }

  function replay() {
    if (!canvas || !active || !stones.length) {
      sync({ animate: true, force: true });
      return;
    }
    stopAnim();
    resizeCanvas();
    for (let i = 0; i < stones.length; i++) stones[i].settled = false;
    animStart = performance.now();
    kickRaf();
  }

  function ripple(clientX, clientY) {
    if (!canvas || !active || !stones.length || reducedMotion()) return;
    const rect = canvas.getBoundingClientRect();
    const rx = clientX - rect.left;
    const ry = clientY - rect.top;
    const radius = Math.min(cw, ch) * 0.48;
    let touched = 0;
    for (let i = 0; i < stones.length; i++) {
      const st = stones[i];
      const d = Math.hypot(st.cx - rx, st.cy - ry);
      if (d <= radius) {
        st.settled = false;
        st.start = (d / radius) * 0.55;
        st.dur = 0.24;
        touched++;
      }
    }
    if (!touched) return;
    stopAnim();
    bgCtx.clearRect(0, 0, cw, ch);
    fgCtx.clearRect(0, 0, cw, ch);
    for (let i = 0; i < stones.length; i++) {
      const st = stones[i];
      if (st.settled) drawStoneTexture(st.layer === 0 ? bgCtx : fgCtx, st, 1, 1);
    }
    animStart = performance.now();
    kickRaf();
  }

  function shuffle() {
    state.seed = ((Math.random() * 0xffff) | 0) ^ ((Date.now() & 0xffff));
    saveState();
    sync({ animate: true, force: true });
  }

  function randomize() {
    state.tex = TEXTURES[(Math.random() * TEXTURES.length) | 0].v;
    state.anim = ANIMS[(Math.random() * ANIMS.length) | 0].v;
    const fillerChoices = ['auto', 'offwhite', 'charcoal', 'umber'];
    state.filler = fillerChoices[(Math.random() * fillerChoices.length) | 0];
    state.seed = ((Math.random() * 0xffff) | 0) ^ ((Date.now() & 0xffff));
    saveState();
    if (active) sync({ animate: true, force: true });
  }

  function reset() {
    Object.assign(state, DEFAULTS);
    saveState();
    if (active) sync({ animate: true, force: true });
  }

  function set(key, val) {
    if (key === 'line') {
      state.line = clamp(+val, 40, 220);
      saveState();
      return;
    }
    if (key === 'filler' && FILLERS[val]) state.filler = val;
    else if (key === 'coloring' && COLORINGS.some(o => o.v === val)) state.coloring = val;
    else if (key === 'tex' && TEXTURES.some(o => o.v === val)) state.tex = val;
    else if (key === 'anim' && ANIMS.some(o => o.v === val)) state.anim = val;
    else if (key === 'relief') state.relief = clamp(+val, 0, 100);
    else if (key === 'kiln')   state.kiln   = clamp(+val, 0, 100);
    else if (key === 'pace')   state.pace   = clamp(+val, 1.0, 7.0);
    else return;
    saveState();
    const shouldAnimate = (key === 'anim' || key === 'pace');
    sync({ animate: shouldAnimate, force: true });
  }

  function setPointer(on) {
    pointerEnabled = !!on;
    if (!pointerEnabled) ptrAlpha = 0;
  }

  function setActive(on) {
    const want = !!on && document.documentElement.classList.contains('day');
    if (canvas) canvas.classList.toggle('off', !want);
    if (want === active) {
      if (active) sync({ animate: false });
      return;
    }
    active = want;
    if (!active) {
      stopAnim();
      sig = '';
      if (ctx) ctx.clearRect(0, 0, cw, ch);
      if (canvas) { canvas.width = 1; canvas.height = 1; }
      if (bgCanvas) { bgCanvas.width = 1; bgCanvas.height = 1; }
      if (fgCanvas) { fgCanvas.width = 1; fgCanvas.height = 1; }
      cw = 0; ch = 0;
      return;
    }
    sync({ animate: true, force: true });
  }

  function attach(el) {
    canvas = el;
    ctx = canvas ? canvas.getContext('2d') : null;
    if (!canvas || !ctx) return;
    canvas.classList.toggle('off', !(document.documentElement.classList.contains('day') && document.body.classList.contains('ground-foot')));

    let rTmr = 0;
    window.addEventListener('resize', () => {
      if (!active) return;
      clearTimeout(rTmr);
      rTmr = setTimeout(() => sync({ animate: false, force: true }), 140);
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
      if (!active || !pointerEnabled || reducedMotion() || document.hidden || document.body.classList.contains('show-open')) return;
      const rect = canvas.getBoundingClientRect();
      ptrX = e.clientX - rect.left;
      ptrY = e.clientY - rect.top;
      ptrLastMove = performance.now();
      kickRaf();
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAnim();
      else if (active && canvas && stones.length) {
        if (stones.some(st => !st.settled)) kickRaf();
      }
    });

    document.addEventListener('click', (e) => {
      if (!active || !pointerEnabled) return;
      if (e.target.closest('a, button, input, select, label, .field-deck, .hero-card, .bg-keys, .top, .show, .filters, .grid, .foot, .mothers-bar, .mother-menu, .readout')) return;
      ripple(e.clientX, e.clientY);
    }, { passive: true });

    const on = document.documentElement.classList.contains('day') &&
      document.body.classList.contains('ground-foot') &&
      !document.body.classList.contains('off-mash');
    setActive(on);
  }

  window.DAY_GLAZE = {
    attach,
    sync,
    replay,
    shuffle,
    randomize,
    reset,
    set,
    ripple,
    setActive,
    setPointer,
    paletteFor,
    setSwatches,
    state,
    limits: {
      line:   [40, 220, 5],
      relief: [0, 100, 5],
      kiln:   [0, 100, 4],
      pace:   [1.0, 7.0, 0.2]
    },
    options: {
      fillers: Object.entries(FILLERS).map(([v, o]) => Object.assign({ v }, o)),
      colorings: COLORINGS,
      texes: TEXTURES,
      anims: ANIMS
    }
  };
})();
