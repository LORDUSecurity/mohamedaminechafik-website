/* Portfolio catalogue — hash-routed, no build step. */
(() => {
'use strict';

const D = window.SITE, I = window.ICONS;
const projects = D.projects;
const skillById = Object.fromEntries(D.skills.map(s => [s.id, s]));
const catById = Object.fromEntries(D.categories.map(c => [c.id, c]));
const projById = Object.fromEntries(projects.map(p => [p.id, p]));
const C = D.contact;
const skillsByCat = {};
D.skills.forEach(s => { (skillsByCat[s.cat] ||= []).push(s); });
const grpById = {};
const cwCats = D.categories.filter(c => D.coursework.some(k => k.cat === c.id));
const skillWorkCount = {};
projects.forEach(p => p.skills.forEach(id => { skillWorkCount[id] = (skillWorkCount[id] || 0) + 1; }));
D.categories.forEach(c => {
  grpById[c.id] = {};
  c.groups.forEach((g, i) => { grpById[c.id][g.id] = {...g, i, n: c.groups.length}; });
});

/* Presets mapped 1-to-1 to the 7 capability items in About */
const PRESET_VIEWS = [
  {
    id: 'ai-apps',
    name: 'AI-directed apps',
    hue: 268,
    skills: ['ai-engineering', 'automated-testing', 'build-release-git', 'hardening-guardrails', 'threat-modelled-delivery'],
  },
  {
    id: 'secure-fullstack',
    name: 'Secured full-stack',
    hue: 214,
    skills: ['django', 'react', 'angular', 'flask', 'java-servlets', 'laravel', 'express', 'rest-api-design', 'database-engineering', 'auth-access-control', 'validation-uploads', 'hardening-guardrails'],
  },
  {
    id: 'rag-chatbots',
    name: 'Chatbots & RAG',
    hue: 192,
    skills: ['rag-retrieval', 'langchain', 'ai-engineering', 'text-language-detection', 'rest-api-design'],
  },
  {
    id: 'automation',
    name: 'Automation workflows',
    hue: 156,
    skills: ['n8n', 'lab-automation', 'docker-reproducible', 'credential-secret-protection', 'python'],
  },
  {
    id: 'ml-notebooks',
    name: 'ML & predictions',
    hue: 36,
    skills: ['machine-learning', 'model-evaluation', 'jupyter', 'spss', 'large-scale-data-wrangling', 'aws-cloud-cost', 'network-detection-datasets'],
  },
  {
    id: 'windows-tools',
    name: 'Packaged Windows tools',
    hue: 45,
    skills: ['pyinstaller', 'credential-secret-protection', 'build-release-git', 'automated-testing', 'python'],
  },
  {
    id: 'security-hardening',
    name: 'Security & hardening',
    hue: 8,
    skills: ['penetration-testing', 'vulnerability-testing', 'hardening-guardrails', 'threat-modelled-delivery', 'credential-secret-protection', 'nac-identity', 'wireshark'],
  },
];
const presetById = Object.fromEntries(PRESET_VIEWS.map(p => [p.id, p]));
const presetName = pv => isFr() ? ((fr().home.presetNames && fr().home.presetNames[pv.id]) || pv.name) : pv.name;
const catSkillIds = id => (skillsByCat[id] || []).map(s => s.id);
function effectiveSkills(state) {
  const sel = new Set();
  if (!state) return sel;
  (state.cats || []).forEach(c => catSkillIds(c).forEach(id => sel.add(id)));
  (state.skills || []).forEach(id => { if (skillById[id]) sel.add(id); });
  if (state.skill && skillById[state.skill]) sel.add(state.skill);
  return sel;
}
function normalizeSelection(skillSet) {
  const rem = new Set(skillSet);
  const cats = [];
  D.categories.forEach(c => {
    const ids = catSkillIds(c.id);
    if (ids.length && ids.every(id => rem.has(id))) {
      cats.push(c.id);
      ids.forEach(id => rem.delete(id));
    }
  });
  const skills = [...rem].filter(id => skillById[id]);
  return { cats, skills };
}
function presetHash(pv) {
  const norm = normalizeSelection(new Set(pv.skills));
  return buildHash({ cats: norm.cats, skills: norm.skills, preset: pv.id });
}

const app = document.getElementById('app');
const tip = document.getElementById('tip');
const tipCat = document.getElementById('tip-cat');
const tipName = document.getElementById('tip-name');
const tipNote = document.getElementById('tip-note');
const tipEv = document.getElementById('tip-ev');

/* ------------------------------------------------------------ helpers --- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtSize = b => b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.round(b / 1e3) + ' KB';
const img = (p, f) => `assets/img/${p.id}/${f}`;
const accent = p => p.accent;
/* a near-white, low-chroma accent (FixProof's cream) disappears as ink on the
   daylight tints; those pages get the ink fallback, coloured accents keep theirs */
const paleAccent = hex => {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  const l = .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
  return l > .55 && Math.max(r, g, b) - Math.min(r, g, b) < 40;
};

/* Daylight controls are filled with a light version of the work's own colour.
   Diluting toward white is what a saturated brand can afford — FixProof's cream
   is already near white, so dilution leaves a button that reads as nothing on
   the plaster. Holding the hue and setting the lightness instead gives every
   package the same amount of colour at every step of the ladder, so --a-h/--a-s
   ride along with --accent wherever a work's colour is applied. */
const tintHS = c => {
  const s = String(c).trim();
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (m) {
    const hex = m[1].length === 3 ? m[1].replace(/./g, x => x + x) : m[1];
    const [r, g, b] = [0, 2, 4].map(k => parseInt(hex.slice(k, k + 2), 16) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (!d) return [0, 0];
    const l = (mx + mn) / 2;
    const sat = Math.min(72, Math.max(30, d / (1 - Math.abs(2 * l - 1)) * 100));
    const hue = (mx === r ? (g - b) / d + (g < b ? 6 : 0)
      : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    return [+hue.toFixed(1), +sat.toFixed(1)];
  }
  m = /^hsla?\(\s*([\d.]+)[,\s]+([\d.]+)%?/i.exec(s);
  return m ? [+m[1], Math.min(72, Math.max(30, +m[2]))] : null;
};
const tintVars = c => {
  const t = tintHS(c);
  return t ? `--a-h:${t[0]};--a-s:${t[1]}%` : '';
};
const setTint = (el, c) => {
  const t = tintHS(c);
  el.style.setProperty('--a-h', t ? t[0] : '');
  el.style.setProperty('--a-s', t ? t[1] + '%' : '');
};

/* The museum's plate convention: a work's own `cuts` list says which corners are
   chamfered, so a card keeps its silhouette when the shelf is filtered.
   Same sweep as the museum's cutPath(): start just past the top-left notch and
   close the ring through it — emitting the tl pair up front self-intersects the
   polygon whenever a second corner on that edge is also cut. */
function chamfer(cuts) {
  const has = k => (cuts || []).includes(k);
  const z = k => has(k) ? 'var(--cut)' : '0px';
  const [tl, tr, br, bl] = ['tl', 'tr', 'br', 'bl'].map(z);
  return `polygon(${tl} 0, calc(100% - ${tr}) 0, 100% ${tr}, 100% calc(100% - ${br}),` +
         ` calc(100% - ${br}) 100%, ${bl} 100%, 0 calc(100% - ${bl}), 0 ${tl})`;
}

/* one colour per package — the category and every skill inside it share it */
function catColor(c) { return `hsl(${c.hue} 92% 62%)`; }
function skillColor(s) { return catColor(catById[s.cat] || {hue: 200}); }

const I8 = () => window.I18N || { isFr: () => false, fr: {} };
const isFr = () => I8().isFr();
const fr = () => I8().fr || {};
const catName = c => isFr() ? ((fr().cats && fr().cats[c.id]) || c.name) : c.name;
const grpName = g => isFr() ? ((fr().groups && fr().groups[g.name]) || g.name) : g.name;
const trKind = k => isFr() ? ((fr().kinds && fr().kinds[k]) || k) : k;
const trOut = o => isFr() ? ((fr().outputs && fr().outputs[o]) || o) : o;
const trProjDesc = p => (isFr() && fr().projects && fr().projects[p.id] && fr().projects[p.id].desc) || p.desc;
const trProjStats = p => (isFr() && fr().projects && fr().projects[p.id] && fr().projects[p.id].stats) || p.stats;

const CW_RULES = [
  [/database|sql|schema|nosql|relational/i, 'database'],
  [/pentest|ethical|audit|intrusion|forensic/i, 'pentest'],
  [/vuln|hardening|risk|compliance|iso|rgpd|gdpr|governance/i, 'vulnscan'],
  [/crypto|pki|cipher|tls|ssl|hash/i, 'key'],
  [/machine learning|deep learning|neural|ai\b|nlp|rag|text/i, 'ml'],
  [/stat|probab|optim|math|algebra|calculus|graph theory|operations/i, 'chart'],
  [/container|docker|kubernetes/i, 'docker'],
  [/\bcloud\b|virtuali|oci|aws|devops/i, 'cloudcost'],
  [/architecture/i, 'chip'],
  [/\bpython\b/i, 'brand:python'],
  [/\bjava\b/i, 'brand:openjdk'],
  [/\bphp\b/i, 'brand:php'],
  [/linux|unix|operating system|kernel|shell|system/i, 'box'],
  [/\bwindows\b/i, 'terminal'],
  [/network|tcp|ip|routing|switch|vlan|cisco|wireless|protocol|socket/i, 'topology'],
  [/web|html|css|react|angular|android|mobile|rest|api|jee|java ee/i, 'api'],
  [/git|test|qa|uml|scrum|agile|doc|project/i, 'report'],
];
const CW_CAT_FALLBACK = {
  fullstack: 'api', ai: 'ml', cloud: 'cloudcost', security: 'guard',
  network: 'topology', languages: 'terminal', quality: 'report',
};
function cwIcon(k) {
  const name = k.name || '';
  for (const [re, ic] of CW_RULES) if (re.test(name)) return ic;
  return CW_CAT_FALLBACK[k.cat] || 'terminal';
}

function icon(name) {
  if (!name) return '';
  if (name.startsWith('brand:')) {
    const d = I.brand[name.slice(6)];
    return d ? `<svg class="brand" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>` : '';
  }
  const g = I.glyph[name];
  return g ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${g}</svg>` : '';
}

function skillTag(s, opts = {}) {
  const col = skillColor(s);
  const cnt = opts.count != null ? `<span class="cnt">${opts.count}</span>` : '';
  /* a skill is never a filter of its own: it is a way of naming the package it
     belongs to, so every ticket carries its mother wherever it is painted — in
     the shelf, on a work, in the drawer. Picking Django is picking Fullstack,
     and the rack narrows to the package, never to a single tag. The ticket is
     therefore an action, not a toggle: the pressed state belongs to the card,
     the bar and the colour square, and no tile in a package lights on its own */
  return `<button type="button" class="tag" data-skill="${s.id}"${opts.proj ? ` data-proj="${opts.proj}"` : ''}
    data-cat="${s.cat}" style="--h:${col}"
    aria-label="${esc(s.name + ' — filter by ' + ((catById[s.cat] || {}).name || s.cat))}">
    <span class="face">${icon(s.icon)}<span>${esc(s.name)}</span>${cnt}</span></button>`;
}

/* --------------------------------------------------------------- tip --- */
let tipTimer = null;
function showTip(el) {
  const sid = el.dataset.skill, proj = el.dataset.proj;
  const s = skillById[sid];
  if (!s) return;
  const c = catById[s.cat];
  const col = skillColor(s);
  tip.style.setProperty('--h', col);
  const g = grpById[s.cat] && grpById[s.cat][s.grp];
  if (el.classList.contains('sq')) {
    const n = Number(el.dataset.catn || 0);
    tipCat.textContent = catName(c) + (isFr()
      ? (n > 1 ? ` · Compétence clé (1/${n})` : ' · Compétence clé')
      : (n > 1 ? ` · First important skill (1/${n})` : ' · Key skill'));
  } else {
    tipCat.textContent = catName(c) + (g ? ' · ' + grpName(g) : '');
  }
  tipName.textContent = s.name;
  const use = proj && s.uses[proj];
  tipNote.textContent = use ? use.note : s.defn;
  tipEv.textContent = use ? use.ev : (isFr() ? 'cahier de compétences' : 'skills workbook');
  tip.hidden = false;
  const r = el.getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = r.left + r.width / 2 - tw / 2;
  let y = r.bottom + 10;
  x = Math.max(10, Math.min(window.innerWidth - tw - 10, x));
  if (y + th > window.innerHeight - 10) y = Math.max(10, r.top - th - 10);
  tip.style.left = x + 'px';
  tip.style.top = y + 'px';
}
function hideTip() { tip.hidden = true; }

document.addEventListener('mouseover', e => {
  const t = e.target.closest('.tag[data-skill], .sq[data-skill]');
  if (!t) return;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => showTip(t), 110);
});
document.addEventListener('mouseout', e => {
  if (e.target.closest('.tag[data-skill], .sq[data-skill]')) { clearTimeout(tipTimer); hideTip(); }
});
document.addEventListener('focusin', e => {
  const t = e.target.closest('.tag[data-skill], .sq[data-skill]');
  if (t) showTip(t);
});
document.addEventListener('focusout', () => hideTip());
window.addEventListener('scroll', hideTip, {passive: true});

/* clicks on tags / chips / cards are delegated once */
let pendingScroll = null;
/* a pick on the catalogue page hands the rack to the front page, and the front
   page's list does not exist at the moment of the click — so the destination is
   remembered as an id and measured after the render that creates it */
let pendingAnchor = null;
/* the rack's whole state is one hash. Path for the dimensions that read as a
   place, query for the modifiers, so any combination is writable and any
   combination is shareable. The package is the only collection the shelf
   filters by, so it is the only member the path carries. */
function buildHash({cats, skills, skill, preset, out, q, shelf, view}) {
  const cList = (cats || []).filter(id => catById[id]);
  const sList = (skills || (skill ? [skill] : [])).filter(id => skillById[id]);
  const c = cList.join(',');
  let path = '#/';
  if (view === 'skills') {
    path = '#/skills' + (c ? '/cat/' + c : '');
  } else if (c) {
    path = '#/cat/' + c;
  } else if (sList.length === 1 && !preset) {
    path = '#/skill/' + encodeURIComponent(sList[0]);
  } else if (shelf) {
    path = '#/shelf';
  }
  const qs = [];
  if (!(view !== 'skills' && !c && sList.length === 1 && !preset) && sList.length) {
    qs.push('skills=' + sList.map(encodeURIComponent).join(','));
  }
  if (preset && presetById[preset]) qs.push('preset=' + encodeURIComponent(preset));
  if (out) qs.push('out=' + encodeURIComponent(out));
  if (q) qs.push('q=' + encodeURIComponent(q));
  return path + (qs.length ? '?' + qs.join('&') : '');
}
/* the toolbar is a control surface over one hash, so every control reads the
   live hash, writes its own dimension and passes the rest through untouched */
function rackHash(patch) {
  const cur = parseHash();
  return buildHash(Object.assign({
    cats: cur.cats, skills: cur.skills, preset: cur.preset, out: cur.out, q: cur.q, shelf: cur.shelf,
    view: cur.view === 'skills' ? 'skills' : ''
  }, patch));
}
/* what the CV is filed under: the pack the visitor picked and the packages
   currently on the shelf, so a CV downloaded through the Security filter says
   Security on it rather than the name of a saved view */
function cvViewSkills(state) {
  const sel = effectiveSkills(state);
  const pv = state.preset && presetById[state.preset];
  if (pv) pv.skills.forEach(id => { if (skillById[id]) sel.add(id); });
  return sel;
}
function cvViewTitle(state) {
  const parts = [];
  if (state.preset && presetById[state.preset]) parts.push(presetName(presetById[state.preset]));
  (state.cats || []).forEach(id => { if (catById[id]) parts.push(catName(catById[id])); });
  /* picks name the CV after what they are about rather than after themselves:
     three chosen languages make a Languages CV, not "Python + TypeScript +
     Solidity", and the packages are what a reader is screening the title for */
  if (!parts.length) {
    const hit = new Set();
    cvViewSkills(state).forEach(id => { const s = skillById[id]; if (s && catById[s.cat]) hit.add(s.cat); });
    D.categories.forEach(c => { if (hit.has(c.id)) parts.push(catName(c)); });
  }
  return parts.length ? parts.slice(0, 3).join(' + ') + (parts.length > 3 ? ' +' + (parts.length - 3) : '')
    : activeViewTitle(state);
}
function activeViewTitle(state) {
  if (state.preset && presetById[state.preset]) return presetName(presetById[state.preset]);
  const curH = currentHash();
  const matchedView = views.find(v => v.hash === curH);
  if (matchedView) return matchedView.name;
  const parts = [];
  (state.cats || []).forEach(id => { if (catById[id]) parts.push(catName(catById[id])); });
  (state.skills || []).forEach(id => { if (skillById[id]) parts.push(skillById[id].name); });
  if (parts.length) return parts.slice(0, 3).join(' + ') + (parts.length > 3 ? ' +' + (parts.length - 3) : '');
  if (state.q) return state.q;
  return isFr() ? 'Profil complet' : 'Full profile';
}
document.addEventListener('click', e => {
  const outChip = e.target.closest('[data-out]');
  if (outChip) {
    const id = outChip.dataset.out, cur = parseHash();
    go(rackHash({out: cur.out === id ? '' : id}));
    return;
  }
  const pickSk = e.target.closest('[data-pickskill]');
  if (pickSk) {
    const sid = pickSk.dataset.pickskill, cur = parseHash();
    const sel = effectiveSkills(cur);
    if (sel.has(sid)) sel.delete(sid);
    else sel.add(sid);
    const norm = normalizeSelection(sel);
    go(rackHash({
      cats: norm.cats,
      skills: norm.skills,
      preset: '',
    }));
    return;
  }
  const clearCatBtn = e.target.closest('[data-clearcat]');
  if (clearCatBtn) {
    const cid = clearCatBtn.dataset.clearcat, cur = parseHash();
    const sel = effectiveSkills(cur);
    catSkillIds(cid).forEach(s => sel.delete(s));
    const norm = normalizeSelection(sel);
    go(rackHash({cats: norm.cats, skills: norm.skills, preset: ''}));
    return;
  }
  if (e.target.closest('[data-clearskill]')) {
    go(rackHash({cats: [], skills: [], preset: ''}));
    return;
  }
  const tagSk = e.target.closest('.tag[data-skill]');
  if (tagSk) {
    const sid = tagSk.dataset.skill;
    pendingAnchor = 'results';
    go('#/skill/' + encodeURIComponent(sid));
    return;
  }
  const presetBtn = e.target.closest('[data-preset]');
  if (presetBtn) {
    const pid = presetBtn.dataset.preset, cur = parseHash();
    const pv = presetById[pid];
    if (!pv) return;
    if (cur.preset === pid) {
      go('#/');
    } else {
      const rack = document.getElementById('results');
      if (rack) pendingScroll = Math.max(0, rack.getBoundingClientRect().top + window.scrollY - 140);
      go(presetHash(pv));
    }
    return;
  }
  const dlCvBtn = e.target.closest('[data-download-cv]');
  if (dlCvBtn && window.CV_GEN) {
    const cur = parseHash();
    const sel = cvViewSkills(cur);
    const tf = fr().toasts || {};
    if (P.pinnedOnly) {
      if (!P.pins.size) {
        toast(isFr() && tf.pinFirst ? tf.pinFirst : 'Pin at least one work with ◆ first');
        return;
      }
      const res = window.CV_GEN.download({
        viewName: isFr() ? 'Projets épinglés' : 'Pinned projects',
        selectedSkills: [...sel],
        lang: isFr() ? 'fr' : 'en',
        pinnedIds: [...P.pins],
        pinnedOnly: true,
      });
      toast(isFr() && tf.cvDownloaded
        ? tf.cvDownloaded(res.viewName, res.focusCount + res.coreCount)
        : `CV downloaded — ${res.viewName} (${res.focusCount + res.coreCount} key skills)`);
      return;
    }
    const viewTitle = cvViewTitle(cur);
    const res = window.CV_GEN.download({
      viewName: viewTitle,
      selectedSkills: [...sel],
      lang: isFr() ? 'fr' : 'en',
      pinnedIds: [...P.pins],
      pinnedOnly: false,
    });
    toast(isFr() && tf.cvDownloaded
      ? tf.cvDownloaded(res.viewName, res.focusCount + res.coreCount)
      : `CV downloaded — ${res.viewName} (${res.focusCount + res.coreCount} key skills)`);
    return;
  }
  const aboutCvBtn = e.target.closest('[data-about-cv]');
  if (aboutCvBtn && window.CV_GEN) {
    const pv = presetById[aboutCvBtn.dataset.aboutCv];
    if (!pv) return;
    const res = window.CV_GEN.download({
      viewName: presetName(pv),
      selectedSkills: pv.skills,
      lang: isFr() ? 'fr' : 'en',
      pinnedIds: [...P.pins],
    });
    const tf = fr().toasts || {};
    toast(isFr() && tf.cvDownloaded
      ? tf.cvDownloaded(res.viewName, res.focusCount + res.coreCount)
      : `CV downloaded — ${res.viewName} (${res.focusCount + res.coreCount} key skills)`);
    return;
  }
  const chip = e.target.closest('[data-cat]');
  if (chip) {
    const id = chip.dataset.cat, cur = parseHash();
    /* On /skills a click outside the spectrum still hands off to Home filtered by that mother;
       on Home clicking any mother adds OR removes all of its skills additively (OR-linked). */
    if (cur.view === 'skills' && !chip.closest('.spectrum')) {
      pendingAnchor = 'results';
      go('#/cat/' + id);
      return;
    }
    const sel = effectiveSkills(cur);
    const ids = catSkillIds(id);
    const allPresent = ids.length && ids.every(s => sel.has(s));
    if (allPresent) ids.forEach(s => sel.delete(s));
    else ids.forEach(s => sel.add(s));
    const norm = normalizeSelection(sel);
    if (!chip.closest('.mother-wrap')) {
      const rack = document.getElementById('results') || document.getElementById('skCats');
      if (rack) pendingScroll = Math.max(0, rack.getBoundingClientRect().top + window.scrollY - 130);
    }
    go(rackHash({
      cats: norm.cats,
      skills: norm.skills,
      preset: '',
      shelf: cur.shelf || !!chip.closest('.skill-shelf')
    }));
    return;
  }
  const qClear = e.target.closest('[data-qclear]');
  if (qClear) {
    go(rackHash({q: ''}));
    const ni = document.getElementById('q');
    if (ni) ni.focus();
    return;
  }
  const clear = e.target.closest('[data-clear]');
  if (clear) { go('#/'); return; }
  const card = e.target.closest('.card[data-href]');
  if (card) {
    /* the squares and the pin are controls inside the card, not the card */
    if (e.target.closest('.sq, .m-pin')) return;
    openShow(card.dataset.href.slice('#/p/'.length));
    return;
  }
  const next = e.target.closest('[data-next]');
  if (next) { go(next.dataset.next); return; }
  const shelfBtn = e.target.closest('[data-shelf]');
  if (shelfBtn) {
    e.preventDefault();
    go(rackHash({shelf: !parseHash().shelf}));
    return;
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !SHOW.hidden) { closeShow(); return; }
  const card = e.target.closest?.('.card[data-href]');
  if (card && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    openShow(card.dataset.href.slice('#/p/'.length));
  }
});

/* ------------------------------------------------------------ routing --- */
/* A filter is a coordinate, so every dimension of it is expressible in the URL.
   The dimension that reads as a place — a package is a shelf — stays in the
   path, and the ones that are modifiers ride in the query. */
function parseHash() {
  const rawFull = location.hash.replace(/^#\/?/, '');
  const qi = rawFull.indexOf('?');
  const raw = qi < 0 ? rawFull : rawFull.slice(0, qi);
  const parts = raw.split('/').filter(Boolean);
  const csv = s => s.split(',').filter(Boolean);
  const st = {view: 'home', cats: [], skills: [], skill: '', preset: '', out: '', q: ''};
  if (qi >= 0) for (const kv of rawFull.slice(qi + 1).split('&')) {
    const [k, v] = kv.split('=');
    if (!v) continue;
    const d = decodeURIComponent(v);
    if (k === 'out') st.out = d;
    else if (k === 'q') st.q = d;
    else if (k === 'preset' && presetById[d]) st.preset = d;
    else if (k === 'skills') csv(d).forEach(id => { if (skillById[id] && !st.skills.includes(id)) st.skills.push(id); });
    else if (k === 'skill' && skillById[d] && !st.skills.includes(d)) st.skills.push(d);
  }
  if (parts[0] === 'p' && parts[1]) return Object.assign(st, {view: 'detail', id: parts[1]});
  if (parts[0] === 'certs') return Object.assign(st, {view: 'certs'});
  /* the catalogue is a place, so the package it is read through rides in the
     path behind it rather than stealing the hash from the works rack */
  if (parts[0] === 'skills') {
    st.view = 'skills';
    if (parts[1] === 'cat' && parts[2]) st.cats = csv(parts[2]).filter(id => catById[id]);
    return st;
  }
  if (parts[0] === 'about') return Object.assign(st, {view: 'about'});
  if (parts[0] === 'contact') return Object.assign(st, {view: 'contact'});
  if (parts[0] === 'cat' && parts[1]) {
    st.cats = csv(parts[1]).filter(id => catById[id]);
    if (st.skills.length === 1 && !st.cats.length) st.skill = st.skills[0];
    return st;
  }
  if (parts[0] === 'shelf') {
    st.shelf = true;
    const legacy = parts[1] === 'skill' && skillById[decodeURIComponent(parts[2] || '')];
    if (legacy && !st.skills.includes(legacy.id)) st.skills.push(legacy.id);
    if (st.skills.length === 1 && !st.cats.length) st.skill = st.skills[0];
    return st;
  }
  const solo = parts[0] === 'skill' && skillById[decodeURIComponent(parts[1] || '')];
  if (solo && !st.skills.includes(solo.id)) st.skills.push(solo.id);
  if (parts[0] === 'q') { st.q = decodeURIComponent(parts.slice(1).join('/')); return st; }
  if (st.skills.length === 1 && !st.cats.length) st.skill = st.skills[0];
  return st;
}
function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

/* -------------------------------------------------------------- filter --- */
/* Mother and sub-skills combine additively (OR logic): a work enters the rack if it
   uses ANY selected skill (or any skill inside a selected mother). */
function matches(p, state) {
  const sel = effectiveSkills(state);
  if (sel.size && !(p.skills || []).some(id => sel.has(id))) return false;
  if (state.out && p.output !== state.out) return false;
  if (state.q) {
    const hay = (p.name + ' ' + p.desc + ' ' + p.output + ' ' + p.kind + ' ' + p.year + ' ' +
      (p.tags || []).join(' ') + ' ' + p.skills.map(id => (skillById[id] || {}).name || id).join(' ')).toLowerCase();
    if (!state.q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w))) return false;
  }
  return true;
}
function filtered(state) { return projects.filter(p => matches(p, state)); }

/* ---------------------------------------------------------------- prefs --- */
/* A filter is what you are looking for, so it lives in the hash and survives a
   hand-off. Sort, pins and density are how you like to look at it — those stay
   in localStorage, because a recruiter who opens the link should get their own
   view of the rack, not ours. */
function pref(k, def) {
  try { const v = localStorage.getItem('lordu.' + k); return v === null ? def : JSON.parse(v); }
  catch (e) { return def; }
}
function setPref(k, v) {
  try { localStorage.setItem('lordu.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ }
}

const SORTS = [['order', 'Curated order'], ['year', 'Newest first'], ['name', 'Name A→Z'],
  ['skills', 'Most skills'], ['shots', 'Most screens']];

const P = {
  sort: pref('sort', 'order'),
  rows: pref('rows', false),
  pinnedOnly: false,
  pins: new Set(pref('pins', [])),
};

/* the shortlist is a preference, not a route: pinning never moves you */
function togglePin(id) {
  P.pins.has(id) ? P.pins.delete(id) : P.pins.add(id);
  setPref('pins', [...P.pins]);
}

function sorted(list, state) {
  const ix = id => projects.findIndex(p => p.id === id);
  const sel = effectiveSkills(state);
  const mc = p => (p.skills || []).reduce((n, id) => n + (sel.has(id) ? 1 : 0), 0);
  const by = {
    order: (a, b) => (sel.size ? (mc(b) - mc(a)) : 0) || (ix(a.id) - ix(b.id)),
    year: (a, b) => (b.year - a.year) || ix(a.id) - ix(b.id),
    name: (a, b) => a.name.localeCompare(b.name),
    skills: (a, b) => b.skills.length - a.skills.length || ix(a.id) - ix(b.id),
    shots: (a, b) => b.images.length - a.images.length || ix(a.id) - ix(b.id),
  };
  return list.slice().sort(by[P.sort] || by.order);
}

/* --------------------------------------------------------- saved views --- */
/* A view is a filter you keep coming back to. The rack's filter already lives
   in the URL, so saving one means saving a hash — which makes a saved view and
   a link sent to a hirer the same object. Sort, density and the shortlist ride
   along with it, because a view is also a way of looking at the rack. */
let views = pref('views', []);
const saveViews = () => setPref('views', views);

function currentHash() {
  const cur = parseHash();
  return buildHash({cats: cur.cats, skills: cur.skills, preset: cur.preset, out: cur.out, q: cur.q, shelf: cur.shelf});
}
function viewChips() {
  if (!views.length) return `<span class="views-none">${isFr() ? fr().home.viewsEmpty : 'none yet — filter, then save'}</span>`;
  const curH = currentHash();
  return views.map((v, i) => `<span class="chip view-chip${v.hash === curH ? ' on' : ''}" style="--h:#7f8cff">
    <span class="face"><button type="button" class="vx-name" data-view="${i}">${esc(v.name)}</button>
      <button type="button" class="vx" data-delview="${i}" aria-label="${isFr() ? 'Supprimer la vue ' : 'Delete view '}${esc(v.name)}">×</button></span></span>`).join('');
}
function presetChips(state) {
  return PRESET_VIEWS.map(pv => {
    const on = state.preset === pv.id;
    return `<button type="button" class="preset-chip${on ? ' on' : ''}" data-preset="${pv.id}" aria-pressed="${on}" style="--h:hsl(${pv.hue} 86% 58%)">
      <span class="dot" aria-hidden="true"></span><span>${esc(presetName(pv))}</span>
    </button>`;
  }).join('');
}

/* ------------------------------------------------------------- toast --- */
/* A filter that empties the rack should be one keystroke to undo, because the
   thing a hirer was looking at is worth more than the click that cleared it. */
let toastTimer = null, undoFn = null, toastStamp = 0;
const toastBox = document.getElementById('toast');
function toast(msg, undo) {
  if (!toastBox) return;
  /* one timer for both the auto-dismiss and the fade-out, so a toast raised by
     a click that also dismisses the previous one is not killed by its clock */
  clearTimeout(toastTimer);
  toastStamp = performance.now();
  undoFn = undo || null;
  document.getElementById('toastMsg').textContent = msg;
  document.getElementById('toastUndo').hidden = !undo;
  toastBox.hidden = false;
  requestAnimationFrame(() => toastBox.classList.add('on'));
  toastTimer = setTimeout(hideToast, undo ? 6500 : 2600);
}
function hideToast() {
  if (!toastBox) return;
  clearTimeout(toastTimer);
  toastBox.classList.remove('on');
  toastTimer = setTimeout(() => { toastBox.hidden = true; }, 260);
}
document.addEventListener('click', e => {
  if (!toastBox || toastBox.hidden || performance.now() - toastStamp < 80) return;
  if (e.target.closest('#toastUndo')) {
    if (undoFn) undoFn();
    undoFn = null;
    hideToast();
    return;
  }
  if (!e.target.closest('.toast')) hideToast();
});

function clearFilters() {
  const prev = location.hash || '#/';
  const prevRack = {sort: P.sort, rows: P.rows, pinnedOnly: P.pinnedOnly};
  P.pinnedOnly = false;
  go('#/');
  toast('Filters cleared', () => {
    P.sort = prevRack.sort; P.rows = prevRack.rows; P.pinnedOnly = prevRack.pinnedOnly;
    go(prev);
  });
}

function applyView(v) {
  P.sort = v.sort || 'order';
  P.rows = !!v.rows;
  P.pinnedOnly = !!v.pinnedOnly;
  setPref('sort', P.sort);
  setPref('rows', P.rows);
  go(v.hash);
  toast('View "' + v.name + '" applied');
}

document.addEventListener('click', e => {
  const del = e.target.closest('[data-delview]');
  if (del) {
    const i = Number(del.dataset.delview), gone = views[i];
    views.splice(i, 1);
    saveViews();
    render({keepFocus: true});
    toast('View "' + gone.name + '" deleted', () => {
      views.splice(i, 0, gone); saveViews(); render({keepFocus: true});
    });
    return;
  }
  const use = e.target.closest('[data-view]');
  if (use) { applyView(views[Number(use.dataset.view)]); return; }
  if (e.target.closest('[data-clearall]')) { clearFilters(); return; }
  if (e.target.closest('#saveViewBtn')) {
    const form = document.getElementById('viewForm');
    document.getElementById('saveViewBtn').hidden = true;
    form.hidden = false;
    document.getElementById('viewName').focus();
    return;
  }
  if (e.target.closest('#viewCancel')) {
    document.getElementById('viewForm').hidden = true;
    document.getElementById('saveViewBtn').hidden = false;
  }
});

document.addEventListener('submit', e => {
  if (e.target.id !== 'viewForm') return;
  e.preventDefault();
  const name = document.getElementById('viewName').value.trim() || ('View ' + (views.length + 1));
  views.push({name, hash: currentHash(), sort: P.sort, rows: P.rows, pinnedOnly: P.pinnedOnly});
  saveViews();
  render({keepFocus: true});
  toast('View "' + name + '" saved');
});

/* ---------------------------------------------------------- background --- */
/* The base's background is five stacked layers and the cursor already
   parallaxes them. The row is pressed buttons and the whole state is six
   booleans in localStorage: whether a layer is lit. What the currents are
   made of is field.js's business — a shipped exposure, a dice that rerolls the
   ceiling under it, and the deck below that lets a visitor move one dial. */
let showFieldControls = false;

const BG_KEYS = [
  {id: 'grid', label: 'Grid', title: 'The dot ground under everything'},
  {id: 'mash', label: 'Mashrabiya', title: 'The ceiling the currents run on, laid as a ground'},
  {id: 'field', label: 'Currents', title: 'The walked web itself'},
  {id: 'glow', label: 'Glow', title: 'The wake each run carries — off until a roll asks for it'},
  {id: 'scan', label: 'Scan', title: 'The slow sweep over the hero'},
  {id: 'fx',   label: 'Cursor', title: 'Move the pointer and the currents run from it; click and they die where you struck, and the net rings out from that joint'},
];

function loadBg() {
  /* Default visual layer discipline: Mashrabiya, Currents, and Cursor active;
     Grid, Glow, and Scan disabled for both modes. */
  const on = {grid: 0, mash: 1, field: 1, glow: 0, scan: 0, fx: 1};
  try { Object.assign(on, JSON.parse(localStorage.getItem('lordu.bg.v3') || '{}')); } catch (e) { /* first visit */ }
  return on;
}
const bgOn = loadBg();

/* the lattice the page draws behind the hero and the lattice the currents run
   are the same one, so a reseed moves both together — including the tile,
   which the ground layers inset and size themselves by. Twelve-fold families
   tile on a triangular lattice, so the cell is not square and each axis has to
   be carried separately. */
function applyMash() {
  if (!window.PATTERNS || !window.FIELD) return;
  const el = document.querySelector('.bg-mash');
  if (!el) return;
  const bg = document.querySelector('.bg');
  if (document.documentElement.classList.contains('day') && window.MASH_DAY) {
    const onHome = parseHash().view === 'home';
    const lineScale = ((window.DAY_GLAZE ? DAY_GLAZE.state.line : 220) / 100);
    const strokeW = +(1.15 * lineScale).toFixed(2);
    const m = MASH_DAY.get(FIELD.params.pattern, FIELD.params.cell);
    if (bg) {
      bg.style.setProperty('--tw', m.w.toFixed(2) + 'px');
      bg.style.setProperty('--th', m.h.toFixed(2) + 'px');
    }
    el.style.backgroundImage = MASH_DAY.tileUrl(m.id, m.cell, onHome ? {
      color: '#1c2026',
      op: 0.72,
      width: strokeW
    } : {
      color: '#1c2026',
      op: 0.24,
      width: strokeW
    });
    el.style.backgroundSize = m.w.toFixed(2) + 'px ' + m.h.toFixed(2) + 'px';
    paintFieldTag();
    return;
  }
  const p = FIELD.pattern, C = FIELD.params.cell, u = p.unit(C);
  if (bg) {
    bg.style.setProperty('--tw', u.w + 'px');
    bg.style.setProperty('--th', u.h + 'px');
  }
  el.style.backgroundImage = PATTERNS.tileUrl(p, C, mashOpts());
  el.style.backgroundSize = u.w + 'px ' + u.h + 'px';
  paintFieldTag();
}
/* Daylight incises. The same lattice, drawn in a dark stroke and read as a cut
   into the plaster rather than a lamp behind it — which is why the opacity goes
   *up* while the colour goes dark: a night line at .1 is a glow, and a day line
   at .1 is nothing at all.
   Daylight used to lay the panel here too, one glaze to a set, until the plate
   grew a module of its own: a tiled picture cannot show a stone arriving, so the
   stones went to a canvas and this layer went back to being the ruling. */
function mashOpts() {
  if (!document.documentElement.classList.contains('day')) {
    /* a web ruled as densely as the ray-star lattice carries its own reading
       weight: at the girih's .1 its straps are still there but the eye gets
       only the currents, so the family says how loud its ground is and the
       sparse ones keep the old stop */
    return { op: (FIELD.pattern && FIELD.pattern.ground) || .1, width: 1 };
  }
  return {op: .38, width: 1.05, color: '#3b3327', fam: {0: 1, 1: 0, 2: .85}};
}
/* the ceiling belongs to the field and the ground belongs to the ceiling, so
   the page listens rather than remembering to repaint itself after each call
   that can move them — a reseed, a rolled family, anything added later */
addEventListener('ceilingchange', applyMash);
function syncFieldControlsUi() {
  const bk = document.querySelector('.bg-keys');
  if (bk) {
    bk.outerHTML = bgKeys();
    const newBk = document.querySelector('.bg-keys');
    const deck = document.querySelector('.field-deck');
    if (showFieldControls) {
      if (deck) deck.outerHTML = fieldDeck();
      else if (newBk) newBk.insertAdjacentHTML('afterend', fieldDeck());
    } else if (deck) {
      deck.remove();
    }
  }
  paintFieldTag();
  requestAnimationFrame(paintDeck);
}

let lastRandClick = 0;
let lastScreenDblClick = 0;

function toggleFieldControls() {
  showFieldControls = !showFieldControls;
  /* the row changes home when it opens: the slim roll sits beside the paragraph,
     the full deck takes the band under the card, so the page is laid out again
     rather than patched in place */
  render({ keepFocus: true });
  const tf = fr().toasts || {};
  toast(showFieldControls
    ? (isFr() ? tf.unlocked : 'Parameters unlocked')
    : (isFr() ? tf.hidden : 'Parameters hidden'));
}

addEventListener('fieldmode', () => {
  applyMash();
  if (window.PLANCHE) PLANCHE.sync();
  if (window.DAY_GLAZE) {
    DAY_GLAZE.setActive(isDay() && parseHash().view === 'home' && !!bgOn.mash);
    if (DAY_GLAZE.setPointer) DAY_GLAZE.setPointer(!!bgOn.fx);
  }
  const sw = document.querySelector('[data-inksw]');
  if (sw && window.FIELD) sw.innerHTML = inkDots(FIELD.params.ink);
  syncFieldControlsUi();
});

/* which ceiling the currents / glazes are running on, in the corner of the same row */
function paintFieldTag() {
  const tag = document.getElementById('fieldTag');
  if (!tag || !window.FIELD) return;
  let text;
  if (isDay() && window.MASH_DAY) {
    const m = MASH_DAY.get(FIELD.params.pattern, FIELD.params.cell);
    const ink = FIELD.params.ink;
    const inkName = ink[0].toUpperCase() + ink.slice(1);
    const dg = window.DAY_GLAZE;
    const texObj = dg && dg.options.texes.find(o => o.v === dg.state.tex);
    text = m.name + ' · ' + inkName + (texObj ? ' · ' + texObj.name : '');
  } else {
    const p = FIELD.pattern;
    text = p.name + ' · 0x' + FIELD.seed.toString(16).toUpperCase().padStart(4, '0');
  }
  tag.textContent = text;
  tag.title = text;
}

/* ── the field deck ───────────────────────────────────────────────────────
   The lab had seven sliders behind the field; the base dropped them and kept
   the dice. Both were right at the time — a portfolio should not need a manual
   — but the currents are the one part of this page that rewards playing with,
   so the dials are back. They are not the lab's sidebar: each is a plate in the
   same cut-corner idiom as the background row, the number reads itself in mono,
   and every one paints now. FIELD.limits owns the range and the step, so the
   slider can never ask the plotter for a lattice the page cannot afford.

   The two keys are two pictures, so they are two decks. At night every dial
   belongs to the currents; in daylight the subject is the floor, and a floor is
   decided before it is measured — which lines were allowed to cut it, what the
   kiln left on its face, the order the rocks arrive in. Those three are not
   numbers, so they are plates rather than rails. The navbar switch fires
   `fieldmode` and the deck repaints itself into whichever set the key asks for. */
const R_CELL = {k: 'cell', lab: 'Cell', fmt: v => v + 'px',
  title: 'How big a lattice joint is — the ceiling gets denser or coarser, and so does the cut'};
const DECK = [
  R_CELL,
  {k: 'traces',  lab: 'Trails',  fmt: v => String(v),
   title: 'How many currents run at once — a roll leaves this between 240 and 520 and the busy end rare'},
  {k: 'speed',   lab: 'Speed',   fmt: v => v.toFixed(2) + '×',
   title: 'How fast a current walks an edge — a roll runs it 0.90 to 1.70 times, and a full ceiling crawls whatever the dial says'},
  {k: 'settle',  lab: 'Settle',  fmt: v => v + '%',
   title: 'How far above itself a fresh roll starts and how long it takes to ease back — high opens busy and dries stable, 0 never moves'},
  {k: 'persist', lab: 'Persist', fmt: v => v + '%',
   title: 'How long the ink stays on the canvas — a roll keeps it in 95-97% and the coarsest web takes the top of the band'},
  {k: 'glow',    lab: 'Bloom',   fmt: v => v + '%',
   title: 'The wake each run carries — a roll picks it at the fine end and drives it to 100% by the coarse end'},
  {k: 'halo',    lab: 'Halo',    fmt: v => v + '%',
   title: 'Light around the lattice, in the colour that fills it — full at the fine end, never below half at the coarsest'},
  {k: 'width',   lab: 'Line',    fmt: v => v.toFixed(2),
   title: 'Stroke width of a current, in css pixels — the roll runs it with the cell, thinnest line on the smallest cell'},
  {k: 'bias',    lab: 'Bias',    fmt: v => Math.round(v * 100) + '%',
   title: 'How often a current keeps turning the same way — high draws spirals, 0 wanders'}
];
const FLOOR = [
  R_CELL,
  {k: 'pace',   lab: 'Sweep',  fmt: v => v + 's',
   title: 'How long the floor takes to lay itself, corner to corner — the dial is the whole of the waiting'},
  {k: 'joint',  lab: 'Joint',  fmt: v => v + '%',
   title: 'The mortar, as a share of the shipped strap width — every rock gives up this much on every side'},
  {k: 'grain',  lab: 'Grain',  fmt: v => v + '%',
   title: 'Batch to batch: how far a rock may drift from its own glaze — 0 is one tile repeated, high is a kiln'},
  {k: 'relief', lab: 'Relief', fmt: v => v + '%',
   title: 'How much the cut edge catches the light — low reads as flat tile, high as hand-chiselled stone'},
  {k: 'sun',    lab: 'Sun',    fmt: v => v + '%',
   title: 'How far each glaze is lifted toward the daylight, so the same pavement can read indoors or out'}
];
const PLATES = [
  {k: 'cut',    lab: 'Cut',     list: 'cuts',
   title: 'Which lines of the drawing are allowed to be a wall between two rocks'},
  {k: 'tex',    lab: 'Surface', list: 'texes',
   title: 'What the kiln left on the face of each rock'},
  {k: 'spread', lab: 'Laying',  list: 'spreads',
   title: 'The order the rocks arrive in — the difference between a floor being laid and a floor appearing'}
];

const DAY_RAILS = [
  {k: 'line',   lab: 'Line',   fmt: v => v + '%',
   title: 'Weight of the single incised dividing lines in daylight mode'},
  {k: 'relief', lab: 'Relief', fmt: v => v + '%',
   title: 'Texture depth — bevels, kiln sheen, craquelure and chisel facets across each cut piece'},
  {k: 'kiln',   lab: 'Kiln',   fmt: v => v + '%',
   title: 'Kiln firing variation between neighboring ceramic pieces — 0 is uniform glaze, high is wood-kiln nuance'},
  {k: 'pace',   lab: 'Sweep',  fmt: v => Number(v).toFixed(1) + 's',
   title: 'Duration of the laying animation wave across the hero'}
];

const inkDots = k => {
  const day = document.documentElement.classList.contains('day');
  const pal = (day && window.DAY_GLAZE) ? DAY_GLAZE.paletteFor(k)
    : ((day && window.FIELD && FIELD.dayPalettes) ? FIELD.dayPalettes[k] : FIELD.palettes[k]);
  return (pal || []).map(c => `<i style="background:${c}"></i>`).join('');
};

function fieldDeck() {
  if (!showFieldControls || !window.FIELD || !FIELD.limits || !window.PATTERNS) return '';
  const p = FIELD.params;
  if (isDay()) {
    const list = window.MASH_DAY ? MASH_DAY.list : PATTERNS.list.filter(pt => !pt.dayOnly);
    const activeId = window.MASH_DAY ? MASH_DAY.byId(p.pattern).id : p.pattern;
    const dg = window.DAY_GLAZE;
    const ds = dg ? dg.state : { filler: 'auto', coloring: 'auto', tex: 'glaze', anim: 'wave', relief: 68, kiln: 24, pace: 3.0 };
    const inkName = k => k[0].toUpperCase() + k.slice(1);
    const dgPlates = dg ? [
      { k: 'filler',   lab: 'Filler',    list: dg.options.fillers,   title: 'Optional neutral binder glaze (off-white, charcoal or umber clay)' },
      { k: 'coloring', lab: 'Glaze rule',list: dg.options.colorings, title: 'Set-by-set for multi-set stars, seeded variety inside smaller sets' },
      { k: 'tex',      lab: 'Texture',   list: dg.options.texes,     title: 'Ceramic glaze, chiselled facet, crackle faience, clay, veined marble or inlay' },
      { k: 'anim',     lab: 'Laying',    list: dg.options.anims,     title: 'Choreographed stone arrival animation' }
    ] : [];
    const fkRails = [R_CELL].map(d => {
      const lim = FIELD.limits[d.k], [lo, hi] = lim, v = p[d.k];
      return `<label class="fader"><span class="fl">${d.lab}</span>
        <output class="fv" data-fv="${d.k}">${d.fmt(v)}</output>
        <input type="range" data-fk="${d.k}" min="${lo}" max="${hi}" step="${lim[2]}" value="${v}"
          style="--p:${((v - lo) / (hi - lo) * 100).toFixed(1)}%" aria-label="${d.lab}"
          title="${d.title}"></label>`;
    }).join('');
    const dayRails = dg ? DAY_RAILS.map(d => {
      const lim = dg.limits[d.k], [lo, hi] = lim, v = ds[d.k];
      return `<label class="fader"><span class="fl">${d.lab}</span>
        <output class="fv" data-dayv="${d.k}">${d.fmt(v)}</output>
        <input type="range" data-dayk="${d.k}" min="${lo}" max="${hi}" step="${lim[2]}" value="${v}"
          style="--p:${((v - lo) / (hi - lo) * 100).toFixed(1)}%" aria-label="${d.lab}"
          title="${d.title}"></label>`;
    }).join('') : '';
    return `<div class="field-deck" role="group" aria-label="Zellij glazing, textures and animation">
      <div class="deck-head">
        <span class="tb-lab">Zellij</span>
        <label class="sel"><span>Pattern</span>
          <select data-fk="pattern" aria-label="Zellij pattern">
            ${list.map(pt => `<option value="${pt.id}"${pt.id === activeId ? ' selected' : ''}>${esc(pt.name)}</option>`).join('')}
          </select></label>
        <label class="sel"><span>Ink</span><span class="ink-sw" data-inksw aria-hidden="true">${inkDots(p.ink)}</span>
          <select data-fk="ink" aria-label="Daylight ceramic glaze palette derived from dark mode ink">
            ${FIELD.inks.map(k => `<option value="${k}"${k === p.ink ? ' selected' : ''}>${inkName(k)}</option>`).join('')}
          </select></label>
        <button type="button" class="tb-btn" data-daybtn="replay" title="Replay the laying animation (or click anywhere on the pattern)">Replay</button>
        <button type="button" class="tb-btn" data-daybtn="shuffle" title="Roll a fresh seeded glaze variation">Shuffle</button>
        <button type="button" class="tb-btn" data-deckreset title="Reset daylight zellij to shipped defaults">Reset</button>
        <span class="field-tag" data-deckseed></span>
      </div>
      ${dgPlates.length ? `<div class="deck-plates">
        ${dgPlates.map(pl => `<label class="sel"><span>${pl.lab}</span>
          <select data-dayk="${pl.k}" title="${pl.title}" aria-label="${pl.lab}">
            ${pl.list.map(o => `<option value="${o.v}"${o.v === ds[pl.k] ? ' selected' : ''} title="${esc(o.title)}">${esc(o.name)}</option>`).join('')}
          </select></label>`).join('')}
      </div>` : ''}
      <div class="day-key" data-daykey aria-label="Piece sets and glazes in this pattern"></div>
      <div class="deck-rails">${fkRails}${dayRails}</div>
    </div>`;
  }
  const day = false;
  const rails = day ? FLOOR : DECK;
  const inkName = k => k[0].toUpperCase() + k.slice(1);
  return `<div class="field-deck" role="group" aria-label="${day ? 'Zellij floor parameters' : 'Current field parameters'}">
    <div class="deck-head">
      <span class="tb-lab">Field</span>
      <label class="sel"><span>Ceiling</span>
        <select data-fk="pattern" aria-label="Which moucharabieh lattice the currents run on">
          ${PATTERNS.list.filter(pt => !pt.dayOnly).map(pt => `<option value="${pt.id}"${pt.id === p.pattern ? ' selected' : ''}>${esc(pt.name)}</option>`).join('')}
        </select></label>
      <label class="sel"><span>Ink</span><span class="ink-sw" data-inksw aria-hidden="true">${inkDots(p.ink)}</span>
        <select data-fk="ink" aria-label="Ink palette">
          ${FIELD.inks.map(k => `<option value="${k}"${k === p.ink ? ' selected' : ''}>${inkName(k)}</option>`).join('')}
        </select></label>
      <button type="button" class="tb-btn" data-deckreset title="Back to the shipped field: the girih web at its own scale, the lamp inks, no turn bias">Reset</button>
      <span class="field-tag" data-deckseed></span>
    </div>
    ${day ? `<div class="deck-plates">
    ${PLATES.map(pl => `<label class="sel"><span>${pl.lab}</span>
      <select data-fk="${pl.k}" title="${pl.title}" aria-label="${pl.lab} of the floor">
        ${FIELD[pl.list].map(o => `<option value="${o.v}"${o.v === p[pl.k] ? ' selected' : ''} title="${o.title}">${esc(o.name)}</option>`).join('')}
      </select></label>`).join('')}
    </div>` : ''}
    <div class="deck-rails">
    ${rails.map(d => {
      const lim = FIELD.limits[d.k];
      if (!lim) return '';
      const [lo, hi] = lim, v = p[d.k];
      return `<label class="fader"><span class="fl">${d.lab}</span>
        <output class="fv" data-fv="${d.k}">${d.fmt(v)}</output>
        <input type="range" data-fk="${d.k}" min="${lo}" max="${hi}" step="${lim[2]}" value="${v}"
          style="--p:${((v - lo) / (hi - lo) * 100).toFixed(1)}%" aria-label="${d.lab}"
          title="${d.title}"></label>`;
    }).join('')}
    </div>
  </div>`;
}

/* the deck reads the field, never the other way round: after a reseed, a reset
   or a ceiling change the sliders take whatever the plotter settled on. The
   dial under the finger keeps its own value, so a drag never fights a repaint.
   Both sets are walked, because the rails the page is showing depend on the key
   and the numbers belong to the field — and a dial that is not on the plate
   simply has nothing to write to. */
function paintDeck() {
  if (!window.FIELD || !FIELD.limits) return;
  const p = FIELD.params;
  DECK.concat(FLOOR).forEach(d => {
    const lim = FIELD.limits[d.k];
    if (!lim) return;
    const out = document.querySelector(`[data-fv="${d.k}"]`);
    const inp = document.querySelector(`input[data-fk="${d.k}"]`);
    if (out) out.textContent = d.fmt(p[d.k]);
    if (!inp) return;
    inp.style.setProperty('--p', ((p[d.k] - lim[0]) / (lim[1] - lim[0]) * 100).toFixed(1) + '%');
    if (document.activeElement !== inp) inp.value = p[d.k];
  });
  document.querySelectorAll('select[data-fk]').forEach(s => {
    const val = (isDay() && s.dataset.fk === 'pattern' && window.MASH_DAY)
      ? MASH_DAY.byId(p.pattern).id : p[s.dataset.fk];
    s.value = val;
  });
  const sw = document.querySelector('[data-inksw]');
  if (sw) sw.innerHTML = inkDots(p.ink);
  const seed = document.querySelector('[data-deckseed]');
  if (seed) {
    if (isDay() && window.MASH_DAY) {
      const m = MASH_DAY.get(p.pattern, p.cell);
      seed.textContent = m.stones + ' stones · ' + m.sets.length + ' sets';
    } else {
      seed.textContent = 'seed 0x' + FIELD.seed.toString(16).toUpperCase().padStart(4, '0');
    }
  }
  if (window.DAY_GLAZE) {
    const ds = DAY_GLAZE.state;
    DAY_RAILS.forEach(d => {
      const lim = DAY_GLAZE.limits[d.k];
      if (!lim) return;
      const out = document.querySelector(`[data-dayv="${d.k}"]`);
      const inp = document.querySelector(`input[data-dayk="${d.k}"]`);
      if (out) out.textContent = d.fmt(ds[d.k]);
      if (!inp) return;
      inp.style.setProperty('--p', ((ds[d.k] - lim[0]) / (lim[1] - lim[0]) * 100).toFixed(1) + '%');
      if (document.activeElement !== inp) inp.value = ds[d.k];
    });
    document.querySelectorAll('select[data-dayk]').forEach(s => {
      if (ds[s.dataset.dayk] !== undefined) s.value = ds[s.dataset.dayk];
    });
  }
  const key = document.querySelector('[data-daykey]');
  if (key && window.MASH_DAY) {
    const m = MASH_DAY.get(p.pattern, p.cell);
    const swList = window.DAY_GLAZE ? DAY_GLAZE.setSwatches(m, p.ink) : null;
    key.innerHTML = m.sets.map((s, idx) => {
      const sw = swList && swList[idx];
      const dots = sw ? `<span class="set-sw" aria-hidden="true">${sw.colors.map(c => `<i style="background:${c}"></i>`).join('')}</span>` : '';
      const modeTip = sw && sw.mode === 'mix' ? ' · seeded random glazes' : '';
      return `<span class="day-set" title="${esc(s.name)} (${esc(s.ar)}) — ${s.count} stones per repeat${modeTip}">${dots}${esc(s.name)} <em>${esc(s.ar)}</em> <b>${s.count}</b></span>`;
    }).join('');
  }
}

function applyBg() {
  BG_KEYS.forEach(k => {
    document.body.classList.toggle('off-' + k.id, !bgOn[k.id]);
    document.querySelectorAll(`[data-bgkey="${k.id}"]`)
      .forEach(el => el.setAttribute('aria-pressed', String(!!bgOn[k.id])));
  });
  if (window.FIELD) {
    FIELD.setActive(!!bgOn.field && parseHash().view === 'home');
    /* the Cursor key is the interaction, not the light: on the hero it owns the
       flee and the click-kill, and the white spotlight is left off that route */
    if (FIELD.setPointer) FIELD.setPointer(!!bgOn.fx);
  }
  if (window.DAY_GLAZE) {
    DAY_GLAZE.setActive(isDay() && parseHash().view === 'home' && !!bgOn.mash);
    if (DAY_GLAZE.setPointer) DAY_GLAZE.setPointer(!!bgOn.fx);
  }
}

function bgKeys() {
  const randLabel = isFr() ? fr().home.randomize : 'Randomize';
  if (!showFieldControls) {
    return `<div class="bg-keys bg-keys-slim" role="group" aria-label="Pattern randomizer">
      <button type="button" class="tb-btn tb-rand" data-fieldrand title="Roll a fresh pattern, ink palette, and layout using the shipped intervals">
        <span aria-hidden="true">↻</span>${randLabel}</button>
      <span class="field-tag" id="fieldTag"></span>
    </div>`;
  }
  return `<div class="bg-keys" role="group" aria-label="Background layers">
    <span class="tb-lab">Background</span>
    ${BG_KEYS.map(k => `<button type="button" class="sw" data-bgkey="${k.id}" aria-pressed="${!!bgOn[k.id]}" title="${k.title}">
      <span class="face"><span class="knob" aria-hidden="true"></span>${k.label}</span></button>`).join('')}
    <button type="button" class="tb-btn" data-fieldrand title="Roll the ceiling and reseed the currents — new lattice, walk, ink and bloom, then a fresh settle">
      <span aria-hidden="true">↻</span>${randLabel}</button>
    <span class="field-tag" id="fieldTag"></span>
  </div>`;
}

/* the catalogue's own index: a bar per package, its height the number of skills
   proved inside it — the whole catalogue, on both pages, so one chart means one
   thing wherever it is painted. Each column is the filter: one click, one
   package; the same bar again lets everything back. */
const SP_PAT = [180, 45, 90, 135, 0, 60, 120];
function spectrum(state) {
  const counts = D.categories.map(c => (skillsByCat[c.id] || []).length);
  const max = Math.max(1, ...counts);
  return `<div class="spectrum" role="group" aria-label="Skills per package">
      ${D.categories.map((c, i) => {
        const n = counts[i], on = state.cats.includes(c.id), nm = catName(c);
        const pct = Math.max(8, Math.round(n / max * 82));
        return `<button type="button" class="sp-col" data-cat="${c.id}" aria-pressed="${on}"
          style="--h:${catColor(c)};--pat:${SP_PAT[i % 7]}deg"
          aria-label="${esc(nm)} — ${n} skills, filter the rack">
          <span class="sp-num">${n}</span>
          <i class="sp-bar" style="--hh:${pct}%;--hw:${pct}%"></i>
          <span class="sp-name">${esc(nm)}</span></button>`;
      }).join('')}
    </div>`;
}

function pkgCard(c, list, state) {
  const col = catColor(c);
  const on = state.cats.includes(c.id);
  const nm = catName(c);
  const inGrp = {};
  list.forEach(s => (inGrp[s.grp] = inGrp[s.grp] || []).push(s));
  return `<section class="sk-card${on ? ' on' : ''}" style="--h:${col}"><div class="face">
    <button type="button" class="sk-head" data-cat="${c.id}" aria-pressed="${on}"
      aria-label="${esc(nm)} — ${list.length} skills, filter the rack">
      <span class="dot" aria-hidden="true"></span><h4>${esc(nm)}</h4>
      <span class="n">${list.length}</span></button>
    ${c.groups.map(g => {
      const l = inGrp[g.id] || [];
      if (!l.length) return '';
      l.sort((a, b) => (skillWorkCount[b.id] || 0) - (skillWorkCount[a.id] || 0));
      return `<div class="sk-grp"><div class="sk-lab">${esc(grpName(g))}</div>
        <div class="sk-tags">${l.map(s => skillTag(s, {count: skillWorkCount[s.id] || 0})).join('')}</div>
      </div>`;
    }).join('')}
  </div></section>`;
}

function mothers(state) {
  const allWord = isFr() ? fr().home.motherAll : 'All';
  const clearWord = isFr() ? (fr().home.motherClear || 'Clear') : 'Clear';
  const sel = effectiveSkills(state);
  return `<div class="chipset mothers-list" role="group" aria-label="Skill packages">
    ${D.categories.map(c => {
      const list = (skillsByCat[c.id] || []).slice()
        .sort((a, b) => (skillWorkCount[b.id] || 0) - (skillWorkCount[a.id] || 0) || a.name.localeCompare(b.name));
      const n = list.length;
      const picked = list.filter(s => sel.has(s.id)).length;
      const allOn = picked === n && n > 0;
      const partial = picked > 0 && picked < n;
      const nm = catName(c);
      return `<div class="mother-wrap" style="--h:${catColor(c)}">
        <button type="button" class="chip${allOn ? ' on' : ''}${partial ? ' has-skill' : ''}" data-cat="${c.id}"
          aria-pressed="${allOn ? 'true' : partial ? 'mixed' : 'false'}" aria-haspopup="menu"
          aria-label="${esc(nm)} — ${picked}/${n} skills">
          <span class="face"><span class="dot" aria-hidden="true"></span>${esc(nm)}
            <span class="n">${partial ? `${picked}/${n}` : n}</span><span class="caret" aria-hidden="true">▾</span></span></button>
        <div class="mother-menu" role="menu" aria-label="${esc(nm)}">
          <div class="mm-panel">
            <div class="mm-head">
              <span class="mm-title">${esc(nm)}</span>
              <button type="button" class="mm-all" data-cat="${c.id}">${allOn ? clearWord : allWord} ${n}</button>
            </div>
            <div class="mm-list">
              ${list.map(s => {
                const sOn = sel.has(s.id);
                return `<button type="button" class="mm-skill${sOn ? ' on' : ''}" data-pickskill="${s.id}" role="menuitemcheckbox" aria-checked="${sOn}">
                  ${icon(s.icon)}<span class="mm-nm">${esc(s.name)}</span><span class="mm-cnt">${skillWorkCount[s.id] || 0}</span>
                </button>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;
}

function readoutTickets(total, cats) {
  const rk = isFr() ? fr().home.readout : null;
  const cells = [
    [rk ? rk.works : 'works', total],
    [rk ? rk.skills : 'skills', D.skills.length],
    [rk ? rk.packages : 'packages', cats.length],
    [rk ? rk.internships : 'internships', projects.filter(p => p.kind === 'Internship').length],
    [rk ? rk.subjects : 'subjects', D.coursework.length],
    [rk ? rk.graduates : 'graduates', 2027],
  ];
  return `<ul class="readout">${cells.map(([k, v]) =>
    `<li class="tk"><span class="face"><span class="k">${k}</span><b class="v">${v}</b></span></li>`
  ).join('')}</ul>`;
}

/* ---------------------------------------------------------------- home --- */
function renderHome(state) {
  const fh = fr().home;
  document.title = isFr() ? fh.title : 'Mohamed Amine Chafik — LORDUSecurity · Portfolio';
  const sel = effectiveSkills(state);
  const shown = filtered(state).filter(p => !P.pinnedOnly || P.pins.has(p.id));
  const list = sorted(shown, state);
  shownList = list;
  const total = projects.length;
  const cats = D.categories;
  const norm = normalizeSelection(sel);
  const catsOn = norm.cats.map(id => catById[id]).filter(Boolean);
  const skillsOn = norm.skills.map(id => skillById[id]).filter(Boolean);
  const active = sel.size || state.out || state.q;

  const shelf = `<section class="wrap mothers-bar" aria-label="Skill packages">
    <div class="mothers-head">
      <div class="mothers-title"><h3>${isFr() ? fh.mothersTitle : 'Mother skills'}</h3>
        <span>${isFr() ? fh.mothersHint(D.skills.length) : `Click a package to select all, or hover to combine any of <b>${D.skills.length} skills</b> (OR filter)`}</span>
      </div>
      <a class="btn btn-sm btn-ghost cut cut-4" href="#/skills"><span class="face">${isFr() ? fh.fullCatalogue : 'Full catalogue'} <span class="arr">↗</span></span></a>
    </div>
    ${mothers(state)}
  </section>`;

  const cards = list.map((p, i) => {
    const kindCls = p.kind === 'Internship' ? ' intern' : '';
    const matchCnt = sel.size ? (p.skills || []).reduce((acc, sid) => acc + (sel.has(sid) ? 1 : 0), 0) : 0;
    const tags = p.tags.map(id => {
      const c = catById[id];
      const catSkills = p.skills.map(sid => skillById[sid]).filter(s => s && s.cat === id);
      const lead = catSkills[0];
      const on = catSkills.some(s => sel.has(s.id));
      return `<button type="button" class="sq${on ? ' on' : ''}" data-cat="${id}"${lead ? ` data-skill="${lead.id}" data-proj="${p.id}" data-catn="${catSkills.length}"` : ''} aria-pressed="${on}" style="--h:${catColor(c)}" aria-label="${esc(catName(c) + (lead ? ' · ' + lead.name : ''))}"><span class="fill"></span></button>`;
    }).join('');
    const pinned = P.pins.has(p.id);
    const footLeft = matchCnt
      ? (isFr() ? `${fh.matchBadge(matchCnt)} · ${fh.skillsCount(p.skills.length)}` : `${matchCnt} matched · ${p.skills.length} skills`)
      : (isFr() ? fh.skillsCount(p.skills.length) : `${p.skills.length} skills`);
    return `<article class="card${pinned ? ' pinned' : ''}" role="link" tabindex="0" data-href="#/p/${p.id}" style="--accent:${accent(p)};${tintVars(accent(p))};--shape:${chamfer(p.cuts)}" aria-label="${esc(p.name)}">
      <div class="face">
        <div class="card-media">
          <img src="${img(p, p.hero)}" alt="${esc(p.name)} interface" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async">
          <div class="scan"></div>
          <span class="idx">${String(i + 1).padStart(2, '0')}</span>
          <span class="kind${kindCls}">${esc(trKind(p.kind))}</span>
          ${p.output ? `<span class="output">${esc(trOut(p.output))}</span>` : ''}
          <button type="button" class="m-pin" data-pin="${p.id}" aria-pressed="${pinned}"
            aria-label="${pinned ? 'Unpin' : 'Pin'} ${esc(p.name)}">◆</button>
        </div>
        <div class="card-body">
          <div class="card-top">
            ${p.logo ? `<img class="card-logo" src="${p.logo}" alt="" loading="eager" decoding="async">` : ''}
            <h3 class="card-title">${esc(p.name)}</h3>
          </div>
          <p class="card-desc">${esc(trProjDesc(p))}</p>
          <div class="card-tags">${tags}</div>
          <div class="card-foot"><span>${esc(footLeft)}</span><span class="card-open">${isFr() ? fh.open : 'Open →'}</span></div>
        </div>
      </div>
    </article>`;
  }).join('');

  const chipList = [];
  catsOn.forEach(c => {
    chipList.push(`<span class="active-filter" style="--h:${catColor(c)}"><span class="dot" aria-hidden="true"></span>${esc(catName(c))} (all) <button type="button" class="x" data-clearcat="${c.id}" aria-label="Remove ${esc(catName(c))}">×</button></span>`);
  });
  skillsOn.forEach(sk => {
    chipList.push(`<span class="active-filter" style="--h:${skillColor(sk)}"><span class="dot" aria-hidden="true"></span>${esc(sk.name)} <button type="button" class="x" data-pickskill="${sk.id}" aria-label="Remove ${esc(sk.name)}">×</button></span>`);
  });
  if (state.out) {
    chipList.push(`<span class="active-filter" style="--h:#8fa3bd">${esc(state.out)} <button type="button" class="x" data-out="${esc(state.out)}" aria-label="Remove output filter">×</button></span>`);
  }
  const activeChips = chipList.join('');

  app.innerHTML = `
  <section class="hero wrap">
    <div class="hero-copy">
    <div class="hero-card"><div class="face">
    <div class="eyebrow"><i class="pulse"></i>${isFr() ? fh.eyebrow : 'Rabat, Morocco · open to internships &amp; graduate roles'}</div>
    <h1 class="hero-title"><span class="g ln" data-text="Mohamed">Mohamed</span><br><span class="g ln2" data-text="Amine Chafik">Amine <em>Chafik</em></span></h1>
    <p class="role">${isFr() ? fh.role : 'Cybersecurity engineering student · secure software developer'}</p>
    <div class="hero-lead">
    <p class="hero-sub">${isFr() ? fh.sub : `I build the thing, then I measure it. Eleven works are catalogued here — every number on
      this page comes out of a test run, a benchmark log, a notebook or a packaged file.
      <b>Pick the package you are hiring for</b> — fullstack, AI, cloud, security, networks — press one of
      the seven below and the works narrow to its builds.
      The rest of the catalogue, and the subjects the degree claims, are on the
      <a href="#/skills">Skills page</a>.`}</p>
    ${showFieldControls ? '' : bgKeys()}
    </div>
    </div></div>
    ${readoutTickets(total, cats)}
    </div>
    ${showFieldControls ? bgKeys() : ''}
    ${fieldDeck()}
  </section>

  <section class="filters" id="filters">
    <div class="wrap">
      <div class="filters-row tb-main">
        <label class="search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>
          <input id="q" type="search" placeholder="${isFr() ? fh.searchPlaceholder : 'Search works, skills, outputs'}" autocomplete="off"
            value="${esc(state.q || '')}" aria-label="${isFr() ? fh.searchAria : 'Search works'}">
          <button type="button" class="q-clear" data-qclear${state.q ? '' : ' hidden'} aria-label="Clear search">×</button>
        </label>
        <div class="tb-right">
          <label class="sel"><span>${isFr() ? fh.sort : 'Sort'}</span>
            <select id="sortSel" aria-label="${isFr() ? fh.sort : 'Sort the works'}">
              ${SORTS.map(([v, l]) => `<option value="${v}"${P.sort === v ? ' selected' : ''}>${esc(isFr() && fh.sorts[v] ? fh.sorts[v] : l)}</option>`).join('')}
            </select></label>
          <button type="button" class="tb-btn" data-pinonly aria-pressed="${P.pinnedOnly}">
            <span class="pin-ic" aria-hidden="true">◆</span>${isFr() ? fh.pinned : 'Pinned'}<em>${P.pins.size}</em></button>
          <button type="button" class="tb-btn" data-rows aria-pressed="${P.rows}" title="${isFr() ? fh.rowsTitle : 'Switch between the grid and compact rows'}">
            <span aria-hidden="true">▤</span>${isFr() ? fh.rows : 'Rows'}</button>
        </div>
      </div>

      <div class="filters-row tb-presets">
        <span class="tb-lab">${isFr() ? fh.presets : 'Presets'}</span>
        <span class="chipset preset-row" role="group" aria-label="About presets">${presetChips(state)}</span>
      </div>

      <div class="filters-row tb-views">
        <span class="tb-lab">${isFr() ? fh.views : 'Views'}</span>
        <span class="chipset" id="viewRow" role="group" aria-label="Saved views">${viewChips()}</span>
        <button type="button" class="tb-btn tb-add" id="saveViewBtn">${isFr() ? fh.saveCurrent : '+ Save current'}</button>
        <form class="view-form" id="viewForm" hidden>
          <input id="viewName" type="text" maxlength="28" placeholder="${isFr() ? fh.viewNamePlaceholder : 'Name this view'}" autocomplete="off" aria-label="View name">
          <button type="submit" class="tb-btn tb-go">${isFr() ? fh.save : 'Save'}</button>
          <button type="button" class="tb-btn" id="viewCancel">${isFr() ? fh.cancel : 'Cancel'}</button>
        </form>
        <button type="button" class="tb-btn tb-cv" data-download-cv title="${P.pinnedOnly
          ? (isFr() ? fh.downloadPinnedCvTitle : 'Download PDF CV with only pinned projects, their skills, and essential defaults')
          : (isFr() ? fh.downloadCvTitle : 'Download PDF CV prioritized to this view')}">↓ ${P.pinnedOnly
          ? (isFr() ? fh.downloadPinnedCv(P.pins.size) : `Download Pinned CV (${P.pins.size})`)
          : (isFr() ? fh.downloadCv : 'Download CV')}</button>
        <button type="button" class="tb-btn tb-quiet" data-clearall>${isFr() ? fh.clearFilters : 'Clear filters'}</button>
      </div>

      ${activeChips ? `<div class="filters-row tb-shown">${activeChips}</div>` : ''}
    </div>
  </section>

  <div class="rack-ground">
  ${shelf}

  <section class="wrap" id="results">
    <div class="results-head">
      <span class="results-count">${active || P.pinnedOnly
        ? (isFr() ? fh.someWorks(list.length, total) : `${list.length} of ${total} works`)
        : (isFr() ? fh.allWorks(total) : `all ${total} works`)}${state.preset && presetById[state.preset]
          ? ` · ${esc(presetName(presetById[state.preset]))}`
          : sel.size
            ? ` · ${isFr() ? fh.selectedSkills(sel.size) : `${sel.size} skill${sel.size > 1 ? 's' : ''} active (OR)`}`
            : ''}</span>
    </div>
    ${list.length ? `<div class="grid${P.rows ? ' rows' : ''}">${cards}</div>`
      : `<div class="empty"><b>${P.pinnedOnly && !P.pins.size ? (isFr() ? fh.emptyPinnedTitle : 'Nothing is pinned yet.') : (isFr() ? fh.emptyFilterTitle : 'No work matches that combination.')}</b>
          <p>${P.pinnedOnly && !P.pins.size
            ? (isFr() ? fh.emptyPinnedBody : 'Use the ◆ on a card to build a shortlist.')
            : (isFr() ? fh.emptyFilterBody : 'Try a broader filter — or clear everything and start again.')}</p>
          <button type="button" class="tb-btn" data-clearall>${isFr() ? fh.clearFilters : 'Clear filters'}</button></div>`}
  </section>
  </div>`;

  /* typing rewrites only the q of the current hash, so a search narrows the
     rack you are already looking at instead of leaving it, and replaceState
     keeps the back button for the filters rather than for every keystroke */
  const input = document.getElementById('q');
  let t = null;
  input?.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      history.replaceState(null, '', rackHash({q: input.value.trim()}));
      render({keepFocus: true});
      const ni = document.getElementById('q');
      if (ni) { ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); }
    }, 180);
  });

  document.getElementById('sortSel')?.addEventListener('change', e => {
    P.sort = e.target.value;
    setPref('sort', P.sort);
    render({keepFocus: true});
  });
}

/* the rack controls are delegated because a pin lives inside a card that is
   itself a link — the click has to be stopped before the route swallows it */
document.addEventListener('click', e => {
  const pin = e.target.closest('[data-pin]');
  if (pin) {
    e.preventDefault();
    e.stopPropagation();
    togglePin(pin.dataset.pin);
    render({keepFocus: true});
    return;
  }
  const only = e.target.closest('[data-pinonly]');
  if (only) {
    P.pinnedOnly = !P.pinnedOnly;
    render({keepFocus: true});
    return;
  }
  const dens = e.target.closest('[data-rows]');
  if (dens) {
    P.rows = !P.rows;
    setPref('rows', P.rows);
    render({keepFocus: true});
  }
}, true);

/* -------------------------------------------------------------- detail --- */
const VP_IC = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
  vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  fs: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'
};
function videoSrc(p) {
  if (!p.video) return '';
  return /^(https?:)?\/\//.test(p.video) ? p.video : `assets/video/${p.video}`;
}
function galleryMarkup(p) {
  const v = videoSrc(p);
  const slides = [], thumbs = [];
  if (v) {
    slides.push(`<div class="g-slide vp on" data-i="0">
      <video preload="metadata" playsinline poster="${img(p, p.hero)}"><source src="${v}" type="video/mp4"></video>
      <button type="button" class="vp-center" data-vp="play" aria-label="Play video"><span>${VP_IC.play}</span></button>
      <div class="vp-bar">
        <button type="button" class="vp-btn vp-play" data-vp="play" aria-label="Play">${VP_IC.play}</button>
        <span class="vp-time vp-cur">0:00</span>
        <input class="vp-range" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek">
        <span class="vp-time vp-tot">--:--</span>
        <button type="button" class="vp-btn" data-vp="mute" aria-label="Mute">${VP_IC.vol}</button>
        <input class="vp-vol" type="range" min="0" max="100" value="100" step="1" aria-label="Volume">
        <button type="button" class="vp-btn" data-vp="fs" aria-label="Fullscreen">${VP_IC.fs}</button>
      </div>
    </div>`);
    thumbs.push(`<button type="button" class="thumb vid on" data-go="0" aria-label="Play walkthrough"><img src="${img(p, p.hero)}" alt="" loading="lazy" decoding="async"><span class="play" aria-hidden="true">▶</span></button>`);
  }
  const off = v ? 1 : 0;
  p.images.forEach((f, i) => {
    slides.push(`<div class="g-slide${!v && i === 0 ? ' on' : ''}" data-i="${i + off}"><img src="${img(p, f)}" alt="${esc(p.name)} screen ${i + 1}" loading="${!v && i === 0 ? 'eager' : 'lazy'}" decoding="async"></div>`);
    thumbs.push(`<button type="button" class="thumb${!v && i === 0 ? ' on' : ''}" data-go="${i + off}" aria-label="Screen ${i + 1}"><img src="${img(p, f)}" alt="" loading="lazy" decoding="async"></button>`);
  });
  const n = p.images.length + off;
  return `<div class="gallery"><div class="face">
    <div class="g-stage${v ? ' has-vid' : ''}" tabindex="0" aria-label="Gallery, use arrow keys">
      ${slides.join('')}
      <div class="g-nav">
        <button type="button" class="g-btn" data-g="-1" aria-label="Previous">‹</button>
        <button type="button" class="g-btn" data-g="1" aria-label="Next">›</button>
      </div>
      <span class="g-count">01 / ${String(n).padStart(2, '0')}</span>
    </div>
    <div class="thumbs">${thumbs.join('')}</div>
  </div></div>`;
}

const MAIL = C.email_esi;

function askLink(p) {
  const subject = `${p.name} — request for the full build`;
  const body = p.sample
    ? `Hello,\n\nI'm looking at ${p.name} on your portfolio. The page offers ${p.sample.name} (${fmtSize(p.sample.bytes)}) as the packaged sample — could you send the full build?\n\nThank you.`
    : `Hello,\n\nI'm looking at ${p.name} on your portfolio. The page has no packaged sample — could you send the full build or the evidence pack?\n\nThank you.`;
  return `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const ASK_ANY = `mailto:${MAIL}?subject=${encodeURIComponent('Portfolio — request for the full builds')}`
  + `&body=${encodeURIComponent("Hello,\n\nI'd like a copy of the full builds behind your portfolio pages.\n\nThank you.")}`;

function actionsMarkup(p) {
  const fd = fr().detail || {};
  const out = [];
  if (p.sample) {
    const dl = p.sample.url || `https://drive.google.com/uc?export=download&id=${p.sample.id}`;
    const isNb = /\.ipynb$/i.test(p.sample.name);
    const label = isFr() ? (isNb ? fd.downloadNotebook : fd.downloadSample) : (isNb ? 'Download notebook' : 'Download sample');
    out.push(`<a class="btn btn-accent cut cut-4" href="${dl}" target="_blank" rel="noopener">
      <span class="face">${label} <span class="arr">↓</span></span></a>`);
  }
  if (p.links && p.links.drive) out.push(`<a class="btn cut cut-4" href="${p.links.drive}" target="_blank" rel="noopener"><span class="face">${isFr() ? fd.driveFolder : 'Drive folder'} <span class="arr">↗</span></span></a>`);
  if (p.links && p.links.repo) out.push(`<a class="btn btn-ico cut cut-4" href="${p.links.repo}" target="_blank" rel="noopener" aria-label="Repository" title="Repository">
    <span class="face">${icon('brand:github')}</span></a>`);
  if (p.links && p.links.zenodo) out.push(`<a class="btn btn-ico cut cut-4" href="${p.links.zenodo}" target="_blank" rel="noopener" aria-label="Zenodo" title="Zenodo record">
    <span class="face"><img src="assets/logos/zenodo-ze.png" alt=""></span></a>`);
  if (p.links && p.links.site) out.push(`<a class="btn cut cut-4" href="${p.links.site}" target="_blank" rel="noopener"><span class="face">${isFr() ? fd.liveSite : 'Live site'} <span class="arr">↗</span></span></a>`);
  if (p.links && p.links.rg) out.push(`<a class="btn btn-ico cut cut-4" href="${p.links.rg}" target="_blank" rel="noopener" aria-label="ResearchGate" title="ResearchGate publication">
    <span class="face">${icon('brand:researchgate')}</span></a>`);
  return out.length ? out.join('')
    : `<a class="btn btn-accent cut cut-4" href="${askLink(p)}"><span class="face">${isFr() ? fd.askBuild : 'Ask for a build'} <span class="arr">✉</span></span></a>`;
}

function renderDetail(state) {
  const fd = fr().detail || {};
  const p = projById[state.id];
  if (!p) { location.replace('#/'); return; }
  document.title = `${p.name} — LORDUSecurity`;
  const idx = projects.indexOf(p);
  const nx = projects[(idx + 1) % projects.length];
  const prev = projects[(idx - 1 + projects.length) % projects.length];

  const groups = {};
  p.skills.forEach(id => {
    const s = skillById[id];
    if (s) ((groups[s.cat] ||= {})[s.grp] ||= []).push(s);
  });
  /* the packages still layer the section, but a package is a band, not a
     column: its tickets sit beside each other and wrap only when the line is
     full. The group label rides the first row of its tickets instead of
     holding a line of its own, so one skill in a group costs a ticket, not a
     mostly-empty lane. */
  const groupHtml = D.categories.filter(c => groups[c.id]).map(c => {
    const gs = groups[c.id];
    const n = Object.values(gs).reduce((a, b) => a + b.length, 0);
    return `<div class="sgroup" style="--h:${catColor(c)}">
      <div class="sgroup-head"><span class="dot"></span><h3>${esc(catName(c))}</h3><span class="n">${n}</span></div>
      <div class="sgroup-subs">${c.groups.filter(g => gs[g.id]).map(g => `
        <div class="sgroup-sub">
          <h4>${esc(grpName(g))}</h4>
          <div class="tags">${gs[g.id].map(s => skillTag(s, {proj: p.id})).join('')}</div>
        </div>`).join('')}</div>
    </div>`;
  }).join('');

  app.innerHTML = `
  <article class="detail wrap" style="--accent:${accent(p)};${tintVars(accent(p))}">
    <a class="back" href="#/">${isFr() ? fd.allWorks : '← All works'}</a>
    <header class="d-head">
      ${p.logo ? `<img class="d-logo" src="${p.logo}" alt="">` : ''}
      <div>
        <h1 class="d-title"><span class="g" data-text="${esc(p.name)}">${esc(p.name)}</span></h1>
        <div class="d-meta">
          <span class="accent">${esc(trKind(p.kind))}</span>
          ${p.output ? `<span class="d-output">${esc(trOut(p.output))}</span>` : ''}
          ${p.org ? `<span>${esc(p.org)}</span>` : ''}
          <span>${esc(p.year)}</span>
          <span>${isFr() ? (fr().home.skillsCount(p.skills.length)) : `${p.skills.length} skills`}</span>
        </div>
      </div>
    </header>

    <div class="d-top">
      ${galleryMarkup(p)}
      <aside class="d-aside">
        <p class="d-desc">${esc(trProjDesc(p))}</p>
        <div class="stats">${trProjStats(p).map(([v, l]) => `<div class="stat"><div><b>${esc(v)}</b><span>${esc(l)}</span></div></div>`).join('')}</div>
        <div class="actions">${actionsMarkup(p)}</div>
        ${p.sample ? `<p class="d-file">${esc(p.sample.name)} · ${fmtSize(p.sample.bytes)}</p>`
                   : p.links && p.links.drive
                     ? `<p class="d-file">${isFr() ? 'Pack complet (rapport, notebook, présentation, sorties SPSS, jeux de données) dans le dossier Drive ci-dessus.' : "The full pack (report, notebook, presentation, SPSS outputs, datasets) is in the Drive folder above."}</p>`
                     : `<p class="d-file">${isFr() ? fd.noSample : "No packaged sample — the evidence pack holds the runs; ask and I'll send the build."}</p>`}
      </aside>
    </div>

    ${(() => {
      const dos = window.WORK_DOSSIERS && window.WORK_DOSSIERS[p.id];
      const dd = dos ? (isFr() ? (dos.fr || dos.en) : dos.en) : null;
      if (!dd) return '';
      const fmtRich = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
      return `
      <section class="d-section">
        <div class="sec-head"><span class="sec-num">01</span><h2 class="sec-title">${isFr() ? fd.deepDive : 'Deep dive &amp; architecture'}</h2><span class="sec-line"></span></div>
        <div class="brief-grid">
          <div class="brief-card"><div class="face">
            <span class="brief-kicker">${isFr() ? fd.contextTitle : 'Context &amp; problem'}</span>
            <p>${fmtRich(dd.context)}</p>
          </div></div>
          <div class="brief-card"><div class="face">
            <span class="brief-kicker">${isFr() ? fd.verificationTitle : 'Security, verification &amp; caveats'}</span>
            <p>${fmtRich(dd.verification)}</p>
          </div></div>
        </div>
        <div class="arch-card"><div class="face">
          <span class="brief-kicker">${isFr() ? fd.archTitle : 'Architecture &amp; workflow'}</span>
          <div class="arch-steps">
            ${(dd.steps || []).map(([st, desc]) => `<div class="arch-step"><b>${esc(st)}</b><p>${fmtRich(desc)}</p></div>`).join('')}
          </div>
        </div></div>
        <div class="hl-card"><div class="face">
          <span class="brief-kicker">${isFr() ? fd.highlightsTitle : 'Key engineering highlights'}</span>
          <ul class="hl-list">
            ${(dd.highlights || []).map(h => `<li>${fmtRich(h)}</li>`).join('')}
          </ul>
        </div></div>
      </section>`;
    })()}

    ${(() => {
      const hasDos = !!(window.WORK_DOSSIERS && window.WORK_DOSSIERS[p.id]);
      const secNum = hasDos ? '02' : '01';
      const secTitle = hasDos ? (isFr() ? fd.skillsAndEvidence : 'Skills &amp; source evidence') : (isFr() ? fd.skillsInWork : 'Skills in this work');
      return `
      <section class="d-section">
        <div class="sec-head"><span class="sec-num">${secNum}</span><h2 class="sec-title">${secTitle}</h2><span class="sec-line"></span></div>
        <p class="results-count" style="margin:-8px 0 16px">${isFr() ? fd.hoverHint : 'Hover a skill to read how it was used here; click it to see every work that used it.'}</p>
        <div class="skill-groups">${groupHtml}</div>
      </section>`;
    })()}

    <div class="d-next">
      <div><div class="lbl">${isFr() ? fd.previous : 'Previous'}</div><a href="#/p/${prev.id}">← ${esc(prev.name)}</a></div>
      <div style="text-align:right"><div class="lbl">${isFr() ? fd.next : 'Next'}</div><a href="#/p/${nx.id}">${esc(nx.name)} →</a></div>
    </div>
  </article>`;

  // ---- gallery
  bindGallery(app, p);
}

/* the stage, the thumbs and the swipe, bound inside whichever root holds them —
   the dossier page and the side show use the same markup */
function bindGallery(root, p) {
  const stage = root.querySelector('.g-stage');
  const slides = [...root.querySelectorAll('.g-slide')];
  const thumbs = [...root.querySelectorAll('.thumb')];
  const count = root.querySelector('.g-count');
  if (!stage || !slides.length) return () => {};
  let cur = 0;
  const show = i => {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('on', k === cur));
    thumbs.forEach((t, k) => t.classList.toggle('on', k === cur));
    count.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    slides.forEach((s, k) => { const v = s.querySelector('video'); if (v && k !== cur) v.pause(); });
  };
  stage.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => show(cur + Number(b.dataset.g))));
  thumbs.forEach(t => t.addEventListener('click', () => show(Number(t.dataset.go))));
  slides.forEach(s => {
    const v = s.querySelector('video');
    if (!v) return;
    const big = s.querySelector('.vp-center');
    const pbtn = s.querySelector('.vp-play');
    const range = s.querySelector('.vp-range');
    const curT = s.querySelector('.vp-cur');
    const totT = s.querySelector('.vp-tot');
    const muteB = s.querySelector('[data-vp="mute"]');
    const fsB = s.querySelector('[data-vp="fs"]');
    const fmt = t => {
      if (!isFinite(t) || t < 0) return '--:--';
      const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = Math.floor(t % 60);
      return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
    };
    let scrubbing = false, pendingSeek = null, blobizing = null;
    const paint = () => {
      const d = v.duration || 0;
      const t = pendingSeek != null && d ? d * pendingSeek : v.currentTime;
      curT.textContent = fmt(t);
      totT.textContent = d ? fmt(d) : '--:--';
      if (scrubbing) return;
      const p = d ? t / d * 100 : 0;
      range.value = String(Math.round(p * 10));
      range.style.setProperty('--p', p.toFixed(2) + '%');
    };
    const setPlaying = on => {
      s.classList.toggle('is-playing', on);
      pbtn.innerHTML = on ? VP_IC.pause : VP_IC.play;
      pbtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
      big.innerHTML = `<span>${on ? VP_IC.pause : VP_IC.play}</span>`;
    };
    const toggle = () => { if (v.paused || v.ended) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } else v.pause(); };
    v.addEventListener('play', () => setPlaying(true));
    v.addEventListener('pause', () => setPlaying(false));
    v.addEventListener('loadedmetadata', paint);
    v.addEventListener('timeupdate', paint);
    v.addEventListener('ended', () => { setPlaying(false); paint(); });
    s.querySelectorAll('[data-vp="play"]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); toggle(); }));
    v.addEventListener('click', e => { e.stopPropagation(); toggle(); });
    /* hosts without HTTP Range (plain python http.server) report an empty
       seekable range and clamp currentTime to 0; pull the file once as a
       blob, which is always seekable, then apply the queued position */
    const canSeekTo = t => {
      try { for (let i = 0; i < v.seekable.length; i++) if (t >= v.seekable.start(i) && t <= v.seekable.end(i)) return true; } catch (_) {}
      return false;
    };
    const blobize = () => {
      if (!blobizing) blobizing = (() => {
        const src = v.currentSrc || v.src;
        /* distinct URL: a plain re-fetch of the same URL waits on the media
           element's in-flight cache entry and never resolves */
        return fetch(src + (src.includes('?') ? '&' : '?') + 'blob=1');
      })().then(r => r.blob()).then(b => {
        const wasPlaying = !v.paused;
        v.src = URL.createObjectURL(b);
        v.load();
        v.addEventListener('loadedmetadata', () => {
          if (pendingSeek != null) { v.currentTime = v.duration * pendingSeek; pendingSeek = null; }
          if (wasPlaying) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
          paint();
        }, {once: true});
        return true;
      }).catch(() => { blobizing = null; return false; });
      return blobizing;
    };
    const applySeek = f => {
      range.value = String(Math.round(f * 1000));
      range.style.setProperty('--p', (f * 100).toFixed(2) + '%');
      const t = v.duration * f;
      if (!canSeekTo(t)) { pendingSeek = f; blobize(); paint(); return; }
      v.currentTime = t;
      paint();
    };
    const seekAt = x => {
      if (!v.duration) return;
      const r = range.getBoundingClientRect();
      applySeek(Math.min(1, Math.max(0, (x - r.left) / r.width)));
    };
    range.addEventListener('pointerdown', e => {
      e.stopPropagation(); scrubbing = true; seekAt(e.clientX);
      if (range.setPointerCapture) { try { range.setPointerCapture(e.pointerId); } catch (_) {} }
    });
    range.addEventListener('input', e => {
      e.stopPropagation(); scrubbing = true;
      if (v.duration) applySeek(Number(range.value) / 1000);
    });
    const endScrub = () => { if (scrubbing) { scrubbing = false; paint(); } };
    range.addEventListener('pointerup', endScrub);
    range.addEventListener('pointercancel', endScrub);
    range.addEventListener('change', endScrub);
    const volI = s.querySelector('.vp-vol');
    const syncVol = () => {
      const val = v.muted ? 0 : v.volume;
      volI.value = String(Math.round(val * 100));
      volI.style.setProperty('--vp', (val * 100).toFixed(0) + '%');
      muteB.innerHTML = val > 0 ? VP_IC.vol : VP_IC.mute;
      muteB.setAttribute('aria-label', val > 0 ? 'Mute' : 'Unmute');
    };
    v.addEventListener('volumechange', syncVol);
    volI.addEventListener('input', e => {
      e.stopPropagation();
      const val = Number(volI.value) / 100;
      v.muted = val === 0;
      v.volume = val;
    });
    muteB.addEventListener('click', e => {
      e.stopPropagation();
      if (v.muted || v.volume === 0) { v.muted = false; if (v.volume === 0) v.volume = 0.6; }
      else v.muted = true;
    });
    syncVol();
    fsB.addEventListener('click', e => {
      e.stopPropagation();
      if (document.fullscreenElement) document.exitFullscreen();
      else if (s.requestFullscreen) s.requestFullscreen().catch(() => {});
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    });
    setPlaying(false); paint();
  });
  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
    const v = slides[cur].querySelector('video');
    if (e.key === ' ' && v) { e.preventDefault(); v.click(); }
    if (e.key === 'f' && v) { e.preventDefault(); slides[cur].querySelector('[data-vp="fs"]').click(); }
  });
  let sx = null;
  stage.addEventListener('touchstart', e => { if (e.target.closest('.vp-bar')) return; sx = e.touches[0].clientX; }, {passive: true});
  stage.addEventListener('touchend', e => {
    if (e.target.closest('.vp-bar')) { sx = null; return; }
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
    sx = null;
  }, {passive: true});
  return show;
}

