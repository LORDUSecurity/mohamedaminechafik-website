;(function(){
/* Application entry: renderer, HDR-graded pipeline, gallery assembly,
   ScrollTrigger-bound camera, mirror-polished floor, tracking picture lights. */
'use strict';

const M = Museum, A = Art, CR = window.CameraRig;
const { ROOM } = M;
const clamp = CR.clamp;

/* --------------------------------------------------------------- catalogue */

const FALLBACK_KINDS = ['storm_cliffs', 'classical_ruins', 'noblewoman', 'vanitas',
  'dutch_meadow', 'garden_path', 'nocturne'];

/* Seven pictures, one stop each. At twenty-five works the visitor was always in
   transit and never actually in front of a canvas; a sparse hang is what lets
   the camera square up to a picture and stay there.
   `note` is the label copy that fills the half of the screen the canvas leaves
   free at each stop — two sentences, in the plain voice of a wall text. */
/* Seven pictures, one stop each — and each picture now stands for one work from
   the CV. `work` is that mapping: the accent is the picture's own corruption hue
   (so the tear and the label plate are the same colour), `cuts` is the chamfer
   carved into the plate's corners — a stage cuts three, a project two —, `logo`
   is the mark of the app itself, lit in neon at the left of the title, and
   `desc` replaces the art-historical note as the body copy. The painting's own
   title, painter and date are not part of the card: they hang under it. */
const CATALOGUE = [
  { wall: 'L', slot: 10, src: 'images/friedrich_wanderer.jpg', light: 1.00, glitch: { invert: true, hue: 0xf2ede0 }, size: { h: 1.45 }, title: 'Der Wanderer über dem Nebelmeer', artist: 'Caspar David Friedrich', year: 'c. 1818', medium: 'Oil on canvas', finish: 'gilt', frame: 'ornate',
    mod: 'Moroccan edition: hooded djellaba, carved staff & Atlas kasbah in the mist',
    modFr: 'Édition marocaine : djellaba à capuche, bâton sculpté & kasbah de l’Atlas dans la brume',
    work: { name: 'FixProof', kind: 'project', org: '', accent: 0xf2ede0, logo: 'icons/fixproof.svg', cuts: ['bl', 'br'],
      desc: 'A command-line tool that reproduces a vulnerability on a target, then replays the same payload after the patch to prove it is fixed. Loopback-only by design, with a three-state XSS verdict caught in headless Chromium.',
      skills: [
        ['Loopback-only guard', 'guard.py allowlists 127.0.0.1, ::1 and localhost, resolves the hostname and refuses any other IP — asserted inside every check and crawler'],
        ['Three-state XSS verdict', 'reflected input, then unescaped reflection, then confirmed only when Playwright sees the alert dialog actually fire'],
        ['Headless Chromium', 'browser_crawler.py walks the site and checks/xss.py replays payloads in a page with a dialog catcher'],
        ['DOM surface crawling', 'BeautifulSoup over lxml on a shared requests.Session, feeding the AttackSurface map'],
        ['Pydantic models', 'GuardResult, TestCase and AttackSurface are typed, so a verdict cannot be a loose dict'],
        ['51 pytest checks', 'six files covering guard, xss, sqli, surface_mapper, session_store and the post-patch retest']
      ] } },
  { wall: 'R', slot: 8, src: 'images/scream.jpg', light: 1.05, glitch: { hue: 0xff8a3d }, size: { h: 1.42 }, title: 'The Scream', artist: 'Edvard Munch', year: '1893', medium: 'Tempera and oil on canvas', finish: 'bronze', frame: 'roman',
    mod: 'Moroccan edition: red tarboush, striped djellaba & Rabat’s Hassan Tower',
    modFr: 'Édition marocaine : tarbouche rouge, djellaba rayée & Tour Hassan de Rabat',
    work: { name: 'CSE-CIC-IDS2018', kind: 'project', org: '', accent: 0xff8a3d, logo: 'icons/cse-ids.svg', cuts: ['tl', 'tr'],
      desc: 'A three-stage machine-learning cascade over 6.7 million real network-flow records: a calibrated sentinel alerts, a second model names the attack vector, and a third isolates rare attacks past where SMOTE gives out.',
      skills: [
        ['6.66M-flow corpus', 'CSE-CIC-IDS2018 netflow CSVs loaded at shape (6,659,532, 78) across the Datasets/ shards'],
        ['Class-balanced sampling', '5,000 flows per class drawn with a fixed seed, rather than synthesising rows with SMOTE'],
        ['Calibrated XGBoost', 'Stage A wraps XGBClassifier in CalibratedClassifierCV and ships stageA_threshold.pkl'],
        ['GPU feature work', 'cuml.ensemble, cuml.cluster.DBSCAN and cupy carry the heavy fits onto RAPIDS'],
        ['Feature selection', 'VarianceThreshold then mutual_info_classif, with scale_pos_weight for the imbalance'],
        ['Unsupervised filtering', 'DBSCAN, KMeans and GaussianMixture judged by silhouette, ARI and NMI']
      ] } },
  { wall: 'L', slot: 0, src: 'images/girl_pearl.jpg?v=9', light: 1.16, glitch: { hue: 0xffd23f }, size: { h: 1.28 }, title: 'Girl with a Pearl Earring', artist: 'Johannes Vermeer', year: 'c. 1665', medium: 'Oil on canvas', finish: 'darkGilt', frame: 'ornate',
    mod: 'Moroccan edition: gold sfifa caftan & Amazigh filigree pearl earring',
    modFr: 'Édition marocaine : caftan à sfifa dorée & boucle filigranée amazighe',
    work: { name: 'Litmus', kind: 'project', org: '', accent: 0xffd23f, logo: 'icons/litmus.svg', cuts: ['tr', 'br'], flat: true,
      desc: 'A platform that flags AI-written text: an Angular front end, an offline Python engine, and a benchmark that ranks the detectors against each other over a 48-text corpus, with provider keys encrypted at rest.',
      skills: [
        ['Flask 3 API', 'backend/app.py with wsgi.py and serve_local.py, containerised by its own Dockerfile'],
        ['Angular 22 front end', 'TypeScript 6 and standalone components, served through proxy.conf.json'],
        ['Encrypted provider keys', 'the cryptography package holds LLM keys at rest, so no plaintext secret ships'],
        ['CSRF + rate limiting', 'security.py double-submits a token and compares it with hmac.compare_digest, 8 calls per 900s'],
        ['Node benchmark harness', 'benchmark/calibrate.js and band-sweep.js score detectors over a built holdout corpus'],
        ['Document extraction', 'backend/extract.py reads PDF, txt, md and docx with pypdf and a PyMuPDF fallback']
      ] } },
  { wall: 'R', slot: 2, src: 'images/great_wave.jpg', light: 0.78, glitch: { invert: true, hue: 0x4f8dff, neon: 0.45 }, size: { w: 1.62 }, title: 'The Great Wave off Kanagawa', artist: 'Katsushika Hokusai', year: 'c. 1831', medium: 'Woodblock print, ink and colour', finish: 'ebonized', frame: 'plain',
    mod: 'Moroccan edition: Casablanca’s Hassan II Mosque rising on the horizon',
    modFr: 'Édition marocaine : Mosquée Hassan II de Casablanca à l’horizon',
    work: { name: 'ESI Wiki', kind: 'project', org: '', accent: 0x4f8dff, logo: 'icons/esi-wiki.svg', cuts: ['tr', 'bl'],
      desc: 'A school knowledge base of 900+ course documents — Django and React behind full-text search, with an assistant that answers from the corpus itself: the database first, the index second, a model last.',
      skills: [
        ['Django 5 + DRF', 'Django 5.2.18 with restframework 3.18, paginated in config/settings.py'],
        ['SQLite FTS5 search', 'catalog/corpus.py builds a corpus_fts index and ranks hits by bm25()'],
        ['Accent-folded matching', 'unicode61 remove_diacritics plus a _fold() pass, so a French query survives missing accents'],
        ['Four-tier assistant', 'aichat/views.py answers locally, then from the index, then a provider, then keyless'],
        ['Rarity-gated retrieval', 'document_frequency() refuses an OR match that only a common word satisfies'],
        ['Corpus extraction', '_pdf_text decrypts on an empty password, _ooxml_text unzips docx and pptx XML']
      ] } },
  { wall: 'L', slot: 4, src: 'images/starry_night.jpg', light: 1.20, glitch: { hue: 0x6dff13 }, size: { w: 1.42 }, title: 'De sterrennacht', artist: 'Vincent van Gogh', year: '1889', medium: 'Oil on canvas', finish: 'gilt', frame: 'ornate',
    mod: 'Moroccan edition: Marrakech’s Koutoubia minaret & palm beneath the starry sky',
    modFr: 'Édition marocaine : minaret de la Koutoubia de Marrakech & palmier sous le ciel étoilé',
    work: { name: 'Cisco ISE', kind: 'stage', org: 'Data Digital Maroc', accent: 0x6dff13, logo: 'icons/cisco-ise.svg', cuts: ['tl', 'tr', 'br'],
      desc: 'A Cisco ISE mini guide written during the Data Digital Maroc internship: AAA, RADIUS and 802.1X fundamentals, the PAN / PSN / MnT personas, the wired, wireless and VPN login flows, four deployment models, and a comparative study of ClearPass, FortiNAC, Forescout and PacketFence.',
      skills: [
        ['Cisco ISE personas', 'the guide maps Policy Admin, Policy Service and Monitoring to their roles and redundancy'],
        ['AAA / RADIUS / 802.1X', 'RADIUS on 1812 and 1813, and EAP carried by a supplicant, written up step by step'],
        ['Access-Accept contents', 'VLAN ID, dACL, SGT and an optional redirect — what the switch actually enforces'],
        ['Deployment models', 'single node through fully distributed, with the endpoint ceiling of each'],
        ['Operational failure modes', 'eight challenges, from VM under-reservation corrupting the database to licence tiers'],
        ['Alternative NAC study', 'ClearPass, FortiNAC, Forescout, Mist, Portnox, FreeRADIUS and PacketFence compared'],
        ['Packet Tracer topologies', 'four sites running static, RIP, EIGRP and OSPF over a ten-VLAN addressing plan']
      ] } },
  { wall: 'R', slot: 5, src: 'images/persistence_memory.jpg', light: 1.06, glitch: { hue: 0x5cffb0 }, size: { w: 1.44 }, title: 'La persistència de la memòria', artist: 'Salvador Dalí', year: '1931', medium: 'Oil on canvas', finish: 'ebonized', frame: 'plain',
    mod: 'Moroccan edition: Sahara dunes, camel caravan, silver teapot, blue tajine & zellige dials',
    modFr: 'Édition marocaine : dunes du Sahara, caravane, théière en argent, tajine bleu & cadrans zellige',
    work: { name: 'GameVerse Academy', kind: 'project', org: '', accent: 0x5cffb0, logo: 'icons/gameverse.svg', cuts: ['tl', 'br'],
      desc: 'A secure mod-sharing platform for a gaming community: JSP and servlets over an MVC layer on embedded Tomcat, sessions regenerated at login, and XSS and SQL injection closed by global filters.',
      skills: [
        ['Embedded Tomcat 9', 'Main.java calls new Tomcat() and addWebapp("/gameverseacademy"), so the app runs from one jar'],
        ['Servlet / JSP / JSTL MVC', '13 servlets over controller, service, repository and model packages, rendering through JSTL'],
        ['Session regeneration', 'LoginController invalidates the old session and creates a new one at login, 30-min idle timeout'],
        ['Prepared statements only', 'UserRepository and ModRepository bind 9 parameters each, with no createStatement anywhere'],
        ['Global SecurityFilter', '@WebFilter("/*") adds CSRF and CSP headers, X-Frame-Options, nosniff, and blocks direct JSP hits'],
        ['PBKDF2 password hashing', 'HMAC-SHA256 at 310,000 rounds over a 32-byte salt, compared in constant time']
      ] } },
  /* the end of the axis carries the smallest canvas in the room in the largest
     frame — a destination rather than a decoration, hung low enough to meet */
  { wall: 'F', slot: 0, src: 'images/mona_lisa.jpg?v=8', aspect: 0.681, light: 0.96, glitch: { cx: -0.04, cy: 0.56, radius: 0.78, invert: true, hue: 0xff0000 }, size: { h: 1.9 }, cy: 2.0, title: 'La Joconde', artist: 'Leonardo da Vinci', year: 'c. 1503–1519', medium: 'Oil on poplar panel', finish: 'gilt', frame: 'baroque', monumental: true,
    mod: 'Moroccan edition: draped in a traditional white Moroccan haik',
    modFr: 'Édition marocaine : drapée dans un haïk blanc marocain traditionnel',
    work: { name: 'raxag', kind: 'stage', org: 'Raisecom', accent: 0xff453a, logo: 'icons/raxag.svg', cuts: ['tl', 'tr', 'bl'],
      desc: 'Nine network-integration services — CLI parsers, an LLDP topology rebuild, a secret-stripping pass — compiled into one Windows exe with 629 passing checks and a bilingual guide. It grew out of a telecom-integration internship at Raisecom.',
      skills: [
        ['Raisecom ISCOM / ITN / RAX', 'nine integration services for the vendor CLI that a telecom link actually runs on'],
        ['CLI output parsing', 'each service turns raw router prompt text into structured, comparable fields'],
        ['LLDP topology rebuild', 'neighbour rows are stitched back into the link map across devices'],
        ['Secret-stripping pass', 'credentials are removed from captured output before anything is written out'],
        ['One Windows exe', 'PyInstaller bundles the whole toolset into a single file handed over directly'],
        ['629 passing checks', 'the test suite the exe ships with, documented in a bilingual guide']
      ] } }
];

const H_LIMIT = 2.9, W_LIMIT = 2.15;   /* the recess these sit in is 2.7 x 3.3 */
/* the end wall carries no recess, so its panel may exceed the bay limits */
const MONUMENTAL = { w: 2.62, h: 2.4 };

function sizeFor(aspect, want, limit) {
  const lim = limit || { w: W_LIMIT, h: H_LIMIT };
  let w, h;
  if (want && want.w) { w = want.w; h = w / aspect; }
  else { h = (want && want.h) || 1.4; w = h * aspect; }
  if (w > lim.w) { w = lim.w; h = w / aspect; }
  if (h > lim.h) { h = lim.h; w = h * aspect; }
  return { w, h };
}

/* ------------------------------------------------------------- DOM + boot */

const dom = {};
['track', 'stage', 'cap', 'prog', 'bar', 'title', 'end', 'load', 'loadText', 'fatal', 'veil']
  .forEach(id => { dom[id] = document.getElementById(id); });

let renderer, scene, camera, composer, rig, bloomPass, fxaa, gradePass;
let paintings = [], spots = [], sun;
/* Reduced motion still shows the destruction — it is the subject of the shot —
   but freezes it instead of letting the shards snap. */
const stillFrames = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let mirror = null;                     /* floor reflection pipeline, or null */
let scrollP = 0, lastFocus = null, frames = 0, lowPerf = false, rafId = 0;
let slowAcc = 0, slowN = 0;
let mirrorMoveStride = 2, mirrorIdleStride = 12;
/* The closing beat bleaches the plaster to a plain. `codaMats` are the surfaces
   it happens to, `codaT` how far the lift has climbed through them. */
let codaMats = [], codaT = -1;

/* Which surfaces the coda bleaches, if any. The hung ending is the lit one: the
   visit ends looking up at a warm ceiling, not at a plain. ?coda=ceil lifts the
   plane overhead, ?coda=room takes all the plaster with it, and ?coda=off — the
   default — leaves the room lit as it is hung. */
const CODA = ((location.search.match(/[?&]coda=(\w+)/) || [])[1]) || 'off';
const clock = new THREE.Clock();

function fatal(msg) {
  dom.load.classList.add('gone');
  dom.fatal.textContent = msg;
  dom.fatal.style.display = 'block';
}
function loadStep(text) { if (dom.loadText) dom.loadText.textContent = text; }
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

function initRenderer() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  } catch (e) {
    fatal('This experience needs WebGL. ' + e.message);
    return false;
  }
  /* The HUD is DOM, so it stays crisp whatever the rasteriser is capped at; this
     only ever limits the WebGL fill rate, which on a dpr-3 phone is the whole
     bill. */
  const fullQ = /[?&]full\b/.test(window.location.search);
  const dprCap = fullQ ? 2 : (window.matchMedia('(pointer: coarse)').matches ? 1.35 : 1.5);
  const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = TONE.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  dom.stage.appendChild(renderer.domElement);
  /* Quality is a function of the rasteriser, not the display: a dpr-1 monitor is
     the common case and must still get the mirror floor and full textures. */
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  const liteGpu = /swiftshader|software\s*mesa|basic\s*render|llvmpipe/i.test(gpu);
  const q = window.location.search;
  /* A phone is not a slow PC by name — it is a small fill-rate budget with a
     touch pointer on it. Coarse pointers take the light hang: no mirror floor,
     half the shadow map, smaller canvases. ?full forces the desktop rig. */
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  lowPerf = !/[?&]full\b/.test(q) && (liteGpu || coarse || /[?&]lite\b/.test(q));
  return true;
}

