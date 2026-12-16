(function () {
'use strict';

var S = window.SITE;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var preview = /[?&]preview\b/.test(location.search);
var COLORS = ['#E8A7B8', '#C9A7E0', '#F2D29B', '#FFF4E8'];
var NS = 'http://www.w3.org/2000/svg';
document.documentElement.classList.add('js');

/* ---------------- toast ---------------- */
var toastT;
function toast(msg, ms) {
  var t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(function () { t.classList.remove('on'); }, ms || 3400);
}

/* ---------------- confetti ---------------- */
var fx = $('#fx'), fc = fx.getContext('2d'), parts = [], fxOn = false;
function fitFx() {
  var r = Math.min(window.devicePixelRatio || 1, 2);
  fx.width = Math.round(innerWidth * r);
  fx.height = Math.round(innerHeight * r);
  fc.setTransform(r, 0, 0, r, 0, 0);
}
fitFx();
addEventListener('resize', fitFx);
function fxTick() {
  fc.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(function (p) { return p.l > 0; });
  parts.forEach(function (p) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.vx *= 0.992; p.l--;
    fc.globalAlpha = Math.max(0, Math.min(1, p.l / 30));
    fc.fillStyle = p.c;
    fc.fillRect(p.x, p.y, p.s, p.s * 1.4);
  });
  fc.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(fxTick);
  else { fxOn = false; fc.clearRect(0, 0, innerWidth, innerHeight); }
}
function burst(x, y, n) {
  n = n || 70;
  if (reduce) n = Math.min(n, 18);
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.283, v = 2 + Math.random() * 6;
    var life = 70 + Math.random() * 50;
    parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, l: life, c: COLORS[i % 4], s: 2 + Math.random() * 3 });
  }
  if (!fxOn) { fxOn = true; requestAnimationFrame(fxTick); }
}

/* ---------------- falling petals ---------------- */
(function () {
  var pc = $('#petals');
  var n = innerWidth < 600 ? 14 : 22;
  for (var i = 0; i < n; i++) {
    var p = document.createElement('div');
    p.className = 'petal';
    p.style.left = Math.random() * 100 + '%';
    p.style.background = COLORS[i % 3];
    p.style.animationDuration = (9 + Math.random() * 9) + 's';
    p.style.animationDelay = (-Math.random() * 14) + 's';
    p.style.width = (8 + Math.random() * 8) + 'px';
    p.style.height = (11 + Math.random() * 9) + 'px';
    pc.appendChild(p);
  }
})();