/* ----------------------------------------------------------- side show --- */
/* A card opens beside the rack rather than replacing it: the order you sorted
   into is the order ‹ › walks, and the permalink page stays one click away. */
const SHOW = document.getElementById('show');
const showBody = document.getElementById('showBody');
const showKick = document.getElementById('showKick');
let showId = null, showBack = null, shownList = [];

function showHTML(p) {
  const fd = fr().detail || {};
  const skills = p.skills.map(id => {
    const s = skillById[id];
    return s ? skillTag(s, {proj: p.id}) : '';
  }).join('');
  return `
  ${galleryMarkup(p)}
  <div class="show-title">
    ${p.logo ? `<img src="${p.logo}" alt="">` : ''}
    <div><h2 id="showTitle">${esc(p.name)}</h2>
      <p>${isFr() ? fd.screens(p.images.length, p.skills.length) : `${p.images.length} screens · ${p.skills.length} skills`}</p></div>
  </div>
  <div class="show-meta">
    <span class="show-chip acc">${esc(trKind(p.kind))}</span>
    ${p.output ? `<span class="show-chip">${esc(trOut(p.output))}</span>` : ''}
    ${p.org ? `<span class="show-chip">${esc(p.org)}</span>` : ''}
    <span class="show-chip">${esc(p.year)}</span>
  </div>
  <p class="show-desc">${esc(trProjDesc(p))}</p>
  <div class="show-lab">${isFr() ? fd.measured : 'Measured'}</div>
  <div class="show-stats">${trProjStats(p).map(([v, l]) => `<div><b>${esc(v)}</b><i>${esc(l)}</i></div>`).join('')}</div>
  <div class="show-lab">${isFr() ? fd.showSkills : 'Skills used here — hover for the file'}</div>
  <div class="show-tags">${skills}</div>
  <div class="show-lab">${isFr() ? fd.handover : 'Handover'}</div>
  <div class="show-acts">${actionsMarkup(p)}
    <a class="btn cut cut-4" href="#/p/${p.id}"><span class="face">${isFr() ? fd.fullDossier : 'Full dossier'} <span class="arr">↗</span></span></a>
  </div>
  <p class="show-file">${p.sample ? `${esc(p.sample.name)} · ${fmtSize(p.sample.bytes)}`
    : (p.links && p.links.drive
      ? (isFr() ? 'Pack complet dans le dossier Drive.' : 'The full pack is in the Drive folder.')
      : (isFr() ? fd.noSample : 'No packaged sample — the evidence pack holds the runs; ask and I will send the build.'))}</p>`;
}