function initScene() {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(TONE.fog, TONE.fogDensity);
  camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.15, 140);
  scene.environment = M.makeEnvironment(renderer);
}

function initLights() {
  scene.add(new THREE.HemisphereLight(TONE.hemiSky, TONE.hemiGround, TONE.hemiIntensity));

  /* soft daylight through the skylight slot — the room's only shadow caster */
  sun = new THREE.DirectionalLight(TONE.sun, 1.5);
  sun.position.set(2.5, 12, -6);
  sun.target.position.set(0, 0, -8);
  sun.castShadow = true;
  const sm = lowPerf ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 48;
  /* The carve is now the biggest caster in the room and it runs the full
     16 x 54 footprint, so the old 18 x 42 box left a hard diagonal seam
     across the floor where the screen stopped being shadowed. Widening costs
     about a centimetre per texel — still far finer than a star. */
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -30;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  /* The carved ceiling faces down, so the sun never touches it and the
     hemisphere offers it only the ground colour — a floor-dark lid over a
     white room. This stands in for the bounce off the plaster floor: it
     points up, so it reaches downward normals and nothing the visitor looks
     at directly. */
  const bounce = new THREE.DirectionalLight(TONE.bounce, 1.05);
  bounce.position.set(0, -12, -8);
  bounce.target.position.set(0, 12, -8);
  scene.add(bounce, bounce.target);

  /* two picture lights that travel with the visitor and wash the focused wall.
     Wide and edgeless on purpose: a tight cone reads as a stage spot, not as a
     gallery fixture. */
  for (const sgn of [-1, 1]) {
    const sp = new THREE.SpotLight(0xfff6ea, 0, 12, 0.72, 0.72, 1.2);
    sp.position.set(sgn * (ROOM.halfW - 1.35), 3.7, -8);
    scene.add(sp, sp.target);
    spots.push({ light: sp, side: sgn, weight: 0.2 });
  }

  const fill = new THREE.PointLight(0xfff1dc, 8.5, 24, 2);
  fill.position.set(0, 2.8, ROOM.zBack + 4.5);
  scene.add(fill);
}

