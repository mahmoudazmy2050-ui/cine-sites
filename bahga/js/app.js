/* سينما بهجة - cinema booking concept. Front-end demo only. */
(function () {
'use strict';
var V = '8';
var $ = function (s) { return document.querySelector(s); };
var AR = '٠١٢٣٤٥٦٧٨٩';
function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/* ---------- data ---------- */
var FILMS = [
  { t: 'ليلة القلعة', g: 'تشويق · دراما', len: 128, c1: '#0b3a63', c2: '#2fd0ff', m: 'arches' },
  { t: 'آخر ترام', g: 'كوميديا رومانسية', len: 108, c1: '#7a1f4d', c2: '#ff6fa8', m: 'sun' },
  { t: 'ظل القاهرة', g: 'جريمة · غموض', len: 135, c1: '#2b1b6e', c2: '#9a7bff', m: 'diamonds' },
  { t: 'بحر وقمر', g: 'رومانسي', len: 115, c1: '#0d4a4a', c2: '#5cf0c8', m: 'crescent' },
  { t: 'الصندوق الأزرق', g: 'مغامرة · عائلي', len: 100, c1: '#6b2a0e', c2: '#ffb347', m: 'waves' }
];
var TIMES = [
  { l: '٤:٠٠ م', k: 'ماتينيه', mult: 0.85 },
  { l: '٧:٠٠ م', k: 'سهرة', mult: 1 },
  { l: '٩:٣٠ م', k: 'سهرة', mult: 1.1 },
  { l: '١٢:٠٠ ص', k: 'منتصف الليل', mult: 1 }
];
var ZONES = [
  { n: 'الأمامي', p: 90, col: [0.2, 0.26, 0.38] },
  { n: 'الوسط (أحسن زاوية)', p: 140, col: [0.3, 0.17, 0.6] },
  { n: 'الخلفي', p: 120, col: [0.1, 0.24, 0.5] },
  { n: 'الركن الملكي', p: 210, col: [0.6, 0.14, 0.3] }
];
var ROWL = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي', 'ك'];
var ROWS = 11, COLS = 16, RD = 1.6, SW = 0.8, AISLE = 1.3, Z0 = 11, RISE = 0.3, MAXSEL = 6;
var DAYS = [0, 1, 2].map(function (i) {
  var d = new Date(); d.setDate(d.getDate() + i);
  var nm = i === 0 ? 'النهاردة' : i === 1 ? 'بكرة' : d.toLocaleDateString('ar-EG', { weekday: 'long' });
  return { n: nm, s: d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }), d: d };
});

var S = { step: 'hero', film: -1, day: 0, time: -1, sel: [], view: 'map', gl: false, seats: [], taken: {} };

/* seats model */
(function () {
  for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
    var half = COLS / 2;
    var x = (c - (COLS - 1) / 2) * SW + (c >= half ? 1 : -1) * AISLE / 2;
    var z = Z0 + r * RD - x * x * 0.011;
    var zone = r <= 2 ? 0 : r <= 6 ? 1 : r <= 8 ? 2 : 3;
    S.seats.push({ i: r * COLS + c, r: r, c: c, x: x, y: r * RISE, z: z, yaw: Math.atan2(x, z), zone: zone });
  }
})();
function seatPrice(s) { return Math.round(ZONES[s.zone].p * TIMES[S.time < 0 ? 1 : S.time].mult / 5) * 5; }
function seatName(s) { return 'صف ' + ROWL[s.r] + ' · كرسي ' + ar(s.c + 1); }
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function genTaken() {
  var rnd = rng((S.film + 1) * 997 + (S.day + 1) * 131 + (S.time + 1) * 17), t = {};
  S.seats.forEach(function (s) {
    var d = s.zone === 1 ? 0.42 : s.zone === 3 ? 0.22 : 0.3;
    if (S.time === 3) d -= 0.12;
    if (rnd() < d) t[s.i] = 1;
  });
  /* keep a few pairs free in the best rows so the demo always has good seats */
  [3, 4, 5].forEach(function (r) { [6, 7, 8, 9].forEach(function (c) { delete t[r * COLS + c]; }); });
  S.taken = t;
}

