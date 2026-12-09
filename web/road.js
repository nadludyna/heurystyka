"use strict";

// The road under the page: the wagon, the line of the way gone, the stops,
// the wheels and the horse's walk all follow one number, how far the wagon
// is (p, 0..1). A drive moves p frame by frame; everything else is read off
// it, so the line ends where the wagon is, a stop lights up the moment the
// wagon passes it (and goes dark when it passes back on the way home), the
// wheels turn by the road they cover and each hoof stays put on the ground
// while it carries the horse. A wagon that stands doesn't move a leg.
// The stop the player is at is held in a ring; its dot fills once the stop
// is answered, and the ring lets go before the wagon moves on.

const road = (() => {
  const el = document.getElementById("road");
  const wagon = document.getElementById("wagon");
  const stops = document.getElementById("stops");
  wagon.innerHTML = `<svg class="rig" viewBox="0 0 92 36">${RIG}</svg>`;
  const legs = [...wagon.querySelectorAll(".leg")];
  const spokes = [...wagon.querySelectorAll(".spokes")];
  const hubs = spokes.map((s) => s.parentElement.querySelector(".hub"));
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  let p = 0;          // where the wagon is
  let total = 0;      // how many stops the road has
  let gone = 0;       // units of road the wheels and the hooves have covered
  let ride = 0;       // the drive in progress (its id), 0 when the wagon stands
  let steps = [];     // each hoof's phase in the last frame: a hoof put down is a step
  let here = -1;      // the stop the player is at: its dot is held
  let kept = -1;      // the stop answered where the wagon stands: its dot is filled
  let end = null;     // puts the wagon where the drive in progress ends
  const hear = { step: () => {}, roll: () => {}, crack: () => {}, bell: () => {} };

  function dots(n) {
    if (stops.children.length === n) return;
    stops.replaceChildren(...Array.from({ length: n }, (_, k) => {
      const d = document.createElement("i");
      d.style.setProperty("--k", k / n);
      return d;
    }));
  }

  // Everything on the road, drawn for the wagon at p; a the length of the
  // horse's steps (0: it stands).
  function draw(a) {
    el.style.setProperty("--p", p);
    mark();
    const pose = gait(gone, a);
    legs.forEach((l, k) => l.setAttribute("d", legPath(HOOVES[k], pose[k])));
    if (a > 0) pose.forEach((h, k) => {
      if (steps[k] != null && h.phase < steps[k]) hear.step(!HOOVES[k].far, a);
      steps[k] = h.phase;
    });
    const turn = (gone / 6.5) * (180 / Math.PI);
    spokes.forEach((s, k) => {
      const c = hubs[k];
      s.setAttribute("transform", `rotate(${turn.toFixed(1)} ${c.getAttribute("cx")} ${c.getAttribute("cy")})`);
    });
  }

  function mark() {
    [...stops.children].forEach((d, k) => {
      d.classList.toggle("passed", k / total < p - 1e-6 || (k === kept && Math.abs(k / total - p) < 1e-6));
      d.classList.toggle("here", k === here);
    });
  }

  // The player is at stop k: its dot is held until the wagon goes on.
  function hold(k) {
    here = k;
    kept = -1;
    mark();
  }

  // The stop is answered: its dot fills.
  function fill() {
    kept = here;
    mark();
  }

  // The dot lets the wagon go, and the promise keeps when it has.
  function release() {
    const d = stops.children[here];
    const off = () => {
      here = -1;
      d?.classList.remove("leaving");
      mark();
    };
    if (!d || calm.matches) return Promise.resolve(off());
    d.classList.add("leaving");
    return new Promise((done) => setTimeout(() => done(off()), 320));
  }

  // Road units per unit of p: the drawing is 92 units wide.
  function scale() {
    const g = parseFloat(getComputedStyle(el).getPropertyValue("--g")) || 30;
    const run = el.clientWidth - wagon.offsetWidth - g;
    return run * (92 / (wagon.offsetWidth || 92));
  }

  // The wagon stands at stop done of n.
  function place(done, n, { arrived = false, home = false } = {}) {
    ride = 0;
    end = null;
    total = n;
    dots(n);
    p = n ? done / n : 0;
    el.classList.toggle("back", home);
    el.classList.toggle("arrived", arrived);
    steps = [];
    here = kept = -1;
    draw(0);
  }

  // The wagon drives to stop done of n, and the promise keeps when it stands
  // there. Speeding up and pulling up take the same time at both ends; the
  // way home is one long ride with the wagon turned round.
  function drive(done, n, { home = false, arrived = false } = {}) {
    total = n;
    dots(n);
    const from = p, to = n ? done / n : 0;
    el.classList.toggle("back", home);
    el.classList.remove("arrived");
    if (from === to || calm.matches) {
      place(done, n, { arrived, home });
      return Promise.resolve();
    }
    const id = ++ride;
    const units = Math.abs(to - from) * scale();
    const span = home ? Math.max(4000, units * 14) : Math.max(900, units * 38);
    const ramp = Math.min(500, span * 0.35);
    const top = 1 / (span - ramp);
    const at = (t) => t < ramp ? top * t * t / (2 * ramp)
      : t < span - ramp ? top * (ramp / 2 + t - ramp)
        : 1 - top * (span - t) ** 2 / (2 * ramp);
    const pace = (t) => Math.min(1, t < ramp ? t / ramp : t > span - ramp ? (span - t) / ramp : 1);
    wagon.classList.remove("crack");
    void wagon.offsetWidth;
    wagon.classList.add("crack");
    hear.crack();
    steps = [];
    return new Promise((done_) => {
      const t0 = performance.now();
      let last = 0;
      end = () => {
        end = null;
        ride = 0;
        gone += Math.abs(1 - last) * units;
        p = to;
        el.classList.toggle("arrived", arrived);
        draw(0);
        hear.roll(0);
        done_();
      };
      const frame = (now) => {
        if (id !== ride) return done_();
        const t = Math.min(span, now - t0);
        if (t >= span) return end();
        const s = at(t);
        gone += Math.abs(s - last) * units;
        last = s;
        p = from + (to - from) * s;
        const a = Math.min(1, 1.6 * pace(t));
        draw(a);
        hear.roll(pace(t));
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  // The drive in progress ends at once, where it would have ended.
  function hurry() {
    end?.();
  }

  addEventListener("resize", () => { if (!ride) draw(0); });
  return { place, drive, hurry, hold, fill, release, hear, get moving() { return ride !== 0; } };
})();