function showIndex() {
  const src = shownList.length ? shownList : projects;
  return [src, Math.max(0, src.findIndex(x => x.id === showId))];
}

function openShow(id) {
  const p = projById[id];
  if (!p) return;
  if (SHOW.hidden) showBack = document.activeElement;
  showId = id;
  SHOW.style.setProperty('--accent', accent(p));
  setTint(SHOW, accent(p));
  const [src, i] = showIndex();
  showKick.innerHTML = `<b>${esc(p.name)}</b> · ${i + 1} / ${src.length}`;
  showBody.innerHTML = showHTML(p);
  showBody.scrollTop = 0;
  SHOW.hidden = false;
  document.body.classList.add('show-open');
  if (window.FIELD && FIELD.setPaused) FIELD.setPaused(true);
  requestAnimationFrame(() => SHOW.classList.add('on'));
  bindGallery(showBody, p);
  paintShowPin(SHOW.querySelector('[data-showpin]'), id);
  SHOW.querySelector('.show-bar [data-show-close]').focus();
}

function closeShow() {
  if (SHOW.hidden) return;
  SHOW.classList.remove('on');
  document.body.classList.remove('show-open');
  if (window.FIELD && FIELD.setPaused) FIELD.setPaused(false);
  setTimeout(() => {
    if (!SHOW.classList.contains('on')) { SHOW.hidden = true; showBody.innerHTML = ''; }
  }, 400);
  showId = null;
  if (showBack && showBack.focus) showBack.focus();
  showBack = null;
}

