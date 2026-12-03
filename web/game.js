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

const RESULT = "heurystyka-result";
const kept = () => { try { return JSON.parse(sessionStorage.getItem(RESULT)); } catch { return null; } };
const keep = (review) => {
  try {
    if (review) sessionStorage.setItem(RESULT, JSON.stringify(review));
    else sessionStorage.removeItem(RESULT);
  } catch { /* the result is then shown once */ }
};

// A one-letter word (w, z, i, o, a, u) stays with the word after it.
const tidy = (t) => t.replace(/(?<=^|[\s(„])([aiouwzAIOUWZ]) /g, "$1" + String.fromCharCode(160));

function only(id) {
  for (const s of ["intro", "scene", "result", "error"]) $(s).hidden = s !== id;
  $("ended").hidden = id !== "result";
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
  r.classList.toggle("arrived", total > 0 && done === total);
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
  keep(null);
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
  $("scene-art").replaceChildren(...[art(s.id)].filter(Boolean));
  $("title").textContent = s.title;
  $("text").textContent = tidy(s.text);
  $("ask").textContent = tidy(s.ask);

  const numeric = !s.options || s.options.length === 0;
  $("numeric").hidden = !numeric;
  $("choices").hidden = numeric;
  $("choices").className = "choices";
  calmPointer();
  if (numeric) {
    $("number").value = "";
    $("unit").textContent = s.unit || "";
    refuse(false);
  } else {
    $("choices").replaceChildren(...s.options.map((o, k) => option(k + 1, o.label, () => choose(o.value, k))));
  }
  only("scene");
  fit();
  (numeric ? $("number") : $("title")).focus({ preventScroll: true });
}

// The drawing is as big as the stop leaves room for: it shrinks until the
// stop fits the window without scrolling.
function fit() {
  if ($("scene").hidden) return;
  const app = $("app"), pic = $("scene-art");
  for (let w = 300; w >= 150; w -= 10) {
    pic.style.setProperty("--pic", w + "px");
    if (app.scrollHeight <= app.clientHeight) break;
  }
}
addEventListener("resize", fit);
document.fonts.ready.then(fit);

function option(key, label, onclick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "opt";
  const k = document.createElement("span");
  k.className = "key";
  k.textContent = key;
  const l = document.createElement("span");
  l.textContent = tidy(label);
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
  const v = $("number").value.replace(/\s/g, "").replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(v) ? v : null;
}

function refuse(on) {
  $("hint").hidden = !on;
  $("number").setAttribute("aria-invalid", String(on));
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
  keep(out.review);
  ended(out.review);
}

function ended(review) {
  renderReview(review);
  only("result");
  $("result-title").focus({ preventScroll: true });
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
function section(title, rows, note) {
  if (rows.length === 0) return [];
  return [tag("h3", null, title), ...(note ? [tag("p", "why", tidy(note))] : []), ...rows];
}

function row(title, lines, why) {
  const d = tag("div", "item");
  d.append(tag("div", "name", title));
  for (const l of lines) d.append(tag("div", "said", tidy(l)));
  if (why) d.append(tag("p", "why", tidy(why)));
  return d;
}

// One of the four traps, as the result names it: what it is and what the
// player's answers show. A trap the player fell into at least once is marked.
function trap(name, effect, what, you, caught) {
  const d = tag("div", caught ? "trap caught" : "trap");
  const head = tag("div", "head");
  head.append(tag("span", "name", name), tag("span", "effect", effect));
  d.append(head, tag("p", "what", tidy(what)), tag("p", "you", tidy(you)));
  return d;
}

// The nickname goes to the trap the player fell into most often, by share of
// its stops; below 40% in every trap it goes to the cool head.
const NICKS = [
  ["Szybka ręka", "Ufasz pierwszej myśli. Zwykle oszczędza to czas, czasem kosztuje monety."],
  ["Czułe ucho", "Słowa „uratujesz” i „umrze” ważą u ciebie więcej niż same liczby."],
  ["Zaciśnięta pięść", "Trudno ci puścić to, co już kosztowało cię monety."],
];
const COOL = ["Chłodna głowa", "Pułapki próbowały, ale tym razem wygrał rachunek."];

function nickname(shares) {
  const top = Math.max(...shares);
  return top < 0.4 ? COOL : NICKS[shares.indexOf(top)];
}

function renderReview(items) {
  const of = (kind) => items.filter((x) => x.kind === kind);
  const crt = of("crt"), frames = of("frame"), sunk = of("sunk"), prices = of("anchor");
  const right = crt.filter((x) => x.right).length;
  const first = crt.filter((x) => x.first).length;
  const pairs = Object.values(Object.groupBy(frames, (x) => x.pair)).filter((p) => p.length === 2);
  const changed = pairs.filter(([a, b]) => a.value !== b.value).length;
  const stayed = sunk.filter((x) => x.value === "keep").length;
  const share = (n, of) => (of ? n / of : 0);

  const [name, text] = nickname([share(first, crt.length), share(changed, pairs.length), share(stayed, sunk.length)]);
  $("nick-name").textContent = name;
  $("nick-text").textContent = tidy(text);

  const traps = [];
  if (crt.length) traps.push(trap("Zagadki", "refleksja poznawcza",
    "Szybka odpowiedź brzmi dobrze, a jest błędna.",
    `Dobrze ${right} z ${crt.length}. ` + (first
      ? `Pierwsza myśl wygrała ${first} ${plural(first, "raz", "razy", "razy")}.`
      : "Pierwsza myśl nie wygrała ani razu."), first > 0));
  if (pairs.length) traps.push(trap("Ten sam wybór, inne słowa", "efekt ramowania",
    "Ten sam wybór opisany raz jako zysk, raz jako strata.",
    changed ? `W ${changed} z ${pairs.length} par wybierasz inaczej.` : "W każdej parze wybierasz tak samo.", changed > 0));
  if (sunk.length) traps.push(trap("Już zapłacone", "efekt utopionych kosztów",
    "Wydane monety nie wrócą, a i tak wpływają na decyzję.",
    stayed ? `W ${stayed} z ${sunk.length} sytuacji zostajesz przy opłaconym.` : "Ani razu nie zostajesz przy opłaconym.", stayed > 0));
  if (prices.length) traps.push(trap("Wyceny", "efekt zakotwiczenia",
    "Liczba z pytania przyciąga wycenę.",
    "U jednej osoby tego nie widać. Pokażą to „Wyniki graczy”."));
  $("traps").replaceChildren(...traps);

  $("review").replaceChildren(
    ...section("Zagadki", crt.map((x) => row(x.title, [
      `Twoja odpowiedź: ${x.said}${x.right ? ", dobrze." : x.first ? " (pierwsza myśl)." : "."}`,
      ...(x.right ? [] : [`Dobra odpowiedź: ${x.answer}.`]),
    ], x.right ? "" : x.why)),
    crt.some((x) => x.first) ? "„Pierwsza myśl” to odpowiedź, która zwykle przychodzi do głowy najpierw." : ""),
    ...section("Ten sam wybór, inne słowa", pairs.map((p) => {
      const [g, l] = p[0].frame === "gain" ? p : [p[1], p[0]];
      return row(g.group, [`Opisany jako zysk: ${g.label}.`, `Opisany jako strata: ${l.label}.`], g.why);
    })),
    ...section("Już zapłacone", sunk.map((x) => row(x.title, [`Twój wybór: ${x.label}.`], x.why))),
    ...section("Wyceny", prices.map((x) => row(x.title, [x.question
      ? `W pytaniu padła liczba ${x.question}. Twoja wycena: ${x.said}.`
      : `Pytanie bez liczby. Twoja wycena: ${x.said}.`]))),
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
    if (games > 0) line.push(`Na tym komputerze rozegrano już ${games} ${plural(games, "grę", "gry", "gier")}`);
    if (/^v\d/.test(version)) line.push(`wersja ${version.slice(1)}`);
    const text = line.join(" · ");
    $("games").textContent = text.charAt(0).toUpperCase() + text.slice(1);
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
$("intro-art").replaceChildren(art("intro"));
$("result-art").replaceChildren(art("result"));

$("start").onclick = start;
$("again").onclick = start;
$("retry").onclick = () => retry && retry();
$("number").oninput = () => { if (number() != null) refuse(false); };
$("numeric").onsubmit = (e) => {
  e.preventDefault();
  if (busy) return;
  const v = number();
  if (v == null) return refuse(true);
  busy = true;
  Sound.click();
  answer(v);
};
info();

// Coming back from "Wyniki graczy": the result of the game just played is still here.
const back = location.hash === "#wynik" && kept();
if (back) {
  history.replaceState(null, "", "./");
  const stops = Number($("total").textContent);
  road(stops, stops);
  ended(back);
}
