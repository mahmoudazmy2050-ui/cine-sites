/* ============================================================
   راسخ — RASEKH
   film + configurator + sections
   ============================================================ */
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

/* ---------- smooth scroll ---------- */
const lenis = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.6 });
window.__lenis = lenis;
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
const arNum = (n) => ar(Math.round(n).toLocaleString('en-US')).replace(/,/g, '٬');

/* ============================================================
   THE FILM
   ============================================================ */
const canvas = document.getElementById('stage');
let film = null;

const W = 2.05;         // tower footprint
const FH = 0.24;        // floor height
const FLOORS = 88;
const PIT = 1.6;

function initFilm() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const PAPER = new THREE.Color(0xf2f1ef);
  const NIGHT = new THREE.Color(0x0a1220);
  const GROUND_DAY = new THREE.Color(0xe9e7e2);
  const GROUND_NIGHT = new THREE.Color(0x111a26);
  const BLOCK_DAY = new THREE.Color(0xd3cfc8);
  const BLOCK_NIGHT = new THREE.Color(0x18202c);
  scene.background = PAPER.clone();
  scene.fog = new THREE.Fog(PAPER.clone(), 45, 165);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xffffff, 0xdedbd5, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.3);
  sun.position.set(9, 15, 7);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfe8f2, 0.7);
  fill.position.set(-8, 6, -6);
  scene.add(fill);
  const night = new THREE.DirectionalLight(0x36527a, 0);
  night.position.set(-6, 10, 8);
  scene.add(night);

  /* ---------- ground + grids ---------- */
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xe9e7e2, roughness: 0.95, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.002;
  scene.add(ground);

  const gridFar = new THREE.GridHelper(160, 80, 0xc7c4be, 0xd6d3cd);
  gridFar.position.y = 0.004;
  gridFar.material.opacity = 0.7;
  gridFar.material.transparent = true;
  scene.add(gridFar);

  const gridNear = new THREE.GridHelper(26, 52, 0x9fb3c4, 0xb7c6d4);
  gridNear.position.y = 0.006;
  gridNear.material.opacity = 0.85;
  gridNear.material.transparent = true;
  scene.add(gridNear);

  /* ---------- ghost wireframe tower ---------- */
  const ghostPts = [];
  const gw = W / 2;
  const ghostTop = 7.5;
  for (let f = 0; f <= 36; f++) {
    const y = (f / 36) * ghostTop;
    ghostPts.push(-gw, y, -gw, gw, y, -gw, gw, y, -gw, gw, y, gw, gw, y, gw, -gw, y, gw, -gw, y, gw, -gw, y, -gw);
  }
  for (const sx of [-gw, gw]) for (const sz of [-gw, gw]) ghostPts.push(sx, 0, sz, sx, ghostTop, sz);
  const ghostGeo = new THREE.BufferGeometry();
  ghostGeo.setAttribute('position', new THREE.Float32BufferAttribute(ghostPts, 3));
  const ghostMat = new THREE.LineBasicMaterial({ color: 0x6f8598, transparent: true, opacity: 0.5 });
  const ghost = new THREE.LineSegments(ghostGeo, ghostMat);
  scene.add(ghost);

  /* ---------- pit ---------- */
  const pitGroup = new THREE.Group();
  const pitMat = new THREE.MeshStandardMaterial({ color: 0x8a857d, roughness: 1, side: THREE.BackSide });
  const pitBox = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6, PIT, W + 1.6), pitMat);
  pitBox.position.y = -PIT / 2;
  pitGroup.add(pitBox);
  const raft = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.9, 0.14, W + 0.9),
    new THREE.MeshStandardMaterial({ color: 0xcfcbc4, roughness: 0.9 })
  );
  raft.position.y = -PIT + 0.07;
  pitGroup.add(raft);
  const ramp = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.05, 2.4),
    new THREE.MeshStandardMaterial({ color: 0xb8b3ab, roughness: 1 })
  );
  ramp.rotation.x = Math.PI / 6;
  ramp.position.set(0, -PIT / 2 + 0.15, 1.9);
  pitGroup.add(ramp);
  pitGroup.scale.y = 0.001;
  pitGroup.visible = false;
  scene.add(pitGroup);

  /* ---------- slabs ---------- */
  const slabGeo = new THREE.BoxGeometry(W, 0.2, W);
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cd, roughness: 0.85, metalness: 0.02 });
  const slabs = new THREE.InstancedMesh(slabGeo, slabMat, FLOORS);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < FLOORS; i++) {
    m4.makeTranslation(0, i * FH + FH, 0);
    slabs.setMatrixAt(i, m4);
  }
  slabs.instanceMatrix.needsUpdate = true;
  slabs.count = 0;
  scene.add(slabs);

  /* ---------- core ---------- */
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xb3ada4, roughness: 0.9 });
  const core = new THREE.Mesh(new THREE.BoxGeometry(W * 0.46, 1, W * 0.46), coreMat);
  core.position.y = 0.5;
  scene.add(core);

  /* ---------- glass panels ---------- */
  const PER_SIDE = 3;
  const panelGeo = new THREE.BoxGeometry(0.02, FH * 0.62, W / PER_SIDE * 0.92);
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x9fc0d8, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.72,
  });
  const panelCount = FLOORS * PER_SIDE * 4;
  const panels = new THREE.InstancedMesh(panelGeo, panelMat, panelCount);
  const pm = new THREE.Matrix4();
  const pq = new THREE.Quaternion();
  const pv = new THREE.Vector3();
  const ps = new THREE.Vector3(1, 1, 1);
  let pi = 0;
  for (let f = 0; f < FLOORS; f++) {
    const y = f * FH + FH;
    for (let s = 0; s < 4; s++) {
      for (let k = 0; k < PER_SIDE; k++) {
        const off = (k - (PER_SIDE - 1) / 2) * (W / PER_SIDE);
        let x = 0, z = 0, rot = 0;
        if (s === 0) { x = W / 2 + 0.01; z = off; rot = Math.PI / 2; }
        if (s === 1) { x = -W / 2 - 0.01; z = off; rot = Math.PI / 2; }
        if (s === 2) { z = W / 2 + 0.01; x = off; rot = 0; }
        if (s === 3) { z = -W / 2 - 0.01; x = off; rot = 0; }
        pv.set(x, y, z);
        pq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
        pm.compose(pv, pq, ps);
        panels.setMatrixAt(pi++, pm);
      }
    }
  }
  panels.instanceMatrix.needsUpdate = true;
  panels.count = 0;
  scene.add(panels);

  /* ---------- lit windows (night) ---------- */
  const winGeo = new THREE.BoxGeometry(0.03, FH * 0.46, 0.2);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe3b8, toneMapped: false });
  const winCount = FLOORS * 12;
  const wins = new THREE.InstancedMesh(winGeo, winMat, winCount);
  let wi = 0;
  for (let f = 0; f < FLOORS; f++) {
    const y = f * FH + FH;
    for (let s = 0; s < 4; s++) {
      for (let k = 0; k < 3; k++) {
        const off = (k - 1) * (W / 3);
        let x = 0, z = 0, rot = 0;
        if (s === 0) { x = W / 2 + 0.03; z = off; rot = Math.PI / 2; }
        if (s === 1) { x = -W / 2 - 0.03; z = off; rot = Math.PI / 2; }
        if (s === 2) { z = W / 2 + 0.03; x = off; rot = 0; }
        if (s === 3) { z = -W / 2 - 0.03; x = off; rot = 0; }
        pv.set(x, y, z);
        pq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
        pm.compose(pv, pq, ps);
        wins.setMatrixAt(wi++, pm);
      }
    }
  }
  wins.instanceMatrix.needsUpdate = true;
  wins.count = 0;
  scene.add(wins);

  /* ---------- crane ---------- */
  const crane = new THREE.Group();
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xe8912f, roughness: 0.5, metalness: 0.25 });
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.06), craneMat);
  mast.position.y = 0.5;
  crane.add(mast);
  const lattice = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.014, 0.014), craneMat);
    rung.position.y = 0.4 + i * 0.42;
    lattice.add(rung);
  }
  crane.add(lattice);
  const jib = new THREE.Group();
  const jibArm = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.05, 0.05), craneMat);
  jibArm.position.x = 1.25;
  jib.add(jibArm);
  const jibTop = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.5, 0.012), craneMat);
  jibTop.position.set(0.55, 0.26, 0);
  jib.add(jibTop);
  const cjib = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.05), craneMat);
  cjib.position.x = -0.48;
  jib.add(cjib);
  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.24), new THREE.MeshStandardMaterial({ color: 0x8d8d8d, roughness: 0.9 }));
  counterweight.position.set(-0.82, -0.08, 0);
  jib.add(counterweight);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.15), craneMat);
  cab.position.set(0.08, 0.1, 0);
  jib.add(cab);
  const cable = new THREE.Mesh(new THREE.BoxGeometry(0.008, 1, 0.008), new THREE.MeshBasicMaterial({ color: 0x55504a }));
  cable.position.set(1.18, -0.5, 0);
  jib.add(cable);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.07), new THREE.MeshStandardMaterial({ color: 0x6f6a63, roughness: 0.9 }));
  jib.add(hook);
  crane.add(jib);
  crane.position.set(-(W / 2 + 1.05), 0, -0.7);
  crane.visible = false;
  scene.add(crane);

  /* ---------- city ---------- */
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  const blockMat = new THREE.MeshStandardMaterial({ color: 0xd3cfc8, roughness: 0.95, emissive: new THREE.Color(0x6b4a1e), emissiveIntensity: 0 });
  const BLOCKS = 110;
  const blocks = new THREE.InstancedMesh(blockGeo, blockMat, BLOCKS);
  const blockLit = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.9, 0.9, 0.9),
    new THREE.MeshBasicMaterial({ color: 0xffe0ae }),
    BLOCKS
  );
  const rnd = (() => { let s = 20260206; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const blockPos = [];
  let placed = 0;
  while (placed < BLOCKS) {
    const a = rnd() * Math.PI * 2;
    const r = 9 + rnd() * 26;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x) < 4 && Math.abs(z) < 4) continue;
    const h = 0.4 + rnd() * 2.1;
    const w = 0.6 + rnd() * 0.8;
    pv.set(x, h / 2, z);
    pq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 0.5);
    pm.compose(pv, pq, new THREE.Vector3(w, h, w));
    blocks.setMatrixAt(placed, pm);
    pm.compose(pv, pq, new THREE.Vector3(w * 0.98, h * 0.98, w * 0.98));
    blockLit.setMatrixAt(placed, pm);
    blockPos.push({ h, order: rnd() });
    placed++;
  }
  blocks.instanceMatrix.needsUpdate = true;
  blockLit.instanceMatrix.needsUpdate = true;
  blocks.count = 0;
  blockLit.count = 0;
  blockLit.visible = false;
  scene.add(blocks);
  scene.add(blockLit);

  /* ---------- camera path ---------- */
  const CAM = [
    { p: [8.1, 7.0, 11.2], t: [0.3, 3.85, 0] },
    { p: [7.9, 6.6, 11.0], t: [0.3, 3.5, 0] },
    { p: [5.0, 2.0, 7.6], t: [0.3, -1.4, 0] },
    { p: [7.0, 5.0, 10.2], t: [0.4, 0.6, 0] },
    { p: [6.4, 9.2, 9.4], t: [0.4, 4.2, 0] },
    { p: [15.0, 12.5, 25.0], t: [0.4, 11.0, 0] },
    { p: [21.0, 17.0, 33.0], t: [0.4, 10.0, 0] },
  ];
  const camPos = new THREE.Vector3(...CAM[0].p);
  const camTgt = new THREE.Vector3(...CAM[0].t);
  const tmpP = new THREE.Vector3();
  const tmpT = new THREE.Vector3();

  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const smooth = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));

  let pointerX = 0, pointerY = 0;
  addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / innerWidth - 0.5) * 2;
    pointerY = (e.clientY / innerHeight - 0.5) * 2;
  });

  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  /* ---------- state applied from scroll ---------- */
  let targetP = 0;
  let currentNight = 0;
  let currentP = 0;
  let clock = new THREE.Clock();

  function applyFilm(p) {
    const s = p * 7;
    const stage = Math.min(6, Math.floor(s));
    const local = Math.min(1, s - stage);

    /* camera: blend from this stage's keyframe toward the next */
    const a = CAM[stage];
    const b = CAM[Math.min(6, stage + 1)];
    const k = ease(local);
    tmpP.set(
      a.p[0] + (b.p[0] - a.p[0]) * k,
      a.p[1] + (b.p[1] - a.p[1]) * k,
      a.p[2] + (b.p[2] - a.p[2]) * k
    );
    tmpT.set(
      a.t[0] + (b.t[0] - a.t[0]) * k,
      a.t[1] + (b.t[1] - a.t[1]) * k,
      a.t[2] + (b.t[2] - a.t[2]) * k
    );
    camPos.lerp(tmpP, 0.14);
    camTgt.lerp(tmpT, 0.14);

    /* ghost tower: visible early, fades as the pit opens */
    const ghostAmt = stage < 2 ? 1 : stage === 2 ? 1 - local : 0;
    ghost.visible = ghostAmt > 0.01;
    ghostMat.opacity = (innerWidth < 700 ? 0.92 : 0.55) * ghostAmt;

    /* pit */
    const pitIn = stage === 2 ? ease(local) : stage > 2 ? 1 : 0;
    pitGroup.visible = pitIn > 0.001;
    pitGroup.scale.y = Math.max(0.001, pitIn);

    /* floors revealed */
    let reveal;
    if (stage < 3) reveal = 0;
    else if (stage === 3) reveal = 23 * ease(local);
    else if (stage === 4) reveal = 23;
    else if (stage === 5) reveal = 23 + 65 * ease(Math.min(1, local * 1.7));
    else reveal = 88;
    const nFloors = Math.max(0, Math.round(reveal));
    slabs.count = nFloors;
    const coreH = Math.max(0.001, nFloors * FH + FH * 2.6);
    core.visible = nFloors > 0;
    core.scale.y = coreH;
    core.position.y = coreH / 2;

    /* panels hang from inside, bottom-up, only over built floors */
    let panelReveal;
    if (stage < 4) panelReveal = 0;
    else if (stage === 4) panelReveal = Math.round(23 * PER_SIDE * 4 * ease(local));
    else panelReveal = Math.round(nFloors * PER_SIDE * 4);
    panels.count = Math.min(panelCount, panelReveal);

    /* crane serves the top floor */
    const topY = nFloors * FH + FH;
    crane.visible = stage >= 2;
    const mastH = Math.max(1.2, topY + 1.5);
    mast.scale.y = mastH;
    mast.position.y = mastH / 2;
    lattice.scale.y = mastH / 6.2;
    lattice.visible = mastH > 1.4;
    jib.position.y = mastH;
    jib.rotation.y = Math.sin(p * 6.5) * 0.16;
    const drop = Math.max(0.25, mastH - topY + 0.35);
    cable.scale.y = drop;
    cable.position.y = -drop / 2;
    hook.position.set(1.18, -drop, 0);
    hook.rotation.y = p * 3;

    /* day -> dusk -> night */
    const nightAmt = stage === 5 ? smooth(0.05, 0.6, local) : stage > 5 ? 1 : 0;
    currentNight = nightAmt;
    const sky = PAPER.clone().lerp(NIGHT, nightAmt);
    scene.background = sky;
    scene.fog.color = sky;
    sun.intensity = 2.3 * (1 - nightAmt * 0.92);
    hemi.intensity = 1.15 * (1 - nightAmt * 0.75);
    fill.intensity = 0.7 * (1 - nightAmt * 0.8);
    night.intensity = 2.0 * nightAmt;
    groundMat.color.copy(GROUND_DAY).lerp(GROUND_NIGHT, nightAmt);
    blockMat.color.copy(BLOCK_DAY).lerp(BLOCK_NIGHT, nightAmt);

    /* windows light up floor by floor */
    wins.count = nightAmt > 0.02 ? Math.round(nFloors * 12 * smooth(0.1, 0.85, nightAmt)) : 0;

    /* city blocks appear as the light goes, then light up around the tower */
    const cityIn = stage === 6 ? ease(local) : 0;
    blocks.count = Math.round(BLOCKS * (stage === 5 ? smooth(0.2, 1, local) : stage > 5 ? 1 : 0));
    blockLit.visible = false;
    blockLit.count = 0;
    blockMat.emissiveIntensity = cityIn * 0.55;

    /* ambient drift so the frame is never static */
    camera.position.set(
      camPos.x + pointerX * 0.35,
      camPos.y - pointerY * 0.22,
      camPos.z
    );
    camera.lookAt(camTgt);
  }

  function render() {
    const t = clock.getElapsedTime();
    currentP += (targetP - currentP) * 0.34;
    applyFilm(currentP);
    /* slow breathing on the whole stage */
    const narrowK = innerWidth < 700 ? 0.28 : 1;
    gridNear.material.opacity = (0.8 + Math.sin(t * 0.6) * 0.06) * (1 - currentNight * 0.8) * narrowK;
    gridFar.material.opacity = 0.7 * (1 - currentNight * 0.85) * narrowK;
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }
  render();

  return {
    setProgress(p) { targetP = Math.min(1, Math.max(0, p)); },
    snap(p) {
      targetP = currentP = Math.min(1, Math.max(0, p));
      const s2 = currentP * 7;
      const st = Math.min(6, Math.floor(s2));
      const lo = Math.min(1, s2 - st);
      const a = CAM[st], b = CAM[Math.min(6, st + 1)], k = ease(lo);
      camPos.set(a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k, a.p[2] + (b.p[2] - a.p[2]) * k);
      camTgt.set(a.t[0] + (b.t[0] - a.t[0]) * k, a.t[1] + (b.t[1] - a.t[1]) * k, a.t[2] + (b.t[2] - a.t[2]) * k);
    },
  };
}

