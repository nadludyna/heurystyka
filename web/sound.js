"use strict";

// The road's sounds, made in the browser (Web Audio), no files: a hoof on
// the dirt each time the horse puts one down, the wheels rumbling as fast as
// they turn, the whip at the start of a drive and the fair's bell on arrival.
// Nothing sounds on an answer: a sound must not tell one choice from another.
// The button in the header turns them off, and the page remembers it.

(() => {
  const KEY = "heurystyka-sound";
  const button = document.getElementById("sound");
  let on = (() => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } })();
  let ctx = null, out = null, noise = null, rumble = null;

  // Audio may start only after the player has touched the page.
  function wake() {
    if (ctx) return ctx.state === "suspended" ? ctx.resume() : null;
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ctx = new A();
    out = ctx.createGain();
    out.gain.value = on ? 0.55 : 0;
    out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  }
  addEventListener("pointerdown", wake, { capture: true });
  addEventListener("keydown", wake, { capture: true });
  const live = () => ctx && ctx.state === "running" && on;

  function burst(at, { gain, f, q = 1, type = "bandpass", len = 0.06, attack = 0.002 }) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    src.connect(filter).connect(g).connect(out);
    src.start(at, Math.random() * 0.5, len + 0.05);
  }

  function tone(at, { f, to = f, gain, len, type = "sine" }) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    o.frequency.exponentialRampToValueAtTime(to, at + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + len + 0.02);
  }

  // A hoof on a dirt road: a dull knock and the click of the shoe, the near
  // legs a little louder than the far ones.
  function step(near, a) {
    if (!live()) return;
    const at = ctx.currentTime, v = (near ? 1 : 0.7) * (0.5 + 0.5 * a), j = 0.92 + Math.random() * 0.16;
    tone(at, { f: 190 * j, to: 85 * j, gain: 0.32 * v, len: 0.09 });
    burst(at, { gain: 0.22 * v, f: 2100 * j, q: 3, len: 0.035 });
    burst(at + 0.004, { gain: 0.12 * v, f: 700 * j, q: 1.2, len: 0.07 });
  }

  // The wheels on the road: a low rumble as loud as the wagon is fast.
  function roll(pace) {
    if (!ctx) return;
    if (!rumble && pace > 0 && live()) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 260;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(lp).connect(g).connect(out);
      src.start();
      rumble = { src, g };
    }
    if (!rumble) return;
    rumble.g.gain.setTargetAtTime(0.16 * pace, ctx.currentTime, 0.05);
    if (pace === 0) {
      const r = rumble;
      rumble = null;
      r.src.stop(ctx.currentTime + 0.4);
    }
  }

  // The whip: a swish, then the crack.
  function crack() {
    if (!live()) return;
    const at = ctx.currentTime + 0.05;
    burst(at, { gain: 0.05, f: 900, q: 0.8, len: 0.14, attack: 0.08 });
    burst(at + 0.15, { gain: 0.5, f: 3200, type: "highpass", len: 0.05, attack: 0.001 });
    tone(at + 0.15, { f: 1400, to: 500, gain: 0.08, len: 0.03, type: "triangle" });
  }

  // The fair's bell: three strokes of a small bronze bell.
  function bell() {
    if (!live()) return;
    for (const [k, t] of [[0, 0], [1, 0.55], [2, 1.1]]) {
      const at = ctx.currentTime + 0.1 + t, f = 660 * (k === 1 ? 0.89 : 1);
      for (const [r, g, len] of [[1, 0.16, 1.8], [2.76, 0.06, 0.9], [5.4, 0.03, 0.5], [0.5, 0.05, 1.4]]) {
        tone(at, { f: f * r, gain: g, len });
      }
    }
  }

  function label() {
    button.setAttribute("aria-pressed", String(on));
    button.title = on ? "Wyłącz dźwięk" : "Włącz dźwięk";
  }
  label();
  button.onclick = () => {
    on = !on;
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* not remembered */ }
    label();
    wake();
    if (out) out.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.03);
  };

  Object.assign(road.hear, { step, roll, crack, bell });
})();
