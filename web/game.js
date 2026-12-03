"use strict";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let run = null;
let answers = [];
let i = 0;
let busy = false;   // an answer was given, the next scene is on its way
let retry = null;

// Polish plural: one, few (2-4, not 12-14), many.
function plural(n, one, few, many) {
  if (n === 1) return one;
  const d = n % 10, h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}

function only(id) {
  for (const s of ["intro", "scene", "result", "error"]) $(s).hidden = s !== id;
  $("app").scrollTop = 0;
  enter($(id));
}

// The card's content comes in with a short rise, once per change.
function enter(el) {
  el.classList.remove("enter");
  void el.offsetWidth;
  el.classList.add("enter");
}

function fail(message, again) {
  Sound.error();
  $("error-text").textContent = message;
  retry = again;
  $("count").hidden = true;
  only("error");
  $("retry").focus();
}

// ---- the road ----

function road(done, total) {
  const r = $("road");
  r.style.setProperty("--p", total ? done / total : 0);
  const stops = $("stops");
  if (stops.children.length !== total) {
    stops.replaceChildren(...Array.from({ length: total }, (_, k) => {
      const d = document.createElement("i");
      d.style.setProperty("--k", k / total);
      return d;
    }));
  }
  [...stops.children].forEach((d, k) => d.classList.toggle("passed", k < done));
  r.classList.remove("moving");
  void r.offsetWidth;
  r.classList.add("moving");
}

// ---- the journey ----

async function start() {
  try {
    const res = await fetch("api/run");
    if (!res.ok) throw new Error(res.status);
    run = await res.json();
  } catch {
    return fail("Nie udało się zacząć gry. Spróbuj jeszcze raz, a jeśli to nie pomoże, uruchom grę ponownie.", start);
  }
  answers = [];
  i = 0;
  Sound.start();
  $("total").textContent = run.steps.length;
  $("count").hidden = false;
  show();
}

function show() {
  const s = run.steps[i];
  busy = false;
  $("step").textContent = i + 1;
  road(i, run.steps.length);
  Sound.stage(i);
  $("title").textContent = s.title;
  $("text").textContent = s.text;

  const numeric = !s.options || s.options.length === 0;
  $("numeric").hidden = !numeric;
  $("choices").hidden = numeric;
  $("choices").className = "choices";
  calmPointer();
  if (numeric) {
    $("number").value = "";
    $("unit").textContent = s.unit || "";
    $("next").disabled = true;
  } else {
    $("choices").replaceChildren(...s.options.map((o, k) => option(k + 1, o.label, () => choose(o.value, k))));
  }
  only("scene");
  if (numeric) $("number").focus({ preventScroll: true });
}

function option(key, label, onclick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "opt";
  const k = document.createElement("span");
  k.className = "key";
  k.textContent = key;
  const l = document.createElement("span");
  l.textContent = label;
  b.append(k, l);
  b.onclick = onclick;
  return b;
}

// The picked answer stays lit for a moment, so the click is seen before the
// next scene comes.
function settle(box, k, then) {
  busy = true;
  Sound.click();
  box.classList.add("done");
  box.children[k].classList.add("picked");
  setTimeout(then, calm.matches ? 0 : 240);
}

function choose(value, k) {
  if (busy) return;
  settle($("choices"), k, () => answer(value));
}

function number() {
  const v = $("number").value.trim().replace(/\s/g, "").replace(",", ".");
  return v !== "" && Number.isFinite(Number(v)) ? v : null;
}

function answer(value) {
  answers.push({ id: run.steps[i].id, value: String(value) });
  i++;
  if (i < run.steps.length) show();
  else finish();
}

async function finish() {
  road(run.steps.length, run.steps.length);
  $("count").hidden = true;
  Sound.finish();
  let out;
  try {
    const res = await fetch("api/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seed: run.seed, answers }),
    });
    if (!res.ok) throw new Error(res.status);
    out = await res.json();
  } catch {
    return fail("Nie udało się zapisać wyniku. Odpowiedzi są zachowane, spróbuj jeszcze raz.", finish);
  }
  renderReview(out.review);
  only("result");
  $("again").focus({ preventScroll: true });
}

// Answers light up under the pointer only after it moves: a pointer left where
// the last button was must not make the next scene's answer look chosen.
function calmPointer() {
  const box = $("choices");
  box.classList.remove("armed");
  const arm = (e) => {
    if (e.movementX === 0 && e.movementY === 0) return;
    box.classList.add("armed");
    removeEventListener("pointermove", arm);
  };
  addEventListener("pointermove", arm);
}

// ---- the result: the answers gone through, in plain words ----