/* ============================================================
   FILM UI
   ============================================================ */
const filmSection = document.getElementById('film');
const stageLabel = document.getElementById('stageLabel');
const stageIdx = document.getElementById('stageIdx');
const filmBar = document.getElementById('filmBar');
const navCount = document.getElementById('navCount');
const filmSpec = document.getElementById('filmSpec');
const tFloors = document.getElementById('tFloors');
const tConcrete = document.getElementById('tConcrete');
const tPanels = document.getElementById('tPanels');
const beats = [...document.querySelectorAll('.beat')];

const STAGE_NAMES = ['الأرض', 'الأرقام', 'الحفر', 'الصعود', 'الواجهة', 'التعلية', 'السماء'];
const SPECS = [
  ['الموقع · ١٢٬٤٠٠ م²', '٨٨ دورا · ٢٠٢ م', 'بداية · ٢٠٢٦'],
  ['٨٥ حفار · ٤١٢ شاحنة', '٨٣ ألف م³ ردم', '٤ أذرع خرسانة'],
  ['الحفر · ٤٢ م', 'المنحدر · ٣٠°', 'القاعدة · ٤٬٨٠٠ م³'],
  ['الدور · ٤ أيام', 'الأدوار · ٢٣/٨٨', 'الخرسانة · ٨٤٩ م³'],
  ['الألواح · ٢٬٦٥٣/٣٬٤٠٠', 'الواجهة · ٢١٬٤٠٠ م²', 'تعلق من الداخل'],
  ['التعلية · ٢٠٢ م', 'آخر دور · ٨٨', '١٤ شهرا'],
  ['السماء · ٦ أبراج', 'المدينة · دورا بدور', 'مفتوح · ٢٠٢٨'],
];

