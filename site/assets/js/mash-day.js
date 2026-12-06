/* ────────────────────────────────────────────────────────── mash-day.js ──
   Clean daylight moucharabieh & zellij constructions faithful to the dark-mode
   ceilings and the measured plates in C:\zellij\new zellij\, stripped of
   construction scaffolding, wood-thickness double slivers, and crooked bridges.

   Supports two exact representations:
     1. Ruled centreline lattices (`build` + `classify`), planarised on the
        torus with 1 connected component, 0 dead-end strokes, 0 slivers, and
        100% cell coverage.
     2. Measured mortar-grout stone plates (`plateKey` from NEW_ZELLIJ:
        `zellij` Fez panel and `musaddas` Star & Hexagon), where stones sit
        separated by real mortar channels and the empty pattern strokes the
        exact stone contours (`fill="none"`), 100% identical to pattern-empty.svg.

   Every enclosed stone is pre-collected into its authentic maalem role set
   (`sets` + `pieces`) ready for future colour glazing, while light mode right
   now renders ONLY the clean, empty incised pattern. */
(function () {
  'use strict';

  const PI = Math.PI, R3 = Math.sqrt(3);

  function starPts(cx, cy, R, p, rot) {
    const r0 = rot || 0;
    const ri = R * Math.cos(PI / p) / Math.cos(PI / (2 * p));
    const out = [];
    for (let k = 0; k < 4 * p; k++) {
      const a = r0 + k * PI / (2 * p), r = (k % 2 ? ri : R);
      out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return out;
  }

  function ngonPts(cx, cy, R, p, rot) {
    const r0 = rot || 0, out = [];
    for (let k = 0; k < p; k++) {
      const a = r0 + k * 2 * PI / p;
      out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
    }
    return out;
  }

  function alt(cx, cy, ro, ri, n, rot) {
    const r0 = rot || 0, out = [];
    for (let k = 0; k < 2 * n; k++) {
      const a = r0 + k * PI / n, r = (k % 2 ? ri : ro);
      out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return out;
  }

  function arcPts(cx, cy, R, a0, a1, n) {
    const out = [];
    for (let k = 0; k <= n; k++) {
      const a = a0 + (a1 - a0) * k / n;
      out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
    }
    return out;
  }

  function stepped(cx, cy, a, n) {
    const q1 = [];
    for (let k = 0; k <= n; k++) {
      q1.push([cx + (n - k) * a / n, cy - k * a / n]);
      if (k < n) q1.push([cx + (n - k - 1) * a / n, cy - k * a / n]);
    }
    const mir = (pts, sx, sy) => pts.map(([x, y]) => [cx + (x - cx) * sx, cy + (y - cy) * sy]);
    return [].concat(
      q1,
      mir(q1.slice(0, -1).reverse(), -1, 1),
      mir(q1.slice(1), -1, -1),
      mir(q1.slice(1, -1).reverse(), 1, -1)
    );
  }

  function makeUnit(w, h) {
    const pts = [], idx = new Map(), edges = [];
    const key = (x, y) => Math.round(x * 500) + '|' + Math.round(y * 500);
    function add(x, y) {
      const k = key(x, y);
      let i = idx.get(k);
      if (i === undefined) { i = pts.length; pts.push([x, y]); idx.set(k, i); }
      return i;
    }
    function poly(list) {
      const ids = list.map(([x, y]) => add(x, y));
      for (let i = 0; i < ids.length; i++) {
        const b = ids[(i + 1) % ids.length];
        if (ids[i] !== b) edges.push([ids[i], b]);
      }
    }
    function line(list) {
      const ids = list.map(([x, y]) => add(x, y));
      for (let i = 0; i < ids.length - 1; i++) {
        if (ids[i] !== ids[i + 1]) edges.push([ids[i], ids[i + 1]]);
      }
    }
    function seg(a, b) {
      const ia = add(a[0], a[1]), ib = add(b[0], b[1]);
      if (ia !== ib) edges.push([ia, ib]);
    }
    function lattice(dx, dy, fn, mode) {
      for (let j = 0; j * dy < h - 1e-9; j++) {
        const off = (mode === 'tri' && j % 2) ? dx / 2 : 0;
        for (let i = 0; i * dx < w - 1e-9; i++) fn(i * dx + off, j * dy);
      }
      if (mode === 'centred') {
        for (let j = 0; j * dy < h - 1e-9; j++)
          for (let i = 0; i * dx < w - 1e-9; i++) fn(i * dx + dx / 2, j * dy + dy / 2);
      }
    }
    return { w, h, pts, edges, poly, line, seg, lattice };
  }

  function torusDist(x, y, pts, W, H) {
    let best = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const dx = Math.min(Math.abs(x - pts[i][0]), W - Math.abs(x - pts[i][0]));
      const dy = Math.min(Math.abs(y - pts[i][1]), H - Math.abs(y - pts[i][1]));
      const d = Math.hypot(dx, dy);
      if (d < best) best = d;
    }
    return best;
  }

  function polyAreaCentroid(pts) {
    let ar = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const P = pts[i], Q = pts[(i + 1) % pts.length];
      const cr = P[0] * Q[1] - Q[0] * P[1];
      ar += cr;
      cx += (P[0] + Q[0]) * cr;
      cy += (P[1] + Q[1]) * cr;
    }
    if (Math.abs(ar) < 1e-9) return { area: 0, cx: pts[0][0], cy: pts[0][1] };
    return { area: Math.abs(ar) / 2, cx: cx / (3 * ar), cy: cy / (3 * ar) };
  }

  const DEFS = [
    /* 2. Star and cross — exact Khatam wa salib */
    {
      id: 'star-cross', name: 'Star and cross', arabic: 'خاتم وصلب', cell: 112,
      sets: [
        { id: 'khatam', name: 'Eight-point star', ar: 'خاتم' },
        { id: 'salib', name: 'Pointed cross', ar: 'صليب' }
      ],
      build(C) {
        const u = makeUnit(C, C);
        u.poly(starPts(0, 0, C / 2, 4, 0));
        return u;
      },
      classify(f, W, H) {
        return torusDist(f.cx, f.cy, [[0, 0]], W, H) < 0.1 * W ? 'khatam' : 'salib';
      }
    },

    /* 3. Darj wa ktaf — 45° diagonal ktaf net + stepped lozenge + inner frame square */
    {
      id: 'sebka', name: 'Darj wa ktaf', arabic: 'درج و كتاف', cell: 128,
      sets: [
        { id: 'fusa', name: 'Framed square', ar: 'فص' },
        { id: 'darj', name: 'Stepped crown', ar: 'درج' },
        { id: 'ktaf', name: 'Winged ktaf', ar: 'كتاف' }
      ],
      build(C) {
        const u = makeUnit(C, C), g = C / 2, q = C / 5;
        for (const [cx, cy] of [[0, 0], [g, 0], [0, g], [g, g]]) {
          u.poly(stepped(cx, cy, q, 2));
          u.poly(ngonPts(cx, cy, q / Math.SQRT2, 4, PI / 4));
          u.seg([cx + q, cy], [cx + g - q, cy + g]);
          u.seg([cx + q, cy], [cx + g - q, cy - g]);
          u.seg([cx, cy + q], [cx + g, cy + g - q]);
          u.seg([cx, cy - q], [cx + g, cy - g + q]);
        }
        return u;
      },
      classify(f, W, H) {
        const g = W / 2;
        const centres = [[0, 0], [g, 0], [0, g], [g, g]];
        if (torusDist(f.cx, f.cy, centres, W, H) < 0.04 * W) return 'fusa';
        return f.v.length === 4 ? 'darj' : 'ktaf';
      }
    },

    /* 4. Shubbak — turned moucharabieh bobbins into octagonal joints */
    {
      id: 'shubbak', name: 'Shubbak', arabic: 'شباك', cell: 112,
      sets: [
        { id: 'uqda', name: 'Octagonal boss', ar: 'عقدة' },
        { id: 'mighzal', name: 'Turned bobbin', ar: 'مغزل' },
        { id: 'shamsa', name: 'Window aperture', ar: 'شمسة' }
      ],
      build(C) {
        const u = makeUnit(C, C), r = C * 0.18;
        for (const [cx, cy] of [[0, 0], [C / 2, C / 2]]) u.poly(ngonPts(cx, cy, r, 8, PI / 8));
        const o0 = ngonPts(0, 0, r, 8, PI / 8);
        for (const [a0, a1, b0, b1, nx, ny] of [
          [0, 1, 4, 5, C / 2, C / 2],
          [2, 3, 6, 7, -C / 2, C / 2],
          [4, 5, 0, 1, -C / 2, -C / 2],
          [6, 7, 2, 3, C / 2, -C / 2]
        ]) {
          const on = ngonPts(nx, ny, r, 8, PI / 8);
          u.seg(o0[a0], on[b1]);
          u.seg(o0[a1], on[b0]);
        }
        return u;
      },
      classify(f, W, H) {
        if (torusDist(f.cx, f.cy, [[0, 0], [W / 2, H / 2]], W, H) < 0.05 * W) return 'uqda';
        return f.v.length === 4 ? 'mighzal' : 'shamsa';
      }
    },

    /* 5. Twelve-fold rosette — dark-mode honeycomb hexagons (C/√3) + dodecagon heart, without tiny bisecting slivers */
    {
      id: 'rosette12', name: 'Twelve-fold rosette', arabic: 'عقد اثنا عشر', cell: 128,
      sets: [
        { id: 'qalb', name: 'Dodecagon heart', ar: 'قلب' },
        { id: 'shua', name: 'Pentagonal petals', ar: 'شعاع' },
        { id: 'warka', name: 'Radial kites', ar: 'ورقة' },
        { id: 'lawza', name: 'Crossing lenses', ar: 'لوزة' },
        { id: 'muthallath', name: 'Triad triangles', ar: 'مثلث' }
      ],
      build(C) {
        const dx = C, dy = C * R3 / 2, u = makeUnit(dx, dy * 2), R = C / R3;
        const rCross = (C / 2) / Math.cos(PI / 12), rc = R * 0.52;
        u.lattice(dx, dy, (cx, cy) => {
          u.poly(ngonPts(cx, cy, R, 6, 0));
          const inner = ngonPts(cx, cy, rc, 12, PI / 12);
          u.poly(inner);
          for (let k = 0; k < 12; k++) {
            const a = PI / 12 + k * PI / 6;
            u.seg(inner[k], [cx + rCross * Math.cos(a), cy + rCross * Math.sin(a)]);
          }
        }, 'tri');
        return u;
      },
      classify(f, W, H) {
        if (torusDist(f.cx, f.cy, [[0, 0], [W / 2, H / 2]], W, H) < 0.05 * W) return 'qalb';
        if (torusDist(f.cx, f.cy, [[W / 2, H / 6], [0, H / 3], [0, 2 * H / 3], [W / 2, 5 * H / 6]], W, H) < 0.05 * W) return 'muthallath';
        if (torusDist(f.cx, f.cy, [[W / 2, 0], [0, H / 2], [W / 4, H / 4], [3 * W / 4, H / 4], [W / 4, 3 * H / 4], [3 * W / 4, 3 * H / 4]], W, H) < 0.05 * W) return 'lawza';
        return f.v.length === 5 ? 'shua' : 'warka';
      }
    },

    /* 6. Sixteen-petal rosette — dark-mode 16-gon envelope + corner star + inner octagons, without outer 22.5° slivers */
    {
      id: 'rosette16', name: 'Sixteen-petal rosette', arabic: 'عقد ستة عشر', cell: 136,
      sets: [
        { id: 'shamsa', name: 'Octagon seal', ar: 'شمسة' },
        { id: 'tawq', name: 'Inner ring', ar: 'طوق' },
        { id: 'warka', name: 'Cedar petals', ar: 'ورقة' },
        { id: 'murabba', name: 'Corner star', ar: 'مربع' }
      ],
      build(C) {
        const u = makeUnit(C, C), R = C / (2 * Math.cos(PI / 8));
        const rCross = (C / 2) / Math.cos(PI / 16);
        const rMid = R * 0.52, rIn = R * 0.24;
        u.poly(ngonPts(0, 0, rCross, 16, PI / 16));
        const mid = ngonPts(0, 0, rMid, 8, PI / 8);
        const inn = ngonPts(0, 0, rIn, 8, 0);
        u.poly(mid);
        u.poly(inn);
        for (let k = 0; k < 8; k++) {
          const a = PI / 8 + k * PI / 4;
          u.seg(mid[k], [(C / 2) * Math.cos(a), (C / 2) * Math.sin(a)]);
          const a2 = k * PI / 4;
          const midAp = rMid * Math.cos(PI / 8);
          u.seg(inn[k], [midAp * Math.cos(a2), midAp * Math.sin(a2)]);
        }
        return u;
      },
      classify(f, W, H) {
        const d0 = torusDist(f.cx, f.cy, [[0, 0]], W, H);
        if (d0 < 0.05 * W) return 'shamsa';
        if (torusDist(f.cx, f.cy, [[W / 2, H / 2]], W, H) < 0.05 * W) return 'murabba';
        return d0 < 0.26 * W ? 'tawq' : 'warka';
      }
    },

    /* 7. Twelve-pointed star — exact Bou Inania / Attarine khatam12 */
    {
      id: 'khatam12', name: 'Twelve-pointed star', arabic: 'خاتم اثنا عشر', cell: 132,
      sets: [
        { id: 'qalb', name: 'Dodecagon seal', ar: 'قلب' },
        { id: 'warka', name: 'Star petals', ar: 'ورقة' },
        { id: 'saft', name: 'Corridor hexagon', ar: 'سفط' },
        { id: 'najma', name: 'Triad star', ar: 'نجمة' }
      ],
      build(C) {
        const dx = C, dy = C * R3 / 2, u = makeUnit(dx, dy * 2);
        const ro = C * 0.44, ri = ro * 0.66, Rc = ri * 0.4;
        u.lattice(dx, dy, (cx, cy) => {
          const pts = alt(cx, cy, ro, ri, 12, PI / 12);
          u.poly(pts);
          u.poly(ngonPts(cx, cy, Rc, 12, 0));
          for (let k = 0; k < 12; k++) {
            const a = k * PI / 6;
            u.seg([cx + Rc * Math.cos(a), cy + Rc * Math.sin(a)], pts[(2 * k + 23) % 24]);
          }
          for (const m of [0, 4, 8]) {
            const dir = m * PI / 12;
            const nb = alt(cx + C * Math.cos(dir), cy + C * Math.sin(dir), ro, ri, 12, PI / 12);
            u.seg(pts[m], nb[(m + 10) % 24]);
            u.seg(pts[(m + 22) % 24], nb[(m + 12) % 24]);
          }
        }, 'tri');
        return u;
      },
      classify(f, W, H) {
        if (torusDist(f.cx, f.cy, [[0, 0], [W / 2, H / 2]], W, H) < 0.05 * W) return 'qalb';
        if (f.v.length === 5) return 'warka';
        return f.v.length === 6 ? 'saft' : 'najma';
      }
    },

    /* 9. Itidal — horizontal frieze bands drawn through 4-lobed stars & row diamonds */
    {
      id: 'itidal', name: 'Banded star', arabic: 'اعتدال', cell: 120,
      sets: [
        { id: 'qalb', name: 'Octagon heart', ar: 'قلب' },
        { id: 'khatam', name: 'Star lobes', ar: 'خاتم' },
        { id: 'murabba', name: 'Row diamond', ar: 'مربع' },
        { id: 'sharit', name: 'Frieze band', ar: 'شريط' }
      ],
      build(C) {
        const u = makeUnit(C, C), ro = C * 0.25, ri = C * 0.13, rd = C * 0.5 - ro;
        u.seg([0, 0], [C, 0]);
        u.seg([0, C / 2], [C, C / 2]);
        for (const [cx, cy] of [[0, C / 4], [C / 2, 3 * C / 4]]) {
          u.poly(alt(cx, cy, ro, ri, 4, 0));
          u.poly(ngonPts(cx, cy, ri, 8, PI / 4));
          u.poly(ngonPts(cx + C / 2, cy, rd, 4, 0));
        }
        return u;
      },
      classify(f, W, H) {
        const stars = [[0, H / 4], [W / 2, 3 * H / 4]];
        const diams = [[W / 2, H / 4], [0, 3 * H / 4]];
        if (torusDist(f.cx, f.cy, stars, W, H) < 0.04 * W) return 'qalb';
        if (torusDist(f.cx, f.cy, diams, W, H) < 0.04 * W) return 'murabba';
        return f.area < 0.04 * W * H ? 'khatam' : 'sharit';
      }
    },

    /* 10. Mubakkar — overlapping 12-gon roundels + inner 4-armed cross seals */
    {
      id: 'mubakkar', name: 'Quatrefoil', arabic: 'مربع', cell: 120,
      sets: [
        { id: 'salib', name: 'Cross seal', ar: 'صليب' },
        { id: 'warda', name: 'Roundel petals', ar: 'وردة' },
        { id: 'lawza', name: 'Crossing lobes', ar: 'لوزة' },
        { id: 'farj', name: 'Window aperture', ar: 'فرج' }
      ],
      build(C) {
        const u = makeUnit(C, C), R = C * 0.42;
        const roCross = C / Math.SQRT2 - R, riCross = roCross * 0.42;
        u.lattice(C, C, (cx, cy) => {
          u.poly(ngonPts(cx, cy, R, 12, PI / 12));
          u.poly(alt(cx, cy, roCross, riCross, 4, PI / 4));
        }, 'centred');
        return u;
      },
      classify(f, W, H) {
        if (torusDist(f.cx, f.cy, [[0, 0], [W / 2, H / 2]], W, H) < 0.05 * W) return 'salib';
        if (torusDist(f.cx, f.cy, [[W / 2, 0], [0, H / 2]], W, H) < 0.05 * W) return 'farj';
        return f.area < 0.05 * W * H ? 'lawza' : 'warda';
      }
    },

    /* 12. Kawkab — twelve-ray rosette & six-ray satellite web (double concentric rings + straps) */
    {
      id: 'kawkab', name: 'Kawkab · ray rosette', arabic: 'كوكب', cell: 144,
      sets: [
        { id: 'kawkab', name: 'Twelve-ray heart', ar: 'كوكب' },
        { id: 'tawq12', name: 'Inner star ring', ar: 'طوق' },
        { id: 'warka12', name: 'Great star skirt', ar: 'ورقة كبرى' },
        { id: 'najma6', name: 'Six-ray heart', ar: 'نجمة سداسية' },
        { id: 'warka6', name: 'Small star crown', ar: 'ورقة صغرى' },
        { id: 'lawza', name: 'Ray-web field', ar: 'لوزة' }
      ],
      build(C) {
        const u = makeUnit(C, C * R3);
        const G = [[0, 0], [C / 2, C * R3 / 2]];
        const S = [[C / 2, C * R3 / 6], [0, C * R3 / 3], [0, C * R3 * 2 / 3], [C / 2, C * R3 * 5 / 6]];
        const dGS = C / R3;
        const gR0 = 0.11 * C, gR1 = 0.22 * C, gR2 = 0.35 * C;
        const sR0 = 0.085 * C, sR1 = dGS - gR2;
        for (const [x, y] of G) {
          u.poly(alt(x, y, gR0, gR0 * 0.72, 12, 0));
          u.poly(alt(x, y, gR1, gR0, 12, 0));
          u.poly(alt(x, y, gR2, gR1, 12, 0));
          for (let k = 0; k < 12; k++) {
            const a = k * PI / 6;
            const rEnd = (k % 2 === 0) ? 0.5 * C : gR2;
            u.seg([x + gR0 * Math.cos(a), y + gR0 * Math.sin(a)],
                  [x + rEnd * Math.cos(a), y + rEnd * Math.sin(a)]);
          }
        }
        for (const [x, y] of S) {
          u.poly(alt(x, y, sR0, sR0 * 0.70, 6, PI / 6));
          u.poly(alt(x, y, sR1, sR0, 6, PI / 6));
          for (let k = 0; k < 6; k++) {
            const a = PI / 6 + k * PI / 3;
            const tx = ((x + dGS * Math.cos(a)) % C + C) % C;
            const ty = ((y + dGS * Math.sin(a)) % (C * R3) + C * R3) % (C * R3);
            const hitsG = G.some(([gx, gy]) =>
              Math.min(Math.abs(tx - gx), C - Math.abs(tx - gx)) < 0.02 * C &&
              Math.min(Math.abs(ty - gy), C * R3 - Math.abs(ty - gy)) < 0.02 * C
            );
            const rEnd = hitsG ? sR1 : 0.5 * dGS;
            u.seg([x + sR0 * Math.cos(a), y + sR0 * Math.sin(a)],
                  [x + rEnd * Math.cos(a), y + rEnd * Math.sin(a)]);
          }
        }
        return u;
      },
      classify(f, W, H) {
        const G = [[0, 0], [W / 2, H / 2]];
        const S = [[W / 2, H / 6], [0, H / 3], [0, H * 2 / 3], [W / 2, H * 5 / 6]];
        const dG = torusDist(f.cx, f.cy, G, W, H);
        const dS = torusDist(f.cx, f.cy, S, W, H);
        if (dG < 0.04 * W) return 'kawkab';
        if (dS < 0.04 * W) return 'najma6';
        if (dG < 0.19 * W) return 'tawq12';
        if (dG < 0.31 * W) return 'warka12';
        return dS < 0.20 * W ? 'warka6' : 'lawza';
      }
    },

    /* 13. Sitt — interlaced six-point hexagrams reaching past half-spacing (rot = PI/6) */
    {
      id: 'sitt', name: 'Six-point star', arabic: 'خاتم ستة', cell: 120,
      sets: [
        { id: 'qalb', name: 'Hexagon heart', ar: 'قلب سداسي' },
        { id: 'shua', name: 'Star points', ar: 'شعاع' },
        { id: 'lawza', name: 'Interlace lozenge', ar: 'لوزة' }
      ],
      build(C) {
        const dx = C, dy = C * R3 / 2, u = makeUnit(dx, dy * 2), R = C * 0.58;
        const ri = R * Math.cos(PI / 3) / Math.cos(PI / 6);
        u.lattice(dx, dy, (cx, cy) => {
          u.poly(starPts(cx, cy, R, 3, PI / 6));
          u.poly(ngonPts(cx, cy, ri, 6, 0));
        }, 'tri');
        return u;
      },
      classify(f, W, H) {
        if (torusDist(f.cx, f.cy, [[0, 0], [W / 2, H / 2]], W, H) < 0.05 * W) return 'qalb';
        return f.area > 0.04 * W * H ? 'lawza' : 'shua';
      }
    },

    /* 16. Qusur — double-walled pointed arch straps with vertical legs (exact dark-mode shape) */
    {
      id: 'qusur', name: 'Interlaced arches', arabic: 'قصور', cell: 120,
      sets: [
        { id: 'mihrab', name: 'Pointed arch bay', ar: 'محراب' },
        { id: 'qaws', name: 'Arch strap', ar: 'قوس' },
        { id: 'shamsa', name: 'Crossing oculus', ar: 'شمسة' },
        { id: 'lawza', name: 'Arch spandrel', ar: 'لوزة' }
      ],
      build(C) {
        const a = C / 2, hh = C * 0.6, L = C * 0.5, w = C * 0.18, S = 12;
        const u = makeUnit(C, hh * 2);
        const arc = (cx, cy, R, a0, a1) => arcPts(cx, cy, R, a0, a1, S);
        u.lattice(C, hh, (cx, cy) => {
          const ro = 2 * a + w, ri = 2 * a - w;
          const ao = Math.acos(a / ro), ai = Math.acos(a / ri);
          u.poly([[cx - a - w, cy + L], [cx - a - w, cy]].concat(
            arc(cx + a, cy, ro, PI, PI + ao).slice(1),
            arc(cx - a, cy, ro, 2 * PI - ao, 2 * PI).slice(1),
            [[cx + a + w, cy + L], [cx + a - w, cy + L], [cx + a - w, cy]],
            arc(cx - a, cy, ri, 2 * PI - ai, 2 * PI).reverse().slice(1),
            arc(cx + a, cy, ri, PI, PI + ai).reverse().slice(1),
            [[cx - a + w, cy + L]]));
        }, 'tri');
        return u;
      },
      classify(f, W, H) {
        const rel = f.area / (W * H);
        if (rel > 0.12) return 'mihrab';
        if (rel > 0.045) return 'qaws';
        return rel > 0.011 ? 'shamsa' : 'lawza';
      }
    },

    /* 18. Zellij panel — IDENTICAL Fez panel from dark mode / C:\zellij\new zellij\zellij panel */
    {
      id: 'zellij', name: 'Zellij panel', arabic: 'زليج', cell: 176,
      plateKey: 'zellijPanel'
    },

    /* 19. Najm — C:\zellij\new zellij\geometric-pattern (168 stones in 5 clean radial sets) */
    {
      id: 'najm', name: 'Najm · star strapwork', arabic: 'زليج النجوم', cell: 156,
      sets: [
        { id: 'khatam', name: 'Big 12-petal star', ar: 'خاتم كبير' },
        { id: 'dawwar', name: 'Big star surround', ar: 'طوق الكبير' },
        { id: 'najma6', name: 'Small 6-petal star', ar: 'نجمة سداسية' },
        { id: 'tawq6', name: 'Small star surround', ar: 'طوق الصغير' },
        { id: 'farj', name: 'Interstitial rest', ar: 'فرج' }
      ],
      build(C) {
        const Z = window.NEW_ZELLIJ && window.NEW_ZELLIJ.najm;
        const k = C / Z.w, W = C, H = Z.h * k, u = makeUnit(W, H);
        const sx = v => Math.abs(v) < 1e-6 ? 0 : Math.abs(v - Z.w) < 1e-6 ? W : v * k;
        const sy = v => Math.abs(v) < 1e-6 ? 0 : Math.abs(v - Z.h) < 1e-6 ? H : v * k;
        for (let i = 0; i < Z.segs.length; i++) {
          const s = Z.segs[i];
          u.seg([sx(s[0]), sy(s[1])], [sx(s[2]), sy(s[3])]);
        }
        return u;
      },
      classify(f, W, H) {
        const Z = window.NEW_ZELLIJ.najm;
        const k = W / Z.w;
        const bigC = [[W / 2, 0.25 * H], [0, 0.75 * H]];
        const smallC = [[0, H / 12], [0, 5 * H / 12], [W / 2, 7 * H / 12], [W / 2, 11 * H / 12]];
        const dB = torusDist(f.cx, f.cy, bigC, W, H) / k;
        if (dB < 62) return 'khatam';
        if (dB < 95) return 'dawwar';
        const dS = torusDist(f.cx, f.cy, smallC, W, H) / k;
        if (dS < 32) return 'najma6';
        return dS < 56 ? 'tawq6' : 'farj';
      }
    },

    /* 20. Warda — C:\zellij\new zellij\twelve-lobed-rosette (64 stones in 7 authored sets) */
    {
      id: 'warda12', name: 'Warda · lobed rosette', arabic: 'الورد', cell: 145,
      sets: [
        { id: 'rosette', name: 'Central rosette', ar: 'الورد' },
        { id: 'lobe', name: 'Inner rosette lobes', ar: 'فصوص الورد' },
        { id: 'crown', name: 'Rosette crown', ar: 'إكليلها' },
        { id: 'collar', name: 'Collar band', ar: 'طوقها' },
        { id: 'halves', name: 'Bisected hearts', ar: 'أنصاف' },
        { id: 'quarters', name: 'Corner quarters', ar: 'أرباع' },
        { id: 'corners', name: 'Corner crowns', ar: 'حول الأركان' },
        { id: 'field', name: 'Infill field', ar: 'الحشو' }
      ],
      build(C) {
        const Z = window.NEW_ZELLIJ && window.NEW_ZELLIJ.warda12;
        const k = C / Z.w, u = makeUnit(C, Z.h * k);
        for (let i = 0; i < Z.polys.length; i++) {
          const p = Z.polys[i];
          for (let j = 0; j < p.length - 2; j += 2) {
            u.seg([p[j] * k, p[j + 1] * k], [p[j + 2] * k, p[j + 3] * k]);
          }
        }
        return u;
      },
      classify(f, W, H) {
        const Z = window.NEW_ZELLIJ.warda12;
        const px = ((f.cx / W) * Z.w % Z.w + Z.w) % Z.w;
        const py = ((f.cy / H) * Z.h % Z.h + Z.h) % Z.h;
        let bestIdx = 6, bestD = Infinity;
        for (let i = 0; i < Z.stoneMap.length; i++) {
          const sm = Z.stoneMap[i];
          const dx = Math.min(Math.abs(px - sm[0]), Z.w - Math.abs(px - sm[0]));
          const dy = Math.min(Math.abs(py - sm[1]), Z.h - Math.abs(py - sm[1]));
          const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; bestIdx = sm[2]; }
        }
        const baseId = Z.sets[bestIdx].id;
        if (baseId === 'rosette' && f.area < 0.08 * W * H) return 'lobe';
        return baseId;
      }
    },

    /* 21. Star and hexagon — C:\zellij\new zellij\star-and-hexagon (156 denoised seamless stones in 4 sets) */
    {
      id: 'musaddas', name: 'Star and hexagon', arabic: 'النجوم والمسدسات', cell: 164,
      plateKey: 'musaddas'
    },

    /* 22. Sebka & palmette — interlaced stepped sebka arches with palmette medallions */
    {
      id: 'nakhla', name: 'Sebka & palmette', arabic: 'سبكة ونخلة', cell: 136,
      plateKey: 'nakhla'
    }
  ];

  /* ── Planariser & Piece-Set Collector ───────────────────────────────────── */
  function stampEdges(u, d) {
    const out = [], seen = new Set();
    for (let oy = -d; oy <= d; oy++)
      for (let ox = -d; ox <= d; ox++)
        for (let e = 0; e < u.edges.length; e++) {
          const a = u.edges[e][0], b = u.edges[e][1];
          const ax = u.pts[a][0] + ox * u.w, ay = u.pts[a][1] + oy * u.h;
          const bx = u.pts[b][0] + ox * u.w, by = u.pts[b][1] + oy * u.h;
          const p1 = Math.round(ax * 200) + ',' + Math.round(ay * 200);
          const p2 = Math.round(bx * 200) + ',' + Math.round(by * 200);
          const k = p1 < p2 ? p1 + '-' + p2 : p2 + '-' + p1;
          if (seen.has(k)) continue;
          seen.add(k);
          out.push([ax, ay, bx, by]);
        }
    return out;
  }

  function nodes(list) {
    const id = new Map(), pts = [];
    const at = (x, y) => {
      const k = Math.round(x * 500) + '|' + Math.round(y * 500);
      let i = id.get(k);
      if (i === undefined) { i = pts.length; pts.push([x, y]); id.set(k, i); }
      return i;
    };
    const ei = [];
    for (let k = 0; k < list.length; k++) {
      const s = list[k], i = at(s[0], s[1]), j = at(s[2], s[3]);
      if (i !== j) ei.push([i, j]);
    }
    return { pts, ei };
  }

  function arrange(edges, cellMin) {
    const tol = cellMin * 1e-4;
    let S = edges.map(s => [s[0], s[1], s[2], s[3]]);
    for (let round = 0; round < 6; round++) {
      const size = Math.max(8, cellMin / 3);
      const g = new Map();
      for (let i = 0; i < S.length; i++) {
        const x = S[i];
        const x0 = Math.min(x[0], x[2]), x1 = Math.max(x[0], x[2]);
        const y0 = Math.min(x[1], x[3]), y1 = Math.max(x[1], x[3]);
        for (let cy = Math.floor(y0 / size); cy <= Math.floor(y1 / size); cy++)
          for (let cx = Math.floor(x0 / size); cx <= Math.floor(x1 / size); cx++) {
            const k = cx + '|' + cy;
            const a = g.get(k);
            if (a) a.push(i); else g.set(k, [i]);
          }
      }
      const cuts = S.map(() => []);
      const seen = new Set();
      for (const cell of g.values())
        for (let aIdx = 0; aIdx < cell.length; aIdx++)
          for (let bIdx = aIdx + 1; bIdx < cell.length; bIdx++) {
            const i = cell[aIdx], j = cell[bIdx];
            const key = i < j ? i + '/' + j : j + '/' + i;
            if (seen.has(key)) continue;
            seen.add(key);
            const P = S[i], Q = S[j];
            const dx = P[2] - P[0], dy = P[3] - P[1], ex = Q[2] - Q[0], ey = Q[3] - Q[1];
            const den = dx * ey - dy * ex;
            if (Math.abs(den) > 1e-12) {
              const ox = Q[0] - P[0], oy = Q[1] - P[1];
              const t = (ox * ey - oy * ex) / den, u = (ox * dy - oy * dx) / den;
              if (t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6) {
                const ix = P[0] + t * dx, iy = P[1] + t * dy;
                cuts[i].push([ix, iy]); cuts[j].push([ix, iy]);
                continue;
              }
            }
            for (const [a, b] of [[i, j], [j, i]]) {
              const E = S[a], F = S[b];
              const edx = E[2] - E[0], edy = E[3] - E[1], e2 = edx * edx + edy * edy;
              if (!(e2 > 0)) continue;
              for (const [px, py] of [[F[0], F[1]], [F[2], F[3]]]) {
                const s = ((px - E[0]) * edx + (py - E[1]) * edy) / e2;
                if (!(s > 1e-6 && s < 1 - 1e-6)) continue;
                const qx = E[0] + s * edx - px, qy = E[1] + s * edy - py;
                if (qx * qx + qy * qy < tol * tol) cuts[a].push([px, py]);
              }
            }
          }
      let any = false;
      const out = [];
      for (let i = 0; i < S.length; i++) {
        const E = S[i], edx = E[2] - E[0], edy = E[3] - E[1], e2 = edx * edx + edy * edy;
        const list = cuts[i].map(([x, y]) => [((x - E[0]) * edx + (y - E[1]) * edy) / e2, x, y])
          .sort((a, b) => a[0] - b[0]);
        let px = E[0], py = E[1];
        for (let k = 0; k < list.length; k++) {
          const x = list[k][1], y = list[k][2];
          if (Math.hypot(x - px, y - py) < tol) continue;
          out.push([px, py, x, y]); px = x; py = y; any = true;
        }
        if (Math.hypot(E[2] - px, E[3] - py) > tol) out.push([px, py, E[2], E[3]]);
      }
      if (out.length) S = out;
      if (!any) break;
    }
    return S;
  }

  function facesOf(edges) {
    const { pts, ei } = nodes(edges);
    const adj = pts.map(() => new Set());
    for (let k = 0; k < ei.length; k++) {
      adj[ei[k][0]].add(ei[k][1]);
      adj[ei[k][1]].add(ei[k][0]);
    }
    const order = pts.map((p, i) => [...adj[i]].sort((a, b) =>
      Math.atan2(pts[a][1] - p[1], pts[a][0] - p[0]) - Math.atan2(pts[b][1] - p[1], pts[b][0] - p[0])));
    const at = new Map();
    for (let i = 0; i < pts.length; i++) order[i].forEach((v, k) => at.set(i + '>' + v, k));
    const seen = new Set(), out = [];
    for (let i = 0; i < pts.length; i++)
      for (let m = 0; m < order[i].length; m++) {
        const j = order[i][m];
        if (seen.has(i + '>' + j)) continue;
        const cyc = [];
        let a = i, b = j, guard = 0;
        do {
          seen.add(a + '>' + b);
          cyc.push(a);
          const list = order[b], k = at.get(b + '>' + a);
          const nx = list[(k + list.length - 1) % list.length];
          a = b; b = nx;
        } while (!(a === i && b === j) && ++guard < 20000);
        if (cyc.length < 3) continue;
        let ar = 0, cx = 0, cy = 0;
        for (let t = 0; t < cyc.length; t++) {
          const P = pts[cyc[t]], Q = pts[cyc[(t + 1) % cyc.length]];
          const cr = P[0] * Q[1] - Q[0] * P[1];
          ar += cr;
          cx += (P[0] + Q[0]) * cr;
          cy += (P[1] + Q[1]) * cr;
        }
        if (ar <= 0) continue;
        out.push({ v: cyc.map(t => pts[t]), area: ar / 2, cx: cx / (3 * ar), cy: cy / (3 * ar) });
      }
    return out;
  }

  function clipBox(x0, y0, x1, y1, W, H) {
    let t0 = 0, t1 = 1;
    const dx = x1 - x0, dy = y1 - y0;
    const checks = [[-dx, x0], [dx, W - x0], [-dy, y0], [dy, H - y0]];
    for (let i = 0; i < 4; i++) {
      const p = checks[i][0], q = checks[i][1];
      if (Math.abs(p) < 1e-12) { if (q < -1e-7) return null; }
      else {
        const r = q / p;
        if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
        else { if (r < t0) return null; if (r < t1) t1 = r; }
      }
    }
    if (t1 - t0 < 1e-7) return null;
    return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
  }

  const cache = new Map();

  function byId(id) {
    return DEFS.find(d => d.id === id) || DEFS.find(d => d.id === 'kawkab') || DEFS[0];
  }

  /* Build & cache the periodic unit cell + collected piece sets for (id, C) */
  function get(id, cell) {
    const def = byId(id);
    const C = Math.max(56, Math.round(cell || def.cell));
    const key = def.id + '@' + C;
    let entry = cache.get(key);
    if (entry) return entry;

    /* Case A: Measured stone-contour plate (zellij panel, star-and-hexagon & nakhla) */
    if (def.plateKey && window.NEW_ZELLIJ && window.NEW_ZELLIJ[def.plateKey]) {
      const P = window.NEW_ZELLIJ[def.plateKey];
      const k = C / P.w, W = C, H = P.h * k;
      const cellArea = W * H;
      const setDefs = def.id === 'musaddas'
        ? [
            { id: 'khatam12', name: 'Twelve-point stars', ar: 'خاتم ١٢' },
            { id: 'khatam8',  name: 'Eight-point stars',  ar: 'خاتم ٨' },
            { id: 'musaddas', name: 'Wreathed hexagons',  ar: 'مسدسات' },
            { id: 'ward',     name: 'Pointed arches',     ar: 'أقواس' },
            { id: 'shua',     name: 'Radial blades',      ar: 'شعاع' },
            { id: 'dawwar',   name: 'Ray-valley collar',  ar: 'دوار' }
          ]
        : P.sets;
      const counts = new Map(setDefs.map(s => [s.id, 0]));
      const pieces = [];
      const tileSegs = [], seenSeg = new Set();

      for (let i = 0; i < P.stones.length; i++) {
        const raw = P.stones[i], setMeta = P.sets[raw[0]] || P.sets[0];
        const pts = [];
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (let j = 1; j < raw.length; j += 2) {
          const x = raw[j] * k, y = raw[j + 1] * k;
          pts.push([x, y]);
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
        const ac = polyAreaCentroid(pts);
        let setId = setMeta.id;
        if (def.id === 'musaddas') {
          const rel = ac.area / cellArea;
          if (setId === 'khatam') setId = rel > 0.021 ? 'khatam12' : 'khatam8';
          else if (setId === 'ward') setId = rel > 0.0108 ? 'ward' : 'shua';
        }
        counts.set(setId, (counts.get(setId) || 0) + 1);
        pieces.push({
          set: setId,
          sides: pts.length,
          area: +ac.area.toFixed(2),
          cx: +ac.cx.toFixed(2),
          cy: +ac.cy.toFixed(2),
          v: pts
        });

        /* Stamp boundary-straddling stone edges across [-1, 0, 1]^2 and clip to [0, W] × [0, H]
           unless explicit vector stroke segments P.segs are supplied (e.g. nakhla). */
        if (!P.segs) {
          for (let oy = -1; oy <= 1; oy++) {
            const sy = oy * H;
            if (maxY + sy < -1e-4 || minY + sy > H + 1e-4) continue;
            for (let ox = -1; ox <= 1; ox++) {
              const sx = ox * W;
              if (maxX + sx < -1e-4 || minX + sx > W + 1e-4) continue;
              for (let m = 0; m < pts.length; m++) {
                const A = pts[m], B = pts[(m + 1) % pts.length];
                const c = clipBox(A[0] + sx, A[1] + sy, B[0] + sx, B[1] + sy, W, H);
                if (!c) continue;
                const p1 = Math.round(c[0] * 50) + ',' + Math.round(c[1] * 50);
                const p2 = Math.round(c[2] * 50) + ',' + Math.round(c[3] * 50);
                if (p1 === p2) continue;
                const sk = p1 < p2 ? p1 + ':' + p2 : p2 + ':' + p1;
                if (seenSeg.has(sk)) continue;
                seenSeg.add(sk);
                tileSegs.push(c);
              }
            }
          }
        }
      }

      if (P.segs) {
        for (let oy = -1; oy <= 1; oy++) {
          const sy = oy * H;
          for (let ox = -1; ox <= 1; ox++) {
            const sx = ox * W;
            for (let i = 0; i < P.segs.length; i++) {
              const s = P.segs[i];
              const c = clipBox(s[0] * k + sx, s[1] * k + sy, s[2] * k + sx, s[3] * k + sy, W, H);
              if (!c) continue;
              const p1 = Math.round(c[0] * 50) + ',' + Math.round(c[1] * 50);
              const p2 = Math.round(c[2] * 50) + ',' + Math.round(c[3] * 50);
              if (p1 === p2) continue;
              const sk = p1 < p2 ? p1 + ':' + p2 : p2 + ':' + p1;
              if (seenSeg.has(sk)) continue;
              seenSeg.add(sk);
              tileSegs.push(c);
            }
          }
        }
      }

      const sets = setDefs.map(s => ({
        id: s.id, name: s.name, ar: s.ar, count: counts.get(s.id) || 0
      }));
      entry = {
        id: def.id, name: def.name, arabic: def.arabic,
        cell: C, w: W, h: H,
        stones: pieces.length,
        sets,
        pieces,
        edges: tileSegs
      };
      cache.set(key, entry);
      return entry;
    }

    /* Case B: Centreline-ruled pattern planarised on the torus */
    const u = def.build(C), W = u.w, H = u.h;
    const dStamp = def.edges > 250 || u.edges.length > 250 ? 1 : 2;
    const stamped = stampEdges(u, dStamp);
    const ink = arrange(stamped, Math.min(W, H));

    /* Collect unique enclosed stones in fundamental domain [0, W) × [0, H) */
    const gx = W / 400, gy = H / 400;
    const by = new Map();
    const faces = facesOf(ink);
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      if (f.area <= C * C * 1e-5 || f.area > W * H * 0.98) continue;
      const fx = Math.round(f.cx / gx) * gx;
      const fy = Math.round(f.cy / gy) * gy;
      if (fx < -1e-4 || fy < -1e-4 || fx >= W - gx * 0.5 || fy >= H - gy * 0.5) continue;
      by.set(fx.toFixed(2) + ',' + fy.toFixed(2), f);
    }
    const rawPieces = [...by.values()];
    const counts = new Map(def.sets.map(s => [s.id, 0]));
    const pieces = rawPieces.map(f => {
      const set = def.classify(f, W, H);
      counts.set(set, (counts.get(set) || 0) + 1);
      return { set, sides: f.v.length, area: +f.area.toFixed(2), cx: +f.cx.toFixed(2), cy: +f.cy.toFixed(2), v: f.v };
    });

    /* Clip arranged edges cleanly to [0, W] × [0, H] for seamless SVG tiling */
    const tileSegs = [], seenSeg = new Set();
    for (let i = 0; i < ink.length; i++) {
      const s = ink[i];
      const c = clipBox(s[0], s[1], s[2], s[3], W, H);
      if (!c) continue;
      const p1 = Math.round(c[0] * 50) + ',' + Math.round(c[1] * 50);
      const p2 = Math.round(c[2] * 50) + ',' + Math.round(c[3] * 50);
      if (p1 === p2) continue;
      const sk = p1 < p2 ? p1 + ':' + p2 : p2 + ':' + p1;
      if (seenSeg.has(sk)) continue;
      seenSeg.add(sk);
      tileSegs.push(c);
    }

    const sets = def.sets.map(s => ({
      id: s.id, name: s.name, ar: s.ar, count: counts.get(s.id) || 0
    }));

    entry = {
      id: def.id, name: def.name, arabic: def.arabic,
      cell: C, w: W, h: H,
      stones: pieces.length,
      sets,
      pieces,
      edges: tileSegs
    };
    cache.set(key, entry);
    return entry;
  }

  /* Seamless empty moucharabieh / zellij SVG tile — crisp incised lines, zero fill */
  function svgTile(id, cell, opts) {
    const o = opts || {};
    const m = get(id, cell);
    const color = o.color || '#3b3022';
    const op = o.op == null ? 0.56 : o.op;
    const width = o.width == null ? 1.15 : o.width;
    let d = '';
    for (let i = 0; i < m.edges.length; i++) {
      const e = m.edges[i];
      d += 'M' + e[0].toFixed(2) + ' ' + e[1].toFixed(2) + 'L' + e[2].toFixed(2) + ' ' + e[3].toFixed(2);
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + m.w.toFixed(2) +
      '" height="' + m.h.toFixed(2) + '" viewBox="0 0 ' + m.w.toFixed(2) + ' ' + m.h.toFixed(2) +
      '"><path d="' + d + '" fill="none" stroke="' + color + '" stroke-opacity="' + op.toFixed(3) +
      '" stroke-width="' + width.toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function tileUrl(id, cell, opts) {
    return "url('data:image/svg+xml," + encodeURIComponent(svgTile(id, cell, opts)).replace(/%20/g, ' ') + "')";
  }

  window.MASH_DAY = {
    list: DEFS,
    byId,
    get,
    svgTile,
    tileUrl
  };
})();