const tag = (t, cls, text) => {
  const e = document.createElement(t);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const num = (v, unit) => `${String(v).replace(".", ",")} ${unit || ""}`.trim();

function section(title, rows) {
  if (rows.length === 0) return [];
  return [tag("h3", null, title), ...rows];
}

function row(title, lines, why) {
  const d = tag("div", "item");
  d.append(tag("div", "name", title));
  for (const l of lines) d.append(tag("div", "said", l));
  if (why) d.append(tag("p", "why", why));
  return d;
}

function renderReview(items) {
  const of = (kind) => items.filter((x) => x.kind === kind);
  const crt = of("crt"), frames = of("frame"), sunk = of("sunk"), prices = of("anchor");
  const right = crt.filter((x) => x.right).length;
  const pairs = Object.values(Object.groupBy(frames, (x) => x.pair)).filter((p) => p.length === 2);
  const changed = pairs.filter(([a, b]) => a.value !== b.value).length;
  const kept = sunk.filter((x) => x.value === "keep").length;

  const sum = [];
  if (crt.length) sum.push(`Zagadki: dobrze ${right} z ${crt.length}.`);
  if (pairs.length) sum.push(changed
    ? `Ten sam wybór opisany dwa razy: w ${changed} z ${pairs.length} par zmieniasz decyzję, choć zmieniły się tylko słowa.`
    : `Ten sam wybór opisany dwa razy: za każdym razem wybierasz tak samo.`);
  if (sunk.length) sum.push(kept
    ? `Już zapłacone: w ${kept} z ${sunk.length} sytuacji zostajesz przy tym, za co już zapłacono, choć jest lepszy wybór.`
    : `Już zapłacone: ani razu nie trzymasz się tego, co opłacone, gdy jest lepszy wybór.`);
  $("sum").replaceChildren(...sum.map((t) => tag("li", null, t)));

  $("review").replaceChildren(
    ...section("Zagadki", crt.map((x) => row(x.title, [
      `Twoja odpowiedź: ${num(x.value, x.unit)}${x.right ? ", dobrze." : "."}`,
      ...(x.right ? [] : [`Dobrze: ${num(x.correct, x.unit)}.${Number(x.value.replace(",", ".")) === x.intuitive ? " Twoja odpowiedź to ta, która przychodzi do głowy pierwsza." : ""}`]),
    ], x.right ? "" : x.why))),
    ...section("Ten sam wybór, inne słowa", pairs.map((p) => {
      const [g, l] = p[0].frame === "gain" ? p : [p[1], p[0]];
      return row(g.group, [`Opisany jako zysk: ${g.label}.`, `Opisany jako strata: ${l.label}.`], g.why);
    })),
    ...section("Już zapłacone", sunk.map((x) => row(x.title, [`Twój wybór: ${x.label}.`], x.why))),
    ...section("Wyceny", [
      ...prices.map((x) => row(x.title, [x.anchor
        ? `W pytaniu padła liczba ${num(x.anchor)}. Twoja wycena: ${num(x.value, x.unit)}.`
        : `Pytanie bez liczby. Twoja wycena: ${num(x.value, x.unit)}.`])),
      ...(prices.length ? [tag("p", "why", "Czy liczba w pytaniu przyciąga wycenę, widać dopiero przy wielu graczach: na stronie Wyniki graczy.")] : []),
    ]),
  );
}

// ---- keys: 1, 2… pick an answer, Enter goes on ----

document.addEventListener("keydown", (e) => {
  if ($("scene").hidden || busy || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLInputElement) return;
  const n = Number(e.key);
  if (!Number.isInteger(n) || n < 1) return;
  const box = $("choices");
  if (box.hidden) return;
  const b = box.children[n - 1];
  if (b) {
    e.preventDefault();
    b.click();
  }
});

// ---- start screen ----

async function info() {
  try {
    const res = await fetch("api/info");
    if (!res.ok) return;
    const { version, games } = await res.json();
    const line = [];
    if (games > 0) line.push(`Na tym komputerze rozegrano już ${games} ${plural(games, "grę", "gry", "gier")}.`);
    if (/^v\d/.test(version)) line.push(`Wersja ${version}`);
    $("games").textContent = line.join(" · ");
    $("games").hidden = line.length === 0;
  } catch {
    // the start screen works without it
  }
}

const soundButton = $("sound");
const soundLabel = () => {
  soundButton.setAttribute("aria-pressed", String(Sound.on));
  soundButton.title = Sound.on ? "Wyłącz dźwięk" : "Włącz dźwięk";
};
soundLabel();
soundButton.onclick = () => { Sound.toggle(); soundLabel(); };
road(0, Number($("total").textContent));

$("start").onclick = start;
$("again").onclick = start;
$("retry").onclick = () => retry && retry();
$("number").oninput = () => { $("next").disabled = number() == null; };
$("numeric").onsubmit = (e) => {
  e.preventDefault();
  const v = number();
  if (v == null || busy) return;
  busy = true;
  Sound.click();
  answer(v);
};
info();
