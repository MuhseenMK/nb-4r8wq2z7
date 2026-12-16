(function () {
'use strict';
var NB = window.NB, S = NB.S, $ = NB.$, esc = NB.esc, burst = NB.burst;

function shuffle(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/* =====================================================
   1. MEMORY MATCH (her photos)
   ===================================================== */
(function () {
  var grid = $('#matchGrid'), stat = $('#matchStat');
  var open, moves, lockB, found;
  function build() {
    grid.innerHTML = '';
    open = []; moves = 0; lockB = false; found = 0;
    stat.textContent = 'Moves: 0';
    var deck = shuffle(S.matchPhotos.concat(S.matchPhotos));
    deck.forEach(function (file) {
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'mcard';
      c.setAttribute('aria-label', 'Hidden card');
      c.innerHTML = '<span class="face back">&#10022;</span><span class="face front"><img alt="" src="photos/' + esc(file) + '" loading="lazy"></span>';
      c.addEventListener('click', function () {
        if (lockB || c.classList.contains('flip')) return;
        c.classList.add('flip');
        open.push({ c: c, f: file });
        if (open.length === 2) {
          moves++; stat.textContent = 'Moves: ' + moves; lockB = true;
          if (open[0].f === open[1].f) {
            open.forEach(function (o) { o.c.classList.add('done'); });
            open = []; lockB = false; found++;
            if (found === S.matchPhotos.length) {
              stat.textContent = 'You did it in ' + moves + ' moves!';
              var r = grid.getBoundingClientRect();
              burst(r.left + r.width / 2, Math.max(120, r.top + 60), 110);
            }
          } else {
            setTimeout(function () {
              open.forEach(function (o) { o.c.classList.remove('flip'); });
              open = []; lockB = false;
            }, 850);
          }
        }
      });
      grid.appendChild(c);
    });
  }
  $('#matchReset').addEventListener('click', build);
  build();
})();

/* =====================================================
   2. QUIZ
   ===================================================== */
(function () {
  var box = $('#quiz'), qi = 0, score = 0;
  function render() {
    var q = S.quiz[qi];
    var opts = shuffle(q.options.map(function (t, i) { return { t: t, ok: i === q.answer }; }));
    box.innerHTML = '<div class="q-prog">Question ' + (qi + 1) + ' of ' + S.quiz.length + '</div>' +
      '<h4 class="q-text">' + esc(q.q) + '</h4><div class="q-opts"></div>' +
      '<div class="q-fb" aria-live="polite"></div><button type="button" class="btn small q-next" hidden></button>';
    var wrap = box.querySelector('.q-opts'), fb = box.querySelector('.q-fb'), next = box.querySelector('.q-next');
    opts.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'q-opt'; b.textContent = o.t;
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(wrap.children, function (x) { x.disabled = true; });
        if (o.ok) { b.classList.add('ok'); score++; fb.textContent = 'Yes! Spot on.'; }
        else {
          b.classList.add('bad');
          Array.prototype.forEach.call(wrap.children, function (x) {
            opts.forEach(function (oo) { if (oo.ok && oo.t === x.textContent) x.classList.add('ok'); });
          });
          fb.textContent = 'Not quite. Check the green one.';
        }
        next.textContent = qi + 1 < S.quiz.length ? 'Next question' : 'See my result';
        next.hidden = false;
      });
      wrap.appendChild(b);
    });
    next.addEventListener('click', function () {
      qi++;
      if (qi < S.quiz.length) render(); else result();
    });
  }
  function result() {
    var n = S.quiz.length, pct = score / n;
    var msg = pct === 1 ? S.quizResults.top : pct >= 0.5 ? S.quizResults.mid : S.quizResults.low;
    box.innerHTML = '<div class="q-prog">Your result</div><div class="q-score">' + score + ' / ' + n + '</div>' +
      '<p class="q-msg">' + esc(msg) + '</p><div class="row"><button type="button" class="btn small" id="quizAgain">Play again</button></div>';
    if (pct >= 0.5) { var r = box.getBoundingClientRect(); burst(r.left + r.width / 2, Math.max(120, r.top + 40), 100); }
    $('#quizAgain').addEventListener('click', function () { qi = 0; score = 0; render(); });
  }
  render();
})();

/* =====================================================
   3. CATCH THE COKE
   ===================================================== */
