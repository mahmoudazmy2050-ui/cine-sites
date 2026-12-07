/* ============================================================
   طالع — TALEH : film + sections
   ============================================================ */
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.6 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const menuBtn = document.getElementById('menuBtn');
const menuPanel = document.getElementById('menuPanel');
function closeMenu() {
  menuPanel.classList.remove('is-open');
  menuPanel.hidden = true;
  menuBtn.setAttribute('aria-expanded', 'false');
}
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    lenis.scrollTo(el, { offset: -10, duration: 1.4 });
  });
});
menuBtn.addEventListener('click', () => {
  if (menuBtn.getAttribute('aria-expanded') === 'true') return closeMenu();
  menuPanel.hidden = false;
  requestAnimationFrame(() => menuPanel.classList.add('is-open'));
  menuBtn.setAttribute('aria-expanded', 'true');
});

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const track = (seg, u) => clamp01((u - seg[0]) / (seg[1] - seg[0]));

/* ============================================================
   THE FILM
   ============================================================ */
const canvas = document.getElementById('stage');
let film = null;

function glowTexture(inner, outer) {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.26, outer);
  grd.addColorStop(0.62, 'rgba(240,150,60,.10)');
  grd.addColorStop(1, 'rgba(240,150,60,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function ribTexture() {
  const w = 512, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#131c2e';
  g.fillRect(0, 0, w, h);
  const ribs = 8;
  const step = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * step;
    const grad = g.createLinearGradient(x, 0, x + step, 0);
    grad.addColorStop(0.00, '#0b1220');
    grad.addColorStop(0.16, '#1b2740');
    grad.addColorStop(0.30, '#2b3a58');
    grad.addColorStop(0.42, '#161f33');
    grad.addColorStop(0.72, '#0d1524');
    grad.addColorStop(1.00, '#070c16');
    g.fillStyle = grad;
    g.fillRect(x, 0, step, h);
    g.fillStyle = 'rgba(255,214,164,0.10)';
    g.fillRect(x + step * 0.30, 0, 1.6, h);
  }
  // fine horizontal seams
  g.fillStyle = 'rgba(0,0,0,0.35)';
  for (let y = 0; y < h; y += h / 4) g.fillRect(0, y, w, 1.5);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 5);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function initFilm() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x05070f, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070f, 0.012);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
  camera.position.set(0, 1.35, 10.5);
  let camY = 1.35, lookY = 2.5;

  /* ---------- stars ---------- */
  const starCount = 2600;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const sSize = new Float32Array(starCount);
  const warm = new THREE.Color(0xffd9a8);
  const cool = new THREE.Color(0xbcd0ff);
  const white = new THREE.Color(0xf2f6ff);
  for (let i = 0; i < starCount; i++) {
    const r = 60 + Math.random() * 90;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    sPos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
    sPos[i * 3 + 1] = Math.cos(ph) * r * 0.62 + 8;
    sPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
    const k = Math.random();
    const c = k > 0.86 ? warm : k > 0.6 ? cool : white;
    const dim = 0.45 + Math.random() * 0.55;
    sCol[i * 3] = c.r * dim;
    sCol[i * 3 + 1] = c.g * dim;
    sCol[i * 3 + 2] = c.b * dim;
    sSize[i] = 0.5 + Math.random() * 1.5;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  const starMat = new THREE.PointsMaterial({
    size: 0.62, sizeAttenuation: true, vertexColors: true,
    transparent: true, opacity: 0.95, depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* ---------- sun ---------- */
  const sun = new THREE.Group();
  const glowFar = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshBasicMaterial({
      map: glowTexture('rgba(255,226,178,.55)', 'rgba(240,166,60,.16)'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  const glowNear = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({
      map: glowTexture('rgba(255,244,220,1)', 'rgba(255,190,110,.55)'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  glowNear.position.z = 0.02;
  const core = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({
      map: glowTexture('rgba(255,248,230,.62)', 'rgba(255,224,172,.30)'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  core.position.z = 0.03;
  core.visible = false;
  sun.add(glowFar, glowNear, core);
  sun.position.set(0, 2.35, -9.5);
  sun.scale.setScalar(1.5);
  scene.add(sun);

  /* ---------- ground ---------- */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 220),
    new THREE.MeshBasicMaterial({ color: 0x05070f })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  scene.add(ground);

  /* ---------- roof ---------- */
  const roof = new THREE.Group();
  roof.scale.setScalar(1.45);
  roof.position.y = -0.45;
  scene.add(roof);

  const A = 0.30;
  const L = 4.6;
  const EAVE = -0.30;
  const half = L * 0.5;
  const DECK = 0.30;
  const ribMap = ribTexture();
  ribMap.wrapS = ribMap.wrapT = THREE.RepeatWrapping;
  ribMap.repeat.set(0.95, 0.28);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: ribMap, bumpMap: ribMap, bumpScale: 0.02, roughness: 0.52, metalness: 0.35 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0x243149, roughness: 0.42, metalness: 0.35 });
  const soffitMat = new THREE.MeshStandardMaterial({ color: 0x05070d, roughness: 1, metalness: 0 });

  const ridgeY = EAVE + L * Math.sin(A);
  const eaves = [];
  for (const sgn of [-1, 1]) {
    const cx = sgn * half * Math.cos(A);
    const cy = EAVE + half * Math.sin(A);

    // one slope, modelled as a prism with a vertical gable end at x = 0: the two
    // prisms share that plane, so the peak is a single line with no crossing
    const slope = new THREE.Shape();
    slope.moveTo(0, ridgeY);
    slope.lineTo(sgn * L * Math.cos(A), EAVE);
    slope.lineTo(sgn * L * Math.cos(A), EAVE - DECK / Math.cos(A));
    slope.lineTo(0, ridgeY - DECK / Math.cos(A));
    slope.closePath();
    const deck = new THREE.Mesh(new THREE.ExtrudeGeometry(slope, { depth: 3.6, bevelEnabled: false }), deckMat);
    deck.position.z = -1.4;
    deck.position.y = DECK / 2 / Math.cos(A);
    roof.add(deck);

    // fascia: the vertical board closing the eave edge
    const eaveX = sgn * L * Math.cos(A);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.46, 3.62), fasciaMat);
    fascia.position.set(eaveX, EAVE - 0.04, 0.4);
    roof.add(fascia);

    eaves.push(new THREE.Vector3(eaveX, EAVE + 0.02, 2.28));
  }


  // ridge cap: a low, flat cover along the peak


  // warm rake lines along the gable edges
  for (const sgn of [-1, 1]) {
    const rakeGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(sgn * L * Math.cos(A), EAVE + 0.155, 2.16),
      new THREE.Vector3(0, ridgeY + 0.155, 2.16),
    ]);
    const rake = new THREE.Line(rakeGeo, new THREE.LineBasicMaterial({ color: 0xffb871, transparent: true, opacity: 0.85 }));
    roof.add(rake);
  }

  const ridgeGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, ridgeY + 0.22, -1.4),
    new THREE.Vector3(0, ridgeY + 0.22, 2.16),
  ]);
  const ridge = new THREE.Line(ridgeGeo, new THREE.LineBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.55 }));
  ridgeGeo.setDrawRange(0, 0);
  roof.add(ridge);

  /* eave highlight lines */
  const eaveGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-L * Math.cos(A), EAVE + 0.165, 2.26),
    new THREE.Vector3(0, EAVE + 0.165, 2.26),
    new THREE.Vector3(L * Math.cos(A), EAVE + 0.165, 2.26),
  ]);
  const eaveLine = new THREE.Line(eaveGeo, new THREE.LineBasicMaterial({ color: 0xffb871, transparent: true, opacity: 0.0 }));
  roof.add(eaveLine);

  /* ---------- panels ---------- */
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x16203a, roughness: 0.18, metalness: 0.62,
    emissive: 0x243354, emissiveIntensity: 0.28,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x33405e, roughness: 0.38, metalness: 0.7 });
  const panels = [];
  // an array of panels laid flush on the sun-facing slope
  const COLS = 4, ROWS = 2;
  const PW = 1.02, PD = 1.62, GAP = 0.10;
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const g = new THREE.Group();
      const glass = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.055, PD), panelMat);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.07, 0.035, PD + 0.07), frameMat);
      frame.position.y = -0.022;
      g.add(frame, glass);
      const d = 1.15 + c * (PW + GAP);
      const z = -0.62 + r * (PD + 0.12);
      g.position.set(d * Math.cos(A), ridgeY - d * Math.sin(A) + 0.162, z);
      g.rotation.z = -A;
      g.scale.setScalar(0.62);
      roof.add(g);
      panels.push(g);
    }
  }

  /* ---------- lights ---------- */
  scene.add(new THREE.AmbientLight(0xb9b0a4, 0.34));
  // sky/ground bounce: keeps every upward and camera-facing surface in the same
  // light, so the two slopes read as one roof instead of two materials
  scene.add(new THREE.HemisphereLight(0x4a4a52, 0x1a1208, 0.50));
  const sunLight = new THREE.DirectionalLight(0xffcf94, 2.0);
  sunLight.position.set(1.5, 1.2, 4);
  scene.add(sunLight);
  // front-left fill: lights the slope the sun does not reach and every vertical
  // face that points at the camera, which is what went navy before
  const fillLight = new THREE.DirectionalLight(0xd8c6ab, 0.62);
  fillLight.position.set(0, 2.2, 8);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xffc08a, 0.55);
  rimLight.position.set(0, 3.4, -6);
  scene.add(rimLight);

  /* ---------- resize ---------- */
  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 54 : 38;
    camera.updateProjectionMatrix();
    const port = w / h < 1;
    roof.scale.set(port ? 1.62 : 1.45, port ? 1.62 : 1.45, port ? 2.9 : 1.45);
    roof.position.z = port ? 1.5 : 0;
    roof.position.y = port ? -0.55 : -0.45;
    camY = port ? 2.7 : 1.35;
    lookY = port ? 1.7 : 2.5;
  }
  addEventListener('resize', resize);
  resize();

  /* ---------- scroll state ---------- */
  const state = { p: 0, target: 0 };

  function apply(p) {
    // 01 sun rise
    const rise = track([0.0, 0.34], p);
    sun.position.y = 0.55 + rise * 1.15;
    sun.position.x = 0;
    sun.scale.setScalar(0.9 + rise * 0.22);
    glowFar.material.opacity = 0.75 + rise * 0.25;
    glowNear.material.opacity = 0.55 + rise * 0.15;
    starMat.opacity = 0.95 - rise * 0.22;

    // 02 ridge draws
    const draw = track([0.20, 0.50], p);
    ridgeGeo.setDrawRange(0, draw > 0 ? 2 : 0);
    ridge.material.opacity = draw * 0.73;
    eaveLine.material.opacity = 0.10 + draw * 0.45;

    // 03 panels
    panels.forEach((g, i) => {
      const t = track([0.46 + i * 0.045, 0.60 + i * 0.045], p);
      g.scale.setScalar(0.001 + t * 0.999);
    });

    // 04 camera
    camera.position.z = 10.5 - track([0.0, 0.55], p) * 1.7 + track([0.75, 1.0], p) * 1.2;
    camera.position.y = camY + track([0.0, 0.5], p) * 0.25;
    camera.position.x = 0;
    camera.lookAt(0, lookY + track([0.0, 0.6], p) * 0.2, 0);

    sunLight.position.set(sun.position.x, sun.position.y + 0.4, 4);
    sunLight.intensity = 1.4 + rise * 1.6;
  }

  function frame() {
    state.p += (state.target - state.p) * 0.09;
    apply(state.p);
    stars.rotation.y += 0.00006;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  apply(0);
  frame();

  return {
    setProgress(v) { state.target = clamp01(v); },
    snap(v) { state.target = state.p = clamp01(v); apply(state.p); },
  };
}

