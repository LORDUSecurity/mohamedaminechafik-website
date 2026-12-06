/* ────────────────────────────────────────────────────────── moucharabieh field ---
   A trace plotter with the noise field swapped for a lattice: the nodes are the
   vertices of a real moucharabieh unit, replicated across the hero and merged
   where two cells share a point, so a current that leaves a star tip arrives at
   the neighbour's star tip and the trails draw the ceiling rather than weather.

   One rAF loop, Path2D batches per ink, destination-out persistence so the CSS
   grid and the pattern layer stay visible underneath the trails. The dial range
   is declared once, here in LIMITS: the deck reads it off FIELD.limits, so a
   slider can never ask the plotter for a lattice that would choke the page. */
(function () {
  const INKS = {
    /* the site's own accents, never white: a white current reads as dust, an
       amber one reads as a filament under the lattice. The saturation floor is
       the reason the lightest strand is a butter rather than the cream it used
       to be — at persistence a hundred nothing fades, so a strand that starts
       dull stays dull forever, and a 34%-saturated cream at one pixel wide on
       a dark plate is indistinguishable from the grey skeleton we removed. */
    lamp:   ['#ffd23f', '#ffb52e', '#ff8a3c', '#ffe066', '#4f8dff'],
    indigo: ['#4f8dff', '#7fb2ff', '#3fd0c4', '#b06cff', '#ffd23f'],
    verda:  ['#3fd0c4', '#7fe8dd', '#4f8dff', '#4fd976', '#ffd23f'],
    ember:  ['#ff453a', '#ff8a3c', '#ffd23f', '#ff6b81', '#b06cff'],
    seal:   ['#ece9e2', '#ffd23f', '#9fb4ff', '#6d7480', '#4f8dff']
  };
  /* The daylight key. A paved floor is not five glazes spread over every stone:
     the photographs are read as *figure on ground*. In the fountain panel at Fez
     the ground is white — lime plaster and its brown degrees, over half the
     surface — the rosettes are drawn in one colour, their hearts in saffron, and
     the coloured stones that remain are set small, here and there, into the
     plaster. So the daylight palette is the plaster first (0,1,2) and then the
     five kiln glazes of the chosen ink (3…7), and the role a rock plays in the
     motif picks its index out of that list. Nothing is rolled. */
  /* White and its brownish degrees are not a glaze and never were: they are
     the GROUND the whole panel stands on, paved like everything else — two
     degrees checking against each other inside a region, a browner pair in
     the region beside it. The kiln glazes below are the figures only. */
  /* White and its degrees are not a glaze and never were: they are the GROUND
     the whole panel stands on, paved like everything else but never fired and
     never counted as one of the palette's colours. And what they are is read off
     the plates, not invented: a ramp of cream fading into the mortar is not a
     colour at all, while the girih panel at Darb-e Imam keeps three stones —
     the white of its stars, the pale ochre its field is paved with, and the
     deeper tan of the ground between them. */
  const GROUND = ['#f8f3e6', '#d8bd8e', '#b3905f'];
  /* five glazes a key may fire: lead, second, saffron, third, and the dark
     umber every list ends with — the strap and chip colour of the plates */
  const DAY_INKS = {
    lamp:   ['#1c5fae', '#0e8f7e', '#d8a21c', '#b23a52', '#3b2a1c'],
    indigo: ['#2450a8', '#3a7ec2', '#d8a21c', '#0e8f7e', '#33281f'],
    verda:  ['#0e8f7e', '#1c5fae', '#d8a21c', '#b23a52', '#2a2118'],
    ember:  ['#b23a52', '#d1751f', '#d8a21c', '#1c5fae', '#4a2f1b'],
    seal:   ['#46525f', '#1c5fae', '#d8a21c', '#a3541a', '#2b2622']
  };
  const INK_KEYS = Object.keys(INKS);

  /* settle 78: the burst after a reseed then half-lives away over 8.6s
     (1600 + settle*90 ms), which is the stretch of the walk worth spending the
     extra heads and rush on — past it the web is settled and the saturation
     crawl takes over. */
  const DEFAULTS = {
    /* the shipped default is the Sebka & palmette lattice in verda: the pair a
       first visit opens on, and the arrangement RESET returns to. A v3 save
       carries the visitor's own ceiling and ink instead — the default only
       dresses a page nobody has dressed yet. */
    pattern: 'nakhla', cell: 120, traces: 240, speed: 1, persist: 100,
    glow: 0, halo: 58, width: 1.15, ink: 'verda', bias: 0, settle: 78,
    /* the daylight floor is its own feature and gets its own dials: how the
       ceiling is cut into rock, what surface each rock wears, how the laying
       travels across the room, and how much sun is in the glaze */
    cut: 'motif', tex: 'matte', spread: 'diagonal',
    pace: 12, joint: 100, grain: 100, relief: 100, sun: 34
  };
  let P = Object.assign({}, DEFAULTS);
  /* [min, max, step] — the ceiling floor is what keeps buildGraph honest: a
     56px cell over a desktop hero is already four thousand joints */
  const LIMITS = {
    cell:    [56, 192, 4],
    traces:  [40, 640, 8],
    speed:   [.2, 2.6, .05],
    persist: [0, 100, 1],
    glow:    [0, 100, 1],
    halo:    [0, 100, 1],
    width:   [.5, 2.4, .05],
    bias:    [0, 1, .05],
    settle:  [0, 100, 1],
    /* the floor's own rails. `pace` is the whole sweep in seconds — the laying
       is the thing being watched, so it is the one dial a visitor will reach
       for; `joint` is the mortar as a share of the shipped width; `grain` the
       batch-to-batch spread of the glaze; `relief` how much the cut edge catches
       light; `sun` how far the daylight glaze is lifted toward the sun. */
    pace:    [4, 40, 1],
    joint:   [40, 220, 5],
    grain:   [0, 220, 5],
    relief:  [0, 220, 5],
    sun:     [0, 70, 2]
  };
  /* the three choices that decide what kind of floor this is. They are lists,
     not ranges — a cut is not a number — which is why the deck shows them as
     plates and why FIELD.set validates them against these tables. */
  const CUTS = [
    {v: 'web', name: 'Every line', title: 'Every line of the drawing is a wall, so the rock is cut where the ruler actually crossed: the true crossings, and the widest shapes the web encloses.'},
    {v: 'motif', name: 'Motif cut', title: 'The straps and their ties cut the rock; the construction lines that generated the drawing stop chopping the motifs in half. This is how a cutter reads the pattern.'},
    {v: 'bold', name: 'Bold cut', title: 'Only the straps cut: ties and guides are fused away and the floor takes the largest shapes the web encloses.'}
  ];
  const TEXES = [
    {v: 'glaze', name: 'Glazed', title: 'Kiln surface: pooled glaze, crackle, iron pits, one chipped corner and a lit bevel.'},
    {v: 'matte', name: 'Matte', title: 'One flat body with an incised outline — the pattern with its texture taken out.'},
    {v: 'faceted', name: 'Faceted', title: 'The rock chiselled in planes from its centre to each arris, so the light breaks across the piece.'},
    {v: 'craze', name: 'Crazed', title: 'A fine crazing net over the whole glaze — an old floor, not a new one.'},
    {v: 'inlay', name: 'Inlaid', title: 'A plate set inside a darker band, the way a hardstone inlay carries its own border.'},
    {v: 'veined', name: 'Veined', title: 'Marbled: the colour drawn through the body in long soft streaks.'}
  ];
  const SPREADS = [
    {v: 'diagonal', name: 'Diagonal', title: 'Corner to corner along the bias, the way a floor is laid from one wall.'},
    {v: 'radial', name: 'Radial', title: 'Outward from the middle of the room, like water from a struck basin.'},
    {v: 'rows', name: 'Rows', title: 'Line by line, each row run the other way — a setter working the room in courses.'},
    {v: 'scatter', name: 'Scatter', title: 'No order at all: the rocks arrive wherever, which reads as a floor settling rather than being laid.'},
    {v: 'corners', name: 'Corners', title: 'Four setters, four corners, meeting in the middle.'}
  ];
  /* v3 is the keyed-dials save. A v2 save carries the visitor's taste — which
     ceiling, which ink — but none of its dials: an exposure that has since been
     rebuilt, and a settle the deck has since chosen, are not theirs to keep. */
  const KEY = 'lordu.field.v3';
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  if (saved && typeof saved === 'object') P = Object.assign(P, saved);
  if (!window.PATTERNS || !PATTERNS.byId) return;
  if (PATTERNS.byId(P.pattern) && PATTERNS.byId(P.pattern).sourcePlate) P.pattern = DEFAULTS.pattern;
  if (!PATTERNS.list.some(p => p.id === P.pattern)) P.pattern = DEFAULTS.pattern;
  if (!INKS[P.ink]) P.ink = DEFAULTS.ink;
  if (!CUTS.some(o => o.v === P.cut)) P.cut = DEFAULTS.cut;
  if (!TEXES.some(o => o.v === P.tex)) P.tex = DEFAULTS.tex;
  if (!SPREADS.some(o => o.v === P.spread)) P.spread = DEFAULTS.spread;
  if (!saved) {
    try {
      const o = JSON.parse(localStorage.getItem('lordu.field.v2') ||
        localStorage.getItem('lordu.field') || 'null');
      if (o && typeof o === 'object') {
        if (INKS[o.ink]) P.ink = o.ink;
        if (o.pattern && PATTERNS.byId(o.pattern)) P.pattern = o.pattern;
      }
    } catch (e) { /* nothing saved */ }
  }

  let seed = (Math.random() * 0xffff) | 0;
  let rnd = mulberry(seed);
  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6d2b79f5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ── the lattice as a graph ─────────────────────────────────────────── */
  let W = 0, H = 0, dpr = 1;
  let node = [], adj = [], adjE = [], edge = [], edgeF = [], live = [], claim = null;
  /* the strands nobody has laid yet, kept as a live list rather than a scan:
     `unList` holds their ids and `unPos` is where each one sits in it, so a
     claim retires a strand in one swap instead of walking nine thousand. */
  let unList = [], unPos = null;
  /* the same hero tiled a second time, from the family's *cut* view — every strap
     centre-line replaced by its two walls — which is the net the day floor is
     planarised on. Night walks `edge`, the drawing; day cuts `fedge`, the bars.
     Two tilings of one pattern, because the shape a current follows and the shape
     a chisel cuts are not the same shape and never were. */
  let fnode = [], fedge = [], fedgeF = [], fbar = 0, fstraps = null;
  let grid = null, gstep = 96, hotE = null, ember = null, emberT = null;
  const embers = [];

  /* ── the zellij ground ──────────────────────────────────────────────── */
  /* The floor is a daylight feature and nothing else. Night is the moucharabieh
     with its currents — straps, ink, wake, the struck wave — and no rock at all;
     `layRock` returns before it paints and the layer stays empty, so the dark key
     is exactly the ceiling it was before the zellij existed.
     In daylight the same ceiling is read as a pavement: every shape the cut set
     encloses is one piece of hand-cut rock, laid in a sweep the visitor watches,
     and each rock keeps the glaze it was cut in for the rest of the visit. The
     cut is the drawing's own arithmetic — straps and ties are walls, the ruler
     marks that generated them are not — so a rock is a whole motif and never the
     half of one, and the shapes cover the room instead of leaving empties. */
  let zl = null, zctx = null;
  let faces = [], faceBuck = null, fstep = 96, zRad = 0, zJoint = 1;
  /* what the refinement found: the directions the plate's ink gathers on, how
     many chisel lines they carry, and how far the jointed net still stands off
     them in pixels */
  let ruleN = 0, ruleAx = [], ruleRun = 0, ruleOff = 0, ruleEdge = 0;
  let ruleOne = 0, ruleSnap = 0;
  let zq = null, zrk = null, zqPos = 0, zowe = 0, zrate = 0, zdone = null, zpend = null, laidN = 0;
  /* which rock borders which, kept after the build so the harness can ask how
     well the glazes are mixed instead of being told by the rule that mixed them */
  let zNbr = null;
  let zHue = null, zMix = 0, zOrb = null;
  let zPass = 0, zThin = 0;
  /* the floor under a rock, as a share of one cell — the rule the cut enforces
     and the yardstick the harness measures by are this one number, because the
     last build had two of them and reported a clean floor with grit in it.
     `web` cuts every line the drawing has, so it leaves the most slivers.
     It is set from the smallest piece a panel really lays, not from a guess:
     the khtam petal of a twelve-point rosette is .0296 of the cell, and a petal
     is a stone you can hold up — twelve of them make the flower. Anything under
     that is the web cutting itself, so the floor sits just below one petal. */
  const stoneFloor = (cell, cut, strap) =>
    cell * cell * (strap ? .004 : cut === 'web' ? .045 : .11);
  const zpri = [];
  let day = false;
  /* each key's own size of ceiling — see setMode. The daylight tile is a stone
     first and a pattern second: at 132 the same motif arrives in six pieces
     where the photographs show it in one, and the mortar starts competing with
     the glaze. */
  const DAY_CELL = 160;
  const cellKeep = {n: null, d: null};
  /* and each key's own family, held the same way. Both keys start on the
     Sebka & palmette lattice — the shipped default — and the day only cuts it
     into stone instead of lighting it. The measured zellij panel stays in the
     list for anyone who wants to see the grout read as the drawing, but it is
     a choice and not the arrangement.
       A visitor who moves the ceiling in either key gets their own choice
     back when they come to it again. */
  const DAY_PATTERN = 'nakhla';
  const patKeep = {n: null, d: null};
  /* the sweep is paced in seconds of wall time, not in rocks per frame: a floor
     laid at six rocks a frame takes a minute on a phone and eleven seconds on a
     desktop, and the laying is the thing being watched. `P.pace` is those
     seconds; the cap only stops a wake-from-sleep jump laying it in one hitch. */
  const ZLAY_MAX = 600;

  function palette() { return day ? DAY_INKS[P.ink] : INKS[P.ink]; }

  /* one rock's own dice, keyed by its index: a struck rock that comes back has
     to be the same piece of stone, with the same crackle in the same place, or
     the click reads as a different tile dropped into the hole */
  function frnd(i, k) {
    let x = Math.imul(i + 1, 2654435761) ^ Math.imul(k + 7, 40503);
    x ^= x >>> 13; x = Math.imul(x, 1274126177); x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  const SHADE = new Map();
  function shade(hex, amt) {
    const k = hex + '|' + amt;
    let v = SHADE.get(k);
    if (v) return v;
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    /* hex out, not rgb(): shade() is called on its own output (a rock's batch
       value is shaded again for its crackle), so the round trip has to parse */
    const f = x => Math.max(0, Math.min(255, Math.round(amt >= 0 ? x + (255 - x) * amt : x * (1 + amt))))
      .toString(16).padStart(2, '0');
    v = '#' + f(r) + f(g) + f(b);
    SHADE.set(k, v);
    return v;
  }
  function mixHex(a, b, t) {
    const k = a + '>' + b + '>' + t;
    let v = SHADE.get(k);
    if (v) return v;
    const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const [ar, ag, ab] = p(a), [br, bg, bb] = p(b);
    const m = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
    v = '#' + m(ar, br) + m(ag, bg) + m(ab, bb);
    SHADE.set(k, v);
    return v;
  }
  /* A rock is glaze, not paint, and daylight does not wash a glaze out — it puts
     more light through it. The hue is lifted toward the sun by `P.sun`, then
     pushed back down its own saturation: mixing toward a white is what made the
     last floor read as pale plaster rather than coloured stone, and a bright
     floor has to be a saturated bright one, with the plaster left as the ground
     the rocks sit in and not the colour they are cut from. */
  function satHex(hex, k) {
    const key = 's' + hex + '|' + k;
    let v = SHADE.get(key);
    if (v) return v;
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    const mx = Math.max(r, g, b);
    const f = x => Math.max(0, Math.min(255, Math.round(mx + (x - mx) * (1 + k)))).toString(16).padStart(2, '0');
    v = '#' + f(r) + f(g) + f(b);
    SHADE.set(key, v);
    return v;
  }
  function rockBase(hex) {
    const t = P.sun / 100;
    return satHex(mixHex(hex, '#fff3d6', t), t * .9);
  }
  /* a rock's glaze: negative h is a degree of the white ground, not an index
     into the fired palette — the ground is background and carries its own
     three stones */
  const rockHex = F => F.h < 0 ? GROUND[-1 - F.h] : palette()[F.h];
  /* the buckets a count is kept in: the fired glazes first, then the degrees of
     the white ground behind them, because the ground is the background and is
     not one of the palette's colours — it is what the palette is laid on */
  const NBUCK = () => palette().length + GROUND.length;
  const hueBuck = F => F.h < 0 ? palette().length + (-1 - F.h) : F.h;
  /* squared distance from a point to a strap, clamped at its ends: the hand
     crosses a line in the middle of it, and the ends belong to the joints */
  function segDist2(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + dx * t - px, ey = ay + dy * t - py;
    return ex * ex + ey * ey;
  }

  /* One view of one family, tiled across the hero and deduplicated. Written once
     and called twice, because the night net and the day net differ only in the
     view they are handed — `unit` is the drawing the currents walk, `cut` is the
     same drawing with every strap sawn into its two walls, which is what a chisel
     follows. */
  function tileNet(u) {
    const ix = new Map(), eid = new Map();
    const node = [], adj = [], adjE = [], edge = [], edgeF = [];
    const at = (x, y) => {
      const k = Math.round(x * 8) + '|' + Math.round(y * 8);
      let i = ix.get(k);
      if (i === undefined) { i = node.length; ix.set(k, i); node.push([x, y]); adj.push([]); adjE.push([]); }
      return i;
    };
    const m = P.cell;
    for (let oy = -1; oy * u.h < H + m; oy++)
      for (let ox = -1; ox * u.w < W + m; ox++) {
        const sx = ox * u.w, sy = oy * u.h;
        u.edges.forEach(([a, b, f]) => {
          const A = u.pts[a], B = u.pts[b];
          const ax = A[0] + sx, ay = A[1] + sy, bx = B[0] + sx, by = B[1] + sy;
          if (Math.max(ay, by) < -m || Math.min(ay, by) > H + m) return;
          if (Math.max(ax, bx) < -m || Math.min(ax, bx) > W + m) return;
          const i = at(ax, ay), j = at(bx, by);
          if (i === j) return;
          const e = i < j ? i + '-' + j : j + '-' + i;
          const had = eid.get(e);
          if (had !== undefined) {
            if (edgeF[had] === 1 && (f | 0) !== 1) edgeF[had] = f | 0;
            return;
          }
          const id = eid.size;
          eid.set(e, id);
          edge.push([i, j]);
          /* the family the strap was drawn in, kept for the day floor: 0 the
             primary star or band, 1 the construction lines that generated it,
             2 the ties and joints. The currents do not care which of the three
             they are walking; a rock does. */
          edgeF.push(f | 0);
          adj[i].push(j); adjE[i].push(id);
          adj[j].push(i); adjE[j].push(id);
        });
      }
    return {node: node, adj: adj, adjE: adjE, edge: edge, edgeF: edgeF,
      straps: u.straps || null};
  }

  function buildGraph() {
    const p = PATTERNS.byId(P.pattern);
    const t = tileNet(p.unit(P.cell));
    node = t.node; adj = t.adj; adjE = t.adjE; edge = t.edge; edgeF = t.edgeF;
    live = [];
    for (let i = 0; i < node.length; i++) if (adj[i].length) live.push(i);
    claim = new Int16Array(edge.length);
    scar = new Float64Array(edge.length).fill(-1e9);
    hotE = new Int32Array(edge.length);
    ember = new Float32Array(edge.length);
    emberT = new Uint8Array(edge.length);
    embers.length = 0;
    claimed = 0;
    unList = new Array(edge.length);
    unPos = new Int32Array(edge.length);
    for (let i = 0; i < edge.length; i++) { unList[i] = i; unPos[i] = i; }
    /* the joints in buckets of one cell, so the cursor can ask what is near it
       without walking the whole ceiling every frame: a hand crossing a 96 px
       lattice touches a dozen cells, not nine thousand nodes */
    gstep = Math.max(48, P.cell);
    grid = new Map();
    for (let i = 0; i < node.length; i++) {
      const key = Math.floor(node[i][0] / gstep) + '|' + Math.floor(node[i][1] / gstep);
      let b = grid.get(key);
      if (!b) grid.set(key, b = []);
      b.push(i);
    }
    /* The rocks are the daylight floor and nothing else draws them: cutting
       them under the night key spends most of a second on a floor nobody is
       looking at, so the cut waits for the key that shows it. Daylight is the
       same ceiling read as a pavement, and it is cut from the family's *cut*
       view — every strap sawn to its two walls — tiled exactly the way the
       night net is tiled, because the two are one lattice in two readings. */
    /* Old daylight rock-cutting floor system disabled — light mode uses MASH_DAY */
    faces = []; faceBuck = null; zRad = 0;
    fnode = []; fedge = []; fedgeF = []; fbar = 0; fstraps = null;
    zNbr = null; zHue = null; zMix = 0; zPass = 0; zThin = 0;
    if (zctx) zctx.clearRect(0, 0, W, H);
    resetZell();
  }

  /* ── the shapes the ceiling encloses ────────────────────────────────── */
  /* A rock is one enclosed shape of the moucharabieh, and the shapes are found
     the way a cutter finds them. First every strap is split at every crossing,
     so the drawing becomes a planar graph; then walk the turns — at each joint,
     leave along the strap that sits next in the cyclic order of the one you
     arrived on — and every closed walk is one face. The walk wound the other way
     is the outside of the hero and is thrown out by its sign, which is the only
     thing the old build's area filter was standing in for, and the filter went
     on to delete the small shapes too: a deleted shape is an empty in the floor.
     What is left is then *cut*, which is the day floor's own question — the two
     faces separated by nothing but a ruler mark are one piece of stone, so they
     are unioned and their boundary re-walked. That is what makes the rocks the
     motifs themselves instead of halves of them, and it keeps the tiling exact:
     a union of shapes that already tile the plane tiles the plane. */
  function buildFaces() {
    faces = []; faceBuck = null; zRad = 0;
    /* the walls, not the drawing: see the tiling in buildGraph */
    const E = fedge.length;
    if (!E) return;
    /* ── the planar graph ─────────────────────────────────────────────────
       Every strap is split at every crossing: a node is a joint, an edge is the
       length between two joints, and the pixel key is what welds the two halves
       of a crossing into one point. Cut first and walk after, because the face
       walk needs a planar graph and the drawing is not one. */
    const planar = (items) => {
      const step = Math.max(48, P.cell);
      const buck = new Map();
      for (let e = 0; e < items.length; e++) {
        const s = items[e];
        const x0 = Math.floor(Math.min(s[0], s[2]) / step), x1 = Math.floor(Math.max(s[0], s[2]) / step);
        const y0 = Math.floor(Math.min(s[1], s[3]) / step), y1 = Math.floor(Math.max(s[1], s[3]) / step);
        for (let gy = y0; gy <= y1; gy++)
          for (let gx = x0; gx <= x1; gx++) {
            const k = gx + '|' + gy;
            let b = buck.get(k);
            if (!b) buck.set(k, b = []);
            b.push(e);
          }
      }
      const cutT = new Array(items.length).fill(null);
      const cross = (e, f) => {
        const A = items[e], B = items[f];
        const rx = A[2] - A[0], ry = A[3] - A[1], sx = B[2] - B[0], sy = B[3] - B[1];
        const den = rx * sy - ry * sx;
        if (Math.abs(den) < 1e-9) return;
        const qx = B[0] - A[0], qy = B[1] - A[1];
        const t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
        /* strictly inside both: a meeting at an endpoint is a joint the graph
           already has, and splitting there would double every vertex */
        if (t <= 1e-4 || t >= 1 - 1e-4 || u <= 1e-4 || u >= 1 - 1e-4) return;
        (cutT[e] || (cutT[e] = [])).push(t);
        (cutT[f] || (cutT[f] = [])).push(u);
      };
      buck.forEach(b => {
        for (let i = 0; i < b.length; i++)
          for (let j = i + 1; j < b.length; j++) cross(b[i], b[j]);
      });

      const pix = new Map(), pn = [], padj = [];
      const pat = (x, y) => {
        const k = Math.round(x * 4) + '|' + Math.round(y * 4);
        let i = pix.get(k);
        if (i === undefined) { i = pn.length; pix.set(k, i); pn.push([x, y]); padj.push([]); }
        return i;
      };
      /* Every planar segment keeps the family of the strap it was cut from,
         because the cut set is what the day floor asks for: the straps are the
         drawing, the construction lines are the ruler marks that made it.
         Where two strokes land on one pair of joints the pair is still one wall,
         and it is read from the ink: a ruler mark that lies exactly along a
         figure's own edge may not delete that edge, or the motif opens into its
         ground and the floor loses the shape the drawing was about. */
      const pe = [], pid = new Map(), peF = [];
      const addSeg = (i, j, fam) => {
        if (i === j) return;
        padj[i].push(j); padj[j].push(i);
        const a = i < j ? i : j, b = i < j ? j : i, key = a + '-' + b;
        let s = pid.get(key);
        if (s === undefined) { s = pe.length; pid.set(key, s); pe.push([a, b]); peF.push(fam); }
        else if (peF[s] === 1 && (fam | 0) !== 1) peF[s] = fam | 0;
      };
      for (let e = 0; e < items.length; e++) {
        const s = items[e];
        const vx = s[2] - s[0], vy = s[3] - s[1], fam = s[4] | 0;
        let ts = cutT[e];
        if (ts) {
          ts.sort((p, q) => p - q);
          const u = [0];
          for (let k = 0; k < ts.length; k++) if (ts[k] - u[u.length - 1] > 2e-3) u.push(ts[k]);
          u.push(1);
          ts = u;
        } else ts = TWO;
        for (let k = 0; k + 1 < ts.length; k++)
          addSeg(pat(s[0] + vx * ts[k], s[1] + vy * ts[k]),
            pat(s[0] + vx * ts[k + 1], s[1] + vy * ts[k + 1]), fam);
      }
      /* the cyclic order at each joint, and the doubled adjacency two collinear
         straps can leave behind — a parallel edge would walk as a face of its own */
      for (let i = 0; i < pn.length; i++) {
        const xi = pn[i][0], yi = pn[i][1], L = padj[i];
        if (L.length < 2) continue;
        L.sort((a, b) => Math.atan2(pn[a][1] - yi, pn[a][0] - xi) - Math.atan2(pn[b][1] - yi, pn[b][0] - xi));
        let w = 1;
        for (let k = 1; k < L.length; k++) if (L[k] !== L[k - 1]) L[w++] = L[k];
        L.length = w;
      }
      return {pn, padj, pe, pid, peF};
    };

    /* ── the ruling, measured from the ink ───────────────────────────────
       A plate is a measurement of a wall and a measurement has no exact
       angles. The kawkab web runs on six axes a third of a turn apart — measured
       over the traced strokes: −0.04°, 29.78°, 60.01° — and only seventy per
       cent of its ink lies within half a degree of one of them. Every other
       family is cut from its own ruling, which is square for some and slanted by
       two-tenths of a turn for others, so the axes are found here rather than
       named: an ink-weighted census of direction mod 180 in quarter-degree
       bins, its tallest bin taken as an axis, the bins around it retired, and
       the census repeated until what remains is under a per cent of the ink.
       A drawing whose ink will not gather into a handful of directions has no
       ruling to go back to and is left exactly as it was struck. */
    const ruling = (g) => {
      const NB = 720, BIN = Math.PI / NB;
      const h = new Float64Array(NB);
      let tot = 0;
      for (let s = 0; s < g.pe.length; s++) {
        const A = g.pn[g.pe[s][0]], B = g.pn[g.pe[s][1]];
        const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
        if (L < 1e-6) continue;
        let d = Math.atan2(dy, dx);
        if (d < 0) d += Math.PI;
        const k = Math.min(NB - 1, Math.floor(d / BIN));
        h[k] += L; tot += L;
      }
      if (tot < 1) return null;
      const WIN = 9, out = [], rem = Float64Array.from(h);
      for (let r = 0; r < 8; r++) {
        let mi = -1, mv = 0;
        for (let k = 0; k < NB; k++) if (rem[k] > mv) { mv = rem[k]; mi = k; }
        if (mi < 0 || mv < .01 * tot) break;
        let w = 0, cx = 0, cy = 0;
        for (let d = -WIN; d <= WIN; d++) {
          const k = (mi + d + NB) % NB, q = rem[k];
          if (!q) continue;
          const a = (k + .5) * BIN * 2;
          w += q; cx += Math.cos(a) * q; cy += Math.sin(a) * q;
        }
        out.push({a: (Math.atan2(cy, cx) / 2 + Math.PI) % Math.PI, ink: w / tot});
        for (let d = -WIN; d <= WIN; d++) rem[(mi + d + NB) % NB] = 0;
      }
      let cov = 0;
      /* Two peaks a few degrees apart are one axis the ink straddles, not two
         rulings: the census retires a window around each peak and a shoulder
         that outlives it comes back as a seventh axis four degrees from the
         sixth. A length trued to the wrong one of a pair is trued off the wall,
         so the axes are merged before they are handed on. */
      const MERGE = 5 * Math.PI / 180, kept = [];
      out.sort((a, b) => b.ink - a.ink);
      for (const o of out) {
        let p = null;
        for (const q of kept) {
          let e = o.a - q.a;
          if (e > Math.PI / 2) e -= Math.PI;
          else if (e < -Math.PI / 2) e += Math.PI;
          if (Math.abs(e) <= MERGE) { p = q; break; }
        }
        if (!p) { kept.push({a: o.a, ink: o.ink}); continue; }
        const x = Math.cos(2 * p.a) * p.ink + Math.cos(2 * o.a) * o.ink;
        const y = Math.sin(2 * p.a) * p.ink + Math.sin(2 * o.a) * o.ink;
        p.ink += o.ink;
        p.a = (Math.atan2(y, x) / 2 + Math.PI) % Math.PI;
      }
      for (const o of kept) cov += o.ink;
      return kept.length >= 2 && cov >= .7 ? kept : null;
    };

    /* ── back on it ──────────────────────────────────────────────────────
       The wobble is what makes the floor unreadable: a strap that should be one
       straight wall arrives as a stair, so every face is cut with forty
       corners and the shapes named from it are the stair and not the geometry.
       A plate is a *ruling*: short strokes laid end to end along a chisel line,
       and the wobble is in the measuring, not in the wall. So the strokes are
       gathered back into the lines they were laid on — two lengths that meet at
       a joint and go on within three degrees of the same direction are one line
       — and each line is fitted to its own ink and trued to the nearest axis of
       the census. A line nothing near it agrees with keeps its own direction:
       the ruling may be true without being one the census named.

       Then every joint is placed at the intersection of the lines it stands on,
       which is the least-squares answer to the pair (or the triple at a
       three-way) and leaves the net an exact line arrangement. The pieces the
       walk encloses are then the polygons of the plate — rosette, hexagon,
       rhombus, triangle — and not the stair the ink was measured with.

       A joint may not travel further than a twelfth of a cell to get there,
       which is the guard against two nearly parallel lines whose intersection is
       nowhere on the wall; such a joint is dropped onto its own line instead.
       And the net is cut again afterwards, because truing makes the near misses
       exact: a dash that stopped a hair short of a strap now lands on it, and a
       crossing that only grazed now crosses. */
    const trueOn = (g, ax) => {
      const RAD = Math.PI / 180, MAX = 12 * RAD, TOL = 3 * RAD;
      const N = g.pe.length, LIMIT = P.cell / 12;
      const pn = g.pn.map(p => [p[0], p[1]]);
      const p0 = pn.map(p => [p[0], p[1]]);
      const inc = g.pn.map(() => []);
      for (let s = 0; s < N; s++) {
        inc[g.pe[s][0]].push(s);
        inc[g.pe[s][1]].push(s);
      }
      /* the runs: lengths unioned across the joints that run straight through */
      const par = g.pe.map((_, s) => s);
      const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
      for (let i = 0; i < pn.length; i++) {
        const L = inc[i];
        if (L.length < 2) continue;
        const at = L.map(s => {
          const o = g.pe[s][0] === i ? g.pe[s][1] : g.pe[s][0];
          let a = Math.atan2(g.pn[o][1] - g.pn[i][1], g.pn[o][0] - g.pn[i][0]) % Math.PI;
          if (a < 0) a += Math.PI;
          return {s, a, f: g.peF[s] | 0};
        }).sort((p, q) => p.a - q.a);
        for (let k = 1; k < at.length; k++) {
          if (at[k].f !== at[k - 1].f) continue;
          if (at[k].a - at[k - 1].a > TOL) continue;
          const x = find(at[k].s), y = find(at[k - 1].s);
          if (x !== y) par[x] = y;
        }
        /* a line that runs through 0° and 180° is one line */
        if (at.length > 2 && at[0].f === at[at.length - 1].f &&
          at[0].a + Math.PI - at[at.length - 1].a <= TOL) {
          const x = find(at[0].s), y = find(at[at.length - 1].s);
          if (x !== y) par[x] = y;
        }
      }
      const run = new Map();
      for (let s = 0; s < N; s++) {
        const A = g.pn[g.pe[s][0]], B = g.pn[g.pe[s][1]];
        const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
        if (L < 1e-9) continue;
        const r = find(s);
        let o = run.get(r);
        if (!o) run.set(r, o = {w: 0, cx: 0, cy: 0});
        const a2 = Math.atan2(dy, dx) * 2;
        o.w += L; o.cx += Math.cos(a2) * L; o.cy += Math.sin(a2) * L;
      }
      let one = 0, snap = 0;
      for (const o of run.values()) {
        let a = Math.atan2(o.cy, o.cx) / 2;
        if (a < 0) a += Math.PI;
        let dev = null;
        for (let k = 0; k < ax.length; k++) {
          let e = a - ax[k].a;
          if (e > Math.PI / 2) e -= Math.PI;
          else if (e < -Math.PI / 2) e += Math.PI;
          if (dev === null || Math.abs(e) < Math.abs(dev)) dev = e;
        }
        if (dev !== null && Math.abs(dev) <= MAX) { a -= dev; snap++; }
        o.n = 0;
        o.a = a; o.nx = -Math.sin(a); o.ny = Math.cos(a); o.ls = 0; o.lc = 0;
      }
      for (let s = 0; s < N; s++) {
        const o = run.get(find(s));
        if (o) o.n++;
      }
      for (const o of run.values()) if (o.n === 1) one++;
      for (let s = 0; s < N; s++) {
        const o = run.get(find(s));
        if (!o) continue;
        const A = g.pn[g.pe[s][0]], B = g.pn[g.pe[s][1]];
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        o.ls += L;
        o.lc += L * (o.nx * (A[0] + B[0]) * .5 + o.ny * (A[1] + B[1]) * .5);
      }
      for (const o of run.values()) o.c = o.ls ? o.lc / o.ls : 0;
      /* the joints, at the meeting of the lines they belong to */
      for (let i = 0; i < pn.length; i++) {
        if (!inc[i].length) continue;
        const ls = [];
        for (const s of inc[i]) {
          const o = run.get(find(s));
          if (o && ls.indexOf(o) < 0) ls.push(o);
        }
        const O = p0[i];
        let x = pn[i][0], y = pn[i][1];
        if (ls.length === 1) {
          const o = ls[0], e = o.nx * x + o.ny * y - o.c;
          x -= e * o.nx; y -= e * o.ny;
        } else if (ls.length > 1) {
          let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
          for (const o of ls) {
            a11 += o.nx * o.nx; a12 += o.nx * o.ny; a22 += o.ny * o.ny;
            b1 += o.nx * o.c; b2 += o.ny * o.c;
          }
          const det = a11 * a22 - a12 * a12;
          const X = (b1 * a22 - b2 * a12) / det, Y = (a11 * b2 - a12 * b1) / det;
          if (Math.abs(det) > 1e-6 && Math.hypot(X - O[0], Y - O[1]) < LIMIT) {
            x = X; y = Y;
          } else {
            const o = ls[0], e = o.nx * x + o.ny * y - o.c;
            x -= e * o.nx; y -= e * o.ny;
          }
        }
        if (Math.hypot(x - O[0], y - O[1]) > LIMIT) { x = O[0]; y = O[1]; }
        pn[i][0] = x; pn[i][1] = y;
      }
      /* how true the jointing came out, asked of the finished net: a length
         stands off its own line by `n·p − c` at each end, and that residual is
         the wobble the cut will still be wearing */
      let off = 0, offN = 0;
      for (let s = 0; s < N; s++) {
        const o = run.get(find(s));
        if (!o) continue;
        const A = pn[g.pe[s][0]], B = pn[g.pe[s][1]];
        off += Math.max(Math.abs(o.nx * A[0] + o.ny * A[1] - o.c),
          Math.abs(o.nx * B[0] + o.ny * B[1] - o.c));
        offN++;
      }
      ruleOff = offN ? +(off / offN).toFixed(3) : 0;
      ruleRun = run.size; ruleEdge = N; ruleOne = one; ruleSnap = snap;
      const items = new Array(N);
      for (let s = 0; s < N; s++) {
        const A = pn[g.pe[s][0]], B = pn[g.pe[s][1]];
        items[s] = [A[0], A[1], B[0], B[1], g.peF[s] | 0];
      }
      return planar(items);
    };

    /* ── the seams that are not joints ───────────────────────────────────
       A split is a construction mark, not a corner. Once the ruling is true the
       lengths that run dead straight through a two-way joint are one wall, and
       they are joined here because the sets are read off the *corners* of a
       piece: a ten-pointed star left in eleven lengths of strap counts as an
       eleven-gon, and nothing about it says rosette. */
    const weld = (g) => {
      const inc = g.pn.map(() => []);
      for (let s = 0; s < g.pe.length; s++) {
        inc[g.pe[s][0]].push(s);
        inc[g.pe[s][1]].push(s);
      }
      const DOT = -Math.cos(2 * Math.PI / 180);
      const thru = new Uint8Array(g.pn.length);
      for (let i = 0; i < g.pn.length; i++) {
        if (inc[i].length !== 2) continue;
        const a = inc[i][0], b = inc[i][1];
        if (g.peF[a] !== g.peF[b]) continue;
        const u = [];
        for (const s of [a, b]) {
          const o = g.pe[s][0] === i ? g.pe[s][1] : g.pe[s][0];
          const dx = g.pn[o][0] - g.pn[i][0], dy = g.pn[o][1] - g.pn[i][1];
          const L = Math.hypot(dx, dy);
          if (L < 1e-9) { u.length = 0; break; }
          u.push([dx / L, dy / L]);
        }
        if (u.length < 2) continue;
        /* two lengths leaving one joint in opposite directions are the same
           wall seen twice, so the joint between them is a mark, not a corner.
           Opposite is a dot of minus one: the joint is passed through only
           when the two bearings fall *within* the tolerance of it, and the
           test is the other way round if a twelve-ray star is to keep its
           points — every angle of the rose is short of a straight, so a
           greater-than here welds the whole flower into two chords. */
        if (u[0][0] * u[1][0] + u[0][1] * u[1][1] < DOT) thru[i] = 1;
      }
      const par = g.pe.map((_, s) => s);
      const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
      for (let i = 0; i < thru.length; i++) {
        if (!thru[i]) continue;
        const a = find(inc[i][0]), b = find(inc[i][1]);
        if (a !== b) par[a] = b;
      }
      /* A chain may become one length only if it is one. Its joints were
         judged straight two at a time, within two degrees, and forty of those
         can wander a quarter of a cell between the ends: the merged edge would
         then be a chord drawn across a bend, the walk would close faces over
         it, and the plate's shapes would be replaced by long jumps — a rock
         whose boundary flies the width of the screen is not a rock. So every
         chain is measured against its own end-to-end line and cut at the joint
         that stands furthest off it, and each half asked again, until the
         length handed on is straight to within a hair of the cell. */
      const DEV = P.cell * .006;
      const chains = new Map();
      for (let s = 0; s < g.pe.length; s++) {
        const r = find(s);
        let c = chains.get(r);
        if (!c) chains.set(r, c = {e: [], fam: g.peF[s] | 0});
        c.e.push(s);
      }
      const must = new Uint8Array(g.pn.length);
      const parts = [];
      const cut = (path, fam) => {
        const A = g.pn[path[0]], B = g.pn[path[path.length - 1]];
        const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
        let wi = -1, wd = DEV;
        for (let k = 1; k < path.length - 1; k++) {
          const Q = g.pn[path[k]];
          const d = L > 1e-9
            ? Math.abs((Q[0] - A[0]) * dy - (Q[1] - A[1]) * dx) / L
            : Math.hypot(Q[0] - A[0], Q[1] - A[1]);
          if (d > wd) { wd = d; wi = k; }
        }
        if (wi < 0) { parts.push([path[0], path[path.length - 1], fam]); return; }
        must[path[wi]] = 1;
        cut(path.slice(0, wi + 1), fam);
        cut(path.slice(wi), fam);
      };
      for (const c of chains.values()) {
        const mine = new Map();
        for (const s of c.e)
          for (const i of g.pe[s]) {
            let L = mine.get(i);
            if (!L) mine.set(i, L = []);
            L.push(s);
          }
        /* the ends are the joints the chain did not run straight through */
        let a = -1;
        mine.forEach((L, i) => { if (a < 0 && !thru[i]) a = i; });
        if (a < 0) {
          /* a ring whose every joint is a pass-through: a closed loop with no
             end to start from, kept exactly as traced rather than welded out */
          for (const s of c.e) {
            must[g.pe[s][0]] = must[g.pe[s][1]] = 1;
            parts.push([g.pe[s][0], g.pe[s][1], c.fam]);
          }
          continue;
        }
        const path = [a];
        let cur = a, used = -1;
        for (;;) {
          let nx = -1, ne = -1;
          for (const s of mine.get(cur)) if (s !== used) {
            nx = g.pe[s][0] === cur ? g.pe[s][1] : g.pe[s][0]; ne = s; break;
          }
          if (nx < 0) break;
          used = ne; cur = nx; path.push(cur);
          if (!thru[cur] || path.length > c.e.length + 1) break;
        }
        if (path.length > 1) cut(path, c.fam);
      }
      const pn = [], padj = [], pe = [], pid = new Map(), peF = [];
      const keep = new Int32Array(g.pn.length).fill(-1);
      for (let i = 0; i < g.pn.length; i++) {
        if ((thru[i] && !must[i]) || !inc[i].length) continue;
        keep[i] = pn.length;
        pn.push(g.pn[i]);
        padj.push([]);
      }
      for (const q of parts) {
        const i = keep[q[0]], j = keep[q[1]];
        if (i < 0 || j < 0 || i === j) continue;
        const A = g.pn[q[0]], B = g.pn[q[1]];
        if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 1e-6) continue;
        padj[i].push(j); padj[j].push(i);
        const lo = i < j ? i : j, hi = i < j ? j : i, key = lo + '-' + hi;
        const had = pid.get(key);
        if (had !== undefined) {
          if (peF[had] === 1 && (q[2] | 0) !== 1) peF[had] = q[2] | 0;
          continue;
        }
        pid.set(key, pe.length);
        pe.push([lo, hi]);
        peF.push(q[2]);
      }
      for (let i = 0; i < pn.length; i++) {
        const xi = pn[i][0], yi = pn[i][1], L = padj[i];
        if (L.length < 2) continue;
        L.sort((a, b) => Math.atan2(pn[a][1] - yi, pn[a][0] - xi) - Math.atan2(pn[b][1] - yi, pn[b][0] - xi));
        let w = 1;
        for (let k = 1; k < L.length; k++) if (L[k] !== L[k - 1]) L[w++] = L[k];
        L.length = w;
      }
      return {pn, padj, pe, pid, peF};
    };

    let G = planar(fedge.map((s, e) => {
      const A = fnode[s[0]], B = fnode[s[1]];
      return [A[0], A[1], B[0], B[1], fedgeF[e] | 0];
    }));
    const ax = ruling(G);
    ruleOff = 0; ruleRun = 0;
    ruleAx = ax ? ax.map(o => +(o.a * 180 / Math.PI).toFixed(2)) : [];
    ruleN = ax ? ax.length : 0;
    if (ax) G = weld(trueOn(G, ax));
    else G = weld(G);
    let pn = G.pn, padj = G.padj, pe = G.pe, pid = G.pid, peF = G.peF;
    const half = (a, b) => {
      const lo = a < b ? a : b;
      return 2 * pid.get(lo + '-' + (a < b ? b : a)) + (a === lo ? 0 : 1);
    };
    /* ── the walks ────────────────────────────────────────────────────── */
    /* The walk is a permutation on the half-edges — the next edge at a joint is a
       function of the half-edge you came in on, so the orbit of a half-edge is a
       cycle that always comes back to itself. That has one consequence worth
       dying on: a face may not be marked as walked until it is known to be one.
       The first build marked as it went, so a walk that gave up — the ring of the
       whole drawing, the run that met a joint it could not turn at — left its
       consumed half-edges behind, and the face on the far side of each of those
       walls then met a used edge on its first step and gave up in turn. One open
       boundary ate the floor inwards from the outside, which is the shape of the
       complaint: not a wrong pattern but a missing one, and the pieces that
       survived were the ones far from the edge. */
    const used = new Uint8Array(pe.length * 2);
    const wf = [];
    /*__DBG__*/ let dbgFail = 0, dbgLost = 0, dbgBig = 0;
    for (let s = 0; s < pe.length; s++)
      for (let d = 0; d < 2; d++) {
        const h0 = 2 * s + d;
        if (used[h0]) continue;
        const v = [], hs = [];
        let h = h0, ok = true;
        for (;;) {
          const id = h >> 1, a = pe[id][h & 1], b = pe[id][1 - (h & 1)];
          v.push(a); hs.push(h);
          const L = padj[b], k = L.indexOf(a);
          if (k < 0 || hs.length > 40000) { ok = false; break; }
          h = half(b, L[(k + 1) % L.length]);
          if (h === h0) break;
          if (used[h]) { ok = false; break; }
        }
        for (let q = 0; q < hs.length; q++) used[hs[q]] = 1;
        /*__DBG__*/ if (!ok) { dbgFail++; dbgLost += hs.length; if (hs.length > dbgBig) dbgBig = hs.length; }
        if (!ok || v.length < 3) continue;
        let A2 = 0;
        for (let k = 0; k < v.length; k++) {
          const p0 = pn[v[k]], p1 = pn[v[(k + 1) % v.length]];
          A2 += p0[0] * p1[1] - p1[0] * p0[1];
        }
        if (Math.abs(A2) < 2) continue;
        wf.push({v: v, h: hs, a: A2 / 2});
      }
    /*__DBG__*/ if (typeof DBG !== 'undefined') DBG.walk = {
      wf: wf.length, fail: dbgFail, lost: dbgLost, big: dbgBig,
      euler: pe.length - pn.length + 2};
    /* A bounded shape and the outside of the drawing are the two orientations of
       the same walk, so the outside goes by its sign. The old build threw it out
       with an area filter — and the filter also threw out every shape smaller
       than a fingernail, which is the emptiness in the floor: a deleted sliver
       is a hole the mortar never fills. Now nothing is deleted for being small. */
    let c0 = 0, c1 = 0, m0 = 0, m1 = 0;
    for (const w of wf)
      if (w.a > 0) { c1++; if (w.a > m1) m1 = w.a; }
      else { c0++; if (-w.a > m0) m0 = -w.a; }
    const outer = c0 === c1 ? (m0 > m1 ? 0 : 1) : (c0 < c1 ? 0 : 1);
    const keep = [];
    for (let i = 0; i < wf.length; i++) if ((wf[i].a > 0 ? 1 : 0) !== outer) keep.push(i);
    /* ── the cut ────────────────────────────────────────────────────────── */
    /* Two shapes with only a wall between them that the cutter did not chisel
       are one shape. The union is taken on the dual graph — walk the boundary of
       each group and cancel every segment the group owns on both sides — so the
       merged rock is the real motif, whole, with the lines it fused gone from its
       outline and still present in the printed lattice above it.

       Which lines are walls is the whole of the choice, and the three answers
       are three different questions. `web` cuts every line the drawing has.
       `motif` cuts the drawing but not the ruler that made it — family 1 is the
       construction. `bold` cuts only the short ties, so a star and the ties into
       its neighbours become one piece and the long strapwork stays a cut.

       But neither the family nor the length can bound what it fuses: single
       linkage through a periodic web always wins in the end, and the background
       collects itself into one rock the size of the room — measured, the plain
       length rule gave one face of 528 vertices covering 125% of the hero. So
       the union carries a rule the setter carries: a piece stops at the size of
       the motif it is made from. The cap is the pattern's own period, and a
       merge that would take a group across it is refused, which makes the cut
       line where the piece ends whether or not the drawing drew it there. */
    const par = new Int32Array(keep.length);
    for (let k = 0; k < keep.length; k++) par[k] = k;
    const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    const halfFace = new Int32Array(pe.length * 2).fill(-1);
    for (let k = 0; k < keep.length; k++) for (const h of wf[keep[k]].h) halfFace[h] = k;
    /* the line a motif is built from runs about half a cell; the tie that joins
       one motif to the next runs a third of it. So a little under half the cell
       is the seam between the two, and cutting there leaves the star whole and
       fuses only what reaches out of it. Measured on the khatam at its own cell:
       584 pieces, the median one four-tenths of a cell square against the
       motif's one-ninth, the largest a quarter of one per cent of the hero. */
    const lens = new Float64Array(pe.length);
    for (let s = 0; s < pe.length; s++) {
      const A = pn[pe[s][0]], B = pn[pe[s][1]];
      lens[s] = Math.hypot(B[0] - A[0], B[1] - A[1]);
    }
    /* the cut view of the family: the same period as the drawing, plus `bar`, the
       width a strap was sawn into — zero for a family that already drew outlines,
       and the yardstick every measurement below is taken against when it is not */
    const u2 = PATTERNS.byId(P.pattern).cut(P.cell);
    const BAR = fbar, STRAP = BAR > 0;
    const BOLD_MIN = P.cell * .42;
    /* A family that names its figures is filled by the naming, whether it drew
       them as outlines or as walls. The girih web draws one star per lattice
       point and the void closes itself; every wall of every piece is the same
       strap, so the shares of family 0 and family 2 answer nothing and the
       carriage would call both tiles chips. The triple weave fails the reading
       in the other direction: three families of fat bands leave no void a
       finger wide, so every stone sits within half a bar of a ruling and the
       ink-question answers *yes* for the whole panel — one glaze, no ground.
       The drawing's own word is the evidence in both cases: `motifs` is the
       centre of every figure it laid in one cell, and the piece whose centre
       folds back onto one of them is the figure. That is a fact about which
       polygon was drawn, never a guess from how big or how notched it looks.

       It is asked here rather than where the colour is laid because the chisel
       has to be told the same thing: a twelve-ray star is thin at its twelve
       points by the shape of it, and a rule that swallows what a hand cannot
       hold will eat a figure before it eats a gap. */
    const MOT = u2.motifs && u2.motifs.length
      ? u2.motifs.map(([mx, my, mr]) => [((mx % u2.w) + u2.w) % u2.w,
        ((my % u2.h) + u2.h) % u2.h, mr || 0])
      : null;
    const isFig = MOT && ((x, y) => {
      const qx = ((x % u2.w) + u2.w) % u2.w, qy = ((y % u2.h) + u2.h) % u2.h;
      /* A family that draws its figure as an outline is asked about that outline.
         A disc cannot tell a twelve-ray star from the ground between its rays:
         the fence stands at .341 C in the notch and .418 C at the tip, so a
         reach wide enough for the tip swallows every sliver the flower leaves
         between two petals — and those slivers, once coloured as figure, fuse
         outward through the no-reflex guard and eat the whole field ring. The
         drawn edge is the evidence; the radius was only ever a stand-in. */
      const FP = u2.figurePoly;
      for (const [mx, my, mr] of MOT) {
        let dx = qx - mx, dy = qy - my;
        if (dx > u2.w / 2) dx -= u2.w; else if (dx < -u2.w / 2) dx += u2.w;
        if (dy > u2.h / 2) dy -= u2.h; else if (dy < -u2.h / 2) dy += u2.h;
        if (FP) {
          let inPoly = false;
          for (let a = 0, b = FP.length - 1; a < FP.length; b = a++) {
            const [ax, ay] = FP[a], [bx, by] = FP[b];
            if ((ay > dy) !== (by > dy) &&
              dx < (bx - ax) * (dy - ay) / (by - ay) + ax) inPoly = !inPoly;
          }
          if (inPoly) return true;
        } else if (mr ? Math.hypot(dx, dy) < mr
          : Math.abs(dx) < u2.w * .02 && Math.abs(dy) < u2.h * .02) return true;
        /* a motif that states no reach is a figure laid *at* a point — a
           crossing, so no stone's own middle ever falls in the box */
      }
      return false;
    });
    const FIGNAME = MOT ? (u2.figure || null) : null;
    /* How a rosette is named: not by measuring a piece for a likeness of a star,
       and not by a border the cutter invents, but by the drawing itself. Where
       two dashes of one strap stop short of each other and nothing lies over the
       space, the web has opened its mouth; barify records the middle of every
       such gap, with the line and the direction it belongs to. A motif is where
       the drawing fell silent from more than one way at once — one long dash
       crossing a field leaves a gap too, but a gap it stops in alone is the saw
       passing, not the web closing round a figure. So the floor stamps the
       mouths the way it stamps the ink, one cell beyond every edge, and asks
       which piece of ground each mouth fell in and how many directions spoke
       there. */
    const MTH = STRAP && u2.mouths && u2.mouths.length ? (() => {
      const gs = Math.max(12, P.cell * .25), buck = new Map();
      for (let oy = -1; oy * u2.h < H + u2.h; oy++)
        for (let ox = -1; ox * u2.w < W + u2.w; ox++)
          for (const m of u2.mouths) {
            const x = m[0] + ox * u2.w, y = m[1] + oy * u2.h;
            const kk = Math.floor(x / gs) + ',' + Math.floor(y / gs);
            let list = buck.get(kk);
            if (!list) buck.set(kk, list = []);
            list.push(x, y, Math.round(Math.atan2(m[5], m[4]) * 180 / Math.PI));
          }
      return {buck: buck, gs: gs};
    })() : null;
    const wall = s => {
      /* A sawn bar has no ruler marks left in it. Every line the cut view carries
         is the wall of a bar, of a joint, or of the ground, so fusing any of them
         would weld the strapwork back into the centre-line it was cut from — and
         the three cut choices, which are three answers about *which lines of a
         drawing are chiselled*, have nothing left to ask. */
      if (STRAP) return true;
      if (P.cut === 'web') return true;
      if (P.cut === 'motif') return (peF[s] | 0) !== 1;
      return lens[s] >= BOLD_MIN;
    };
    /* the footprint of every face, so a group's can be carried up the tree */
    /*__DBG__*/ if (typeof DBG !== 'undefined' && u2.figurePoly && MOT && !DBG.leak) {
      /* every line the floor is willing to fuse, asked of the flower: does it run
         from inside the drawn outline to outside it? One such edge is a gap in the
         fence, and through one gap the whole rosette drains into its ground. */
      const FP = u2.figurePoly, W = u2.w, H = u2.h;
      const inp = (x, y) => {
        let v = false;
        for (let a = 0, b = FP.length - 1; a < FP.length; b = a++) {
          const ax = FP[a][0], ay = FP[a][1], bx = FP[b][0], by = FP[b][1];
          if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) v = !v;
        }
        return v;
      };
      const side = (x, y) => {
        let best = null, bd = 1e18;
        for (const [mx, my] of MOT)
          for (let j = -2; j <= 2; j++)
            for (let i = -2; i <= 2; i++) {
              const q = Math.hypot(x - mx - i * W, y - my - j * H);
              if (q < bd) { bd = q; best = [x - mx - i * W, y - my - j * H]; }
            }
        return inp(best[0], best[1]);
      };
      /* how far a point stands from the drawn outline, so a stroke that merely
         lies *on* the fence — where a quarter-pixel puts one end in and the other
         out — is not mistaken for a gap the saw left in it */
      const off = (x, y) => {
        let best = null, bd = 1e18;
        for (const [mx, my] of MOT)
          for (let j = -2; j <= 2; j++)
            for (let i = -2; i <= 2; i++) {
              const px = x - mx - i * W, py = y - my - j * H;
              const q = Math.hypot(px, py);
              if (q < bd) { bd = q; best = [px, py]; }
            }
        let d = 1e18;
        for (let a = 0; a < FP.length; a++) {
          const A = FP[a], B = FP[(a + 1) % FP.length];
          const vx = B[0] - A[0], vy = B[1] - A[1], L2 = vx * vx + vy * vy;
          let t = L2 ? ((best[0] - A[0]) * vx + (best[1] - A[1]) * vy) / L2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          d = Math.min(d, Math.hypot(best[0] - A[0] - t * vx, best[1] - A[1] - t * vy));
        }
        return d;
      };
      const at = [];
      let n = 0, deep = 0, onWall = 0, onFuse = 0;
      for (let s = 0; s < pe.length; s++) {
        const A = pn[pe[s][0]], B = pn[pe[s][1]];
        /* an edge lies on the fence when both its ends do */
        if (off(A[0], A[1]) < 1.5 && off(B[0], B[1]) < 1.5) {
          const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
          if (wall(s)) onWall += L; else onFuse += L;
        }
        if (wall(s)) continue;
        if (side(A[0], A[1]) !== side(B[0], B[1])) {
          n++;
          const dA = off(A[0], A[1]), dB = off(B[0], B[1]);
          if (dA > 2 && dB > 2) {
            deep++;
            if (at.length < 10) at.push([Math.round(A[0] % W), Math.round(A[1] % H),
              Math.round(B[0] % W), Math.round(B[1] % H),
              Math.round(Math.hypot(B[0] - A[0], B[1] - A[1])),
              Math.round(dA), Math.round(dB)]);
          }
        }
      }
      DBG.leak = {n, deep, at, onWall: Math.round(onWall), onFuse: Math.round(onFuse),
        pe: pe.length,
        fused: pe.reduce((a, _e, s) => a + (wall(s) ? 0 : 1), 0),
        /* and the fence asked as a cycle about one centre of the floor's own
           stamping: is every chord chiselled, fused, or bare? */
        cov: (() => {
          /* the stamp starts one cell outside the panel, so a rosette centre of
             the floor's own lattice sits at exactly (w, h) — no fit needed */
          const AX = u2.w, AY = u2.h;
          const o = [];
          for (let k = 0; k < FP.length; k++) {
            const P = FP[k], Q = FP[(k + 1) % FP.length];
            let w = 0, f = 0, miss = 0;
            for (let q = 1; q < 12; q++) {
              const t = q / 12;
              const x = AX + P[0] + (Q[0] - P[0]) * t,
                y = AY + P[1] + (Q[1] - P[1]) * t;
              let best = 2.2, hit = -1;
              for (let s = 0; s < pe.length; s++) {
                const Ea = pn[pe[s][0]], Eb = pn[pe[s][1]];
                const vx = Eb[0] - Ea[0], vy = Eb[1] - Ea[1], L2 = vx * vx + vy * vy;
                let u = L2 ? ((x - Ea[0]) * vx + (y - Ea[1]) * vy) / L2 : 0;
                u = u < 0 ? 0 : u > 1 ? 1 : u;
                const d = Math.hypot(x - Ea[0] - u * vx, y - Ea[1] - u * vy);
                if (d < best) { best = d; hit = wall(s) ? 1 : 0; }
              }
              if (hit === 1) w++; else if (hit === 0) f++; else miss++;
            }
            o.push([k, w, f, miss]);
          }
          return o;
        })()};
    }
    const bx0 = new Float64Array(keep.length), by0 = bx0.slice(), bx1 = bx0.slice(), by1 = bx0.slice();
    const gsz = new Int32Array(keep.length).fill(1);
    for (let k = 0; k < keep.length; k++) {
      const vs = wf[keep[k]].v;
      let X0 = 1e18, Y0 = 1e18, X1 = -1e18, Y1 = -1e18;
      for (let q = 0; q < vs.length; q++) {
        const p = pn[vs[q]];
        if (p[0] < X0) X0 = p[0]; if (p[0] > X1) X1 = p[0];
        if (p[1] < Y0) Y0 = p[1]; if (p[1] > Y1) Y1 = p[1];
      }
      bx0[k] = X0; by0[k] = Y0; bx1[k] = X1; by1[k] = Y1;
    }
    const CAP = Math.hypot(u2.w, u2.h);
    for (let s = 0; s < pe.length; s++) {
      if (wall(s)) continue;
      const A = halfFace[2 * s], B = halfFace[2 * s + 1];
      if (A < 0 || B < 0 || A === B) continue;
      const ra = find(A), rb = find(B);
      if (ra === rb) continue;
      const X0 = Math.min(bx0[ra], bx0[rb]), X1 = Math.max(bx1[ra], bx1[rb]);
      const Y0 = Math.min(by0[ra], by0[rb]), Y1 = Math.max(by1[ra], by1[rb]);
      if (Math.hypot(X1 - X0, Y1 - Y0) > CAP) continue;
      const big = gsz[ra] >= gsz[rb] ? ra : rb, small = big === ra ? rb : ra;
      par[small] = big;
      gsz[big] += gsz[small];
      bx0[big] = X0; by0[big] = Y0; bx1[big] = X1; by1[big] = Y1;
    }
    /*__DBG__*/ if (typeof DBG !== 'undefined' && !DBG.hist) {
      /* is the ground fine because the plate is fine? the ink measured by its
         own length, and the faces by their own area, before any fusing */
      const LB = [0, 0, 0, 0, 0, 0], AB = [0, 0, 0, 0, 0, 0];
      for (let s = 0; s < pe.length; s++) {
        const L = lens[s];
        LB[L < 5 ? 0 : L < 15 ? 1 : L < 30 ? 2 : L < 67 ? 3 : L < 120 ? 4 : 5]++;
      }
      for (let k = 0; k < keep.length; k++) {
        const A = Math.abs(wf[keep[k]].a);
        AB[A < 50 ? 0 : A < 200 ? 1 : A < 800 ? 2 : A < 2816 ? 3 : A < 11340 ? 4 : 5]++;
      }
      DBG.hist = {len: LB, area: AB, cell: +(u2.w * u2.h).toFixed(0)};
    }
    /*__DBG__*/ if (typeof DBG !== 'undefined' && u2.figurePoly && MOT && !DBG.cap) {
      /* which faces stand inside the drawn flower, and which seam carried a merge
         across the fence — the endpoints cannot answer that, because an edge
         lying *along* the fence has both ends on it */
      const FC = new Int8Array(keep.length);
      let nin = 0;
      for (let k = 0; k < keep.length; k++) {
        const vs = wf[keep[k]].v;
        let X = 0, Y = 0;
        for (let q = 0; q < vs.length; q++) { X += pn[vs[q]][0]; Y += pn[vs[q]][1]; }
        FC[k] = isFig(X / vs.length, Y / vs.length) ? 1 : 0;
        nin += FC[k];
      }
      const roots = new Map();
      for (let k = 0; k < keep.length; k++) {
        const r = find(k);
        let o = roots.get(r);
        if (!o) roots.set(r, o = [0, 0]);
        o[FC[k]]++;
      }
      let straddle = 0;
      roots.forEach(o => { if (o[0] && o[1]) straddle++; });
      let cross = 0;
      const at = [];
      /* how far a point stands from the drawn fence about its own centre */
      const offE = (x, y) => {
        let bd = 1e18, best = null;
        for (const [mx, my] of MOT)
          for (let j = -2; j <= 2; j++)
            for (let i = -2; i <= 2; i++) {
              const px = x - mx - i * u2.w, py = y - my - j * u2.h;
              const q = px * px + py * py;
              if (q < bd) { bd = q; best = [px, py]; }
            }
        const FP2 = u2.figurePoly;
        let d = 1e18;
        for (let a = 0; a < FP2.length; a++) {
          const A = FP2[a], B = FP2[(a + 1) % FP2.length];
          const vx = B[0] - A[0], vy = B[1] - A[1], L2 = vx * vx + vy * vy;
          let t = L2 ? ((best[0] - A[0]) * vx + (best[1] - A[1]) * vy) / L2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          d = Math.min(d, Math.hypot(best[0] - A[0] - t * vx, best[1] - A[1] - t * vy));
        }
        return d;
      };
      let along = 0, gap = 0;
      for (let s = 0; s < pe.length; s++) {
        if (wall(s)) continue;
        const A = halfFace[2 * s], B = halfFace[2 * s + 1];
        if (A < 0 || B < 0 || FC[A] === FC[B]) continue;
        cross++;
        const Pa = pn[pe[s][0]], Pb = pn[pe[s][1]];
        const oa = offE(Pa[0], Pa[1]), ob = offE(Pb[0], Pb[1]);
        if (oa < 1.5 && ob < 1.5) along++; else gap++;
        if (at.length < 8) {
          at.push([Math.round(Pa[0]), Math.round(Pa[1]), Math.round(Pb[0]),
            Math.round(Pb[1]), peF[s] | 0, Math.round(lens[s]),
            Math.round(wf[keep[A]].a), Math.round(wf[keep[B]].a),
            +oa.toFixed(2), +ob.toFixed(2)]);
        }
      }
      DBG.cap = {faces: keep.length, nin, nout: keep.length - nin,
        groups: roots.size, straddle, cross, along, gap, at};
    }
    const ringA = vs => {
      let A2 = 0;
      for (let k = 0; k < vs.length; k++) {
        const p0 = pn[vs[k]], p1 = pn[vs[(k + 1) % vs.length]];
        A2 += p0[0] * p1[1] - p1[0] * p0[1];
      }
      return A2 / 2;
    };
    /* No piece of zellij is smaller than the hand that cut it.
       The web leaves grit behind — the sliver between two straps, the shard a
       guide line dropped off a motif, the fingernail at a crossing where four
       walls nearly meet — and a floor of it reads as sand, not stone. That grit
       is what the last build showed and what was called a weird shape: not
       because the geometry was wrong, but because a piece you could not pick up
       is not a piece.
       So a rock under the stone floor is fused into the neighbour across the
       longest wall it shares, and the fusion repeats until every piece left
       could have been cut and laid. Longest wall, not first neighbour, because
       the piece a sliver becomes part of should be the one it actually borders,
       and the joint it gives up has to be long enough to disappear into. */
    const STONE = stoneFloor(P.cell, P.cut, STRAP);
    /*__DBG__*/ if (typeof DBG !== 'undefined') DBG.floor = {pe: pe.length,
      f0: peF.reduce((a, f) => (a[f | 0] = (a[f | 0] | 0) + 1, a), {}),
      wall: pe.reduce((a, s, i) => (a[wall(i) ? 'w' : 'f']++, a), {w: 0, f: 0}),
      pn: pn.length, stone: +STONE.toFixed(0)};
    /*__DBG__*/ if (typeof DBG !== 'undefined' && u2.motifs && u2.motifs.length) {
      const ms = u2.motifs.map(m => [m[0], m[1], m[2] || u2.w * .3]);
      const hist = {};
      for (let s = 0; s < pe.length; s++) {
        const A = pn[pe[s][0]], B = pn[pe[s][1]];
        const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
        let d = 1e18;
        for (const [cx, cy] of ms)
          for (let j = -1; j <= 1; j++)
            for (let i = -1; i <= 1; i++) {
              const q = Math.hypot(mx - cx - i * u2.w, my - cy - j * u2.h);
              if (q < d) d = q;
            }
        const k = (d / ms[0][2]).toFixed(1);
        (hist[k] || (hist[k] = [0, 0, 0]))[peF[s] | 0]++;
      }
      DBG.band = hist;
      /* the ring itself, asked as a cycle: an edge belongs when both its joints
         sit on the fence band of one centre. A closed twelve-ray star gives every
         joint degree two; a degree of one is a link the graph never drew. */
      const inBand = (x, y) => {
        for (const [cx, cy, mr] of ms)
          for (let j = -1; j <= 1; j++)
            for (let i = -1; i <= 1; i++) {
              const q = Math.hypot(x - cx - i * u2.w, y - cy - j * u2.h) / mr;
              if (q > .76 && q < 1.08) return true;
            }
        return false;
      };
      const deg = {};
      let rn = 0, rf = 0;
      for (let s = 0; s < pe.length; s++) {
        const A = pn[pe[s][0]], B = pn[pe[s][1]];
        if (!inBand(A[0], A[1]) || !inBand(B[0], B[1])) continue;
        rn++;
        if (peF[s] | 0) rf++;
        for (const q of pe[s]) deg[q] = (deg[q] | 0) + 1;
      }
      const dh = {};
      for (const k in deg) { const v = deg[k]; dh[v] = (dh[v] | 0) + 1; }
      DBG.ring = {n: rn, fused: rf, joints: Object.keys(deg).length, deg: dh};
      /* The question the whole diagnosis turns on, asked of the floor's own
         graph: is there a chiselled wall along every step of the flower's own
         outline? The fence is rebuilt from the family's measure — twelve rays,
         a notch at .341 C and a tip between them at .418 C — and each of its
         twenty-four chords is walked. A step with no wall near it is a hole the
         ground pours through, and the rosette is gone however well the drawing
         meant the ring. */
      const gs2 = 16, bk2 = new Map();
      for (let s = 0; s < pe.length; s++) {
        if (!wall(s)) continue;
        const A = pn[pe[s][0]], B = pn[pe[s][1]];
        const k0 = Math.floor(Math.min(A[0], B[0]) / gs2), k1 = Math.floor(Math.max(A[0], B[0]) / gs2);
        const l0 = Math.floor(Math.min(A[1], B[1]) / gs2), l1 = Math.floor(Math.max(A[1], B[1]) / gs2);
        for (let kx = k0; kx <= k1; kx++)
          for (let ky = l0; ky <= l1; ky++) {
            const kk = kx + ',' + ky;
            let L = bk2.get(kk); if (!L) bk2.set(kk, L = []); L.push(s);
          }
      }
      const gapAt = (x, y) => {
        const kx = Math.floor(x / gs2), ky = Math.floor(y / gs2);
        let d = 1e18;
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++) {
            const L = bk2.get((kx + dx) + ',' + (ky + dy));
            if (!L) continue;
            for (let q = 0; q < L.length; q++) {
              const s = L[q], A = pn[pe[s][0]], B = pn[pe[s][1]];
              const d2 = segDist2(x, y, A[0], A[1], B[0], B[1]);
              if (d2 < d) d = d2;
            }
          }
        return Math.sqrt(d);
      };
      const RT = ms[0][2], RN = RT * (.341 / .418), P15 = Math.PI / 12;
      /* the same walk asked of every edge, not only the chiselled ones, so a
         step of the ring that the drawing tagged as ruler mark shows up as what
         it is: a hole the union walks straight through. */
      const bk3 = new Map();
      for (let s = 0; s < pe.length; s++) {
        const A = pn[pe[s][0]], B = pn[pe[s][1]];
        const k0 = Math.floor(Math.min(A[0], B[0]) / gs2), k1 = Math.floor(Math.max(A[0], B[0]) / gs2);
        const l0 = Math.floor(Math.min(A[1], B[1]) / gs2), l1 = Math.floor(Math.max(A[1], B[1]) / gs2);
        for (let kx = k0; kx <= k1; kx++)
          for (let ky = l0; ky <= l1; ky++) {
            const kk = kx + ',' + ky;
            let L = bk3.get(kk); if (!L) bk3.set(kk, L = []); L.push(s);
          }
      }
      const famAt = (x, y) => {
        const kx = Math.floor(x / gs2), ky = Math.floor(y / gs2);
        let d = 1e18, fs = -1;
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++) {
            const L = bk3.get((kx + dx) + ',' + (ky + dy));
            if (!L) continue;
            for (let q = 0; q < L.length; q++) {
              const s = L[q], A = pn[pe[s][0]], B = pn[pe[s][1]];
              const d2 = segDist2(x, y, A[0], A[1], B[0], B[1]);
              if (d2 < d) { d = d2; fs = peF[s] | 0; }
            }
          }
        return [Math.sqrt(d), fs];
      };
      const fam = {};
      for (const [cx, cy] of ms)
        for (let k = 0; k < 24; k++) {
          const a0 = P15 + k * P15, r0 = k % 2 ? RN : RT;
          const a1 = P15 + (k + 1) * P15, r1 = (k + 1) % 2 ? RN : RT;
          const x0 = cx + r0 * Math.cos(a0), y0 = cy + r0 * Math.sin(a0);
          const x1 = cx + r1 * Math.cos(a1), y1 = cy + r1 * Math.sin(a1);
          for (let q = 1; q < 12; q++) {
            const t = q / 12, g = famAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
            const key = g[0] > .7 ? 'none' : 'f' + g[1];
            fam[key] = (fam[key] | 0) + 1;
          }
        }
      DBG.fam = fam;
      const hole = [];
      for (const [cx, cy] of ms) {
        const F = [];
        for (let k = 0; k < 24; k++) {
          const a0 = P15 + k * P15, r0 = k % 2 ? RN : RT;
          const a1 = P15 + (k + 1) * P15, r1 = (k + 1) % 2 ? RN : RT;
          const x0 = cx + r0 * Math.cos(a0), y0 = cy + r0 * Math.sin(a0);
          const x1 = cx + r1 * Math.cos(a1), y1 = cy + r1 * Math.sin(a1);
          let miss = 0, worst = 0;
          for (let q = 1; q < 12; q++) {
            const t = q / 12;
            const g = gapAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
            if (g > .7) { miss++; if (g > worst) worst = g; }
          }
          F.push(miss);
          if (miss) hole.push([Math.round(a0 * 180 / Math.PI), miss, +worst.toFixed(1),
            Math.round(x0), Math.round(y0)]);
        }
        hole.push(['sides', F.join('')]);
      }
      DBG.fence = hole;
      /* And the question the picture cannot answer for itself: which walked
         shape holds a point? Walked from the flower's own rays at several
         reaches, this says whether the rosette is a shape the net closed round
         at all, or whether the ink inside the fence never became a region. */
      const dom = [];
      const ga = new Map();
      for (let k = 0; k < keep.length; k++) {
        const r = find(k);
        ga.set(r, (ga.get(r) || 0) + Math.abs(wf[keep[k]].a));
      }
      for (const th of [0, 15, 30, 45])
        for (const rq of [.2, .6, .9, 1.0, 1.1, 1.3, 1.6]) {
          const x = rq * RT * Math.cos(th * Math.PI / 180) + ms[0][0];
          const y = rq * RT * Math.sin(th * Math.PI / 180) + ms[0][1];
          let hit = -1;
          for (let k = 0; k < keep.length; k++) {
            const vs = wf[keep[k]].v;
            let ins = false;
            for (let q = 0, r = vs.length - 1; q < vs.length; r = q++) {
              const A = pn[vs[r]], B = pn[vs[q]];
              if ((B[1] > y) !== (A[1] > y) &&
                x < (A[0] - B[0]) * (y - B[1]) / (A[1] - B[1]) + B[0]) ins = !ins;
            }
            if (ins) { hit = k; break; }
          }
          dom.push([th, rq, hit < 0 ? 0 : find(hit),
            hit < 0 ? 0 : Math.round(ga.get(find(hit)) || 0)]);
        }
      DBG.dom = {RT: +RT.toFixed(1), RN: +RN.toFixed(1), at: dom};
    }

    const fArea = new Float64Array(keep.length);
    for (let k = 0; k < keep.length; k++) fArea[k] = Math.abs(ringA(wf[keep[k]].v));

    /* Which straps hold a piece, asked of the ink and not of the ruler.

       The first answer here was a table of the strap *families* reduced modulo
       the cell's shifts, and it is wrong in a way the floor shows: a girih web
       runs at twenty-two and a half degrees, and a square cell cannot hold that
       slope commensurably — the copies of one slanted strap, stamped cell after
       cell, fall at spacings whose greatest common divisor is a tenth of a
       pixel. So the family test said every stone in the room lay under a strap,
       and the floor went one colour; where the test was saved by asking only for
       *one* family, it failed the other way and handed the long knots to the
       ground, which is how a web of verda breaks into cream gaps along its own
       lines.

       The question a cutter actually asks is smaller: is this piece inside the
       bar the saw ran? So the drawing's own centre-lines are kept, dash by dash,
       stamped across the hero into a grid, and a piece is the strap when the
       nearest dash is nearer than half a bar. Nothing invented, nothing extended:
       where a dash stops short, the gap is ground and the saw will see it. */
    const INK = (() => {
      if (!fstraps) return null;
      const du = PATTERNS.byId(P.pattern).draw(P.cell);
      if (!du || !du.edges.length) return null;
      const gs = Math.max(14, P.cell * .3);
      const seg = [], buck = new Map(), m = P.cell;
      for (let oy = -1; oy * du.h < H + m; oy++)
        for (let ox = -1; ox * du.w < W + m; ox++) {
          const sx = ox * du.w, sy = oy * du.h;
          for (const [a, b, f] of du.edges) {
            if (f !== 0) continue;
            const A = du.pts[a], B = du.pts[b];
            const ax = A[0] + sx, ay = A[1] + sy, bx = B[0] + sx, by = B[1] + sy;
            const dx = bx - ax, dy = by - ay;
            if (dx * dx + dy * dy < 1e-6) continue;
            if (Math.max(ax, bx) < -m || Math.min(ax, bx) > W + m) continue;
            if (Math.max(ay, by) < -m || Math.min(ay, by) > H + m) continue;
            let ang = Math.atan2(dy, dx); if (ang < 0) ang += Math.PI;
            const co = Math.cos(ang), si = Math.sin(ang);
            /* two dashes of one line answer as one strap, so a bar too small to
               lift may still be fused along its own line rather than across it */
            const key = Math.round(ang * 1e4) + '|' +
              Math.round((-si * ax + co * ay) * 64);
            const id = seg.length;
            seg.push([ax, ay, bx, by, key]);
            const k0 = Math.floor(Math.min(ax, bx) / gs), k1 = Math.floor(Math.max(ax, bx) / gs);
            const l0 = Math.floor(Math.min(ay, by) / gs), l1 = Math.floor(Math.max(ay, by) / gs);
            for (let kx = k0; kx <= k1; kx++)
              for (let ky = l0; ky <= l1; ky++) {
                const kk = kx + ',' + ky;
                let list = buck.get(kk);
                if (!list) buck.set(kk, list = []);
                list.push(id);
              }
          }
        }
      return {seg: seg, buck: buck, gs: gs};
    })();
    const ownAt = (ux, uy) => {
      if (!INK) return [];
      const reach = BAR / 2 + .6, lim = reach * reach;
      const kx = Math.floor(ux / INK.gs), ky = Math.floor(uy / INK.gs);
      let best = null, bd = lim;
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++) {
          const list = INK.buck.get((kx + dx) + ',' + (ky + dy));
          if (!list) continue;
          for (const id of list) {
            const s = INK.seg[id];
            const d2 = segDist2(ux, uy, s[0], s[1], s[2], s[3]);
            if (d2 < bd) { bd = d2; best = s[4]; }
          }
        }
      return best === null ? [] : [best];
    };
    const fSS = INK ? keep.map(k => {
      const vs = wf[k].v;
      let cx = 0, cy = 0;
      for (let q = 0; q < vs.length; q++) { cx += pn[vs[q]][0]; cy += pn[vs[q]][1]; }
      return ownAt(cx / vs.length, cy / vs.length);
    }) : null;
    /* per root, carried up as roots fuse: the question a sliver asks is about
       the rock it would join, not about the one face of it that touches */
    const rSS = fSS ? fSS.map(s => s) : null;
    const kin = (X, Y) => {
      if (!X.length && !Y.length) return true;
      for (let q = 0; q < X.length; q++) if (Y.indexOf(X[q]) >= 0) return true;
      return false;
    };

    /* Which void the web closed round: the mouths of the gaps, asked of the
       pieces they fell in. Only a piece the ink does not cover may answer —
       where a bar runs across the gap there is no opening there, only a
       crossing, and the mouth belongs to the void beyond it. And only a piece
       the drawing fell silent in from two directions at once answers: one dash
       stopping alone is the saw passing over the field. Nothing is welded here
       — the sawn web already left the rosette whole, and a whole piece needs
       only naming. */
    const fMth = MTH && fSS ? new Uint8Array(keep.length) : null;
    if (fMth) {
      const gs = MTH.gs, buck = MTH.buck;
      for (let k = 0; k < keep.length; k++) {
        if (fSS[k].length) continue;
        const vs = wf[keep[k]].v;
        if (!vs.length) continue;
        const k0 = Math.floor(bx0[k] / gs), k1 = Math.floor(bx1[k] / gs);
        const l0 = Math.floor(by0[k] / gs), l1 = Math.floor(by1[k] / gs);
        const spoke = [];
        for (let ix = k0; ix <= k1; ix++)
          for (let iy = l0; iy <= l1; iy++) {
            const list = buck.get(ix + ',' + iy);
            if (!list) continue;
            for (let m = 0; m < list.length; m += 3) {
              const x = list[m], y = list[m + 1], d = list[m + 2];
              if (spoke.indexOf(d) >= 0) continue;
              let ins = false;
              for (let q = 0, r = vs.length - 1; q < vs.length; r = q++) {
                const A = pn[vs[r]], B = pn[vs[q]];
                if ((B[1] > y) !== (A[1] > y) &&
                  x < (A[0] - B[0]) * (y - B[1]) / (A[1] - B[1]) + B[0]) ins = !ins;
              }
              if (ins) { spoke.push(d); if (spoke.length > 1) break; }
            }
            if (spoke.length > 1) break;
          }
        if (spoke.length > 1) fMth[k] = 1;
      }
    }

    /* the neighbour a rock belongs to: whoever it shares the longest wall with,
       and long because the joint a sliver gives up has to disappear into the
       wall. A rock's own walls ride on the rock and are merged small into big
       as rocks fuse, so asking the question costs the rock's boundary and not
       the whole floor's — a dense web asks it once per sliver, and there are
       tens of thousands of slivers in a web. */
    const bnd = new Map();
    for (let s = 0; s < pe.length; s++) {
      const A = halfFace[2 * s], B = halfFace[2 * s + 1];
      if (A < 0 || B < 0 || A === B) continue;
      const ra = find(A), rb = find(B);
      if (ra === rb) continue;
      let L = bnd.get(ra); if (!L) bnd.set(ra, L = []); L.push(s);
      let M = bnd.get(rb); if (!M) bnd.set(rb, M = []); M.push(s);
    }
    /* how many of a root's own pieces the web fell silent over. A rosette is one
       figure and the crumb pass below is a global, greedy thing: left alone it
       eats a star's tips wherever a tip happens to be thinner than the stone
       floor, and the same rosette comes out twelve-pointed in one cell and a
       white disc in the next. So a root that holds the rosette may only ever
       grow, never give a piece to the ground beside it. */
    const roseN = new Int32Array(keep.length);
    if (fMth) for (let k = 0; k < keep.length; k++) if (fMth[k]) roseN[find(k)]++;
    else if (isFig) for (let k = 0; k < keep.length; k++) {
      /* A line drawing has no mouths to read, but it says what it drew: the
         figure is the region about the centre, and every piece the saw left
         inside it is one stone of that figure. Asked the other way — by size,
         or by how notched the outline looks — the star's own points are what
         first fail the hand that laid them. */
      const vs = wf[keep[k]].v;
      let cx = 0, cy = 0;
      for (let q = 0; q < vs.length; q++) { cx += pn[vs[q]][0]; cy += pn[vs[q]][1]; }
      if (isFig(cx / vs.length, cy / vs.length)) roseN[find(k)]++;
    }

    function mate(root, loose, hard) {
      /* `hard` says a chiselled joint may be crossed. The pass that swallows grit
         asks twice: first only along lines the drawing left uncut, where a sliver
         and its neighbour are one stone the saw simply missed, and only when that
         answers nothing does it cross a joint the cutter did cut. Asked the other
         way round the longest wall a rosette shares is its own fence, so the
         figure eats the field ring about it until star and ground are one blob —
         and a floor of those is the picture that reads as "not the pattern". */
      const L = bnd.get(root);
      if (!L) return -1;
      const isRose = roseN[root] > 0;
      let into = -1, bestL = 0;
      for (let q = 0; q < L.length; q++) {
        const s = L[q];
        if (!hard && !STRAP && wall(s)) continue;
        const ra = find(halfFace[2 * s]), rb = find(halfFace[2 * s + 1]);
        if (ra === rb) continue;
        if (ra !== root && rb !== root) continue;
        const other = ra === root ? rb : ra;
        /* the sawn wall is a boundary the fusion may not cross unless the two
           sides are one strap's own pieces: bar into bar of the same line, knot
           into a strap that holds it, ground grit into ground */
        if (!loose && rSS && !kin(rSS[root], rSS[other])) continue;
        if (isRose && roseN[other] === 0) continue;
        if (lens[s] <= bestL) continue;
        bestL = lens[s]; into = other;
      }
      return into;
    }

    /* the root every drawn rock came from, so the check under the cut can hand a
       piece back to the fusion in the same terms the fusion used */
    const rootOf = [];

    /* the cut taken once: fuse what the walks say is under the stone floor, then
       walk the boundary of every group that survives into its rings */
    function cutFloor() {
      faces = []; zRad = 0; rootOf.length = 0;
      const gArea = new Map();
      for (let k = 0; k < keep.length; k++) {
        const r = find(k);
        gArea.set(r, (gArea.get(r) || 0) + fArea[k]);
      }
      /* smallest rock first, out of a heap and not out of a scan of every rock
         on every pass: the scan is quadratic in the number of slivers, which is
         what turned a dense web into a stall the page never came back from.
         Areas only ever grow, so the first pop at or over the stone floor ends
         the cut. */
      const hp = [];
      const hpush = (a, r) => {
        hp.push(a, r);
        for (let e = (hp.length >> 1) - 1; e > 0;) {
          const p = (e - 1) >> 1;
          if (hp[2 * p] <= hp[2 * e]) break;
          const ta = hp[2 * p], tr = hp[2 * p + 1];
          hp[2 * p] = hp[2 * e]; hp[2 * p + 1] = hp[2 * e + 1];
          hp[2 * e] = ta; hp[2 * e + 1] = tr;
          e = p;
        }
      };
      const hpop = () => {
        for (;;) {
          const n = hp.length;
          if (!n) return -1;
          const a = hp[0], r = hp[1];
          hp[0] = hp[n - 2]; hp[1] = hp[n - 1];
          hp.length = n - 2;
          for (let e = 0; e < hp.length >> 1;) {
            const l = 2 * e + 1, g = 2 * e + 2, nm = hp.length >> 1;
            let m = e;
            if (l < nm && hp[2 * l] < hp[2 * m]) m = l;
            if (g < nm && hp[2 * g] < hp[2 * m]) m = g;
            if (m === e) break;
            const ta = hp[2 * m], tr = hp[2 * m + 1];
            hp[2 * m] = hp[2 * e]; hp[2 * m + 1] = hp[2 * e + 1];
            hp[2 * e] = ta; hp[2 * e + 1] = tr;
            e = m;
          }
          if (par[r] !== r) continue;
          if (gArea.get(r) !== a) continue;
          return r;
        }
      };
      gArea.forEach((a, r) => hpush(a, r));
      for (;;) {
        const worst = hpop();
        if (worst < 0) break;
        const worstA = gArea.get(worst);
        if (worstA >= STONE) break;
        /* the sliver the strict rule leaves with nowhere to go is the crumb:
           a fingernail of ground shut in on every side by the web's own walls,
           too small for a hand and too fenced to join a neighbour of its kind.
           Such a piece is not a stone at all, and the cutter does not lay it —
           he lets the bars close over it. So the second pass asks only which
           neighbour shares the longest wall, and the web swallows its own
           crumb and grows a notch of the colour it was cut beside. */
        let into = mate(worst);
        if (into < 0) into = mate(worst, true);
        if (into < 0) into = mate(worst, true, true);
        if (into < 0) { gArea.delete(worst); continue; }
        par[worst] = into;
        roseN[into] += roseN[worst]; roseN[worst] = 0;
        if (rSS) for (let q = 0; q < rSS[worst].length; q++)
          if (rSS[into].indexOf(rSS[worst][q]) < 0) rSS[into].push(rSS[worst][q]);
        gArea.delete(worst);
        const na = (gArea.get(into) || 0) + worstA;
        gArea.set(into, na);
        hpush(na, into);
        /* the fused rock's boundary is the two lists joined, the shorter into
           the longer, so the joining over a whole cut stays near linear */
        const Lw = bnd.get(worst);
        if (Lw) {
          const Li = bnd.get(into);
          if (!Li) bnd.set(into, Lw);
          else {
            if (Lw.length > Li.length) {
              for (let q = 0; q < Li.length; q++) Lw.push(Li[q]);
              bnd.set(into, Lw);
            } else {
              for (let q = 0; q < Lw.length; q++) Li.push(Lw[q]);
            }
          }
          bnd.delete(worst);
        }
      }
      const groups = new Map();
      for (let k = 0; k < keep.length; k++) {
        const r = find(k);
        let g = groups.get(r);
        if (!g) groups.set(r, g = []);
        g.push(keep[k]);
      }
      /* the cut is inside the shape by the width of the mortar: two adjacent rocks
         each give up the joint, so the line between them is one mortar wide and
         neither rock ever overlaps its neighbour. `P.joint` is that width. */
      /* The break between two rocks used to be cut out of both of them, which
         made the saw's own seams — two halves of one strap, two grits of one
         field — as loud a line as the border of a colour. Now every rock is
         painted to its true edge and the joint is drawn afterwards, only along
         the walls where the glaze actually changes. `gs` is still the width of
         what the chisel takes out of each side. */
      const gs = zJoint = Math.max(.7, P.cell * .014 * P.joint / 100);
      const doneH = new Uint8Array(pe.length * 2);
      for (const [root, g] of groups) {
        const out = new Map();
        for (const fi of g) {
          for (const h of wf[fi].h) {
            const other = halfFace[h ^ 1];
            /* a segment the group owns on both sides is inside the rock; one whose
               other side is another rock, or the outside of the drawing, is a cut */
            if (other >= 0 && find(other) === root) continue;
            const id = h >> 1, a = pe[id][h & 1];
            let L = out.get(a);
            if (!L) out.set(a, L = []);
            L.push(h);
          }
        }
        /* what the rock is made of, by the wall it was cut on: strap, ruler,
           joint. The three are three different lines in the drawing, and a
           piece bounded only by joints is the stone set in the middle of a
           motif, while a piece bounded only by straps is the field the motifs
           stand on — which is the whole of the question the filling asks. */
        const fl = [0, 0, 0];
        const rings = [];
        out.forEach(L0 => {
          for (const start of L0) {
            if (doneH[start]) continue;
            const vs = [], nbs = [];
            let h = start, guard = 0;
            while (!doneH[h]) {
              doneH[h] = 1;
              const id = h >> 1, a = pe[id][h & 1], b = pe[id][1 - (h & 1)];
              vs.push(a);
              /* and who stands on the other side of this wall. The rock is the
                 shape; the wall is only where the saw came down, and a sawn web
                 is a hundred walls to one strap. Without this the floor cannot
                 tell the joint between two colours from the seam between two
                 halves of the same colour, and it breaks every one of them. */
              const ot = halfFace[h ^ 1];
              nbs.push(ot >= 0 ? find(ot) : -1);
              fl[peF[id]] += lens[id];
              const L = out.get(b);
              let nx = -1;
              if (L) for (let q = 0; q < L.length; q++) if (!doneH[L[q]]) { nx = L[q]; break; }
              if (nx < 0 || ++guard > 8000) break;
              h = nx;
            }
            if (vs.length < 3) continue;
            const A2 = ringA(vs);
            if (Math.abs(A2) > .5) rings.push({v: vs, a: A2, nb: nbs});
          }
        });
        if (!rings.length) continue;
        /* the largest ring is the body; a ring wound the other way is a hole the
           group closes around another rock, and it must be inset the other way —
           the mortar comes off the rock, so the hole gets *bigger* */
        let bs = 0, bA = 0, bigI = 0;
        for (let k = 0; k < rings.length; k++)
          if (Math.abs(rings[k].a) > bA) { bA = Math.abs(rings[k].a); bs = rings[k].a > 0 ? 1 : 0; bigI = k; }
        let sa = 0, sx = 0, sy = 0, vertTot = 0, perTot = 0;
        for (const rg of rings) {
          const vs = rg.v;
          let A2 = 0, cx = 0, cy = 0;
          for (let k = 0; k < vs.length; k++) {
            const p0 = pn[vs[k]], p1 = pn[vs[(k + 1) % vs.length]];
            const cr = p0[0] * p1[1] - p1[0] * p0[1];
            A2 += cr; cx += (p0[0] + p1[0]) * cr; cy += (p0[1] + p1[1]) * cr;
            perTot += Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          }
          A2 /= 2;
          if (!A2) continue;
          rg.cx = cx / (6 * A2); rg.cy = cy / (6 * A2); rg.A = A2;
          sa += A2; sx += rg.cx * A2; sy += rg.cy * A2;
          vertTot += vs.length;
        }
        if (!sa || vertTot < 3) continue;
        const area = Math.abs(sa), mx = sx / sa, my = sy / sa;
        /*__DBG__*/ if (typeof DBG !== 'undefined' && MOT && !DBG.grp) {
          let dd = 1e18;
          for (const [ax, ay] of MOT) {
            let dx = ((mx - ax) % u2.w + u2.w) % u2.w;
            let dy = ((my - ay) % u2.h + u2.h) % u2.h;
            if (dx > u2.w / 2) dx -= u2.w;
            if (dy > u2.h / 2) dy -= u2.h;
            dd = Math.min(dd, Math.hypot(dx, dy));
          }
          if (dd < 6) DBG.grp = {cx: Math.round(mx), cy: Math.round(my),
            area: Math.round(area), gsz: gsz[root],
            rings: rings.map(r => [Math.round(r.A), r.v.length,
              Math.round(r.cx), Math.round(r.cy)])};
        }
        const p = new Float32Array(vertTot * 2), q = new Float32Array(vertTot * 2);
        const nba = new Int32Array(vertTot);
        const rn = [], offs = [];
        const path = new Path2D(), ipath = new Path2D();
        let o = 0, rad = 0;
        for (const rg of rings) {
          if (!rg.A) continue;
          const n = rg.v.length;
          const rp = new Float32Array(n * 2);
          for (let k = 0; k < n; k++) {
            const v = pn[rg.v[k]];
            rp[2 * k] = v[0]; rp[2 * k + 1] = v[1];
            p[2 * (o + k)] = v[0]; p[2 * (o + k) + 1] = v[1];
            const d = Math.hypot(v[0] - mx, v[1] - my);
            if (d > rad) rad = d;
          }
          offs.push(o); rn.push(n);
          for (let k = 0; k < n; k++) nba[o + k] = rg.nb[k];
          for (let k = 0; k < n; k++) {
            if (k) { path.lineTo(p[2 * (o + k)], p[2 * (o + k) + 1]); }
            else path.moveTo(rp[0], rp[1]);
          }
          path.closePath();
          const iq = insetPoly(rp, gs, rg.a > 0, (rg.a > 0 ? 1 : 0) !== bs);
          for (let k = 0; k < n; k++) {
            q[2 * (o + k)] = iq[2 * k]; q[2 * (o + k) + 1] = iq[2 * k + 1];
            if (k) ipath.lineTo(iq[2 * k], iq[2 * k + 1]); else ipath.moveTo(iq[0], iq[1]);
          }
          ipath.closePath();
          o += n;
        }
        if (rad > zRad) zRad = rad;
        /* the drawing runs one motif past every edge so the straps cross the
           frame whole, and the last column of that overscan closes into slivers
           the room never shows: three vertices, a fiftieth of a stone, with
           nothing on the other side of any of its walls to join. A floor is laid
           up to its walls and not beyond them, so a rock whose whole disc falls
           outside the drawn box is not laid at all. */
        if (mx + rad < 0 || mx - rad > W || my + rad < 0 || my - rad > H) continue;
        rootOf.push(root);
        faces.push({p: p, q: q, nb: nba, rn: rn, oo: offs[bigI], on: rn[bigI],
          path: path, ipath: ipath, cx: mx, cy: my, a: area, n: vertTot,
          /* twice the area over the boundary: the width of the strip this piece
             is, whatever its shape. It is the only measurement that separates a
             bar from the ground it lies in, because a bar of any length answers
             its own width and a ground cell answers half its span. */
          per: perTot, w: perTot > 0 ? 2 * area / perTot : 0,
          h: 0, r: Math.sqrt(area), rad: rad, holes: rings.length - 1,
          f0: (fl[0] + fl[1] + fl[2]) > 0 ? fl[0] / (fl[0] + fl[1] + fl[2]) : 1,
          /* the share of the wall that is ties and joints. It is what says a
             piece was cut *by* the flower rather than merely leaning on one. */
          f2: (fl[0] + fl[1] + fl[2]) > 0 ? fl[2] / (fl[0] + fl[1] + fl[2]) : 0});
      }
    }

    /* The stone floor is enforced on the rock as it is drawn, not on the walks
       that made it: what the visitor sees is the ring the cutter ended up with,
       and a piece smaller than a hand is a piece smaller than a hand however
       the arithmetic before it was counted. A pass that could fuse nothing is a
       pass that never will, so the loop stops on that rather than on a guess
       about how many cuts the floor needs.

       The floor has two ways to fail at being a stone and area sees only one of
       them. A band of ground shut between two coupled straps is acres long and
       a joint wide: its area is enormous, its width is the mortar's, and the
       plates leave exactly one wherever the web doubles back on itself. Such a
       piece is not a stone the cutter laid, it is the break between two — so it
       is swallowed by the neighbour across its longest wall and the two straps
       keep their own border. A web is spared: its bars are the ink's own width,
       and a rule that ate them would be a rule against the drawing. */
    const STRIP = STRAP ? Math.min(BAR * .5, P.cell * .07) : P.cell * .07;
    /*__DBG__*/ if (typeof DBG !== 'undefined') DBG.strip = +STRIP.toFixed(2);

    zPass = 0;
    for (;;) {
      cutFloor();
      zPass++;
      /*__DBG__*/ if (typeof DBG !== 'undefined' && zPass === 1) DBG.pre = {
        n: faces.length,
        under: faces.filter(f => f.a < 15000).length,
        thin: faces.filter(f => f.w < STRIP).length,
        areas: faces.map(f => Math.round(f.a)).sort((a, b) => a - b).slice(0, 8)};
      const bad = [];
      for (let i = 0; i < faces.length; i++)
        if (faces[i].a < STONE || faces[i].w < STRIP) bad.push(rootOf[i]);
      zThin = bad.length;
      let moved = 0;
      for (const r of bad) {
        let into = mate(r);
        if (into < 0) into = mate(r, true);
        if (into < 0) into = mate(r, true, true);
        if (into < 0) continue;
        par[r] = into;
        roseN[into] += roseN[r]; roseN[r] = 0;
        moved++;
      }
      if (!moved || zPass > 8) break;
    }
    /* The filling. A paved panel is not five glazes dealt out at random. Read
       off the fountain panel at Chouara, a motif is a *set*: twelve petals
       laid point to point about one middle, the corridor between two flowers
       taking a dark chip, and the whole standing on a field. Four roles, and
       the same role wears the same lane wherever it appears — that is what
       makes a panel read as one composition repeated rather than a throw of
       the dice. The glazes are the ones the photograph actually shows: white
       and its brown degrees, cobalt, turquoise, maroon, saffron, umber. No
       purple, because Fez has no purple, and saffron only as a small stone.

       What they are is written in the drawing itself, never guessed from area
       or from luck: every wall of the net knows which line of the construction
       it was cut from — strap, ruler, joint — and the share of a piece's
       boundary that is strap names its role exactly. A piece bounded wholly by
       joints is a middle; half strap, half joint is a petal; a strap with a tie
       across it is a chip; wholly strap is the field.

       And the panel *reverses*: the dome of the fountain is white stars on
       cobalt, the band below cobalt stars on white. It reverses by region,
       never by stone — a block of motifs stands on one ground and the block
       beside it on another, which is the only way a floor reads as paved. So
       the block, four motifs wide, picks the reading and the field glaze of
       everything in it; the flower inside it is still one thought, the twelve
       petals wearing the glaze of their own middle and the middle another,
       because they all border it. */
    if (faces.length) {
      const UA = u2.w * u2.h;
      const reflOf = F => {
        const p = F.p, o = F.oo, n = F.on;
        if (n < 3) return 0;
        let A2 = 0;
        for (let k = 0; k < n; k++) {
          const ax = p[2 * (o + k)], ay = p[2 * (o + k) + 1];
          const bx = p[2 * (o + (k + 1) % n)], by = p[2 * (o + (k + 1) % n) + 1];
          A2 += ax * by - bx * ay;
        }
        /* the outline's own footprint, in the same walk: a figure's width and
           height tell whether it is a rosette or a strip shut between two bars */
        let X0 = 1e18, Y0 = 1e18, X1 = -1e18, Y1 = -1e18;
        for (let k = 0; k < n; k++) {
          const ax = p[2 * (o + k)], ay = p[2 * (o + k) + 1];
          if (ax < X0) X0 = ax; if (ax > X1) X1 = ax;
          if (ay < Y0) Y0 = ay; if (ay > Y1) Y1 = ay;
        }
        const sh = Math.min(X1 - X0, Y1 - Y0) || .001;
        F.ar = (Math.max(X1 - X0, Y1 - Y0)) / sh;
        /* the corners the piece actually has. A wall that a free end lands on
           is broken into lengths, and a shape counted off those stops is the
           saw's, not the cutter's: a hexagon the plate left in nine joints
           would be named a nine-gon and set in no basket at all. So every
           vertex the wall runs straight through is collapsed here, and what
           survives is the polygon — and the distance of each surviving corner
           from the middle is the second reading the shape gives itself: one
           ring of corners is a plain polygon, two alternating rings are a
           star, and how many points it has is half its corners. */
        const DEV = P.cell * .008;
        const pts = [];
        for (let k = 0; k < n; k++) pts.push([p[2 * (o + k)], p[2 * (o + k) + 1]]);
        const keep = pts.map(() => true);
        for (let pass = 0; pass < 8; pass++) {
          const live = [];
          for (let k = 0; k < n; k++) if (keep[k]) live.push(k);
          const m = live.length;
          if (m < 3) break;
          let cut = 0;
          for (let a = 0; a < m; a++) {
            const i0 = live[(a - 1 + m) % m], i1 = live[a], i2 = live[(a + 1) % m];
            if (!keep[i1]) continue;
            const cx = pts[i2][0] - pts[i0][0], cy = pts[i2][1] - pts[i0][1];
            const L = Math.hypot(cx, cy);
            if (!L) { keep[i1] = false; cut++; continue; }
            /* how far the joint stands off the chord its two neighbours would
               draw. An angle is the wrong measure: a wall broken into
               twelve-pixel lengths turns two degrees on a fifth of a pixel of
               measuring error, and every joint of a small star would then be
               counted as a corner of the stone. */
            const d = Math.abs((pts[i1][0] - pts[i0][0]) * cy -
                               (pts[i1][1] - pts[i0][1]) * cx) / L;
            if (d < DEV) { keep[i1] = false; cut++; }
          }
          if (!cut) break;
        }
        const live = [];
        for (let k = 0; k < n; k++) if (keep[k]) live.push(k);
        const rr = [];
        let R0 = 1e18, R1 = -1e18;
        for (const k of live) {
          const d = Math.hypot(pts[k][0] - F.cx, pts[k][1] - F.cy);
          rr.push(d);
          if (d < R0) R0 = d;
          if (d > R1) R1 = d;
        }
        F.sides = rr.length;
        F.rat = R0 > 1e-9 && R1 > R0 ? R1 / R0 : 1;
        rr.sort((a, b) => a - b);
        let cl = rr.length ? 1 : 0;
        for (let k = 1; k < rr.length; k++) if (rr[k] > rr[k - 1] * 1.08) cl++;
        F.nRad = cl;
        /* the reflex corners counted over the same collapsed ring the shape is
           named from. A saw break is not a corner, and a rosette whose twelve
           notches are joined by eleven more hairlines reads as a twenty-three
           gon in no basket; the star's own answer to how many points it has is
           half its corners, so both numbers must come off one ring. */
        const m = live.length;
        if (m < 3) return 0;
        let B2 = 0;
        for (let a = 0; a < m; a++) {
          const i0 = live[a], i1 = live[(a + 1) % m];
          B2 += pts[i0][0] * pts[i1][1] - pts[i1][0] * pts[i0][1];
        }
        const ccw = B2 !== 0 ? B2 > 0 : A2 > 0;
        let c = 0, run = 0, rrun = 0;
        for (let a = 0; a < m; a++) {
          const i0 = live[a], i1 = live[(a + 1) % m], i2 = live[(a + 2) % m];
          const cr = (pts[i1][0] - pts[i0][0]) * (pts[i2][1] - pts[i1][1]) -
                     (pts[i1][1] - pts[i0][1]) * (pts[i2][0] - pts[i1][0]);
          if (ccw ? cr < -1e-6 : cr > 1e-6) {
            c++;
            if (run > rrun) rrun = run;
            run = 0;
          } else run++;
        }
        if (run > rrun) rrun = run;
        F.rrun = c ? rrun : 0;
        return c;
      };
      for (let i = 0; i < faces.length; i++) faces[i].refl = reflOf(faces[i]);
      /* The name, read off the corners and nothing else. A star is the one
         shape that says itself: its points stand further from the middle than
         its notches, they alternate, and exactly half its corners are reflex —
         a twelve-ray rosette is twenty-four corners and twelve notches, however
         many joints the plate left along the way. A triangle, a square and a
         hexagon are the plain rings, and a rhombus is a four-corner with its
         two diagonals unequal. Everything past that is not a shape a cutter
         names; it is the field the named ones are set in. */
      const shapeName = F => {
        /* A family that names its own figure is not cross-examined for a
           likeness. The saw leaves a joint wherever its construction crossed the
           star's edge, so the drawn rosette counts twenty-two corners in one
           cell and twenty-six in the next, and a name read off that count
           splits one figure into five baskets. What the plate drew is the
           evidence; the corner count is only corroboration. */
        if (FIGNAME && isFig && isFig(F.cx, F.cy)) return FIGNAME;
        const s = F.sides;
        if (s >= 6 && (s & 1) === 0 && F.nRad >= 2 && F.rat > 1.10 && F.refl === s / 2)
          return 'rosette' + (s / 2);
        if (s === 3) return 'triangle';
        if (s === 4) return F.rat < 1.14 ? 'square' : 'rhombus';
        if (s === 5) return 'pentagon';
        if (s === 6) return 'hexagon';
        if (s === 8) return 'octagon';
        if (s === 10 || s === 12) return 'star' + (s / 2);
        return s > 12 ? 'many' + s : 'other' + s;
      };
      for (let i = 0; i < faces.length; i++) faces[i].shape = shapeName(faces[i]);
      /*__DBG__*/ if (typeof DBG !== 'undefined' && u2.figurePoly) {
        /* the rock is asked, not guessed: a line walked from one flower's middle
           to its neighbour's, and at every step the question is which rock the
           point falls *in* — with the plate's own outline answering alongside.
           Where the two columns disagree is where the fence was not chiselled. */
        const FP = u2.figurePoly;
        const inp = (x, y) => {
          let v = false;
          for (let a = 0, b = FP.length - 1; a < FP.length; b = a++) {
            const ax = FP[a][0], ay = FP[a][1], bx = FP[b][0], by = FP[b][1];
            if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) v = !v;
          }
          return v;
        };
        const A0 = faces[0];
        let ni = -1, nd = 1e18;
        for (let i = 1; i < faces.length; i++) {
          const q = Math.hypot(faces[i].cx - A0.cx, faces[i].cy - A0.cy);
          if (q > 40 && q < nd) { nd = q; ni = i; }
        }
        const A1 = faces[ni];
        const ux = (A1.cx - A0.cx) / nd, uy = (A1.cy - A0.cy) / nd;
        const scan = [];
        for (let q = 1; q <= 15; q++) {
          const d = nd * q / 15;
          const x = A0.cx + ux * d, y = A0.cy + uy * d;
          let hit = -1;
          for (let i = 0; i < faces.length; i++)
            if (inRock(faces[i], faces[i].p, x, y)) { hit = i; break; }
          scan.push([Math.round(d), inp(x - A0.cx, y - A0.cy) ? 1 : 0, hit,
            hit < 0 ? -1 : Math.round(faces[hit].a),
            hit < 0 ? '-' : faces[hit].shape, hit < 0 ? -1 : faces[hit].holes]);
        }
        DBG.ray = {anchor: [Math.round(A0.cx), Math.round(A0.cy), Math.round(A0.a)],
          span: Math.round(nd), at: scan};
      }
      /*__DBG__*/ if (typeof DBG !== 'undefined') {
        const ar = faces.map(F => F.a), fig = faces.filter(F => isFig(F.cx, F.cy)).length;
        const sort = ar.slice().sort((a, b) => a - b);
        DBG.faces = {n: faces.length, fig, cell: P.cell,
          w: u2.w, h: u2.h, cellA: Math.round(u2.w * u2.h),
          min: Math.round(sort[0]), p25: Math.round(sort[sort.length >> 2]),
          med: Math.round(sort[sort.length >> 1]), p75: Math.round(sort[(sort.length * 3) >> 2]),
          max: Math.round(sort[sort.length - 1]),
          sum: Math.round(ar.reduce((a, b) => a + b, 0)),
          shapes: faces.reduce((a, F) => { const k = F.shape + '/' +
            (isFig(F.cx, F.cy) ? 'f' : 'g'); a[k] = (a[k] | 0) + 1; return a; }, {}),
          off: faces.slice(0, 8).map(F => [Math.round(F.cx % u2.w), Math.round(F.cy % u2.h),
            Math.round(F.a), F.sides, isFig(F.cx, F.cy) ? 1 : 0,
            +F.f0.toFixed(2), +F.f2.toFixed(2), Math.round(F.rad), F.holes, F.r > 0 ? +F.w.toFixed(1) : 0]),
          ring0: (() => { const F = faces[0]; if (!F) return null;
            const o = [];
            for (let k = 0; k < F.on; k++) {
              const i = F.oo + k, x = F.p[2 * i], y = F.p[2 * i + 1];
              o.push([Math.round((x - F.cx) * 10) / 10, Math.round((y - F.cy) * 10) / 10,
                Math.round(Math.hypot(x - F.cx, y - F.cy) * 10) / 10]);
            }
            return o; })()};
      }
      /* the walls, counted: which rock carries how much of my edge */
      zNbr = faces.map(() => []);
      const at = new Map();
      for (let k = 0; k < rootOf.length; k++) at.set(rootOf[k], k);
      const carried = faces.map(() => new Map());
      for (let s = 0; s < pe.length; s++) {
        const A = halfFace[2 * s], B = halfFace[2 * s + 1];
        if (A < 0 || B < 0) continue;
        const ra = find(A), rb = find(B);
        if (ra === rb) continue;
        const ia = at.get(ra), ib = at.get(rb);
        if (ia === undefined || ib === undefined) continue;
        zNbr[ia].push(ib); zNbr[ib].push(ia);
        carried[ia].set(ib, (carried[ia].get(ib) || 0) + 1);
        carried[ib].set(ia, (carried[ib].get(ia) || 0) + 1);
      }
      /* Which stone a piece is, is read off the piece and never rolled — and
         which reading applies is the family's, because the two families leave
         different evidence behind.

         A motif family draws outlines, so its walls still carry the construction
         that made them, and the share of a piece's boundary that is strap names
         its role exactly: bounded only by joints is the middle of the flower,
         half strap and half joint is one of its petals, mostly strap with a tie
         across it is the chip laid in the corridor between two flowers, wholly
         strap is the ground they all stand on.

         A strapwork family has been sawn into bars, and the drawing it was sawn
         from kept its centre-lines: a piece is asked whether a bar still covers
         it, and that is its whole answer. Covered — the strap, whatever shape
         the crossing left it in. Not covered — the void, and the void is told
         apart below. Those two, strap and void, are the girih web's inventory
         before any colour is laid; the void then splits into rosette and field. */
      /* Every rock the web closed round, read off the mouths that fell in it —
         after everything the crumb pass did to the pieces they named. A stone
         belongs to the rosette because the rosette's own border is its border. */
      const SHAPED = fMth ? (() => {
        const s = new Set();
        for (let k = 0; k < keep.length; k++) if (fMth[k]) s.add(find(k));
        return s.size ? s : null;
      })() : null;
      /* Which polygon was drawn is asked once, of the drawing's own word, and
         the answer serves both the colour and the chisel — see `isFig`. */
      const law = MOT
        ? STRAP
          /* the weave: the bands are the ink and the hexagon at every crossing
             is the boss the kiln left unfired. Asked the other way round the
             panel is ninety per cent white with a few specks on it. */
          ? F => isFig(F.cx, F.cy) ? 'star' : 'strap'
          : F => isFig(F.cx, F.cy) ? 'strap' : 'star'
        : STRAP && fstraps
        ? (F, i) => {
          /* asked of the ink, in the floor's own coordinates, so the answer
             holds on every stamp of the cell and at the rim as well */
          const ids = ownAt(F.cx, F.cy);
          /* The rosette is asked first, and it is asked of the drawing: the web
             fell silent here, from more than one strap at once, so the figure
             is where the drawing says it is. No measurement of a piece can make
             this answer, and no border the cutter drew would respect the shape
             better than the ink that closes it. */
          if (SHAPED && SHAPED.has(rootOf[i])) return 'star';
          /* The web is a set of lines a bar-width wide and the saw ran along
             both sides of every one of them, so every piece the bar still
             covers — the length between two cuts, the knot at a crossing, the
             shard where a dash stops short of its neighbour — is one stone to
             the eye: the strap, one colour from end to end. Asking a knot to be
             *compact* before granting it that was the mistake that broke the
             web into cream gaps, because two straps meeting at twenty-two
             degrees leave a long parallelogram and every long one went to the
             ground. */
          if (ids.length >= 1) return 'strap';
          /* And what is neither the web nor a rosette is the ground the panel
             stands on: the rhombus, the kite, the bobbin between two stars. */
          return 'ground';
        }
        : STRAP
          ? F => F.w > BAR * 2.2 ? 'ground' : F.refl >= 5 ? 'star' : 'strap'
          : F => F.f0 < .02 ? 'centre'
              : F.f0 < .55 ? 'petal' : F.f0 < .95 ? 'chip' : 'field';
      let roles = faces.map(law);
      /* The corridor band is resolved before anything is asked of it, because two
         rules a cutter would apply both live inside it. A chip big enough to
         stand on — more than a twentieth of the cell — is the ground the whole
         panel stands on, not a chip laid between two flowers. And what is left
         that touches a flower's middle is not a chip either, however much strap
         carries its wall: the wall's share of strap misreads the flowers whose
         points are long against a small heart, a hexagram's point being two
         thirds strap and an octagram's three fifths, and both are still points
         of the star. It is the joint in the wall that says the piece is *inside*
         the flower — a corridor stone can lean on a middle without being cut by
         one, and stays ground. */
      if (!STRAP) {
        for (let i = 0; i < faces.length; i++) {
          if (roles[i] !== 'chip') continue;
          if (faces[i].a > UA * .05) { roles[i] = 'field'; continue; }
          if (!faces[i].f2) continue;
          for (const j of zNbr[i]) if (roles[j] === 'centre') { roles[i] = 'petal'; break; }
        }
      }
      /* A family drawn without joints cannot answer from its walls — then the
         same four questions are answered by the carriage: the rock that holds
         the better half of my edge, and whether that rock is notched. A sawn web
         is not that family: it has three roles and every one of them measured.
         The walls have answered when they named the whole reading — a middle,
         the petals about it, and the ground they all stand on. Short of that the
         family drew no joint to read, which is what the carriage is for. */
      if (!STRAP && !MOT) {
        const named = new Set(roles);
        if (!(named.has('centre') && named.has('petal') && named.has('field'))) {
          const held = new Uint8Array(faces.length);
          for (let i = 0; i < faces.length; i++) {
            const F = faces[i], tot = zNbr[i].length;
            let bi = -1, bc = 0;
            carried[i].forEach((c, j) => { if (c > bc) { bc = c; bi = j; } });
            F.car = tot > 2 && bc >= tot * .5 ? bi : -1;
            F.enc = F.car >= 0 && faces[F.car].refl >= 5;
          }
          for (let i = 0; i < faces.length; i++)
            if (faces[i].enc) held[faces[i].car] = 1;
          roles = faces.map((F, i) => F.refl >= 5 && held[i] ? 'petal'
            : F.enc ? 'centre' : F.refl >= 5 ? 'chip' : 'field');
        }
      }
      /* The set. A panel is laid in *sets*: the centre and the petals about it
         are one thought, and the flower is one colour while its middle is
         another. So every rock is asked which centre it borders — a petal borders
         exactly one — and the name is handed along the adjacency until the whole
         flower carries the hash of its own middle. A web has no flowers and no
         sets: a bar and a joint belong to the region they run through. */
      const hs = F => Math.round(F.cx * 3) * 7 + Math.round(F.cy * 3) * 11;
      const setOf = new Int32Array(faces.length).fill(-1);
      const que = [];
      if (!STRAP) {
        for (let i = 0; i < faces.length; i++)
          if (roles[i] === 'centre') { setOf[i] = hs(faces[i]); que.push(i); }
        for (let qh = 0; qh < que.length; qh++) {
          const i = que[qh];
          for (const j of zNbr[i])
            if (setOf[j] === -1) { setOf[j] = setOf[i]; que.push(j); }
        }
      }
      /* the walls call both of the corridor pieces chips, but a cutter names
         them apart: the one that carries more than a twentieth of the cell is
         the ground the whole panel stands on, the smaller is the chip laid in
         the corridor between two flowers. Asked again here because the carriage
         above replaces the reading outright, and its chips are corridor pieces
         too. */
      for (let i = 0; i < faces.length; i++)
        if (roles[i] === 'chip' && faces[i].a > UA * .05) roles[i] = 'field';
      const bySig = new Map(), types = [];
      for (let i = 0; i < faces.length; i++) {
        const F = faces[i];
        F.typ = F.n + '/' + F.refl + '/' + F.holes + '/' + Math.round(F.a / UA * 240);
        let T = bySig.get(F.typ);
        if (!T) {
          T = {sig: F.typ, n: 0, ta: 0, v: F.n, refl: F.refl, ho: F.holes, role: roles[i]};
          bySig.set(F.typ, T); types.push(T);
        }
        T.n++; T.ta += F.a;
      }
      for (const T of types) T.mean = T.ta / T.n;
      /* White is not a colour in the palette and never was: it is the GROUND, the
         background the whole panel stands on, paved in small named pieces like
         everything else but never fired and never counted as one of the glazes.
         What the kiln fired is laid *on* it, and only where the drawing has a
         figure. That is what the six plates in tools/ref all keep, and it is why
         the ground has its own three stones and its own index space below zero.

         A region — a block of motifs, three across — decides, and the stone inside
         it decides nothing. It decides which two degrees of white check against
         each other under its figures, which of the three flower glazes its petals
         start on, and whether its strapwork is umber or cobalt. That is the
         reversal the panels actually have: the dome of the fountain is white with
         blue stars and the band below is blue with white stars, and the change
         happens at a band, never at a stone.

         The petals are a proper colouring of the flower lattice. `(i + 2j) mod 3`
         changes by one or by two between any two flowers that share an edge, so
         two flowers that touch are never one glaze; the region's rotation is built
         to change by exactly the amounts that keep that true across a boundary,
         which is the only reason a banded floor can still be a paved one. The
         middle is then a fourth glaze — saffron in one flower of four, the dark
         umber in the rest, because saffron is a heart and never an acre. The chip
         in the corridor wears the white degree its region did not pave with: the
         counter-kite, which reads as the ground flowing between the flowers rather
         than as a fifth colour the panel has to carry. */
      const TRI = (PATTERNS.byId(P.pattern).symmetry || '') === 'p6mm';
      const ij = F => {
        /* rounded, never floored: the row spacing is C*sqrt(3)/2 and a quotient
           that comes back 0.999999 is one row short of where the stone is. And the
           half-cell stagger belongs to the triangular lattices alone — a square
           lattice asked for it reports every other column as a row out, which is
           how regions come out as diagonal scars instead of blocks. */
        const j = Math.round(F.cy / (TRI ? u2.h / 2 : u2.h));
        return [Math.round(F.cx / u2.w - (TRI ? j / 2 : 0)), j];
      };
      const mod = (a, n) => ((a % n) + n) % n;
      /* the three glazes a flower may be: everything the key fires that is
         neither saffron, which is a heart, nor umber, which is a middle */
      const PETALS = [0, 1, 3];
      /* A web is filled by the shape and by nothing else. The panel at Darb-e
         Imam keeps one black for every strap, from end to end, one white for
         every star the straps close, and one ochre for all the ground between:
         the colour belongs to the shape, so the same shape is the same stone in
         the fifth cell and in the fiftieth, and a border never falls inside a
         piece. That is the whole of the law, and it is why the floor is named
         before it is painted — a piece the naming does not reach is a piece the
         filling has no colour for.
           The strap is the key's lead glaze, because a web is drawn in one ink.
           The star is the whitest stone, because in the plate the stars are the
           only thing the kiln left unfired. The ground is the deepest of the
           three degrees, because it is the field the panel stands on and not a
           figure on it. */
      const LANE = {strap: 0, star: -1, ground: -3};
      const REG = new Map();
      const regionOf = (i, j) => {
        const ri = Math.floor(i / 3), rj = Math.floor(j / 3), k = ri + '|' + rj;
        let R = REG.get(k);
        if (!R) {
          R = {pair: (ri + rj) & 1, rot: mod(ri + 2 * rj, 3)};
          REG.set(k, R);
        }
        return R;
      };
      /* the lattice place of every flower's own middle, so its petals and its
         heart are one decision and not a dozen */
      const setIJ = new Map();
      if (!STRAP)
        for (let i = 0; i < faces.length; i++)
          if (roles[i] === 'centre') setIJ.set(setOf[i], ij(faces[i]));
      const total = faces.reduce((s, F) => s + F.a, 0) || 1;
      /* A family that lays its figures by name has a centre for every flower,
         and the flower is the unit the cutter decides about: its glaze is
         chosen once, at its own middle, and every stone inside the reach of
         that middle wears it. Asking the region of each piece separately is
         what made one star five colours and a hundred seams. */
      const FIG = MOT && !STRAP ? MOT.map(([mx, my, mr]) =>
        [mx, my, mr || Math.min(u2.w, u2.h) * .28]) : null;
      const figOf = FIG && (F => {
        let best = null, bd = 1e18;
        for (const [mx, my, mr] of FIG) {
          /* the nearest image of the motif, in the plane's own coordinates, so
             the flower at the rim is the same flower as the one at the middle */
          const kx = Math.round((F.cx - mx) / u2.w), ky = Math.round((F.cy - my) / u2.h);
          const ax = mx + kx * u2.w, ay = my + ky * u2.h;
          const d = Math.hypot(F.cx - ax, F.cy - ay);
          if (d < mr && d < bd) { bd = d; best = [ax, ay]; }
        }
        return best;
      });
      /* the three degrees of plaster, sorted so that the shapes a cutter buys
         by the basketful come out one stone every time: the plain rings white,
         the four-sided ones the pale ochre, and what the field leaves over —
         the ties, the bobbins, the long complements of a star — the deep tan. */
      const degOf = s => /^(many|other)/.test(s) || s === 'triangle' ? 2
        : /^(rhombus|square|octagon|star)/.test(s) ? 1 : 0;
      for (let i = 0; i < faces.length; i++) {
        const F = faces[i], r = roles[i];
        F.cls = r;
        /* The set: the basket the piece goes into, and the only boundary a
           chisel is put against. A web has three baskets and no more — strap,
           star, ground — because its pieces are one cut from end to end and the
           saw's stops inside a bar are not baskets. A motif family paves shapes,
           so its basket is the role *and* the shape: a hexagon against a rhombus
           is a border, a hexagon against a hexagon is a joint in one stone. */
        F.set = STRAP ? r : r + ':' + F.shape;
        const fig = figOf ? figOf(F) : null;
        const own = ij(F);
        const s = r === 'petal' ? setIJ.get(setOf[i]) : null;
        const t = fig ? ij({cx: fig[0], cy: fig[1]}) : s || own;
        const R = regionOf(t[0], t[1]);
        const chk = R.pair + ((t[0] + t[1]) & 1);
        F.h = MOT && !STRAP
          /* The tiling reverses by region, the way the plate does: a block of
             four motifs stands on one ground and the block beside it on
             another, and the figure takes the glaze of its own block. The
             corolla between them stays white, because it is the ground the
             stars are laid on and not a figure of the same rank.
               Inside the figure's reach there is now one decision: the flower's
             glaze, and the heart saffron — the one stone the motif's own middle
             falls inside, which is the only piece in the plate fired a second
             colour. The ground is paved by its shape. */
          ? (r === 'strap'
            ? (fig && F.a < P.cell * P.cell * .02 &&
              inRock(F, F.p, fig[0], fig[1]) ? 2
              : mod(R.rot + 2 * R.pair, palette().length - 1))
            : -1 - mod(degOf(F.shape) + R.pair, 3))
          : STRAP ? LANE[r]
          : r === 'petal' ? PETALS[mod(R.rot + t[0] + 2 * t[1], 3)]
          : r === 'centre' ? (mod(t[0] + t[1], 4) === 0 ? 2 : 4)
          : r === 'chip' ? -1 - (R.pair ? 0 : 2)
          : -1 - chk;
      }
      zOrb = {orbits: types.length,
        /* the share of the floor that is background: every stone whose glaze is a
           degree of white rather than something the kiln fired */
        ground: +(faces.reduce((s, F) => s + (F.h < 0 ? F.a : 0), 0) / total).toFixed(4),
        roles: types.map(T => ({cls: T.role, count: T.n, v: T.v, refl: T.refl, ho: T.ho,
          area: Math.round(T.mean), share: +(T.ta / total).toFixed(4)}))
          .sort((p, q) => q.share - p.share)};
      const areaBy = new Array(NBUCK()).fill(0);
      for (let i = 0; i < faces.length; i++) areaBy[hueBuck(faces[i])] += faces[i].a;
      zHue = areaBy.map(a => +(a / total).toFixed(4));
      let pairs = 0, alike = 0;
      for (let i = 0; i < faces.length; i++)
        for (let k = 0; k < zNbr[i].length; k++) {
          const j = zNbr[i][k];
          if (j <= i) continue;
          pairs++; if (faces[i].h === faces[j].h) alike++;
        }
      zMix = pairs ? +(alike / pairs).toFixed(4) : 0;
    } else { zNbr = null; zHue = null; zMix = 0; zOrb = null; }

    /* The joints, drawn after the filling because a joint is a statement about
       two stones, not about one. Every wall of every rock is asked who
       stands across it:

         another set, or nothing at all — the chisel, one mortar wide;
         the same set — a hairline, so the stone is still cut but the cut is
         no longer what the eye is given.

       This is what makes the web one strap instead of a hundred verda chips and
       a rosette one star instead of a hundred notched shards. The saw ran along
       both sides of every line and at every crossing, and each of those cuts
       used to get the same cream break as the border of the rosette. The border
       of the rosette is a shape; the saw's seam is not. */
    (() => {
      const r2f = new Map();
      for (let i = 0; i < faces.length; i++) r2f.set(rootOf[i], i);
      for (let i = 0; i < faces.length; i++) {
        const F = faces[i];
        const jp = new Path2D(), fp = new Path2D();
        const mark = new Uint8Array(F.p.length >> 1);
        let o = 0;
        const runs = (path, want, ex, n) => {
          let all = 0;
          for (let j = 0; j < n; j++) if (ex[j] === want) all++;
          if (!all) return;
          if (all === n) {
            for (let j = 0; j < n; j++) {
              const x = F.p[2 * (o + j)], y = F.p[2 * (o + j) + 1];
              if (j) path.lineTo(x, y); else path.moveTo(x, y);
            }
            path.closePath();
            return;
          }
          for (let j = 0; j < n; j++) {
            /* only a wall whose *previous* wall is not of this kind starts a
               run, so a run is maximal and one stroke covers it */
            if (ex[j] !== want || ex[(j + n - 1) % n] === want) continue;
            path.moveTo(F.p[2 * (o + j)], F.p[2 * (o + j) + 1]);
            for (let k = j; ex[k % n] === want; k++)
              path.lineTo(F.p[2 * (o + (k + 1) % n)], F.p[2 * (o + (k + 1) % n) + 1]);
          }
        };
        for (let k = 0; k < F.rn.length; k++) {
          const n = F.rn[k], ex = new Uint8Array(n);
          for (let j = 0; j < n; j++) {
            const nb = r2f.get(F.nb[o + j]);
            ex[j] = nb === undefined || faces[nb].set !== F.set ? 2 : 1;
            if (ex[j] === 2) { mark[o + j] = 1; mark[o + (j + 1) % n] = 1; }
          }
          runs(jp, 2, ex, n);
          runs(fp, 1, ex, n);
          o += n;
        }
        F.jp = jp; F.fp = fp; F.mk = mark;
        /* the rock is painted to its true edge now; the break is drawn on top
           of it, so the inset the old break needed is the shape itself */
        F.ipath = F.path;
      }
    })();
    fstep = Math.max(48, P.cell * 1.1);
    faceBuck = new Map();
    for (let i = 0; i < faces.length; i++) {
      const k = Math.floor(faces[i].cx / fstep) + '|' + Math.floor(faces[i].cy / fstep);
      let b = faceBuck.get(k);
      if (!b) faceBuck.set(k, b = []);
      b.push(i);
    }
    resetZell();
  }
  const TWO = [0, 1];

  /* The break between two rocks is one chisel wide, everywhere, and every rock
     keeps its shape across it: the outline is offset, not shrunk. The last build
     got both halves wrong, and both halves showed up as the same complaint.

     A vertex is where the two offset edges would meet. At an obtuse corner that
     point sits near the corner; at the acute tip of a star it runs away as
     `d / sin(half-angle)` and past a certain distance it has stopped being a
     point and become a needle the kiln cannot fire. A cutter does not cut
     needles — he breaks the tip off flat. So the miter is allowed to run to
     `MITER` mortar widths and no further, and beyond that the corner is
     truncated: the joint stays exactly one width along every edge and the point
     becomes a small flat. That is a realistic break.

     Second, a rock cannot give up more mortar than it is made of. The inset is
     capped at three tenths of the ring's own inradius, so the smallest piece
     comes out a smaller true copy of itself instead of a chip — and the
     arbitrary one-fifth scale that used to catch those cases is gone, because
     a fixed fraction of a star is not a joint, it is a moat. Three tenths is
     the chisel sized to the stone: a plate's break is a couple of millimetres
     against a ten-centimetre tile, and the web's knots are the smallest stones
     on the floor, so a joint wide enough for the motif floor would eat a knot
     to a third of its face. Where the stone is small the bite is thin; that is
     what a hand-cut panel shows.

     `grow` is for a hole: a rock gives up its mortar to the joint, so an inner
     ring has to move the other way — the hole widens and the stone shrinks. */
  const MITER = 2.1;

  function insetPoly(p, d0, ccw, grow) {
    const n = p.length >> 1;
    if (n < 3) return p.slice();
    let A = 0, per = 0;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      A += p[2 * k] * p[2 * j + 1] - p[2 * j] * p[2 * k + 1];
      per += Math.hypot(p[2 * j] - p[2 * k], p[2 * j + 1] - p[2 * k + 1]);
    }
    A /= 2;
    /* the radius of the largest circle the ring wraps: the deepest a joint can
       be cut into this shape before the two walls of it meet in the middle */
    const rIn = per > 0 ? Math.abs(A) / (per * .5) : 0;
    const d = Math.min(d0, rIn * (grow ? .25 : .3));
    const oA = Math.abs(A);
    const area = a => {
      let s = 0;
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        s += a[2 * k] * a[2 * j + 1] - a[2 * j] * a[2 * k + 1];
      }
      return Math.abs(s) / 2;
    };
    const side = s => {
      const q = new Float32Array(n * 2);
      /* each edge carried inward by d, kept as a point and its own direction so
         two of them can be intersected at the vertex they share */
      const lx = new Float64Array(n), ly = new Float64Array(n);
      const dx = new Float64Array(n), dy = new Float64Array(n);
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        const ax = p[2 * k], ay = p[2 * k + 1];
        const ex = p[2 * j] - ax, ey = p[2 * j + 1] - ay;
        const L = Math.hypot(ex, ey) || 1;
        lx[k] = ax + s * ey / L * d; ly[k] = ay - s * ex / L * d;
        dx[k] = ex; dy[k] = ey;
      }
      for (let k = 0; k < n; k++) {
        const e0 = (k - 1 + n) % n;
        const vx = p[2 * k], vy = p[2 * k + 1];
        const den = dx[e0] * dy[k] - dx[k] * dy[e0];
        let ox = 0, oy = 0;
        if (Math.abs(den) > 1e-7 * (Math.hypot(dx[e0], dy[e0]) * Math.hypot(dx[k], dy[k]) || 1)) {
          const t = ((lx[k] - lx[e0]) * dy[k] - (ly[k] - ly[e0]) * dx[k]) / den;
          ox = lx[e0] + t * dx[e0] - vx;
          oy = ly[e0] + t * dy[e0] - vy;
        } else {
          /* the two edges run together: there is no corner to mitre, so the
             vertex simply steps inward the way both of its edges did */
          ox = (s * (dy[e0] / (Math.hypot(dx[e0], dy[e0]) || 1) + dy[k] /
                (Math.hypot(dx[k], dy[k]) || 1)) * d) * .5;
          oy = (-s * (dx[e0] / (Math.hypot(dx[e0], dy[e0]) || 1) + dx[k] /
                (Math.hypot(dx[k], dy[k]) || 1)) * d) * .5;
        }
        const ml = Math.hypot(ox, oy), cap = MITER * d;
        if (ml > cap) { const f = cap / (ml || 1e-9); ox *= f; oy *= f; }
        q[2 * k] = vx + ox; q[2 * k + 1] = vy + oy;
      }
      return q;
    };
    /* The walk's orientation is a convention, not a promise, and the wrong sign
       does not fail loudly: it *expands* the rock over its neighbours' mortar.
       So both sides are cut and the one that moved the right way is kept — in
       for the stone, out for the hole. */
    const q1 = side(ccw ? -1 : 1), q2 = side(ccw ? 1 : -1);
    const a1 = area(q1), a2 = area(q2);
    const best = grow ? (a2 > a1 ? q2 : q1) : (a2 < a1 ? q2 : q1);
    const bA = grow ? Math.max(a1, a2) : Math.min(a1, a2);
    /* the kept side has to have actually moved the right way, and not moved so
       far that it went through the shape and came out the other side */
    const ok = grow ? (bA > oA * 1.002 && bA < oA * 4)
                    : (bA < oA * .998 && bA > oA * .06);
    if (!ok) {
      /* nothing sane came out of the offset — a ring wound on itself, or one
         thinner than its own mortar. Fall back on the bevel: the same mortar
         as a share of the shape, so the piece is a true copy and not a chip. */
      const q = new Float32Array(n * 2);
      const R = Math.max(rIn, 1e-6);
      const f = grow ? 1 + Math.min(.5, d / R) : Math.max(.5, 1 - Math.min(.5, d / R));
      let rx = 0, ry = 0;
      for (let k = 0; k < n; k++) { rx += p[2 * k]; ry += p[2 * k + 1]; }
      rx /= n; ry /= n;
      for (let k = 0; k < n; k++) {
        q[2 * k] = rx + (p[2 * k] - rx) * f;
        q[2 * k + 1] = ry + (p[2 * k + 1] - ry) * f;
      }
      return q;
    }
    return best;
  }
  /* a rock with a hole in it is one polygon with several rings, and a point is
     in it as many times as it is in rings: odd is stone, even is the joint, the
     neighbouring rock or the plaster */
  function inRing(p, o, n, x, y) {
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = p[2 * (o + i)], yi = p[2 * (o + i) + 1];
      const xj = p[2 * (o + j)], yj = p[2 * (o + j) + 1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function inRock(F, p, x, y) {
    let c = 0, o = 0;
    for (let k = 0; k < F.rn.length; k++) {
      if (inRing(p, o, F.rn[k], x, y)) c++;
      o += F.rn[k];
    }
    return (c & 1) === 1;
  }

  /* ── laying the floor ───────────────────────────────────────────────── */
  /* `P.spread` is the order the rocks arrive in, and it is the whole difference
     between a floor being laid and a floor appearing: the same shapes in the
     same glazes read as a setter working the room on the bias, as water from a
     struck basin, as courses run one way then back, or as four setters at four
     corners meeting in the middle. */
  function spreadKey(F, i) {
    switch (P.spread) {
      case 'radial':
        return Math.hypot(F.cx - W / 2, F.cy - H / 2);
      case 'rows': {
        const row = Math.floor(F.cy / (P.cell * .9));
        return row * 1e6 + (row & 1 ? W - F.cx : F.cx);
      }
      case 'scatter':
        return frnd(i, 9);
      case 'corners':
        return Math.min(
          Math.hypot(F.cx, F.cy), Math.hypot(W - F.cx, F.cy),
          Math.hypot(F.cx, H - F.cy), Math.hypot(W - F.cx, H - F.cy));
      default:
        return F.cx + F.cy * .62;
    }
  }

  function resetZell() {
    const n = faces.length;
    zq = new Int32Array(n);
    zdone = new Uint8Array(n);
    zpend = new Uint8Array(n);
    const ord = new Array(n);
    for (let i = 0; i < n; i++) ord[i] = i;
    ord.sort((a, b) => spreadKey(faces[a], a) - spreadKey(faces[b], b));
    for (let i = 0; i < n; i++) zq[i] = ord[i];
    /* the arrival rank of every rock, kept so the harness can be told whether
       what is down is the *front* of the sweep or a random sampling of it */
    if (!zrk || zrk.length !== n) zrk = new Int32Array(n);
    for (let i = 0; i < n; i++) zrk[ord[i]] = i;
    zqPos = 0; zowe = 0; laidN = 0;
    zpri.length = 0;
    zrate = n / Math.max(1, P.pace);
    if (zctx) zctx.clearRect(0, 0, W, H);
  }

  const MORTAR = '#d8cfb6';

  function layRock(f) {
    if (!day) return;
    const F = faces[f], cell = P.cell;
    /* the batch jitter: rocks cut from the same glaze batch are never the same
       value, and without it a field of one hue reads as a print */
    const c = shade(rockBase(rockHex(F)), (frnd(f, 7) - .5) * .18 * P.grain / 100);
    zctx.globalCompositeOperation = 'source-over';
    zctx.lineJoin = 'round';
    zctx.lineCap = 'round';
    const r = F.r;
    /* a chip smaller than a fingernail cannot carry a crackle — the kiln is for
       the rocks big enough to show it, and skipping it for the grit is most of
       the laying cost saved */
    const big = r >= cell * .24;
    const T = P.tex;
    if (T === 'matte') texMatte(F, c, cell);
    else if (T === 'faceted') texFacet(F, f, c, cell);
    else if (T === 'craze') texCraze(F, f, c, cell, big);
    else if (T === 'inlay') texInlay(F, f, c, cell);
    else if (T === 'veined') texVein(F, f, c, cell, big);
    else texGlaze(F, f, c, cell, big);
    /* the break, drawn last and only where there is one to draw. A rock laid
       after its neighbour paints over the neighbour's half of their joint and
       then strokes it again from its own side, so the sweep order never decides
       whether a line exists. */
    /* The break, drawn last and only where there is one to draw. Two rules the
       old centred stroke broke:

         it is drawn *inside* this rock, clipped to it, so a thin bar is never
         widened by the joint its fat neighbour can afford — the field gives the
         room, the strap keeps its width;
         and a rock laid after its neighbour cannot erase the neighbour's
         break, because neither of them ever painted outside itself.

       `F.w` is twice the area over the boundary: the width of the strip this
       piece is. A chisel may take an eighth of that and no more. */
    const gF = Math.min(zJoint, F.w * .14);
    zctx.save();
    zctx.clip(F.path);
    zctx.globalAlpha = 1;
    zctx.strokeStyle = MORTAR;
    zctx.lineWidth = gF * 2;
    zctx.stroke(F.jp);
    bevel(F, c, cell);
    zctx.restore();
    zctx.globalAlpha = 1;
  }

  /* the six surfaces. Everything is drawn once, into the ground, at lay time and
     clipped to the rock: a texture that moved would be a screen door, and a
     texture painted per frame over two thousand rocks is a frame budget.
     `P.relief` is how much the cut edge catches the light, and it scales the
     contrast of all of them — the same floor readable as flat tile or as
     hand-chiselled stone without changing which surface it is. */
  const rel = () => P.relief / 100;

  function texMatte(F, c, cell) {
    zctx.globalAlpha = .96;
    zctx.fillStyle = c;
    zctx.fill(F.ipath);
    zctx.globalAlpha = .5 * rel();
    zctx.strokeStyle = shade(c, -.5);
    zctx.lineWidth = Math.max(.55, cell * .007);
    zctx.stroke(F.jp);
    /* The seams inside a set are cuts the saw made and the cutter never named.
       They are still drawn — a floor with no joint in it is a printed sheet,
       not stone — but at a fifth of the chisel's weight and half its width, so
       the eye reads the shapes first and the tile-work second. */
    zctx.globalAlpha = .16 * rel();
    zctx.lineWidth = Math.max(.4, cell * .0035);
    zctx.stroke(F.fp);
  }

  function texGlaze(F, f, c, cell, big) {
    const r = F.r, k = rel();
    const g = zctx.createLinearGradient(F.cx - r, F.cy - r, F.cx + r, F.cy + r);
    g.addColorStop(0, shade(c, .18 * k));
    g.addColorStop(.55, c);
    g.addColorStop(1, shade(c, -.3 * k));
    zctx.globalAlpha = .96;
    zctx.fillStyle = g;
    zctx.fill(F.ipath);
    if (!big) return;
    zctx.save();
    zctx.clip(F.ipath);
    crackle(F, f, c, cell, 2 + ((frnd(f, 1) * 3) | 0), .14, 1, 0);
    pits(F, f, c, cell);
    pool(F, c, r);
    zctx.restore();
    /* the chipped corner: no hand-cut rock keeps every vertex the drawing asked
       for, and one notch is what sells the piece as stone rather than vector */
    chip(F, f, r, cell);
  }

  /* the chiselled one: planes from the centre out to each arris, so every facet
     takes a different amount of the sun and the piece reads as solid instead of
     printed. Drawn under the rock's own clip, so a star keeps its silhouette and
     not its convex hull. */
  function texFacet(F, f, c, cell) {
    zctx.globalAlpha = .96;
    zctx.fillStyle = c;
    zctx.fill(F.ipath);
    zctx.save();
    zctx.clip(F.ipath);
    const n = F.on, o = F.oo, k = rel();
    for (let t = 0; t < n; t++) {
      const u = (t + 1) % n;
      zctx.beginPath();
      zctx.moveTo(F.cx, F.cy);
      zctx.lineTo(F.p[2 * (o + t)], F.p[2 * (o + t) + 1]);
      zctx.lineTo(F.p[2 * (o + u)], F.p[2 * (o + u) + 1]);
      zctx.closePath();
      zctx.globalAlpha = .92;
      zctx.fillStyle = shade(c, ((t & 1) ? .2 : -.24) * k * (1 - .35 * frnd(f, 500 + t)));
      zctx.fill();
    }
    zctx.restore();
  }

  /* the crazed face: a kiln-cooled glaze does not crack in twos and threes, it
     goes all over in a net of hairlines, and the net is what the eye reads
     first. Measured against the glazed face, which shares the crackle helper,
     craze has to win on the *number* of lines and their darkness — one pass at
     seven cracks and a ninth of a cell wide was a smear, and the two surfaces
     came back indistinguishable (hf 1.17 against the glaze's 1.24). Two crossed
     passes, twice the cracks, at hairline width and twice the contrast. */
  function texCraze(F, f, c, cell, big) {
    zctx.globalAlpha = .96;
    zctx.fillStyle = c;
    zctx.fill(F.ipath);
    if (big) {
      zctx.save();
      zctx.clip(F.ipath);
      const nc = 10 + ((frnd(f, 900) * 8) | 0);
      crackle(F, f, c, cell, nc, .15, 1.05, 11);
      crackle(F, f, c, cell, (nc * .7) | 0, .09, .8, 47);
      zctx.restore();
    }
    zctx.globalAlpha = .34 * rel();
    zctx.strokeStyle = shade(c, -.44);
    zctx.lineWidth = Math.max(.5, cell * .006);
    zctx.stroke(F.jp);
  }

  /* a plate set inside a band, the way a hardstone inlay carries its own border.
     The plate is the rock scaled about its centre — good enough for a shape the
     drawing already made star-shaped — and it is clipped to the stone, so it can
     never bleed over the joint or over a hole. */
  function texInlay(F, f, c, cell) {
    const k = rel();
    zctx.globalAlpha = .96;
    zctx.fillStyle = shade(c, -.3 * k - .08);
    zctx.fill(F.ipath);
    const ip = innerPath(F, .7 + frnd(f, 910) * .1);
    zctx.save();
    zctx.clip(F.ipath);
    zctx.fillStyle = shade(c, .26 * k + .08);
    zctx.fill(ip);
    zctx.globalAlpha = .5 * k;
    zctx.strokeStyle = shade(c, -.55);
    zctx.lineWidth = Math.max(.5, cell * .006);
    zctx.stroke(ip);
    zctx.restore();
    zctx.globalAlpha = .6 * k;
    zctx.strokeStyle = shade(c, .55);
    zctx.lineWidth = Math.max(.5, cell * .006);
    zctx.stroke(F.ipath);
  }

  /* marbled: the colour drawn through the body in long soft streaks, which is
     what a stone that was quarried rather than cast looks like. */
  function texVein(F, f, c, cell, big) {
    const r = F.r, k = rel();
    zctx.globalAlpha = .96;
    zctx.fillStyle = c;
    zctx.fill(F.ipath);
    if (!big) return;
    zctx.save();
    zctx.clip(F.ipath);
    const nv = 3 + ((frnd(f, 930) * 3) | 0), a0 = frnd(f, 940) * 3.1416;
    zctx.lineCap = 'round';
    for (let t = 0; t < nv; t++) {
      const off = (t / nv - .5) * r * 2.1, ph = frnd(f, 970 + t) * 3;
      zctx.beginPath();
      for (let s = 0; s <= 6; s++) {
        const u = -r * 1.3 + s / 6 * r * 2.6;
        const v = off + Math.sin(u / (r * .7) + ph) * r * .13;
        const x = F.cx + Math.cos(a0) * u - Math.sin(a0) * v;
        const y = F.cy + Math.sin(a0) * u + Math.cos(a0) * v;
        if (s) zctx.lineTo(x, y); else zctx.moveTo(x, y);
      }
      zctx.strokeStyle = t & 1 ? shade(c, .34 * k + .08) : shade(c, -.26 * k - .06);
      zctx.globalAlpha = .28 - t * .03;
      zctx.lineWidth = r * (.1 + frnd(f, 950 + t) * .2);
      zctx.stroke();
    }
    zctx.restore();
    zctx.lineCap = 'round';
  }

  /* one crazing net: `nc` runs of broken line, each a few segments, laid in the
     light or the dark of the glaze so the crack reads either as a ridge or as a
     seam. Every one of these is keyed by the rock's own index, so a struck rock
     that comes back is the same piece of stone with the same cracks in the same
     places. `salt` is what gives a different surface a different net. */
  function crackle(F, f, c, cell, nc, op, wMul, salt) {
    const r = F.r, i = f + salt * 1000003;
    zctx.lineCap = 'round';
    for (let k = 0; k < nc; k++) {
      const t = frnd(i, 10 + k) * 6.2832, r0 = frnd(i, 40 + k) * r * .5;
      let x = F.cx + Math.cos(t) * r0, y = F.cy + Math.sin(t) * r0;
      let a = frnd(i, 80 + k) * 6.2832;
      zctx.beginPath();
      zctx.moveTo(x, y);
      const seg = 3 + ((frnd(i, 60 + k) * 3) | 0);
      for (let s = 0; s < seg; s++) {
        a += (frnd(i, 100 + k * 8 + s) - .5) * 1.6;
        const L = r * (.16 + frnd(i, 160 + k * 8 + s) * .3);
        x += Math.cos(a) * L; y += Math.sin(a) * L;
        zctx.lineTo(x, y);
      }
      zctx.strokeStyle = frnd(i, 200 + k) > .5 ? shade(c, .45) : shade(c, -.5);
      zctx.globalAlpha = (op + frnd(i, 220 + k) * op * 1.2) * (.4 + rel());
      zctx.lineWidth = Math.max(.6, cell * .009 * wMul);
      zctx.stroke();
    }
    zctx.lineCap = 'round';
  }

  function pits(F, f, c, cell) {
    const r = F.r, np = 3 + ((frnd(f, 2) * 5) | 0);
    zctx.fillStyle = shade(c, -.55);
    for (let k = 0; k < np; k++) {
      const t = frnd(f, 300 + k) * 6.2832, rr = Math.sqrt(frnd(f, 320 + k)) * r * .8;
      zctx.globalAlpha = .14 + frnd(f, 340 + k) * .2;
      zctx.beginPath();
      zctx.arc(F.cx + Math.cos(t) * rr, F.cy + Math.sin(t) * rr,
        Math.max(.45, cell * .006 * (.5 + frnd(f, 360 + k))), 0, 6.2832);
      zctx.fill();
    }
  }

  /* glaze pools where the brush turned, top-left of the rock, because the glaze
     is what catches the light and a matte fill reads as paint */
  function pool(F, c, r) {
    const px = F.cx - r * .3, py = F.cy - r * .34;
    const pg = zctx.createRadialGradient(px, py, 0, px, py, r * .95);
    pg.addColorStop(0, shade(c, .62));
    pg.addColorStop(1, 'rgba(255,255,255,0)');
    zctx.globalAlpha = .24 * (.3 + rel() * .7);
    zctx.fillStyle = pg;
    zctx.fillRect(F.cx - r * 1.5, F.cy - r * 1.5, r * 3, r * 3);
  }

  function chip(F, f, r, cell) {
    const n = F.on, o = F.oo;
    /* a chip is a corner broken off where someone could see the corner: a notch
       at a vertex the strap runs straight through would be a bite out of
       nothing, and it is what made a continuous band look like a sawn one */
    const cand = [];
    for (let j = 0; j < n; j++) if (F.mk[o + j]) cand.push(j);
    if (!cand.length) return;
    const ci = cand[(frnd(f, 3) * cand.length) | 0],
      cj = (ci + 1) % n, cp = (ci - 1 + n) % n;
    const v0x = F.p[2 * (o + ci)], v0y = F.p[2 * (o + ci) + 1];
    let d1x = F.p[2 * (o + cj)] - v0x, d1y = F.p[2 * (o + cj) + 1] - v0y;
    const l1 = Math.hypot(d1x, d1y) || 1; d1x /= l1; d1y /= l1;
    let d2x = F.p[2 * (o + cp)] - v0x, d2y = F.p[2 * (o + cp) + 1] - v0y;
    const l2 = Math.hypot(d2x, d2y) || 1; d2x /= l2; d2y /= l2;
    const ch = Math.min(r * .34, cell * .05) * (.5 + frnd(f, 4));
    zctx.globalAlpha = .95;
    zctx.fillStyle = MORTAR;
    zctx.beginPath();
    zctx.moveTo(v0x, v0y);
    zctx.lineTo(v0x + d1x * ch, v0y + d1y * ch);
    zctx.lineTo(v0x + (d1x + d2x) * ch * .42, v0y + (d1y + d2y) * ch * .42);
    zctx.lineTo(v0x + d2x * ch, v0y + d2y * ch);
    zctx.closePath();
    zctx.fill();
  }

  function innerPath(F, t) {
    if (F.plate) return F.plate;
    const ip = new Path2D();
    let o = 0;
    for (let k = 0; k < F.rn.length; k++) {
      const n = F.rn[k];
      for (let j = 0; j < n; j++) {
        const x = F.cx + (F.q[2 * (o + j)] - F.cx) * t;
        const y = F.cy + (F.q[2 * (o + j) + 1] - F.cy) * t;
        if (j) ip.lineTo(x, y); else ip.moveTo(x, y);
      }
      ip.closePath();
      o += n;
    }
    F.plate = ip;
    return ip;
  }

  function bevel(F, c, cell) {
    /* the bevel: the cut face catches the light along its own edge — which is
       only the edge a chisel was put against, not every seam the saw left */
    zctx.globalAlpha = .4 * rel();
    zctx.strokeStyle = shade(c, .55);
    zctx.lineWidth = Math.max(.6, cell * .007);
    zctx.stroke(F.jp);
    zctx.globalAlpha = 1;
  }

  function layZell(dtms) {
    /* Old daylight rock-sweeping floor disabled */
    return;
  }

  /* A click on the ground breaks the rock under the hand and shakes the ones
     around it loose: they are lifted out of the floor and laid again, nearest
     first, so the crater refills rock by rock from the point of the strike. A
     rock already waiting to be laid is not broken twice — a second press inside
     the same relaying only makes it flash, which is the interference rule the
     scour wave already follows. */
  function breakRock(x, y, now) {
    if (!day || !zctx || !faces.length || !faceBuck) return 0;
    const R = P.cell * 1.15;
    const rr = Math.ceil((R + zRad) / fstep);
    const c0 = Math.floor(x / fstep), d0 = Math.floor(y / fstep);
    const hit = [];
    for (let gy = d0 - rr; gy <= d0 + rr; gy++)
      for (let gx = c0 - rr; gx <= c0 + rr; gx++) {
        const b = faceBuck.get(gx + '|' + gy);
        if (!b) continue;
        for (let k = 0; k < b.length; k++) {
          const f = b[k], F = faces[f];
          const d = Math.hypot(F.cx - x, F.cy - y);
          if (d > R + F.r) continue;
          /* a motif with a joint in it is several rings, and the click point can
             land in the joint while still standing on the rock's bounding disc */
          if (d > R && !inRock(F, F.p, x, y)) continue;
          hit.push({f: f, d: d});
        }
      }
    if (!hit.length) return 0;
    hit.sort((a, b) => a.d - b.d);
    zctx.globalCompositeOperation = 'destination-out';
    zctx.globalAlpha = 1;
    let broke = 0;
    for (let k = hit.length - 1; k >= 0; k--) {
      const f = hit[k].f, F = faces[f];
      if (zpend[f]) continue;
      zctx.fill(F.path);
      if (zdone[f]) { zdone[f] = 0; laidN--; }
      zpend[f] = 1;
      /* `hit` is nearest-first, so pushing it back-to-front leaves the queue
         handing the nearest rock back first */
      zpri.push(f);
      broke++;
    }
    zctx.globalCompositeOperation = 'source-over';
    return broke;
  }

  let parts = [], claimed = 0;
  /* A strap belongs to the first current that lays it, and every current that
     comes after adopts that hue instead of its own. Two differently coloured
     strokes over the same line average toward white, and with persistence at
     a hundred the average never fades — a web painted that way dries grey. */
  function claimStrap(p) {
    if (claim[p.e]) p.c = claim[p.e] - 1;
    else {
      claim[p.e] = p.c + 1; claimed++;
      /* the strand is laid now, so it leaves the hunt list where it stands */
      const k = unPos[p.e], last = unList.length - 1;
      unList[k] = unList[last]; unPos[unList[k]] = k; unList.pop(); unPos[p.e] = -1;
    }
  }
  /* `avoid` is the cursor's own disc. A current that dies under the pointer has
     to come back somewhere the pointer is not, or the flee is one long
     suicide: the web refills from the rim of the dark bite inward, which is
     what makes the click read as a kill instead of a reshuffle. */
  function spawn(p, avoid) {
    let i = live[(rnd() * live.length) | 0], force = -1;
    /* The tail. A random walk covers a lattice fast and then crawls: the
       strands still missing late in a visit are the ones no route happened to
       pass, and on a web as dense as the twelve-ray one that plateaus a visit
       short of one — 15 of 49,439 still dark after two and a half minutes,
       while the girih web finishes in twenty seconds. So a current that is
       reborn late is *placed* on a strand nobody has laid and runs it from one
       end. The share of them given an address is the share of the web already
       laid, so the opening swarm is untouched and only the last few members of
       a long visit are sent anywhere in particular. */
    if (unList.length && rnd() < claimed / (edge.length || 1)) {
      const e = unList[(rnd() * unList.length) | 0], n = node[edge[e][0]];
      if (!avoid || Math.hypot(n[0] - avoid.x, n[1] - avoid.y) > avoid.r) {
        i = edge[e][0]; force = e;
      }
    }
    if (avoid && force < 0) for (let t = 0; t < 14; t++) {
      const c = live[(rnd() * live.length) | 0], n = node[c];
      if (Math.hypot(n[0] - avoid.x, n[1] - avoid.y) > avoid.r) { i = c; break; }
    }
    let q = (rnd() * adj[i].length) | 0;
    if (force >= 0) for (let o = 0; o < adjE[i].length; o++) if (adjE[i][o] === force) { q = o; break; }
    p.i = i;
    p.j = adj[i][q];
    p.e = adjE[i][q];
    const d = Math.hypot(node[p.j][0] - node[i][0], node[p.j][1] - node[i][1]);
    p.len = Math.max(1, d);
    p.t = 0;
    p.c = (rnd() * 5) | 0;
    claimStrap(p);
    p.v = .55 + rnd() * .8;
    p.life = 40 + rnd() * 220;
    p.age = rnd() * p.life;
    p.px = node[i][0]; p.py = node[i][1];
    return p;
  }
  function syncCount(burst) {
    const want = P.traces * (burst || 1);
    const n = Math.max(40, Math.round(want * Math.min(1.6, Math.max(.45, W / 1300))));
    while (parts.length < n) parts.push(spawn({}));
    if (parts.length > n) parts.length = n;
  }

  /* Three canvases, because the ink, the wake and the halo are three different
     promises: the ink is the record and has to survive every frame, the wake is
     where a current is *now* and has to be gone by the next one, and the halo is
     the record *seen through light* — a copy of the ink, blurred, laid behind it,
     so the glow around the moucharabieh is exactly the colour that fills it and
     is absent wherever the lattice is still empty. Drawing the last two into the
     record is what made a long exposure read as fog — a wake laid at two
     hundredths of an alpha, sixty times a second, over a canvas that never
     clears, is a slow grey stain with a bright spot in it. */
  let cv = null, ctx = null, bl = null, bctx = null, hl = null, hctx = null;

  /* The halo is not painted, it is *copied*: the ink buffer already holds one
     colour per walked strap and nothing at all where the web is still empty, so
     a blurred copy of it is light around the lattice in the colour that fills
     it, by construction. Two copies at the rail's alpha rather than one, because
     a six-pixel blur spends most of what it is given — a single pass at .58
     measures as painted and photographs as nothing. */
  function paintHalo() {
    if (!hctx) return;
    hctx.clearRect(0, 0, W, H);
    const h = P.halo / 100;
    if (h <= .01) return;
    hctx.globalAlpha = h;
    hctx.drawImage(cv, 0, 0, W, H);
    hctx.drawImage(cv, 0, 0, W, H);
    hctx.globalAlpha = 1;
  }

  /* The cursor lays no light of its own. What it does is kindle the straps it
     runs over: each takes a band of the hue *that strap was walked in* and a
     spine of the same hue lifted toward white, on the wake layer, which is
     wiped before every frame — so the flare can never settle into the record,
     and what follows the hand is the lattice cooling down behind it.
     `over 100` is still the measure: the Halo rail's ceiling is one saturated
     copy of the whole ink buffer, and a near-white spine laid at full alpha on
     a line is brighter than anything that rail can ask for. Strength comes
     from the alpha and from the layer's own blur, never from the width. A wide
     band was tried and measured: it bought +2 units of lift and paid 12 points
     of hue agreement (87 % → 75 %, mean Δhue 23° → 43°), because a band that
     spans six pixels of ground reaches the neighbour's strap and `lighter`
     averages the two. The colour is the ask here, so the bands stay tight and
     the halo is the blur's job. */
  const FLARE = [.18, .46, .80], FLARE_W = [1.2, 1.7, 2.3];
  function paintFlare(flare, flareN, pal) {
    if (!bctx) return;
    const hot = hotPal(pal);
    bctx.globalCompositeOperation = 'lighter';
    bctx.lineCap = 'butt';
    for (let t = 0; t < 3; t++) {
      const k = Math.min(1, FLARE[t] * CUR_HALO);
      for (let i = 0; i < 5; i++) {
        if (!flareN[i][t]) continue;
        bctx.lineWidth = Math.max(1.4, P.width * FLARE_W[t]);
        bctx.globalAlpha = k * .62;
        bctx.strokeStyle = pal[i];
        bctx.stroke(flare[i][t]);
        bctx.lineWidth = Math.max(1.1, P.width * 1.1);
        bctx.globalAlpha = k;
        bctx.strokeStyle = hot[i];
        bctx.stroke(flare[i][t]);
      }
    }
    bctx.lineCap = 'round';
    bctx.globalAlpha = 1;
    bctx.globalCompositeOperation = 'source-over';
  }

  /* off until the page says the hero is on the wall: a direct load of any other
     route must not open on a running field just because boot preceded the
     route's first setActive */
  let fieldActive = false, paused = false, nightDirty = false, extZell = false, zlEl = null;

  function resize(w, h) {
    W = Math.max(1, Math.round(w)); H = Math.max(1, Math.round(h));
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (day && extZell) {
      if (cv) { cv.width = 1; cv.height = 1; }
      if (bl) { bl.width = 1; bl.height = 1; }
      if (hl) { hl.width = 1; hl.height = 1; }
      parts.length = 0;
      rings = []; shocks = []; heal = [];
      ptrPath.length = 0;
      nightDirty = true;
      return;
    }
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (bctx) {
      bl.width = cv.width; bl.height = cv.height;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.lineCap = 'round'; bctx.lineJoin = 'round';
    }
    if (hctx) {
      hl.width = cv.width; hl.height = cv.height;
      hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (zctx) {
      zl.width = cv.width; zl.height = cv.height;
      zctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      zctx.lineJoin = 'round';
    }
    if (day && PATTERNS.byId(P.pattern).sourcePlate) {
      parts.length = 0;
      rings = []; shocks = []; heal = [];
      ptrPath.length = 0;
      nightDirty = true;
      return;
    }
    nightDirty = false;
    buildGraph();
    parts.length = 0;
    rings = []; shocks = []; heal = [];
    /* the canvas box moved, so every remembered pointer position is a point in
       the old geometry — and the rect is re-read per event, so the trail will
       rebuild itself from the next move onward */
    ptrPath.length = 0;
    syncCount();
    parts.forEach(p => spawn(p));
    /* sizing the canvas wipes it, and the ResizeObserver that gets the hero its
       final width fires after attach — so with the loop parked for reduced
       motion the exposure has to be redrawn here, or the visitor sees nothing */
    if (!running) drawStill();
  }

  /* ── the loop ───────────────────────────────────────────────────────── */
  let raf = 0, visible = true, last = 0, kf = 0;
  let fadeOwed = 0, energy = 0, lit = true;
  const ptr = { x: -1e4, y: -1e4, on: 0, want: 0 };
  /* The cursor's own history: where the pointer actually was, not where it is.
     Sampled per event and pruned by age, so a slow drag leaves a short, dense
     trail and a flick leaves a long thin one — both of them the same length of
     time, which is what makes the light read as the gesture. */
  const ptrPath = [];
  const PTR_MS = 520, PTR_N = 26, CUR_HALO = 2;

  function shouldRun() {
    return booted && running && fieldActive && !paused && visible && !document.hidden && !(day && extZell);
  }
  function syncLoop() {
    if (shouldRun()) {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    }
  }

  function step(now) {
    raf = 0;
    const raw = last ? Math.max(0, now - last) : 0;
    last = now;
    const dtms = Math.min(64, raw);
    if (!shouldRun()) return;
    if (dtms <= 0) {
      if (shouldRun()) raf = requestAnimationFrame(step);
      return;
    }
    const dt = dtms / 16.667;
    /* one stamp per frame, and never zero: the strap tables are keyed by it,
       so a frame's marks expire by being older rather than by being cleared */
    kf++;

    ptr.on += (ptr.want - ptr.on) * Math.min(1, .12 * dt);

    /* Daylight is a floor, not a field. The currents do not run, do not decay,
       do not kindle and do not answer the hand here — they are simply not part
       of this key, which is why the branch is at the top of the frame and not a
       dimmer on the layers. What survives is the mason's own work: the sweep
       that lays the rocks, which runs on the same frame clock as the currents do
       at night. The walk is left where it was, so flipping back to night resumes
       the same shoal rather than a restarted one. */
    if (day) { layZell(raw); if (shouldRun()) raf = requestAnimationFrame(step); return; }

    /* Settle: a roll is given more currents at a faster walk than it is asked to
       keep, and the surplus drains with a half-life the dial owns. The page opens
       busy and dries into a stable web, so the exposure a visitor leaves is the
       same one whether they arrived during the burst or stayed through it.
       The clock is the real elapsed time, not the clamped one the walk uses:
       the clamp is there so a tab coming back from the background cannot jump
       forty edges in a frame, but a settle that borrowed it would stall for
       exactly as long as the machine runs slow, and a field on a phone would
       never calm down at all. */
    energy = P.settle > 0 ? energy * Math.pow(.5, Math.min(2000, raw) / (1600 + P.settle * 90)) : 0;
    const rush = 1 + (P.settle / 100) * 1.15 * energy;
    syncCount(1 + (P.settle / 100) * .95 * energy);

    /* The persistence pass is a multiply on an 8-bit premultiplied buffer, and
       a multiply that small cannot finish: it stalls as soon as x*f < .5, at a
       channel value of .5/f, and a stalled pixel is equal in all three
       channels — which is the grey skeleton every walked strap left behind,
       and why a longer persistence bought a *brighter* grey rather than a
       longer trail. Owing the decay and paying it in fewer, larger passes
       keeps the same time constant and pins the floor near ten levels, a
       decade below the eye. At the top of the rail nothing is owed at all:
       100% means the ink is not meant to leave. */
    const fadePer = .30 * Math.pow(1 - P.persist / 100, 1.7);
    fadeOwed += fadePer * dt;
    if (fadeOwed >= .05) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,' + Math.min(1, fadeOwed).toFixed(4) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      fadeOwed = 0;
    }

    const fleeOn = lit ? ptr.on : 0;
    /* the cursor reaches one cell of the net and no further: the zone is the
       ceiling's own measure, so a fine web is parted by a fine hand and a coarse
       one by a coarse one, instead of a fixed disc that swamps the smaller */
    const reach = P.cell * .8, reach2 = reach * reach;
    /* The flare reaches a little further than the flight: the hand parts the
       currents it stands on, so the kindle disc has to cover the straps under
       the cleared centre. One cell, not one and a half — the ask is a struck
       line under the hand, not a lit patch of lattice around it. */
    const kindle = P.cell * 1.0, kindle2 = kindle * kindle;

    /* A click is a second repeller, and it moves. Its radius is the ring's own
       front — the same clock, the same distance — so the parting and the light
       travel together, and it lingers a moment past the front so the web closes
       on the wave rather than the instant the disc was punched. Each press
       keeps its own, so a second click does not steal the first one's wave:
       they overlap, and a current is turned by whichever front owns it. */
    for (let s = shocks.length - 1; s >= 0; s--)
      if ((now - shocks[s].t0) / 1000 >= shocks[s].travel + shocks[s].hold) shocks.splice(s, 1);

    /* Routing the currents out of the cursor's reach stays; what the cursor
       leaves behind is no longer a hole, and it is no longer a light of its own
       either. What it does is kindle: every strap the hand crosses burns for a
       moment in the hue that strap was walked in, brightest where a current is
       actually riding it, on the wake layer — which is wiped before every
       frame, so the flare can never settle into the record the way the carve
       tore a hole in it. The trail a visitor sees is the lattice cooling down
       behind the hand. */

    /* Saturation: the walk is a way of *drawing* the ceiling, and once every
       strap has been laid the drawing is finished. The web then earns its rest:
       the speed eases to a crawl as the last dark strand is claimed, so a long
       visit ends on a stable, barely breathing background rather than the same
       swarm that opened it. The curve is cubic because a net 70% walked is not
       70% done — the strands still missing are the ones nobody has reached, and
       the field should keep working for them until they are gone. */
    const sat = edge.length ? Math.min(1, claimed / edge.length) : 0;
    const spd = P.speed * 46 * dt * rush * (1 - .92 * sat * sat * sat);
    const paths = [0, 1, 2, 3, 4].map(() => new Path2D());
    /* five hues by three strengths: the hand does not lay one light over the
       web, it kindles the straps it runs over, and each answers in the colour
       its own line was walked in */
    const flare = [0, 1, 2, 3, 4].map(() => [new Path2D(), new Path2D(), new Path2D()]);
    const flareN = [0, 1, 2, 3, 4].map(() => [0, 0, 0]);

    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      let boost = 1;
      /* the cursor and a live click wave are the same request seen from two
         places, so a current is turned by whichever of them owns it */
      let avx = 0, avy = 0, avr = 0, avOn = 0, avWave = 0;
      if (fleeOn > .02) {
        const dx = p.px - ptr.x, dy = p.py - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < reach2) { avx = dx; avy = dy; avr = reach; avOn = fleeOn; }
      }
      if (!avOn) for (let s = 0; s < shocks.length; s++) {
        const k = shocks[s], el = Math.max(0, (now - k.t0) / 1000);
        const on = el <= k.travel ? 1 : 1 - (el - k.travel) / k.hold;
        if (on <= .02) continue;
        const dx = p.px - k.x, dy = p.py - k.y, d = Math.hypot(dx, dy);
        const r = k.r1 * Math.min(1, el / k.travel);
        if (d >= r) continue;
        /* whichever front owns this current turns it — two waves crossing the
           same neighbourhood hand the same head to the stronger of them */
        const f = on * (1 - d / r);
        if (f > avOn) { avx = dx; avy = dy; avr = r; avOn = f; avWave = 1; }
      }
      if (avOn > .02) {
        const f = (1 - Math.sqrt(avx * avx + avy * avy) / avr) * avOn;
        /* this current's own direction against the way out: running away earns
           the sprint, running toward it is cut short so it reaches the next
           joint and is turned around there */
        const A = node[p.i], B = node[p.j];
        if ((B[0] - A[0]) * avx + (B[1] - A[1]) * avy > 0) boost = 1 + f * (avWave ? 2.6 : 1.6);
        else p.t = Math.max(p.t, .8);
      }
      p.t += spd * p.v * boost / p.len;
      if (p.t < 0) p.t = 0;
      p.age += dt;
      if (p.t >= 1 || p.age > p.life) {
        const from = p.j, back = p.i, opts = adj[from];
        /* a current that always turns the same way at a joint draws a spiral;
           the bias is what randomize rolls, so one seed runs clockwise and the
           next one wanders. Never straight back down the incoming edge.
           Inside the cursor's reach the joint chooses for it — the way out that
           points furthest away, with the roll's bias and a little noise still in
           the scoring, because a current that always took the safest edge would
           freeze into a ring about the pointer instead of scattering from it. */
        let sq;
        if (opts.length === 1) sq = 0;
        else {
          const bk = opts.indexOf(back);
          const hx = node[from][0], hy = node[from][1];
          let ax = hx - ptr.x, ay = hy - ptr.y, ad = Math.hypot(ax, ay);
          let turn = fleeOn > .02 && ad < reach;
          if (!turn) for (let s = 0; s < shocks.length; s++) {
            const k = shocks[s], el = (now - k.t0) / 1000;
            const on = el <= k.travel ? 1 : 1 - (el - k.travel) / k.hold;
            if (on <= .02) continue;
            const kr = k.r1 * Math.min(1, el / k.travel);
            const kx = hx - k.x, ky = hy - k.y, kd = Math.hypot(kx, ky);
            if (kd < kr) { ax = kx; ay = ky; ad = kd || 1; turn = true; break; }
          }
          if (turn) {
            let best = -1, bs = -2;
            for (let o = 0; o < opts.length; o++) {
              if (bk >= 0 && opts[o] === back) continue;
              const n = node[opts[o]];
              const ex = n[0] - hx, ey = n[1] - hy;
              let s = (ex * ax + ey * ay) / ((Math.hypot(ex, ey) || 1) * (ad || 1));
              if (P.bias > 0 && bk >= 0 && o === (bk + 1) % opts.length) s += P.bias * .45;
              const sc = s + (rnd() - .5) * .3;
              if (sc > bs) { bs = sc; best = o; }
            }
            sq = best < 0 ? (bk + 1) % opts.length : best;
          } else if (P.bias > 0 && rnd() < P.bias && bk >= 0) sq = (bk + 1) % opts.length;
          else {
            /* A joint that still owns a dark strand is asked before the dice.
               Early in a visit almost every way out is dark, so this picks
               where the old draw picked and the walk does not change colour or
               temper; late in one it is the only thing still moving, which is
               the point — the field keeps working for the strands nobody has
               reached until they are gone. */
            let uo = -1, un = 0;
            for (let o = 0; o < opts.length; o++) {
              if (opts.length > 1 && opts[o] === back) continue;
              if (claim[adjE[from][o]]) continue;
              un++; if (rnd() < 1 / un) uo = o;
            }
            if (uo >= 0) sq = uo;
            else { do { sq = (opts.length * rnd()) | 0; }
                   while (opts[sq] === back && opts.length > 1); }
          }
        }
        p.i = from; p.j = opts[sq];
        p.e = adjE[from][sq];
        p.len = Math.max(1, Math.hypot(node[p.j][0] - node[from][0], node[p.j][1] - node[from][1]));
        p.t = 0;
        if (p.age > p.life) { spawn(p); continue; }
        claimStrap(p);
      }
      const A = node[p.i], B = node[p.j];
      const x = A[0] + (B[0] - A[0]) * p.t, y = A[1] + (B[1] - A[1]) * p.t;
      const path = paths[p.c];
      path.moveTo(p.px, p.py); path.lineTo(x, y);
      p.px = x; p.py = y;
      /* The walk does not paint the flare. It only says which straps have a
         live head on them inside the hand's trail, and the kindling pass below
         turns that mark into the hottest band — so the brightest light is
         always on a current the visitor is actually running the pointer over,
         not on the ground around it. */
      if (ptr.on > .02) for (let q = 0; q < ptrPath.length; q++) {
        const a = ptrPath[q];
        if (now - a[2] > PTR_MS) continue;
        const dx = x - a[0], dy = y - a[1];
        if (dx * dx + dy * dy < kindle2) { hotE[p.e] = kf; break; }
      }
    }

    /* Kindle the straps the hand crossed. The disc is one and a half cells —
       the ceiling's own measure — and the joints are bucketed by cell, so a
       dragging hand costs a dozen buckets rather than a walk over nine
       thousand nodes. Each strap keeps its brightest reading and cools from it,
       and is laid in the hue *it* was walked in: an amber run answers amber, a
       violet one violet. The bands stop short of the vertex, because four
       straps meeting under a round cap is a bead, and a bead of five averaged
       hues is a grey bulb — the complaint this replaces. */
    if (ptr.on > .02 && grid && edge.length) {
      const gr = Math.ceil(kindle / gstep) + 1;
      for (let q = ptrPath.length - 1; q >= 0; q--) {
        const a = ptrPath[q], age = 1 - (now - a[2]) / PTR_MS;
        if (age <= 0) { ptrPath.pop(); continue; }
        const f = age * ptr.on, gx = Math.floor(a[0] / gstep), gy = Math.floor(a[1] / gstep);
        for (let oy = -gr; oy <= gr; oy++)
          for (let ox = -gr; ox <= gr; ox++) {
            const b = grid.get((gx + ox) + '|' + (gy + oy));
            if (!b) continue;
            for (let n = 0; n < b.length; n++) {
              const ei = adjE[b[n]];
              for (let z = 0; z < ei.length; z++) {
                const e = ei[z];
                const E = edge[e], Na = node[E[0]], Nb = node[E[1]];
                const d2 = segDist2(a[0], a[1], Na[0], Na[1], Nb[0], Nb[1]);
                if (d2 >= kindle2) continue;
                const w = f * (1 - d2 / kindle2);
                const t = hotE[e] === kf ? 2 : (claim[e] && w > .34) ? 1 : 0;
                /* ignite, do not paint: the strap keeps the heat and the cool-down
                   pass below draws it every frame afterwards. A light that dies
                   with the frame that drew it loses to the traffic it chased off,
                   and the swept patch ends up dimmer than the patch nobody
                   touched — which is exactly what the pixels said before this. */
                const lev = (t === 2 ? 1 : t === 1 ? .82 : .62) * (.45 + .55 * w);
                if (lev > ember[e]) {
                  if (!ember[e]) embers.push(e);
                  ember[e] = lev; emberT[e] = t;
                }
              }
            }
          }
      }
    }

    /* The afterglow. Every ignited strap cools on an exponential with a
       820 ms half-life, and its band steps down a tier as it does, so a
       crossing reads as struck metal rather than a switch. This pass runs
       whether or not the hand is still on the glass. */
    const cool = Math.exp(-dtms / 820);
    for (let n = embers.length - 1; n >= 0; n--) {
      const e = embers[n], v = ember[e] * cool;
      if (v < .12) {
        ember[e] = 0;
        embers[n] = embers[embers.length - 1]; embers.pop();
        continue;
      }
      ember[e] = v;
      const t = v > .62 ? emberT[e] : v > .3 ? Math.max(0, emberT[e] - 1) : 0;
      const hu = strapHue(e), E = edge[e], Na = node[E[0]], Nb = node[E[1]];
      const dx = Nb[0] - Na[0], dy = Nb[1] - Na[1];
      const L = Math.hypot(dx, dy) || 1, ins = Math.min(L * .22, 7) / L;
      const fp = flare[hu][t];
      fp.moveTo(Na[0] + dx * ins, Na[1] + dy * ins);
      fp.lineTo(Nb[0] - dx * ins, Nb[1] - dy * ins);
      flareN[hu][t]++;
    }

    const pal = palette();
    ctx.globalCompositeOperation = 'source-over';
    /* The wake is the sum of the five inks, and the sum of five inks is grey —
       that is the whole of the "grey trail that follows the current", and no
       amount of dimming fixes it, because dimming a grey makes a dimmer grey.
       Two changes, then: the light lives on its own layer, wiped before every
       frame so it can never settle into the record underneath it, and it is
       laid barely wider than the line itself, so a violet run and an amber one
       stay two colours instead of averaging into one haze wherever they meet.
       Shipped at zero, because the ask was for it gone. */
    if (bctx) {
      bctx.clearRect(0, 0, W, H);
      const g = P.glow / 100;
      if (g > .01) {
        bctx.lineWidth = P.width * 2.6;
        bctx.globalAlpha = g * .22;
        for (let i = 0; i < 5; i++) { bctx.strokeStyle = pal[i]; bctx.stroke(paths[i]); }
      }
      bctx.globalAlpha = 1;
    }
    ctx.lineWidth = P.width;
    /* One alpha, not a half: a strap laid at a half over a strap laid at a half
       is a two-to-one mixture, and where two currents run near-parallel — the
       shallow crossings this lattice is full of — that mixture runs for a dozen
       pixels as a dull seam. At full coverage a pixel simply belongs to the
       last strand that touched it, so the seam is one colour instead of the
       average of two. The build-up the half used to give is nothing at a
       hundred percent persistence: the exposure is already over. */
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = pal[i]; ctx.stroke(paths[i]); }
    ctx.globalAlpha = 1;
    paintHalo();
    /* the recovery clock is the real elapsed time, not the clamped step the
       walk uses: the front ages on wall time, so a strand that pays its ink
       back on the clamp finishes the window with a twentieth of what a visitor
       sees. The per-frame alpha is capped where it matters. */
    if (rings.length || heal.length) drawRings(now, raw, pal);
    paintFlare(flare, flareN, pal);
    /* the floor is laid under the traffic, but its own light lands on the wake
       after the currents' — so the front of the sweep is never buried by the
       shoal walking over it. On the *unclamped* clock: the walk's clamp exists
       so a backgrounded tab cannot jump forty edges, but a sweep that borrowed
       it would take a minute on a machine that runs slow and twelve seconds on
       one that does not, and the laying is the thing being watched. The only
       guard left is the per-frame cap, which is what stops a wake-from-sleep
       jump from laying the whole floor in one hitch. */
    layZell(raw);
    if (shouldRun()) raf = requestAnimationFrame(step);
  }

  /* ── the struck net ─────────────────────────────────────────────────── */
  /* A click strikes a thread, and the answer is light, not a hole. The front
     runs the net from the joint under the pointer, edge by edge and round its
     corners, so the moucharabieh answers with its own geometry instead of a
     circle drawn over it. It travels three and a half cells and stops.

     What it does to each strand is take the ink out *and* put light back, on a
     clock the strand keeps: the removal is graded by how far the front had to
     travel to get there, and every strand it crosses then recovers itself over
     `REC` seconds — a rate of ink and a level of light, both laid every frame,
     so the pool closes smoothly instead of popping back one walked strap at a
     time. A hole that waits for the swarm to refill it reads as damage; one
     that fills with its own light reads as a strike.

     Waves coexist. `scar` remembers the last time a front crossed each strand,
     so a second press inside the same recovery does not dig the same line
     twice — it spends itself on the light instead, and two fronts crossing the
     same strand beat brighter for it. Rapid clicks therefore interfere with
     the wave already running rather than repeating or queueing behind it. */
  const WAVE = 560, RING_TAIL = .38, REC = 1.15, MAXRING = 3;
  let rings = [], shocks = [], heal = [], scar = null;

  /* hyperlight: the same hue the strap is drawn in, taken eighty per cent of
     the way to white. White straight onto the record reads as dust — the ink
     stays the palette's own — but on the bloom layer, which is cleared every
     frame and blurred by the CSS above it, an overexposed version of the line
     is the only thing that can read on a ceiling already carrying everything
     it has. */
  let HOT = null, hotKey = '';
  function hotPal(pal) {
    const key = P.ink + (day ? '|day' : '|night');
    if (HOT && hotKey === key) return HOT;
    hotKey = key;
    HOT = pal.map(c => {
      const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
      return 'rgb(' + Math.round(r + (255 - r) * .8) + ',' + Math.round(g + (255 - g) * .8) +
        ',' + Math.round(b + (255 - b) * .8) + ')';
    });
    return HOT;
  }

  /* the ghost is laid in the hue the strap was actually walked in: a second
     colour over the same line is a mixture, and mixtures on a black ground
     dry grey */
  function strapHue(e) { return claim[e] ? claim[e] - 1 : e % 5; }

  function strike(x, y) {
    const n = node.length;
    if (!n) return 0;
    const max = P.cell * 3.6;
    /* the arrival field is in seconds and the reach is in pixels, so the cutoff
       has to be converted: compared raw, `t > max` is a fraction of a second
       against three hundred pixels, never fires, and the search pays for the
       whole ceiling it was written to stop short of */
    const T = max / WAVE;
    let src = -1, bd = 1e18;
    for (let i = 0; i < n; i++) {
      if (!adj[i].length) continue;
      const dx = node[i][0] - x, dy = node[i][1] - y, d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; src = i; }
    }
    if (src < 0) return 0;
    const at = new Float64Array(n).fill(1e9);
    at[src] = 0;
    /* cheapest-first over the joints, with a heap: the net is a few thousand of
       them and scanning for the smallest each time is a hitch you can feel. The
       frontier is popped in order, so the first joint outside the ring's reach
       ends the search — a click pays for the strands inside three and a half
       cells and never for the whole ceiling. */
    const ht = [0], hn = [src];
    while (ht.length) {
      const t = ht[0], i = hn[0];
      ht[0] = ht[ht.length - 1]; hn[0] = hn[hn.length - 1];
      ht.pop(); hn.pop();
      for (let p = 0; ; ) {
        const a = 2 * p + 1, b = a + 1;
        let m = p;
        if (a < ht.length && ht[a] < ht[m]) m = a;
        if (b < ht.length && ht[b] < ht[m]) m = b;
        if (m === p) break;
        let w = ht[p]; ht[p] = ht[m]; ht[m] = w;
        w = hn[p]; hn[p] = hn[m]; hn[m] = w;
        p = m;
      }
      if (t > T) break;
      if (t > at[i] + 1e-9) continue;
      for (let o = 0; o < adj[i].length; o++) {
        const j = adj[i][o];
        const nd = t + Math.hypot(node[j][0] - node[i][0], node[j][1] - node[i][1]) / WAVE;
        if (nd < at[j]) {
          at[j] = nd;
          ht.push(nd); hn.push(j);
          for (let c = ht.length - 1; c > 0; ) {
            const p = (c - 1) >> 1;
            if (ht[p] <= ht[c]) break;
            let w = ht[p]; ht[p] = ht[c]; ht[c] = w;
            w = hn[p]; hn[p] = hn[c]; hn[c] = w;
            c = p;
          }
        }
      }
    }
    const seg = [];
    for (let e = 0; e < edge.length; e++) {
      const i = edge[e][0], j = edge[e][1];
      const a = Math.min(at[i], at[j]);
      if (a > T) continue;
      /* clamped rather than taken as found: a strand whose far end the search
         never priced carries b at the float's infinity, so its sweep could
         never finish and the ring could never be dismissed. The front's last
         act is to run out the strands it is already inside. */
      const b = Math.min(Math.max(at[i], at[j]), T);
      /* and the near end first: the sweep walks `i` toward `j`, so leaving the
         pair in the order the graph stored it ran a third of the strands
         back-to-front and the wave frayed instead of travelling */
      const ni = at[i] <= at[j] ? i : j;
      seg.push({ i: ni, j: ni === i ? j : i, e: e, a: a, b: b, z: b + RING_TAIL, u: 0, h: 0, p: 0 });
    }
    if (!seg.length) return 0;
    seg.sort((p, q) => p.a - q.a);
    if (rings.length >= MAXRING) rings.shift();
    rings.push({ x: x, y: y, t0: performance.now(), at: performance.now(), surge: 0,
                 seg: seg, hi: 0, lo: 0, T: T });
    return max;
  }

  function drawRings(now, dtms, pal) {
    const hot = hotPal(pal);
    const dtSec = dtms / 1000;
    /* four arrival quartiles instead of the old two bands: the scour has to
       fall away with the distance the front travelled, or the stride ends at a
       cliff and the eye reads a cut edge instead of a wave that ran out */
    const cut = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const CUTA = [1, .8, .5, .26];
    for (let q = 0; q < rings.length; q++) {
      const r = rings[q], seg = r.seg, el = Math.max(0, (now - r.t0) / 1000);
      while (r.hi < seg.length && seg[r.hi].a <= el) r.hi++;
      /* retired only once it has actually been drawn. The old test was on the
         clock alone, and the clock can jump a whole strand between two frames:
         at a slow refresh the front is past the strand before anything has
         stroked it, so the retire pointer walked straight over the un-swept
         middle of the stride and the wave hollowed the coin and nothing else. */
      while (r.lo < r.hi && seg[r.lo].u >= 1 && el > seg[r.lo].z) r.lo++;
      for (let k = r.lo; k < r.hi; k++) {
        const s = seg[k];
        if (s.u >= 1) continue;
        const u = s.b > s.a ? Math.min(1, (el - s.a) / (s.b - s.a)) : 1;
        if (u <= s.u) continue;
        s.h = s.u; s.u = u;
        const A = node[s.i], B = node[s.j];
        const ax = A[0], ay = A[1], vx = B[0] - ax, vy = B[1] - ay;
        /* decided once per strand, not per increment: the sweep crosses a long
           strap in several frames and pricing the interference each time would
           call the second increment a second wave */
        if (!s.seen) {
          s.seen = 1;
          s.hit = now - scar[s.e] < REC * 1000;
          if (!s.hit) scar[s.e] = now;
        }
        if (!s.hit) {
          const b = s.a < r.T * .3 ? 0 : s.a < r.T * .58 ? 1 : s.a < r.T * .8 ? 2 : 3;
          const c = cut[b];
          c.moveTo(ax + vx * s.h, ay + vy * s.h);
          c.lineTo(ax + vx * u, ay + vy * u);
        }
        if (u >= 1 && !s.p) {
          s.p = 1;
          if (heal.length > 9000) heal.shift();
          heal.push({ r: r, t0: now, ax: ax, ay: ay, vx: vx, vy: vy, c: strapHue(s.e), x: s.hit ? 1 : 0 });
        }
      }
    }
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = P.width * 3.4;
    for (let i = 0; i < 4; i++) { ctx.globalAlpha = CUTA[i]; ctx.stroke(cut[i]); }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    /* The recovery. Every strand the front crossed pays back a fixed amount of
       ink over `REC` seconds and carries a level of light that falls away in
       the same window. The ink is a *rate*, divided by the frame's own elapsed
       time, so a machine at fifteen frames and a machine at sixty finish the
       recovery at the same brightness; the light is a *level*, and the bloom it
       lands on is cleared every frame anyway. This is what makes the pool close
       smoothly: the currents are still walking the web back in, but they are no
       longer the only thing bringing it home. */
    const HEAL_TOTAL = .45, FB = [.83, .5, .17];
    const INK5 = [];
    for (let i = 0; i < 3; i++) { INK5.push([new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()]); }
    const li = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], fl = new Path2D();
    for (let i = heal.length - 1; i >= 0; i--) {
      const h = heal[i], age = (now - h.t0) / 1000;
      if (age >= REC) { heal[i] = heal[heal.length - 1]; heal.pop(); continue; }
      const f = 1 - age / REC;
      const b = f > .66 ? 0 : f > .33 ? 1 : 2;
      const p = INK5[b][h.c];
      p.moveTo(h.ax, h.ay); p.lineTo(h.ax + h.vx, h.ay + h.vy);
      const lb = f > .75 ? 0 : f > .5 ? 1 : f > .25 ? 2 : 3;
      const surge = h.x || (h.r.surge && now - h.r.surge < 320);
      const q = surge ? fl : li[lb];
      q.moveTo(h.ax, h.ay); q.lineTo(h.ax + h.vx, h.ay + h.vy);
    }
    if (heal.length) {
      ctx.lineWidth = P.width;
      for (let b = 0; b < 3; b++) {
        const a = Math.min(.3, HEAL_TOTAL * 2 * FB[b] * dtSec / REC);
        if (a < .004) continue;
        ctx.globalAlpha = a;
        for (let c = 0; c < 5; c++) { ctx.strokeStyle = pal[c]; ctx.stroke(INK5[b][c]); }
      }
      ctx.globalAlpha = 1;
    }
    /* hyperlight, on the layer the CSS blurs: a tight near-white spine with the
       strand's own hue spilling off it, both dying on the recovery clock. Where
       two fronts crossed the same strap the flash is laid instead, so a second
       press on a wave already running reads as that wave getting brighter —
       which is the interference, not a repeat of the same animation. */
    if (bctx) {
      const pk = .34 + .5 * (P.glow / 100);
      for (let lb = 0; lb < 4; lb++) {
        const f = [1, .62, .36, .15][lb];
        bctx.strokeStyle = hot[0]; bctx.globalAlpha = pk * f * f;
        bctx.lineWidth = P.width * 1.5; bctx.stroke(li[lb]);
        bctx.strokeStyle = pal[0]; bctx.globalAlpha = pk * f * .3;
        bctx.lineWidth = P.width * 3.4; bctx.stroke(li[lb]);
      }
      bctx.strokeStyle = hot[1]; bctx.globalAlpha = Math.min(1, pk * 1.7);
      bctx.lineWidth = P.width * 1.9; bctx.stroke(fl);
      bctx.strokeStyle = pal[2]; bctx.globalAlpha = pk * .55;
      bctx.lineWidth = P.width * 4.2; bctx.stroke(fl);
      bctx.globalAlpha = 1;
    }
    /* and the joint each wave started from flares once, so a click has a
       beginning and not only a ripple */
    if (hctx) for (let q = 0; q < rings.length; q++) {
      const r = rings[q], el = (now - r.t0) / 1000;
      if (el >= .34) continue;
      const f = 1 - el / .34, R = Math.max(2, r.T * WAVE * Math.min(1, el / r.T) * .9);
      const g = hctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, hot[0]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      hctx.save();
      hctx.translate(r.x, r.y);
      hctx.globalAlpha = .45 * f;
      hctx.fillStyle = g;
      hctx.beginPath(); hctx.arc(0, 0, R, 0, 6.2832); hctx.fill();
      hctx.restore();
      hctx.globalAlpha = 1;
    }
    for (let q = rings.length - 1; q >= 0; q--)
      if (rings[q].hi === rings[q].seg.length && rings[q].lo === rings[q].seg.length) rings.splice(q, 1);
  }

  /* ── pointer ────────────────────────────────────────────────────────── */
  function track(e) {
    if (!fieldActive || paused || document.hidden || (day && extZell)) return;
    /* the canvas box is inset past the hero by --off and slides with the
       parallax, so a client coordinate is not a canvas coordinate: the point
       under the finger has to be moved by the box's own corner, which is the
       only thing that knows about both. Read per event rather than cached,
       because the parallax is a transition and its rect is never still. */
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    /* a pointer that arrives from off the page has no history to carry over */
    if (!ptr.want) ptrPath.length = 0;
    const tail = ptrPath[ptrPath.length - 1];
    if (!tail || Math.hypot(x - tail[0], y - tail[1]) > 6) {
      ptrPath.push([x, y, performance.now()]);
      if (ptrPath.length > PTR_N) ptrPath.shift();
    }
    ptr.x = x; ptr.y = y; ptr.want = 1;
  }

  /* A click is a snuff, a strike and a parting, all at one moment. The ink
     inside the disc is taken back out, every current inside it dies and is laid
     down again outside it, and then the net is struck at the nearest joint and
     rings outward — scouring the strands it runs, lighting them, and turning
     every current it reaches out of the way as it goes. A press that lands on
     a wave still crossing its own recovery does not start a second one: it
     hands the strands it finds back to the light and re-arms the parting. */
  function kill(x, y) {
    const R = P.cell * 1.18, now = performance.now();
    /* feathered through the whole disc, not only its rim: a flat core that ends
       at a cliff is the hard hole the eye reads as damage. The bite stays total
       at the point that was pressed — a destination-out at a partial alpha does
       not remove ink, it dims it, and a dimmed strand over black is the same
       appearless click that started all this. */
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(.5, 'rgba(0,0,0,.94)');
    g.addColorStop(.76, 'rgba(0,0,0,.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832); ctx.fill();
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    const av = {x: x, y: y, r: R};
    for (let k = 0; k < parts.length; k++)
      if (Math.hypot(parts[k].px - x, parts[k].py - y) < R) spawn(parts[k], av);
    /* the wave is the ring's own reach, so the parting and the light travel the
       same strands at the same speed */
    let surge = null, r1;
    for (let q = rings.length - 1; q >= 0; q--) {
      const r = rings[q];
      /* measured against the press, not the front: a stream of clicks keeps
        driving the wave it already started instead of queueing copies of it */
      if (now - r.at < 260 && Math.hypot(r.x - x, r.y - y) < P.cell * .6) { surge = r; break; }
    }
    if (surge) {
      /* interference, not a repeat: the strands nearest the press are handed
         back to the light and the parting is re-armed, but the front keeps its
         own pace — driving a wave harder is not the same as running it faster */
      surge.at = now;
      surge.surge = now;
      r1 = surge.T * WAVE;
      const lim = surge.T * .34;
      for (let k = 0; k < surge.seg.length && heal.length < 9000; k++) {
        const s = surge.seg[k];
        if (s.a > lim || !s.p) continue;
        const A = node[s.i], B = node[s.j];
        heal.push({ r: surge, t0: now, ax: A[0], ay: A[1], vx: B[0] - A[0], vy: B[1] - A[1],
                    c: strapHue(s.e), x: 1 });
      }
    } else r1 = strike(x, y);
    if (r1) {
      if (shocks.length >= MAXRING) shocks.shift();
      shocks.push({x: x, y: y, t0: now, r1: r1, travel: r1 / WAVE, hold: .45});
    }
  }

  /* the Cursor key owns the whole interaction, so the web can be left alone */
  function setPointer(on) {
    lit = !!on;
    if (!lit) ptr.want = 0;
  }

  let running = false;

  /* ── boot ───────────────────────────────────────────────────────────── */
  let booted = false;
  function attach(el) {
    if (booted || !el) return;
    booted = true;
    extZell = !!window.DAY_GLAZE;
    /* the page owns the key — an inline script in the head sets it before the
       first paint, so the ceiling is never laid in one key and recoloured into
       the visitor's own a frame later */
    day = document.documentElement.classList.contains('day');
    if (day) {
      cellKeep.n = P.cell; P.cell = DAY_CELL;
    } else { cellKeep.d = DAY_CELL; }
    patKeep.n = P.pattern; patKeep.d = P.pattern;
    cv = el;
    ctx = cv.getContext('2d', {alpha: true});
    bl = document.getElementById('fxGlow');
    bctx = bl ? bl.getContext('2d', {alpha: true}) : null;
    hl = document.getElementById('fxHalo');
    hctx = hl ? hl.getContext('2d', {alpha: true}) : null;
    zlEl = document.getElementById('fxZell');
    zl = extZell ? null : zlEl;
    zctx = zl ? zl.getContext('2d', {alpha: true}) : null;
    /* Measured off whichever layer the key actually shows: in daylight `#fx` is
       `display:none` and the floor's canvas stands in its place, and the box of
       a hidden element is zero — taken alone it would fall back to a band and
       the pavement would be cut for a hero a third the height of the real one. */
    const measureBox = () => {
      const r = cv.getBoundingClientRect();
      return (r.width && r.height) || !zlEl ? r : zlEl.getBoundingClientRect();
    };
    const box = (force) => {
      const q = measureBox();
      const nw = Math.max(1, Math.round(q.width || innerWidth));
      const nh = Math.max(1, Math.round(q.height || 520));
      if (!force && nw === W && nh === H && !(day && !nightDirty) && (day || !nightDirty)) return;
      resize(nw, nh);
    };
    box(true);
    let roTmr = 0;
    const schedBox = () => { clearTimeout(roTmr); roTmr = setTimeout(() => box(false), 120); };
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(schedBox);
      ro.observe(cv);
      if (zlEl) ro.observe(zlEl);
    } else addEventListener('resize', schedBox, {passive: true});
    document.addEventListener('visibilitychange', syncLoop);
    addEventListener('pointermove', track, {passive: true});
    addEventListener('pointerdown', e => {
      if (day && extZell) return;
      if (e.target.closest('a,button,input,select')) return;
      if (!lit || !fieldActive || paused) return;
      track(e);
      const t = performance.now();
      /* the floor answers a press even with the walk parked: the rocks are a
         floor and not a moment, so reduced motion takes the animation away
         rather than the interaction */
      if (!running) { breakRock(ptr.x, ptr.y, t); return; }
      ptr.on = 1;
      breakRock(ptr.x, ptr.y, t);
      /* the wave that scours the ink off the net is a current's business, and in
         daylight there are none — the stone answers, the web does not */
      if (!day) kill(ptr.x, ptr.y);
    }, {passive: true});
    addEventListener('pointerleave', () => { ptr.want = 0; }, {passive: true});
    /* The frame loop is the mason's as much as the current's, and each key shows
       a different layer: an observer on the night canvas alone reports the floor
       as scrolled away the moment it is turned off for daylight, which parks the
       loop and leaves a cut pavement that never gets laid. Both layers are
       watched, and the frame runs while either of them is on the wall. */
    if ('IntersectionObserver' in window) {
      const shown = new Map();
      const io = new IntersectionObserver(es => {
        es.forEach(e => shown.set(e.target, e.isIntersecting));
        visible = shown.get(cv) !== false || (zlEl ? shown.get(zlEl) === true : false);
        syncLoop();
      }, {threshold: 0});
      io.observe(cv);
      if (zlEl) io.observe(zlEl);
    }
    running = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* the first look a visitor gets is the roll settling, not a finished
       exposure — the field starts busy and walks itself down to the dial */
    energy = 1;
    if (running) syncLoop();
    else drawStill();
  }
  /* the field belongs to the hero alone: off that route it is masked away and
     the loop is parked, so a phone never burns battery drawing under a table */
  /* both canvases are the picture, so anything that ends an exposure ends the
     light with it — a record without its wake is the same visitor moment */
  function wipe() {
    ctx.clearRect(0, 0, W, H);
    if (bctx) bctx.clearRect(0, 0, W, H);
    if (hctx) hctx.clearRect(0, 0, W, H);
    rings = []; shocks = []; heal = [];
  }

  function setActive(on) {
    if (!booted) return;
    fieldActive = !!on;
    cv.classList.toggle('off', !fieldActive);
    /* the halo is not a moment and not a record — it is the record's own light,
       so it goes out with the line it comes from and comes back with it, rather
       than being wiped and having to be re-gathered from a canvas that survived */
    if (hl) hl.classList.toggle('off', !fieldActive);
    /* the floor goes out with the ceiling but is not taken up: a laid pavement
       is still laid when the visitor scrolls back to it */
    if (zl) zl.classList.toggle('off', !fieldActive);
    syncLoop();
    /* the ink is the record and the record survives a scroll away and back —
       wiping it here would throw away the one thing persistence is for. Only
       the wake is a moment, so only the wake is taken back. */
    if (!fieldActive && bctx) bctx.clearRect(0, 0, W, H);
    if (!fieldActive && !running) drawStill();
  }
  function setPaused(p) {
    paused = !!p;
    if (booted) syncLoop();
  }
  /* reduced motion still gets the ceiling — one long exposure instead of a
     live current, so the lattice is legible without anything moving */
  function drawStill() {
    wipe();
    /* the whole floor at once: a visitor who asked for no motion gets the laid
       ceiling rather than a permanent half-built one — and only in the daylight,
       because at night there is no floor, only the currents over a dark web */
    if (day) {
      if (zctx && faces.length) {
        resetZell();
        for (let i = 0; i < faces.length; i++) { zdone[i] = 1; layRock(i); }
        laidN = faces.length;
      }
      return;
    }
    ctx.globalCompositeOperation = 'source-over';
    const paths = [0, 1, 2, 3, 4].map(() => new Path2D());
    for (let i = 0; i < node.length; i++)
      adj[i].forEach(j => {
        if (j < i) return;
        const p = paths[(i + j) % 5];
        p.moveTo(node[i][0], node[i][1]); p.lineTo(node[j][0], node[j][1]);
      });
    const pal = palette();
    ctx.lineWidth = P.width;
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = pal[i]; ctx.globalAlpha = .16; ctx.stroke(paths[i]); }
    ctx.globalAlpha = 1;
    paintHalo();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* private mode */ }
  }

  /* ── the deck ───────────────────────────────────────────────────────── */
  /* Most of the dials are read by the loop every frame, so writing the number
     is the whole change. The ceiling is different: re-laying the graph moves
     every node index a current is holding, so the traces have to respawn, and
     the ground behind it is the same lattice — the page repaints it over the
     ceilingchange event rather than field.js reaching into the DOM. */
  function rebuild() {
    buildGraph();
    parts.forEach(p => spawn(p));
    if (ctx) wipe();
    dispatchEvent(new Event('ceilingchange'));
  }

  /* The cut and the joint move the rocks but not the web: which lines are walls
     and how wide the mortar is are questions the graph has already answered. So
     only the faces are rebuilt — the currents keep their trails and the ink
     already on the canvas stays, and the floor alone is re-laid. */
  function reface() {
    buildFaces();
    dispatchEvent(new Event('ceilingchange'));
  }

  /* The glaze, the surface and the light are all read at lay time, so a dial
     that moves one of them has to put the floor back down: what is already laid
     comes down again in the new finish and what is still waiting keeps waiting.
     Nothing is rebuilt, so the sweep never restarts under the finger. */
  function relay() {
    if (!day || !zctx || !faces.length || !zdone) return;
    const was = zdone.slice();
    resetZell();
    for (let i = 0; i < faces.length; i++)
      if (was[i]) { zdone[i] = 1; layRock(i); laidN++; }
  }

  /* the order the rocks arrive in is the whole difference between a floor being
     laid and a floor appearing, so changing it restarts the sweep rather than
     quietly re-sorting a half-built one */
  function respread() {
    if (!day || !zctx) return;
    resetZell();
  }

  let saveT = 0;
  function set(k, v) {
    if (!(k in DEFAULTS)) return;
    const lim = LIMITS[k];
    if (lim) {
      const n = Number(v);
      if (!isFinite(n)) return;
      const [lo, hi, st] = lim;
      const c = Math.min(hi, Math.max(lo, n));
      P[k] = +((Math.round(c / st) * st).toFixed(4));
    } else {
      P[k] = String(v);
      if (k === 'ink' && !INKS[P.ink]) P.ink = DEFAULTS.ink;
      if (k === 'pattern' && !PATTERNS.byId(P.pattern)) P.pattern = DEFAULTS.pattern;
      if (k === 'cut' && !CUTS.some(o => o.v === P.cut)) P.cut = DEFAULTS.cut;
      if (k === 'tex' && !TEXES.some(o => o.v === P.tex)) P.tex = DEFAULTS.tex;
      if (k === 'spread' && !SPREADS.some(o => o.v === P.spread)) P.spread = DEFAULTS.spread;
    }
    if (k === 'pattern' || k === 'cell') {
      if (k === 'cell') cellKeep[day ? 'd' : 'n'] = P.cell;
      if (day && PATTERNS.byId(P.pattern).sourcePlate) dispatchEvent(new Event('ceilingchange'));
      else rebuild();
    }
    else if (k === 'cut' || k === 'joint') reface();
    else if (k === 'spread') respread();
    else if (k === 'tex' || k === 'grain' || k === 'relief' || k === 'sun') relay();
    else if (k === 'pace') zrate = faces.length / Math.max(1, P.pace);
    else if (k === 'traces' && booted) syncCount();
    /* reduced motion parks the loop, so a dial would otherwise write a number
       nobody draws — the long exposure is repainted here instead */
    if (booted && !running) drawStill();
    clearTimeout(saveT);
    saveT = setTimeout(save, 240);
  }

  function reset() {
    P = Object.assign({}, DEFAULTS);
    /* the key still owns its own ceiling. DEFAULTS is the night arrangement,
       so a daylight reset that came back at the night tile and the night
       family would undo the per-key arrangement setMode keeps — and the two
       memories are cleared with it, so RESET really is a fresh start. */
    if (day) {
      P.cell = DAY_CELL;
      if (PATTERNS.byId(DAY_PATTERN)) P.pattern = DAY_PATTERN;
    }
    cellKeep[day ? 'd' : 'n'] = P.cell;
    patKeep[day ? 'd' : 'n'] = P.pattern;
    rebuild();
    if (booted && !running) drawStill();
    save();
  }

  /* the dials the roll is allowed to move, each snapped to the step the deck
     shows — settle is deliberately not one of them: it is the visitor's own
     temperament for how hard a field calms down, and a dice that reset it would
     be arguing with the last thing they touched */
  function snap(k, v) {
    const [lo, hi, st] = LIMITS[k];
    return +Math.min(hi, Math.max(lo, Math.round(v / st) * st)).toFixed(4);
  }

  /* "big cell" is measured against the ceilings this page can actually roll,
     not against the rail: the families are drawn between 82 and 112 and the
     jitter is two steps each way, so a rail running to 168 would put almost
     every seed in the small half and the big half's rules would never fire. */
  const CELL_SPAN = (() => {
    const c = PATTERNS.list.map(p => p.cell);
    const lo = Math.min(...c) - 2 * LIMITS.cell[2], hi = Math.max(...c) + 2 * LIMITS.cell[2];
    return [lo, hi - lo];
  })();

  function randomize() {
    seed = (Math.random() * 0xffff) | 0;
    rnd = mulberry(seed);
    const list = PATTERNS.list;
    const pat = list[(rnd() * list.length) | 0];
    P.pattern = pat.id;
    /* every roll lands on a step the deck can show, and the lattice is kept at
       the size the family was drawn for — plus or minus a joint */
    P.cell = snap('cell', pat.cell + ((((rnd() * 5) | 0) - 2) * LIMITS.cell[2]));
    P.ink = INK_KEYS[(rnd() * INK_KEYS.length) | 0];
    if (day) {
      /* The dice in daylight rolls a floor, not an exposure. The currents behind
         it go back to the shipped values — a saturated web over a paved ground
         hides the rocks, and the rocks are the subject here — and everything the
         mason chooses is rolled instead: which lines were allowed to cut, which
         surface the kiln gave them, the order they arrive in and how long the
         sweep takes. Nothing is rolled to an extreme: a floor is judged as a
         floor, so the joint stays inside the width of a real trowel line and the
         grain never turns the pavement into confetti. */
      P.cut = CUTS[(rnd() * CUTS.length) | 0].v;
      P.tex = TEXES[(rnd() * TEXES.length) | 0].v;
      P.spread = SPREADS[(rnd() * SPREADS.length) | 0].v;
      /* the dice in daylight also rolls a bigger tile. The night cell is chosen
         so a shoal of currents disappears into the web; the daylight cell is
         chosen so a stone is a stone, and the references — the fountain panel,
         the carved screen — put a piece across a quarter of the motif, not a
         twelfth of it. */
      P.cell = snap('cell', pat.cell * 1.42 + ((((rnd() * 5) | 0) - 2) * LIMITS.cell[2]));
      P.pace = snap('pace', 8 + rnd() * 17);
      P.joint = snap('joint', 75 + rnd() * 85);
      P.grain = snap('grain', rnd() < .28 ? 0 : 55 + rnd() * 115);
      P.relief = snap('relief', 55 + rnd() * 125);
      P.sun = snap('sun', 16 + rnd() * 34);
      Object.assign(P, {persist: DEFAULTS.persist, glow: DEFAULTS.glow,
        halo: DEFAULTS.halo, width: DEFAULTS.width, traces: DEFAULTS.traces,
        speed: DEFAULTS.speed, bias: DEFAULTS.bias, settle: DEFAULTS.settle});
      return finishRoll();
    }
    /* where the cell sits in that span decides the rest of the exposure,
       because a coarse lattice and a fine one are two different amounts of ink
       laid per second and the same dials cannot serve both. These are runs, not
       switches: the small end of the span and the big end are the two values,
       and a seed that lands between them takes the proportional one.
         persist — inside 95-97 for every roll, the coarse end of the span taking
                   the top of the band; the ink of a wide web is asked to stay,
                   and a roll that put it outside that band is a bug, not a dice;
         bloom  — a roll of nothing-or-something (0/18/40/62) at the fine end,
                   always driven to 100 at the coarse end, where there is room
                   around every strand for the wake to read;
         halo   — 100 at the fine end, where the web is so dense that only the
                   light around it carries the colour, falling to a random value
                   that never goes below 50 at the coarse end;
         line   — the smallest cell takes the smallest line on the rail and the
                   largest takes the largest, so a dense web never fills itself in.
       Each run keeps one step of the dice in it, so two seeds of the same size
       are never painted exactly alike. */
    const cN = (P.cell - CELL_SPAN[0]) / CELL_SPAN[1];
    P.persist = 95 + Math.round(cN + rnd());
    const g0 = [0, 18, 40, 62][(rnd() * 4) | 0];
    P.glow = Math.round(g0 + (100 - g0) * cN);
    P.halo = Math.round(100 - cN * (50 - rnd() * 50));
    P.width = snap('width', LIMITS.width[0] +
      cN * (LIMITS.width[1] - LIMITS.width[0]) + (((rnd() * 3) | 0) - 1) * LIMITS.width[2]);
    /* trails and speed run in the upper-middle of their rails: the field needs
       enough heads in flight to read as one moving body, but the power keeps
       the busy end rare so the web settles instead of thrashing. With the
       persistence pinned near 96 the ink records for a long time, so activity
       that low leaves the ceiling half-empty and looks dead rather than calm. */
    P.traces = snap('traces', 240 + Math.pow(rnd(), 1.25) * 35 * LIMITS.traces[2]);
    P.speed = snap('speed', .9 + Math.pow(rnd(), 1.2) * 16 * LIMITS.speed[2]);
    P.bias = [0, .35, .7][(rnd() * 3) | 0];
    return finishRoll();
  }

  /* both keys end the roll the same way: the exposure starts again and the page
     is told what the dice just laid */
  function finishRoll() {
    energy = 1;
    if (booted) {
      const r = cv.getBoundingClientRect();
      resize(r.width || W, r.height || H);
      ctx.clearRect(0, 0, W, H);
    }
    save();
    dispatchEvent(new Event('ceilingchange'));
    return {pattern: P.pattern, seed: seed, ink: P.ink,
            floor: day ? {cut: P.cut, tex: P.tex, spread: P.spread, pace: P.pace} : null};
  }

  /* ── the key ────────────────────────────────────────────────────────── */
  /* The navbar switch moves the *patterns* between night and day — not the
     passing light. The rocks, the mortar, the ink and the ground change key
     together, and the exposure starts again, so the visitor watches the ceiling
     being laid once more in the new key instead of watching it recoloured in
     place. The page owns the class and the memory of the choice; this owns the
     painting. */
  function setMode(m) {
    const d = String(m) === 'day';
    if (d === day) return day;
    day = d;
    document.documentElement.classList.toggle('day', day);
    HOT = null; hotKey = '';
    /* the cell is the one dial both keys show and neither wants the same number
       for: a night web fine enough for a shoal, a daylight tile coarse enough
       for a stone. So each key keeps its own across the flip, the same per-key
       arrangement the deck already makes for every other dial. */
    cellKeep[day ? 'n' : 'd'] = P.cell;
    const take = cellKeep[day ? 'd' : 'n'];
    let moved = take !== null && take !== P.cell;
    if (moved) P.cell = take;
    /* Keep the exact same moucharabieh pattern across Dark and Light modes so
       picking a shape once drives both the luminous currents and the carved floor. */
    patKeep.n = P.pattern;
    patKeep.d = P.pattern;
    if (booted) {
      if (day) {
        if (extZell) {
          if (cv) { cv.width = 1; cv.height = 1; }
          if (bl) { bl.width = 1; bl.height = 1; }
          if (hl) { hl.width = 1; hl.height = 1; }
          parts.length = 0; rings = []; shocks = []; heal = []; ptrPath.length = 0;
          nightDirty = true;
          dispatchEvent(new Event('ceilingchange'));
        } else if (PATTERNS.byId(P.pattern).sourcePlate) {
          dispatchEvent(new Event('ceilingchange'));
        } else {
          rebuild();
        }
      } else if (nightDirty || moved) {
        const r = cv.getBoundingClientRect();
        const q = (r.width && r.height) || !zlEl ? r : zlEl.getBoundingClientRect();
        resize(q.width || W || innerWidth, q.height || H || 520);
        dispatchEvent(new Event('ceilingchange'));
      } else {
        wipe();
        resetZell();
      }
      energy = 1;
      syncLoop();
      if (!running) drawStill();
    }
    dispatchEvent(new Event('fieldmode'));
    return day;
  }

  /* which rock is under a point, for the harness and for nothing else: the
     click path finds its own */
  function zellAt(x, y) {
    if (!faceBuck || !faces.length) return null;
    const rr = Math.ceil(zRad / fstep) + 1;
    const c0 = Math.floor(x / fstep), d0 = Math.floor(y / fstep);
    for (let gy = d0 - rr; gy <= d0 + rr; gy++)
      for (let gx = c0 - rr; gx <= c0 + rr; gx++) {
        const b = faceBuck.get(gx + '|' + gy);
        if (!b) continue;
        for (let k = 0; k < b.length; k++) {
          const F = faces[b[k]];
          if (Math.hypot(F.cx - x, F.cy - y) > F.r * 1.6) continue;
          if (inRock(F, F.p, x, y)) return {i: b[k], cx: F.cx, cy: F.cy, h: F.h, r: F.r, n: F.n, holes: F.holes};
        }
      }
    return null;
  }

  /* a point guaranteed inside the rock, for anything that has to sample one: the
     centroid of a star can fall in a joint, so the midpoints of its spokes are
     tried before giving up */
  function rockPoint(i) {
    const F = faces[i];
    if (!F) return null;
    const q = F.q, n = q.length >> 1;
    if (inRock(F, q, F.cx, F.cy)) return {x: F.cx, y: F.cy, r: F.r, h: F.h, n: F.n};
    /* the centroid of a star, and of any motif that closes around another rock,
       is not stone — the first vertex-to-centroid midpoint that lands inside is */
    for (let k = 0; k < n; k++) {
      const x = (F.cx + q[2 * k]) / 2, y = (F.cy + q[2 * k + 1]) / 2;
      if (inRock(F, q, x, y)) return {x, y, r: F.r, h: F.h, n: F.n};
    }
    return null;
  }

  /* the floor's own arithmetic, for the harness that has to prove the shapes
     tile rather than trust a picture of them: how many rocks the ceiling was cut
     into, how big they are, and what share of the hero their areas add up to.
     A traversal that manufactured islands or swallowed the outer walk shows up
     here as a cover well under one, long before it shows up as a gap on screen. */
  function zellStats() {
    const a = [], vv = [];
    const NB = NBUCK(), NP = palette().length;
    let inside = 0, cover = 0, holed = 0, rk = 0, grit = 0;
    const hueN = new Array(NB).fill(0), hueA = new Array(NB).fill(0);
    for (let i = 0; i < faces.length; i++) {
      const F = faces[i], b = hueBuck(F);
      a.push(F.a);
      vv.push(F.n);
      if (F.holes) holed++;
      if (zdone && zdone[i]) rk += zrk[i];
      hueN[b]++; hueA[b] += F.a;
      if (F.cx >= 0 && F.cx <= W && F.cy >= 0 && F.cy <= H) { inside++; cover += F.a; }
      /* grit is a piece you could not pick up. A thin line of ground left
         between two coupled straps is not one: it is the mortar joint the
         plates leave between a coupled pair, and it is laid as mortar, long
         and narrow on purpose. Only a compact shard under the stone floor is
         grit — the thing the fusion exists to chase. */
      if (F.a < stoneFloor(P.cell, P.cut, fbar > 0) &&
        !(F.cls === 'field' && F.per * F.per > 30.2 * F.a)) grit++;
    }
    a.sort((p, q) => p - q);
    const q = f => a.length ? +a[Math.min(a.length - 1, (a.length * f) | 0)].toFixed(1) : 0;
    const totA = hueA.reduce((s, x) => s + x, 0) || 1;
    /* the basket census: how many pieces the cutter bought in each shape, and
       what share of the floor each one paves. This is the distribution the
       picture is supposed to *be*, so it is measured rather than looked at. */
    const SET = new Map();
    for (let i = 0; i < faces.length; i++) {
      const F = faces[i], k = F.set || '?';
      let s = SET.get(k);
      if (!s) SET.set(k, s = {set: k, n: 0, a: 0, v: F.sides || 0, r: F.refl || 0});
      s.n++; s.a += F.a;
    }
    const sets = [...SET.values()].sort((p, r) => r.a - p.a)
      .map(s => ({set: s.set, n: s.n, v: s.v, r: s.r,
        share: +(s.a / totA).toFixed(4)}));
    return {faces: faces.length, laid: laidN, frac: faces.length ? +(laidN / faces.length).toFixed(4) : 0,
            /* the mean arrival rank of what is down, as a share of the queue:
               half-way for a shuffle, half the fraction laid for a real sweep */
            rank: faces.length && laidN ? +(rk / laidN / faces.length).toFixed(4) : 0,
            pending: zpri.length, day: day, inside: inside, holed: holed,
            cut: P.cut, tex: P.tex, spread: P.spread, pace: P.pace, joint: P.joint,
            cover: +(cover / (W * H)).toFixed(3),
            /* the largest single rock as a share of the hero. A cut rule that
               fuses the background makes this approach 1, and a rock the size of
               the room is not a piece of stone — so this is the monster test. */
            bigShare: +(a.length ? a[a.length - 1] / (W * H) : 0).toFixed(4),
            /* the other half of the same complaint: a floor of which most pieces
               you could not pick up is grit, however big the largest is.
               `passes` is how many cuts the floor needed to get clean and `thin`
               how many pieces still sit under the stone floor after them —
               nonzero only where a sliver has no neighbour left to join. */
            grit: grit, passes: zPass, thin: zThin,
            areaLo: q(.05), areaMed: q(.5), areaHi: q(.95),
            vertsLo: Math.min.apply(null, vv.length ? vv : [0]),
            vertsHi: Math.max.apply(null, vv.length ? vv : [0]),
            hueN: hueN,
            /* the mix, both ways it can be wrong: `hueA` is the share of the
               floor's area under each glaze, and `mix` is the rate at which two
               rocks that touch wear the same one */
            hueA: hueA.map(x => +(x / totA).toFixed(4)), mix: zMix,
            /* the basket census: how many pieces the cutter bought in each
               shape and what share of the floor each one paves */
            sets: sets,
            /* the reading of the motif: how many orbits the floor has, what share
               of it the plaster carries, and the role each orbit was given */
            orb: zOrb,
            /* how many directions the plate's own ink gathered into, which is the
               ruling the cut was trued onto — zero means the drawing had no
               ruling to go back to and was cut exactly as traced */
            rule: ruleN ? {axes: ruleAx, lines: ruleRun, off: ruleOff, e: ruleEdge,
                 one: ruleOne, snap: ruleSnap} : 0,
            box: {W: W, H: H, cell: P.cell}};
  }

  /* the rocks as a checker sees them: shape, place, and the glaze they were
     given. Deliberately independent of the orbit machinery, so a harness can
     group them by shape on its own and ask whether the same piece of the motif
     ever wears two colours — which is the one thing a filling by role promises */
  function zellRocks(poly) {
    const out = new Array(faces.length);
    for (let i = 0; i < faces.length; i++) {
      const F = faces[i];
      out[i] = {n: F.n, r: F.refl, g: F.rrun || 0, ar: +(F.ar || 0).toFixed(2),
                sd: F.sides || 0, ra: +(F.rat || 1).toFixed(2), nr: F.nRad || 0,
                sh: F.shape || '', st: F.set || '',
                c: +(4 * Math.PI * F.a / (F.per * F.per)).toFixed(3),
                a: Math.round(F.a), h: F.h,
                ho: F.holes, cls: F.cls || '', t: F.typ || '', f: +F.f0.toFixed(3),
                j: +F.f2.toFixed(3),
                x: Math.round(F.cx), y: Math.round(F.cy)};
      if (poly) { out[i].v = Array.from(F.p, v => +v.toFixed(2)); out[i].rn = F.rn; }
    }
    return out;
  }

  function plateLayers() {
    const layers = new Map(), edges = new Map();
    const roles = new Set(faces.map(F => F.cls || (F.set || 'field').split(':')[0]));
    const byRole = roles.size > 1;
    const q = .05;
    const key = (x, y) => Math.round(x / q) + '|' + Math.round(y / q);
    for (const F of faces) {
      const name = byRole ? (F.cls || (F.set || 'field').split(':')[0]) : (F.set || 'field');
      let layer = layers.get(name);
      if (!layer) {
        const fill = new Path2D(), boundary = new Path2D();
        layers.set(name, layer = {name, fill, boundary, n: 0});
      }
      layer.fill.addPath(F.path);
      layer.n++;
      let off = 0;
      for (const count of F.rn) {
        for (let i = 0; i < count; i++) {
          const a = off + i, b = off + (i + 1) % count;
          const ax = F.p[2 * a], ay = F.p[2 * a + 1];
          const bx = F.p[2 * b], by = F.p[2 * b + 1];
          const ka = key(ax, ay), kb = key(bx, by);
          const k = ka < kb ? ka + ':' + kb : kb + ':' + ka;
          const old = edges.get(k);
          if (old) { old.sets.add(name); old.count++; }
          else edges.set(k, {ax, ay, bx, by, name, sets: new Set([name]), count: 1});
        }
        off += count;
      }
    }
    for (const e of edges.values()) {
      if (layers.size > 1 && e.count > 1 && e.sets.size === 1) continue;
      layers.get(e.name).boundary.moveTo(e.ax, e.ay);
      layers.get(e.name).boundary.lineTo(e.bx, e.by);
    }
    return {W, H, layers: [...layers.values()]};
  }

  /* Is the break one chisel wide, and does every rock keep its shape?
     The two questions the last build could not answer, because both were being
     asked of a picture. Here they are asked of the geometry:
     `joint` samples the perpendicular distance from the middle of each inset
     edge to the outer edge it was cut from. A true offset puts that distance at
     the mortar everywhere, so the spread across the samples is the spread of
     the joint itself — a floor whose joints wander is a floor of weird breaks.
     `trunc` counts the vertices the miter limit had to break off flat, which is
     the honest part: an acute star point cannot be inset and stay a point, and
     a cutter knows it. `ratio` is the inset area over the outer area per rock,
     and the low end of it is where a shrinking went wrong — the old build's
     fixed four-fifths scale sat at .64 and swallowed the mortar into the piece.
     `worst` is the single most-mangled rock in the floor, found by scanning all
     of them, so a rare case cannot hide behind a percentile. */
  function zellBreak(nsamp) {
    if (!faces.length) return null;
    const want = Math.max(.7, P.cell * .014 * P.joint / 100);
    const js = [];
    let trunc = 0, corners = 0, worst = 1, worstI = -1, fallback = 0;
    for (let i = 0; i < faces.length; i++) {
      const F = faces[i], p = F.p, q = F.q, rn = F.rn;
      let o = 0;
      for (let k = 0; k < rn.length; k++) {
        const n = rn[k];
        for (let e = 0; e < n; e++) {
          const a = o + e, b = o + (e + 1) % n;
          const ax = p[2 * a], ay = p[2 * a + 1];
          const ex = p[2 * b] - ax, ey = p[2 * b + 1] - ay;
          const L = Math.hypot(ex, ey);
          if (L > 1e-6) {
            const mx2 = (q[2 * a] + q[2 * b]) * .5, my2 = (q[2 * a + 1] + q[2 * b + 1]) * .5;
            const d = Math.abs((mx2 - ax) * ey - (my2 - ay) * ex) / L;
            if (js.length < (nsamp || 4000) && (i & 3) === 0) js.push(d);
            /* a corner the miter had to break: the vertex no longer sits on the
               edge it belongs to, because the point ran further than the cap */
            const dv = Math.abs((q[2 * a] - ax) * ey - (q[2 * a + 1] - ay) * ex) / L;
            corners++; if (dv < want * .9) trunc++;
          }
        }
        /* the inset ring's own area, for the ratio */
        let s2 = 0;
        for (let e = 0; e < n; e++) {
          const a = o + e, b = o + (e + 1) % n;
          s2 += q[2 * a] * q[2 * b + 1] - q[2 * b] * q[2 * a + 1];
        }
        const r = Math.abs(s2) / 2 / (F.a || 1);
        if (r < worst) { worst = r; worstI = i; }
        if (r < .42 || r > 1.9) fallback++;
        o += n;
      }
    }
    js.sort((x, y) => x - y);
    const pq = f => js.length ? +js[Math.min(js.length - 1, (js.length * f) | 0)].toFixed(3) : 0;
    return {want: +want.toFixed(3), n: js.length,
            jLo: pq(.02), jMed: pq(.5), jHi: pq(.98),
            spread: +(pq(.98) - pq(.02)).toFixed(3),
            truncPct: corners ? +(trunc / corners).toFixed(4) : 0,
            ratioLo: +worst.toFixed(4), ratioWorstFace: worstI,
            mangled: fallback, faces: faces.length};
  }

  /* the floor's own proof, for the harness that cannot trust a picture of it.
     Every rock is painted at half alpha onto a fresh grid twice: once by its cut
     line and once by its face. What share of the hero the cut lines cover is the
     emptiness — a traversal that deleted slivers or swallowed the outer walk
     comes out well under one — and any pixel carrying more than one rock is an
     overlap, which a re-cut floor is exactly the place to look for. */
  function zellCover(scale) {
    const s = scale || .34;
    const w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s));
    const shot = useInset => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const x = c.getContext('2d', {willReadFrequently: true});
      x.setTransform(s, 0, 0, s, 0, 0);
      x.globalAlpha = .5;
      for (let i = 0; i < faces.length; i++) x.fill(useInset ? faces[i].ipath : faces[i].path);
      const d = x.getImageData(0, 0, w, h).data;
      let one = 0, many = 0;
      for (let i = 3; i < d.length; i += 4) {
        if (d[i] >= 160) many++; else if (d[i] >= 110) one++;
      }
      return {cover: +((one + many) / (w * h)).toFixed(4), over: +(many / (w * h)).toFixed(4)};
    };
    const o = shot(false), n = shot(true);
    return {faces: faces.length, outer: o.cover, overlap: o.over, stone: n.cover,
            mortar: o.cover ? +((o.cover - n.cover) / o.cover).toFixed(4) : 0};
  }

  /* the ordering, proved where `rank` cannot prove it. The queue *is* the order,
     so the mean rank of what is down is half the fraction laid for every one of
     the five spreads — it measures the array, not the room. What separates them
     is where the rocks that arrived are standing: bin the laid ones over a coarse
     grid and a sweep touches a band of it while a shuffle touches all of it. */
  function zellGrid(nx, ny) {
    nx = nx || 8; ny = ny || 5;
    if (!zdone) return {frac: 0, touched: 0, cx: 0, cy: 0};
    const bin = new Int32Array(nx * ny);
    let n = 0, sx = 0, sy = 0;
    for (let i = 0; i < faces.length; i++) {
      if (!zdone[i]) continue;
      const F = faces[i];
      if (F.cx < 0 || F.cx > W || F.cy < 0 || F.cy > H) continue;
      const gx = Math.min(nx - 1, (F.cx / W * nx) | 0), gy = Math.min(ny - 1, (F.cy / H * ny) | 0);
      bin[gy * nx + gx]++;
      n++; sx += F.cx / W; sy += F.cy / H;
    }
    let touched = 0;
    for (let k = 0; k < bin.length; k++) if (bin[k]) touched++;
    return {frac: faces.length ? +(n / faces.length).toFixed(4) : 0,
            touched: +(touched / bin.length).toFixed(4),
            cx: n ? +(sx / n).toFixed(4) : 0, cy: n ? +(sy / n).toFixed(4) : 0,
            rows: Array.prototype.slice.call(bin)};
  }

  window.FIELD = {
    attach, setActive, setPaused, setPointer, randomize, set, reset, setMode, zellAt, rockPoint, zellStats,
    zellCover, zellGrid, zellBreak, zellRocks, plateLayers,
    strikeRock: (x, y) => breakRock(x, y, performance.now()),
    limits: LIMITS, inks: INK_KEYS.slice(), palettes: INKS, dayPalettes: DAY_INKS,
    /* the three creams the ground is paved with, for anything else that lays a
       panel in daylight — the law is one law, and a page-side copy of it drifts */
    dayGround: GROUND.slice(),
    /* the tile and the cut a fresh visitor is handed, so a check can measure
       the shipped floor instead of hard-coding a number that has since moved */
    dayCell: DAY_CELL,
    dayPattern: DAY_PATTERN,
    /* the three choices the floor is made of, so the deck can show them as
       plates with their own names instead of inventing them page-side */
    cuts: CUTS.slice(), texes: TEXES.slice(), spreads: SPREADS.slice(),
    get seed() { return seed; },
    get params() { return P; },
    get pattern() { return PATTERNS.byId(P.pattern); },
    /* how much of the net has been laid, which is what the walk's own clock runs on */
    get progress() { return edge.length ? Math.min(1, claimed / edge.length) : 0; },
    /* the strike machinery, for the harness: waves still crossing the net and
       strands still paying their recovery back */
    get waves() { return rings.length; },
    get healing() { return heal.length; },
    /* the floor: how many rocks the ceiling was cut into, how many are down,
       and which key they are laid in */
    get mode() { return day ? 'day' : 'night'; },
    get zell() {
      return {faces: faces.length, laid: laidN, pending: zpri.length, day: day,
              frac: faces.length ? laidN / faces.length : 0};
    },
    /* the net itself, for the harness that has to compare a joint with the
       middle of a strap instead of averaging the whole picture and missing it */
    get geo() { return { node, adj, edge, claim }; }
  };
})();