/* -------------------------------------------------------------- assembly */

async function buildRoom(mats) {
  const leftWinZs = CATALOGUE.filter(e => e.wall === 'R').map(e => ROOM.panelZs[e.slot]);
  const rightWinZs = CATALOGUE.filter(e => e.wall === 'L').map(e => ROOM.panelZs[e.slot]);
  const hasFrontWin = CATALOGUE.some(e => e.wall === 'F');
  scene.add(M.buildSideWall(mats.wallMat, mats.trimMat, -1, leftWinZs));
  scene.add(M.buildSideWall(mats.wallMat, mats.trimMat, 1, rightWinZs));
  scene.add(M.buildEndWalls(mats.wallMat, mats.trimMat, hasFrontWin));
  /* The ceiling's moulding is a twin of the wall trim rather than the trim
     itself, so the coda can bleach the plane overhead without turning every
     pilaster and skirting in the room white with it. */
  const ceilTrim = mats.trimMat.clone();
  const ceiling = M.buildCeiling(mats.ceilingMat, ceilTrim);
  scene.add(ceiling);
  scene.add(M.buildFurniture(mats));
  scene.add(M.buildMoroccanGalleryLamps(mats));
  await nextFrame();
  const panels = new THREE.Group();
  let panelIdx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < ROOM.panelZs.length; i++) {
      const z = ROOM.panelZs[i];
      panels.add(M.buildPanel(mats.trimMat, mats.wallMat, side, z, 100 + i * 7 + (side + 2)));
      if ((++panelIdx) % 6 === 0) await nextFrame();
    }
  }
  /* the end wall carries no recess: buildPanel is laid out on side-wall axes
     and would stand a stray slab proud of the right-hand corner */
  scene.add(panels);
  /* The break is not a sticker on the picture: plaster, reveal and moulding all
     stop existing inside the same outline, so every one of these materials has
     to carry the cut. */
  Glitch.patch(mats.wallMat);
  Glitch.patch(mats.trimMat);
  Glitch.patch(ceilTrim);
  M.panelBacks.forEach(b => Glitch.patch(b));
  Object.keys(mats.frames).forEach(k => Glitch.patch(mats.frames[k]));
  /* the ceiling's three surfaces: the plaster slab, its moulding, and the pair
     of lantern plates stretched across the slot between the coffers. Each ends
     on its own gain — a plain that has lost every seam is a blank rather than a
     ceiling, so the beams and the glazing stop short of the plaster's blowout */
  const overhead = [[mats.ceilingMat, 2.2], [ceilTrim, 1.3]]
    .concat(ceiling.userData.lantern.map(m => [m, 1.8]));
  codaMats = CODA === 'off' ? []
    : CODA === 'room' ? overhead.concat([[mats.wallMat, 2.2], [mats.trimMat, 1.3]])
    : overhead;
  return panels;
}

