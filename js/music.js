/* ============================================================
   "ROYAL BLOSSOM" - the site's built-in background music.
   Made entirely in the browser (no files, no internet needed).
   A soft flute melody in Raag Bhoopali (C D E G A), a gentle
   tanpura-style drone, light tabla, and tiny bell sparkles.
   ============================================================ */
(function () {
'use strict';

var BPM = 84;
var BEAT = 60 / BPM;
var BAR_BEATS = 8;                    /* 8-beat cycle (Keherwa) */
var BAR_SECONDS = BEAT * BAR_BEATS;
var LOOP_BARS = 8;

var HZ = { C3: 130.81, G3: 196.00, C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.00, A4: 440.00,
           C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.00, C6: 1046.50, E6: 1318.51, G6: 1567.98 };

/* 8 bars of melody: [note, beats]. Each bar adds up to 8 beats. */
var MEL = [
  [['E4',2],['G4',1],['A4',2],['G4',1],['E4',2]],
  [['D4',1],['E4',1],['G4',2],['E4',1],['D4',1],['C4',2]],
  [['G4',2],['A4',1],['C5',2],['A4',1],['G4',2]],
  [['E4',1],['G4',1],['E4',1],['D4',1],['C4',4]],
  [['A4',2],['C5',1],['D5',2],['C5',1],['A4',2]],
  [['G4',1],['A4',1],['C5',2],['D5',2],['E5',2]],
  [['D5',1],['C5',1],['A4',2],['G4',1],['A4',1],['G4',2]],
  [['E4',1],['G4',1],['A4',1],['G4',1],['E4',2],['C4',2]]
];
var BELLS = ['C6', 'E6', 'G6', 'E6'];
var DRONE = ['G3', 'C4', 'C4', 'C3'];

var noiseCache = new WeakMap();
function noise(ac) {
  var b = noiseCache.get(ac);
  if (b) return b;
  b = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.5), ac.sampleRate);
  var d = b.getChannelData(0);
  for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseCache.set(ac, b);
  return b;
}

function makeReverb(ac) {
  var len = Math.floor(ac.sampleRate * 2.4);
  var buf = ac.createBuffer(2, len, ac.sampleRate);
  for (var c = 0; c < 2; c++) {
    var d = buf.getChannelData(c);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
  }
  var cv = ac.createConvolver();
  cv.buffer = buf;
  return cv;
}

/* Audio chain: input -> (dry + reverb) -> compressor -> master -> destination */
function makeBus(ac, dest, volume) {
  var input = ac.createGain();
  var comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
  var master = ac.createGain();
  master.gain.value = 0.0001;
  var rev = makeReverb(ac), wet = ac.createGain();
  wet.gain.value = 0.32;
  input.connect(comp);
  input.connect(rev); rev.connect(wet); wet.connect(comp);
  comp.connect(master); master.connect(dest);
  return { input: input, master: master, volume: volume == null ? 0.8 : volume };
}

/* --- instruments --- */
function flute(ac, bus, t, dur, hz, fromHz) {
  var o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
  var lfo = ac.createOscillator(), lg = ac.createGain();
  o.type = 'sine'; o2.type = 'triangle';
  o.frequency.setValueAtTime(fromHz || hz, t);
  o2.frequency.setValueAtTime((fromHz || hz) * 2, t);
  if (fromHz) {                                   /* little slide into the note (meend) */
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.07);
    o2.frequency.exponentialRampToValueAtTime(hz * 2, t + 0.07);
  }
  g2.gain.value = 0.16;
  lfo.frequency.value = 5.2;
  lg.gain.setValueAtTime(0, t);
  lg.gain.linearRampToValueAtTime(7, t + 0.45);   /* vibrato fades in, in cents */
  lfo.connect(lg); lg.connect(o.detune); lg.connect(o2.detune);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.21, t + 0.08);
  g.gain.setValueAtTime(0.21, Math.max(t + 0.09, t + dur - 0.14));
  g.gain.setTargetAtTime(0.0001, Math.max(t + 0.09, t + dur - 0.14), 0.06);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus.input);
  var end = t + dur + 0.45;
  lfo.start(t); o.start(t); o2.start(t);
  lfo.stop(end); o.stop(end); o2.stop(end);
  /* breath at the start of each note */
  var n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
  n.buffer = noise(ac);
  bp.type = 'bandpass'; bp.frequency.value = hz * 2.2; bp.Q.value = 0.9;
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.linearRampToValueAtTime(0.055, t + 0.012);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  n.connect(bp); bp.connect(ng); ng.connect(bus.input);
  n.start(t); n.stop(t + 0.25);
}