(function () {
  var cv = $('#catchCv'), cx = cv.getContext('2d');
  var W = 320, H = 440;
  var ov = $('#catchOv'), msg = $('#catchMsg'), go = $('#catchGo');
  var GOOD = ['🥤', '🍕', '🌯', '🍹'];   /* cup, pizza, shawarma-ish wrap, slush-ish drink */
  var BAD = '🌶️';                                                 /* hot pepper */
  var run = false, last = 0, left = 30000, spawn = 0, items = [], score = 0, px = W / 2, tx = W / 2, shake = 0;

  function fit() {
    var r = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * r; cv.height = H * r;
    cx.setTransform(r, 0, 0, r, 0, 0);
  }
  fit();

  function draw() {
    var g = cx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#3a1833'); g.addColorStop(1, '#150A12');
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    items.forEach(function (it) { cx.font = '30px serif'; cx.fillText(it.e, it.x, it.y); });
    cx.font = '46px serif';
    cx.fillText('🧺', px, H - 38 + (shake > 0 ? -4 : 0));
    cx.font = '600 15px Poppins, system-ui, sans-serif';
    cx.fillStyle = '#F2D29B'; cx.textAlign = 'left';
    cx.fillText('Score ' + score, 12, 20);
    cx.textAlign = 'right';
    cx.fillText(Math.max(0, Math.ceil(left / 1000)) + 's', W - 12, 20);
  }

  function pointer(e) {
    var r = cv.getBoundingClientRect();
    tx = Math.max(24, Math.min(W - 24, (e.clientX - r.left) / r.width * W));
  }
  cv.addEventListener('pointermove', pointer);
  cv.addEventListener('pointerdown', function (e) { pointer(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
  addEventListener('keydown', function (e) {
    if (!run) return;
    if (e.key === 'ArrowLeft') tx = Math.max(24, tx - 34);
    if (e.key === 'ArrowRight') tx = Math.min(W - 24, tx + 34);
  });

  function loop(ts) {
    if (!run) return;
    var dt = Math.min(50, ts - last); last = ts;
    left -= dt; spawn -= dt; if (shake > 0) shake -= dt;
    var elapsed = 30000 - left;
    if (spawn <= 0) {
      spawn = 560 - Math.min(260, elapsed / 110);
      var bad = Math.random() < 0.16;
      items.push({ x: 24 + Math.random() * (W - 48), y: -20, v: (1.8 + Math.random() * 1.2) * (1 + elapsed / 70000), e: bad ? BAD : GOOD[Math.floor(Math.random() * GOOD.length)], bad: bad });
    }
    px += (tx - px) * Math.min(1, dt / 60);
    items.forEach(function (it) {
      it.y += it.v * dt / 16.7;
      if (!it.dead && it.y > H - 66 && it.y < H - 16 && Math.abs(it.x - px) < 38) {
        it.dead = true;
        if (it.bad) { score = Math.max(0, score - 1); shake = 200; } else score++;
      } else if (it.y > H + 30) it.dead = true;
    });
    items = items.filter(function (i) { return !i.dead; });
    draw();
    if (left <= 0) end(); else requestAnimationFrame(loop);
  }
  function end() {
    run = false; draw();
    var m = score >= 24 ? 'Champion! The Coke supply is safe.' : score >= 12 ? 'Nice catch, Slay Queen!' : 'Warm-up round. Go again!';
    msg.textContent = 'Score: ' + score + '. ' + m;
    go.textContent = 'Play again';
    ov.hidden = false;
    if (score >= 12) { var r = cv.getBoundingClientRect(); burst(r.left + r.width / 2, Math.max(120, r.top + 80), 100); }
  }
  go.addEventListener('click', function () {
    items = []; score = 0; left = 30000; spawn = 0; px = tx = W / 2; shake = 0;
    ov.hidden = true; run = true; last = performance.now();
    requestAnimationFrame(loop);
  });
  draw();
})();

/* =====================================================
   4. PHOTO SLIDING PUZZLE (3 x 3, always solvable)
   ===================================================== */
(function () {
  var pz = $('#pz'), stat = $('#pzStat'), hint = $('#pzHint');
  var url = 'url("photos/' + S.puzzlePhoto + '")';
  var tiles = [], state = [], moves = 0, solved = false;
  hint.style.backgroundImage = url;

  function place() {
    state.forEach(function (id, pos) {
      var t = tiles[id];
      t.style.left = (pos % 3) * 33.3333 + '%';
      t.style.top = Math.floor(pos / 3) * 33.3333 + '%';
    });
  }
  function neighbours(e) {
    var r = Math.floor(e / 3), c = e % 3, n = [];
    if (r > 0) n.push(e - 3); if (r < 2) n.push(e + 3);
    if (c > 0) n.push(e - 1); if (c < 2) n.push(e + 1);
    return n;
  }
  function isSolved() { for (var i = 0; i < 9; i++) if (state[i] !== i) return false; return true; }
  function reset() {
    solved = false; moves = 0; pz.classList.remove('solved'); stat.textContent = 'Moves: 0';
    state = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    var e = 8, prev = -1;
    for (var k = 0; k < 160; k++) {
      var opts = neighbours(e).filter(function (p) { return p !== prev; });
      var p = opts[Math.floor(Math.random() * opts.length)];
      state[e] = state[p]; state[p] = 8; prev = e; e = p;
    }
    if (isSolved()) { reset(); return; }
    place();
  }
  function tap(id) {
    if (solved) return;
    var pos = state.indexOf(id), e = state.indexOf(8);
    if (neighbours(e).indexOf(pos) === -1) return;
    state[e] = id; state[pos] = 8;
    moves++; stat.textContent = 'Moves: ' + moves;
    place();
    if (isSolved()) {
      solved = true; pz.classList.add('solved');
      stat.textContent = 'Solved in ' + moves + ' moves!';
      var r = pz.getBoundingClientRect();
      burst(r.left + r.width / 2, Math.max(120, r.top + r.height / 3), 120);
    }
  }
  for (var id = 0; id < 9; id++) {
    (function (id) {
      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'pz-t' + (id === 8 ? ' gap' : '');
      t.style.backgroundImage = url;
      t.style.backgroundPosition = ((id % 3) * 50) + '% ' + (Math.floor(id / 3) * 50) + '%';
      t.setAttribute('aria-label', 'Puzzle piece ' + (id + 1));
      t.addEventListener('click', function () { tap(id); });
      pz.appendChild(t); tiles.push(t);
    })(id);
  }
  var peekT;
  $('#pzPeek').addEventListener('click', function () {
    hint.hidden = false; clearTimeout(peekT);
    peekT = setTimeout(function () { hint.hidden = true; }, 2500);
  });
  hint.addEventListener('click', function () { hint.hidden = true; });
  $('#pzShuffle').addEventListener('click', reset);
  reset();
})();

})();
