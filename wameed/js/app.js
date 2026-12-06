/* ============================================================
   واميض — WAMEED
   film + configurator + sections
   ============================================================ */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

gsap.registerPlugin(ScrollTrigger);

/* ---------- smooth scroll ---------- */
const lenis = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.6 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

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

/* ---------- menu ---------- */
const menuBtn = document.getElementById('menuBtn');
const menuPanel = document.getElementById('menuPanel');
function closeMenu() {
  menuPanel.classList.remove('is-open');
  menuPanel.hidden = true;
  menuBtn.setAttribute('aria-expanded', 'false');
}
menuBtn.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') === 'true';
  if (open) return closeMenu();
  menuPanel.hidden = false;
  requestAnimationFrame(() => menuPanel.classList.add('is-open'));
  menuBtn.setAttribute('aria-expanded', 'true');
});

/* ---------- arabic numbers ---------- */
const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const arMoney = (n) => ar(Math.round(n).toLocaleString('en-US')).replace(/,/g, '٬');

/* ============================================================
   THE FILM
   ============================================================ */
const canvas = document.getElementById('stage');
let film = null;

function buildGemGeometry(R = 1, tableR = 0.5, crownH = 0.14, pavH = 0.43, seg = 16) {
  const g = new THREE.BufferGeometry();
  const pos = [];
  const girdle = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    girdle.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R));
  }
  const table = [];
  const tseg = 8;
  for (let i = 0; i < tseg; i++) {
    const a = (i / tseg) * Math.PI * 2 + Math.PI / tseg;
    table.push(new THREE.Vector3(Math.cos(a) * tableR * R, crownH, Math.sin(a) * tableR * R));
  }
  const culet = new THREE.Vector3(0, -pavH, 0);
  const push = (a, b, c) => { pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); };

  // table face (fan)
  for (let i = 1; i < tseg - 1; i++) push(table[0], table[i], table[i + 1]);
  // crown: kites + stars between table octagon and girdle ring
  for (let i = 0; i < tseg; i++) {
    const t0 = table[i], t1 = table[(i + 1) % tseg];
    const g0 = girdle[(i * 2) % seg], g1 = girdle[(i * 2 + 1) % seg], g2 = girdle[(i * 2 + 2) % seg];
    push(t0, g1, g0);
    push(t0, t1, g1);
    push(t1, g2, g1);
  }
  // pavilion
  for (let i = 0; i < seg; i++) {
    const g0 = girdle[i], g1 = girdle[(i + 1) % seg];
    push(g0, g1, culet);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function buildRoughGeometry() {
  const geo = new THREE.OctahedronGeometry(1.15, 1);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + Math.sin(v.x * 3.1) * 0.11 + Math.cos(v.y * 2.7) * 0.12 + Math.sin(v.z * 3.9) * 0.09;
    v.multiplyScalar(n);
    v.x *= 1.06; v.y *= 1.12; v.z *= 0.96;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function initFilm() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 4; bgCanvas.height = 256;
  const bgCtx = bgCanvas.getContext('2d');
  const grad = bgCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#241f18');
  grad.addColorStop(0.45, '#12100d');
  grad.addColorStop(1, '#050403');
  bgCtx.fillStyle = grad; bgCtx.fillRect(0, 0, 4, 256);
  const bgTex = new THREE.CanvasTexture(bgCanvas);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;
  scene.fog = new THREE.Fog(0x0a0908, 9, 18);

  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 60);
  camera.position.set(0, 0.1, 6.1);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  // lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const key = new THREE.PointLight(0xfff2dc, 70, 22, 2);
  key.position.set(3.2, 4.2, 3.4);
  scene.add(key);
  const rim = new THREE.PointLight(0x9fc6ff, 42, 22, 2);
  rim.position.set(-3.6, 1.4, -3.2);
  scene.add(rim);
  const fill = new THREE.PointLight(0xffd9a0, 26, 18, 2);
  fill.position.set(-2.2, -2.4, 2.6);
  scene.add(fill);
  const spark = new THREE.PointLight(0xffffff, 90, 12, 2);
  spark.position.set(0.6, 2.6, 2.2);
  scene.add(spark);

  /* ---- materials ---- */
  const diamondMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0.3, roughness: 0.006, transmission: 0.22,
    thickness: 0.9, ior: 2.417, envMapIntensity: 7.0, clearcoat: 1, clearcoatRoughness: 0.0,
    specularIntensity: 1, specularColor: 0xffffff, iridescence: 0.55, iridescenceIOR: 2.1,
    flatShading: true, transparent: true, opacity: 1,
  });
  const roughMat = new THREE.MeshPhysicalMaterial({
    color: 0xdedad0, metalness: 0, roughness: 0.36, transmission: 0.82,
    thickness: 1.8, ior: 2.417, envMapIntensity: 1.5, flatShading: true,
    transparent: true, opacity: 1, iridescence: 0.35, iridescenceIOR: 1.5,
    attenuationColor: new THREE.Color(0xd9c9a8), attenuationDistance: 1.6,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9a24a, metalness: 1, roughness: 0.16, envMapIntensity: 1.6,
    clearcoat: 0.6, clearcoatRoughness: 0.2,
  });
  const velvetMat = new THREE.MeshPhysicalMaterial({ color: 0x14523c, metalness: 0, roughness: 0.95, sheen: 1, sheenColor: 0x2f7a5d, sheenRoughness: 0.6 });
  const creamMat = new THREE.MeshPhysicalMaterial({ color: 0xefe7d7, metalness: 0, roughness: 0.62 });
  const greenMat = new THREE.MeshPhysicalMaterial({ color: 0x14523c, metalness: 0, roughness: 0.5 });

  /* ---- ROUGH ---- */
  const rough = new THREE.Mesh(buildRoughGeometry(), roughMat);
  rough.scale.setScalar(0.6);
  scene.add(rough);

  /* ---- BRILLIANT ---- */
  const gemGeo = buildGemGeometry();
  const brilliant = new THREE.Mesh(gemGeo, diamondMat);
  brilliant.scale.setScalar(0.001);
  scene.add(brilliant);

  /* ---- RING ---- */
  const ring = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.075, 20, 120), goldMat);
  ring.add(band);
  const headY = 0.92;
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.16, 24, 1, true), goldMat);
  basket.position.y = headY;
  ring.add(basket);
  const claws = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const claw = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.03, 0.2, 8), goldMat);
    claw.position.set(Math.cos(a) * 0.19, headY + 0.1, Math.sin(a) * 0.19);
    claw.rotation.z = Math.cos(a) * -0.28;
    claw.rotation.x = Math.sin(a) * 0.28;
    claws.push(claw);
    ring.add(claw);
  }
  const ringStone = new THREE.Mesh(gemGeo, diamondMat.clone());
  ringStone.scale.setScalar(0.2);
  ringStone.position.y = headY + 0.2;
  ring.add(ringStone);
  ring.visible = false;
  scene.add(ring);

  /* ---- LASER ---- */
  const laser = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.008),
    new THREE.MeshBasicMaterial({ color: 0xffcf6a, transparent: true, opacity: 0 })
  );
  scene.add(laser);
  const laserGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.09),
    new THREE.MeshBasicMaterial({ color: 0xc9a24a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scene.add(laserGlow);

  /* ---- SPARKS ---- */
  const sparkCount = 220;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkSeed = [];
  for (let i = 0; i < sparkCount; i++) {
    sparkSeed.push({
      a: Math.random() * Math.PI * 2,
      r: 0.55 + Math.random() * 0.6,
      y: (Math.random() - 0.5) * 1.0,
      s: 0.4 + Math.random() * 1.6,
    });
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
    color: 0xffe3b0, size: 0.022, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  scene.add(sparks);

  /* ---- VELVET BOX ---- */
  const box = new THREE.Group();
  const boxBase = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.46, 1.5), velvetMat);
  boxBase.position.y = -0.25;
  box.add(boxBase);
  const boxInner = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.05, 1.3), creamMat);
  boxInner.position.y = 0.01;
  box.add(boxInner);
  const lid = new THREE.Group();
  const lidShell = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.38, 1.5), velvetMat);
  lidShell.position.set(0, 0.21, 0);
  lid.add(lidShell);
  const lidInner = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.04, 1.3), creamMat);
  lidInner.position.set(0, 0.02, 0);
  lid.add(lidInner);
  lid.position.set(0, 0.02, -0.82);
  box.add(lid);
  box.visible = false;
  scene.add(box);

  /* ---- DRAWER BOX ---- */
  const drawer = new THREE.Group();
  const dShell = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.75, 1.75), creamMat);
  drawer.add(dShell);
  const dBand = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.16, 1.77), greenMat);
  drawer.add(dBand);
  const dSleeve = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.78, 0.28), creamMat);
  dSleeve.position.z = 0.9;
  drawer.add(dSleeve);
  drawer.visible = false;
  scene.add(drawer);

  /* ---- state ---- */
  const S = {
    p: 0,
    mouse: { x: 0, y: 0 },
    t: 0,
  };

  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 700 ? 44 : 33;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  addEventListener('pointermove', (e) => {
    S.mouse.x = (e.clientX / innerWidth - 0.5) * 2;
    S.mouse.y = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const seg = (p, a, b) => clamp01((p - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);

  function applyFilm(p) {
    /* ---------- stage 0-1: ROUGH ---------- */
    const roughOut = seg(p, 0.40, 0.47);
    rough.visible = p < 0.48;
    rough.scale.setScalar(0.6 * (1 - roughOut * 0.6));
    roughMat.opacity = 1 - roughOut;
    roughMat.transmission = 0.82;
    rough.rotation.y = S.t * 0.22 + p * 2.4;
    rough.rotation.x = 0.42 + Math.sin(p * 3) * 0.1;
    rough.rotation.z = 0.18 + Math.cos(p * 2) * 0.08;
    rough.position.y = 0.02 + Math.sin(p * 5) * 0.02;

    /* ---------- stage 1: LASER SCAN ---------- */
    const scan = seg(p, 0.17, 0.34);
    const scanOn = p > 0.16 && p < 0.35;
    const y = 1.35 - scan * 2.7;
    laser.position.set(0, y, 1.25);
    laserGlow.position.set(0, y, 1.24);
    laser.material.opacity = scanOn ? 0.95 : 0;
    laserGlow.material.opacity = scanOn ? 0.5 : 0;
    laser.scale.x = 0.9 + Math.sin(S.t * 4) * 0.02;

    /* ---------- stage 2: CUT ---------- */
    const gemIn = seg(p, 0.40, 0.48);
    const gemOut = seg(p, 0.60, 0.66);
    brilliant.visible = p > 0.39 && p < 0.68;
    brilliant.scale.setScalar(0.001 + ease(gemIn) * 0.56 * (1 - gemOut * 0.15));
    brilliant.rotation.y = S.t * 0.55 + p * 6;
    brilliant.rotation.x = -0.38 + Math.sin(p * 8) * 0.06;
    brilliant.position.set(0, 0.16 + gemOut * 0.5, 0);
    diamondMat.opacity = 1;

    /* sparks burst at the cut moment */
    const burst = seg(p, 0.40, 0.47);
    const burstFade = 1 - seg(p, 0.47, 0.54);
    sparks.material.opacity = burst > 0 && burst < 1 ? 0.9 * burstFade : 0;
    if (burst > 0) {
      const arr = sparkGeo.attributes.position.array;
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeed[i];
        const d = ease(burst) * s.s * 1.5;
        arr[i * 3] = Math.cos(s.a) * (0.4 + d) * s.r;
        arr[i * 3 + 1] = s.y * 0.5 + d * 0.7;
        arr[i * 3 + 2] = Math.sin(s.a) * (0.4 + d) * s.r * 0.6;
      }
      sparkGeo.attributes.position.needsUpdate = true;
    }

    /* ---------- stage 3: SET ---------- */
    const ringIn = seg(p, 0.50, 0.58);
    const ringOn = p > 0.49;
    ring.visible = ringOn;
    ring.position.y = -1.9 + ease(ringIn) * 1.42;
    ring.rotation.x = -0.12;
    ring.rotation.y = -0.3 + Math.sin(p * 6) * 0.1;

    /* claws close */
    const closeT = seg(p, 0.58, 0.63);
    claws.forEach((c, i) => {
      const a = (i / 6) * Math.PI * 2;
      const inward = 1 - closeT * 0.35;
      c.position.set(Math.cos(a) * 0.19 * inward, headY + 0.1 - closeT * 0.02, Math.sin(a) * 0.19 * inward);
    });
    ringStone.rotation.y = S.t * 0.4;

    /* ---------- stage 4: YOURS ---------- */
    const turn = seg(p, 0.62, 0.74);
    ring.rotation.y += turn * Math.PI * 2;
    ring.position.y += turn * 0.35;
    ring.scale.setScalar(0.82 + turn * 0.06);

    /* ---------- stage 5: BOX ---------- */
    const boxIn = seg(p, 0.72, 0.80);
    box.visible = p > 0.71;
    box.position.set(0, -1.35 + ease(boxIn) * 0.72, 0);
    box.rotation.y = -0.35 + seg(p, 0.72, 0.90) * 0.2;

    /* ring descends into the box */
    const drop = seg(p, 0.76, 0.84);
    if (drop > 0) {
      ring.position.y = 1.55 + 0.35 - drop * 1.72;
      ring.scale.setScalar(0.82 + turn * 0.06 - drop * 0.2);
      ring.rotation.x = -0.12 - drop * 0.35;
    }

    /* lid closes */
    const closeLid = seg(p, 0.82, 0.90);
    lid.rotation.x = -closeLid * Math.PI * 0.62;
    lid.position.z = -0.82;

    /* drawer box */
    const drawIn = seg(p, 0.88, 0.97);
    drawer.visible = p > 0.87;
    drawer.position.set(0, -1.4 + ease(drawIn) * 1.15, 0.4 - ease(drawIn) * 0.4);
    drawer.rotation.y = -0.5 + seg(p, 0.88, 1) * 0.85;
    drawer.rotation.x = 0.06;
    if (drawIn > 0.6) box.visible = drawIn < 0.9 ? box.visible : false;

    /* ---------- camera ---------- */
    const cp = p;
    camera.position.z = 6.1 - Math.sin(cp * Math.PI) * 0.8 - cp * 0.6;
    camera.position.y = 0.1 + Math.sin(cp * Math.PI * 2) * 0.16;
    camera.position.x = S.mouse.x * 0.18;
    camera.lookAt(0, 0.06 + Math.sin(cp * Math.PI) * 0.1, 0);
    key.position.x = 3.2 + Math.sin(cp * 4) * 1.2;
    fill.intensity = 26 + Math.sin(cp * 6) * 8;
  }

  function render() {
    S.t += 0.016;
    applyFilm(S.p);
    renderer.render(scene, camera);
  }
  gsap.ticker.add(render);

  return {
    setProgress(p) { S.p = p; },
  };
}

try {
  film = initFilm();
} catch (err) {
  console.warn('webgl unavailable', err);
  canvas.style.display = 'none';
  document.body.classList.add('no-webgl');
}

/* ---------- film scroll driver ---------- */
const filmSection = document.getElementById('film');
const stageLabel = document.getElementById('stageLabel');
const stageIdx = document.getElementById('stageIdx');
const filmBar = document.getElementById('filmBar');
const navCount = document.getElementById('navCount');
const depthOut = document.getElementById('depthOut');
const filmSpec = document.getElementById('filmSpec');
const beats = [...document.querySelectorAll('.beat')];
const STAGE_NAMES = ['الخام', 'المسح', 'القطع', 'التركيب', 'لكِ', 'العلبة'];
const SPECS = [
  ['خام · ٢٫١٤ قيراط', 'بلورة ثمانية الأوجه', 'النوع IIa'],
  ['مسح · ١٫٢ مليون نقطة', 'العمق · 6.520 مم', 'الشوائب · ٣ في السطح'],
  ['قطع · ٥٧ وجهًا', 'المردود · ٤٨٪ من الخام', 'مستدير لامع'],
  ['إطار · ذهب ١٨', '٦ مخالب · يدويًا', 'الإسكندرية'],
  ['حلقة · ١٫٢ قيراط', 'دورة كاملة تحت الضوء', 'لكِ، للأبد'],
  ['علبة · قطيفة خضراء', 'درج ١٢٠٠ جرام', 'يُسلَّم كإرث'],
];
let lastStage = -1;

function updateFilmUI(p) {
  if (film) film.setProgress(p);
  filmBar.style.width = `${p * 100}%`;
  navCount.textContent = ar(String(Math.min(99, Math.round(p * 100))).padStart(2, '0'));
  const stage = Math.min(5, Math.floor(p * 6));
  if (stage !== lastStage) {
    lastStage = stage;
    stageLabel.textContent = STAGE_NAMES[stage];
    stageIdx.innerHTML = `${ar(String(stage + 1).padStart(2, '0'))} <i>/ ${ar('06')}</i>`;
    beats.forEach((b, i) => b.classList.toggle('is-on', i === stage));
    filmSpec.innerHTML = SPECS[stage].map((s) => `<span>${s}</span>`).join('');
  }
  const d = Math.max(0, Math.min(1, (p - 0.17) / 0.17));
  if (depthOut) depthOut.textContent = (d * 6.52).toFixed(3);
}
window.__updateFilmUI = updateFilmUI;

ScrollTrigger.create({
  trigger: filmSection,
  start: 'top top',
  end: 'bottom bottom',
  scrub: true,
  onUpdate: (self) => updateFilmUI(self.progress),
});

/* hide scroll hint */
ScrollTrigger.create({
  trigger: filmSection,
  start: 'top top-=80',
  onEnter: () => document.getElementById('filmScroll').style.opacity = '0',
  onLeaveBack: () => document.getElementById('filmScroll').style.opacity = '1',
});

/* nav solid */
ScrollTrigger.create({
  trigger: 'body',
  start: 'top -60',
  onUpdate: (self) => document.getElementById('nav').classList.toggle('is-solid', self.scroll() > 60),
});

/* ============================================================
   PROMISE — word reveal
   ============================================================ */
const promiseWords = [...document.querySelectorAll('#promiseLine .w')];
promiseWords.forEach((w) => { w.style.transitionDelay = '0ms'; });
ScrollTrigger.create({
  trigger: '#promise',
  start: 'top 72%',
  end: 'bottom 60%',
  scrub: true,
  onUpdate: (self) => {
    const n = Math.floor(self.progress * promiseWords.length * 1.25);
    promiseWords.forEach((w, i) => w.classList.toggle('on', i < n));
  },
});

/* ============================================================
   COLLECTION — sheets
   ============================================================ */
document.querySelectorAll('.piece').forEach((piece) => {
  const hit = piece.querySelector('.piece__hit');
  hit.addEventListener('click', () => {
    const open = piece.classList.contains('is-open');
    document.querySelectorAll('.piece').forEach((p) => {
      p.classList.remove('is-open');
      p.querySelector('.piece__hit').setAttribute('aria-expanded', 'false');
    });
    if (!open) {
      piece.classList.add('is-open');
      hit.setAttribute('aria-expanded', 'true');
    }
  });
});

/* ============================================================
   CONFIGURATOR
   ============================================================ */
const state = { shape: 'round', shapeAdd: 0, metal: 'yellow', metalAdd: 0, carat: 1 };
const METAL_COLORS = { yellow: 0xc9a24a, rose: 0xd9a08c, white: 0xdfe3e6 };
const METAL_NAMES = { yellow: 'ذهب أصفر ١٨', rose: 'ذهب وردي ١٨', white: 'ذهب أبيض ١٨' };
const SHAPE_NAMES = { round: 'مستدير لامع', oval: 'بيضاوي', emerald: 'أميرال' };

const ringCanvas = document.getElementById('ringCanvas');
let ringScene = null;

function initRing() {
  const renderer = new THREE.WebGLRenderer({ canvas: ringCanvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0.55, 3.5);
  camera.lookAt(0, 0.5, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const k = new THREE.PointLight(0xfff0d6, 40, 20, 2); k.position.set(2.4, 3, 2.6); scene.add(k);
  const r = new THREE.PointLight(0xbcd4ff, 22, 20, 2); r.position.set(-2.6, 1, -2); scene.add(r);

  const gold = new THREE.MeshPhysicalMaterial({ color: METAL_COLORS.yellow, metalness: 1, roughness: 0.14, envMapIntensity: 1.8, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const dia = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, thickness: 1.5, ior: 2.417, envMapIntensity: 2.6, flatShading: true, transparent: true });

  const group = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.062, 18, 110), gold);
  group.add(band);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.14, 22, 1, true), gold);
  head.position.y = 0.85;
  group.add(head);
  const clawList = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.026, 0.18, 7), gold);
    c.position.set(Math.cos(a) * 0.16, 0.94, Math.sin(a) * 0.16);
    c.rotation.z = Math.cos(a) * -0.26;
    c.rotation.x = Math.sin(a) * 0.26;
    group.add(c);
    clawList.push(c);
  }

  let stone = new THREE.Mesh(buildGemGeometry(), dia);
  stone.scale.setScalar(0.2);
  stone.position.y = 1.0;
  group.add(stone);

  group.position.y = -0.35;
  scene.add(group);

  function resize() {
    const w = ringCanvas.clientWidth || 400;
    const h = ringCanvas.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  /* drag to turn */
  let dragging = false, lastX = 0, vel = 0.006, rotY = 0.4;
  ringCanvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; ringCanvas.setPointerCapture(e.pointerId); });
  ringCanvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    rotY += dx * 0.012;
    vel = dx * 0.0012;
  });
  ringCanvas.addEventListener('pointerup', () => { dragging = false; });
  ringCanvas.addEventListener('pointercancel', () => { dragging = false; });

  const api = {
    setMetal(name) { gold.color.setHex(METAL_COLORS[name]); },
    setShape(shape) {
      group.remove(stone);
      stone.geometry.dispose();
      const geo = buildGemGeometry(
        shape === 'oval' ? 0.9 : 1,
        shape === 'emerald' ? 0.62 : 0.53,
        shape === 'emerald' ? 0.14 : 0.17,
        shape === 'emerald' ? 0.36 : 0.44,
        shape === 'emerald' ? 8 : 16
      );
      stone = new THREE.Mesh(geo, dia);
      if (shape === 'oval') stone.scale.set(0.22, 0.2, 0.26);
      else if (shape === 'emerald') stone.scale.set(0.24, 0.18, 0.18);
      else stone.scale.setScalar(0.2);
      stone.position.y = 1.0;
      group.add(stone);
    },
    setCarat(c) {
      const s = 0.16 + (c - 0.5) * 0.075;
      stone.scale.setScalar(s);
      stone.position.y = 0.98 + (c - 0.5) * 0.03;
    },
  };

  function loop() {
    rotY += vel;
    vel *= 0.96;
    if (!dragging) rotY += 0.0022;
    group.rotation.y = rotY;
    stone.rotation.y = rotY * 0.4;
    renderer.render(scene, camera);
  }
  gsap.ticker.add(loop);
  return api;
}