/* Floor: marble + a planar mirror pass blended with grazing-angle weighting.
   Rendered at half composer size every other frame, blurred once, sampled in
   screen space — polished stone, not a wet mirror. */
function buildFloor(mats) {
  const len = ROOM.zFront - ROOM.zBack;
  const zc = (ROOM.zFront + ROOM.zBack) / 2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.halfW * 2, len), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, zc);
  floor.receiveShadow = true;
  floor.name = 'marbleFloor';
  scene.add(floor);
  if (lowPerf) return;

  const vpw = Math.max(2, Math.floor(window.innerWidth * renderer.getPixelRatio() / 2));
  const vph = Math.max(2, Math.floor(window.innerHeight * renderer.getPixelRatio() / 2));
  const makeRT = () => new THREE.WebGLRenderTarget(vpw, vph, { type: THREE.HalfFloatType });
  mirror = {
    cam: new THREE.PerspectiveCamera(),
    rtScene: makeRT(),
    rtBlur: makeRT(),
    floor,
    view: new THREE.Matrix4(),
    projView: new THREE.Matrix4()
  };

  mirror.blurMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uStep: { value: new THREE.Vector2(2.2 / vpw, 2.2 / vph) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uStep; varying vec2 vUv;
      void main() {
        vec3 a = texture2D(tDiffuse, vUv + vec2( -uStep.x, -uStep.y )).rgb
               + texture2D(tDiffuse, vUv + vec2( -uStep.x,  uStep.y )).rgb
               + texture2D(tDiffuse, vUv + vec2(  uStep.x, -uStep.y )).rgb
               + texture2D(tDiffuse, vUv + vec2(  uStep.x,  uStep.y )).rgb;
        vec3 b = texture2D(tDiffuse, vUv + vec2( uStep.x * 3.1, 0.0)).rgb
               + texture2D(tDiffuse, vUv + vec2(-uStep.x * 3.1, 0.0)).rgb
               + texture2D(tDiffuse, vUv + vec2( 0.0, uStep.y * 3.1)).rgb
               + texture2D(tDiffuse, vUv + vec2( 0.0,-uStep.y * 3.1)).rgb;
        gl_FragColor = vec4( a * 0.105 + b * 0.07, 1.0 );
      }`,
    depthTest: false, depthWrite: false
  });

  mirror.overlayMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      tReflection: { value: mirror.rtBlur.texture },
      uMirrorViewProj: { value: new THREE.Matrix4() },
      uCamPos: { value: new THREE.Vector3() },
      uOpacity: { value: 0.62 }
    },
    vertexShader: `
      varying vec4 vClipPos;
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4( position, 1.0 );
        vWorld = wp.xyz;
        vClipPos = projectionMatrix * viewMatrix * wp;
        gl_Position = vClipPos;
      }`,
    fragmentShader: `
      uniform sampler2D tReflection;
      uniform mat4 uMirrorViewProj;
      uniform vec3 uCamPos;
      uniform float uOpacity;
      varying vec4 vClipPos;
      varying vec3 vWorld;
      void main() {
        vec2 screen = vClipPos.xy / vClipPos.w * 0.5 + 0.5;
        vec4 mp = uMirrorViewProj * vec4( vWorld, 1.0 );
        vec2 muv = mp.xy / mp.w * 0.5 + 0.5;
        if ( mp.w <= 0.0 || muv.x < 0.0 || muv.x > 1.0 || muv.y < 0.0 || muv.y > 1.0 )
          discard;
        vec3 refl = texture2D( tReflection, muv ).rgb;
        /* reflections live at grazing angles, near the feet they fade out */
        vec3 viewDir = normalize( uCamPos - vWorld );
        float graze = clamp( 1.0 - abs( viewDir.y ), 0.0, 1.0 );
        float w = smoothstep( 0.05, 0.72, graze );
        float lum = max( max( refl.r, refl.g ), refl.b );
        w *= smoothstep( 0.015, 0.12, lum );
        refl *= vec3( 1.0, 0.975, 0.93 );            /* warm stone tint */
        gl_FragColor = vec4( refl, w * uOpacity );
      }`
  });

  const overlay = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.halfW * 2, len), mirror.overlayMat);
  overlay.rotation.x = -Math.PI / 2;
  overlay.position.set(0, 0.014, zc);
  overlay.renderOrder = 2;
  scene.add(overlay);
  mirror.overlay = overlay;
}

const _mirrorQuadCam = () => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
let mirrorQuadCam = null, mirrorQuadMesh = null;
function blit(mat, target) {
  if (!mirrorQuadCam) {
    mirrorQuadCam = _mirrorQuadCam();
    mirrorQuadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    mirrorQuadMesh.frustumCulled = false;
  }
  mirrorQuadMesh.material = mat;
  renderer.setRenderTarget(target);
  renderer.render(mirrorQuadMesh, mirrorQuadCam);
  renderer.setRenderTarget(null);
}

const _mlook = new THREE.Vector3();
function renderMirrorPass() {
  const mc = mirror.cam;
  camera.getWorldDirection(_mlook);
  mc.up.set(0, 1, 0);
  mc.position.set(camera.position.x, -camera.position.y, camera.position.z);
  /* reflect the eye and the view direction through the floor plane */
  mc.lookAt(mc.position.x + _mlook.x, -_mlook.y + mc.position.y, mc.position.z + _mlook.z);
  mc.fov = camera.fov;
  mc.aspect = camera.aspect;
  mc.near = camera.near;
  mc.far = camera.far;
  mc.updateProjectionMatrix();
  mc.updateMatrixWorld(true);
  mc.matrixWorldInverse.copy(mc.matrixWorld).invert();

  mirror.view.copy(mc.matrixWorldInverse);
  mirror.projView.multiplyMatrices(mc.projectionMatrix, mirror.view);
  mirror.overlayMat.uniforms.uMirrorViewProj.value.copy(mirror.projView);
  mirror.overlayMat.uniforms.uCamPos.value.copy(camera.position);

  mirror.floor.visible = false;
  mirror.overlay.visible = false;
  renderer.setRenderTarget(mirror.rtScene);
  renderer.clear();
  renderer.render(scene, mc);
  mirror.floor.visible = true;
  mirror.overlay.visible = true;
  renderer.setRenderTarget(null);

  mirror.blurMat.uniforms.tDiffuse.value = mirror.rtScene.texture;
  blit(mirror.blurMat, mirror.rtBlur);
}

/* -------------------------------------------------------------- paintings */

function fitCanvasToImage(img, W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  c.getContext('2d').drawImage(img, 0, 0, W, H);
  return c;
}

function toneWash(canvas, alpha) {
  /* unify scanned artworks with the procedurally painted surfaces */
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const rnd = A.mulberry32(9);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, '#f4e3c4'); g.addColorStop(0.55, '#e9d6b2'); g.addColorStop(1, '#d3bd97');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = alpha * 0.5;
  ctx.drawImage(A.varnishOverlay(W, H, rnd), 0, 0);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.45;
  const cracks = document.createElement('canvas');
  cracks.width = W; cracks.height = H;
  const cc = cracks.getContext('2d');
  cc.strokeStyle = 'rgba(238,232,214,.7)';
  cc.lineWidth = Math.max(0.8, W / 1100);
  for (let i = 0; i < 240; i++) {
    const x = rnd() * W, y = rnd() * H;
    const a = rnd() * Math.PI * 2, l = W * (0.01 + rnd() * 0.05);
    cc.globalAlpha = 0.15 + rnd() * 0.4;
    cc.beginPath(); cc.moveTo(x, y);
    cc.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    cc.stroke();
  }
  ctx.drawImage(cracks, 0, 0);
  ctx.restore();
}

function buildOnePainting(e, mats) {
  const aspect = e.aspect;
  const px = Math.round(clamp(e.w * (lowPerf ? 520 : 760), 640, e.monumental ? 2048 : 1400));
  const surf = e.img
    ? { canvas: fitCanvasToImage(e.img, px, Math.round(px / aspect)), meta: {} }
    : A.makePainting(e.kind, px, e.seed, { aspect });
  if (e.img) toneWash(surf.canvas, 0.06);
  if (!e.img) A.bakePictureLight(surf.canvas, { x: 0.5, y: 0.08, radius: 1.0 });

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const map = M.canvasTexture(surf.canvas, { anisotropy: aniso });
  /* the weave has to stay well above the anisotropic filter's resolution or the
     ridges beat against the pixels and throw vertical bars across the canvas */
  const height = A.buildImpastoHeight(surf.canvas, lowPerf ? 84 : 112);
  const nmap = M.canvasTexture(A.normalFromHeight(height, 1.4), { data: true, anisotropy: aniso });
  const rmap = M.canvasTexture(A.roughFromSurface(height, surf.canvas,
    { x: 0.5, y: 0.12, aspect: surf.canvas.width / surf.canvas.height }), { data: true, anisotropy: aniso });

  const paintMat = new THREE.MeshStandardMaterial({
    map, normalMap: nmap, roughnessMap: rmap, roughness: 1, metalness: 0,
    normalScale: new THREE.Vector2(0.22, 0.22), envMapIntensity: 0.26
  });
  Glitch.patch(paintMat);
  const group = new THREE.Group();
  /* ?frame= swaps every work's moulding at once: the menu of sections is four
     renders of one room, not four edits of the catalogue. */
  group.add(M.buildFrame(mats.frames[e.finish], e.w, e.h,
    M.FRAME_PRESETS[new URLSearchParams(location.search).get('frame')] ||
    M.FRAME_PRESETS[e.frame]));
  const canvasMesh = M.buildPaintingMesh({ w: e.w, h: e.h, seed: e.seed }, paintMat);
  canvasMesh.position.z = 0.03;
  group.add(canvasMesh);
  e._canvas = canvasMesh;
  e._paintMat = paintMat;
  /* Behind the paint, in register with it: black, then the duplicate the break
     opens onto. The light that edges the break is its own additive quad at its
     own depth, so the frame's depth is none of the glitch layer's business. */
  Glitch.build(group, e, surf.canvas,
    { voidZ: e.wall === 'F' ? -0.85 : -0.5 });
  const fixture = M.buildPictureLight(mats.brass, mats.brassHot, e.w,
    e.h / 2 + 0.26);
  /* The picture light's pool is a wash of additive warmth hung 15 cm off the
     frame, in front of everything the break cuts. Left alone it keeps pouring
     light across the mouth it should have fallen into, and a pale sheet of it
     stands in the tear. */
  Glitch.patch(fixture.userData.lightPool.material);
  group.add(fixture);
  return group;
}

async function placePaintings(mats) {
  for (const e of CATALOGUE) {
    e.seed = 1000 + e.wall.charCodeAt(0) * 31 + e.slot * 977;
    if (e.wall === 'F') {
      e.side = 0;
      e.z = ROOM.zBack + 0.2;
      e.aspect = e.aspect || A.ASPECTS[e.kind] || 1.2;
      const s = sizeFor(e.aspect, e.size, MONUMENTAL);
      e.w = s.w; e.h = s.h; e.cy = e.cy || 2.35;
    } else {
      e.side = e.wall === 'L' ? -1 : 1;
      e.z = ROOM.panelZs[e.slot];
      e.aspect = e.src ? 1.25 : (A.ASPECTS[e.kind] || 1.3);
      const s = sizeFor(e.aspect, e.size);
      e.w = s.w; e.h = s.h;
      /* hang on a common picture line rather than a common centre */
      e.cy = 1.06 + e.h / 2;
    }
    paintings.push(e);
  }

  /* load the real artworks first so their true aspect drives the geometry */
  const pending = CATALOGUE.filter(e => e.src);
  loadStep('Unrolling the canvases');
  await Promise.all(pending.map(e => new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      e.img = img;
      e.aspect = img.naturalWidth / img.naturalHeight;
      const s = sizeFor(e.aspect, e.size, e.wall === 'F' ? MONUMENTAL : null);
      e.w = s.w; e.h = s.h;
      /* the end wall panel hangs on its own line, not the side-wall picture line */
      if (e.wall !== 'F') e.cy = 1.06 + e.h / 2;
      resolve();
    };
    img.onerror = () => {
      e.src = null;
      e.kind = FALLBACK_KINDS[e.slot % FALLBACK_KINDS.length];
      e.aspect = A.ASPECTS[e.kind] || 1.3;
      const s = sizeFor(e.aspect, e.size);
      e.w = s.w; e.h = s.h;
      e.cy = 1.06 + e.h / 2;
      resolve();
    };
    img.src = e.src;
  })));

  loadStep('Stretching the linen');
  for (let i = 0; i < paintings.length; i++) {
    const e = paintings[i];
    const g = buildOnePainting(e, mats);
    if (e.wall === 'F') {
      g.position.set(0, e.cy, e.z);
    } else {
      g.position.set(e.side * ROOM.wallX, e.cy, e.z);
      g.rotation.y = e.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    scene.add(g);
    e.group = g;
    Glitch.register(g, e);
    loadStep('Hanging picture ' + (i + 1) + ' of ' + paintings.length);
    await nextFrame();
  }
  /* Build the high rectangular shubbak clerestory windows opposite each hung
     artwork, sending warm Moroccan sunbeams straight onto the canvases */
  scene.add(M.buildClerestoryWindows(paintings, mats, A.mulberry32(77)));
}

/* ----------------------------------------------------------------- post-fx */

const GradeShader = {
  name: 'GradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uScreenSize: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uVignette: { value: 0.32 },
    uGrain: { value: 0.013 },
    uCool: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUvGrade;
    void main() {
      vUvGrade = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uScreenSize;
    uniform float uTime, uVignette, uGrain, uCool;
    varying vec2 vUvGrade;

    float hash12( vec2 p ) {
      vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
      p3 += dot( p3, p3.yzx + 33.33 );
      return fract( ( p3.x + p3.y ) * p3.z );
    }

    void main() {
      vec4 src = texture2D( tDiffuse, vUvGrade );
      vec3 c = src.rgb;                       /* already display-referred */
      float lum = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );

      /* gentle filmic S-curve; keep shadow detail, roll the highlights */
      c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.16 );
      /* the hung room is graded warm; ?skin=grade runs the same curve the other
         way, so the plaster reads as slate under the same light rig. The riad
         bias is shallower: a sand wall already sits near the warm end of the
         curve, and pushing it further turns the lime white into mustard. */
      vec3 bias = mix( vec3( 1.018, 1.006, 0.982 ), vec3( 0.935, 0.99, 1.075 ), uCool );
      c = mix( c, c * bias, mix( 0.6, 0.78, uCool ) );
      vec3 base = mix( vec3( 1.0, 0.996, 0.988 ), vec3( 0.985, 0.995, 1.022 ), uCool );
      vec3 lift = mix( vec3( -0.035, -0.012, 0.028 ), vec3( -0.032, -0.002, 0.05 ), uCool );
      c *= base + ( 1.0 - lum ) * lift;

      vec2 q = ( vUvGrade - 0.5 ) * vec2( uScreenSize.x / max( 1.0, uScreenSize.y ), 1.0 );
      c *= 1.0 - uVignette * pow( clamp( length( q ) * 1.42, 0.0, 1.0 ), 2.3 );

      float g = hash12( floor( vUvGrade * uScreenSize ) + fract( uTime ) * 131.0 );
      c += ( g - 0.5 ) * uGrain * ( 1.35 - lum ) + ( hash12( gl_FragCoord.xy ) - 0.5 ) / 255.0;

      gl_FragColor = vec4( clamp( c, 0.0, 1.0 ), src.a );
    }`
};