function stepShow(dir) {
  const [src, i] = showIndex();
  const n = src[(i + dir + src.length) % src.length];
  if (n) openShow(n.id);
}

SHOW.addEventListener('click', e => {
  if (e.target.closest('[data-show-close]')) { closeShow(); return; }
  const step = e.target.closest('[data-show]');
  if (step) { stepShow(Number(step.dataset.show)); return; }
  if (e.target.closest('[data-showpin]') && showId) {
    togglePin(showId);
    paintShowPin(SHOW.querySelector('[data-showpin]'), showId);
    /* the card behind the scrim carries the same state */
    document.querySelectorAll(`.card [data-pin="${showId}"]`).forEach(b => {
      b.setAttribute('aria-pressed', P.pins.has(showId));
      b.closest('.card').classList.toggle('pinned', P.pins.has(showId));
    });
  }
});
function paintShowPin(btn, id) {
  if (!btn) return;
  const on = P.pins.has(id);
  btn.setAttribute('aria-pressed', on);
  btn.setAttribute('aria-label', on ? 'Unpin from shortlist' : 'Pin to shortlist');
}

/* -------------------------------------------------------------- certs --- */
const CERT_URL = 'https://catalog-education.oracle.com/ords/certview/sharebadge?id=F0FE164FB755632613A561E35EFF90EAFE325D9502ABBF4F84673819621703A4';
function pkgCards(keep, state, narrow) {
  return D.categories
    .filter(c => !narrow || !state.cats.length || state.cats.includes(c.id))
    .map(c => {
      const l = (skillsByCat[c.id] || []).filter(s => !keep || keep(s));
      return l.length ? pkgCard(c, l, state) : '';
    }).join('');
}