try { ringScene = initRing(); } catch (e) { console.warn('ring webgl failed', e); }

function priceNow() {
  const base = 72000 * (state.carat <= 0.5 ? 1 : Math.pow(state.carat / 0.5, 1.62));
  return base + state.shapeAdd + state.metalAdd;
}
function renderPrice() {
  document.getElementById('total').textContent = `${arMoney(priceNow())} ج.م`;
  document.getElementById('shapeName').textContent = SHAPE_NAMES[state.shape];
  document.getElementById('metalName').textContent = METAL_NAMES[state.metal];
  document.getElementById('caratOut').textContent = state.carat.toFixed(2);
}

document.querySelectorAll('[data-group="shape"] .tile').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('[data-group="shape"] .tile').forEach((x) => x.classList.remove('is-on'));
    b.classList.add('is-on');
    state.shape = b.dataset.val;
    state.shapeAdd = +b.dataset.add;
    ringScene && ringScene.setShape(state.shape);
    renderPrice();
  });
});
document.querySelectorAll('[data-group="metal"] .sw').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('[data-group="metal"] .sw').forEach((x) => x.classList.remove('is-on'));
    b.classList.add('is-on');
    state.metal = b.dataset.val;
    state.metalAdd = +b.dataset.add;
    ringScene && ringScene.setMetal(state.metal);
    renderPrice();
  });
});
const caratInput = document.getElementById('carat');
caratInput.addEventListener('input', () => {
  state.carat = +caratInput.value;
  ringScene && ringScene.setCarat(state.carat);
  renderPrice();
});
renderPrice();