let lastStage = -1;
function updateFilmUI(p) {
  if (film) film.setProgress(p);
  filmBar.style.width = `${p * 100}%`;
  navCount.textContent = ar(String(Math.min(99, Math.round(p * 100))).padStart(2, '0'));

  const s = p * 7;
  const stage = Math.min(6, Math.floor(s));
  const local = Math.min(1, s - stage);

  if (stage !== lastStage) {
    lastStage = stage;
    stageLabel.textContent = STAGE_NAMES[stage];
    stageIdx.innerHTML = `${ar(String(stage + 1).padStart(2, '0'))} <i>/ ${ar('07')}</i>`;
    beats.forEach((b, i) => b.classList.toggle('is-on', i === stage));
    filmSpec.innerHTML = SPECS[stage].map((x) => `<span>${x}</span>`).join('');
    const badgeBeat = beats[1];
    if (stage === 1) {
      badgeBeat.querySelectorAll('.badge').forEach((b) => {
        b.style.animation = 'none';
        void b.offsetWidth;
        b.style.animation = '';
      });
    }
  }

  if (stage === 3) {
    const k = Math.min(1, Math.max(0, (local - 0.15) / 0.75));
    tFloors.textContent = arNum(10 + 13 * k);
    tConcrete.textContent = arNum(563 + 286 * k);
  }
  if (stage === 4) {
    const k = Math.min(1, Math.max(0, (local - 0.1) / 0.8));
    tPanels.textContent = arNum(1896 + 757 * k);
  }
}