/* -------------------------------------------------------------- skills --- */
/* The whole catalogue on one page, in the shape the lab gives its spectrum:
   the chart first because it is the index, then the packages, then the
   subjects the degree claims by itself. The front page names the seven and
   nothing more; the complete list — the core and everything proved once — is
   read here, and a bar filters what is below it, the same click meaning the
   same thing on either page. */
function renderSkills(state) {
  const fs = fr().skillsPage || {};
  document.title = isFr() ? fs.title : 'Skills — LORDUSecurity';
  const core = D.skills.filter(s => s.core).length;
  const on = state.cats.length === 1 ? catById[state.cats[0]] : null;
  /* AI closes the coursework so the second row of cards is filled, rather than
     leaving the last row with a hole */
  const cwOrder = [...D.categories.filter(c => c.id !== 'ai'), ...D.categories.filter(c => c.id === 'ai')];
  const cw = cwOrder.map(c => {
    if (on && c.id !== on.id) return '';
    const items = D.coursework.filter(k => k.cat === c.id);
    if (!items.length) return '';
    return `<div class="cw-cat" data-cat="${c.id}" style="--h:${catColor(c)}">
      <div class="cw-cat-lab"><span class="dot" aria-hidden="true"></span>
        ${esc(catName(c))} <em>${items.length}</em></div>
      <div class="sk-tags">${items.map(k =>
        `<button type="button" class="tag cw" data-cat="${c.id}" style="--h:${catColor(c)}"
          aria-label="${esc(k.name)} — ESI subject, filter by ${esc(catName(c))}">
          <span class="face">${icon(cwIcon(k))}<span>${esc(k.name)}</span></span></button>`).join('')}</div>
    </div>`;
  }).join('');

  app.innerHTML = `
  <section class="hero wrap">
    <div class="eyebrow"><i></i>${isFr() ? fs.eyebrow : 'the full catalogue · 2026'}</div>
    <h1 class="hero-title"><span class="g" data-text="${isFr() ? fs.h1 : 'Skills'}">${isFr() ? fs.h1 : 'Skills'}</span></h1>
    <p class="hero-sub">${isFr() ? fs.sub(core) : `Every technique the portfolio proves, in the packages that prove it, and the
      subjects the degree claims by itself. <b>${core}</b> of these carry more than one shipped work, so
      they lead inside their package. Each ticket counts its works and hovers the file behind
      the claim. Only the bars read this page: a ticket — skill, subject or card head — is a pointer
      that takes you to the front page with its mother skill selected and the rack narrowed to it.`}</p>
    ${readoutTickets(projects.length, D.categories)}
  </section>

  <section class="wrap sk-page">
    <div class="sec-head"><span class="sec-num">01</span>
      <h2 class="sec-title">${isFr() ? fs.spectrum : 'Spectrum'}</h2><span class="sec-line"></span></div>
    ${spectrum(state)}

    <div class="sec-head" id="skCats"><span class="sec-num">02</span>
      <h2 class="sec-title">${on ? esc(catName(on)) : (isFr() ? fs.packages : 'Packages')}</h2>
      <span class="results-count">${on ? (isFr() ? fs.onePkg : 'one package — the same bar again shows all') :
        (isFr() ? fs.manyPkg(D.skills.length, D.categories.length) : D.skills.length + ' skills in ' + D.categories.length + ' packages')}</span>
      <span class="sec-line"></span></div>
    <div class="sk-grid">${pkgCards(null, state, true)}</div>

    <div class="coursework">
      <div class="cw-head">
        <h3>${isFr() ? fs.cwTitle : 'ESI coursework'}</h3>
        <p>${isFr() ? fs.cwSub(D.coursework.length) : `${D.coursework.length} subjects claimed by the degree rather than by a shipped work —
          the syllabus under the packages above, in the same seven colours.`}</p>
        <span class="cw-gpa" title="${isFr() ? fs.cwTitleAttr : 'Cumulative GPA 3.0 / 4 — 75th percentile'}">
          <span class="gpa-ring" style="--p:75" aria-hidden="true"><b>3.0</b><i>GPA</i></span></span>
      </div>
      <div class="cw-grid">${cw}</div>
    </div>
  </section>`;
}

