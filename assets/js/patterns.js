/* ────────────────────────────────────────────────────────────── moucharabieh ---
   Sixteen lattice families. Ten are the craftsman's own construction: a regular
   polygon is drawn, the same polygon is turned on its own centre, and the
   crossings are the pattern. The eleventh is the girih web, which is no motif
   at all but six rulings: every line at thirty-degree intervals tangent to one
   small circle struck at every point of the triangular lattice. The last five
   are re-derived from plates — an isometric
   ruling, a rosette mosaic, a wall of interlaced arches, a sheet of girih —
   and are struck the way the craftsman strikes them: parallel straps at nought,
   sixty and a hundred and twenty degrees, or arcs from two centres. Nothing
   here is traced freehand, so the same numbers can tile a CSS layer, steer the
   currents in the hero, and be extruded into the museum ceiling.

   Each pattern is two views of one construction. p.draw(C) is the picture: the
   motif drawn once per cell — centres live in the half-open fundamental domain —
   with the renderer stamping the nine periodic copies, which is what closes the
   rim; a star centred on the corner arrives complete on both sides of it.
   p.unit(C) is the net the currents run: the same straps sawn at every crossing,
   so a joint is a node instead of a place a line flies through, and the motifs
   that touch nothing are tied to the lattice around them. Anything that carves
   wants the drawing — a ceiling cut from a strap sawn into nine lengths is nine
   prisms — anything that traces wants the net.

   Edges carry a family index: 0 the primary star or band, 1 the construction
   lines that generated it, 2 the ties and joints. The CSS ground reads each
   family at its own weight, so the scaffolding stays quieter than the strap. */