function initPost() {
  const w = window.innerWidth, h = window.innerHeight;
  composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType
  }));
  composer.addPass(new THREE.RenderPass(scene, camera));
  /* the daylight panel behind the carved ceiling is the one thing in the room
     meant to be brighter than the exposure can carry. The threshold sits just
     under the panel and just over the plaster, so the sun blooms and the
     straps do not; the halo is kept tight for the same reason — a wide radius
     spreads one cell's light into its neighbour's and the whole screen fuses
     into a white sheet with no carving left in it. */
  bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.36, 0.40, 1.35);
  composer.addPass(bloomPass);
  /* tone map and encode before the grade and FXAA: both are only correct on
     display-referred data, and FXAA on linear HDR fringes cyan at edges */
  composer.addPass(new THREE.OutputPass());
  gradePass = new THREE.ShaderPass(GradeShader);
  gradePass.material.uniforms.uVignette.value = TONE.vignette;
  gradePass.material.uniforms.uCool.value = TONE.cool;
  gradePass.material.uniforms.uGrain.value = TONE.grain;
  composer.addPass(gradePass);
  fxaa = new THREE.ShaderPass(THREE.FXAAShader);
  composer.addPass(fxaa);
  applySize();
}

function applySize() {
  const w = window.innerWidth, h = window.innerHeight;
  const fullQ = /[?&]full\b/.test(window.location.search);
  const dprCap = fullQ ? 2 : (window.matchMedia('(pointer: coarse)').matches ? 1.35 : 1.5);
  const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  if (composer) {
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
  }
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (mirror) {
    const vw = Math.max(2, Math.floor(w * dpr / 2));
    const vh = Math.max(2, Math.floor(h * dpr / 2));
    mirror.rtScene.setSize(vw, vh);
    mirror.rtBlur.setSize(vw, vh);
    mirror.blurMat.uniforms.uStep.value.set(2.2 / vw, 2.2 / vh);
  }
  if (fxaa) fxaa.material.uniforms.resolution.value.set(1 / (w * dpr), 1 / (h * dpr));
  if (gradePass) gradePass.material.uniforms.uScreenSize.value.set(w * dpr, h * dpr);
  if (rig) { rig.opts.aspect = w / h; rig.build(); rig.update(); }
  ScrollTrigger && ScrollTrigger.refresh();
}