/* --------------------------------------------------------------- certs --- */
const CERT_AREAS = [
  'Implementing Identity and Access Management',
  'Protecting Infrastructure, Network, and Applications',
  'Implementing OS and Workload Protection',
  'Protecting Data',
  'Detecting, Remediating, and Monitoring OCI Resources',
];

function renderCerts() {
  const fc = fr().certs || {};
  document.title = isFr() ? fc.title : 'Certifications — LORDUSecurity';
  const areas = isFr() ? fc.areas : CERT_AREAS;

  app.innerHTML = `
  <section class="hero wrap">
    <div class="eyebrow"><i></i>${isFr() ? fc.eyebrow : 'verified credentials · 2026'}</div>
    <h1 class="hero-title"><span class="g" data-text="${isFr() ? fc.h1 : 'Certifications'}">${isFr() ? fc.h1 : 'Certifications'}</span></h1>
    <p class="hero-sub">${isFr() ? fc.sub : `The security credential I hold — issued by Oracle, publicly verifiable on CertView,
      and listed here with the same holder, dates and exam scope the record carries.`}</p>
    <div class="hero-meta">
      <div><b>1</b>${isFr() ? fc.meta[0] : 'credential'}</div>
      <div><b>Oracle</b>${isFr() ? fc.meta[1] : 'issuer'}</div>
      <div><b>2028</b>${isFr() ? fc.meta[2] : 'valid until'}</div>
    </div>
  </section>

  <article class="cert wrap" style="--accent:#ff5b3d;${tintVars('#ff5b3d')}">
    <div class="cert-top">
      <div class="cert-card">
        <div class="face">
          <div class="cert-head">
            <span class="cert-issuer">${icon('brand:oracle')}Oracle <span>University</span></span>
            <span class="cert-state">${isFr() ? fc.verified : 'verified · CertView'}</span>
          </div>
          <p class="cert-kicker">Oracle Cloud Infrastructure 2025</p>
          <h2 class="cert-title">Certified<br><b>Security</b> Professional</h2>
          <dl class="cert-meta">
            <div><dt>${isFr() ? fc.awardedTo : 'Awarded to'}</dt><dd>Mohamed Amine Chafik</dd></div>
            <div><dt>${isFr() ? fc.issued : 'Issued'}</dt><dd>${isFr() ? fc.issuedVal : '28 February 2026'}</dd></div>
            <div><dt>${isFr() ? fc.validUntil : 'Valid until'}</dt><dd>${isFr() ? fc.validVal : '29 February 2028'}</dd></div>
            <div><dt>${isFr() ? fc.exam : 'Exam'}</dt><dd>${isFr() ? fc.examVal : 'Hands-on performance'}</dd></div>
          </dl>
          <div class="cert-scope" aria-label="Exam scope">
            <span>IAM</span><span>Network &amp; apps</span><span>OS &amp; workloads</span><span>Data</span><span>Monitoring</span>
          </div>
          <span class="cert-wm" aria-hidden="true">OCI</span>
        </div>
      </div>

      <aside class="cert-aside">
        <h2 class="cert-aside-title">${isFr() ? fc.asideTitle : 'The credential'}</h2>
        <p>${isFr() ? fc.asideP : `Oracle's hands-on, performance-based security exam for engineers who design and operate security in
          OCI — no multiple-choice shortcut. It is intended for practitioners with two or more years of security
          design experience and at least six months securing workloads on the platform.`}</p>
        <div class="actions">
          <a class="btn btn-accent cut cut-4" href="${CERT_URL}" target="_blank" rel="noopener">
            <span class="face">${isFr() ? fc.verify : 'Verify on CertView'} <span class="arr">↗</span></span></a>
          <a class="btn btn-ghost cut cut-4" href="#/cat/security"><span class="face">${isFr() ? fc.secWork : 'Security work'}</span></a>
        </div>
        <p class="cert-note">${isFr() ? fc.note : `Holder, dates and scope above are read from the Oracle CertView share badge. The
          certificate file itself is not published here — the badge is the record.`}</p>
      </aside>
    </div>

    <section class="d-section">
      <div class="sec-head"><span class="sec-num">01</span><h2 class="sec-title">${isFr() ? fc.validatesTitle : 'What the exam validates'}</h2><span class="sec-line"></span></div>
      <div class="cert-domains">
        ${areas.map((a, i) => `<div class="cert-domain"><div>
          <b>${String(i + 1).padStart(2, '0')}</b><p>${esc(a)}</p>
        </div></div>`).join('')}
      </div>
    </section>
  </article>`;
}