/* ---------- UI helpers ---------- */
function toast(msg) {
  var t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._h); toast._h = setTimeout(function () { t.classList.remove('on'); }, 2200);
}
var gs = function () { return window.gsap; };
function showPanel(id) {
  ['p-pick', 'p-seat', 'p-ticket'].forEach(function (p) { $('#' + p).hidden = p !== id; });
  var el = $('#' + id);
  if (gs()) gs().fromTo(el, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' });
}
function setSteps(n) {
  document.querySelectorAll('#steps li').forEach(function (li) {
    var k = +li.dataset.s; li.classList.toggle('on', k === n); li.classList.toggle('done', k < n);
  });
}
function posterSVG(f, big) {
  var m = '', id = 'g' + FILMS.indexOf(f);
  if (f.m === 'arches') for (var i = 0; i < 4; i++) m += '<path d="M' + (60 + i * 6) + ' 330V' + (190 - i * 0) + 'a' + (90 - i * 6) + ' ' + (90 - i * 6) + ' 0 0 1 ' + (180 - i * 12) + ' 0V330" fill="none" stroke="' + f.c2 + '" stroke-opacity="' + (0.9 - i * 0.2) + '" stroke-width="3"/>';
  if (f.m === 'sun') { for (var j = 0; j < 18; j++) m += '<path d="M150 230L' + (150 + 260 * Math.cos(j * Math.PI / 9)) + ' ' + (230 + 260 * Math.sin(j * Math.PI / 9)) + 'L' + (150 + 260 * Math.cos((j + 0.5) * Math.PI / 9)) + ' ' + (230 + 260 * Math.sin((j + 0.5) * Math.PI / 9)) + 'Z" fill="' + f.c2 + '" fill-opacity=".28"/>'; m += '<circle cx="150" cy="230" r="46" fill="' + f.c2 + '"/>'; }
  if (f.m === 'diamonds') for (var a = 0; a < 5; a++) for (var b = 0; b < 4; b++) m += '<path d="M' + (50 + a * 50) + ' ' + (150 + b * 50) + 'l25 25-25 25-25-25z" fill="none" stroke="' + f.c2 + '" stroke-opacity=".75" stroke-width="2"/>';
  if (f.m === 'crescent') m += '<circle cx="150" cy="230" r="78" fill="' + f.c2 + '"/><circle cx="178" cy="214" r="70" fill="' + f.c1 + '"/><circle cx="92" cy="170" r="3" fill="' + f.c2 + '"/><circle cx="224" cy="300" r="2.5" fill="' + f.c2 + '"/><circle cx="70" cy="290" r="2" fill="' + f.c2 + '"/>';
  if (f.m === 'waves') for (var w = 0; w < 7; w++) m += '<path d="M0 ' + (200 + w * 22) + 'q37 -22 75 0t75 0 75 0 75 0" fill="none" stroke="' + f.c2 + '" stroke-opacity="' + (0.9 - w * 0.1) + '" stroke-width="3"/>';
  return '<svg viewBox="0 0 300 440" role="img" aria-label="' + f.t + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + f.c1 + '"/><stop offset="1" stop-color="#05070a"/></linearGradient></defs><rect width="300" height="440" fill="url(#' + id + ')"/>' + m +
    '<rect x="10" y="10" width="280" height="420" fill="none" stroke="' + f.c2 + '" stroke-width="2"/>' +
    '<text x="150" y="360" text-anchor="middle" font-family="Cairo,sans-serif" font-weight="800" font-size="40" fill="#fff" direction="rtl">' + f.t + '</text>' +
    '<text x="150" y="392" text-anchor="middle" font-family="Cairo,sans-serif" font-size="14" fill="' + f.c2 + '" direction="rtl">' + f.g + '</text>' +
    '<text x="150" y="50" text-anchor="middle" font-family="Cairo,sans-serif" font-size="14" fill="' + f.c2 + '" direction="rtl">سينما بهجة تقدم</text></svg>';
}

/* ---------- build pick UI ---------- */
function buildPick() {
  var rail = $('#rail');
  rail.innerHTML = FILMS.map(function (f, i) { return '<button class="film" role="option" data-i="' + i + '" aria-label="' + f.t + '">' + posterSVG(f) + '</button>'; }).join('');
  rail.addEventListener('click', function (e) {
    var b = e.target.closest('.film'); if (!b) return; pickFilm(+b.dataset.i);
  });
  $('#days').innerHTML = DAYS.map(function (d, i) { return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-i="' + i + '">' + d.n + '<small>' + d.s + '</small></button>'; }).join('');
  $('#days').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return; S.day = +b.dataset.i;
    document.querySelectorAll('#days .chip').forEach(function (c) { c.classList.toggle('on', c === b); }); refreshEnter();
  });
  $('#times').innerHTML = TIMES.map(function (t, i) { return '<button class="chip" data-i="' + i + '">' + t.l + '<small>' + t.k + '</small></button>'; }).join('');
  $('#times').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return; S.time = +b.dataset.i;
    document.querySelectorAll('#times .chip').forEach(function (c) { c.classList.toggle('on', c === b); }); refreshEnter();
  });
  $('#film-meta').innerHTML = '<span>اختار فيلم من فوق وشوفه على الشاشة الكبيرة.</span>';
  $('#legend').innerHTML = ZONES.map(function (z, i) {
    var c = z.col.map(function (v) { return Math.round(clamp(v * 1.7, 0, 1) * 255); });
    return '<li><i style="background:rgb(' + c.join(',') + ')"></i>' + z.n + ' <b data-z="' + i + '"></b></li>';
  }).join('') + '<li><i style="background:#2a2226"></i>محجوز</li><li><i style="background:#25d9ff"></i>اخترته</li>';
}
function pickFilm(i) {
  S.film = i; var f = FILMS[i];
  document.querySelectorAll('.film').forEach(function (b) { b.classList.toggle('on', +b.dataset.i === i); });
  var h = Math.floor(f.len / 60), m = f.len % 60;
  $('#film-meta').innerHTML = '<b>' + f.t + '</b>' + f.g + ' · ' + ar(h) + ' س ' + ar(m) + ' د';
  if (S.time < 0) { S.time = 1; document.querySelectorAll('#times .chip').forEach(function (c) { c.classList.toggle('on', +c.dataset.i === 1); }); }
  setSteps(2); refreshEnter();
  if (S.gl) GL.setFilm(f);
}
function refreshEnter() { $('#enter').disabled = !(S.film >= 0 && S.time >= 0); }