/* ------------------------------------------------------------- the HQ copy

   The download is struck off the plate, not cropped off the screen. The surface
   is rebuilt from the loaded picture at the file's own resolution, the break is
   held at its rest shape, and an orthographic lens square to the canvas takes
   the artwork's four meshes alone — no frame, no fixture, no wall, no
   perspective, and none of the room's vignette or grain. The renderer, the
   composer and every texture are borrowed for that one frame and handed back
   before the browser composites, so the walk never sees the resize. */

const EXPORT_LAYER = 1;

function setPalette(mats, pal) {
  for (const m of mats) {
    const u = m.uniforms;
    if (u.uTint) u.uTint.value.fromArray(pal.tint);
    if (u.uBleed) u.uBleed.value.fromArray(pal.bleed);
    if (u.uRimA) u.uRimA.value.fromArray(pal.rimA);
    if (u.uRimB) u.uRimB.value.fromArray(pal.rimB);
  }
}

async function exportArtwork(e, hex) {
  if (!e || !e.group || !e._canvas || !composer) return null;
  /* the picture's own resolution is the ceiling worth having: a longer edge
     than the source only interpolates, and a phone's fill budget is half a
     desktop's */
  const srcLong = e.img ? Math.max(e.img.naturalWidth, e.img.naturalHeight) : 1600;
  const L = Math.round(Math.min(lowPerf ? 1600 : 2400, Math.max(1200, srcLong)));
  const W = Math.round(e.w >= e.h ? L : L * e.w / e.h);
  const H = Math.round(e.w >= e.h ? L * e.h / e.w : L);

  const surf = e.img ? fitCanvasToImage(e.img, W, H)
    : A.makePainting(e.kind, W, e.seed, { aspect: e.aspect });
  if (e.img) toneWash(surf, 0.3);
  A.bakePictureLight(surf, { x: 0.5, y: 0.08, radius: 1.0 });
  const mat = e._paintMat.clone();
  mat.map = M.canvasTexture(surf, { anisotropy: renderer.capabilities.getMaxAnisotropy() });
  /* a clone carries none of the original's compiled hooks, so the cut has to be
     patched in again or the copy would hang whole */
  Glitch.patch(mat);

  const meshes = [e._canvas, e._void, e._ghostMesh, e._fringeMesh].filter(Boolean);
  const lights = [];
  scene.traverse(o => { if (o.isLight) lights.push(o); });
  const tinted = [e._ghost, e._fringe].filter(Boolean);
  const keepCol = tinted.map(m => ({
    tint: m.uniforms.uTint && m.uniforms.uTint.value.clone(),
    bleed: m.uniforms.uBleed && m.uniforms.uBleed.value.clone(),
    rimA: m.uniforms.uRimA && m.uniforms.uRimA.value.clone(),
    rimB: m.uniforms.uRimB && m.uniforms.uRimB.value.clone()
  }));
  const keep = {
    mat: e._canvas.material,
    cam: composer.passes[0].camera,
    vig: gradePass.material.uniforms.uVignette.value,
    grain: gradePass.material.uniforms.uGrain.value
  };

  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    composer.passes[0].camera = keep.cam;
    gradePass.material.uniforms.uVignette.value = keep.vig;
    gradePass.material.uniforms.uGrain.value = keep.grain;
    e._canvas.material = keep.mat;
    tinted.forEach((m, i) => {
      const k = keepCol[i], u = m.uniforms;
      if (k.tint) u.uTint.value.copy(k.tint);
      if (k.bleed) u.uBleed.value.copy(k.bleed);
      if (k.rimA) u.uRimA.value.copy(k.rimA);
      if (k.rimB) u.uRimB.value.copy(k.rimB);
    });
    meshes.forEach(o => o.layers.disable(EXPORT_LAYER));
    lights.forEach(o => o.layers.disable(EXPORT_LAYER));
    mat.map.dispose();
    mat.dispose();
    applySize();
  };

  let blob = null;
  try {
    e._canvas.material = mat;
    setPalette(tinted, Glitch.palette(hex));
    Glitch.tick(0, true);
    meshes.forEach(o => o.layers.enable(EXPORT_LAYER));
    lights.forEach(o => o.layers.enable(EXPORT_LAYER));

    const g = e.group;
    g.updateWorldMatrix(true, false);
    const centre = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld);
    const normal = new THREE.Vector3(0, 0, 1)
      .applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()));
    const cam = new THREE.OrthographicCamera(-e.w / 2, e.w / 2, e.h / 2, -e.h / 2, 0.1, 8);
    cam.position.copy(centre).addScaledVector(normal, 3);
    cam.lookAt(centre);
    /* the break is measured in world space, so the copy has to be taken where
       the picture hangs — moving it to a bench would move it out of its own tear */
    cam.layers.set(EXPORT_LAYER);
    cam.updateMatrixWorld(true);

    composer.passes[0].camera = cam;
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    composer.setSize(W, H);
    fxaa.material.uniforms.resolution.value.set(1 / W, 1 / H);
    gradePass.material.uniforms.uScreenSize.value.set(W, H);
    gradePass.material.uniforms.uVignette.value = 0;
    gradePass.material.uniforms.uGrain.value = 0;
    composer.render(0);
    const struck = new Promise(r => renderer.domElement.toBlob(r, 'image/png'));
    restore();
    blob = await struck;
  } catch (err) {
    console.error('artwork export failed', err);
  } finally {
    restore();
  }
  return blob;
}

