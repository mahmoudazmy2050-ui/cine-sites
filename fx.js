/*!
 * fx.js — مكتبة تأثيرات بصرية لمواقع جرّبها (نسخة 1)
 * 1) زجاج سائل في الناف بار  2) أثر صور ورا المؤشر  3) وضع الكشاف
 *
 * بدون أي مكتبات خارجية. تحترم prefers-reduced-motion، وتخفّف نفسها
 * على الموبايل والأجهزة الضعيفة. كل موقع بياخد نسخة خاصة بيه (self-contained).
 *
 * الاستخدام:
 *   <script src="fx.js" defer></script>
 *   أو بضبط من الموقع نفسه قبل السكربت:
 *   <script>window.FX_CFG = { glassTarget: '.nav-in', trailImages: ['img/a.jpg'] };</script>
 *
 * مفاتيح الاختبار (بتتشال لوحدها في الإنتاج): ?rm=1 يوقف الحركة، ?torch=1 يفتح الكشاف.
 */
(function () {
  'use strict';

  var W = window, D = document;
  if (W.__FX_LOADED) return;
  W.__FX_LOADED = true;

  var CFG = Object.assign({
    glass: true,
    glassTarget: null,      // selector للناف بار؛ لو فاضي بيدوّر لوحده
    glassInset: null,       // true = الناف بار نفسه بيبقى pill طايرة (header مثبت)
    ink: null,              // لون نص اختياري للناف بار
    trail: true,
    trailImages: null,      // روابط صور؛ لو فاضية بيجمع صور الصفحة أو يعمل بلاطات لون
    trailPalette: null,     // ألوان البلاطات لما مفيش صور
    trailStep: 105,         // المسافة بالبكسل بين صورة وصورة
    trailLife: 900,         // عمر الصورة بالمللي ثانية
    torch: true,
    torchRadius: 190,       // نصف قطر الضوء (بيزيد على الموبايل)
    torchLabel: 'وضع الكشاف',
    torchStart: false
  }, W.FX_CFG || {});

  var mqReduce = W.matchMedia('(prefers-reduced-motion: reduce)');
  var mqCoarse = W.matchMedia('(hover: none), (pointer: coarse)');
  var weak = ((navigator.hardwareConcurrency || 8) <= 4) || ((navigator.deviceMemory || 8) <= 2);
  var forceRM = /[?&]rm=1\b/.test(location.search);
  var forceTorch = /[?&]torch=1\b/.test(location.search);

  function reduced() { return mqReduce.matches || forceRM; }
  function isCoarse() { return mqCoarse.matches; }

  /* ---------------------------------------------------------------- CSS */
  var CSS = [
    ':root{--fx-blur:18px;--fx-radius:999px}',
    'html.fx-weak{--fx-blur:10px}',
    'html.fx-rm *{transition-duration:0s!important}',

    /* زجاج سائل */
    '.fx-glass{',
    '  background-image:radial-gradient(190px circle at var(--fx-mx,50%) var(--fx-my,50%),rgba(255,255,255,.26),rgba(255,255,255,0) 62%),',
    '    linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.045))!important;',
    '  background-color:rgba(12,16,28,.10)!important;',
    '  -webkit-backdrop-filter:blur(var(--fx-blur)) saturate(185%)!important;',
    '  backdrop-filter:blur(var(--fx-blur)) saturate(185%)!important;',
    '  border:1px solid rgba(255,255,255,.22)!important;',
    '  border-radius:var(--fx-radius)!important;',
    '  box-shadow:0 14px 40px rgba(2,6,20,.34),inset 0 1px 0 rgba(255,255,255,.55),inset 0 -16px 26px -18px rgba(255,255,255,.55)!important;',
    '  transition:background-color .35s ease,box-shadow .35s ease,transform .35s ease;',
    '}',
    '.fx-glass.fx-glass--inset{top:12px!important;left:12px!important;right:12px!important;bottom:auto!important;',
    '  padding:10px clamp(14px,3vw,22px)!important}',
    '.fx-glass .nav-in,.nav-in.fx-glass{height:auto!important;min-height:58px;padding:0 clamp(12px,2vw,20px)!important}',
    '.nav-in.fx-glass{width:min(1240px,calc(100% - 28px))!important;margin:12px auto!important}',
    'html.fx-scrolled .fx-glass{background-color:rgba(10,14,26,.30)!important;box-shadow:0 18px 46px rgba(2,6,20,.46),inset 0 1px 0 rgba(255,255,255,.6),inset 0 -16px 26px -18px rgba(255,255,255,.45)!important}',

    /* أثر الصور */
    '.fx-trail{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden}',
    '.fx-trail i{position:absolute;top:0;left:0;width:86px;height:112px;border-radius:12px;background-size:cover;background-position:center;',
    '  box-shadow:0 12px 30px rgba(0,0,0,.42),0 0 0 1px rgba(255,255,255,.16);will-change:transform,opacity;transform:translate3d(-999px,-999px,0)}',

    /* وضع الكشاف */
    '.fx-torch{position:fixed;inset:0;z-index:9000;pointer-events:none;opacity:0;transition:opacity .38s ease;',
    '  background:radial-gradient(circle 240px at var(--fx-tx,50%) var(--fx-ty,50%),rgba(4,6,12,0) 0,rgba(4,6,12,.55) 52%,rgba(3,5,10,.93) 100%)}',
    '.fx-torch.on{opacity:1}',
    '.fx-torch::after{content:"";position:absolute;inset:0;',
    '  background:radial-gradient(circle var(--fx-tr,190px) at var(--fx-tx,50%) var(--fx-ty,50%),rgba(255,236,190,.14),rgba(255,236,190,0) 72%);mix-blend-mode:screen}',
    '.fx-torch-btn{position:fixed;z-index:9010;bottom:max(16px,env(safe-area-inset-bottom));inset-inline-start:16px;display:inline-flex;align-items:center;gap:8px;',
    '  padding:11px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.24);background:rgba(12,16,28,.62);color:#fff;',
    '  font:600 13px/1 system-ui,"Segoe UI",Tahoma,sans-serif;cursor:pointer;backdrop-filter:blur(14px) saturate(160%);',
    '  -webkit-backdrop-filter:blur(14px) saturate(160%);box-shadow:0 10px 28px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.35);',
    '  transition:transform .2s ease,background .2s ease}',
    '.fx-torch-btn:hover{transform:translateY(-1px)}',
    '.fx-torch-btn[aria-pressed="true"]{background:rgba(255,214,130,.92);color:#12161f;border-color:rgba(255,255,255,.6)}',
    '.fx-torch-btn svg{width:15px;height:15px}',
    '.fx-torch-hint{position:fixed;z-index:9011;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 56px);inset-inline-start:16px;',
    '  padding:9px 14px;border-radius:12px;background:rgba(8,11,20,.86);color:#fff;font:500 12.5px/1.5 system-ui,"Segoe UI",Tahoma,sans-serif;',
    '  border:1px solid rgba(255,255,255,.16);opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none;max-width:74vw}',
    '.fx-torch-hint.on{opacity:1;transform:none}',
    '@media(max-width:760px){.fx-trail i{width:66px;height:86px}.fx-torch-btn{font-size:12.5px;padding:10px 14px}}',
    '@media(prefers-reduced-motion:reduce){.fx-glass,.fx-torch,.fx-torch-btn{transition:none!important}}'
  ].join('\n');

  function injectCSS() {
    if (D.getElementById('fx-style')) return;
    var s = D.createElement('style');
    s.id = 'fx-style';
    s.textContent = CSS;
    D.head.appendChild(s);
    D.documentElement.classList.add('fx');
    if (weak) D.documentElement.classList.add('fx-weak');
    if (reduced()) D.documentElement.classList.add('fx-rm');
  }

  /* -------------------------------------------------------- 1) الزجاج */
  function pickGlass() {
    if (CFG.glassTarget) return D.querySelector(CFG.glassTarget);
    return D.querySelector('.nav-in') ||
      D.querySelector('header.nav') ||
      D.querySelector('header[data-nav]') ||
      D.querySelector('header') ||
      D.querySelector('.nav');
  }

  function initGlass() {
    var el = pickGlass();
    if (!el) return null;
    el.classList.add('fx-glass');

    var inset = CFG.glassInset;
    if (inset === null) {
      var st = getComputedStyle(el);
      inset = st.position === 'fixed' && !el.classList.contains('nav-in');
    }
    if (inset) el.classList.add('fx-glass--inset');
    if (CFG.ink) el.style.setProperty('color', CFG.ink, 'important');

    var raf = 0, px = 0, py = 0;
    function apply() {
      raf = 0;
      el.style.setProperty('--fx-mx', px + 'px');
      el.style.setProperty('--fx-my', py + 'px');
    }
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });

    var lastY = -1;
    function onScroll() {
      var y = W.scrollY || D.documentElement.scrollTop || 0;
      if ((y > 24) !== (lastY > 24)) {
        D.documentElement.classList.toggle('fx-scrolled', y > 24);
      }
      lastY = y;
    }
    W.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return el;
  }

  /* ------------------------------------------------------ 2) أثر الصور */
  function collectImages() {
    var out = [], seen = {};
    var imgs = D.querySelectorAll('img');
    for (var i = 0; i < imgs.length && out.length < 8; i++) {
      var src = imgs[i].currentSrc || imgs[i].src;
      if (!src || seen[src]) continue;
      if (/^data:image\/svg/i.test(src)) continue;
      seen[src] = 1;
      out.push(src);
    }
    return out;
  }

  function initTrail() {
    if (!CFG.trail) return;
    if (isCoarse()) return;            // على التاتش مفيش ذيل صور
    if (reduced()) return;

    var imgs = CFG.trailImages && CFG.trailImages.length ? CFG.trailImages : collectImages();
    var pal = CFG.trailPalette || ['#7c4dff', '#31d7f0', '#ffd166', '#ff6b9a', '#8be28b'];
    var layer = D.createElement('div');
    layer.className = 'fx-trail';
    layer.setAttribute('aria-hidden', 'true');
    D.body.appendChild(layer);

    var pool = [], used = 0, idx = 0;
    var MAX = 8;

    function tile() {
      var el = pool[used % MAX];
      if (!el) {
        el = D.createElement('i');
        layer.appendChild(el);
        pool.push(el);
      }
      used++;
      if (imgs.length) {
        el.style.backgroundImage = 'url("' + imgs[idx++ % imgs.length] + '")';
      } else {
        var a = pal[idx++ % pal.length], b = pal[idx++ % pal.length];
        el.style.backgroundImage = 'linear-gradient(150deg,' + a + ',' + b + ')';
      }
      return el;
    }

    var lx = 0, ly = 0, first = true;
    var step = CFG.trailStep, life = CFG.trailLife;

    function drop(x, y) {
      var el = tile();
      var rot = (Math.random() * 16 - 8).toFixed(1);
      var sc = (0.82 + Math.random() * 0.3).toFixed(2);
      var dx = (Math.random() * 18 - 9).toFixed(1);
      el.style.transform = 'translate3d(' + (x - 43) + 'px,' + (y - 56) + 'px,0) rotate(' + rot + 'deg) scale(' + sc + ')';
      el.style.opacity = '0.95';
      if (el.animate) {
        el.animate([
          { opacity: 0.95, transform: el.style.transform },
          { opacity: 0, transform: 'translate3d(' + (x - 43 + dx) + 'px,' + (y - 56 + 26) + 'px,0) rotate(' + (rot * 1.6) + 'deg) scale(' + (sc * 0.82) + ')' }
        ], { duration: life, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      } else {
        el.style.transition = 'opacity ' + life + 'ms ease';
        setTimeout(function () { el.style.opacity = '0'; }, 30);
      }
    }

    W.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      if (first) { lx = e.clientX; ly = e.clientY; first = false; return; }
      var dx = e.clientX - lx, dy = e.clientY - ly;
      if (dx * dx + dy * dy < step * step) return;
      lx = e.clientX; ly = e.clientY;
      drop(e.clientX, e.clientY);
    }, { passive: true });
  }

  /* ------------------------------------------------------ 3) الكشاف */
  function initTorch() {
    if (!CFG.torch) return;

    var layer = D.createElement('div');
    layer.className = 'fx-torch';
    layer.setAttribute('aria-hidden', 'true');
    D.body.appendChild(layer);

    var btn = D.createElement('button');
    btn.type = 'button';
    btn.className = 'fx-torch-btn';
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 2h6l-1.2 4.2a2 2 0 0 1-1.9 1.4h-.9l1 4.6A5 5 0 0 1 17 17v4a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-4a5 5 0 0 1 4-4.9l1-4.6h-.9A2 2 0 0 1 9.2 6.2L8 2z"/></svg><span>' + CFG.torchLabel + '</span>';
    D.body.appendChild(btn);

    var hint = D.createElement('div');
    hint.className = 'fx-torch-hint';
    hint.textContent = isCoarse() ? 'حرّك إصبعك على الشاشة' : 'حرّك الماوس، والضغط على Esc يقفل';
    D.body.appendChild(hint);

    var on = false, r = CFG.torchRadius * (isCoarse() ? 1.35 : 1);
    var tx = W.innerWidth / 2, ty = W.innerHeight / 2;
    var t = 0, drift = 0, raf = 0, lastMove = Date.now();
    layer.style.setProperty('--fx-tr', r + 'px');

    function paint() {
      layer.style.setProperty('--fx-tx', tx + 'px');
      layer.style.setProperty('--fx-ty', ty + 'px');
    }

    function tick() {
      raf = 0;
      if (!on) return;
      if (!reduced() && Date.now() - lastMove > 2600) {
        // حركة ناعمة لما المؤشر يهدا
        t += 0.011;
        tx = W.innerWidth * (0.5 + 0.32 * Math.sin(t * 1.7));
        ty = W.innerHeight * (0.52 + 0.26 * Math.sin(t * 2.3 + 1.1));
        paint();
      }
      raf = requestAnimationFrame(tick);
    }

    function move(x, y) {
      tx = x; ty = y; lastMove = Date.now(); paint();
    }

    W.addEventListener('pointermove', function (e) { if (on) move(e.clientX, e.clientY); }, { passive: true });
    W.addEventListener('touchmove', function (e) {
      if (!on || !e.touches.length) return;
      move(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    function set(state, silent) {
      on = state;
      layer.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) {
        paint();
        lastMove = Date.now();
        if (!raf) raf = requestAnimationFrame(tick);
        if (!silent) {
          hint.classList.add('on');
          setTimeout(function () { hint.classList.remove('on'); }, 3200);
        }
      } else if (raf) {
        cancelAnimationFrame(raf); raf = 0;
        hint.classList.remove('on');
      }
    }

    btn.addEventListener('click', function () { set(!on); });
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && on) set(false); });

    if (CFG.torchStart || forceTorch) set(true, true);
  }

  /* ------------------------------------------------------------ تشغيل */
  function boot() {
    injectCSS();
    try { initGlass(); } catch (e) {}
    try { initTrail(); } catch (e) {}
    try { initTorch(); } catch (e) {}
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