/* ---------- seat selection ---------- */
function toggleSeat(i) {
  if (S.taken[i]) { toast('الكرسي ده محجوز'); return; }
  var k = S.sel.indexOf(i);
  if (k >= 0) S.sel.splice(k, 1);
  else {
    if (S.sel.length >= MAXSEL) { toast('أقصى حاجة ' + ar(MAXSEL) + ' كراسي'); return; }
    S.sel.push(i);
  }
  renderPicked();
  if (S.gl) GL.paintSeats();
  if (k < 0 && S.gl && S.view === 'map' && !toggleSeat._seen) { toggleSeat._seen = 1; setTimeout(function () { viewFrom(i); }, 250); }
}
function renderPicked() {
  var box = $('#picked');
  if (!S.sel.length) { box.innerHTML = '<span class="hint">دوس على كرسي في القاعة. أقصى حاجة ' + ar(MAXSEL) + ' كراسي.</span>'; $('#confirm').disabled = true; $('#confirm-t').textContent = 'اختار كرسي الأول'; $('#v-seat').disabled = true; return; }
  var total = 0;
  box.innerHTML = S.sel.map(function (i) {
    var s = S.seats[i], p = seatPrice(s); total += p;
    return '<span class="pk">' + seatName(s) + ' <em>' + ar(p) + ' ج.م</em><button data-i="' + i + '" aria-label="شيل الكرسي">×</button></span>';
  }).join('');
  box.querySelectorAll('button').forEach(function (b) { b.onclick = function () { toggleSeat(+b.dataset.i); }; });
  $('#confirm').disabled = false;
  $('#confirm-t').textContent = 'أكّد الحجز · ' + ar(total) + ' ج.م';
  $('#v-seat').disabled = !S.gl;
}
function refreshPrices() {
  document.querySelectorAll('#legend b[data-z]').forEach(function (b) {
    var z = +b.dataset.z; b.textContent = ar(Math.round(ZONES[z].p * TIMES[S.time].mult / 5) * 5) + ' ج.م';
  });
}
function viewFrom(i) {
  if (!S.gl) return; S.view = 'seat'; S.viewSeat = i;
  $('#v-map').classList.remove('on'); $('#v-seat').classList.add('on');
  GL.toSeat(S.seats[i]);
}
function viewMap() {
  S.view = 'map'; $('#v-map').classList.add('on'); $('#v-seat').classList.remove('on');
  if (S.gl) GL.toMap();
}
function flatGrid() {
  var g = $('#flat'); g.hidden = false; g.style.gridTemplateColumns = 'repeat(' + (COLS + 1) + ',1fr)'; g.innerHTML = '';
  S.seats.forEach(function (s) {
    if (s.c === COLS / 2) { var gp = document.createElement('span'); gp.className = 'gap'; g.appendChild(gp); }
    var b = document.createElement('button'); b.setAttribute('aria-label', seatName(s)); b.dataset.i = s.i;
    if (S.taken[s.i]) b.className = 't'; if (S.sel.indexOf(s.i) >= 0) b.className = 's';
    b.onclick = function () { toggleSeat(s.i); flatGrid(); }; g.appendChild(b);
  });
}

/* ---------- flow ---------- */
var order = ['pick', 'seat', 'ticket'];
function go(step, opts) {
  opts = opts || {};
  if (step === 'hero') step = 'pick';
  S.step = step;
  document.body.className = 'is-' + step;
  $('#back').hidden = step === 'pick';
  if (step === 'pick') { showPanel('p-pick'); setSteps(S.film >= 0 ? 2 : 1); if (S.gl) GL.to('pick'); }
  if (step === 'seat') {
    genTaken(); S.sel = S.sel.filter(function (i) { return !S.taken[i]; });
    S.view = 'map'; $('#v-map').classList.add('on'); $('#v-seat').classList.remove('on');
    var f = FILMS[S.film];
    $('#seat-title').textContent = f.t;
    $('#mp').innerHTML = '<div class="mpp">' + posterSVG(f) + '</div><div class="mpi"><b>' + f.t + '</b><span>' + f.g + '</span><span>' + ar(f.len) + ' دقيقة</span><span>' + DAYS[S.day].n + ' · ' + TIMES[S.time].l + '</span></div>';
    $('#seat-sub').textContent = DAYS[S.day].n + ' · ' + DAYS[S.day].s + ' · ' + TIMES[S.time].l;
    refreshPrices(); renderPicked(); showPanel('p-seat'); setSteps(3);
    $('#viewtog').hidden = !S.gl;
    if (S.gl) { GL.setTaken(); GL.dive(); } else flatGrid();
  }
  if (step === 'ticket') { showPanel('p-ticket'); setSteps(4); if (S.gl) GL.to('ticket'); buildTickets(); }
}
function buildTickets() {
  var f = FILMS[S.film], t = TIMES[S.time], d = DAYS[S.day];
  var rnd = rng(Date.now() % 100000), serial = 'HP-' + Math.floor(100000 + rnd() * 899999);
  var until = Date.now() + 10 * 60 * 1000;
  try { localStorage.setItem('bahga_hold_v1', JSON.stringify({ film: f.t, time: t.l, seats: S.sel, until: until })); } catch (e) {}
  $('#tickets').innerHTML = S.sel.map(function (i, n) {
    var s = S.seats[i];
    return '<article class="tk"><div class="main"><div class="brand">سينما بهجة</div><div class="title">' + f.t + '</div><div class="gen">' + f.g + '</div>' +
      '<div class="grid"><div><small>اليوم</small><b>' + d.n + '</b></div><div><small>الميعاد</small><b>' + t.l + '</b></div><div><small>الصف</small><b>' + ROWL[s.r] + '</b></div><div><small>الكرسي</small><b>' + ar(s.c + 1) + '</b></div></div></div>' +
      '<div class="perf"></div><div class="stub"><div class="adm"><span>تُقبل لفرد واحد</span><b>' + ar(seatPrice(s)) + ' ج.م</b></div><div><div class="bar"></div><div class="no">' + serial + '-' + (n + 1) + '</div></div></div></article>';
  }).join('');
  var cards = document.querySelectorAll('.tk');
  if (gs()) {
    gs().to(cards, { opacity: 1, y: 0, rotate: 0, duration: 0.9, stagger: 0.15, ease: 'back.out(1.3)', delay: 0.5 });
    gs().to(document.querySelectorAll('.tk .stub'), { rotate: -3, y: 8, duration: 0.5, ease: 'power2.out', delay: 1.9, stagger: 0.15 });
  } else cards.forEach(function (c) { c.style.opacity = 1; c.style.transform = 'none'; });
  clearInterval(buildTickets._h);
  function tick() {
    var left = Math.max(0, until - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
    $('#hold').textContent = left ? 'الكراسي محجوزة لك ' + ar(m) + ':' + ar(('0' + s).slice(-2)) + ' دقيقة. ' + ar(S.sel.length) + ' تذكرة.' : 'انتهت مدة الحجز. اعمل حجز جديد.';
    if (!left) clearInterval(buildTickets._h);
  }
  tick(); buildTickets._h = setInterval(tick, 1000);
}

function bind() {
  $('#logo').onclick = function (e) { e.preventDefault(); S.sel = []; go('hero'); };
  $('#enter').onclick = function () { go('seat'); };
  $('#confirm').onclick = function () { if (S.sel.length) go('ticket'); };
  $('#again').onclick = function () { S.sel = []; S.film = -1; S.time = -1; document.querySelectorAll('.film,.chip').forEach(function (b) { b.classList.remove('on'); }); document.querySelector('#days .chip').classList.add('on'); S.day = 0; $('#film-meta').innerHTML = '<span>اختار فيلم من فوق وشوفه على الشاشة الكبيرة.</span>'; refreshEnter(); go('pick'); };
  $('#back').onclick = function () {
    if (S.step === 'seat' && S.view === 'seat') { viewMap(); return; }
    var k = order.indexOf(S.step); if (k > 0) go(order[k - 1]);
  };
  $('#v-map').onclick = viewMap;
  $('#v-seat').onclick = function () { if (S.sel.length) viewFrom(S.sel[S.sel.length - 1]); };
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.view === 'seat') viewMap(); });
}