/* ---------------- music (built in "Royal Blossom"; optional MP3) ---------------- */
var Music = (function () {
  var RB = window.RoyalBlossom, cfg = S.music || {};
  var vol = cfg.volume == null ? 0.85 : cfg.volume;
  var M = { want: false, userPaused: false, playing: false, resumeAfter: false, mode: 'synth', btn: $('#musicBtn') };
  var ac = null, bus = null, timer = null, suspendT = null, nextT = 0, bar = 0, state = { prev: null };
  var audio = null, fileFailed = !cfg.file;

  function setUi(on) { M.playing = on; M.btn.classList.toggle('on', on); }
  M.setUi = setUi;

  /* ----- synth engine ----- */
  function getCtx() {
    if (ac) return ac;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C || !RB) return null;
    try { ac = new C(); } catch (e) { ac = null; }
    return ac;
  }
  function pump() {
    if (!ac || ac.state === 'closed') return;
    while (nextT < ac.currentTime + 3) {
      RB.scheduleBar(ac, bus, nextT, bar, state);
      nextT += RB.BAR_SECONDS; bar++;
    }
  }
  function synthPlay() {
    var c = getCtx();
    if (!c) return false;
    clearTimeout(suspendT);
    try { c.resume(); } catch (e) {}
    if (!bus) {
      bus = RB.makeBus(c, c.destination, vol);
      nextT = c.currentTime + 0.15; bar = 0; state.prev = null;
    }
    pump();
    clearInterval(timer);
    timer = setInterval(pump, 500);
    var t = c.currentTime;
    bus.master.gain.cancelScheduledValues(t);
    bus.master.gain.setValueAtTime(Math.max(bus.master.gain.value, 0.0001), t);
    bus.master.gain.linearRampToValueAtTime(bus.volume, t + 1.2);
    setUi(true);
    return true;
  }
  function synthPause() {
    if (!ac || !bus) { setUi(false); return; }
    var t = ac.currentTime;
    bus.master.gain.cancelScheduledValues(t);
    bus.master.gain.setValueAtTime(Math.max(bus.master.gain.value, 0.0001), t);
    bus.master.gain.linearRampToValueAtTime(0.0001, t + 0.3);
    clearInterval(timer);
    clearTimeout(suspendT);
    suspendT = setTimeout(function () { try { ac.suspend(); } catch (e) {} }, 380);
    setUi(false);
  }

  /* ----- optional MP3 engine (only if S.music.file is set and loads) ----- */
  function filePlay() {
    if (fileFailed) return false;
    try {
      if (!audio) {
        audio = new Audio(cfg.file);
        audio.loop = true; audio.preload = 'auto'; audio.volume = Math.min(1, vol);
        audio.addEventListener('error', fileFell);
      }
      var p = audio.play();
      if (p && p.catch) p.catch(fileFell);
      M.mode = 'file';
      setUi(true);
      return true;
    } catch (e) { fileFell(); return false; }
  }
  function fileFell() {
    if (fileFailed) return;
    fileFailed = true; M.mode = 'synth';
    if (M.want && !M.userPaused) { if (!synthPlay()) setUi(false); }
  }

  /* ----- public controls ----- */
  M.start = function () {
    M.want = true; M.userPaused = false;
    if (!filePlay() && !synthPlay()) setUi(false);
  };
  M.pause = function () {
    if (M.mode === 'file' && audio) { try { audio.pause(); } catch (e) {} setUi(false); }
    else synthPause();
  };
  M.toggle = function () {
    if (M.playing) { M.userPaused = true; M.want = false; M.pause(); }
    else M.start();
  };
  M.suspend = function () { M.resumeAfter = M.playing; if (M.playing) M.pause(); };
  M.resume = function () {
    if (M.resumeAfter && !M.userPaused) {
      if (M.mode === 'file' && audio) { try { audio.play(); setUi(true); } catch (e) {} }
      else synthPlay();
    }
    M.resumeAfter = false;
  };
  M.info = function () { return { mode: M.mode, ctx: ac ? ac.state : 'none', bars: bar, gain: bus ? bus.master.gain.value : 0 }; };

  M.btn.addEventListener('click', function () { M.toggle(); });
  return M;
})();

/* ---------------- lock screen ---------------- */
var lock = $('#lock'), openBtn = $('#openBtn'), cd = $('#cd');
var unlockAt = new Date(S.unlockAt).getTime();
var opened = false, lockTimer;
function pad(n) { return String(n); }
function updateLock() {
  var t = unlockAt - Date.now();
  if (t <= 0 || preview) {
    cd.hidden = true;
    $('#lockSub').textContent = t <= 0 ? 'The moment is here. Happy Birthday!' : 'Tap below to open';
    openBtn.hidden = false;
    if (preview && t > 0) $('#previewNote').hidden = false;
    clearInterval(lockTimer);
    return;
  }
  $('#cdD').textContent = pad(Math.floor(t / 864e5));
  $('#cdH').textContent = pad(Math.floor(t / 36e5) % 24);
  $('#cdM').textContent = pad(Math.floor(t / 6e4) % 60);
  $('#cdS').textContent = pad(Math.floor(t / 1e3) % 60);
}
updateLock();
lockTimer = setInterval(updateLock, 1000);

openBtn.addEventListener('click', function () {
  if (opened) return;
  opened = true;
  Music.start();               /* started by her tap, so browsers allow sound */
  lock.classList.add('gone');
  document.body.classList.remove('locked');
  window.scrollTo(0, 0);
  setTimeout(function () { lock.hidden = true; }, 950);
  burst(innerWidth / 2, innerHeight / 2, 120);
  setTimeout(function () { burst(innerWidth * 0.25, innerHeight * 0.4, 70); }, 300);
  setTimeout(function () { burst(innerWidth * 0.75, innerHeight * 0.4, 70); }, 520);
});