ScrollTrigger.create({
  trigger: filmSection,
  start: 'top top',
  end: 'bottom bottom',
  scrub: true,
  onUpdate: (self) => updateFilmUI(self.progress),
});

ScrollTrigger.create({
  trigger: filmSection,
  start: 'top top-=80',
  onEnter: () => (document.getElementById('filmScroll').style.opacity = '0'),
  onLeaveBack: () => (document.getElementById('filmScroll').style.opacity = '1'),
});

ScrollTrigger.create({
  trigger: 'body',
  start: 'top -60',
  onUpdate: (self) => document.getElementById('nav').classList.toggle('is-solid', self.scroll() > 60),
});

/* ============================================================
   MANIFESTO — word reveal
   ============================================================ */
const mWords = [...document.querySelectorAll('#manifestoLine .w')];
ScrollTrigger.create({
  trigger: '#manifesto',
  start: 'top 78%',
  end: 'bottom 55%',
  scrub: true,
  onUpdate: (self) => {
    const n = Math.floor(self.progress * mWords.length * 1.3);
    mWords.forEach((w, i) => w.classList.toggle('on', i < n));
  },
  onLeave: () => mWords.forEach((w) => w.classList.add('on')),
  onLeaveBack: () => mWords.forEach((w) => w.classList.remove('on')),
});