(function () {
  const PI = Math.PI, R3 = Math.sqrt(3);

  /* A regular p-gon and the same polygon turned half a step: their union is the
     2p-pointed star. Outer points fall every π/p, the notches halfway between,
     and the notch radius is where the two edges cross — R·cos(π/p)/cos(π/2p).
     That is the 0.765 of the eight-point khatam and the 0.897 of the
     twelve-fold rosette, which is why the two read so differently. */
  function starPts(cx, cy, R, p, rot) {
    const ri = R * Math.cos(PI / p) / Math.cos(PI / (2 * p));
    const out = [];
    for (let k = 0; k < 4 * p; k++) {
      const a = rot + k * PI / (2 * p), r = (k % 2 ? ri : R);
      out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return out;
  }
  function ngonPts(cx, cy, R, p, rot) {
    const out = [];
    for (let k = 0; k < p; k++) {
      const a = rot + k * 2 * PI / p;
      out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
    }
    return out;
  }

  /* eight points alternating between two radii — the four-armed cross, and any
     other star whose outer points are not a polygon turned on itself */
  function alt8(cx, cy, ro, ri, rot) {
    const out = [];
    for (let k = 0; k < 8; k++) {
      const a = (rot || 0) + k * PI / 4, r = (k % 2 ? ri : ro);
      out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return out;
  }

  /* the same alternation at any number of lobes: four gives the quatrefoil,
     whose outer points are the lobe apexes and whose inner ones are the notches
     the lobes meet at */
  function alt(cx, cy, ro, ri, n, rot) {
    const out = [];
    for (let k = 0; k < 2 * n; k++) {
      const a = (rot || 0) + k * PI / n, r = (k % 2 ? ri : ro);
      out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return out;
  }

  /* The darj: a lozenge whose four sides are staircases. A step is a riser and
     a tread of the same depth, so the profile climbs the 45° side of the
     rhombus in level treads — the motif cut into the sebka panels of the
     Almohad minarets. Every side opens on a riser, which keeps the alternation
     unbroken all the way round the closed profile. */
  function stepped(cx, cy, q, k) {
    const s = [[cx, cy - q]], d = q / k;
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => {
      for (let t = 0; t < k; t++) {
        const p = s[s.length - 1];
        s.push([p[0], p[1] + sy * d]);
        const n = s[s.length - 1];
        s.push([n[0] + sx * d, n[1]]);
      }
    });
    s.pop();                       /* the last tread lands back on the top */
    return s;
  }

  /* ── the cleaning ────────────────────────────────────────────────────────
     A plate measured off a photograph brings the photograph with it: the same
     break laid twice, in two strokes that meet in the middle of it instead of
     running its whole length. In the traced ceiling that is invisible — ink over
     ink reads as one ink. In the pavement it is the whole difference between a
     floor and a gravel path, because every doubled line crosses every other
     line one more time, every extra crossing cuts one more stone in two, and
     the inventory the floor reports is then a census of fragments rather than of
     shapes. Measured on this plate: 573 strokes in a cell, 308 of them lying on
     another stroke, and a ground shattered into 6,950 pieces under 800 px².

     So the strokes that lie on one another are laid once. They are *merged*, not
     deleted: two strokes on the same line that overlap or touch are replaced by
     the one run covering both, which is the same set of points the drawing
     already made — so no ring can open that was not already open. Deleting by
     length was tried and is wrong: the stitched view saws every chord at every
     crossing, so the rosette's own fence arrives as fragments, and dropping the
     short ones opened the fence at four of its twenty-four chords, unhooked the
     web from the panel, and left the floor laying 487 crumbs over 9.4 per cent
     of the hero with the whole field thrown out as the outside of the drawing.
     Connectivity is the one property a cut view may not lose, because a pattern
     that does not close encloses nothing. */
  function clean(u, C) {
    const HAIR = C * .01;
    const E = u.edges, P = u.pts, n = E.length;
    const L = new Float64Array(n), DX = new Float64Array(n), DY = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const A = P[E[i][0]], B = P[E[i][1]];
      DX[i] = B[0] - A[0]; DY[i] = B[1] - A[1];
      L[i] = Math.hypot(DX[i], DY[i]);
    }
    const par = new Int32Array(n);
    for (let i = 0; i < n; i++) par[i] = i;
    const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (let i = 0; i < n; i++) {
      if (L[i] < .5) continue;
      for (let j = i + 1; j < n; j++) {
        if (L[j] < .5 || find(i) === find(j)) continue;
        if (Math.abs(DX[i] * DY[j] - DY[i] * DX[j]) / (L[i] * L[j]) > .02) continue;
        /* i is the longer, so it is the line; j's ends must sit on it */
        const a = L[i] >= L[j] ? i : j, b = a === i ? j : i;
        const ax = P[E[a][0]][0], ay = P[E[a][0]][1];
        const ll = L[a] * L[a];
        let far = 0;
        for (const q of [E[b][0], E[b][1]]) {
          const px = P[q][0], py = P[q][1];
          const d = Math.abs((px - ax) * DY[a] - (py - ay) * DX[a]) / L[a];
          if (d > far) far = d;
        }
        if (far > HAIR) continue;
        /* and the two runs must meet: overlap, or a gap no wider than the hair.
           Beyond that they are two breaks with ground between them. a's own run
           is [0,1] along its line by definition, so only b's span is measured. */
        let oc = 1e18, od = -1e18;
        for (const q of [E[b][0], E[b][1]]) {
          const t = ((P[q][0] - ax) * DX[a] + (P[q][1] - ay) * DY[a]) / ll;
          if (t < oc) oc = t; if (t > od) od = t;
        }
        const g = HAIR / L[a];
        if (oc > 1 + g || od < -g) continue;
        par[find(b)] = find(a);
      }
    }
    /* one run per group, along the group's own longest stroke */
    const grp = new Map();
    for (let i = 0; i < n; i++) {
      if (L[i] < .5) continue;
      const r = find(i);
      let g = grp.get(r);
      if (!g) grp.set(r, g = {lead: i, members: []});
      g.members.push(i);
      if (L[i] > L[g.lead]) g.lead = i;
    }
    const v = makeUnit(u.w, u.h);
    let kept = 0;
    grp.forEach(g => {
      const a = g.lead, A0 = P[E[a][0]];
      const ax = A0[0], ay = A0[1];
      const ll = L[a] * L[a];
      let lo = 0, hi = 1, fam = 3;
      for (const i of g.members) {
        for (const q of [E[i][0], E[i][1]]) {
          const t = ((P[q][0] - ax) * DX[a] + (P[q][1] - ay) * DY[a]) / ll;
          if (t < lo) lo = t; if (t > hi) hi = t;
        }
        /* a wall is louder than a tie and a tie louder than a ruler: the group
           is the break the chisel made, whatever ink happened to say so */
        const f = E[i][2] | 0;
        fam = Math.min(fam, f === 0 ? 0 : f === 2 ? 1 : 2);
      }
      v.seg([ax + DX[a] * lo, ay + DY[a] * lo], [ax + DX[a] * hi, ay + DY[a] * hi],
        fam === 0 ? 0 : fam === 1 ? 2 : 1);
      kept++;
    });
    return Object.assign({}, u, {pts: v.pts, edges: v.edges, clean: n - kept});
  }

  function makeUnit(w, h) {
    const pts = [], idx = new Map(), edges = [];
    const key = (x, y) => Math.round(x * 100) + '|' + Math.round(y * 100);
    function add(x, y) {
      const k = key(x, y);
      let i = idx.get(k);
      if (i === undefined) { i = pts.length; pts.push([x, y]); idx.set(k, i); }
      return i;
    }
    function poly(list, fam) {
      const ids = list.map(([x, y]) => add(x, y));
      for (let i = 0; i < ids.length; i++)
        edges.push([ids[i], ids[(i + 1) % ids.length], fam, -1]);
    }
    function seg(a, b, fam, s) {
      edges.push([add(a[0], a[1]), add(b[0], b[1]), fam, s === undefined ? -1 : s]);
    }
    /* one motif per cell, over the half-open domain, so the nine stamps in
       svgTile reproduce the plane without drawing any centre twice.
       'centred' adds the second sub-lattice a c2mm cell needs — the crossings
       of a 45° net lie on it; 'tri' shifts every alternate row half a step
       across, which is what a triangular lattice is. */
    function lattice(dx, dy, fn, mode) {
      for (let j = 0; j * dy < h - 1e-9; j++) {
        const off = (mode === 'tri' && j % 2) ? dx / 2 : 0;
        for (let i = 0; i * dx < w - 1e-9; i++) fn(i * dx + off, j * dy);
      }
      if (mode === 'centred')
        for (let j = 0; j * dy < h - 1e-9; j++)
          for (let i = 0; i * dx < w - 1e-9; i++) fn(i * dx + dx / 2, j * dy + dy / 2);
    }
    /* a 45° band across the cell, cut every `step` so the crossings are nodes */
    function band(c, slope, step, fam) {
      for (let x = 0; x < w - 1e-9; x += step) {
        const x1 = Math.min(x + step, w);
        seg([x, slope * x + c], [x1, slope * x1 + c], fam);
      }
    }
    return { w, h, pts, edges, poly, seg, lattice, band };
  }

  /* ── rulings ──────────────────────────────────────────────────────────────
     A family of parallel straps is one number wide and one number apart, so it
     is worth writing as a ruling instead of as polygons. A line is fixed by the
     angle it runs at and the perpendicular offset v from the origin; the cell
     clips it and stamping the cell reproduces the family — but only if the
     representatives are the orbit of v under the cell's own period lattice,
     which on the isometric net is not the same count in all three directions:
     the horizontals need two, v = 0 and v = g, because their orbit is 2g·Z; the
     two obliques need one each, and the 120° one sits at v = -g because v = 0
     there passes through the corner alone and clips to nothing. */
  function chord(u, ang, v, fam) {
    const r = ang * PI / 180, co = Math.cos(r), si = Math.sin(r);
    const bx = -si * v, by = co * v;
    let t0 = -Infinity, t1 = Infinity;
    for (const [d, o, hi] of [[co, bx, u.w], [si, by, u.h]]) {
      if (Math.abs(d) < 1e-12) { if (o < -1e-9 || o > hi + 1e-9) return; continue; }
      const a = -o / d, b = (hi - o) / d;
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    }
    if (!(t1 - t0 > 1e-9)) return;
    u.seg([bx + co * t0, by + si * t0], [bx + co * t1, by + si * t1], fam);
  }
  /* the strap, not the line: two edges a half-width either side of the ruling,
     so the band has faces for the saw to cut and the joint has flats to sit on */
  function strap(u, ang, v, t, fam) {
    chord(u, ang, v - t / 2, fam);
    chord(u, ang, v + t / 2, fam);
  }

  /* an arc walked in equal steps: the two-centre arch has no straight side, so
     its strap is a polyline the stitcher cuts wherever another crosses it */
  function arcPts(cx, cy, R, a0, a1, n) {
    const out = [];
    for (let k = 0; k <= n; k++) {
      const a = a0 + (a1 - a0) * k / n;
      out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
    }
    return out;
  }

  /* ── stitching ──────────────────────────────────────────────────────────
     A pattern drawn straight from polygons is a picture; the currents need a
     net. Two things separate them, and both are fixed here rather than
     family by family:

     a crossing is not a joint. Two straps that pass through one another
     without sharing a vertex are two drawings on top of each other, and a
     current running the first flies over the second without ever being able
     to turn. So every strap is cut wherever other ink meets it — across the
     middle, or with a vertex landing on its run, which is the tap of one
     strap butting against the face of another.

     a motif can sit inside another and touch nothing. The seal in a khatam,
     the ring in a rosette, the lozenge in a sebka net: whole drawings with
     no node in common with the ground around them, so the currents give them
     up as blind alleys after one or two edges. They are tied to the nearest
     ink, which is what the carpenter does anyway when a piece has nothing to
     be glued to.

     All of it is done in the periodic frame — the cell stamped three and five
     times, the work run on the plane, the result folded back into the
     fundamental domain by the midpoint — so the rim still closes and the ties
     that cross it come out on both sides. */

  function raw(u) {
    return u.edges.map(([a, b, f]) => [u.pts[a][0], u.pts[a][1], u.pts[b][0], u.pts[b][1], f]);
  }
  /* the list stamped (2d+1)² about the cell, the cell itself first */
  function stamp(e, W, H, d) {
    const out = e.slice();
    for (let oy = -d; oy <= d; oy++)
      for (let ox = -d; ox <= d; ox++) {
        if (!ox && !oy) continue;
        const sx = ox * W, sy = oy * H;
        for (const x of e) out.push([x[0] + sx, x[1] + sy, x[2] + sx, x[3] + sy, x[4]]);
      }
    return { edges: out, centre: e.length };
  }
  const n2 = v => Math.round(v * 100);
  function keyOf(ax, ay, bx, by, f) {
    const a = n2(ax) + ',' + n2(ay), b = n2(bx) + ',' + n2(by);
    return f + '|' + (a < b ? a + '-' + b : b + '-' + a);
  }
  /* one edge per orbit: whichever copy has its midpoint in the cell */
  function fold(e, W, H) {
    const map = new Map();
    for (const [ax, ay, bx, by, f] of e) {
      const kx = Math.floor((ax + bx) / 2 / W), ky = Math.floor((ay + by) / 2 / H);
      const a = ax - kx * W, b = ay - ky * H, c = bx - kx * W, d = by - ky * H;
      const k = keyOf(a, b, c, d, f);
      if (!map.has(k)) map.set(k, [a, b, c, d, f]);
    }
    return [...map.values()];
  }

  /* buckets: anything whose box covers a cell of this grid is a candidate */
  function boxes(list, box, size) {
    const g = new Map();
    for (let i = 0; i < list.length; i++) {
      const [x0, y0, x1, y1] = box(list[i]);
      for (let y = Math.floor(y0 / size); y <= Math.floor(y1 / size); y++)
        for (let x = Math.floor(x0 / size); x <= Math.floor(x1 / size); x++) {
          const k = x + '|' + y;
          let a = g.get(k);
          if (!a) g.set(k, a = []);
          a.push(i);
        }
    }
    return g;
  }

  /* the vertices of a raw list, merged the way the unit merges its own */
  function nodes(e) {
    const id = new Map(), pts = [];
    const at = (x, y) => {
      const k = n2(x) + '|' + n2(y);
      let i = id.get(k);
      if (i === undefined) { i = pts.length; pts.push([x, y]); id.set(k, i); }
      return i;
    };
    return { pts, ei: e.map(([ax, ay, bx, by]) => [at(ax, ay), at(bx, by)]) };
  }

  /* Where the ink meets itself, as points rather than as fractions: a joint
     measured along a strap that has already been cut is a fraction of a
     shorter run, so fractions get finer every round and the net never settles.
     Both tolerances are proportions of the cell, not pins and pixels. The
     pattern is the same drawing at 56 as at 168, and an absolute hair reads as
     a cliff at one size and a rounding error at the other — which is how a net
     that is whole at the default cell grows islands at the sizes the
     randomizer happens to roll. */
  const RUNK = .0094;      /* of the cell: closer to the end than this, it is the end */
  const HITK = 4e-4;       /* of the cell squared, off the run, for a tap to land */
  const runOf = (W, H) => Math.max(.05, RUNK * Math.min(W, H));
  const hitOf = (W, H) => HITK * Math.min(W, H) * Math.min(W, H);

  function marks(e, nm, size, centre, hit) {
    const m = [];
    const put = (i, x, y) => m.push([i, x, y]);
    const a = e.map(([ax, ay, bx, by]) => {
      const dx = bx - ax, dy = by - ay;
      return [ax, ay, dx, dy, dx * dx + dy * dy];
    });
    const box = x => [Math.min(x[0], x[0] + x[2]), Math.min(x[1], x[1] + x[3]),
      Math.max(x[0], x[0] + x[2]), Math.max(x[1], x[1] + x[3])];
    const gb = boxes(a, box, size);
    /* Only the cell's own straps are kept, so only they are searched: a
       crossing found between the cell and one of its copies is recorded on
       both, and the periodic twin of every other crossing turns up when the
       loop reaches the copy's own centre edge. */
    for (let i = 0; i < centre; i++) {
      const P = a[i], b = box(P);
      for (let cy = Math.floor(b[1] / size); cy <= Math.floor(b[3] / size); cy++)
        for (let cx = Math.floor(b[0] / size); cx <= Math.floor(b[2] / size); cx++) {
          const q = gb.get(cx + '|' + cy);
          if (!q) continue;
          for (const j of q) {
            if (j === i) continue;
            const Q = a[j];
            const den = P[2] * Q[3] - P[3] * Q[2];
            if (Math.abs(den) < 1e-12) continue;
            const ox = Q[0] - P[0], oy = Q[1] - P[1];
            const t = (ox * Q[3] - oy * Q[2]) / den;
            if (t <= 0 || t >= 1) continue;
            const u = (ox * P[3] - oy * P[2]) / den;
            if (u <= 0 || u >= 1) continue;
            const x = P[0] + t * P[2], y = P[1] + t * P[3];
            put(i, x, y);
            put(j, x, y);
          }
        }
    }
    /* a vertex standing in the middle of a run: the tap of one strap butted
       against the face of another, which is a joint even though nothing crosses.
       The mark is the vertex's own point, not its shadow on the run, so the two
       merge into one node instead of arriving a pixel apart. */
    const pb = boxes(nm.pts, p => [p[0], p[1], p[0], p[1]], size);
    for (let i = 0; i < centre; i++) {
      const P = a[i];
      if (P[4] < 1e-9) continue;
      const b = box(P);
      for (let cy = Math.floor(b[1] / size); cy <= Math.floor(b[3] / size); cy++)
        for (let cx = Math.floor(b[0] / size); cx <= Math.floor(b[2] / size); cx++) {
          const q = pb.get(cx + '|' + cy);
          if (!q) continue;
          for (const n of q) {
            const p = nm.pts[n];
            const t = ((p[0] - P[0]) * P[2] + (p[1] - P[1]) * P[3]) / P[4];
            if (t <= 0 || t >= 1) continue;
            const qx = P[0] + t * P[2] - p[0], qy = P[1] + t * P[3] - p[1];
            if (qx * qx + qy * qy < hit) put(i, p[0], p[1]);
          }
        }
    }
    return m;
  }

  /* the straps, broken at those points. A tap within a hair of a strap's own
     end is the end, not a cut: it is dropped, and the run keeps its vertex. */
  function cut(e, m, hair) {
    const ts = e.map(() => []);
    for (let k = 0; k < m.length; k++) {
      const [i, x, y] = m[k];
      if (i >= ts.length) continue;
      const E = e[i];
      const dx = E[2] - E[0], dy = E[3] - E[1], L2 = dx * dx + dy * dy;
      if (!(L2 > 1e-9)) continue;
      const t = ((x - E[0]) * dx + (y - E[1]) * dy) / L2;
      if (t <= 0 || t >= 1) continue;
      const d = Math.min(t, 1 - t) * Math.sqrt(L2);
      if (d < hair) continue;
      ts[i].push([t, x, y]);
    }
    const out = [];
    const run = (ax, ay, bx, by, f) => out.push([ax, ay, bx, by, f]);
    for (let i = 0; i < e.length; i++) {
      const E = e[i], list = ts[i].sort((a, b) => a[0] - b[0]);
      let px = E[0], py = E[1];
      for (const [t, x, y] of list) {
        if (Math.hypot(x - px, y - py) < hair) continue;
        run(px, py, x, y, E[4]);
        px = x; py = y;
      }
      if (Math.hypot(E[2] - px, E[3] - py) > hair / 2) run(px, py, E[2], E[3], E[4]);
    }
    return out;
  }

  /* cut at every joint the plane shows, and keep the cell's own copies */
  function jointed(e, W, H) {
    const p = stamp(e, W, H, 1), size = Math.max(6, Math.min(W, H) / 3);
    const m = marks(p.edges, nodes(p.edges), size, p.centre, hitOf(W, H));
    /* the stamps are there to be crossed, not to be kept: the cell's own strap
       and its copy eight streets away are the same orbit, and keeping both
       would lay an uncut line over the cut one for a current to fly down */
    return cut(p.edges.slice(0, p.centre), m, runOf(W, H));
  }
  /* a cut makes a vertex, and a vertex makes cuts further along, so the pass is
     run until the count settles — the second round finds the joints the first
     one created out of nothing */
  function jointed_till(e, W, H) {
    for (let k = 0; k < 4; k++) {
      const n = jointed(e, W, H);
      const done = n.length === e.length;
      e = n;
      if (done) break;
    }
    return e;
  }

  /* union-find over a block of the plane */
  function pieces(e, W, H) {
    const s = stamp(e, W, H, 1).edges, n = nodes(s);
    const par = new Int32Array(n.pts.length);
    for (let i = 0; i < par.length; i++) par[i] = i;
    const find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    for (const [i, j] of n.ei) { const a = find(i), b = find(j); if (a !== b) par[a] = b; }
    return { pts: n.pts, find, count: par.length };
  }

  /* ties: every piece that is not the net itself runs out to the nearest ink,
     shortest link first, until the plane is one drawing or the next link is
     too far away to pass for a joint. A whole set of pieces is tied per round
     and folded back between them, so the plane is rebuilt three times and not
     once per tie. */
  function tie(e, W, H, cap) {
    let out = e, added = 0;
    for (let pass = 0; pass < 6; pass++) {
      const g = pieces(out, W, H);
      const root = [], n = new Map();
      for (let i = 0; i < g.count; i++) {
        const r = g.find(i);
        root.push(r);
        n.set(r, (n.get(r) || 0) + 1);
      }
      if (n.size <= 1) break;
      let big = root[0];
      for (const [r, k] of n) if (k > n.get(big)) big = r;

      const gb = boxes(g.pts, p => [p[0], p[1], p[0], p[1]], cap);
      const near = (i, r) => {
        const P = g.pts[i];
        const cx = Math.floor(P[0] / cap), cy = Math.floor(P[1] / cap);
        let best = -1, bd = cap;
        for (let y = cy - 1; y <= cy + 1; y++)
          for (let x = cx - 1; x <= cx + 1; x++) {
            const o = gb.get(x + '|' + y);
            if (!o) continue;
            for (const j of o) {
              if (root[j] === r) continue;
              const dx = g.pts[j][0] - P[0], dy = g.pts[j][1] - P[1];
              const d = Math.sqrt(dx * dx + dy * dy);
              if (d < bd) { bd = d; best = j; }
            }
          }
        return best;
      };
      const cands = [];
      for (let i = 0; i < g.count; i++) {
        if (root[i] === big) continue;
        const j = near(i, root[i]);
        if (j >= 0) cands.push([Math.hypot(g.pts[j][0] - g.pts[i][0], g.pts[j][1] - g.pts[i][1]), i, j]);
      }
      cands.sort((x, y) => x[0] - y[0]);
      const done = new Set(), links = [];
      for (const [, i, j] of cands) {
        const k = root[i] + '|' + root[j], l = root[j] + '|' + root[i];
        if (done.has(k)) continue;
        done.add(k); done.add(l);
        links.push([g.pts[i][0], g.pts[i][1], g.pts[j][0], g.pts[j][1], 2]);
      }
      if (!links.length) break;
      added += links.length;
      out = fold(out.concat(links), W, H);
    }
    return { edges: out, added };
  }

  function stitch(u) {
    const W = u.w, H = u.h;
    let e = jointed_till(raw(u), W, H);
    const t = tie(e, W, H, Math.min(W, H) * .3);
    if (t.added) e = jointed_till(t.edges, W, H);
    const v = makeUnit(W, H);
    for (const [ax, ay, bx, by, f] of e) v.seg([ax, ay], [bx, by], f);
    return v;
  }

  /* ── 1. Khatam — the seal. Two squares of one size, the second turned
        forty-five degrees, one star to a cell. ───────────────────────────── */
  function khatam(C) {
    const u = makeUnit(C, C), R = C * 0.46;
    u.lattice(C, C, (cx, cy) => {
      u.poly(starPts(cx, cy, R, 4, 0), 0);
      u.poly(ngonPts(cx, cy, R, 4, 0), 1);
      u.poly(ngonPts(cx, cy, R, 4, PI / 4), 1);
      u.poly(ngonPts(cx, cy, R * 0.34, 4, PI / 4), 2);   /* the seal inside the seal */
    });
    return u;
  }

  /* ── 2. Khatam wa salib — star and cross. Stars of radius C/2 on the cell
        corners, so their tips meet at the edge midpoints; the gap left in the
        middle is a four-armed cross whose points land on those same midpoints
        and whose notches land on the four star tips poking toward the centre.
        Its reach is C(√2−1)/2, the half-diagonal less one radius. Every one of
        its eight vertices is already a star vertex, which is what makes the
        two shapes one net rather than two drawings. ─────────────────────── */
  function starCross(C) {
    const u = makeUnit(C, C), R = C / 2;
    const cr = C * (Math.SQRT2 - 1) / 2;
    u.lattice(C, C, (cx, cy) => u.poly(starPts(cx, cy, R, 4, 0), 0));
    u.lattice(C, C, (cx, cy) => u.poly(alt8(cx + C / 2, cy + C / 2, C / 2, cr), 2));
    return u;
  }

  /* The other side of the same family: not the ruled web but the two stones
     that were cut from it, for anything that lays a wall instead of tracing a
     current. The cross is not struck from a radius of its own here — the reach
     C(√2−1)/2 leaves its four notches short of the star vertices and opens a
     kite at every pinch, which is a link, and a link is a third piece. Walked
     corner by corner out of the stars' own vertices it is the void they leave:
     0.585786 of the cell star, 0.414214 = √2−1 cross, one together, nothing
     left over to tile.

     Each stone is emitted once, by the one cell it belongs to. For the cross
     that is the cell it fills; for the star it is the cell standing up and
     left of it. Emit the star at its own corner instead and every star is laid
     four times over — and a glaze at .74 laid four times is not the same
     stone, it is a darker one. */
  function scStar(C) { return starPts(C, C, C / 2, 4, 0); }
  function scCross(C) {
    const R = C / 2, RI = R * Math.cos(PI / 4) / Math.cos(PI / 8), out = [];
    for (const [sx, sy] of [[0, 0], [0, C], [C, C], [C, 0]]) {
      const b = Math.atan2(C / 2 - sy, C / 2 - sx);
      for (let k = -2; k <= 2; k++) {
        if (k === -2 && out.length) continue;   /* the chain seam is one point */
        const a = b + k * PI / 8, r = k % 2 ? RI : R;
        out.push([sx + r * Math.cos(a), sy + r * Math.sin(a)]);
      }
    }
    const last = out[out.length - 1];
    if (Math.hypot(last[0] - out[0][0], last[1] - out[0][1]) < 1e-9) out.pop();
    return out;
  }
  function starCrossPieces(C) {
    const flat = p => p.reduce((a, xy) => a.concat(xy), []);
    return [{ set: 0, v: flat(scStar(C)) }, { set: 1, v: flat(scCross(C)) }];
  }
  /* every seam in the paved plane is an edge of exactly one star, so the
     star's own sixteen runs are the whole grout web — struck once per cell */
  function starCrossRuns(C) {
    const s = scStar(C);
    return s.map((p, i) => {
      const q = s[(i + 1) % s.length];
      return [p[0], p[1], q[0], q[1]];
    });
  }

  /* ── 3. Darj wa ktaf — the sebka net. The ground is two families of 45°
        bands a half-cell apart, so a band that runs off one edge comes back
        on the next. The crossings lie on both halves of the centred cell; on
        each one a stepped lozenge, and inside it the small square the steps
        frame. ────────────────────────────────────────────────────────────── */
  function sebka(C) {
    const u = makeUnit(C, C), g = C / 2, q = C / 5;
    for (let k = -2; k <= 3; k++) {
      u.band(k * g, 1, g / 2, 0);
      u.band(k * g, -1, g / 2, 0);
    }
    u.lattice(g, g, (cx, cy) => u.poly(stepped(cx, cy, q, 2), 1), 'centred');
    u.lattice(g, g, (cx, cy) => u.poly(ngonPts(cx, cy, q / 3, 4, PI / 4), 2), 'centred');
    return u;
  }

  /* ── 4. Shubbak — the moucharabieh itself. Short turned pieces faced into
        polygonal joints at forty-five degrees. A bobbin has a width, so each
        band is echoed by a second line, and every joint is an octagon. ───── */
  function shubbak(C) {
    const u = makeUnit(C, C), r = C * 0.18;
    for (const [cx, cy] of [[0, 0], [C / 2, C / 2]]) u.poly(ngonPts(cx, cy, r, 8, PI / 8), 0);
    const o0 = ngonPts(0, 0, r, 8, PI / 8);
    for (const [a0, a1, b0, b1, nx, ny] of [
      [0, 1, 4, 5, C / 2, C / 2],
      [2, 3, 6, 7, -C / 2, C / 2],
      [4, 5, 0, 1, -C / 2, -C / 2],
      [6, 7, 2, 3, C / 2, -C / 2]
    ]) {
      const on = ngonPts(nx, ny, r, 8, PI / 8);
      u.seg(o0[a0], on[b1], 2);
      u.seg(o0[a1], on[b0], 2);
    }
    return u;
  }

  /* ── 5. Itr al-ithnā ʿashar — the twelve-fold rosette. A hexagon of the
        tiling radius, C/√3, is drawn twice on every centre: once as it stands
        and once turned thirty degrees. Each one alone is a honeycomb whose
        sides meet the neighbour's side exactly; two of them crossed are the
        rosette, and the twelve petals are the lens where the two combs
        overlap. The lattice is triangular: rows C√3/2 apart, every alternate
        row stepped half a cell across, so the cell is two rows tall. ─────── */
  function rosette12(C) {
    const dx = C, dy = C * Math.sqrt(3) / 2;
    const u = makeUnit(dx, dy * 2), R = C / Math.sqrt(3);
    u.lattice(dx, dy, (cx, cy) => {
      u.poly(ngonPts(cx, cy, R, 6, 0), 0);
      u.poly(ngonPts(cx, cy, R, 6, PI / 6), 0);
      u.poly(ngonPts(cx, cy, R * 0.52, 12, PI / 12), 2);
    }, 'tri');
    return u;
  }

  /* ── 6. Itr al-ʿishrīn — the sixteen-petal rosette, built the same way: an
        octagon of the tiling radius, C/(2 cos 22.5°), drawn twice, the second
        turned the twenty-two and a half degrees between its flats. Two
        octagonal combs crossed give sixteen petals, and the ring inside is
        the seal the carver leaves in the middle. A carved cedar salon is
        built out of this one. ───────────────────────────────────────────── */
  function rosette16(C) {
    const u = makeUnit(C, C), R = C / (2 * Math.cos(PI / 8));
    u.lattice(C, C, (cx, cy) => {
      u.poly(ngonPts(cx, cy, R, 8, 0), 0);
      u.poly(ngonPts(cx, cy, R, 8, PI / 8), 0);
      u.poly(ngonPts(cx, cy, R * 0.52, 8, PI / 8), 2);
      u.poly(ngonPts(cx, cy, R * 0.2, 8, 0), 2);
    });
    return u;
  }

  /* ── 7. Khatam ʿashar thalāthūn — the twelve-pointed star: a dodecagram on
        the points of a triangular lattice, its points reaching past the
        halfway mark so the neighbours' points cross them.

        The panel has to be a cut, not a picture: every piece has to be bounded
        by lines the cutter actually chiselled, and a shape floated inside a
        void divides nothing — it only slices the ground into rinds. So nothing
        is drawn in the voids here. What three stars leave between them is
        already closed by their own outlines except for one corridor, the gap
        between two facing points, and a notch — not a point — faces every
        triangle, so the corridor is C − 2·ro·cos15° wide: a quarter of the
        star's own reach. Two short ties, one along each side of the corridor,
        and the corridor becomes a piece: six sides, four of them the stars' own
        edges, the elongated hexagon a cutter names a khtam. The ground left at
        the centre of three stars is then bounded by three notches and three
        ties, and the net is one piece with nothing loose inside it. ─────── */
  function khatam12(C) {
    const dx = C, dy = C * Math.sqrt(3) / 2;
    const u = makeUnit(dx, dy * 2);
    /* Twelve points, and turned fifteen degrees so a notch faces the middle of
       every triangle and the points meet the points of the six neighbours
       along the lattice axes.
       The notch sits at 0.66 of the reach. A deeper cut gives mathematically
       sharper points and plaster needles instead of them: the offset of a
       strap half as wide as the point is long crosses itself before it gets to
       the tip. */
    const ro = C * 0.44, ri = ro * 0.66, Rc = ri * 0.4;
    u.lattice(dx, dy, (cx, cy) => {
      const pts = alt(cx, cy, ro, ri, 12, PI / 12);
      u.poly(pts, 0);
      /* the heart: a dodecagon whose twelve corners sit on the twelve spokes,
         so it is joined to the petals along whole edges, never at a point */
      u.poly(ngonPts(cx, cy, Rc, 12, 0), 2);
      /* the twelve spokes, out to the notches the points are cut between. These
         are the saw lines the panel shows: the star is not one strap but twelve
         khtam laid point to point, and a spoke is the joint between two of them.
         Both ends land on vertices the outline and the heart were drawn with, so
         the weld is exact at every cell, not a sub-pixel overshoot */
      for (let k = 0; k < 12; k++) {
        const a = k * PI / 6;
        u.seg([cx + Rc * Math.cos(a), cy + Rc * Math.sin(a)], pts[(2 * k + 23) % 24], 2);
      }
      /* the ties, taken out of the star's own vertex list — and out of the
         neighbour's, built by the same call — so an endpoint is the very number
         the outline was drawn with and welds to it, leaving no needle of a gap
         for the walk to trip over */
      for (const m of [0, 4, 8]) {
        const dir = m * PI / 12;
        const nb = alt(cx + C * Math.cos(dir), cy + C * Math.sin(dir), ro, ri, 12, PI / 12);
        u.seg(pts[m], nb[(m + 10) % 24], 2);
        u.seg(pts[(m + 22) % 24], nb[(m + 12) % 24], 2);
      }
    }, 'tri');
    return u;
  }

  /* ── 8. Hazb — the octagonal joint. Octagons with a flat toward every
        neighbour tile the square net at spacing C exactly, because the
        apothem is then C/2; what they cannot cover is the void on the
        diagonal, and that void is a square of the same side turned forty-five
        degrees. The star inside the octagon is the joint the carpenter cuts. ─ */
  function hazb(C) {
    const u = makeUnit(C, C);
    const Ro = C / (2 * Math.cos(PI / 8)), Rs = C * (Math.SQRT2 - 1) / Math.SQRT2;
    u.lattice(C, C, (cx, cy) => {
      u.poly(ngonPts(cx, cy, Ro, 8, PI / 8), 0);
      u.poly(starPts(cx, cy, Ro * 0.62, 4, PI / 8), 2);
    });
    u.lattice(C, C, (cx, cy) => u.poly(ngonPts(cx + C / 2, cy + C / 2, Rs, 4, 0), 1));
    return u;
  }

  /* ── 9. Itidal — the banded star. A straight band runs the full width of
        the cell and the stars are set in rows between two of them, every
        alternate row stepped half a cell across. The band is not a frame
        around the stars: it is drawn through them, and the crossing is the
        joint. ─────────────────────────────────────────────────────────────── */
  function itidal(C) {
    const u = makeUnit(C, C), ro = C * 0.42, ri = C * 0.175;
    u.band(0, 0, C / 2, 1);
    u.band(C / 2, 0, C / 2, 1);
    for (let j = 0; j < 2; j++) {
      const cy = j * C / 2 + C / 4, off = j % 2 ? C / 2 : 0;
      for (let i = -1; i * C < u.w; i++) {
        const cx = i * C + off;
        u.poly(alt(cx, cy, ro, ri, 4, 0), 0);
        u.poly(ngonPts(cx, cy, ri * 0.72, 8, 0), 2);
        u.poly(ngonPts(cx + C / 2, cy, C * 0.11, 4, PI / 4), 1);
      }
    }
    return u;
  }

  /* ── 10. Mubakkar — the lobed window. Two roundel lattices, one at the cell
        corners and one at its middle, each drawn a little past the halfway
        mark so they overlap. The lobes are not drawn: they are the lens where
        two roundels cross, which is how the carver gets a quatrefoil out of
        nothing but compass work. The cross inside is the seal. ─────────────── */
  function mubakkar(C) {
    const u = makeUnit(C, C), R = C * 0.42;
    u.lattice(C, C, (cx, cy) => {
      u.poly(ngonPts(cx, cy, R, 12, 0), 0);
      u.poly(ngonPts(cx + C / 2, cy + C / 2, R, 12, PI / 12), 0);
      u.poly(alt(cx, cy, R * 0.46, R * 0.19, 4, PI / 4), 2);
      u.poly(alt(cx + C / 2, cy + C / 2, R * 0.46, R * 0.19, 4, 0), 2);
    });
    return u;
  }
  /* ── 11. Shabaka — the girih web.
        The plate's star is the twelve-pointed one made of three squares laid
        thirty degrees apart, so its notch sits at cos45/cos15 = .732 of its
        point, and its points are every thirty degrees. A line at thirty never
        closes on a square cell, but the star does not need a ruling: it needs
        a spacing. On the isometric ground — C wide, C√3 tall, points at (0,0)
        and (C/2, g) — six of the twelve points aim at the six neighbours and
        six aim into the gaps, which is exactly what a square lattice cannot
        give a twelve-fold star.
        One number then builds the whole web: the radius, and it is half the
        spacing. At ro = C/2 the stars stand point to point with their six
        neighbours — no overlap, no gap, and therefore no dash in the web and
        no line that stops short. What they leave between them is the plate's
        other shape, and it is not drawn: three stars' arms close a twelve-gon
        whose twelve sides are all the same length (.174C) and whose points
        reach .289C. That is the rosette, and it is a consequence of the one
        radius, not a motif added to it.
        So the cut yields two pieces and nothing else — the star, and the
        rosette it points into. Sweep the radius off C/2 in either direction
        and the inventory explodes: at .46 the stars let go of one another and
        the field is eighty-one separate marks; at .54 the points ride over one
        another and two hundred and eight slivers appear, each a two-thousandth
        of a cell. The clean web is not a taste, it is the one radius. */
  const GIRIH_R = .50, GIRIH_NOTCH = Math.cos(PI / 4) / Math.cos(PI / 12);
  function shabaka(C) {
    const g = C * R3 / 2, u = makeUnit(C, g * 2);
    const ro = GIRIH_R * C, ri = ro * GIRIH_NOTCH;
    u.motifs = [];
    u.lattice(C, g, (cx, cy) => {
      u.motifs.push([cx, cy]);
      u.poly(alt(cx, cy, ro, ri, 12, 0), 0);
    }, 'tri');
    return u;
  }

  /* ── 11b. Kawkab — the twelve-ray web, ruled as the plate rules it.
        The plate is a line drawing of the twelve-fold rosette, and the first
        thing it gives up is its own ground: autocorrelation puts the repeats at
        (390, 0) and (195, 334.5). The second is a hair short of 390·√3/2 = 337.7,
        so the rows run at 59.74° — the drafter closed the page rather than the
        triangle. Stretching y by 337.7/334.5 makes them exactly 60°, and the
        period is then rectangular, C wide and C√3 tall, with rosette centres at
        (0,0) and (C/2, C√3/2). Every stroke lies on one of six axes 30° apart.

        Folding the plate onto that period registers its six copies, and the
        copies agree: 2103 strokes fold into 474 marks, and all 474 are kept.
        A mark held by a single folded copy is a line the pen actually drew, not
        a fluke of the sampling — discarding those left whole runs of the plate
        absent. The 474 group into 121 lines — parallel strokes a few pixels apart
        are one line, and a long stroke the pen broke is one run — and the 121
        lines carry 233 runs. An end that runs on to ink is extended onto it, ends
        that meet are welded to one joint, and a joint is written as one number so
        the saw cannot split it, which leaves 208 strokes in the tile.

        What the plate is NOT is struck from a radius. Its line offsets are not
        multiples of one compass opening, and the point group measured about a
        real centre — half-turn 98.9%, the two mirrors through it 99.6 and 99.8%,
        every six-fold operation only 82-85% — is c2mm, not p6mm. So the ruling
        is measured, not derived, and the measurement is the drawing's own: the
        table below is its vertices and its runs, normalised to the cell. Stamped
        back over the plate and compared pixel for pixel, it is missing no run of
        the plate longer than forty pixels: 3.7% of the plate’s ink is absent, all
        of it in wobble fragments too short to be a line, and the exact ruling adds
        13.2% the drafter had blurred. That is the pattern as it is, made exact and
        periodic — nothing redesigned.

        A joint is stored once, at its true place, and each stroke carries the
        whole cell it had to be pushed by to sit in the tile. Adding that offset
        back in JavaScript, with the same product the stamping uses, is what makes
        the two copies of a rim-crossing joint land on the same vertex: rounding
        each folded copy on its own leaves them a fiftieth of a pixel apart, and
        the stitcher reads a gap that small as neither a joint nor a tie.
  */

  function kawkab(C) {
    const u = makeUnit(C, C * R3);
    const G = [[0, 0], [C / 2, C * R3 / 2]];
    const S = [[C / 2, C * R3 / 6], [0, C * R3 / 3], [0, C * R3 * 2 / 3], [C / 2, C * R3 * 5 / 6]];
    const dGS = C / R3;
    const gR0 = 0.11 * C, gR1 = 0.22 * C, gR2 = 0.35 * C;
    const sR0 = 0.085 * C, sR1 = dGS - gR2;
    for (const [x, y] of G) {
      u.poly(alt(x, y, gR0, gR0 * 0.72, 12, 0), 2);
      u.poly(alt(x, y, gR1, gR0, 12, 0), 2);
      u.poly(alt(x, y, gR2, gR1, 12, 0), 0);
      for (let k = 0; k < 12; k++) {
        const a = k * PI / 6;
        u.seg([x + gR0 * Math.cos(a), y + gR0 * Math.sin(a)],
              [x + gR2 * Math.cos(a), y + gR2 * Math.sin(a)], 2);
        if (k % 2 === 0) {
          u.seg([x + gR2 * Math.cos(a), y + gR2 * Math.sin(a)],
                [x + 0.5 * C * Math.cos(a), y + 0.5 * C * Math.sin(a)], 0);
        }
      }
    }
    for (const [x, y] of S) {
      u.poly(alt(x, y, sR0, sR0 * 0.70, 6, PI / 6), 2);
      u.poly(alt(x, y, sR1, sR0, 6, PI / 6), 0);
      for (let k = 0; k < 6; k++) {
        const a = PI / 6 + k * PI / 3;
        u.seg([x + sR0 * Math.cos(a), y + sR0 * Math.sin(a)],
              [x + sR1 * Math.cos(a), y + sR1 * Math.sin(a)], 2);
        const tx = ((x + dGS * Math.cos(a)) % C + C) % C;
        const ty = ((y + dGS * Math.sin(a)) % (C * R3) + C * R3) % (C * R3);
        const hitsG = G.some(([gx, gy]) =>
          Math.min(Math.abs(tx - gx), C - Math.abs(tx - gx)) < 0.02 * C &&
          Math.min(Math.abs(ty - gy), C * R3 - Math.abs(ty - gy)) < 0.02 * C
        );
        if (!hitsG) {
          u.seg([x + sR1 * Math.cos(a), y + sR1 * Math.sin(a)],
                [x + 0.5 * dGS * Math.cos(a), y + 0.5 * dGS * Math.sin(a)], 0);
        }
      }
    }
    u.motifs = [[0, 0, gR2], [C / 2, C * R3 / 2, gR2]];
    u.figure = 'rosette12';
    u.figurePoly = alt(0, 0, gR2, gR1, 12, 0);
    return u;
  }

  /* ── the isometric net ────────────────────────────────────────────────────
     Three of the plates share one ground: the 60° ruling. Its cell is C wide
     and two rows of triangles tall, g = C√3/2 each, with a lattice point at
     (0,0) and another at (C/2, g). Everything set on it — stars, straps,
     joints — rides that same pair of points. */

  /* the hexagram: two triangles of one radius, the second turned the sixty
     degrees between its points. At R past half the lattice spacing the stars
     of neighbouring points reach into one another, which is what makes the
     web rather than a field of separate marks.
     Those two triangles are one outline — starPts at three points is their
     union to the vertex — and what they cross into is a hexagon sitting at the
     notch radius. The hexagon is drawn in its own right because it is a stone:
     the heart the six points are laid about. Leave it undrawn and every wall of
     the flower is strap, the floor cannot tell the star from the ground it
     stands on, and the whole family is laid in white. */
  function sitt(C) {
    const dx = C, dy = C * R3 / 2;
    const u = makeUnit(dx, dy * 2), R = C * .55;
    const ri = R * Math.cos(PI / 3) / Math.cos(PI / 6);
    u.lattice(dx, dy, (cx, cy) => {
      u.poly(starPts(cx, cy, R, 3, PI / 6), 0);
      u.poly(ngonPts(cx, cy, ri, 6, 0), 2);
    }, 'tri');
    return u;
  }

  /* the triple weave: all three rulings of the isometric ground drawn as
     straps of one width. Where three bands overlap they bound a hexagon whose
     inradius is half the strap, so its six sides lie exactly on the six strap
     edges — the joint is a consequence of the ruling, not a motif added to it.
     Cut that radius anywhere larger and the hexagon floats clear of the ink.

     The weave is also the reason the floor cannot read its own pieces: three
     families of bands a tenth of a cell apart, each a third of a cell wide,
     leave no void a finger wide, so every stone the saw closes sits within
     half a bar of some ruling and the whole panel is one ink. The drawing
     knows which polygons it laid — the hexagon at every point of the ground is
     a figure, the bands are the stuff it stands in — so it says so, and the
     floor fills the boss and leaves the weave. */
  function zaff(C) {
    const g = C * R3 / 2;
    const u = makeUnit(C, g * 2), t = C * .3;
    /* the v = 0 strap's lower wall lies outside the cell and the clip drops
       it, leaving the band with one edge; its congruent representative under
       the 2g orbit is 2g − t/2, and that is the wall the saw actually needs */
    chord(u, 0, t / 2, 0);
    chord(u, 0, 2 * g - t / 2, 0);
    chord(u, 0, g - t / 2, 0);
    chord(u, 0, g + t / 2, 0);
    strap(u, 60, 0, t, 0);
    strap(u, 120, -g, t, 0);
    u.motifs = [];
    u.lattice(C, g, (cx, cy) => {
      u.motifs.push([cx, cy]);
      u.poly(ngonPts(cx, cy, t / R3, 6, PI / 6), 2);
    }, 'tri');
    return u;
  }

  /* the rosette plate: an eight-point star at every lattice point and a square
     turned on itself in the void between four, its corners standing exactly on
     the four points that lean into the void. The stars interlace one another
     along the axes, point over point, which is what holds the net together; the
     void square only touches, because a void that *overlaps* the points fuses
     the points of four stars into one lozenge and the rosette collapses to a
     button in the middle of a diamond floor.
     The star is one outline — starPts at four points is the two squares turned
     on themselves, to the vertex — and the octagon those squares cross into is
     drawn as the heart the eight points are laid about. Same reason as the
     hexagram: a flower with no named middle is read as the ground it stands on.
     Both radii are bounds, not tastes. The heart reaches R·cos45 along the axis
     and the next star’s point reaches C−R, so past R = C(2−√2) the neighbour
     cuts a wedge out of the heart and the middle is no longer a stone of its
     own; and the void square is C/√2−R, the exact reach of the point it stands
     on, so it touches and never cuts. */
  function rawda(C) {
    const u = makeUnit(C, C), R = C * .54;
    const ri = R * Math.cos(PI / 4) / Math.cos(PI / 8);
    const r = C / Math.SQRT2 - R;
    u.lattice(C, C, (cx, cy) => {
      u.poly(starPts(cx, cy, R, 4, 0), 0);
      u.poly(ngonPts(cx, cy, ri, 8, PI / 8), 2);
    });
    u.lattice(C, C, (cx, cy) =>
      u.poly(ngonPts(cx + C / 2, cy + C / 2, r, 4, PI / 4), 1));
    return u;
  }

  /* interlaced arches: the pointed head is two arcs, each struck from the far
     springing and reaching the apex, so its radius is twice the half-span. As
     a strap the head is two concentric arcs of 2a+w and 2a-w about the same
     two centres, joined by the legs down to the impost. Rows sit on the
     triangular lattice, so every arch springs against two others. */
  function qusur(C) {
    const a = C / 2, hh = C * .72, L = C * .5, w = C * .2, S = 12;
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
        [[cx - a + w, cy + L]]), 0);
    }, 'tri');
    return u;
  }

  /* the girih sheet's octagram plate: two squares turned forty-five degrees
     past half the cell, an octagonal joint at the star's own waist, a hexagon
     in the void on the diagonal and a bowtie in each pinch across it. The
     bowtie is the same six points run out and back through the centre, which
     is how the carpenter cuts it from one length. */
  function bukhari(C) {
    const u = makeUnit(C, C), R = C * .58;
    const bow = (cx, cy, w, hh, vert) => u.poly(vert
      ? [[cx - w, cy - hh], [cx + w, cy - hh], [cx, cy],
         [cx + w, cy + hh], [cx - w, cy + hh], [cx, cy]]
      : [[cx - hh, cy - w], [cx - hh, cy + w], [cx, cy],
         [cx + hh, cy + w], [cx + hh, cy - w], [cx, cy]], 1);
    u.lattice(C, C, (cx, cy) => {
      u.poly(ngonPts(cx, cy, R, 4, 0), 0);
      u.poly(ngonPts(cx, cy, R, 4, PI / 4), 0);
      u.poly(ngonPts(cx, cy, R * .4, 8, PI / 8), 2);
      u.poly(ngonPts(cx + C / 2, cy + C / 2, C * .155, 6, PI / 2), 1);
      bow(cx + C / 2, cy, C * .13, C * .07, true);
      bow(cx, cy + C / 2, C * .13, C * .07, false);
    });
    return u;
  }
  /* ── 12. Zellij — the panel itself.
         Every family above is struck from a radius. This one is measured off a
         plate of cut stone, and the difference is what it teaches. The plate is
         a period — 181.63 to the side, p4mm — and nine gabarits stood on the
         group's eight images give forty-nine pieces to the cell: the
         twenty-four point star on the crossing of the strings, the thirteen
         point knot where four cells meet, the shields and the petals in the
         star's orbit, the crowns that lock a star into the field, the ten
         point stars of the intermediate ring.
         Laid as outlines those pieces do not touch. Of 3348 edges only 816 are
         shared, and the faces that look at one another sit 2.5 to 7.2 px apart.
         That space is not a mistake in the photograph, it is the mortar — and
         in zellij the mortar is the drawing, because the maalem lays stones to
         a line, not a line to stones. So the ink here is the grout.
         It is got by growing every piece by half a joint, grouping the grown
         edges by the line they lie on (direction first, then the foot of the
         perpendicular, with the group capped so two sides of one joint join
         and two joints never do), settling the survivors onto the twelve
         directions the chisel actually runs, and closing what is left three
         ways at once: a joint extended to the crossing it belongs to, an end
         snapped onto the face it butts against, every run split at crossings
         and at T-junctions so that each junction is a real vertex. The closure
         still leaves gaps of a few tenths, and a gap is not a joint, so the
         endpoints are then welded periodically — two ends within three-tenths
         are one node, and each keeps its own image of the shared coordinate,
         which is the only reason the cell can stamp without a seam.
         Judged on the torus, where a window rim cannot sever a line, that web
         is one piece, and it is one piece before the stitcher is allowed to
         tie anything. What is shipped is the result of that construction at
         the plate period, scaled by C over 181.63 like any other ratio: 267
         runs of grout, and the forty-nine stones it grouts, kept so the screen
         can be filled rather than ruled. */
  const ZELLIJ = {plate: 181.63, sets: ["node","crown","petal","field","shield","cross"],
    web: [[0,20.757,3.429,20.749],[169.619,20.748,172.311,20.748],[172.311,20.748,181.63,20.757],[0,21.485,4.272,21.435],[4.272,21.435,5.816,21.454],[5.816,21.454,7.844,21.25],[173.555,21.436,174.269,21.567],[174.269,21.567,181.63,21.485],[60.411,73.692,62.602,73.677],[62.602,73.677,72.833,73.63],[72.833,73.63,73.821,73.627],[109.178,73.839,120.149,73.824],[120.149,73.824,121.144,73.827],[121.144,73.827,153.683,73.824],[153.683,73.824,177.067,73.822],[4.955,107.264,28.275,107.406],[28.275,107.406,60.486,107.597],[60.486,107.597,61.505,107.603],[61.505,107.603,64.429,107.62],[64.429,107.62,72.652,107.669],[106.633,107.56,108.753,107.56],[108.753,107.56,115.977,107.556],[115.977,107.556,119.952,107.554],[119.952,107.554,121.144,107.551],[-0.327,160.933,9.123,161.583],[9.123,161.583,11.812,161.714],[173.725,160.885,181.303,160.933],[90.012,0,107.971,4.951],[119.239,7.992,136.384,12.432],[136.384,12.432,152.99,16.733],[163.027,19.567,165.192,19.952],[165.192,19.952,169.619,20.748],[169.619,20.748,173.555,21.436],[174.269,21.567,177.338,22.113],[26.421,164.341,28.576,164.921],[28.576,164.921,45.43,169.447],[45.43,169.447,62.252,173.966],[73.818,176.882,90.963,181.58],[4.776,160.376,5.669,160.301],[5.669,160.301,7.631,160.781],[7.631,160.781,11.812,161.714],[11.812,161.714,12.309,161.824],[12.309,161.824,18.309,163.161],[164.701,16.178,167.752,17.934],[167.752,17.934,172.311,20.748],[172.311,20.748,173.555,21.436],[5.816,21.454,16.513,28.443],[24.242,32.559,24.863,32.918],[24.863,32.918,42.851,43.33],[42.851,43.33,45.26,44.719],[45.26,44.719,73.854,61.277],[73.854,61.277,84.628,67.513],[84.628,67.513,85.819,68.203],[114.035,84.493,124.708,90.667],[124.708,90.667,153.835,107.514],[153.835,107.514,174.249,119.323],[7.714,62.352,27.613,73.899],[27.613,73.899,56.792,90.825],[56.792,90.825,67.129,96.821],[96.974,114.052,106.632,119.61],[106.632,119.61,107.928,120.356],[107.928,120.356,136.916,137.038],[136.916,137.038,156.955,148.569],[165.051,153.126,175.762,159.489],[7.631,160.781,9.123,161.583],[9.123,161.583,14.767,164.841],[14.767,164.841,15.919,165.474],[15.919,165.474,16.307,165.87],[161.974,10.647,168.385,16.135],[163.58,13.914,167.752,17.934],[167.752,17.934,169.427,19.563],[124.158,0.005,136.384,12.432],[136.384,12.432,148.36,24.593],[156.942,33.107,169.382,45.4],[169.382,45.4,181.314,56.983],[181.314,56.983,181.765,57.637],[-0.002,124.177,12.405,136.368],[12.405,136.368,24.526,148.294],[33.117,156.977,45.43,169.447],[45.43,169.447,57.362,181.548],[12.309,161.824,14.767,164.841],[14.767,164.841,18.396,169.299],[18.396,169.299,18.862,169.973],[160.737,8.021,161.974,10.647],[161.974,10.647,163.58,13.914],[163.58,13.914,164.701,16.178],[160.909,13.298,165.192,19.952],[62.213,7.794,73.945,28.015],[73.945,28.015,90.749,56.987],[90.749,56.987,97.227,68.156],[113.863,96.971,119.952,107.554],[119.952,107.554,136.916,137.038],[136.916,137.038,148.422,157.04],[152.983,165.126,158.875,175.699],[110.903,98.767,115.977,107.556],[115.977,107.556,117.975,111.016],[22.639,5.511,28.795,16.597],[45.26,44.719,62.602,73.677],[85.081,113.587,91.155,124.093],[91.155,124.093,107.832,152.937],[107.832,152.937,119.947,173.889],[22.13,7.744,27.859,16.848],[32,24.571,42.851,43.33],[42.851,43.33,60.411,73.692],[60.411,73.692,66.919,84.937],[66.919,84.937,67.682,86.256],[83.864,114.285,90.468,125.28],[90.468,125.28,107.828,154.186],[16.307,165.87,18.396,169.299],[18.862,169.973,21.165,173.671],[159.228,6.225,160.634,12.14],[160.634,12.14,160.909,13.298],[160.909,13.298,162.164,18.576],[165.156,28.481,169.382,45.4],[169.382,45.4,173.592,62.249],[177.067,73.822,181.571,90.81],[0.016,89.773,4.955,107.264],[7.975,119.21,12.405,136.368],[12.405,136.368,16.677,152.909],[19.567,163.027,21.28,169.419],[21.28,169.419,22.926,175.561],[22.926,175.561,23.418,177.399],[160.91,0,160.737,8.021],[160.737,8.021,160.634,12.14],[160.589,169.302,160.643,173.589],[160.643,173.589,160.91,181.63],[107.971,4.951,107.968,27.373],[107.968,27.373,107.963,61.257],[107.963,61.257,107.963,64.431],[107.963,64.431,107.961,73.842],[107.961,108.978,107.928,120.356],[107.928,120.356,107.832,152.937],[107.832,152.937,107.828,154.186],[107.828,154.186,107.76,177.08],[106.632,60.486,106.632,62.022],[106.632,62.022,106.632,65.169],[106.632,65.169,106.632,73.845],[106.632,73.845,106.632,74.83],[106.633,107.56,106.632,119.61],[106.632,119.61,106.632,121.144],[74.01,4.476,73.945,28.015],[73.945,28.015,73.854,61.277],[73.854,61.277,73.821,73.627],[73.821,73.627,73.818,74.83],[73.818,107.675,73.818,120.044],[73.818,120.044,73.818,154.014],[73.818,154.014,73.818,176.882],[73.818,176.882,73.818,178.608],[20.759,0,20.809,9.644],[20.809,9.644,20.871,12.111],[21.28,169.419,21.165,173.671],[21.165,173.671,20.759,181.63],[181.601,90.81,177.145,107.491],[177.145,107.491,176.595,109.57],[174.249,119.323,169.727,135.939],[169.727,135.939,165.051,153.126],[162.257,163.079,160.589,169.302],[160.589,169.302,158.875,175.699],[158.875,175.699,158.407,177.447],[23.01,4.126,22.639,5.511],[22.639,5.511,22.13,7.744],[22.13,7.744,21.956,8.061],[21.956,8.061,20.871,12.111],[20.871,12.111,20.734,12.622],[20.734,12.622,19.16,18.494],[16.513,28.443,12.152,45.245],[12.152,45.245,11.96,45.956],[11.96,45.956,7.714,62.352],[4.476,74.037,0.016,89.773],[165.443,164.684,165.034,165.648],[165.034,165.648,160.643,173.589],[158.795,6.003,152.99,16.733],[148.36,24.593,136.874,44.639],[136.874,44.639,120.149,73.824],[120.149,73.824,114.035,84.493],[114.035,84.493,113.423,85.562],[96.974,114.052,91.155,124.093],[91.155,124.093,90.468,125.28],[90.468,125.28,73.818,154.014],[73.818,154.014,62.252,173.966],[71.501,95.203,64.429,107.62],[119.239,7.992,107.968,27.373],[107.968,27.373,90.749,56.987],[90.749,56.987,84.628,67.513],[67.094,97.883,61.505,107.603],[61.505,107.603,44.782,136.686],[44.782,136.686,33.117,156.977],[28.576,164.921,22.926,175.561],[21.956,8.061,20.809,9.644],[20.809,9.644,16.238,16.004],[16.238,16.004,15.806,16.393],[169.597,162.301,168.169,163.18],[168.169,163.18,167.161,163.858],[167.161,163.858,165.034,165.648],[165.034,165.648,161.26,168.654],[181.628,124.177,169.727,135.939],[169.727,135.939,156.955,148.569],[148.422,157.04,136.021,169.624],[136.021,169.624,124.158,181.635],[57.362,181.548,56.669,181.63],[124.158,0.005,123.005,1.17],[57.362,-0.082,45.112,12.239],[45.112,12.239,33.772,22.897],[33.772,22.897,32.801,23.814],[24.863,32.918,11.96,45.956],[11.96,45.956,0.135,57.637],[32.801,23.814,32,24.571],[24.242,32.559,12.152,45.245],[20.734,12.622,12.681,20.124],[161.26,168.654,160.589,169.302],[173.735,160.24,172.235,161.007],[172.235,161.007,169.597,162.301],[167.161,163.858,165.443,164.684],[173.592,62.249,153.683,73.824],[153.683,73.824,124.708,90.667],[124.708,90.667,113.863,96.971],[85.081,113.587,83.864,114.285],[83.864,114.285,73.818,120.044],[73.818,120.044,44.782,136.686],[44.782,136.686,24.526,148.294],[16.677,152.909,5.669,160.301],[107.963,64.431,106.632,65.169],[106.632,65.169,95.203,71.501],[175.765,22.237,165.156,28.481],[156.942,33.107,136.874,44.639],[136.874,44.639,107.963,61.257],[107.963,61.257,106.632,62.022],[106.632,62.022,99.124,66.338],[68.116,84.241,66.919,84.937],[66.919,84.937,56.792,90.825],[56.792,90.825,28.275,107.406],[28.275,107.406,7.975,119.21],[15.806,16.393,8.888,20.635],[8.888,20.635,7.844,21.25],[177.414,159.544,173.735,160.24],[173.735,160.24,169.495,161.043],[169.495,161.043,163.079,162.257],[152.983,165.126,136.021,169.624],[136.021,169.624,119.947,173.889],[109.57,176.595,107.76,177.08],[107.76,177.08,90.962,181.605],[90.012,0,74.01,4.476],[62.213,7.794,45.112,12.239],[45.112,12.239,28.795,16.597],[28.795,16.597,27.859,16.848],[18.494,19.16,12.681,20.124],[12.681,20.124,11.963,20.287],[11.963,20.287,10.132,20.504],[10.132,20.504,8.888,20.635],[8.888,20.635,4.272,21.435],[173.725,160.885,172.235,161.007],[172.235,161.007,169.495,161.043],[3.727,160.281,1.972,160.214],[1.972,160.214,0,160.315],[181.63,160.315,173.735,160.24],[7.631,160.781,4.776,160.376],[4.776,160.376,3.727,160.281],[1.972,160.214,0,160.021],[177.145,107.491,153.835,107.514],[153.835,107.514,121.144,107.551],[73.818,107.675,72.652,107.669],[109.178,73.839,107.961,73.842],[107.961,73.842,106.632,73.845],[60.411,73.692,27.613,73.899],[27.613,73.899,4.476,74.037],[181.63,20.757,173.555,21.436],[8.888,20.635,3.429,20.749]],
    panels: [[0,104.745,66.995,105.125,76.665,114.785,77.155,110.285,85.715,118.405,90.965,110.225,96.135,114.635,104.745,104.965,105.125,104.475,114.785,95.915,110.285,90.665,118.405,85.495,110.225,76.885,114.635,76.505,104.965,66.845,104.475,71.345,95.915,63.225,90.665,71.405,85.495,66.995,76.885,76.665,76.505,77.155,66.845,85.715,71.345,90.965,63.225,96.135,71.405],[5,164.185,185.005,165.245,172.935,168.185,167.495,174.745,164.375,188.505,164.375,195.065,167.495,198.005,172.935,199.065,185.005,196.755,193.755,192.125,197.565,181.625,198.875,171.125,197.565,166.495,193.755],[5,-3.375,164.185,8.695,165.245,14.135,168.185,17.255,174.745,17.255,188.505,14.135,195.065,8.695,198.005,-3.375,199.065,-12.125,196.755,-15.935,192.125,-17.245,181.625,-15.935,171.125,-12.125,166.495],[5,17.445,-3.375,16.385,8.695,13.445,14.135,6.885,17.255,-6.875,17.255,-13.435,14.135,-16.375,8.695,-17.435,-3.375,-15.125,-12.125,-10.495,-15.935,0.005,-17.245,10.505,-15.935,15.135,-12.125],[5,185.005,17.445,172.935,16.385,167.495,13.445,164.375,6.885,164.375,-6.875,167.495,-13.435,172.935,-16.375,185.005,-17.435,193.755,-15.125,197.565,-10.495,198.875,0.005,197.565,10.505,193.755,15.135],[2,125.755,110.985,153.595,110.845,170.275,120.615,166.755,134.655,156.275,144.585,138.895,134.335],[2,70.645,125.755,70.785,153.595,61.015,170.275,46.975,166.755,37.045,156.275,47.295,138.895],[2,55.875,70.645,28.035,70.785,11.355,61.015,14.875,46.975,25.355,37.045,42.735,47.295],[2,110.985,55.875,110.845,28.035,120.615,11.355,134.655,14.875,144.585,25.355,134.335,42.735],[2,125.755,70.645,153.595,70.785,170.275,61.015,166.755,46.975,156.275,37.045,138.895,47.295],[2,110.985,125.755,110.845,153.595,120.615,170.275,134.655,166.755,144.585,156.275,134.335,138.895],[2,55.875,110.985,28.035,110.845,11.355,120.615,14.875,134.655,25.355,144.585,42.735,134.335],[2,70.645,55.875,70.785,28.035,61.015,11.355,46.975,14.875,37.045,25.355,47.295,42.735],[2,131.155,90.815,154.815,76.845,174.735,76.955,178.305,90.815,174.735,104.675,154.815,104.785],[2,90.815,131.155,104.785,154.815,104.675,174.735,90.815,178.305,76.955,174.735,76.845,154.815],[2,50.475,90.815,26.815,104.785,6.895,104.675,3.325,90.815,6.895,76.955,26.815,76.845],[2,90.815,50.475,76.845,26.815,76.955,6.895,90.815,3.325,104.675,6.895,104.785,26.815],[4,194.625,151.525,188.345,155.615,174.905,155.615,168.625,151.525,171.875,138.275,181.625,128.615,191.375,138.275],[4,30.105,194.625,26.015,188.345,26.015,174.905,30.105,168.625,43.355,171.875,53.015,181.625,43.355,191.375],[4,-12.995,30.105,-6.715,26.015,6.725,26.015,13.005,30.105,9.755,43.355,0.005,53.015,-9.745,43.355],[4,151.525,-12.995,155.615,-6.715,155.615,6.725,151.525,13.005,138.275,9.755,128.615,0.005,138.275,-9.745],[4,194.625,30.105,188.345,26.015,174.905,26.015,168.625,30.105,171.875,43.355,181.625,53.015,191.375,43.355],[4,151.525,194.625,155.615,188.345,155.615,174.905,151.525,168.625,138.275,171.875,128.615,181.625,138.275,191.375],[4,-12.995,151.525,-6.715,155.615,6.725,155.615,13.005,151.525,9.755,138.275,0.005,128.615,-9.745,138.275],[4,30.105,-12.995,26.015,-6.715,26.015,6.725,30.105,13.005,43.355,9.755,53.015,0.005,43.355,-9.745],[3,166.045,111.075,178.775,110.805,181.625,103.035,184.475,110.805,197.205,111.075,185.815,118.075,187.745,125.725,181.625,120.185,175.505,125.725,177.435,118.075],[3,70.555,166.045,70.825,178.775,78.595,181.625,70.825,184.475,70.555,197.205,63.555,185.815,55.905,187.745,61.445,181.625,55.905,175.505,63.555,177.435],[3,15.585,70.555,2.855,70.825,0.005,78.595,-2.845,70.825,-15.575,70.555,-4.185,63.555,-6.115,55.905,0.005,61.445,6.125,55.905,4.195,63.555],[3,111.075,15.585,110.805,2.855,103.035,0.005,110.805,-2.845,111.075,-15.575,118.075,-4.185,125.725,-6.115,120.185,0.005,125.725,6.125,118.075,4.195],[3,166.045,70.555,178.775,70.825,181.625,78.595,184.475,70.825,197.205,70.555,185.815,63.555,187.745,55.905,181.625,61.445,175.505,55.905,177.435,63.555],[3,111.075,166.045,110.805,178.775,103.035,181.625,110.805,184.475,111.075,197.205,118.075,185.815,125.725,187.745,120.185,181.625,125.725,175.505,118.075,177.435],[3,15.585,111.075,2.855,110.805,0.005,103.035,-2.845,110.805,-15.575,111.075,-4.185,118.075,-6.115,125.725,0.005,120.185,6.125,125.725,4.195,118.075],[3,70.555,15.585,70.825,2.855,78.595,0.005,70.825,-2.845,70.555,-15.575,63.555,-4.185,55.905,-6.115,61.445,0.005,55.905,6.125,63.555,4.195],[3,145.825,145.825,156.655,152.155,163.455,146.745,161.585,154.485,166.825,158.085,160.195,160.195,158.085,166.825,154.485,161.585,146.745,163.455,152.155,156.655],[3,35.805,145.825,29.475,156.655,34.885,163.455,27.145,161.585,23.545,166.825,21.435,160.195,14.805,158.085,20.045,154.485,18.175,146.745,24.975,152.155],[3,35.805,35.805,24.975,29.475,18.175,34.885,20.045,27.145,14.805,23.545,21.435,21.435,23.545,14.805,27.145,20.045,34.885,18.175,29.475,24.975],[3,145.825,35.805,152.155,24.975,146.745,18.175,154.485,20.045,158.085,14.805,160.195,21.435,166.825,23.545,161.585,27.145,163.455,34.885,156.655,29.475],[1,142.325,104.695,122.065,104.785,118.405,98.035,125.115,94.585],[1,76.935,142.325,76.845,122.065,83.595,118.405,87.045,125.115],[1,39.305,76.935,59.565,76.845,63.225,83.595,56.515,87.045],[1,104.695,39.305,104.785,59.565,98.035,63.225,94.585,56.515],[1,142.325,76.935,122.065,76.845,118.405,83.595,125.115,87.045],[1,104.695,142.325,104.785,122.065,98.035,118.405,94.585,125.115],[1,39.305,104.695,59.565,104.785,63.225,98.035,56.515,94.585],[1,76.935,39.305,76.845,59.565,83.595,63.225,87.045,56.515],[1,128.465,128.465,111.075,118.765,110.895,110.895,118.765,111.075],[1,53.165,128.465,62.865,111.075,70.735,110.895,70.555,118.765],[1,53.165,53.165,70.555,62.865,70.735,70.735,62.865,70.555],[1,128.465,53.165,118.765,70.555,110.895,70.735,111.075,62.865]]};
  function zellij(C) {
    const k = C / ZELLIJ.plate, u = makeUnit(C, C);
    /* the rim stays exactly on the period: a joint that ends the cell at
       181.63 must end it at C, not at C minus a rounding */
    const sc = v => Math.abs(v) < 1e-9 ? 0 : Math.abs(v - ZELLIJ.plate) < 1e-9 ? C : v * k;
    for (const [ax, ay, bx, by] of ZELLIJ.web)
      u.seg([sc(ax), sc(ay)], [sc(bx), sc(by)], 0);
    u.motifs = [[C / 2, C / 2]];
    return u;
  }
  /* the stones themselves, for anything that fills a screen rather than
     tracing a current: one flat array of vertices per piece, with the set it
     belongs to — the same grouping the laying of the panel is ordered by */
  function zellijPieces(C) {
    const k = C / ZELLIJ.plate;
    return ZELLIJ.panels.map(p => ({ set: p[0], v: p.slice(1).map(x => x * k) }));
  }
  /* the same mortar read the other way: not the net sawn at every crossing,
     which is what a current walks, but the chisel runs as they were settled —
     one straight line per stroke. Anything that lays the plate rather than
     walks it wants the whole run, because that is the line it grouts. */
  function zellijRuns(C) {
    const k = C / ZELLIJ.plate;
    const sc = v => Math.abs(v) < 1e-9 ? 0 : Math.abs(v - ZELLIJ.plate) < 1e-9 ? C : v * k;
    return ZELLIJ.web.map(w => [sc(w[0]), sc(w[1]), sc(w[2]), sc(w[3])]);
  }

  /* ── 13–15. Plates from new zellij (Najm, Warda, Star and hexagon) ────── */
  function najm(C) {
    const Z = window.NEW_ZELLIJ && window.NEW_ZELLIJ.najm;
    if (!Z) return khatam12(C);
    const k = C / Z.w, W = C, H = Z.h * k, u = makeUnit(W, H);
    const sx = v => Math.abs(v) < 1e-6 ? 0 : Math.abs(v - Z.w) < 1e-6 ? W : v * k;
    const sy = v => Math.abs(v) < 1e-6 ? 0 : Math.abs(v - Z.h) < 1e-6 ? H : v * k;
    for (let i = 0; i < Z.segs.length; i++) {
      const s = Z.segs[i];
      u.seg([sx(s[0]), sy(s[1])], [sx(s[2]), sy(s[3])], 0);
    }
    u.motifs = Z.knots.map(p => [p[0] * k, p[1] * k]);
    return u;
  }

  function warda12(C) {
    const Z = window.NEW_ZELLIJ && window.NEW_ZELLIJ.warda12;
    if (!Z) return rosette12(C);
    const k = C / Z.w, u = makeUnit(C, Z.h * k);
    for (let i = 0; i < Z.polys.length; i++) {
      const p = Z.polys[i];
      for (let j = 0; j < p.length - 2; j += 2) {
        u.seg([p[j] * k, p[j + 1] * k], [p[j + 2] * k, p[j + 3] * k], 0);
      }
    }
    u.motifs = [[C / 2, C / 2]];
    return u;
  }

  function musaddas(C) {
    const Z = window.NEW_ZELLIJ && window.NEW_ZELLIJ.musaddas;
    if (!Z || !Z.web) return zellij(C);
    const k = C / Z.w, W = C, H = Z.h * k, u = makeUnit(W, H);
    const sx = v => Math.abs(v) < 1e-4 ? 0 : Math.abs(v - Z.w) < 1e-4 ? W : v * k;
    const sy = v => Math.abs(v) < 1e-4 ? 0 : Math.abs(v - Z.h) < 1e-4 ? H : v * k;
    for (let i = 0; i < Z.web.length; i++) {
      const s = Z.web[i];
      u.seg([sx(s[0]), sy(s[1])], [sx(s[2]), sy(s[3])], 0);
    }
    u.motifs = [[0, 0], [W / 2, H / 2]];
    return u;
  }

  function nakhla(C) {
    const Z = window.NEW_ZELLIJ && window.NEW_ZELLIJ.nakhla;
    if (!Z || !Z.segs) return sebka(C);
    const k = C / Z.w, W = C, H = Z.h * k, u = makeUnit(W, H);
    const sx = v => Math.abs(v) < 1e-4 ? 0 : Math.abs(v - Z.w) < 1e-4 ? W : v * k;
    const sy = v => Math.abs(v) < 1e-4 ? 0 : Math.abs(v - Z.h) < 1e-4 ? H : v * k;
    for (let i = 0; i < Z.segs.length; i++) {
      const s = Z.segs[i];
      u.seg([sx(s[0]), sy(s[1])], [sx(s[2]), sy(s[3])], s[4] | 0);
    }
    /* Tie each bay's apex finial symmetrically to the inner arch apex (-0.2462 H)
       so stitch() keeps dark-mode currents connected without off-axis bridges. */
    for (const [cx, cy] of [[0, 0], [W / 2, H / 2]]) {
      u.seg([cx, cy - 0.188 * H], [cx, cy - 0.2462 * H], 2);
    }
    u.motifs = [[0, 0], [W / 2, H / 2]];
    return u;
  }

  const PATTERNS = [
    { id: 'star-cross', name: 'Star and cross', arabic: 'خاتم وصلب', cell: 88, symmetry: 'p4mm',
      where: 'zellige, wood lattice',
      note: 'Khatams set tip to tip; the gap left between four stars is a pointed cross. Daylight lays that gap as its own stone — walked out of the stars’ vertices, so the two shapes pave the cell exactly and no link tile is needed.',
      unit: starCross, panels: starCrossPieces, runs: starCrossRuns },
    { id: 'sebka', name: 'Darj wa ktaf', arabic: 'درج و كتاف', cell: 104, symmetry: 'c2mm',
      where: 'carved plaster and brick — the Almohad minarets',
      note: 'Steps and wings: a 45° net with a stepped lozenge at every crossing.',
      unit: sebka },
    { id: 'shubbak', name: 'Shubbak', arabic: 'شباك', cell: 92, symmetry: 'p4mm',
      where: 'the moucharabieh itself',
      note: 'Turned pieces faced into octagonal joints at forty-five degrees, each bobbin a double line.',
      unit: shubbak },
    { id: 'rosette12', name: 'Twelve-fold rosette', arabic: 'عقد اثنا عشر', cell: 100, symmetry: 'p6mm',
      where: 'the zellige of Fes, ceiling panels',
      note: 'A hexagon of the tiling radius, C/√3, drawn twice on every centre — once turned thirty degrees.',
      unit: rosette12 },
    { id: 'rosette16', name: 'Sixteen-petal rosette', arabic: 'عقد ستة عشر', cell: 112, symmetry: 'p4mm',
      where: 'carved cedar ceilings of the riad',
      note: 'An octagon of the tiling radius drawn twice, the second turned the 22.5° between its flats, with a ring for a seal.',
      unit: rosette16 },
    { id: 'khatam12', name: 'Twelve-pointed star', arabic: 'خاتم اثنا عشر', cell: 100, symmetry: 'p6mm',
      where: 'the carved cedar of the madrasas, Bou Inania and Attarine',
      note: 'A twelve-point rosette on a triangular lattice, sawn through its twelve spokes into petals about a dodecagon heart, the corridors between the flowers closed by ties into khtam hexagons.',
      unit: khatam12 },
    { id: 'itidal', name: 'Banded star', arabic: 'اعتدال', cell: 92, symmetry: 'c2mm',
      where: 'carved plaster friezes, the banded rows over a dado',
      note: 'A band runs the full width and the stars are set in rows through it, every other row stepped half a cell.',
      unit: itidal },
    { id: 'mubakkar', name: 'Quatrefoil', arabic: 'مربع', cell: 100, symmetry: 'p4mm',
      where: 'carved plaster, the lobed window grilles',
      note: 'Four lobes notched on the diagonals, one to a cell and one between four, drawn through each other.',
      unit: mubakkar },
    { id: 'kawkab', name: 'Kawkab · ray rosette', arabic: 'كوكب', cell: 118, symmetry: 'p6mm',
      where: 'the twelve-fold line lattice, folded onto its own period',
      ground: .3, dayPlate: 'rosette-plate',
      note: 'Concentric twelve-ray rosettes at every great centre ringed by six-ray satellite rosettes on the triangular lattice, joined tip to tip by continuous ray straps.',
      unit: kawkab },
    { id: 'sitt', name: 'Six-point star', arabic: 'خاتم ستة', cell: 96, symmetry: 'p6mm',
      where: 'the isometric ground — brick screens, inlaid marble',
      note: 'Two triangles of one radius on a triangular lattice, the second turned the sixty degrees between its points. Set past half the spacing they reach into each other, and the web is the reaching, not the stars.',
      unit: sitt },
    { id: 'qusur', name: 'Interlaced arches', arabic: 'قصور', cell: 96, symmetry: 'c2mm',
      where: 'the carved plaster wall of arches running into one another',
      note: 'A pointed head is two arcs, each struck from the far springing, so its radius is twice the half-span. As a strap it is two concentric arcs about the same centres joined by legs; the rows sit on a triangular lattice, so every arch springs against two others.',
      unit: qusur },
    { id: 'zellij', name: 'Zellij panel', arabic: 'زليج', cell: 181.6, symmetry: 'p4mm',
      where: 'cut stone laid to a line — the grout web, and the stones it grouts',
      note: 'Measured off a plate rather than struck from a radius: nine gabarits on the p4mm group give forty-nine pieces to the cell, and their faces never touch. The 2.5 to 7.2 px between them is the mortar, and the mortar is the drawing — so the ink is the grout, grown, grouped by line, settled onto the twelve directions the chisel runs, and closed by extension, snapping and splitting. One piece on the torus, and one piece before any tie.',
      unit: zellij, panels: zellijPieces, runs: zellijRuns },
    { id: 'najm', name: 'Najm · star strapwork', arabic: 'زليج النجوم', cell: 148, symmetry: 'c2mm',
      where: 'twelve-ray star strapwork on a centred rectangular lattice',
      ground: .24,
      note: 'Twelve-ray star knots on the 30° compass tied by four-sided lattice courses, with six-petal flowers in the voids.',
      unit: najm },
    { id: 'warda12', name: 'Warda · lobed rosette', arabic: 'الورد', cell: 136, symmetry: 'p4mm',
      where: 'drawn floral rosette panel, sixty-four stones to the cell',
      ground: .24,
      note: 'Twelve-lobed rosette wreathed by leaf crowns, collar bands, bisected side hearts and quartered corner medallions.',
      unit: warda12 },
    { id: 'musaddas', name: 'Star and hexagon', arabic: 'النجوم والمسدسات', cell: 156, symmetry: 'c2mm',
      where: 'twelve-ray stars, eight-ray echoes and wreathed hexagons',
      ground: .24,
      note: 'Twelve-ray and eight-ray stars with wreathed hexagons, pointed ward arches, and ray-valley collars.',
      unit: musaddas },
    { id: 'nakhla', name: 'Sebka & palmette', arabic: 'سبكة ونخلة', cell: 132, symmetry: 'cm',
      where: 'carved plaster sebka panels with stepped arches and palmette medallions',
      ground: .24,
      note: 'Interlaced stepped sebka arch ribbons with diagonal darj miters framing layered palmette medallions, botanical sprigs and apex finials.',
      unit: nakhla },
  ];

  for (const plate of (window.DAY_PLATES || [])) {
    const source = id => ({
      id, name: plate.name, arabic: plate.arabic, cell: plate.cell,
      symmetry: plate.periodic ? 'periodic plate' : 'measured plate', dayOnly: true,
      hidden: plate.id === 'rosette-plate',
      fixed: plate.id === 'zellij-window' || !plate.periodic, plateW: plate.w, plateH: plate.h,
      fit: plate.id === 'zellij-window' ? 'contain' : 'cover',
      displayScale: plate.id === 'zellij-window' ? .62 : 1.8,
      setNames: plate.sets.map(s => s.name), sourcePlate: true,
      note: 'The engraved plate read as empty stones, with only the boundaries between its authored sets left in the drawing.',
      unit: C => {
        const k = C / plate.cell, u = makeUnit(plate.w * k, plate.h * k);
        u.motifs = [[u.w / 2, u.h / 2]];
        return u;
      },
      panels: C => {
        const k = C / plate.cell;
        return plate.stones.map(s => ({set: s.s, d: s.d, cx: s.cx * k, cy: s.cy * k}));
      },
      runs: () => []
    });
    PATTERNS.push(source(plate.id));
  }

  /* ── the cutter's view of a strapwork net ────────────────────────────────
     A strap on the drawing is a centre-line; a strap on the floor is a bar
     sawn to a width, and a crossing is not a point but a piece of its own —
     the parallelogram the two bars' walls enclose, which is the joint star
     the maalem glazes black or white. So the cut is the walls: every strap
     edge becomes its two parallels at t/2, and nothing else. The arrangement
     of those walls then yields exactly the three things a zellij web is made
     of — bars, joints, and the ground cells between them — with every break
     a straight chisel line, because every wall is straight.
     Construction lines (family 1) are scaffolding and are never cut; ties
     (family 2) are cut as drawn, they are the cutter's own secondary lines. */
  function barify(u, t) {
    const v = makeUnit(u.w, u.h), h = t / 2;
    v.mouths = [];
    /* A floor has no over and under, so where the drawing interlaces — a strap
       gapped because another passes over it — the two dashes are sawn as one
       bar. But a gap with nothing lying over it is not a crossing: it is the web
       opening round a motif, and filling it runs a bar straight through the
       rosette. That is the overcompleted line: the star is chopped into wedges
       and every wedge is a stone the size of a fingernail. So the merge is asked
       of the drawing, dash by dash, and only granted where a neighbour covers
       the middle of the gap. */
    const lines = new Map();
    for (const [a, b, f] of u.edges) {
      if (f === 1) continue;
      const A = u.pts[a], B = u.pts[b];
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
      if (L < 1e-9) continue;
      if (f !== 0) { v.seg(A, B, 2); continue; }
      let ang = Math.atan2(dy, dx); if (ang < 0) ang += PI;
      const co = Math.cos(ang), si = Math.sin(ang);
      const off = -si * A[0] + co * A[1];
      const k = Math.round(ang * 1e4) + '|' + Math.round(off * 8);
      const t0 = co * A[0] + si * A[1], t1 = co * B[0] + si * B[1];
      const g = lines.get(k);
      const run = [Math.min(t0, t1), Math.max(t0, t1)];
      if (g) g.runs.push(run);
      else lines.set(k, {key: k, co: co, si: si, off: off, runs: [run]});
    }
    const arr = [];
    for (const g of lines.values()) {
      g.runs.sort((a, b) => a[0] - b[0]);
      const runs = [];
      for (const s of g.runs) {
        const p = runs[runs.length - 1];
        if (p && s[0] <= p[1] + 1e-9) p[1] = Math.max(p[1], s[1]);
        else runs.push(s.slice());
      }
      g.runs = runs;
      arr.push(g);
    }
    const over = (g, a, b) => {
      const tm = (a + b) / 2;
      const mx = -g.si * g.off + g.co * tm, my = g.co * g.off + g.si * tm;
      for (const o of arr) {
        if (o === g) continue;
        if (Math.abs(-o.si * mx + o.co * my - o.off) > h) continue;
        const s = o.co * mx + o.si * my;
        for (const r of o.runs) if (s >= r[0] && s <= r[1]) return true;
      }
      return false;
    };
    for (const g of arr) {
      const px = -g.si * g.off, py = g.co * g.off;
      const nx = -g.si * h, ny = g.co * h;
      const wall = (a, b) => {
        const ax = px + g.co * a, ay = py + g.si * a;
        const bx = px + g.co * b, by = py + g.si * b;
        v.seg([ax + nx, ay + ny], [bx + nx, by + ny], 0);
        v.seg([ax - nx, ay - ny], [bx - nx, by - ny], 0);
      };
      /* the mouth of the gap: the point on the centre-line where two dashes of
         one strap stop short of each other and nothing lies over the space. The
         web closes round that point, so it is the drawing's own answer to where
         its motifs are — one point per side of every rosette, and none at all
         where a dash was only clipped by the window it was measured through. */
      const mouth = (a, b) => {
        /* a gap the saw itself could not span is not an opening the web closes
           round — it is the kerf, the room two cuts needed because the read ran
           the dash to the edge of its window. Only a space wider than the bar
           says the drawing stopped on purpose. */
        if (b - a < t) return;
        const tm = (a + b) / 2;
        v.mouths.push([-g.si * g.off + g.co * tm, g.co * g.off + g.si * tm,
          Math.min(b - tm, tm - a) * 2, g.key, g.co, g.si]);
      };
      let run = g.runs[0].slice();
      for (let i = 1; i < g.runs.length; i++) {
        const s = g.runs[i];
        if (over(g, run[1], s[0])) { run[1] = s[1]; continue; }
        mouth(run[1], s[0]);
        wall(run[0], run[1]);
        run = s.slice();
      }
      wall(run[0], run[1]);
    }
    v.bar = t;
    tagStraps(v, t);
    return v;
  }

  /* which strap each wall is an edge of: walls run in pairs one bar width
     apart, so two lines at one angle whose offsets differ by exactly that
     width are the two edges of one strap, and the strap's centre-line is the
     mean of them. The cut's role law then asks every piece which straps hold
     it — one says bar, two that meet say joint, none says ground — and never
     measures a width against a threshold again. */
  function tagStraps(u, t) {
    const lines = new Map();
    for (let i = 0; i < u.edges.length; i++) {
      const e = u.edges[i];
      e[3] = -1;
      if ((e[2] | 0) !== 0) continue;
      const A = u.pts[e[0]], B = u.pts[e[1]];
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
      if (L < 1e-9) continue;
      let ang = Math.atan2(dy, dx); if (ang < 0) ang += PI;
      const co = Math.cos(ang), si = Math.sin(ang);
      const off = -si * A[0] + co * A[1];
      const k = Math.round(ang * 1e4) + '|' + Math.round(off * 8);
      let g = lines.get(k);
      if (!g) lines.set(k, g = { ang, co, si, off, es: [], key: k });
      g.es.push(i);
    }
    const straps = [], seen = new Set();
    for (const [k, g] of lines) {
      if (seen.has(k)) continue;
      /* the partner wall is t further along the normal — except when the strap
         is centred on the cell's rim and one of its walls was carried to the
         other side, where it sits t short of a whole cell instead */
      let q = null;
      for (const d of [t, t - u.h, t - u.w, t - u.h - u.w]) {
        const c = lines.get(Math.round(g.ang * 1e4) + '|' + Math.round((g.off + d) * 8));
        if (c && c !== g && !seen.has(c.key)) { q = c; break; }
      }
      if (!q) continue;
      seen.add(k); seen.add(q.key);
      const id = straps.length;
      straps.push({ co: g.co, si: g.si, off: g.off + t / 2 });
      for (const i of g.es) u.edges[i][3] = id;
      for (const i of q.es) u.edges[i][3] = id;
    }
    u.straps = straps;
    u.bar = t;
    return straps.length;
  }

  /* ── the ruling, and the stones it leaves ───────────────────────────────
     A plate measured off a photograph brings the photograph with it. The pen
     went over some chisel lines twice — a degree off, a pixel inside — and the
     folded drawing kept both, so the net the currents run carries lines no
     stone is ever bounded by. Night hides that: a hair beside its hair is one
     groove under a lamp. Daylight is where it shows, because a glaze laid in
     the void between two twins is a sliver the size of a fingernail.

     So the ruling is read before it is drawn. Every stroke is folded onto its
     own bearing, the bearings cluster into the axes the plate rules — kawkab's
     are 0, 30 and 60 degrees and they carry nine tenths of its ink — and the
     strokes that share an axis and come within a fiftieth of the cell of one
     another are one line whose runs are the union of theirs. Two hundred and
     eight strokes become a hundred-odd grooves, and a groove stamped through
     the cell is drawn once however many copies of itself the stamp meets.

     The stones are then cut by the saw that is already shipped: the grooves
     are widened to bars, the bars sawn at their crossings, and every face of
     the arrangement is asked one question — is its middle under ink? Chalk if
     it is; if not it is a stone, and its set is where its middle sits among
     the rings about the centres the drawing names. What a piece touches is
     never the reason it is in a set; the rosette's own radii are. */
  function ruling(p, C, o) {
    const opt = o || {};
    const u = p.draw(C), W = u.w, H = u.h;
    const AK = opt.axis == null ? 5 : opt.axis;          /* deg: one axis of the ruling */
    const DK = opt.dev == null ? 2.5 : opt.dev;          /* deg: a stroke on that axis */
    const TW = opt.twin == null ? C * .015 : opt.twin;   /* px: twins merge */
    const SH = opt.share == null ? .05 : opt.share;      /* least ink per axis */
    const st = [];
    let ink = 0;
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++)
        for (const e of u.edges) {
          if ((e[2] | 0) === 1) continue;          /* a ruler mark is not ink */
          const A = u.pts[e[0]], B = u.pts[e[1]];
          const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
          if (L < 1e-9) continue;
          let ang = Math.atan2(dy, dx); if (ang < 0) ang += PI;
          st.push({ ang, L, X0: A[0] + ox * W, Y0: A[1] + oy * H,
            X1: B[0] + ox * W, Y1: B[1] + oy * H });
          ink += L;
        }
    const axes = [];
    for (const s of st) {
      const a = (s.ang * 180 / PI) % 90;
      let best = null, bd = 1e9;
      for (const x of axes) {
        const d = Math.min(Math.abs(a - x.a), 90 - Math.abs(a - x.a));
        if (d < bd) { bd = d; best = x; }
      }
      if (best && bd < AK) {
        const dd = ((a - best.a + 135) % 90) - 45;
        best.w += s.L; best.a += dd * (s.L / best.w); best.n++;
      } else axes.push({ a, w: s.L, n: 1 });
    }
    axes.sort((a, b) => b.w - a.w);
    const keep = axes.filter(x => x.w >= ink * SH);
    if (!keep.length) keep.push(axes[0] || { a: 0, w: 0 });
    const lines = [], segs = [];
    for (const ax of keep) {
      const ang = ax.a * PI / 180, co = Math.cos(ang), si = Math.sin(ang);
      const pool = [];
      for (const s of st) {
        const a = (s.ang * 180 / PI) % 90;
        if (Math.min(Math.abs(a - ax.a), 90 - Math.abs(a - ax.a)) > DK) continue;
        s.o0 = -si * s.X0 + co * s.Y0; s.o1 = -si * s.X1 + co * s.Y1;
        s.t0 = co * s.X0 + si * s.Y0; s.t1 = co * s.X1 + si * s.Y1;
        pool.push(s);
      }
      /* One groove is one line of the ruling, and the groove keeps the axis's
         own direction. A groove allowed to turn onto its members turns by a
         degree, and a degree carried out to the end of a nine-cell stamp is
         five pixels sideways — which is how a whole fan of distinct ruling
         lines walks into one groove, and why the web came back with three
         quarters of its ink missing. Straight grooves cannot drift, and the
         test for a stroke being on one is then simply that both its ends are.
         A stroke too crooked to lie on any of them is what it is: the pen's
         wobble, and the first of the extra lines the day ground throws away. */
      const grp = [];
      const taken = new Uint8Array(pool.length);
      let left = pool.length;
      while (left) {
        let seed = 0;
        while (taken[seed]) seed++;
        taken[seed] = 1; left--;
        const s0 = pool[seed];
        const g = { ang, co, si, axis: ax.a, off: (s0.o0 + s0.o1) / 2,
          runs: [], n: 1, ink: s0.L, sum: s0.L * (s0.o0 + s0.o1) / 2 };
        g.runs.push([Math.min(s0.t0, s0.t1), Math.max(s0.t0, s0.t1)]);
        for (;;) {
          let grew = 0;
          for (let i = 0; i < pool.length; i++) {
            if (taken[i]) continue;
            const s = pool[i];
            if (Math.max(Math.abs(s.o0 - g.off), Math.abs(s.o1 - g.off)) > TW) continue;
            taken[i] = 1; left--; grew++;
            g.runs.push([Math.min(s.t0, s.t1), Math.max(s.t0, s.t1)]);
            g.n++; g.ink += s.L; g.sum += s.L * (s.o0 + s.o1) / 2;
          }
          if (!grew) break;
        }
        g.off = g.sum / g.ink;
        grp.push(g);
      }
      /* two grooves a hair apart are one line the pen went over twice — and
         with every groove running the axis's own direction, comparing offsets
         is the whole test, so this cannot chain the way a drifting one did */
      grp.sort((a, b) => a.off - b.off);
      for (const g of grp) {
        const q = lines[lines.length - 1];
        if (q && q.axis === g.axis && g.off - q.off <= TW) {
          for (const r of g.runs) q.runs.push(r);
          q.off = (q.off * q.ink + g.off * g.ink) / (q.ink + g.ink);
          q.ink += g.ink; q.n += g.n;
          continue;
        }
        lines.push(g);
      }
    }
    /* ── the joints ───────────────────────────────────────────────────────
       A ruled plate closes where its lines cross, and the pen did not draw
       that: a run stops a few pixels short of the crossing it was aimed at,
       and a strap interrupted by another is drawn as dashes with a hole for
       the strap that passes over. Measured raw, kawkab's ruling enclosed
       nothing at all — a hundred and fourteen walks, every one of them thin,
       because the web leaked through every one of those stops.

       So every crossing where the other groove really carries ink is a joint
       of this one, and a run begins and ends on joints: struck out to the
       crossing it fell short of, struck back if it overshoots one. Two runs of
       one line are then one line if a joint lies between them, since the hole
       is the width of the strap that crosses there and a floor has no over and
       under. A gap with no joint in it is the drawing's own answer — nothing
       passes there, so the web opens round its motif and the mouth stays. */
    const JS = opt.snap == null ? .085 : opt.snap;   /* of C: how far an end is struck */
    const GB = opt.bridge == null ? .16 : opt.bridge; /* of C: widest interrupted dash */
    const SIN = Math.sin(9 * PI / 180);
    const near = (l, s) => l.runs.some(q => s >= q[0] - 1 && s <= q[1] + 1);
    for (const l of lines) {
      const js = [];
      for (const m of lines) {
        if (m === l) continue;
        const cs = l.co * m.co + l.si * m.si, sn = l.si * m.co - l.co * m.si;
        if (Math.abs(sn) < SIN) continue;
        const s = (m.off - l.off * cs) / sn, w = (m.off * cs - l.off) / sn;
        if (near(m, w)) js.push(s);
      }
      js.sort((a, b) => a - b);
      l.js = js;
    }
    const strike = (js, e, lo, hi) => {
      let best = null;
      for (const j of js) {
        if (j < e - JS * C) continue;
        if (j > e + JS * C) break;
        if (j <= lo || j >= hi) continue;
        if (!best || Math.abs(j - e) < Math.abs(best - e)) best = j;
      }
      return best === null ? e : best;
    };
    for (const l of lines) {
      for (const q of l.runs) {
        const a = q[0], b = q[1];
        q[0] = strike(l.js, a, a - (b - a), b - 2);
        q[1] = strike(l.js, b, q[0] + 2, b + (b - a));
      }
    }
    for (const l of lines) {
      l.runs.sort((a, b) => a[0] - b[0]);
      const run = [];
      for (const s of l.runs) {
        const q = run[run.length - 1];
        if (q && s[0] <= q[1] + TW) { q[1] = Math.max(q[1], s[1]); continue; }
        if (q && s[0] - q[1] <= GB * C && l.js.some(j => j > q[1] && j < s[0])) {
          q[1] = s[1]; continue;
        }
        run.push([s[0], s[1]]);
      }
      l.runs = run;
      l.joints = l.js.length;
      const px = -l.si * l.off, py = l.co * l.off;
      for (const [a, b] of run)
        segs.push([px + l.co * a, py + l.si * a, px + l.co * b, py + l.si * b]);
    }
    return { W, H, axes: keep.map(k => k.a), lines, segs, ink, motifs: (u.motifs || []) };
  }

  /* the pieces, the chalk and the census — one call per (family, cell) */
  function piecesOf(p, C, o) {
    const opt = o || {};
    const r = rulingOf(p, C);
    const W = r.W, H = r.H, UA = W * H;
    const t = (opt.bar == null ? .045 : opt.bar) * C;
    const SLAT = (opt.slat == null ? .05 : opt.slat) * C;
    const FLOOR = (opt.floor == null ? .004 : opt.floor) * UA;

    /* The grooves are centre-lines — the ruling a plate was measured with, with
       its doubled pen strokes merged onto one line — so they are sawn to bars
       here, exactly as the strapwork families are: a bar of width t along every
       groove, and the voids between the bars are the stones the maalem glazes.
       Paving the lines themselves would lay stones edge to edge with no mortar
       at all, which is a picture of a floor and not a floor. */
    const su = makeUnit(W, H);
    for (const s of r.segs) su.seg([s[0], s[1]], [s[2], s[3]], 0);
    const cut = opt.widen === false ? su : barify(su, t);

    /* the walls re-intersected, as the floor does them. Nodes weld on a half
       pixel: the plate was measured with a pen, so a joint where three runs meet
       arrives as three coordinates a few tenths apart, and an arrangement that
       keeps them apart keeps three holes in the web instead of one joint. */
    const K = (x, y) => Math.round(x * 2) + '|' + Math.round(y * 2);
    const pn = new Map(), P = [], adj = [];
    const put = (x, y) => {
      const k = K(x, y);
      let i = pn.get(k);
      if (i === undefined) { i = P.length; pn.set(k, i); P.push([x, y]); adj.push([]); }
      return i;
    };
    const raw = [];
    for (const e of cut.edges) {
      const A = cut.pts[e[0]], B = cut.pts[e[1]];
      raw.push([A[0], A[1], B[0], B[1]]);
    }
    const xcut = raw.map(() => null);
    /* A wall that runs into another wall and stops is a joint the plate has, and
       the arrangement has to see it: the crossing test rejects the touch because
       the meeting point is the end of one of the two runs, and rejecting it leaves
       a T with its stem hovering a hair off the bar. Measured on kawkab that is
       eleven hundred islands instead of one web — every void leaks into every
       other, and the cut has nothing to lay. So an endpoint that lands inside
       another run splits that run, which welds the joint without moving any ink. */
    const mid = t => t > 1e-4 && t < 1 - 1e-4;
    const end = t => (t >= -1e-4 && t <= 1e-4) || (t >= 1 - 1e-4 && t <= 1 + 1e-4);
    const at = (e, t) => (xcut[e] || (xcut[e] = [])).push(t);
    for (let a = 0; a < raw.length; a++)
      for (let b = a + 1; b < raw.length; b++) {
        const [ax, ay, bx, by] = raw[a], [cx, cy, dx, dy] = raw[b];
        const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy;
        const den = rx * sy - ry * sx;
        if (Math.abs(den) < 1e-9) continue;
        const qx = cx - ax, qy = cy - ay;
        const u1 = (qx * sy - qy * sx) / den, v1 = (qx * ry - qy * rx) / den;
        if (mid(u1) && mid(v1)) { at(a, u1); at(b, v1); }
        else if (mid(v1) && end(u1)) at(b, v1);
        else if (mid(u1) && end(v1)) at(a, u1);
      }
    const seg = [], seen = new Map();
    const add = (i, j) => {
      if (i === j) return;
      adj[i].push(j); adj[j].push(i);
      const lo = i < j ? i : j, hi = i < j ? j : i, key = lo + '-' + hi;
      if (seen.has(key)) return;
      seen.set(key, seg.length); seg.push([lo, hi]);
    };
    for (let e = 0; e < raw.length; e++) {
      const [ax, ay, bx, by] = raw[e];
      let ts = xcut[e];
      if (ts) {
        ts.sort((a, b) => a - b);
        const w = [0];
        for (const x of ts) if (x - w[w.length - 1] > 1e-3) w.push(x);
        w.push(1); ts = w;
      } else ts = [0, 1];
      for (let k = 0; k + 1 < ts.length; k++)
        add(put(ax + (bx - ax) * ts[k], ay + (by - ay) * ts[k]),
            put(ax + (bx - ax) * ts[k + 1], ay + (by - ay) * ts[k + 1]));
    }
    for (let i = 0; i < adj.length; i++) {
      const L = adj[i], xi = P[i][0], yi = P[i][1];
      L.sort((a, b) => Math.atan2(P[a][1] - yi, P[a][0] - xi) - Math.atan2(P[b][1] - yi, P[b][0] - xi));
      let w = 1;
      for (let k = 1; k < L.length; k++) if (L[k] !== L[k - 1]) L[w++] = L[k];
      L.length = w;
    }
    const half = (a, b) => {
      const lo = a < b ? a : b;
      return 2 * seen.get(lo + '-' + (a < b ? b : a)) + (a === lo ? 0 : 1);
    };
    const used = new Uint8Array(seg.length * 2);
    let open = 0;
    const MOT = r.motifs.length ? r.motifs : [[W / 2, H / 2, 0]];
    const ring = (x, y) => {
      let best = 1e9;
      for (const m of MOT) {
        const dx = Math.min(Math.abs(x - m[0]), W - Math.abs(x - m[0]));
        const dy = Math.min(Math.abs(y - m[1]), H - Math.abs(y - m[1]));
        best = Math.min(best, Math.hypot(dx, dy));
      }
      return best / C;
    };
    const panels = [], runs = [];
    let stones = 0, slats = 0, crumbs = 0, paved = 0, faces = 0;
    let walks = 0, thin = 0, outer = 0, band = 0;
    for (let s = 0; s < seg.length; s++)
      for (let d = 0; d < 2; d++) {
        const h0 = 2 * s + d;
        if (used[h0]) continue;
        const v = [];
        let h = h0, ok = true;
        do {
          if (used[h]) { ok = false; break; }
          used[h] = 1;
          const e = h >> 1, a = seg[e][h & 1], b = seg[e][1 - (h & 1)];
          v.push(a);
          const L = adj[b], k = L.indexOf(a);
          if (k < 0) { ok = false; break; }
          h = half(b, L[(k + 1) % L.length]);
        } while (h !== h0 && v.length < 4000);
        if (!ok || v.length < 3) { if (!ok) open++; continue; }
        walks++;
        let A2 = 0, x = 0, y = 0, per = 0;
        for (let k = 0; k < v.length; k++) {
          const p0 = P[v[k]], p1 = P[v[(k + 1) % v.length]];
          A2 += p0[0] * p1[1] - p1[0] * p0[1];
          per += Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          x += p0[0]; y += p0[1];
        }
        const area = Math.abs(A2) / 2;
        if (area < .5) { thin++; continue; }
        if (area > 4 * UA) { outer++; continue; }
        x /= v.length; y /= v.length;
        /* the cell the plate stamps: the drawing is centred on its own origin,
           so the nine copies cover this box many times over and a face whose
           middle falls in it is the one copy of its orbit */
        if (x < 0 || x >= W || y < 0 || y >= H) { band++; continue; }
        faces++;
        /* a face this thin is a slat of the lattice, not a stone: the two walls
           of one strap, a few pixels apart, running the length of the line */
        if (2 * area / per < SLAT) { slats++; continue; }
        if (area < FLOOR) { crumbs++; continue; }
        let refl = 0;
        for (let k = 0; k < v.length; k++) {
          const a = P[v[k]], b = P[v[(k + 1) % v.length]], c = P[v[(k + 2) % v.length]];
          if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-6) refl++;
        }
        const rr = ring(x, y);
        const set = rr < .07 ? 0 : rr < .27 ? 1 : rr < .42 ? 2 : (refl >= 3 || v.length > 6 ? 4 : 3);
        /* the stone is handed over whole. Clipping it at the rim would cut it in
           two and lose the other half, since only one copy of its orbit is kept
           — and the plate stamps the cell, so the piece arrives complete. */
        panels.push({ set, n: v.length, refl,
          v: v.reduce((a2, i) => a2.concat([P[i][0], P[i][1]]), []),
          cx: x, cy: y, mw: +(2 * area / per).toFixed(2),
          area: +(area / UA).toFixed(5), ring: +rr.toFixed(3) });
        stones++; paved += area;
      }
    for (const l of r.lines) {
      const px = -l.si * l.off, py = l.co * l.off;
      for (const [a, b] of l.runs) {
        const s0 = [px + l.co * a, py + l.si * a], s1 = [px + l.co * b, py + l.si * b];
        for (const q of clipSeg(s0, s1, W, H)) runs.push(q);
      }
    }
    return { panels, runs, stats: { axes: r.axes.length, grooves: r.lines.length,
      walls: raw.length, nodes: P.length, tracks: seg.length, open,
      faces, stones, slats, crumbs, walks, thin, outer, band, paved: +(paved / UA).toFixed(4), bar: t,
      slat: +SLAT.toFixed(2), floor: +(FLOOR / UA).toFixed(5) } };
  }
  /* a groove clipped to the cell: the same line through the window, twice where
     it leaves and re-enters the box on a diagonal */
  function clipSeg(s0, s1, W, H) {
    const out = [];
    const stack = [[s0, s1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      const inA = a[0] >= 0 && a[0] < W && a[1] >= 0 && a[1] < H;
      const inB = b[0] >= 0 && b[0] < W && b[1] >= 0 && b[1] < H;
      if (inA && inB) { out.push([a[0], a[1], b[0], b[1]]); continue; }
      if (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) < 1e-6) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      let best = null;
      const tryT = (t, side) => {
        if (t <= 1e-9 || t >= 1 - 1e-9) return;
        if (!best || t < best.t) best = { t, side };
      };
      if (Math.abs(dx) > 1e-9) {
        if (dx > 0) tryT((0 - a[0]) / dx, [0, a[1]]); else tryT((W - a[0]) / dx, [W, a[1]]);
      }
      if (Math.abs(dy) > 1e-9) {
        if (dy > 0) tryT((0 - a[1]) / dy, [a[0], 0]); else tryT((H - a[1]) / dy, [a[0], H]);
      }
      if (!best) continue;
      const t = best.t, m = [a[0] + dx * t, a[1] + dy * t];
      if (inA) out.push([a[0], a[1], m[0], m[1]]);
      stack.push([m, b]);
    }
    return out;
  }

  /* the net, not the drawing: each family is stitched once per cell size and
     the same vertices then tile the CSS ground, steer the hero and cut the
     museum ceiling, so all three read one lattice */
  const net = new Map(), plan = new Map(), sawn = new Map();
  PATTERNS.forEach(p => {
    const draw = p.unit;
    /* p.unit is the net the currents run; p.draw is the drawing it was made
       from, whole straps and all, for anything that carves rather than traces
       — a ceiling cut from a strap sawn into nine lengths is nine prisms */
    p.draw = C => {
      const k = p.id + '@' + C;
      let u = plan.get(k);
      if (!u) { u = draw(C); plan.set(k, u); }
      return u;
    };
    p.unit = C => {
      const k = p.id + '@' + C;
      let u = net.get(k);
      if (!u) { u = stitch(p.draw(C)); net.set(k, u); }
      return u;
    };
    /* p.cut is the view the zellij floor is planarised from. A family drawn on
       centre-lines is sawn to its walls here, at the bar width its own plate
       measures: the girih web's straps are a twenty-fifth of the cell, and a
       tenth welds its closest pair of lines into a slab with no ground left.
       A family already drawn as walls — the triple weave — is its own cut.

       It is sawn from the DRAWING and never from the net. The net is stitched:
       where two crossings fall within a joint's width the stitcher puts one
       mark, at the other vertex's own coordinates, and a mark that is not on
       the line it sits on bends the line. For a traced current that bend is
       nothing — it is a hair over a stride. For a saw it is everything: the two
       walls of a strap are meant to be the same line at ±t/2, and a wall turned
       by a third of a degree is paired with the wrong partner, so the bar the
       cutter names is cut into chips and the ground pools through the gap.
       Measured on the web: sawn from the net, 186 wall lines in 66 different
       angles and 388 free ends; sawn from the drawing, 76 walls in 12 angles
       and no free end at all. The floor makes its own crossings — it
       re-intersects every segment it is given — so the saw does not need the
       net's cuts, only the net's geometry. */
    p.cut = C => {
      const k = p.id + '@' + C;
      let u = sawn.get(k);
      if (!u) {
        if (p.bar) u = barify(p.draw(C), p.bar * C);
        else if (p.sawn) { u = p.unit(C); if (!u.straps) tagStraps(u, p.sawn * C); }
        else u = p.unit(C);
        u = clean(u, C);
        /* A family that lays one figure per cell says where the figures are.
           The floor cannot read it off the walls — every edge of a tiling is
           the same edge — so the drawing hands over the centres it used, and
           the piece that carries one of them is the figure and the rest is the
           ground it stands on. */
        if (u.motifs === undefined) u.motifs = p.draw(C).motifs;
    /* and what the drawing called its figure, so the day floor names the stone
       the plate named instead of re-counting its corners — the outline with it,
       since a star's own edge cannot be told from a disc about its centre */
    if (u.figure === undefined) u.figure = p.draw(C).figure;
    if (u.figurePoly === undefined) u.figurePoly = p.draw(C).figurePoly;
        sawn.set(k, u);
      }
      return u;
    };
    if (!p.sourcePlate && p.id !== 'zellij') p.useFloor = true;
    /* A family whose pieces nobody has drawn by hand has them cut from its own
       ruling instead: the same grooves the currents run, merged, widened to
       bars and asked which ring of the rosette each void sits in. So every
       family in the roll can be worn as a daylight plate, and the two that
       were authored — zellij, star-cross — keep their own inventory. */
    if (!p.panels) p.panels = C => gabari(p, C).panels;
    if (!p.runs) p.runs = C => gabari(p, C).runs;
  });

  /* one SVG tile — the unit drawn once and stamped at the eight neighbours as
     well, so a motif centred on the rim arrives complete on both sides of it */
  function svgTile(p, C, o) {
    const opts = o || {}, u = p.unit(C || p.cell);
    const fam = opts.fam || { 0: 1, 1: .45, 2: .7 };
    const w = opts.width == null ? 1 : opts.width;
    const d = ['', '', ''];
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) {
        const sx = ox * u.w, sy = oy * u.h;
        u.edges.forEach(([a, b, f]) => {
          if (!fam[f | 0]) return;
          const A = u.pts[a], B = u.pts[b];
          d[f] += `M${(A[0] + sx).toFixed(2)} ${(A[1] + sy).toFixed(2)}L${(B[0] + sx).toFixed(2)} ${(B[1] + sy).toFixed(2)}`;
        });
      }
    const body = d.map((path, f) => path
      ? `<path d="${path}" stroke="${opts.color || '#ffffff'}" stroke-opacity="${((opts.op || .085) * fam[f]).toFixed(4)}" stroke-width="${(w * (f === 1 ? .7 : 1)).toFixed(2)}"/>`
      : '').join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${u.w.toFixed(2)}" height="${u.h.toFixed(2)}" viewBox="0 0 ${u.w.toFixed(2)} ${u.h.toFixed(2)}"><g fill="none" stroke-linecap="round">${body}</g></svg>`;
  }

  /* the ruling and the pieces are each read once per (family, cell): the
     daylight ground and the daylight plate must be the same lattice, so they
     ask for the same object */
  const ruled = new Map(), cut2 = new Map();
  function rulingOf(p, C, o) {
    const k = p.id + '@' + Math.round(C);
    let v = ruled.get(k);
    if (!v) { v = ruling(p, C, o); ruled.set(k, v); }
    return v;
  }
  function gabari(p, C, o) {
    const k = p.id + '@' + Math.round(C) + '@' + (o && o.bar ? o.bar : .045);
    let v = cut2.get(k);
    if (!v) { v = piecesOf(p, C, o); cut2.set(k, v); }
    return v;
  }
  /* the cleaned ruling as a CSS tile: the dark-mode web with the doubled
     chisel strokes merged and the off-axis wobble gone, laid down as bare
     ink — no currents, no glow. This is the day ground. */
  function printTile(p, C, o) {
    const opts = o || {}, r = rulingOf(p, C || p.cell);
    const w = opts.width == null ? 1.05 : opts.width;
    let d = '';
    for (const s of clipAll(r, r.W, r.H))
      d += 'M' + s[0].toFixed(2) + ' ' + s[1].toFixed(2) + 'L' + s[2].toFixed(2) + ' ' + s[3].toFixed(2);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${r.W.toFixed(2)}" height="${r.H.toFixed(2)}" viewBox="0 0 ${r.W.toFixed(2)} ${r.H.toFixed(2)}"><path d="${d}" fill="none" stroke="${opts.color || '#3b3327'}" stroke-opacity="${(opts.op == null ? .38 : opts.op).toFixed(4)}" stroke-width="${w}" stroke-linecap="round"/></svg>`;
  }
  /* every groove of the ruling, clipped to one cell — the stamp already holds
     the nine copies, so the wrapped pieces come along and the tile is seamless */
  function clipAll(r, W, H) {
    const out = [];
    for (const l of r.lines) {
      const px = -l.si * l.off, py = l.co * l.off;
      for (const [a, b] of l.runs) {
        const s0 = [px + l.co * a, py + l.si * a], s1 = [px + l.co * b, py + l.si * b];
        for (const q of clipSeg(s0, s1, W, H)) out.push(q);
      }
    }
    return out;
  }

  window.PATTERNS = {
    list: PATTERNS,
    byId: id => PATTERNS.find(p => p.id === id) || PATTERNS[0],
    svgTile,
    /* single quotes, because this string is dropped into style="" as often as
       into a stylesheet, and a double quote there ends the attribute */
    tileUrl(p, C, o) {
      return "url('data:image/svg+xml," + encodeURIComponent(svgTile(p, C, o)).replace(/%20/g, ' ') + "')";
    },
    printUrl(p, C, o) {
      return "url('data:image/svg+xml," + encodeURIComponent(printTile(p, C, o)).replace(/%20/g, ' ') + "')";
    },
    ruling: rulingOf, gabari, printTile,
  };
})();