/* ----------------------------------------------------------------- scroll */

function initScroll() {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.create({
    trigger: dom.track,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate(self) {
      scrollP = self.progress;
      if (!rafId && !isPaused()) syncLoop();
    }
  });
  window.addEventListener('scroll', () => {
    scrollP = clamp(window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight), 0, 1);
    if (!rafId && !isPaused()) syncLoop();
  }, { passive: true });
  const qp = new URLSearchParams(location.search).get('p');
  if (qp !== null) {
    const p = clamp(parseFloat(qp) || 0, 0, 1);
    window.scrollTo(0, p * (document.documentElement.scrollHeight - window.innerHeight));
    scrollP = p;
  } else {
    scrollP = window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }
}

/* ------------------------------------------------------------------- HUD */

/* A cut-corner silhouette: the same polygon carves the label plate and the
   logo square, so a stage's three chamfers and a project's two read as one
   family. `s` is the chamfer in px; a corner named in `cuts` is sliced. */
function cutPath(cuts, s) {
  const c = k => (cuts.indexOf(k) >= 0 ? s : 0);
  const tl = c('tl'), tr = c('tr'), br = c('br'), bl = c('bl');
  return 'polygon(' + tl + 'px 0, calc(100% - ' + tr + 'px) 0, 100% ' + tr + 'px,' +
    ' 100% calc(100% - ' + br + 'px), calc(100% - ' + br + 'px) 100%,' +
    ' ' + bl + 'px 100%, 0 calc(100% - ' + bl + 'px), 0 ' + tl + 'px)';
}

/* The chamfer's own size, shared by the silhouette and the neon wedge so the
   two cannot drift apart. */
const CUT = 30;

/* Each cut corner carries a solid triangle of the work's accent, seated in the
   notch the chamfer removed, so the card keeps its black glass and the corner
   reads as a lit tip rather than a hairline. A wedge is a square clipped to that
   corner's right triangle; which corners exist is per-work. The markup goes on
   #cap .neon, a SIBLING of the glass — as a descendant it would be shaved by the
   plate's own clip-path, and as an ancestor its filter would become a backdrop
   root and kill the blur. */
function lightCorners(cuts) {
  return cuts.map(k => '<i class="c-' + k + '"></i>').join('');
}

function updateCaption() {
  /* The card belongs to the stop, not to the walk: it is set while the camera
     stands at a picture and it occupies the half of the frame the canvas has
     left free, so it alternates edge for edge with the hang. Each picture
     exhibits one work: the card carries the work's lit mark, its name and its
     story; the painting's own credit hangs below the card, outside it. */
  const e = (rig.holding && rig.frameSide) ? rig.focusPainting() : null;
  if (!e) { dom.cap.classList.remove('on'); return; }
  dom.cap.classList.toggle('left', rig.frameSide > 0);
  dom.cap.classList.toggle('right', rig.frameSide < 0);
  if (lastFocus !== e) {
    lastFocus = e;
    const w = e.work, cap = dom.cap;
    const hex = '#' + w.accent.toString(16).padStart(6, '0');
    cap.style.setProperty('--accent', hex);
    cap.style.setProperty('--cut', CUT + 'px');
    /* the same hue carries the chrome outside the card — the progress hairline,
       the veil glow — the way a detail page's accent scopes the whole portfolio
       header. The plate's own --accent stays on `cap`, so a card mid-walk cannot
       inherit from another. */
    document.documentElement.style.setProperty('--accent', hex);
    /* the frame and the glass take the same silhouette: the clip runs through
       both layers, so the 1px edge survives the chamfer as a lit diagonal */
    const shape = cutPath(w.cuts, CUT);
    cap.querySelector('.plate').style.clipPath = shape;
    cap.querySelector('.sheet').style.clipPath = shape;
    cap.querySelector('.neon').innerHTML = lightCorners(w.cuts);
    cap.querySelector('.logo').style.clipPath = cutPath(w.cuts, 13);
    cap.querySelector('.logo').classList.toggle('flat', !!w.flat);
    const img = cap.querySelector('.logo img');
    img.src = w.logo;
    img.alt = w.name + ' logo';
    cap.querySelector('h1').textContent = w.name;
    cap.querySelector('p').textContent = w.desc;
    const tEl = cap.querySelector('.t');
    let isFr = false;
    try { isFr = localStorage.getItem('lordu.lang') === 'fr'; } catch (err) {}
    const modTxt = isFr ? (e.modFr || e.mod || '') : (e.mod || '');
    tEl.textContent = '';
    const line1 = document.createElement('span');
    line1.className = 't-credit';
    line1.textContent = 'No. ' + String(paintings.indexOf(e) + 1).padStart(2, '0') +
      ' · ' + e.title + ' · ' + e.artist + ' · ' + e.year;
    tEl.appendChild(line1);
    if (modTxt) {
      const line2 = document.createElement('span');
      line2.className = 't-mod';
      line2.textContent = modTxt;
      tEl.appendChild(line2);
    }
    /* the framed output label, the dossier and the colour menu are the HUD's
       business — it reads the same entry, and works.js holds its copy */
    if (window.MuseumHud) window.MuseumHud.onFocus(e);
  }
  dom.cap.classList.add('on');
}

function updateSpots(dt) {
  const f = rig.focusPainting();
  for (const s of spots) {
    const p = (f && f.side === s.side) ? f : null;
    const z = p ? p.z : -14;
    const want = p ? 1 : 0.16;
    s.weight += (want - s.weight) * (1 - Math.exp(-3.2 * dt));
    s.light.position.set(s.side * (ROOM.halfW - 1.55), 3.85, z + s.side * 0.25);
    s.light.target.position.set(s.side * ROOM.wallX, (p ? p.cy : 2.1) - 0.04, z);
    s.light.target.updateMatrixWorld();
    s.light.intensity = 7.5 * s.weight * (p && p.light != null ? p.light : 1);
  }
}