var droneWave = new WeakMap();
function pluck(ac, bus, t, hz, vol) {
  var w = droneWave.get(ac);
  if (!w) {
    var re = new Float32Array(9), im = new Float32Array(9);
    [0, 1, 0.62, 0.5, 0.34, 0.26, 0.17, 0.12, 0.08].forEach(function (a, i) { im[i] = a; });
    w = ac.createPeriodicWave(re, im);
    droneWave.set(ac, w);
  }
  var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
  o.setPeriodicWave(w); o.frequency.value = hz;
  f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(500, t + 2.4);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
  o.connect(f); f.connect(g); g.connect(bus.input);
  o.start(t); o.stop(t + 3.3);
}

function bass(ac, bus, t, vol) {
  var o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(170, t);
  o.frequency.exponentialRampToValueAtTime(68, t + 0.13);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  o.connect(g); g.connect(bus.input);
  o.start(t); o.stop(t + 0.55);
}
function tap(ac, bus, t, vol, hz) {
  var o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(hz * 0.88, t + 0.07);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  o.connect(g); g.connect(bus.input);
  o.start(t); o.stop(t + 0.14);
  var n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
  n.buffer = noise(ac);
  bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 1.2;
  ng.gain.setValueAtTime(vol * 0.5, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  n.connect(bp); bp.connect(ng); ng.connect(bus.input);
  n.start(t); n.stop(t + 0.06);
}

function bell(ac, bus, t, hz, vol) {
  [[1, 1], [2.76, 0.28]].forEach(function (p) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = hz * p[0];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * p[1], t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    o.connect(g); g.connect(bus.input);
    o.start(t); o.stop(t + 2.5);
  });
}

/* Schedule one 8-beat bar of the song starting at time t0.
   state = { prev: last flute note, so notes can slide into each other } */
function scheduleBar(ac, bus, t0, barIdx, state) {
  var b = barIdx % LOOP_BARS, t = t0, i;
  MEL[b].forEach(function (n) {
    var d = n[1] * BEAT, hz = HZ[n[0]];
    flute(ac, bus, t, d - 0.03, hz, state.prev && state.prev !== hz && n[1] <= 2 ? state.prev : null);
    state.prev = hz;
    t += d;
  });
  for (i = 0; i < BAR_BEATS; i++) pluck(ac, bus, t0 + i * BEAT, HZ[DRONE[i % 4]], i % 4 === 3 ? 0.085 : 0.06);
  if (barIdx >= 1) {                                  /* tabla joins after the first bar */
    bass(ac, bus, t0, 0.2);
    bass(ac, bus, t0 + 4 * BEAT, 0.16);
    tap(ac, bus, t0 + 2 * BEAT, 0.05, 520);
    tap(ac, bus, t0 + 6 * BEAT, 0.05, 520);
    tap(ac, bus, t0 + 3 * BEAT, 0.03, 700);
    tap(ac, bus, t0 + 7 * BEAT, 0.03, 700);
    tap(ac, bus, t0 + 7.5 * BEAT, 0.02, 700);
  }
  bell(ac, bus, t0, HZ[BELLS[b % 4]], 0.03);
  if (b % 2 === 1) bell(ac, bus, t0 + 4 * BEAT, HZ[BELLS[(b + 2) % 4]], 0.022);
}

window.RoyalBlossom = {
  BPM: BPM, BEAT: BEAT, BAR_SECONDS: BAR_SECONDS, LOOP_BARS: LOOP_BARS, MEL: MEL, HZ: HZ,
  makeBus: makeBus, scheduleBar: scheduleBar, bell: bell
};
})();