/* ============================================================
   CRAFT — sticky stats
   ============================================================ */
const craftNum = document.getElementById('craftNum');
const craftUnit = document.getElementById('craftUnit');
const craftStepLabel = document.getElementById('craftStepLabel');
const craftBars = [...document.querySelectorAll('#craftSteps i')];
document.querySelectorAll('.ccard').forEach((card, i) => {
  ScrollTrigger.create({
    trigger: card,
    start: 'top 62%',
    end: 'bottom 38%',
    onToggle: (self) => {
      if (!self.isActive) return;
      craftNum.textContent = card.dataset.num;
      craftUnit.textContent = card.dataset.unit;
      craftStepLabel.textContent = card.dataset.step;
      craftBars.forEach((b, j) => b.classList.toggle('on', j <= i));
    },
  });
});

/* ============================================================
   VOICES
   ============================================================ */
const vcards = [...document.querySelectorAll('.vcard')];
let vIndex = 0;
function showVoice(i) {
  vIndex = (i + vcards.length) % vcards.length;
  vcards.forEach((c, j) => c.classList.toggle('is-on', j === vIndex));
  document.getElementById('voiceIdx').innerHTML = `${ar(String(vIndex + 1).padStart(2, '0'))} <i>/ ${ar(String(vcards.length).padStart(2, '0'))}</i>`;
}
showVoice(0);
document.getElementById('voiceNext').addEventListener('click', () => showVoice(vIndex + 1));
document.getElementById('voicePrev').addEventListener('click', () => showVoice(vIndex - 1));

/* ============================================================
   REVEALS
   ============================================================ */
gsap.utils.toArray('.h2, .sec-head__note, .ccard, .piece, .design__panel > *, .vcard, .foot__info').forEach((el) => {
  gsap.from(el, {
    y: 26, opacity: 0, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 88%', once: true },
  });
});





/* refresh after fonts */
if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
