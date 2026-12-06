(function () {
  'use strict';

  const SET_NAMES = ['node', 'crown', 'petal', 'field', 'shield', 'cross'];
  const SET_INK = ['#365d77', '#9a652d', '#77705f', '#3d7168', '#8a4b3d', '#5e594e', '#6b5b7a'];
  const PAPER = '#f2eadb';
  let wrap, base, bx;
  let cw = 0, ch = 0, dpr = 1, C = 0, tw = 0, th = 0;
  let cols = 0, rows = 0, ox = 0, oy = 0;
  let tmpl = [], tiles = [], edgeTotal = 0, boundaryTotal = 0;
  let current = null, census = [];

  function pathOf(pc) {
    if (pc.d) return new Path2D(pc.d);
    const path = new Path2D(), v = pc.v;
    path.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) path.lineTo(v[i], v[i + 1]);
    path.closePath();
    return path;
  }

  function verticesOf(pc) {
    if (pc.v) return pc.v;
    const n = pc.d.match(/-?\d+(?:\.\d+)?/g);
    return n ? n.map(Number) : [];
  }

  function setColour(set) {
    if (typeof set === 'number') return SET_INK[set % SET_INK.length];
    const role = {strap: 5, star: 0, centre: 1, petal: 2, field: 3, ground: 4};
    if (role[set] !== undefined) return SET_INK[role[set]];
    let h = 0;
    for (let i = 0; i < set.length; i++) h = (h * 31 + set.charCodeAt(i)) | 0;
    return SET_INK[Math.abs(h) % SET_INK.length];
  }

  function setName(p, set) {
    if (typeof set === 'string') {
      const shape = {
        many18: '18-sided stones', other7: '7-sided stones', star5: '5-point stars',
        many20: '20-sided stones', other9: '9-sided stones', rosette4: 'four-petal rosettes'
      };
      const name = set.replace(/^.*:/, '');
      return shape[name] || name;
    }
    return (p.setNames && p.setNames[set]) || SET_NAMES[set] || ('set ' + set);
  }

  function pointKey(x, y, p) {
    if (p.sourcePlate && !p.fixed) {
      x = ((x % tw) + tw) % tw;
      y = ((y % th) + th) % th;
    }
    const q = Math.max(.001, C * .0003);
    return Math.round(x / q) + '|' + Math.round(y / q);
  }

  function templates(p) {
    const panels = p.panels(C);
    const fills = new Map(), edges = new Map(), counts = new Map();
    edgeTotal = 0;
    for (const pc of panels) {
      const set = pc.set | 0;
      if (!fills.has(set)) fills.set(set, new Path2D());
      fills.get(set).addPath(pathOf(pc));
      counts.set(set, (counts.get(set) || 0) + 1);
      const v = verticesOf(pc), n = v.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = v[i * 2], ay = v[i * 2 + 1];
        const bx = v[j * 2], by = v[j * 2 + 1];
        if (Math.hypot(bx - ax, by - ay) < .0001) continue;
        edgeTotal++;
        const ka = pointKey(ax, ay, p), kb = pointKey(bx, by, p);
        const key = ka < kb ? ka + ':' + kb : kb + ':' + ka;
        const old = edges.get(key);
        if (old) { old.sets.add(set); old.count++; }
        else edges.set(key, {ax, ay, bx, by, set, sets: new Set([set]), count: 1});
      }
    }
    const bounds = new Map();
    boundaryTotal = 0;
    for (const e of edges.values()) {
      if (e.count > 1 && e.sets.size === 1) continue;
      if (!bounds.has(e.set)) bounds.set(e.set, new Path2D());
      const q = bounds.get(e.set);
      q.moveTo(e.ax, e.ay);
      q.lineTo(e.bx, e.by);
      boundaryTotal++;
    }
    return [...fills.entries()].map(([set, fill]) => ({
      set, fill, boundary: bounds.get(set) || new Path2D(), n: counts.get(set)
    }));
  }

  function lineWidth() {
    const joint = ((window.FIELD && FIELD.params.joint) || 100) / 100;
    if (current && current.sourcePlate)
      return Math.max(.65, C / current.cell * .95) * joint;
    return Math.max(.7, C / 181.63 * 1.05) * joint;
  }

  function drawTile(g, tile) {
    g.save();
    g.translate(tile.x, tile.y);
    for (const t of tmpl) {
      g.globalAlpha = .085;
      g.fillStyle = setColour(t.set);
      g.fill(t.fill);
      g.globalAlpha = .82;
      g.strokeStyle = setColour(t.set);
      g.lineWidth = lineWidth();
      g.stroke(t.boundary);
    }
    g.restore();
  }

  function paintAll() {
    if (!bx || !current) return;
    bx.clearRect(0, 0, cw, ch);
    bx.fillStyle = PAPER;
    bx.fillRect(0, 0, cw, ch);
    bx.lineJoin = 'round';
    bx.lineCap = 'round';
    for (const tile of tiles) drawTile(bx, tile);
    census = tmpl.map(t => ({
      set: t.set, name: setName(current, t.set), n: t.n, colour: setColour(t.set)
    }));
  }

  function build() {
    const selected = window.FIELD && FIELD.pattern;
    const hung = selected && selected.dayPlate ? window.PATTERNS.byId(selected.dayPlate) : selected;
    if (!hung || !hung.panels) return false;
    current = hung;
    const r = wrap.getBoundingClientRect();
    cw = Math.max(1, Math.round(r.width));
    ch = Math.max(1, Math.round(r.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    base.width = Math.round(cw * dpr);
    base.height = Math.round(ch * dpr);
    bx = base.getContext('2d');
    bx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const asked = (window.FIELD && FIELD.params.cell) || 160;
    if (hung.useFloor && window.FIELD && FIELD.plateLayers) {
      C = asked;
      const plate = FIELD.plateLayers();
      tw = plate.W;
      th = plate.H;
      cols = rows = 1;
      ox = oy = 0;
      tmpl = plate.layers.map(layer => ({set: layer.name, fill: layer.fill, boundary: layer.boundary, n: layer.n}));
      tiles = [{x: 0, y: 0}];
      edgeTotal = boundaryTotal = 0;
      return true;
    }
    if (hung.fixed) {
      const fit = hung.fit === 'contain' ? Math.min(cw / hung.plateW, ch / hung.plateH)
        : Math.max(cw / hung.plateW, ch / hung.plateH);
      C = fit * hung.cell;
    }
    else if (hung.sourcePlate)
      C = Math.max(110, Math.min(520, asked * (hung.displayScale || 1.6)));
    else
      C = Math.max(168, Math.min(340, asked));

    const u = hung.unit(C);
    tw = u.w;
    th = u.h;
    if (hung.fixed) {
      cols = rows = 1;
      ox = (cw - tw) / 2;
      oy = (ch - th) / 2;
    } else {
      cols = Math.ceil(cw / tw) + 1;
      rows = Math.ceil(ch / th) + 1;
      ox = (cw % tw) / 2 - tw;
      oy = (ch % th) / 2 - th;
    }
    tmpl = templates(hung);
    tiles = [];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++)
        tiles.push({x: ox + i * tw, y: oy + j * th});
    return true;
  }

  function sync() {
    document.documentElement.classList.remove('plated');
    if (bx) bx.clearRect(0, 0, cw, ch);
    census = [];
  }

  window.PLANCHE = {
    mount(host) {
      if (wrap || !host) return;
      wrap = document.createElement('div');
      wrap.className = 'bg-planche';
      wrap.setAttribute('aria-hidden', 'true');
      base = document.createElement('canvas');
      wrap.append(base);
      host.insertBefore(wrap, host.querySelector('.bg-cursor') || null);
      if ('ResizeObserver' in window) new ResizeObserver(sync).observe(wrap);
      else addEventListener('resize', sync);
      sync();
    },
    sync,
    play() { sync(); },
    stop() {},
    key: () => census,
    stats: () => ({
      C: +C.toFixed(2), cols, rows, cells: tiles.length,
      stones: tmpl.reduce((n, t) => n + t.n, 0) * tiles.length,
      edges: edgeTotal, boundaries: boundaryTotal,
      sets: census, state: document.documentElement.classList.contains('plated') ? 'done' : 'idle',
      source: current && current.id, cw, ch, dpr
    })
  };
})();
