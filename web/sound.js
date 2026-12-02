"use strict";

// Sound of the journey, synthesized with the Web Audio API (no audio files).
// Rule: the same neutral click follows every answer, whatever was chosen, so
// the sound never rewards or punishes a choice and cannot bias the measurement.
const Sound = (() => {
  // D dorian, the journey melody walks through it one note per stage.
  const SCALE = [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];
  const WALK = [0, 2, 4, 3, 5, 4, 2, 3, 1, 4, 6, 5, 3, 4, 2, 0, 3, 5, 7, 6, 4, 2, 4];

  let ctx = null;
  let master = null;
  let wind = null;
  let on = localStorage.getItem("heurystyka-sound") !== "off";
  const plucks = new Map();
  let noise = null;

  function init() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = on ? 0.7 : 0;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // Karplus–Strong plucked string: a burst of noise fed back through an
  // averaging delay line of one period. Buffers are cached per pitch.
  function pluckBuffer(freq) {
    if (plucks.has(freq)) return plucks.get(freq);
    const sr = ctx.sampleRate;
    const n = Math.round(sr / freq);
    const buf = ctx.createBuffer(1, Math.round(sr * 1.6), sr);
    const y = buf.getChannelData(0);
    for (let i = 0; i < n; i++) y[i] = Math.random() * 2 - 1;
    for (let i = n; i < y.length; i++) y[i] = 0.996 * 0.5 * (y[i - n] + y[i - n + 1]);
    plucks.set(freq, buf);
    return buf;
  }

  function pluck(freq, at = 0, vol = 0.25) {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = pluckBuffer(freq);
    const g = ctx.createGain();
    g.gain.value = vol;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3200;
    src.connect(lp).connect(g).connect(master);
    src.start(ctx.currentTime + at);
  }

  // A short filtered noise burst: a hoof, a wheel knock, a click.
  function knock(freq, at = 0, vol = 0.3, len = 0.05, q = 6) {
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(bp).connect(g).connect(master);
    src.start(t, Math.random() * 0.5, len + 0.02);
  }

  // Wind over the road: looped noise through a low-pass filter whose cutoff
  // slowly breathes.
  function startWind() {
    if (!ctx || wind) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const depth = ctx.createGain();
    depth.gain.value = 180;
    lfo.connect(depth).connect(lp.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 2.5);
    src.connect(lp).connect(g).connect(master);
    src.start();
    lfo.start();
    wind = { src, lfo, g };
  }

  function stopWind() {
    if (!wind) return;
    const { src, lfo, g } = wind;
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    src.stop(t + 1.6);
    lfo.stop(t + 1.6);
    wind = null;
  }

  return {
    get on() { return on; },
    toggle() {
      on = !on;
      localStorage.setItem("heurystyka-sound", on ? "on" : "off");
      init();
      if (master) master.gain.setTargetAtTime(on ? 0.7 : 0, ctx.currentTime, 0.05);
      return on;
    },
    // The player sets off: wind and a first chord.
    start() {
      init();
      startWind();
      pluck(SCALE[0], 0, 0.2);
      pluck(SCALE[4], 0.08, 0.16);
    },
    // A new stage: the wagon rolls on (two hoof beats) and the next note sounds.
    stage(i) {
      knock(520, 0, 0.22);
      knock(680, 0.13, 0.16);
      pluck(SCALE[WALK[i % WALK.length]], 0.22, 0.2);
    },
    // Any answer, always the same.
    click() { knock(1900, 0, 0.25, 0.035, 10); },
    // The journey ends: an arpeggio up the scale.
    finish() {
      stopWind();
      [0, 2, 4, 7].forEach((n, k) => pluck(SCALE[n], k * 0.14, 0.22));
    },
    error() { pluck(146.83, 0, 0.25); },
  };
})();