/* ------------------------------------------------------------ contact --- */
const WA = `https://wa.me/${C.whatsapp}`;
const handle = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

const CHANNELS = [
  ['mail', 'Email', C.email_esi, `mailto:${C.email_esi}`],
  /* one row for the number — it is the same line for a call and for a chat, and
     WhatsApp is the half that also answers on a desktop, so it owns the href.
     The row is named for the service, so it carries the service's own mark. */
  ['brand:whatsapp', 'WhatsApp · phone', C.phone, WA],
];
const SOCIALS = [
  ['brand:github', 'GitHub', handle(C.github), C.github],
  ['brand:linkedin', 'LinkedIn', handle(C.linkedin), C.linkedin],
  ['brand:instagram', 'Instagram', handle(C.instagram), C.instagram],
  ['brand:facebook', 'Facebook', handle(C.facebook), C.facebook],
];

function contactBlock() {
  return `
  <div class="chan-list">
    ${CHANNELS.map(([ic, l, v, h]) =>
      `<a class="chan" href="${h}">${icon(ic)}<span><b>${esc(l)}</b><i>${esc(v)}</i></span><span class="arr">↗</span></a>`).join('')}
  </div>
  <div class="socials socials-grid">
    ${SOCIALS.map(([ic, l, v, h]) =>
      `<a class="slink" href="${h}" target="_blank" rel="noopener">${icon(ic)}<span><b>${esc(l)}</b><i>${esc(v)}</i></span></a>`).join('')}
  </div>`;
}

/* ---------------------------------------------------------------- about --- */
const EDU = [
  ['ESI Rabat', 'Engineering degree — Information Systems Security &amp; Cybersecurity (ISSIC)', '2024 → expected July 2027'],
  ['Lycée Ben Abdoun, Rabat', 'Classes préparatoires aux grandes écoles — MPSI / MP', 'Sept 2022 → June 2024'],
];