/* ============================================================
   PROJECT CARDS
   ============================================================ */
document.querySelectorAll('.tower').forEach((card) => {
  const hit = card.querySelector('.tower__hit');
  hit.addEventListener('click', () => {
    const open = card.classList.contains('is-open');
    document.querySelectorAll('.tower').forEach((c) => {
      c.classList.remove('is-open');
      c.querySelector('.tower__hit').setAttribute('aria-expanded', 'false');
    });
    if (!open) {
      card.classList.add('is-open');
      hit.setAttribute('aria-expanded', 'true');
    }
  });
});

/* ============================================================
   CONFIGURATOR
   ============================================================ */
const state = { floors: 48, facade: 'glass' };
const buildCanvas = document.getElementById('buildCanvas');
const floorsInput = document.getElementById('floors');
const floorsOut = document.getElementById('floorsOut');
const facadeOut = document.getElementById('facadeOut');
const buildFloors = document.getElementById('buildFloors');
const rDays = document.getElementById('rDays');
const rArea = document.getElementById('rArea');
const rHeight = document.getElementById('rHeight');
const rPanels = document.getElementById('rPanels');

const FACADES = {
  glass: { name: 'زجاج مزدوج', panelsPerFloor: 38, color: 0x9fc0d8, opacity: 0.7 },
  stone: { name: 'حجر وخرسانة', panelsPerFloor: 16, color: 0xcfc6b6, opacity: 1 },
  mix: { name: 'مزيج', panelsPerFloor: 27, color: 0xb9c2c9, opacity: 0.88 },
};