/* ============================================================
   UI BINDING
   ============================================================ */
const filmSection = document.getElementById('film');
const filmBar = document.getElementById('filmBar');
const stageLabel = document.getElementById('stageLabel');
const stageNum = document.getElementById('stageNum');
const filmScroll = document.getElementById('filmScroll');
const navCount = document.getElementById('navCount');
const STAGES = ['الشمس', 'السطح', 'الألواح', 'الأفق'];
const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);

function updateFilmUI(p) {
  filmBar.style.width = (p * 100).toFixed(1) + '%';
  const stage = Math.min(3, Math.floor(p * 4));
  stageLabel.textContent = STAGES[stage];
  stageNum.textContent = `${ar(stage + 1)} / ${ar(4)}`;
  navCount.textContent = p < 0.02 ? '٠٠' : ar(Math.round(p * 100));
}

ScrollTrigger.create({
  trigger: filmSection, start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: (self) => { film.setProgress(self.progress); updateFilmUI(self.progress); },
});
ScrollTrigger.create({
  trigger: filmSection, start: 'top top-=60',
  onEnter: () => { filmScroll.style.opacity = '0'; },
  onLeaveBack: () => { filmScroll.style.opacity = '1'; },
});
ScrollTrigger.create({
  trigger: 'body', start: 'top -60',
  onUpdate: (self) => document.getElementById('nav').classList.toggle('is-solid', self.scroll() > 60),
});

/* ---------- slow line reveal ---------- */
const sWords = [...document.querySelectorAll('#slowLine .w')];
ScrollTrigger.create({
  trigger: '#roof', start: 'top 80%', end: 'bottom 55%', scrub: true,
  onUpdate: (self) => {
    const n = Math.floor(self.progress * sWords.length * 1.3);
    sWords.forEach((w, i) => w.classList.toggle('on', i < n));
  },
  onLeave: () => sWords.forEach((w) => w.classList.add('on')),
  onLeaveBack: () => sWords.forEach((w) => w.classList.remove('on')),
});

/* ---------- boot ---------- */
const fontsReady = document.fonts && document.fonts.ready
  ? document.fonts.ready
  : Promise.resolve();

fontsReady.then(() => {
  film = initFilm();
  updateFilmUI(0);
  ScrollTrigger.refresh();
});