function renderAbout() {
  const fa = fr().about || {};
  document.title = isFr() ? fa.title : 'About — LORDUSecurity';

  const cwNote = `<p class="cw-note">${isFr()
    ? fa.cwNote(D.coursework.length, cwCats.length)
    : `ESI coursework · ${D.coursework.length} subjects across ${cwCats.length} packages, claimed by the degree rather than by a work — listed on the <a href="#/skills">Skills page</a>.`}</p>`;

  const tick = '<svg class="tk" viewBox="0 0 18 12" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M1.2 6.4 4 9.2 10.6 2.2"/><path d="M7.8 6.4 10.6 9.2 17.2 2.2"/></svg>';
  const bub = (side, cls, text, stamp, seen, react) =>
    `<p class="bub ${side} ${cls}"><span class="body">${text}` +
    (stamp ? `<span class="mt${seen ? ' seen' : ''}"><time>${stamp}</time>${side === 'me' ? tick : ''}</span>` : '') +
    `</span>` +
    (react ? `<span class="rx" aria-label="${react.n} reactions"><i aria-hidden="true">${react.e}</i></span>` : '') +
    `</p>`;
  const convo = `
    <div class="jack" aria-label="Jack of all trades">
      ${bub('me', 'b1', isFr() ? fa.bub1 : 'Jack of all trades', '09:41', true)}
      ${bub('them', 'b2', isFr() ? fa.bub2 : 'master of none', '09:41')}
      ${bub('me', 'b3', isFr() ? fa.bub3 : 'but oftentimes better than a master of one', '09:43', true, { e: '💯', n: 100 })}
    </div>`;

  const canItems = isFr() ? fa.canList : [
    ['AI engineering — directing AI to build apps', 'Guiding AI agents to ship software and checking every output against the source: 10 logged sessions, 14,798 tool calls, and a revision trail where agent errors were caught and corrected — a reporter that rendered its own attack payload, a hallucinated class name. The build is directed and reviewed, not accepted on faith.', 'GameVerse · FixProof · ESI Wiki · Pentest Agent · this portfolio'],
    ['Secured full-stack web apps', 'Django + React, Angular + Flask, Java EE, Laravel, Express + MySQL — login with session regeneration, server-side validation, hardened uploads, injection and XSS closed in the code path.', "ESI Wiki · Litmus · GameVerse · CryptoMarket · Kids' Garden"],
    ['AI chatbots & RAG assistants', 'Grounded retrieval over your own corpus — 1,403 documents and 19,646 chunks indexed with four answer tiers and honest refusals — plus a LangChain agent tool with offline fallback.', 'ESI Wiki assistant · Pentest Agent'],
    ['Automation workflows', 'n8n pipelines, device-CLI parsers and Docker Compose delivery: router dumps into a 1,794-row provisioning workbook in 2.62 s, secret-stripped before anything leaves the machine — the Litmus detector ships as three workflows too, all credential-free.', 'raxag internship · Litmus workflows'],
    ['ML notebooks & predictions', 'Intrusion detection re-run over 6.32M flows (0.9350 macro-F1 on rare attacks) and AWS cost prediction on 294,086 cleaned rows, cross-checked in SPSS — evaluations report the gap, not just the score.', 'CSE-CIC-IDS2018 · Cloud Cost Prediction'],
    ['Packaged Windows tools', 'PyInstaller builds handed over as one-click exes, keyed and keyless variants so credentials never travel in a shared file, with an install guide per build.', 'Litmus · raxag · FixProof · Pentest Agent'],
    ['Security testing & hardening', 'Local-only XSS/SQLi retest suite (51 checks, nothing leaves 127.0.0.1), Cisco ISE rollout with RADIUS + 802.1X, and OCI IAM / Vault KMS under an Oracle certification.', 'FixProof · Cisco ISE internship · OCI certified'],
  ];
  const eduRows = isFr() ? fa.edu : EDU;
  const cd = isFr() ? fa.card : null;

  app.innerHTML = `
  <section class="hero wrap hero-about">
    <div class="hero-main">
      <div class="eyebrow"><i></i>${isFr() ? fa.eyebrow : 'about · 2026'}</div>
      <h1 class="hero-title"><span class="g" data-text="${isFr() ? fa.h1 : 'About'}">${isFr() ? fa.h1 : 'About'}</span></h1>
      <p class="hero-sub">${isFr() ? fa.sub : `${esc(C.role)} in Rabat, finishing the engineering degree at ESI. Eleven builds are
        catalogued here — applications, platforms and two internships — each with the measurement behind its
        claims rather than an adjective.`}</p>
      <div class="hero-meta">
        <div><b>${projects.length}</b>${isFr() ? fa.meta[0] : 'works'}</div>
        <div><b>${D.skills.length}</b>${isFr() ? fa.meta[1] : 'skills'}</div>
        <div><b>1</b>${isFr() ? fa.meta[2] : 'certification'}</div>
        <div><b>2</b>${isFr() ? fa.meta[3] : 'internships'}</div>
      </div>
    </div>
    ${convo}
  </section>

  <article class="about wrap">
    <div class="about-top">
      <div class="about-prose">
        <p>${isFr() ? fa.proseLead : 'What arrives at the other end of a hire — each of these has been built once, measured, and shipped:'}</p>
        <ul class="can-list">
          ${canItems.map(([b, sp, it], idx) => {
            const pv = PRESET_VIEWS[idx];
            const actions = pv ? `<div class="can-actions">
              <a class="can-act" href="${presetHash(pv)}">${isFr() ? fa.openPreset : 'Open preset view →'}</a>
              <button type="button" class="can-act can-cv" data-about-cv="${pv.id}">${isFr() ? fa.downloadPresetCv : 'Download CV ↓'}</button>
            </div>` : '';
            return `<li><b>${esc(b)}</b><span>${esc(sp)}</span><i>${esc(it)}</i>${actions}</li>`;
          }).join('')}
        </ul>
      </div>
      <aside class="about-card">
        <div class="face">
          <dl>
            <div><dt>${cd ? cd.based : 'Based in'}</dt><dd>${esc(C.location)}</dd></div>
            <div><dt>${cd ? cd.studying : 'Studying'}</dt><dd>${cd ? cd.studyingVal : 'ISSIC — ESI Rabat'}</dd></div>
            <div><dt>${cd ? cd.grad : 'Graduating'}</dt><dd>${cd ? cd.gradVal : 'July 2027'}</dd></div>
            <div><dt>${cd ? cd.cert : 'Certified by'}</dt><dd>${cd ? cd.certVal : 'Oracle — OCI Security Professional'}</dd></div>
            <div><dt>${cd ? cd.langs : 'Languages'}</dt><dd>${cd ? cd.langsVal : 'Arabic (native) · English (advanced) · French (intermediate)'}</dd></div>
          </dl>
          <div class="actions">
            <a class="btn btn-accent cut cut-4" href="#/contact"><span class="face">${cd ? cd.contact : 'Contact'} <span class="arr">↗</span></span></a>
            <a class="btn btn-ghost cut cut-4" href="#/"><span class="face">${cd ? cd.theWork : 'The work'}</span></a>
          </div>
        </div>
      </aside>
    </div>

    <section class="d-section">
      <div class="sec-head"><span class="sec-num">01</span><h2 class="sec-title">${isFr() ? fa.sec1 : 'Education'}</h2><span class="sec-line"></span></div>
      <div class="edu">
        ${eduRows.map(([w, what, when, course], i) => `<div class="edu-row"><b>${w}</b><span>${what}${course ? `<em class="edu-course">${course}</em>` : ''}</span><i>${when}</i></div>${i === 0 ? cwNote : ''}`).join('')}
      </div>
    </section>

    <section class="d-section">
      <div class="sec-head"><span class="sec-num">02</span><h2 class="sec-title">${isFr() ? fa.sec2 : 'Where the numbers come from'}</h2><span class="sec-line"></span></div>
      <p class="about-note">${isFr() ? fa.note2 : `Each work page is generated from the project's own artefacts: the test run, the
        benchmark log, the notebook output or the packaged file. Nothing on these pages is an estimate, and
        where a figure could not be measured it is left out rather than rounded up. The evidence pack behind
        the catalogue is available on request — <a href="#/contact">ask and I'll send it</a>.`}</p>
    </section>

    <section class="d-section">
      <div class="sec-head"><span class="sec-num">03</span><h2 class="sec-title">${isFr() ? fa.sec3 : 'Reach me'}</h2><span class="sec-line"></span></div>
      ${contactBlock()}
    </section>
  </article>`;
}

function renderContact() {
  const fco = fr().contact || {};
  document.title = isFr() ? fco.title : 'Contact — LORDUSecurity';

  app.innerHTML = `
  <section class="hero wrap">
    <div class="eyebrow"><i></i>${isFr() ? fco.eyebrow : 'contact · 2026'}</div>
    <h1 class="hero-title"><span class="g" data-text="${isFr() ? fco.h1 : 'Contact'}">${isFr() ? fco.h1 : 'Contact'}</span></h1>
    <p class="hero-sub">${isFr() ? fco.sub(esc(C.name), esc(C.role), esc(C.location)) : `${esc(C.name)} — ${esc(C.role)}. Email is the surest channel; WhatsApp and a call work
      for a short question. ${esc(C.location)}.`}</p>
  </section>

  <article class="contact wrap">
    <div class="contact-grid">
      <section>
        <div class="sec-head"><span class="sec-num">01</span><h2 class="sec-title">${isFr() ? fco.sec1 : 'Channels'}</h2><span class="sec-line"></span></div>
        <div class="chan-list">
          ${CHANNELS
            .map(([ic, l, v, h]) => `<a class="chan" href="${h}">${icon(ic)}<span><b>${esc(isFr() ? (ic === 'mail' ? fco.email : fco.wa) : l)}</b><i>${esc(v)}</i></span><span class="arr">↗</span></a>`).join('')}
        </div>
      </section>

      <aside class="contact-aside">
        <h2 class="cert-aside-title">${isFr() ? fco.asideTitle : 'Full builds and samples'}</h2>
        <p>${isFr() ? fco.asideP : `Some builds are packaged on the page; others are not public links. The keyed ESI archive embeds
          provider credentials, and the GameVerse jar-only zip is not the shipped server — both go hand to hand
          after a mail. Restricted Drive folders behave the same way.`}</p>
        <div class="actions">
          <a class="btn btn-accent cut cut-4" href="${ASK_ANY}"><span class="face">${isFr() ? fco.askBuild : 'Ask for a build'} <span class="arr">✉</span></span></a>
        </div>
        <p class="cert-note">${isFr() ? fco.asideNote : `Send the work's name and what you need — the source, the packaged build, or the
          evidence pack behind a figure.`}</p>
      </aside>
    </div>

    <section class="d-section">
      <div class="sec-head"><span class="sec-num">02</span><h2 class="sec-title">${isFr() ? fco.sec2 : 'Elsewhere'}</h2><span class="sec-line"></span></div>
      <div class="socials socials-grid">
        ${SOCIALS.map(([ic, l, v, h]) =>
          `<a class="slink" href="${h}" target="_blank" rel="noopener">${icon(ic)}<span><b>${esc(l)}</b><i>${esc(v)}</i></span><span class="arr">↗</span></a>`).join('')}
      </div>
    </section>
  </article>`;
}

function renderFooter() {
  const f = document.querySelector('.foot-inner');
  if (!f) return;
  const ff = fr().footer || {};
  const fn = fr().nav || {};
  f.innerHTML = `
  <div class="foot-grid">
    <div class="foot-col foot-id">
      <p class="foot-name">${esc(C.name)}</p>
      <p class="foot-role">${isFr() ? ff.role : esc(C.role)}</p>
      <p class="foot-line">${isFr() ? ff.line : `Every number on these pages was read off the project itself: source, logs,
        benchmarks and screenshots collected in an evidence pack.`}</p>
    </div>
    <nav class="foot-col" aria-label="Pages">
      <h4 class="foot-h">${isFr() ? ff.pages : 'Pages'}</h4>
      <a href="#/">${isFr() ? fn.works : 'Works'}</a>
      <a href="#/certs">${isFr() ? fn.certs : 'Certifications'}</a>
      <a href="#/skills">${isFr() ? fn.skills : 'Skills'}</a>
      <a href="#/about">${isFr() ? fn.about : 'About'}</a>
      <a href="#/contact">${isFr() ? fn.contact : 'Contact'}</a>
      <a href="museum/index.html">${isFr() ? ff.museum3d : '3D museum'}</a>
    </nav>
    <div class="foot-col">
      <h4 class="foot-h">${isFr() ? ff.direct : 'Direct'}</h4>
      ${CHANNELS.map(([ic, l, v, h]) =>
        `<a class="foot-chan" href="${h}">${icon(ic)}<span><b>${esc(isFr() ? (ic === 'mail' ? fr().contact.email : fr().contact.wa) : l)}</b><i>${esc(v)}</i></span></a>`).join('')}
    </div>
    <div class="foot-col">
      <h4 class="foot-h">${isFr() ? ff.elsewhere : 'Elsewhere'}</h4>
      <div class="socials socials-foot">
        ${SOCIALS.map(([ic, l, , h]) =>
          `<a class="slink slink-ico" href="${h}" target="_blank" rel="noopener" aria-label="${esc(l)}" title="${esc(l)}">${icon(ic)}</a>`).join('')}
      </div>
    </div>
  </div>
  <div class="foot-actions">
    <a class="btn cut cut-4" href="museum/index.html"><span class="face">${isFr() ? fn.museum : 'Enter the museum'} <span class="arr">↗</span></span></a>
  </div>
  <p class="foot-fine">© 2026 ${esc(C.name)} · ${esc(C.location)} · ${esc(C.email_esi)} · <a href="${C.site_url}" rel="noopener">${esc(C.site)}</a></p>`;
}

/* --------------------------------------------------------------- boot --- */
function markNav(state) {
  const active = state.view === 'certs' ? 'certs'
    : state.view === 'about' ? 'about'
    : state.view === 'contact' ? 'contact'
    : state.view === 'skills' ? 'skills' : 'works';
  document.querySelectorAll('.top-nav .nav-link').forEach(a => {
    const on = a.dataset.nav === active;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}
function render(opts) {
  const keep = opts && opts.keepFocus ? window.scrollY : null;
  const state = parseHash();
  hideTip();
  closeShow();
  markNav(state);
  setNav(false);
  if (state.view === 'certs') renderCerts();
  else if (state.view === 'skills') renderSkills(state);
  else if (state.view === 'about') renderAbout();
  else if (state.view === 'contact') renderContact();
  else if (state.view === 'detail') renderDetail(state);
  else renderHome(state);
  /* the header museum button reads --accent outside the page shell:
     ride it on the work's own hue while a detail page is open */
  const dp = state.view === 'detail' && projById[state.id];
  document.documentElement.style.setProperty('--accent', dp ? accent(dp) : '');
  document.documentElement.classList.toggle('pale-acc', dp ? paleAccent(accent(dp)) : false);
  setTint(document.documentElement, dp ? accent(dp) : null);
  document.body.classList.toggle('fx-cursor', state.view === 'home' || state.view === 'skills');
  /* the white spotlight is the Skills page's own. On the hero the cursor has a
     better job to do — the currents run from it — and a second light following
     the same point is what made the old effect read as a flash */
  document.body.classList.toggle('fx-spot', state.view === 'skills');
  /* the dark ground under the toolbar is the home page's own; the foot is outside
     the shell, so it follows the page rather than the markup */
  document.body.classList.toggle('ground-foot', state.view === 'home');
  applyBg();
  if (isDay()) applyMash();
  if (state.view === 'home') paintFieldTag();
  if (keep != null) window.scrollTo(0, keep);
  else if (pendingAnchor != null) {
    const el = document.getElementById(pendingAnchor);
    pendingAnchor = null;
    if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 130));
    else window.scrollTo(0, 0);
  }
  else if (pendingScroll != null) { window.scrollTo(0, pendingScroll); pendingScroll = null; }
  else window.scrollTo({top: 0, behavior: 'instant' in window ? 'instant' : 'auto'});
}
renderFooter();

/* the phone bar keeps only the mark, so the links wait in a panel behind the
   handle: it closes on a pick, on a tap past it, on Escape and on any route */
const topBar = document.getElementById('top');
const menuBtn = document.getElementById('menuBtn');
function setNav(open) {
  topBar.classList.toggle('nav-open', open);
  menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
menuBtn.addEventListener('click', () => setNav(!topBar.classList.contains('nav-open')));
document.addEventListener('click', e => {
  if (!topBar.classList.contains('nav-open') || e.target.closest('.menu-btn')) return;
  if (!e.target.closest('.drawer') || e.target.closest('a')) setNav(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });

window.addEventListener('hashchange', render);

/* pointer-tracked backdrop, live only on the Skills route (body.fx-cursor):
   the light follows the cursor there and the grid drifts a few pixels against
   it. The spotlight itself is gated a second time, by fx-spot, because on the
   hero the pointer already moves the currents and does not need to glow too */
const bgCursor = document.getElementById('bgCursor');
const bgStack = document.querySelector('.bg');
let px = innerWidth / 2, py = innerHeight * .3, raf = 0;
addEventListener('pointermove', e => {
  const b = document.body;
  if (document.hidden || b.classList.contains('show-open') || !b.classList.contains('fx-cursor') || b.classList.contains('off-fx')) return;
  px = e.clientX; py = e.clientY;
  if (!raf) raf = requestAnimationFrame(() => {
    raf = 0;
    if (document.hidden || b.classList.contains('show-open') || !b.classList.contains('fx-cursor') || b.classList.contains('off-fx')) return;
    if (b.classList.contains('fx-spot')) {
      bgCursor.style.setProperty('--mx', px + 'px');
      bgCursor.style.setProperty('--my', py + 'px');
    }
    /* on the stack, not on the grid: the lattice parallaxes against the dots and
       two elements would need two writes, while a custom property on the parent
       reaches every layer that reads --gx/--gy */
    bgStack.style.setProperty('--gx', ((px / innerWidth) - .5) + '');
    bgStack.style.setProperty('--gy', ((py / innerHeight) - .5) + '');
  });
}, {passive: true});

/* the pressed buttons are the only control the background gets — a layer is lit
   or it is not, and the choice outlives the visit */
document.addEventListener('click', e => {
  const k = e.target.closest('[data-bgkey]');
  if (!k) return;
  const id = k.dataset.bgkey;
  bgOn[id] = !bgOn[id];
  try { localStorage.setItem('lordu.bg.v3', JSON.stringify(bgOn)); } catch (err) { /* private mode */ }
  applyBg();
});

/* ── the key ──────────────────────────────────────────────────────────────
   One switch in the navbar, and it moves the *patterns*, not the passing light:
   the pavement, the mortar, the incised lattice and the ground they all sit on
   change key together, while the currents — which belong to the visitor's own
   hand — keep the exposure they were shipped as. The choice outlives the visit
   and is applied by an inline script in the head, so a daylight visitor is never
   shown the night ceiling being recoloured a frame later. */
const keyBtn = document.getElementById('keyBtn');
const langBtn = document.getElementById('langBtn');
const brandMark = document.querySelector('.brand-mark');
function isDay() { return document.documentElement.classList.contains('day'); }
function paintKey() {
  const d = isDay();
  if (brandMark) brandMark.src = d ? 'assets/logos/lordu-day.svg' : 'assets/logos/lordu.svg';
  if (!keyBtn) return;
  keyBtn.setAttribute('aria-pressed', d ? 'true' : 'false');
  keyBtn.setAttribute('aria-checked', d ? 'true' : 'false');
  keyBtn.title = d
    ? (isFr() ? 'Mode sombre' : 'Night ceiling')
    : (isFr() ? 'Mode clair' : 'Daylight ceiling');
  keyBtn.setAttribute('aria-label', keyBtn.title);
}
function applyNavChrome() {
  const fn = fr().nav || {};
  document.querySelectorAll('.top-nav .nav-link').forEach(a => {
    const k = a.dataset.nav;
    if (k === 'certs') {
      const full = a.querySelector('.nav-full');
      const abbr = a.querySelector('.nav-abbr');
      if (full) full.textContent = isFr() ? fn.certs : 'Certifications';
      if (abbr) abbr.textContent = isFr() ? fn.certsShort : 'Certs';
    } else if (k && a) {
      a.textContent = isFr() ? (fn[k] || k) : ({works: 'Works', skills: 'Skills', about: 'About', contact: 'Contact'}[k] || k);
    }
  });
  const mCta = document.getElementById('museumCta');
  if (mCta) {
    const lbl = mCta.querySelector('.m-lbl');
    if (lbl) lbl.textContent = isFr() ? fn.museum : 'Museum';
    mCta.title = isFr() ? fn.museumTitle : 'Walk the 3D gallery';
  }
  const sk = document.querySelector('.skip');
  if (sk) sk.textContent = isFr() ? fn.skip : 'Skip to content';
  const evl = document.querySelector('.tip-ev-label');
  if (evl) evl.textContent = isFr() ? fr().detail.evidence : 'evidence';
  if (langBtn) langBtn.setAttribute('aria-checked', isFr() ? 'true' : 'false');
  paintKey();
}
if (keyBtn) keyBtn.addEventListener('click', () => {
  const want = isDay() ? 'night' : 'day';
  if (window.FIELD && FIELD.setMode) FIELD.setMode(want);
  else document.documentElement.classList.toggle('day', want === 'day');
  const d = isDay();
  try { localStorage.setItem('lordu.day', d ? '1' : '0'); } catch (err) { /* private mode */ }
  const cs = document.querySelector('meta[name=color-scheme]');
  if (cs) cs.content = d ? 'light' : 'dark';
  paintKey();
  const tf = fr().toasts || {};
  toast(d ? (isFr() ? tf.day : 'Daylight ceiling') : (isFr() ? tf.night : 'Night ceiling'));
});
if (langBtn) langBtn.addEventListener('click', () => {
  const next = isFr() ? 'en' : 'fr';
  if (window.I18N) I18N.setLang(next);
  applyNavChrome();
  renderFooter();
  render({keepFocus: true});
  toast(next === 'fr' ? (fr().toasts && fr().toasts.langChanged) : 'Switched to English');
});
applyNavChrome();

render();
if (window.FIELD) { FIELD.attach(document.getElementById('fx')); applyMash(); paintDeck(); }
if (window.DAY_GLAZE) DAY_GLAZE.attach(document.getElementById('fxZell'));
if (window.PLANCHE) PLANCHE.mount(document.querySelector('.bg'));
/* the first render ran before the canvases booted, so its applyBg could not be
   heard; apply the route's own on/off once more now that the field is attached */
applyBg();
/* the baked web waited for the field; release the ceiling now that the real
   lattice is under the currents */
document.documentElement.classList.add('field-ready');

/* the currents: the dice reseeds the lattice, the inks and the walk, and every
   dial on the deck writes the field live. Nothing here re-renders the page —
   a slider moves and the hero repaints under the finger. The field raises
   ceilingchange itself, so the ground follows without this row remembering to
   ask, and the tag reads the new family and seed */
document.addEventListener('input', e => {
  const dk = e.target.dataset ? e.target.dataset.dayk : '';
  if (dk && window.DAY_GLAZE && DAY_GLAZE.limits[dk]) {
    DAY_GLAZE.set(dk, +e.target.value);
    if (dk === 'line' && isDay()) applyMash();
    paintDeck();
    return;
  }
  const k = e.target.dataset ? e.target.dataset.fk : '';
  if (!k || !window.FIELD || !FIELD.limits[k]) return;
  FIELD.set(k, +e.target.value);
  if (k === 'joint' && isDay()) applyMash();
  paintDeck();
});
document.addEventListener('change', e => {
  const dk = e.target.dataset ? e.target.dataset.dayk : '';
  if (dk && window.DAY_GLAZE && !DAY_GLAZE.limits[dk]) {
    DAY_GLAZE.set(dk, e.target.value);
    paintDeck();
    return;
  }
  const k = e.target.dataset ? e.target.dataset.fk : '';
  if (!k || !window.FIELD || FIELD.limits[k]) return;
  FIELD.set(k, e.target.value);
  paintDeck();
});
document.addEventListener('click', e => {
  const dbtn = e.target.closest('[data-daybtn]');
  if (dbtn && window.DAY_GLAZE) {
    const act = dbtn.dataset.daybtn;
    if (act === 'replay') DAY_GLAZE.replay();
    else if (act === 'shuffle') { DAY_GLAZE.shuffle(); paintDeck(); }
    return;
  }
  if (!window.FIELD) return;
  if (e.target.closest('[data-fieldrand]')) {
    lastRandClick = Date.now();
    FIELD.randomize();
    if (isDay() && window.DAY_GLAZE) {
      DAY_GLAZE.randomize();
      applyMash();
    }
    paintDeck();
    paintFieldTag();
    if (lastRandClick - lastScreenDblClick <= 3500) {
      lastRandClick = 0;
      lastScreenDblClick = 0;
      toggleFieldControls();
    }
  } else if (e.target.closest('[data-deckreset]')) {
    if (isDay() && window.DAY_GLAZE) DAY_GLAZE.reset();
    FIELD.reset();
    if (isDay()) applyMash();
    paintDeck();
    toast('Field reset');
  }
});
document.addEventListener('dblclick', e => {
  if (!window.FIELD) return;
  if (e.target.closest('a, button, input, select, label, textarea, .field-deck, .hero-card, .bg-keys, .top, .show, .card, .sk-card, .mother-dd, .tk, .btn')) return;
  if (isDay() && window.DAY_GLAZE && DAY_GLAZE.ripple && parseHash().view === 'home' && bgOn.fx) {
    DAY_GLAZE.ripple(e.clientX, e.clientY);
  }
  lastScreenDblClick = Date.now();
  if (lastScreenDblClick - lastRandClick <= 3500) {
    lastRandClick = 0;
    lastScreenDblClick = 0;
    toggleFieldControls();
  }
});
addEventListener('ceilingchange', () => { if (window.PLANCHE) PLANCHE.sync(); });
addEventListener('ceilingchange', () => {
  if (!isDay() || !window.DAY_GLAZE) return;
  const liveCell = document.activeElement && document.activeElement.matches && document.activeElement.matches('input[data-fk="cell"]');
  DAY_GLAZE.sync({ animate: !liveCell });
});
addEventListener('ceilingchange', paintDeck);
})();