/* ---------------- hero names ---------------- */
(function () {
  var nr = $('#nameRot'), i = 0;
  setInterval(function () {
    nr.classList.add('fade');
    setTimeout(function () { i = (i + 1) % S.names.length; nr.textContent = S.names[i]; nr.classList.remove('fade'); }, 450);
  }, 2800);
})();

/* ---------------- reveal on scroll ---------------- */
(function () {
  var els = $$('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
  }, { threshold: 0.08 });
  els.forEach(function (e) { io.observe(e); });
})();

/* ---------------- lightbox (photos + videos) ---------------- */
var lb = $('#lb'), lbMedia = $('#lbMedia'), lbCap = $('#lbCap'), lbCount = $('#lbCount'), lbBg = $('#lbBg');
var lbItems = [], lbIdx = 0, lbMode = 'photo', lbReturn = null;
function lbShow() {
  var it = lbItems[lbIdx];
  lbMedia.innerHTML = '';
  if (lbMode === 'photo') {
    var img = new Image();
    img.alt = it.caption || 'Naima';
    img.decoding = 'async';
    img.src = 'photos/' + it.file;
    lbMedia.appendChild(img);
    lbBg.style.backgroundImage = 'url("photos/' + it.file + '")';
  } else {
    var v = document.createElement('video');
    v.controls = true; v.playsInline = true; v.autoplay = true; v.preload = 'auto';
    v.setAttribute('playsinline', '');
    v.src = 'videos/' + it.file;
    v.addEventListener('error', function () { lbMedia.innerHTML = '<p class="soon">This video is not available yet.</p>'; });
    lbMedia.appendChild(v);
    lbBg.style.backgroundImage = 'none';
  }
  lbCap.textContent = it.caption || '';
  lbCount.textContent = (lbIdx + 1) + ' / ' + lbItems.length;
  var multi = lbItems.length > 1;
  $('#lbPrev').hidden = !multi; $('#lbNext').hidden = !multi;
}
function openLB(items, i, mode, returnTo) {
  lbItems = items; lbIdx = i; lbMode = mode; lbReturn = returnTo || null;
  if (mode === 'video') Music.suspend();
  lbShow();
  lb.hidden = false;
  document.body.classList.add('modal');
  $('#lbX').focus({ preventScroll: true });
}
function closeLB() {
  if (lb.hidden) return;
  lbMedia.innerHTML = '';
  lb.hidden = true;
  document.body.classList.remove('modal');
  if (lbMode === 'video') Music.resume();
  if (lbReturn && lbReturn.focus) { try { lbReturn.focus({ preventScroll: true }); } catch (e) {} }
}
function lbStep(d) {
  if (lbItems.length < 2) return;
  lbIdx = (lbIdx + d + lbItems.length) % lbItems.length;
  lbShow();
}
$('#lbX').addEventListener('click', closeLB);
$('#lbPrev').addEventListener('click', function () { lbStep(-1); });
$('#lbNext').addEventListener('click', function () { lbStep(1); });
lb.addEventListener('click', function (e) {
  if (e.target === lb || e.target === lbBg || e.target.classList.contains('lb-fig')) closeLB();
});
addEventListener('keydown', function (e) {
  if (lb.hidden) return;
  if (e.key === 'Escape') closeLB();
  else if (e.key === 'ArrowLeft') lbStep(-1);
  else if (e.key === 'ArrowRight') lbStep(1);
});
(function () {
  var x0 = null;
  lb.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (x0 == null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 55 && e.target.tagName !== 'VIDEO') lbStep(dx < 0 ? 1 : -1);
    x0 = null;
  }, { passive: true });
})();