let build = null;

function initBuild() {
  const renderer = new THREE.WebGLRenderer({ canvas: buildCanvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d5cf, 1.3));
  const key = new THREE.DirectionalLight(0xfff2e2, 2.4);
  key.position.set(6, 12, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xcfe0ef, 0.9);
  rim.position.set(-7, 5, -6);
  scene.add(rim);

  const group = new THREE.Group();
  scene.add(group);

  const slabMat = new THREE.MeshStandardMaterial({ color: 0xe2ded7, roughness: 0.85 });
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xc3bdb4, roughness: 0.8 });

  let slabMesh = null;
  let coreMesh = null;
  let panelMesh = null;
  let floorCount = 0;

  const HF = 0.19;
  const BW = 1.5;

  function rebuild(n, facadeKey) {
    if (slabMesh) group.remove(slabMesh);
    if (coreMesh) group.remove(coreMesh);
    if (panelMesh) group.remove(panelMesh);

    floorCount = n;
    slabMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(BW, 0.05, BW), slabMat, n);
    const mm = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      mm.makeTranslation(0, i * HF + HF, 0);
      slabMesh.setMatrixAt(i, mm);
    }
    slabMesh.instanceMatrix.needsUpdate = true;
    group.add(slabMesh);

    const h = n * HF + HF;
    coreMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, h, 0.62), coreMat);
    coreMesh.position.y = h / 2;
    group.add(coreMesh);

    const F = FACADES[facadeKey];
    const perFloor = 12;
    panelMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.015, HF * 0.76, BW / 3 * 0.9),
      new THREE.MeshStandardMaterial({
        color: F.color, roughness: facadeKey === 'stone' ? 0.9 : 0.15,
        metalness: facadeKey === 'stone' ? 0.02 : 0.4,
        transparent: true, opacity: F.opacity,
      }),
      n * perFloor
    );
    let idx = 0;
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3(1, 1, 1);
    for (let f = 0; f < n; f++) {
      const y = f * HF + HF;
      for (let s = 0; s < 4; s++) {
        for (let k = 0; k < 3; k++) {
          const off = (k - 1) * (BW / 3);
          let x = 0, z = 0, rot = 0;
          if (s === 0) { x = BW / 2 + 0.01; z = off; rot = Math.PI / 2; }
          if (s === 1) { x = -BW / 2 - 0.01; z = off; rot = Math.PI / 2; }
          if (s === 2) { z = BW / 2 + 0.01; x = off; rot = 0; }
          if (s === 3) { z = -BW / 2 - 0.01; x = off; rot = 0; }
          v.set(x, y, z);
          q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
          mm.compose(v, q, sc);
          panelMesh.setMatrixAt(idx++, mm);
        }
      }
    }
    panelMesh.instanceMatrix.needsUpdate = true;
    group.add(panelMesh);

    /* frame the tower in view */
    group.position.y = -h / 2;
    const dist = Math.max(6.5, h * 1.15);
    camera.position.set(dist * 0.62, h * 0.16, dist * 0.82);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  function resize() {
    const w = buildCanvas.clientWidth || 400;
    const h = buildCanvas.clientHeight || 440;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  let dragging = false, lastX = 0, spin = 0.3;
  buildCanvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; buildCanvas.setPointerCapture(e.pointerId); });
  buildCanvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    spin += (e.clientX - lastX) * 0.008;
    lastX = e.clientX;
  });
  buildCanvas.addEventListener('pointerup', () => (dragging = false));
  buildCanvas.addEventListener('pointercancel', () => (dragging = false));

  function loop() {
    if (!dragging) spin += 0.0016;
    group.rotation.y = spin;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  rebuild(state.floors, state.facade);
  loop();

  return {
    update(n, f) { rebuild(n, f); },
  };
}