/* ---------- 3D ---------- */
var GL = {};
function initGL() {
  var T = window.THREE; if (!T) throw new Error('no three');
  var canvas = $('#gl');
  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  var dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 900 ? 1.6 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight, false);
  var scene = new T.Scene();
  scene.background = new T.Color(0x05070a);
  scene.fog = new T.FogExp2(0x05070a, 0.013);
  var camera = new T.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 300);

  var ACC = 0x25d9ff;
  var accMat = function (a) { return new T.MeshBasicMaterial({ color: ACC, transparent: a !== undefined, opacity: a === undefined ? 1 : a }); };
  /* lights */
  scene.add(new T.HemisphereLight(0x8fa6c4, 0x06080b, 0.55));
  var dl = new T.DirectionalLight(0xcfe0ff, 0.55); dl.position.set(-4, 14, 30); scene.add(dl);
  var pl = new T.PointLight(0x7fc8ff, 230, 0, 2); pl.position.set(0, 6.5, 4); scene.add(pl);
  var pl2 = new T.PointLight(0xdfe9ff, 120, 0, 2); pl2.position.set(0, 11, 20); scene.add(pl2);
  var selLight = new T.PointLight(ACC, 0, 6, 2); scene.add(selLight);

  /* floor + steps */
  var floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshStandardMaterial({ color: 0x040507, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.02, 10); scene.add(floor);
  var ledStep = new T.MeshBasicMaterial({ color: 0x19b9d8 });
  for (var r = 0; r < ROWS; r++) {
    var y = r * RISE, fall = 0.8 + 0.5 * Math.exp(-r / 5);
    var st = new T.Mesh(new T.BoxGeometry(17.5, y + 0.15, RD), new T.MeshStandardMaterial({ color: new T.Color(0.018 * fall, 0.022 * fall, 0.03 * fall), roughness: 0.95 })); st.position.set(0, (y + 0.15) / 2 - 0.02, Z0 + r * RD + 0.1); scene.add(st);
    var sp = new T.Mesh(new T.BoxGeometry(17.5, 0.03, 0.03), ledStep); sp.position.set(0, y + 0.145, Z0 + r * RD - RD / 2 + 0.12); scene.add(sp);
    var ai = new T.Mesh(new T.BoxGeometry(0.1, 0.02, 0.1), ledStep); ai.position.set(0, y + 0.145, Z0 + r * RD + 0.2); scene.add(ai);
  }

  /* screen */
  var sc = document.createElement('canvas'); sc.width = 1024; sc.height = 428; var sx = sc.getContext('2d');
  var tex = new T.CanvasTexture(sc); tex.colorSpace = T.SRGBColorSpace;
  var screenMat = new T.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xb0aaa4 }); var screen = new T.Mesh(new T.PlaneGeometry(19, 7.95), screenMat); screen.position.set(0, 6, 0); scene.add(screen);
  var frame = new T.Mesh(new T.BoxGeometry(19.3, 8.25, 0.3), new T.MeshStandardMaterial({ color: 0x050607, roughness: 0.5 })); frame.position.set(0, 6, -0.22); scene.add(frame);
  var ub = new T.Mesh(new T.BoxGeometry(19.3, 0.07, 0.1), accMat()); ub.position.set(0, 1.78, 0.02); scene.add(ub);
  var glowM = new T.MeshBasicMaterial({ color: 0x4fb8ff, transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false });
  var gl1 = new T.Mesh(new T.PlaneGeometry(28, 15), glowM); gl1.position.set(0, 6, 0.3); scene.add(gl1);
  var fg = new T.Mesh(new T.PlaneGeometry(26, 9), new T.MeshBasicMaterial({ color: 0x3aa0ff, transparent: true, opacity: 0.09, blending: T.AdditiveBlending, depthWrite: false })); fg.rotation.x = -Math.PI / 2; fg.position.set(0, 0.03, 5.5); scene.add(fg);

  /* side walls: acoustic slats + LED lines; ceiling */
  var wallBase = new T.MeshStandardMaterial({ color: 0x07090c, roughness: 1 });
  var slatG = new T.BoxGeometry(0.3, 12, 0.34), NS = 64;
  var slats = new T.InstancedMesh(slatG, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), NS * 2), sm4 = new T.Matrix4(), sc4 = new T.Color(), si = 0;
  [-1, 1].forEach(function (sg) {
    var w = new T.Mesh(new T.BoxGeometry(0.4, 16, 44), wallBase); w.position.set(sg * 14.4, 6.5, 18); scene.add(w);
    for (var i = 0; i < NS; i++) {
      sm4.makeTranslation(sg * 14.1, 6.2, 0.5 + i * 0.56); slats.setMatrixAt(si, sm4);
      var sh = 0.035 + 0.03 * ((i * 7) % 5) / 4; sc4.setRGB(sh * 0.9, sh, sh * 1.2); slats.setColorAt(si, sc4); si++;
    }
    [2.3, 9.6].forEach(function (yy) { var l = new T.Mesh(new T.BoxGeometry(0.08, 0.07, 42), accMat()); l.position.set(sg * 13.9, yy, 19); scene.add(l); });
  });
  slats.frustumCulled = false; scene.add(slats);
  var ceil = new T.Mesh(new T.PlaneGeometry(30, 44), new T.MeshStandardMaterial({ color: 0x040507, roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 13, 19); scene.add(ceil);
  var back = new T.Mesh(new T.PlaneGeometry(30, 16), wallBase); back.position.set(0, 6.5, 40); back.rotation.y = Math.PI; scene.add(back);
  var arches = [];
  function setArches(v) { arches.forEach(function (o) { o.visible = v; }); }
  for (var a = 0; a < 6; a++) {
    var z = 6 + a * 4.6, mk = function (w, h, x, yy) { var m = new T.Mesh(new T.BoxGeometry(w, h, 0.1), accMat(0.9)); m.position.set(x, yy, z); scene.add(m); arches.push(m); };
    mk(0.1, 12.6, -13.9, 6.4); mk(0.1, 12.6, 13.9, 6.4);
  }
  setArches(false);
  /* floor label + row letters */
  function label(txt, w, h, font, col) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d');
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.font = font; x.fillStyle = col; x.fillText(txt, w / 2, h / 2);
    var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
  }
  var labelsFor = [], labelsOn = false;
  function mkLabels() {
    var tl = label('الشاشة', 512, 128, '800 64px Cairo, sans-serif', '#9eeaff');
    var bar = new T.Mesh(new T.PlaneGeometry(10, 2.5), new T.MeshBasicMaterial({ map: tl, transparent: true, depthWrite: false }));
    bar.rotation.x = -Math.PI / 2; bar.position.set(0, 0.08, 9.0); scene.add(bar); labelsFor.push(bar);
    var glow = new T.Mesh(new T.PlaneGeometry(17.5, 0.06), accMat()); glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.09, 10.2); scene.add(glow); labelsFor.push(glow);
    for (var r = 0; r < ROWS; r++) [-1, 1].forEach(function (sg) {
      var sp = new T.Sprite(new T.SpriteMaterial({ map: label(ROWL[r], 64, 64, '800 40px Cairo, sans-serif', '#9eeaff'), transparent: true, depthWrite: false }));
      sp.scale.set(0.8, 0.8, 1); sp.position.set(sg * 8.35, r * RISE + 0.9, Z0 + r * RD); scene.add(sp); labelsFor.push(sp);
    });
    labelsFor.forEach(function (o) { o.visible = labelsOn; });
  }

  /* ---- real cinema seat geometry: rounded, cupped cushion, tilted back, headrest, armrests ---- */
  function rbox(w, h, d, rad, seg) {
    var g = new T.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, nm = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
    var hw = w / 2 - rad, hh = h / 2 - rad, hd = d / 2 - rad;
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.set(clamp(v.x, -hw, hw), clamp(v.y, -hh, hh), clamp(v.z, -hd, hd)); n.copy(v).sub(c);
      if (n.lengthSq() > 1e-8) { n.normalize(); nm.setXYZ(i, n.x, n.y, n.z); v.copy(c).addScaledVector(n, rad); p.setXYZ(i, v.x, v.y, v.z); }
    }
    return g;
  }
  function part(g, rx, x, y, z, col) { if (rx) g.rotateX(rx); g.translate(x, y, z); return { g: g, col: col }; }
  function merge(list) {
    var pos = [], nor = [], colr = [];
    list.forEach(function (it) {
      var g = it.g.toNonIndexed(), p = g.attributes.position, nm = g.attributes.normal;
      for (var i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nm.getX(i), nm.getY(i), nm.getZ(i)); colr.push(it.col[0], it.col[1], it.col[2]); }
    });
    var o = new T.BufferGeometry();
    o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new T.Float32BufferAttribute(colr, 3));
    return o;
  }
  var W1 = [1, 1, 1], DK = [0.1, 0.11, 0.13], MD = [0.2, 0.22, 0.25];
  var cush = rbox(0.46, 0.18, 0.52, 0.075, 6); (function () { var p = cush.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i) / 0.23, y = p.getY(i); if (y > 0) p.setY(i, y - 0.05 * (1 - x * x) * (p.getZ(i) < 0.15 ? 1 : 0.4) + 0.035 * x * x); } cush.computeBoundingSphere(); })();
  var bk = rbox(0.5, 0.66, 0.16, 0.075, 6); (function () { var p = bk.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i) / 0.25; p.setZ(i, p.getZ(i) - 0.07 * x * x * x * x - 0.02 * x * x); } })();
  var hdG = rbox(0.34, 0.22, 0.14, 0.07, 5); (function () { var p = hdG.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i) / 0.17; p.setZ(i, p.getZ(i) - 0.04 * x * x); } })();
  var shellGeo = merge([
    part(cush, 0.05, 0, 0.37, -0.02, W1),
    part(bk, 0.2, 0, 0.8, 0.27, W1),
    part(hdG, 0.2, 0, 1.2, 0.36, W1)
  ]);
  var trimGeo = merge([
    part(rbox(0.52, 0.06, 0.56, 0.02, 2), 0, 0, 0.16, 0.02, DK),
    part(rbox(0.22, 0.2, 0.3, 0.05, 3), 0, 0, 0.26, 0.04, DK),
    part(rbox(0.46, 0.64, 0.05, 0.02, 3), 0.2, 0, 0.78, 0.4, DK),
    part(rbox(0.1, 0.12, 0.54, 0.045, 4), 0, -0.31, 0.56, 0.02, MD),
    part(rbox(0.1, 0.12, 0.54, 0.045, 4), 0, 0.31, 0.56, 0.02, MD),
    part(rbox(0.05, 0.3, 0.12, 0.02, 2), 0, -0.31, 0.38, 0.2, DK),
    part(rbox(0.05, 0.3, 0.12, 0.02, 2), 0, 0.31, 0.38, 0.2, DK),
    part(rbox(0.5, 0.08, 0.2, 0.03, 3), 0.25, 0, 0.2, -0.4, DK)
  ]);
  var ledG = merge([
    part(new T.BoxGeometry(0.02, 0.012, 0.48), 0, -0.31, 0.628, 0.02, [1, 1, 1]),
    part(new T.BoxGeometry(0.02, 0.012, 0.48), 0, 0.31, 0.628, 0.02, [1, 1, 1]),
    part(new T.BoxGeometry(0.4, 0.014, 0.014), 0, 0, 0.4, -0.29, [1, 1, 1])
  ]);
  var N = S.seats.length;
  var seatShell = new T.InstancedMesh(shellGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 }), N);
  var seatTrim = new T.InstancedMesh(trimGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 }), N);
  var ledMat = new T.MeshBasicMaterial({ color: 0x9ff3ff, toneMapped: false });
  var seatLed = new T.InstancedMesh(ledG, ledMat, N); seatLed.count = 0;
  var haloMat = new T.MeshBasicMaterial({ color: ACC, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false });
  var haloG = new T.CircleGeometry(0.78, 28); haloG.rotateX(-Math.PI / 2); haloG.translate(0, 0.19, 0.05);
  var halo = new T.InstancedMesh(haloG, haloMat, N); halo.count = 0;
  var hitG = new T.BoxGeometry(0.78, 1.4, 0.95); hitG.translate(0, 0.7, 0.1);
  var hit = new T.InstancedMesh(hitG, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), N);
  var headG = new T.SphereGeometry(0.14, 12, 10); headG.translate(0, 1.0, 0.1);
  var bodyG = new T.CapsuleGeometry(0.17, 0.3, 4, 10); bodyG.scale(1.25, 1, 0.7); bodyG.translate(0, 0.72, 0.2);
  var peopleG = merge([{ g: headG, col: [1, 1, 1] }, { g: bodyG, col: [1, 1, 1] }]);
  var heads = new T.InstancedMesh(peopleG, new T.MeshStandardMaterial({ vertexColors: true, color: 0x0c0f13, roughness: 0.9 }), N);
  var m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), pv = new T.Vector3();
  S.seats.forEach(function (s) { q.setFromAxisAngle(up, s.yaw); pv.set(s.x, s.y, s.z); m4.compose(pv, q, one); seatShell.setMatrixAt(s.i, m4); seatTrim.setMatrixAt(s.i, m4); hit.setMatrixAt(s.i, m4); });
  [seatShell, seatTrim, seatLed, halo, hit, heads].forEach(function (o) { o.frustumCulled = false; scene.add(o); });
  var col = new T.Color(), hover = -1;
  GL.paintSeats = function () {
    var n = 0, last = null;
    S.seats.forEach(function (s) {
      var c = ZONES[s.zone].col, lf = 0.8 + 0.5 * Math.exp(-s.r / 6);
      var isSel = S.sel.indexOf(s.i) >= 0 && S.view !== 'seat';
      if (S.taken[s.i]) col.setRGB(0.035, 0.04, 0.05);
      else if (isSel) col.setRGB(0.45, 2.1, 2.6);
      else col.setRGB(c[0] * lf, c[1] * lf, c[2] * lf);
      if (hover === s.i && !S.taken[s.i] && !isSel) col.multiplyScalar(1.7);
      seatShell.setColorAt(s.i, col);
      if (isSel) { q.setFromAxisAngle(up, s.yaw); pv.set(s.x, s.y, s.z); m4.compose(pv, q, one); seatLed.setMatrixAt(n, m4); halo.setMatrixAt(n, m4); n++; last = s; }
    });
    seatShell.instanceColor.needsUpdate = true; seatLed.count = n; halo.count = n; seatLed.instanceMatrix.needsUpdate = true; halo.instanceMatrix.needsUpdate = true;
    if (last) { selLight.position.set(last.x, last.y + 1.4, last.z - 0.5); selLight.intensity = 14; } else selLight.intensity = 0;
  };
  GL.setTaken = function () {
    var n = 0;
    S.seats.forEach(function (s) {
      if (!S.taken[s.i]) return;
      q.setFromAxisAngle(up, s.yaw); pv.set(s.x, s.y, s.z); m4.compose(pv, q, one); heads.setMatrixAt(n++, m4);
    });
    heads.count = n; heads.instanceMatrix.needsUpdate = true; GL.paintSeats();
  };
  GL.setTaken();
  mkLabels(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { labelsFor.forEach(function (o) { scene.remove(o); }); labelsFor.length = 0; mkLabels(); });

  /* screen drawing */
  var film = FILMS[0], t0 = 0, showTitle = false;
  function drawScreen(time) {
    var w = sc.width, h = sc.height, f = film;
    var g = sx.createLinearGradient(0, 0, w, h); g.addColorStop(0, f.c1); g.addColorStop(1, '#05070a'); sx.fillStyle = g; sx.fillRect(0, 0, w, h);
    var rg = sx.createRadialGradient(w * (0.5 + 0.18 * Math.sin(time * 0.3)), h * 0.5, 10, w / 2, h * 0.5, w * 0.55); rg.addColorStop(0, f.c2); rg.addColorStop(1, 'rgba(0,0,0,0)');
    sx.globalAlpha = 0.42; sx.fillStyle = rg; sx.fillRect(0, 0, w, h); sx.globalAlpha = 1;
    var bg = sx.createLinearGradient(0, h * 0.3, 0, h); bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(1, 'rgba(0,0,0,.6)'); sx.fillStyle = bg; sx.fillRect(0, 0, w, h);
    if (showTitle) { sx.textAlign = 'center'; sx.direction = 'rtl'; sx.fillStyle = '#ffffff';
    sx.font = '800 118px Cairo, sans-serif'; sx.fillText(f.t, w / 2, h * 0.56);
    sx.font = '600 32px Cairo, sans-serif'; sx.fillStyle = 'rgba(255,255,255,.78)'; sx.fillText(f.g, w / 2, h * 0.56 + 58);
    sx.fillStyle = '#25d9ff'; sx.fillRect(w / 2 - 36, h * 0.56 + 82, 72, 4); }
    var sh = (time * 0.3 % 2) - 0.5; var lg = sx.createLinearGradient(sh * w - 160, 0, sh * w + 160, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,.1)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); sx.fillStyle = lg; sx.fillRect(0, 0, w, h);
    tex.needsUpdate = true;
  }
  GL.setFilm = function (f) { film = f; drawScreen(t0); };

  /* camera states */
  var vo = { x: 0, y: 0 }, drift = 1, look = new T.Vector3(), dpos = new T.Vector3(), camFov = { v: 45 }, mouse = { x: 0, y: 0 };
  function aspect() { return innerWidth / innerHeight; }
  function fit(target, dir, fov, halfW, halfH) {
    var a = aspect(), tv = Math.tan(fov * Math.PI / 360);
    var d = Math.max(halfW / (tv * a), halfH / tv);
    return { pos: target.clone().add(dir.clone().normalize().multiplyScalar(d)), look: target, fov: fov };
  }
  function stateCam(name) {
    var P = new T.Vector3(0, 0, 0);
    if (name === 'hero' || name === 'ticket') { var ha = aspect() < 0.9; return fit(new T.Vector3(0, ha ? 2.6 : 3, 12.5), new T.Vector3(0, 0.62, 0.78), ha ? 54 : 42, ha ? 9.5 : 16, ha ? 12 : 9.5); }
    if (name === 'pick') { var pa = aspect() < 0.9; return fit(new T.Vector3(0, 5.2, 4), new T.Vector3(0, 0.28, 1), pa ? 62 : 50, pa ? 10.5 : 12.5, 8); }
    if (name === 'map') { var ma = aspect() < 0.9; return fit(new T.Vector3(0, 0.9, Z0 + (ROWS - 1) / 2 * RD + 0.4), new T.Vector3(0, ma ? 1.0 : 0.8, ma ? 0.34 : 0.62), 46, ma ? 7.9 : 11.2, ma ? 6.6 : 7.6); }
    return fit(new T.Vector3(0, 0, 15), new T.Vector3(0, 1, 0.1), 42, 17.5, 17);
  }
  function panelOffset() {
    var el = document.querySelector('.panel:not([hidden])');
    if (!el || S.view === 'seat' && S.step === 'seat') return { x: 0, y: innerWidth < 900 ? (el ? el.offsetHeight * 0.3 : 0) : 0 };
    if (innerWidth >= 900) return { x: (el.offsetWidth + (56)) * 0.5, y: 0 };
    return { x: 0, y: Math.min(el.offsetHeight, innerHeight * 0.62) * 0.5 };
  }
  function applyVO() { camera.setViewOffset(innerWidth, innerHeight, vo.x, vo.y, innerWidth, innerHeight); }
  function setCam(c) { camera.position.copy(c.pos); camera.fov = c.fov; camera.lookAt(c.look); look.copy(c.look); camera.updateProjectionMatrix(); applyVO(); }

  var cur = null, flight = null, lastPos = new T.Vector3(), speed = 0, curName = 'hero';
  function fly(c, dur, posPts, lookPts, ease, drf, name) {
    if (flight) flight.kill();
    curName = name || curName;
    var from = { pos: camera.position.clone(), look: look.clone(), fov: camera.fov };
    var pp = [from.pos].concat(posPts || []).concat([c.pos]);
    var lp = [from.look].concat(lookPts || []).concat([c.look]);
    if (pp.length < 3) pp.splice(1, 0, from.pos.clone().lerp(c.pos, 0.5));
    if (lp.length < 3) lp.splice(1, 0, from.look.clone().lerp(c.look, 0.5));
    var cp = new T.CatmullRomCurve3(pp, false, 'catmullrom', 0.5), cl = new T.CatmullRomCurve3(lp, false, 'catmullrom', 0.5);
    var o = { p: 0 }, tp = panelOffset();
    flight = gs().to(o, {
      p: 1, duration: dur, ease: ease || 'power2.inOut',
      onUpdate: function () {
        camera.position.copy(cp.getPoint(o.p)); look.copy(cl.getPoint(o.p)); camera.lookAt(look);
        camera.fov = from.fov + (c.fov - from.fov) * o.p; camera.updateProjectionMatrix();
      }
    });
    gs().to(vo, { x: tp.x, y: tp.y, duration: Math.min(dur, 1.4), ease: 'power2.inOut', onUpdate: applyVO });
    gs().to(DR, { v: drf === undefined ? 1 : drf, duration: dur });
  }
  var DR = { v: 1 };
  GL.to = function (name) {
    gs().to(screenMat.color, { r: 0.69, g: 0.67, b: 0.64, duration: 0.8 });
    showTitle = name === 'pick'; labelsOn = false; labelsFor.forEach(function (o) { o.visible = false; }); GL.paintSeats();
    var c = stateCam(name), pk = name === 'pick';
    S.view = 'map'; halo.visible = seatLed.visible = selLight.visible = true; setArches(name === 'pick');
    fly(c, name === 'hero' ? 2.2 : 1.8, null, null, 'power2.inOut', pk ? 0.6 : 1, name);
  };
  GL.dive = function () {
    showTitle = true; GL.paintSeats();
    labelsOn = true; labelsFor.forEach(function (o) { o.visible = true; });
    gs().to(screenMat.color, { r: 0.69, g: 0.67, b: 0.64, duration: 0.8 });
    var map = stateCam('map'), A = camera.position.clone();
    var pos = [new T.Vector3(0, 11, 26), new T.Vector3(0, 7.5, 17), new T.Vector3(0, 5.2, 10.5), new T.Vector3(0, 6.5, 14)];
    var lk = [new T.Vector3(0, 6, 0), new T.Vector3(0, 5.9, 0), new T.Vector3(0, 5.9, 0), new T.Vector3(0, 4, 8)];
    setArches(true); fly(map, 3.4, pos, lk, 'power2.inOut', 0.3, 'map');
    gs().delayedCall(3.3, function () { if (S.step === 'seat') setArches(false); });
  };
  GL.toMap = function () { halo.visible = seatLed.visible = selLight.visible = true; GL.paintSeats(); showTitle = true; labelsFor.forEach(function (o) { o.visible = true; }); gs().to(screenMat.color, { r: 0.69, g: 0.67, b: 0.64, duration: 0.8 }); setArches(false); var c = stateCam('map'); fly(c, 1.3, null, null, 'power3.inOut', 0.3, 'map'); };
  GL.toSeat = function (s) {
    gs().to(screenMat.color, { r: 0.4, g: 0.38, b: 0.36, duration: 0.8 });
    var a = aspect(), eye = new T.Vector3(s.x, s.y + 1.62, s.z + 0.55);
    setArches(false); labelsOn = false; labelsFor.forEach(function (o) { o.visible = false; }); var sd = new T.Vector3(0, 3.3, 0); halo.visible = false; seatLed.visible = false; selLight.visible = false; GL.paintSeats();
    fly({ pos: eye, look: sd, fov: a < 0.9 ? 74 : 62 }, 1.7, null, null, 'power3.inOut', 0, 'seat');
  };

  /* picking */
  var rc = new T.Raycaster(), ndc = new T.Vector2(), down = null;
  function pick(ev) {
    var r = canvas.getBoundingClientRect();
    ndc.set((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    rc.setFromCamera(ndc, camera);
    var h = rc.intersectObject(hit)[0];
    return h && h.instanceId !== undefined ? h.instanceId : -1;
  }
  canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', function (e) {
    if (!down) return; var moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
    if (moved > 8 || S.step !== 'seat' || S.view !== 'map') return;
    var i = pick(e); if (i >= 0) toggleSeat(i);
  });
  canvas.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5;
    if (S.step === 'seat' && S.view === 'map' && e.pointerType === 'mouse') {
      var i = pick(e); if (i !== hover) { hover = i; canvas.style.cursor = i >= 0 && !S.taken[i] ? 'pointer' : 'default'; GL.paintSeats(); }
    }
  });

  /* loop */
  var clock = new T.Clock(), accum = 0, running = true;
  document.addEventListener('visibilitychange', function () { running = !document.hidden; if (running) loop(); });
  var streaks = $('#streaks');
  function loop() {
    if (!running) return; requestAnimationFrame(loop);
    var dt = Math.min(clock.getDelta(), 0.1); t0 += dt; accum += dt;
    if (accum > 1 / 24) { drawScreen(t0); accum = 0; }
    var d = DR.v;
    dpos.set(Math.sin(t0 * 0.25) * 1.2 * d + mouse.x * 1.4 * d, Math.sin(t0 * 0.18) * 0.5 * d, Math.cos(t0 * 0.22) * 0.8 * d);
    if (!flight || !flight.isActive()) { camera.position.add(dpos); camera.lookAt(look); camera.position.sub(dpos); }
    else camera.position.add(dpos), camera.lookAt(look), camera.position.sub(dpos);
    var sp = camera.position.distanceTo(lastPos) / Math.max(dt, 0.001); lastPos.copy(camera.position);
    speed += (sp - speed) * 0.3;
    var bl = clamp((speed - 4) * 0.22, 0, 7), so = clamp((speed - 10) / 38, 0, 0.8);
    canvas.style.filter = bl > 0.3 ? 'blur(' + bl.toFixed(1) + 'px) brightness(' + (1 + so * 0.25).toFixed(2) + ')' : 'none';
    streaks.style.opacity = so.toFixed(2);
    haloMat.opacity = 0.38 + 0.16 * Math.sin(t0 * 3.2); ledMat.color.setRGB(0.6 + 0.4 * Math.sin(t0 * 3.2), 1, 1);
    renderer.render(scene, camera);
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false); camera.aspect = aspect();
    var c = curName === 'seat' ? null : stateCam(curName), tp = panelOffset(); vo.x = tp.x; vo.y = tp.y;
    if (c && (!flight || !flight.isActive())) { camera.position.copy(c.pos); look.copy(c.look); camera.fov = c.fov; }
    camera.updateProjectionMatrix(); applyVO();
  }
  window.addEventListener('resize', resize);
  var c0 = stateCam('pick'); showTitle = true; setArches(true); setCam(c0); lastPos.copy(camera.position);
  var tp0 = panelOffset(); vo.x = tp0.x; vo.y = tp0.y; applyVO();
  /* hero entrance: start high, settle */
  camera.position.y += 14; camera.position.z += 8; camera.updateMatrixWorld();
  fly(c0, 2.8, null, null, 'power3.out', 0.6, 'pick');
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 100px Cairo'), document.fonts.load('600 30px Cairo')]).then(function () { drawScreen(t0); });
  drawScreen(0); loop();
  GL.renderer = renderer; GL.camera = camera;
}

/* ---------- boot ---------- */
function boot() {
  bind(); buildPick();
  var hero = document.querySelectorAll('#p-pick .brand-h, #p-pick .lead2, #p-pick h2, #p-pick .rail, #p-pick .when, #p-pick .cta');
  function start3d() {
    try { initGL(); S.gl = true; } catch (e) { S.gl = false; if (window.console) console.warn('3D unavailable, using flat seat map', e); }
    pickFilm(0); setSteps(2);
    if (gs()) gs().from(hero, { y: 28, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out', delay: 0.15 });
  }
  if (document.readyState === 'complete') start3d(); else window.addEventListener('load', start3d);
  window.__hilal = { v: V, S: S, go: go, pickFilm: pickFilm, toggleSeat: toggleSeat, viewFrom: viewFrom, viewMap: viewMap, GL: GL };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
