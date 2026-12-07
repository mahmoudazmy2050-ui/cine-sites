/* ============================================================
   عبق — ABAQ : film + sections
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

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/* ============================================================
   THE FILM
   ============================================================ */
const canvas = document.getElementById('stage');
let film = null;

function tepalGeometry(op) {
  const NU = 28, NV = 18;
  const LEN = 1.95, WID = 0.42;
  const pos = [], idx = [], col = [];
  const c0 = new THREE.Color(0x12020b);
  const c1 = new THREE.Color(0x2c0b3a);
  const c2 = new THREE.Color(0x6d35a0);
  const c3 = new THREE.Color(0xe9d6f7);
  const tmp = new THREE.Color();
  const shape = (u) => (Math.pow(Math.max(u, 0), 0.55) * Math.pow(Math.max(1 - u, 0), 0.85)) / 0.388;
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const sh = shape(u);
    const w = WID * sh;
    const lean = (0.05 + 0.92 * op) * Math.pow(u, 1.45);
    const curl = 0.26 * op * Math.pow(Math.max(0, (u - 0.70) / 0.30), 2);
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV) * 2 - 1;
      const av = Math.abs(v);
      const cup = 0.17 * (1 - v * v) * sh * (1 - 0.30 * u);
      const twist = 0.16 * u * v;
      const x = v * w * Math.cos(twist);
      const z = lean + curl + cup + v * w * Math.sin(twist) * 0.7;
      const y = u * LEN * (1 - 0.04 * op * u);
      pos.push(x, y, z);
      tmp.copy(c0).lerp(c1, Math.min(1, u * 2.6));
      tmp.lerp(c2, Math.min(1, Math.max(0, (u - 0.10) / 0.55)));
      tmp.lerp(c3, Math.pow(Math.max(0, (u - 0.55) / 0.45), 1.4));
      let vein = Math.max(0, 1 - av / 0.075);
      const s1 = 0.30 * (0.34 + 0.66 * u);
      const s2 = 0.58 * (0.34 + 0.66 * u);
      vein = Math.max(vein, 0.62 * Math.max(0, 1 - Math.abs(av - s1) / 0.055));
      vein = Math.max(vein, 0.42 * Math.max(0, 1 - Math.abs(av - s2) / 0.05));
      const k = (1 - 0.32 * vein) * (1 + 0.13 * Math.pow(av, 3));
      tmp.multiplyScalar(k);
      col.push(Math.min(1, tmp.r), Math.min(1, tmp.g), Math.min(1, tmp.b));
    }
  }
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NV; j++) {
      const p0 = i * (NV + 1) + j;
      const p1 = p0 + NV + 1;
      idx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function stigmaGeometry(height, rBase, rMid, rFlare, bend, phase) {
  const NU = 48, NR = 20;
  const pos = [], idx = [], centre = [], col = [];
  const cBase = new THREE.Color(0x4d0410), cMid = new THREE.Color(0xa8122f), cTip = new THREE.Color(0xdc2f4a);
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    centre.push(new THREE.Vector3(
      Math.sin(u * 1.35 + phase) * bend * u * u + Math.sin(u * 3.1 + phase) * bend * 0.16 * u * u * u,
      u * height,
      Math.cos(u * 1.05 + phase) * bend * u * u * 0.55
    ));
  }
  const radius = (u) => {
    if (u < 0.86) return rBase + (rMid - rBase) * Math.pow(u / 0.86, 0.70);
    const t = (u - 0.86) / 0.14;
    return (rMid + (rFlare - rMid) * Math.sin(t * Math.PI)) * (1 - 0.93 * Math.pow(t, 6));
  };
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const p = centre[i];
    const nxt = centre[Math.min(NU, i + 1)];
    const prv = centre[Math.max(0, i - 1)];
    const tan = nxt.clone().sub(prv).normalize();
    const up = Math.abs(tan.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const ax = new THREE.Vector3().crossVectors(tan, up).normalize();
    const ay = new THREE.Vector3().crossVectors(tan, ax).normalize();
    const r0 = radius(u);
    for (let j = 0; j < NR; j++) {
      const ang = (j / NR) * Math.PI * 2;
      const rough = 1 + 0.05 * Math.pow(u, 6) * Math.sin(ang * 7 + phase * 3);
      const r = r0 * rough;
      pos.push(
        p.x + ax.x * Math.cos(ang) * r + ay.x * Math.sin(ang) * r,
        p.y + ax.y * Math.cos(ang) * r + ay.y * Math.sin(ang) * r,
        p.z + ax.z * Math.cos(ang) * r + ay.z * Math.sin(ang) * r
      );
      const c = u < 0.55
        ? cBase.clone().lerp(cMid, Math.pow(u / 0.55, 0.75))
        : cMid.clone().lerp(cTip, Math.pow((u - 0.55) / 0.45, 0.85));
      const shade = 0.82 + 0.18 * Math.max(0, Math.cos(ang - 0.6));
      col.push(c.r * shade, c.g * shade, c.b * shade);
    }
  }
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NR; j++) {
      const j2 = (j + 1) % NR;
      const a0 = i * NR + j, a1 = i * NR + j2;
      const b0 = (i + 1) * NR + j, b1 = (i + 1) * NR + j2;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function bladeGeometry(len, wid, bend) {
  const NU = 20, NV = 6;
  const pos = [], idx = [], col = [];
  const base = new THREE.Color(0x4d5c28), tip = new THREE.Color(0x8d9c53);
  const tmp = new THREE.Color();
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const w = Math.pow(Math.sin(Math.pow(u, 0.42) * Math.PI), 0.85) * wid;
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV) * 2 - 1;
      const z = -bend * Math.pow(u, 1.9) - 0.22 * w * v * v;
      pos.push(v * w, u * len, z);
      tmp.copy(base).lerp(tip, Math.pow(u, 0.9));
      col.push(tmp.r, tmp.g, tmp.b);
    }
  }
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NV; j++) {
      const a = i * (NV + 1) + j;
      const b = a + NV + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function labelTexture(kind) {
  const c = document.createElement('canvas');
  c.width = kind === 'box' ? 512 : 1024;
  c.height = kind === 'box' ? 768 : 512;
  const x = c.getContext('2d');
  x.fillStyle = kind === 'box' ? '#a01c2b' : '#f7f1ea';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = kind === 'box' ? '#f7f1ea' : '#a01c2b';
  x.textAlign = 'center';
  x.direction = 'rtl';
  if (kind === 'box') {
    x.font = '700 190px Amiri, serif';
    x.fillText('عبق', 256, 330);
    x.strokeStyle = 'rgba(247,241,234,.55)';
    x.lineWidth = 3;
    x.beginPath(); x.moveTo(140, 420); x.lineTo(372, 420); x.stroke();
    x.font = '400 46px Tajawal, sans-serif';
    x.fillText('زيت زعفران كشمير', 256, 500);
    x.font = '400 32px Tajawal, sans-serif';
    x.fillText('١٥ مل · دفعة ٠٤', 256, 572);
  } else {
    x.font = '700 200px Amiri, serif';
    x.fillText('عبق', 512, 250);
    x.font = '500 46px Tajawal, sans-serif';
    x.fillStyle = '#43322a';
    x.fillText('زعفران كشمير', 512, 336);
    x.fillStyle = '#a01c2b';
    x.fillRect(452, 372, 120, 3);
    x.font = '500 32px Tajawal, sans-serif';
    x.fillStyle = '#5f4c40';
    x.fillText('١٥ مل', 512, 430);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function initFilm() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.setClearColor(0xf7f1ea, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xfffaf4, 0xe4cdbd, 1.15));
  const key = new THREE.DirectionalLight(0xfff2e2, 2.4);
  key.position.set(4.5, 7, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd9b4f2, 1.3);
  rim.position.set(-5, 2.5, -5);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe6ee, 0.7);
  fill.position.set(-4, -2, 5);
  scene.add(fill);
  const flowerKey = new THREE.DirectionalLight(0xfff3e4, 1.35);
  flowerKey.position.set(-5.5, 6.5, 4.5);
  scene.add(flowerKey);
  const flowerRim = new THREE.DirectionalLight(0xd7b0f7, 1.15);
  flowerRim.position.set(3.5, 3.0, -6.0);
  scene.add(flowerRim);

  /* ---------------- crocus ---------------- */
  const lily = new THREE.Group();
  const petalMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.46, metalness: 0.0,
    side: THREE.DoubleSide, emissive: 0x150420, emissiveIntensity: 0.05,
  });
  const bloom = new THREE.Group();
  const geoClosed = tepalGeometry(0);
  const geoOpen = tepalGeometry(1);
  geoClosed.morphAttributes.position = [
    new THREE.Float32BufferAttribute(Array.from(geoOpen.attributes.position.array), 3),
  ];
  const petals = [];
  for (let i = 0; i < 6; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 6) * Math.PI * 2 + 0.18;
    const m = new THREE.Mesh(geoClosed, petalMat);
    m.updateMorphTargets();
    m.frustumCulled = false;
    m.position.set(0.055 * Math.cos(pivot.rotation.y), 0, 0.055 * Math.sin(pivot.rotation.y));
    pivot.add(m);
    bloom.add(pivot);
    petals.push(m);
  }

  const baseBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0x1a0410, roughness: 0.72 })
  );
  baseBall.scale.set(1, 0.62, 1);
  baseBall.position.y = 0.07;
  bloom.add(baseBall);

  const stigMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true,
    roughness: 0.27, metalness: 0.08,
    clearcoat: 0.55, clearcoatRoughness: 0.18,
    sheen: 0.18, sheenColor: new THREE.Color(0xff7088), sheenRoughness: 0.5,
    emissive: 0x2a0308, emissiveIntensity: 0.16,
  });
  const filaments = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.55;
    const g = stigmaGeometry(1.40, 0.014, 0.027, 0.033, 0.19, a);
    const m = new THREE.Mesh(g, stigMat);
    m.position.set(Math.cos(a) * 0.032, 0.20, Math.sin(a) * 0.032);
    m.rotation.z = -Math.cos(a) * 0.10;
    m.rotation.x = Math.sin(a) * 0.10;
    m.frustumCulled = false;
    const grp = new THREE.Group();
    grp.add(m);
    bloom.add(grp);
    filaments.push(grp);
  }

  const stemPts = [
    new THREE.Vector3(0.01, -2.05, 0.02),
    new THREE.Vector3(0.05, -1.42, 0.01),
    new THREE.Vector3(-0.02, -0.80, 0),
    new THREE.Vector3(0, -0.10, 0),
    new THREE.Vector3(0, -0.02, 0),
  ];
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stemPts), 32, 0.040, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x63703a, roughness: 0.42, metalness: 0.06 })
  );
  lily.add(stem);

  const receptacle = new THREE.Mesh(
    new THREE.SphereGeometry(0.100, 24, 16),
    new THREE.MeshStandardMaterial({ color: 0x14030c, roughness: 0.85 })
  );
  receptacle.scale.set(1, 0.72, 1);
  receptacle.position.y = 0.045;
  lily.add(receptacle);

  lily.add(bloom);

  const leafMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.52, metalness: 0.03, side: THREE.DoubleSide,
  });
  const leafGeo = bladeGeometry(1.55, 0.075, 0.62);
  for (let i = 0; i < 2; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = i * 2.35 + 0.55;
    const m = new THREE.Mesh(leafGeo, leafMat);
    m.rotation.x = -0.72 - i * 0.18;
    m.position.y = -1.55 + i * 0.20;
    pivot.add(m);
    lily.add(pivot);
  }

  lily.position.y = -0.55;
  scene.add(lily);

  /* ---------------- threads ---------------- */
  const threadMat = new THREE.MeshStandardMaterial({ color: 0xa8203a, roughness: 0.5 });
  const threads = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.9;
    const pts = [];
    for (let k = 0; k <= 9; k++) {
      const u = k / 9;
      const r = 0.16 + u * 1.95;
      pts.push(new THREE.Vector3(
        Math.cos(a) * r + Math.sin(u * 3.4 + i) * 0.2,
        -0.36 + u * 1.55 - u * u * 1.95,
        Math.sin(a) * r + Math.cos(u * 2.8 + i) * 0.2
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, 100, 0.017, 6, false);
    const total = g.index.count;
    g.setDrawRange(0, 0);
    const mesh = new THREE.Mesh(g, threadMat);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), threadMat);
    tip.position.copy(pts[9]);
    tip.visible = false;
    const grp = new THREE.Group();
    grp.add(mesh, tip);
    grp.userData = { total, tip };
    scene.add(grp);
    threads.push(grp);
  }

  /* ---------------- bottle ---------------- */
  const bottle = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xf3e0c4, roughness: 0.05, metalness: 0.0,
    transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false,
  });
  const glassProf = [
    [0.635,0.00],[0.646,0.05],[0.646,1.78],[0.632,1.85],
    [0.600,1.915],[0.552,1.965],[0.470,2.015],[0.375,2.062],
    [0.288,2.105],[0.238,2.145],[0.226,2.215],[0.226,2.405]
  ].map(p => new THREE.Vector2(p[0], p[1]));
  const glassGeo = new THREE.LatheGeometry(glassProf, 72);
  const body = new THREE.Mesh(glassGeo, glassMat);
  bottle.add(body);
  const bodyIn = new THREE.Mesh(glassGeo, new THREE.MeshStandardMaterial({
    color: 0xfffaf2, roughness: 0.02, metalness: 0.0,
    transparent: true, opacity: 0.10, side: THREE.BackSide, depthWrite: false,
  }));
  bottle.add(bodyIn);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfff6e8, roughness: 0.04, transparent: true, opacity: 0.6,
  });
  const rimBase = new THREE.Mesh(new THREE.TorusGeometry(0.643, 0.012, 8, 64), rimMat);
  rimBase.rotation.x = Math.PI / 2; rimBase.position.y = 0.055;
  bottle.add(rimBase);
  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.229, 0.011, 8, 48), rimMat);
  rimTop.rotation.x = Math.PI / 2; rimTop.position.y = 2.40;
  bottle.add(rimTop);
  const oilProf = [
    [0.00,0.03],[0.598,0.03],[0.606,0.09],[0.606,1.50],[0.00,1.50]
  ].map(p => new THREE.Vector2(p[0], p[1]));
  const oil = new THREE.Mesh(
    new THREE.LatheGeometry(oilProf, 72),
    new THREE.MeshStandardMaterial({ color: 0xc4761b, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.95 })
  );
  bottle.add(oil);
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.215, 0.1, 32),
    new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, metalness: 0.7 })
  );
  collar.position.y = 2.44;
  bottle.add(collar);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.235, 0.235, 0.4, 32),
    new THREE.MeshStandardMaterial({ color: 0xf6efe6, roughness: 0.55 })
  );
  cap.position.y = 2.72;
  bottle.add(cap);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.232, 32, 32),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e9, roughness: 0.62 })
  );
  bulb.scale.set(1, 1.28, 1);
  bulb.position.y = 3.09;
  bottle.add(bulb);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTexture('bottle'), roughness: 0.85, side: THREE.DoubleSide,
  });
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.607, 0.648, 0.86, 64, 1, true), labelMat
  );
  label.rotation.y = Math.PI;
  label.position.y = 0.93;
  bottle.add(label);
  bottle.position.set(0, -0.55, 0);
  scene.add(bottle);

  /* ---------------- carton ---------------- */
  const carton = new THREE.Group();
  const cRed = new THREE.MeshStandardMaterial({ color: 0xa01c2b, roughness: 0.62 });
  const cInner = new THREE.MeshStandardMaterial({ color: 0xf3d9dd, roughness: 0.9, side: THREE.DoubleSide });
  const cFace = new THREE.MeshStandardMaterial({ map: labelTexture('box'), roughness: 0.62 });
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 3.05, 1.55),
    [cRed, cRed, cInner, cRed, cFace, cRed]
  );
  box.position.y = 1.525;
  carton.add(box);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 3.05, -0.775);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.045, 1.55), cRed);
  lid.position.set(0, 0.02, 0.775);
  lidPivot.add(lid);
  carton.add(lidPivot);
  const insert = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.02, 1.42), cInner);
  insert.position.y = 2.95;
  carton.add(insert);
  carton.position.set(0, -0.75, 0);
  scene.add(carton);

  /* ---------------- contact shadow ---------------- */
  function shadowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(58,16,32,.6)');
    g.addColorStop(0.45, 'rgba(58,16,32,.28)');
    g.addColorStop(1, 'rgba(58,16,32,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const shTex = shadowTexture();
  const shGeo = new THREE.PlaneGeometry(2.8, 2.8);
  function makeShadow() {
    const m = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({
      map: shTex, transparent: true, depthWrite: false, opacity: 0.5,
    }));
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
    return m;
  }
  const bottleShadow = makeShadow();
  const cartonShadow = makeShadow();
  const lilyShadow = makeShadow();

  /* ---------------- resize ---------------- */
  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 48 : 34;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  /* ---------------- timeline ---------------- */
  const TR = {
    open: [[0, 0.03], [0.85, 0.1], [1.1, 0.24], [1.95, 1], [8, 1]],
    lilyY: [[0, -1.55], [2.95, -1.55], [3.55, -4.2], [8, -4.2]],
    thread: [[0, 0], [1.9, 0], [2.9, 1], [3.3, 1], [3.55, 0], [8, 0]],
    bottleY: [[0, -5], [3.0, -5], [3.6, -1.95], [6.25, -1.95], [6.6, -0.5], [6.9, -1.3], [7.05, -1.75], [8, -1.75]],
    bottleS: [[0, 0], [3.0, 0], [3.45, 1], [6.15, 1], [6.45, 0], [8, 0]],
    oil: [[0, 0], [3.45, 0], [4.2, 1], [8, 1]],
    cartonY: [[0, -5], [5.95, -5], [6.5, -2.05], [8, -2.05]],
    cartonS: [[0, 0], [5.9, 0], [6.45, 1], [8, 1]],
    lid: [[0, 1.95], [6.3, 1.95], [6.9, 0], [8, 0]],
  };
  function track(name, u) {
    const k = TR[name];
    if (u <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (u <= k[i][0]) {
        const a = k[i - 1], b = k[i];
        const t = (u - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * ease(t);
      }
    }
    return k[k.length - 1][1];
  }

  function apply(p) {
    const u = p * 8;
    const narrow = camera.aspect < 0.8;
    const fit = narrow ? 0.82 : 1.16;

    const open = track('open', u);
    petals.forEach((m) => { m.morphTargetInfluences[0] = open; });
    bloom.scale.set(0.95 + 0.05 * open, 0.97 + 0.05 * open, 0.95 + 0.05 * open);
    bloom.rotation.x = 0.03 - 0.05 * open;
    flowerKey.visible = lily.visible;
    flowerRim.visible = lily.visible;
    filaments.forEach((g, i) => {
      g.scale.setScalar(0.42 + open * 0.66);
      g.visible = open > 0.55;
      g.rotation.y = Math.sin(clockTime * 0.4 + i) * 0.05;
    });
    lily.position.y = track('lilyY', u) * (narrow ? 1.1 : 1);
    lily.scale.setScalar(narrow ? 0.95 : 1.16);
    lily.visible = u < 3.7;
    lilyShadow.visible = lily.visible;
    lilyShadow.position.set(0, lily.position.y - 2.02 * lily.scale.x + 0.012, 0.02);
    lilyShadow.scale.setScalar(lily.scale.x * 1.15);

    const th = track('thread', u);
    threads.forEach((g, i) => {
      const local = clamp01((th - i * 0.14) / 0.7);
      g.children[0].geometry.setDrawRange(0, Math.round(g.userData.total * local));
      g.children[1].visible = local > 0.94;
      g.visible = th > 0.001;
    });

    const bS = track('bottleS', u) * (narrow ? 0.86 : 0.57);
    bottle.visible = bS > 0.01;
    bottle.scale.setScalar(bS);
    bottle.position.y = track('bottleY', u) * (narrow ? 0.92 : 1);
    const oilT = track('oil', u);
    oil.scale.y = Math.max(0.02, oilT);

    const cS = track('cartonS', u) * (narrow ? 0.9 : 0.6);
    carton.visible = cS > 0.01;
    carton.scale.setScalar(cS);
    carton.position.y = track('cartonY', u) * (narrow ? 0.92 : 1);
    lidPivot.rotation.x = -Math.PI * 0.62 * track('lid', u);

    bottleShadow.visible = bottle.visible;
    bottleShadow.position.set(0, bottle.position.y + 0.012, 0);
    bottleShadow.scale.setScalar(bS * 1.05);
    bottleShadow.material.opacity = 0.42 * clamp01(bS * 2);
    cartonShadow.visible = carton.visible;
    cartonShadow.position.set(0, carton.position.y + 0.012, 0);
    cartonShadow.scale.setScalar(cS * 1.15);
    cartonShadow.material.opacity = 0.45 * clamp01(cS * 2);

    const camY = u < 3 ? 0.15 : 0.1;
    camera.position.set(Math.sin(clockTime * 0.11) * 0.42, camY + 0.1, narrow ? 10.2 : 7.9);
    camera.lookAt(0, camY, 0);
  }

  let targetP = 0, currentP = 0, clockTime = 0;
  const clock = new THREE.Clock();

  function render() {
    clockTime = clock.getElapsedTime();
    currentP += (targetP - currentP) * 0.12;
    apply(currentP);
    lily.rotation.y = clockTime * 0.1;
    bottle.rotation.y = Math.sin(clockTime * 0.26) * 0.34;
    carton.rotation.y = Math.sin(clockTime * 0.3) * 0.34 + 0.34;
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }
  render();

  return {
    setProgress(p) { targetP = clamp01(p); },
    snap(p) { targetP = currentP = clamp01(p); apply(currentP); },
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
const tBatch = document.getElementById('tBatch');
const tOil = document.getElementById('tOil');
const beats = [...document.querySelectorAll('.beat')];

const STAGE_NAMES = ['البرعم', 'الزهرة', 'الخيوط', 'الزجاجة', 'الاسم', 'التوهج', 'العلبة', 'البطء'];
const SPECS = [
  ['الزهرة · زعفران', 'النقع · ٢١ يوما', 'الختم · زعفران'],
  ['٣ خيوط لكل زهرة', '١٦ نباتًا', 'قطف الفجر'],
  ['الخيوط · ٣', 'الزهرة · ١', 'الباقي للأرض'],
  ['الزجاج · كهرماني', '١٥ مل', 'دفعة ٠٤'],
  ['زعفران كشمير', 'زعفران وكركم', 'دفعة ٠٤'],
  ['التوهج · ٦ أسابيع', '٣ قطرات', 'صباحًا ومساءً'],
  ['كرتون · مطبوع بالحرارة', 'طبقة داخلية', 'يحمي من الضوء'],
  ['النقع · ٢١ يومًا', '٣٠ زيتًا', 'الزعفران في النهاية'],
];

let lastStage = -1;
function updateFilmUI(p) {
  if (film) film.setProgress(p);
  filmBar.style.width = `${p * 100}%`;
  navCount.textContent = ar(String(Math.min(99, Math.round(p * 100))).padStart(2, '0'));
  navCount.style.opacity = p > 0.012 && p < 0.988 ? '1' : '0';
  const s = p * 8;
  const stage = Math.min(7, Math.floor(s));
  const lo = clamp01(s - stage);
  if (stage !== lastStage) {
    lastStage = stage;
    stageLabel.textContent = STAGE_NAMES[stage];
    stageIdx.innerHTML = `${ar(String(stage + 1).padStart(2, '0'))} <i>/ ${ar('08')}</i>`;
    beats.forEach((b, i) => b.classList.toggle('is-on', i === stage));
    filmSpec.innerHTML = SPECS[stage].map((x) => `<span>${x}</span>`).join('');
    if (stage === 1) {
      beats[1].querySelectorAll('.badge').forEach((b) => {
        b.style.animation = 'none';
        void b.offsetWidth;
        b.style.animation = '';
      });
    }
  }
  if (stage === 3) {
    tOil.textContent = ar(Math.round(15 * clamp01((lo - 0.3) / 0.6)));
    tBatch.textContent = ar('04');
  }
}

ScrollTrigger.create({
  trigger: filmSection, start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: (self) => updateFilmUI(self.progress),
});
ScrollTrigger.create({
  trigger: filmSection, start: 'top top-=60',
  onEnter: () => { document.getElementById('filmScroll').style.opacity = '0'; },
  onLeaveBack: () => { document.getElementById('filmScroll').style.opacity = '1'; },
});
ScrollTrigger.create({
  trigger: 'body', start: 'top -60',
  onUpdate: (self) => document.getElementById('nav').classList.toggle('is-solid', self.scroll() > 60),
});

/* ---------- slow line reveal ---------- */
const sWords = [...document.querySelectorAll('#slowLine .w')];
ScrollTrigger.create({
  trigger: '#slow', start: 'top 80%', end: 'bottom 55%', scrub: true,
  onUpdate: (self) => {
    const n = Math.floor(self.progress * sWords.length * 1.3);
    sWords.forEach((w, i) => w.classList.toggle('on', i < n));
  },
  onLeave: () => sWords.forEach((w) => w.classList.add('on')),
  onLeaveBack: () => sWords.forEach((w) => w.classList.remove('on')),
});

/* ---------- numbers ---------- */
const nBig = document.getElementById('nBig');
let counted = false;
ScrollTrigger.create({
  trigger: '#numbers', start: 'top 75%',
  onEnter: () => {
    if (counted) return;
    counted = true;
    const o = { v: 0 };
    gsap.to(o, {
      v: 150000, duration: 2, ease: 'power2.out',
      onUpdate: () => { nBig.textContent = ar(Math.round(o.v).toLocaleString('en-US')).replace(/,/g, '٬'); },
    });
  },
});

/* ---------- reveals ---------- */
gsap.utils.toArray('.step, .panel, .bot-list li, .quote').forEach((el) => {
  gsap.from(el, {
    y: 26, opacity: 0, duration: 0.8, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 92%', once: true },
  });
});

/* ============================================================
   BOOT
   ============================================================ */
const fontsReady = document.fonts
  ? Promise.all([
      document.fonts.load('700 100px Amiri'),
      document.fonts.load('400 40px Tajawal'),
    ]).catch(() => {})
  : Promise.resolve();

fontsReady.then(() => {
  film = initFilm();
  updateFilmUI(0);
  ScrollTrigger.refresh();
});