/* ------------------------------------------------------------------- coda */

const WHITE = new THREE.Color(0xffffff);

/* Each surface lifts from the tone it already carries — the ceiling's warm
   stand-in for the lantern's bounce, the walls' nothing — so at t = 0 the room
   is exactly as hung, and each ends on the gain it is given. The climb runs on
   t squared, which keeps the first half of the tilt out of the blowout and
   spends the whiteness on the last of it. */
function setBleach(t) {
  for (const [m, peak] of codaMats) {
    /* plaster is a lit surface, so the lift rides its emissive; the lantern
       plates are unlit, and the only knob they have is their own colour */
    const lit = !!m.emissive;
    const tone = lit ? m.emissive : m.color;
    const u = m.userData.lift || (m.userData.lift =
      { from: tone.clone(), base: m.emissiveIntensity });
    tone.copy(u.from).lerp(WHITE, t);
    if (lit) m.emissiveIntensity = u.base + (peak - u.base) * t * t;
    else tone.multiplyScalar(1 + (peak - 1) * t);
  }
  /* the frame opens as the field goes white: a dark vignette over a plain of
     plaster is a hole. The plate turns over to ink at the same crossing. */
  gradePass.material.uniforms.uVignette.value = TONE.vignette * (1 - t * 0.75);
  document.body.classList.toggle('bleached', t > 0.55);
}

function updateCoda() {
  /* the coda is the tail of the track: the two moves onto the final hold. The
     lift itself is read off the lens's elevation, not off scroll, so the field
     is exactly as white as the ceiling is high — and a picture beat's couple of
     degrees of pitch costs a rounding error. */
  const t = codaMats.length && rig.segment >= rig.N - 3
    ? CR.smooth(clamp(rig.pitchDeg / 90, 0, 1)) : 0;
  if (Math.abs(t - codaT) < 0.002) return;
  codaT = t;
  setBleach(t);
}

let lastPct = -1, lastBar = '', lastTitleOn = null, lastEndOn = null, lastVeil = '';

function updateHud() {
  const pct = Math.round(scrollP * 100);
  if (pct !== lastPct) {
    lastPct = pct;
    dom.prog.textContent = pct + '% walked';
  }
  const bar = (scrollP * 100).toFixed(1) + '%';
  if (bar !== lastBar) {
    lastBar = bar;
    dom.bar.firstElementChild.style.width = bar;
  }
  const titleOn = scrollP < 0.012;
  if (titleOn !== lastTitleOn) {
    lastTitleOn = titleOn;
    dom.title.style.opacity = titleOn ? 1 : 0;
    dom.title.classList.toggle('live', titleOn);
  }
  const endOn = scrollP > 0.986;
  if (endOn !== lastEndOn) {
    lastEndOn = endOn;
    dom.end.style.opacity = endOn ? 1 : 0;
    dom.end.classList.toggle('live', endOn);
  }
  /* the scrim is what keeps the plate legible on a dark room; the coda lifts it
     as the same beat bleaches the plaster to white */
  const veil = scrollP > 0.92
    ? ((scrollP - 0.92) / 0.08 * 0.5 * (1 - codaT)).toFixed(3) : '0';
  if (veil !== lastVeil) {
    lastVeil = veil;
    dom.veil.style.opacity = veil;
  }
}

/* ------------------------------------------------------------------ loop */

function isPaused() {
  return document.hidden || !!(window.MuseumHud && window.MuseumHud.detailOpen);
}

function syncLoop() {
  if (isPaused()) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  } else if (!rafId && renderer && rig) {
    clock.getDelta();
    rafId = requestAnimationFrame(loop);
  }
}

function loop() {
  rafId = 0;
  if (isPaused()) return;
  try {
    const dt = Math.min(0.05, clock.getDelta());
    rig.tick(dt, scrollP);
    updateCoda();
    updateSpots(dt);
    updateCaption();
    gradePass.material.uniforms.uTime.value = (performance.now() * 0.001) % 97;
    /* The break re-cuts on one steady beat, all seven of them at the same
       instant: no idle stretch and no frenzy, just a constant corruption rate. */
    Glitch.tick(performance.now() * 0.001, stillFrames);
    const camMoving = Math.abs(scrollP - rig.smoothP) > 1e-4 || frames < 12;
    if (mirror && (frames === 0 || (camMoving ? (frames % mirrorMoveStride === 1) : (frames % mirrorIdleStride === 1)))) renderMirrorPass();
    composer.render(dt);
    /* the download control rides under the picture itself, so it is placed from
       the lens that just drew the frame */
    if (window.MuseumHud) window.MuseumHud.placeArtDl();
    updateHud();
    frames++;

    /* Preserve floor reflection permanently; only relax its refresh stride on
       slower GPUs instead of disabling the overlay after a few seconds. */
    if (mirror && frames > 60 && frames < 400) {
      slowAcc += dt; slowN++;
      if (slowN >= 60) {
        if (slowAcc / slowN > 0.042) {
          mirrorMoveStride = Math.min(6, mirrorMoveStride + 2);
          mirrorIdleStride = Math.min(36, mirrorIdleStride + 12);
        }
        slowAcc = slowN = 0;
      }
    }
  } catch (err) {
    console.error('Museum loop error:', err);
  } finally {
    if (!isPaused() && !rafId) rafId = requestAnimationFrame(loop);
  }
}

/* ------------------------------------------------------------------ boot */

async function boot() {
  if (location.protocol === 'file:') {
    fatal('Please serve this folder over HTTP — e.g. open a terminal in it and run:  python -m http.server 8080 — then visit http://localhost:8080');
    return;
  }
  await nextFrame();
  if (!initRenderer()) return;
  initScene();
  loadStep('Quarrying the marble');
  await nextFrame();
  const mats = M.buildMaterials(renderer, A.mulberry32(4));
  initLights();
  loadStep('Raising the galleries');
  await nextFrame();
  await buildRoom(mats);
  buildFloor(mats);
  await placePaintings(mats);
  loadStep('Setting the lights');
  await nextFrame();
  rig = new CR.CameraRig(camera, CR.defaultKeys(), paintings, { damping: 7.5 });
  initPost();
  initScroll();
  rig.smoothP = scrollP;
  rig.update();
  try {
    if (mirror) renderMirrorPass();
    updateSpots(0.016);
    updateCaption();
    composer.render(0.016);
    updateHud();
  } catch (e) {
    console.error('Initial museum render error:', e);
  }
  dom.load.classList.add('gone');
  if (window.MuseumHud) window.MuseumHud.booted();
  let rzTmr = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rzTmr);
    rzTmr = setTimeout(applySize, 120);
  }, { passive: true });
  document.addEventListener('visibilitychange', syncLoop);
  window.addEventListener('focus', syncLoop, { passive: true });
  window.addEventListener('pageshow', syncLoop, { passive: true });
  syncLoop();
}

boot().catch(err => {
  console.error(err);
  fatal('Could not build the gallery: ' + err.message);
});

window.MuseumApp = {
  get state() { return { scrollP, rig, paintings, camera, scene, renderer, mirror }; },
  exportArtwork,
  syncLoop,
  jumpTo(p) {
    scrollP = clamp(p, 0, 1);
    rig.smoothP = scrollP;
    if (!rafId && !isPaused()) syncLoop();
  }
};

})();