/* ---------------- memory tree ---------------- */
(function () {
  var svg = $('#treeSvg');
  function mk(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }
  var R = 32;
  var rows = [
    { y: 50,  xs: [126, 200, 274] },
    { y: 116, xs: [89, 163, 237, 311] },
    { y: 182, xs: [52, 126, 200, 274, 348] },
    { y: 248, xs: [89, 163, 237, 311] }
  ];
  var pts = [];
  rows.forEach(function (r) { r.xs.forEach(function (x) { pts.push({ x: x, y: r.y }); }); });

  var defs = mk('defs', {});
  var glow = mk('radialGradient', { id: 'cg', cx: '50%', cy: '50%', r: '50%' }, defs);
  mk('stop', { offset: '0%', 'stop-color': '#E8A7B8', 'stop-opacity': '.20' }, glow);
  mk('stop', { offset: '100%', 'stop-color': '#E8A7B8', 'stop-opacity': '0' }, glow);
  mk('ellipse', { cx: 200, cy: 150, rx: 205, ry: 170, fill: 'url(#cg)' });
  mk('ellipse', { cx: 200, cy: 394, rx: 120, ry: 8, fill: '#F2D29B', opacity: '.25' });

  /* trunk + branches (drawn behind the photo leaves) */
  mk('path', { d: 'M178 396 C184 356 188 322 192 292 L208 292 C212 322 216 356 222 396 Z', fill: '#7a4a3a' });
  var bstyle = { stroke: '#7a4a3a', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' };
  [[89, 248], [163, 248], [237, 248], [311, 248]].forEach(function (t) {
    mk('path', Object.assign({ d: 'M200 304 Q' + ((200 + t[0]) / 2) + ' ' + ((304 + t[1]) / 2 + 6) + ' ' + t[0] + ' ' + t[1] }, bstyle));
  });
  [[52, 182], [126, 182], [200, 182], [274, 182], [348, 182], [89, 116], [311, 116], [200, 50]].forEach(function (t) {
    mk('path', Object.assign({ d: 'M200 292 Q' + ((200 + t[0]) / 2) + ' ' + ((292 + t[1]) / 2 - 10) + ' ' + t[0] + ' ' + t[1] }, bstyle));
  });

  S.photos.forEach(function (p, i) {
    var pt = pts[i];
    if (!pt) return;
    var g = mk('g', { 'class': 'leaf', tabindex: 0, role: 'button', 'aria-label': 'Open memory ' + (i + 1) + (p.caption ? ': ' + p.caption : '') });
    g.style.setProperty('--i', i);
    var inner = mk('g', { 'class': 'lf' }, g);
    var cp = mk('clipPath', { id: 'cp' + i }, defs);
    mk('circle', { cx: pt.x, cy: pt.y, r: R }, cp);
    mk('circle', { cx: pt.x, cy: pt.y, r: R + 3, fill: i % 3 === 0 ? '#E8A7B8' : i % 3 === 1 ? '#C9A7E0' : '#F2D29B' }, inner);
    var im = mk('image', { x: pt.x - R, y: pt.y - R, width: R * 2, height: R * 2, 'clip-path': 'url(#cp' + i + ')', preserveAspectRatio: 'xMidYMin slice' }, inner);
    im.setAttribute('href', 'photos/' + p.file);
    im.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', 'photos/' + p.file);
    mk('circle', { cx: pt.x, cy: pt.y, r: R, fill: 'none', stroke: '#FFF4E8', 'stroke-width': 1.4, opacity: '.8' }, inner);
    var open = function () { openLB(S.photos, i, 'photo', g); };
    g.addEventListener('click', open);
    g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
})();

/* ---------------- video tiles ---------------- */
(function () {
  var grid = $('#vgrid');
  function fmt(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  S.videos.forEach(function (v, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'vtile';
    b.setAttribute('aria-label', 'Play video ' + (i + 1) + (v.caption ? ': ' + v.caption : ''));
    b.innerHTML = '<video muted playsinline preload="metadata" src="videos/' + esc(v.file) + '#t=0.1"></video>' +
      '<span class="play">&#9654;</span><span class="vdur"></span><span class="vcap">' + esc(v.caption) + '</span>';
    var vid = b.querySelector('video');
    vid.addEventListener('loadedmetadata', function () { if (isFinite(vid.duration)) b.querySelector('.vdur').textContent = fmt(vid.duration); });
    vid.addEventListener('error', function () { b.classList.add('missing'); });
    b.addEventListener('click', function () {
      if (b.classList.contains('missing')) { toast('This video has not been added yet.'); return; }
      openLB(S.videos, i, 'video', b);
    });
    grid.appendChild(b);
  });
})();

/* ---------------- cake + birthday tune ---------------- */
var AC;
var TUNE = [[392,.75],[392,.25],[440,1],[392,1],[523,1],[494,2],[392,.75],[392,.25],[440,1],[392,1],[587,1],[523,2],[392,.75],[392,.25],[784,1],[659,1],[523,1],[494,1],[440,1.5],[698,.75],[698,.25],[659,1],[523,1],[587,1],[523,2]];
function playTune() {
  var Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return 0;
  try {
    AC = AC || new Ctx();
    if (AC.state === 'suspended') AC.resume();
    var t = AC.currentTime + 0.08, t0 = t;
    TUNE.forEach(function (n) {
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle'; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] * 0.5 - 0.02);
      o.connect(g); g.connect(AC.destination);
      o.start(t); o.stop(t + n[1] * 0.5);
      t += n[1] * 0.5;
    });
    return (t - t0) * 1000;
  } catch (e) { return 0; }
}
var blown = false;
function blow() {
  var svg = $('#cakeSvg'), btn = $('#blowBtn');
  if (blown) {                                   /* relight */
    blown = false; svg.classList.remove('out'); $('#wish').textContent = ''; btn.textContent = 'Blow the candles';
    return;
  }
  blown = true;
  svg.classList.add('out');
  $('#wish').textContent = 'May every wish come true, Naima';
  btn.textContent = 'Light them again';
  var r = svg.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + 30, 110);
  setTimeout(function () { burst(r.left + r.width * 0.3, r.top + 20, 60); burst(r.left + r.width * 0.7, r.top + 20, 60); }, 450);
  var ms = playTune();
  if (ms) { Music.suspend(); setTimeout(function () { Music.resume(); }, ms + 700); }
}
$('#cakeSvg').addEventListener('click', blow);
$('#blowBtn').addEventListener('click', blow);

/* ---------------- letter ---------------- */
(function () {
  var typed = $('#typed'), caret = $('#caret'), paper = $('#paper');
  var full = S.letter, i = 0, started = false, done = false, timer;
  function finish() { clearTimeout(timer); typed.textContent = full; caret.classList.add('off'); done = true; }
  function step() {
    typed.textContent = full.slice(0, i++);
    if (i <= full.length) timer = setTimeout(step, 17);
    else finish();
  }
  paper.addEventListener('click', function () { if (!done) finish(); });
  if (!('IntersectionObserver' in window)) { finish(); return; }
  new IntersectionObserver(function (en, ob) {
    if (en[0].isIntersecting && !started) { started = true; ob.disconnect(); if (reduce) finish(); else step(); }
  }, { threshold: 0.25 }).observe(paper);
})();

/* ---------------- finale ---------------- */
function flourish() {
  var Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    AC = AC || new Ctx();
    if (AC.state === 'suspended') AC.resume();
    var t = AC.currentTime + 0.05;
    [523.25, 659.25, 783.99, 880, 1046.5, 1318.5, 1568].forEach(function (hz, i) {
      [[1, 1], [2.76, 0.25]].forEach(function (p) {
        var o = AC.createOscillator(), g = AC.createGain(), st = t + i * 0.16;
        o.type = 'sine'; o.frequency.value = hz * p[0];
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.11 * p[1], st + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 1.8);
        o.connect(g); g.connect(AC.destination);
        o.start(st); o.stop(st + 1.9);
      });
    });
  } catch (e) {}
}
$('#fireBtn').addEventListener('click', function () {
  var k = 0;
  $('#finalMsg').textContent = 'Happy Birthday, Naima!';
  flourish();
  var iv = setInterval(function () {
    burst(70 + Math.random() * (innerWidth - 140), 90 + Math.random() * (innerHeight * 0.5), 90);
    if (++k > 11) clearInterval(iv);
  }, 340);
});

/* share with games.js */
window.NB = { S: S, $: $, $$: $$, esc: esc, burst: burst, toast: toast, Music: Music, reduce: reduce };
})();