function renderNumbers() {
  const n = state.floors;
  const F = FACADES[state.facade];
  const days = Math.round(120 + n * 4 + (state.facade === 'stone' ? 40 : 0));
  const area = n * 960;
  const height = Math.round(n * 3.4);
  const panels = Math.round(n * F.panelsPerFloor);
  rDays.textContent = arNum(days);
  rArea.textContent = arNum(area);
  rHeight.textContent = arNum(height);
  rPanels.textContent = arNum(panels);
  floorsOut.textContent = arNum(n);
  buildFloors.textContent = arNum(n);
  facadeOut.textContent = F.name;
}

if (floorsInput) {
  floorsInput.addEventListener('input', () => {
    state.floors = +floorsInput.value;
    renderNumbers();
    if (build) build.update(state.floors, state.facade);
  });
}
document.querySelectorAll('[data-group="facade"] .tile').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('[data-group="facade"] .tile').forEach((x) => x.classList.remove('is-on'));
    b.classList.add('is-on');
    state.facade = b.dataset.facade;
    renderNumbers();
    if (build) build.update(state.floors, state.facade);
  });
});

/* ============================================================
   SAFETY COUNTER
   ============================================================ */
const safetyNum = document.getElementById('safetyNum');
const SAFETY_TOTAL = 41878972;
let safetyDone = false;
ScrollTrigger.create({
  trigger: '#safety',
  start: 'top 70%',
  onEnter: () => {
    if (safetyDone) return;
    safetyDone = true;
    const obj = { v: 0 };
    gsap.to(obj, {
      v: SAFETY_TOTAL,
      duration: 2.1,
      ease: 'power2.out',
      onUpdate: () => { safetyNum.textContent = arNum(obj.v); },
    });
  },
});

/* ============================================================
   BOOT
   ============================================================ */
renderNumbers();
requestAnimationFrame(() => {
  film = initFilm();
  build = initBuild();
  updateFilmUI(0);
  ScrollTrigger.refresh();
});
