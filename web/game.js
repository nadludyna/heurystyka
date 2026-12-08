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

// A one-letter word (w, z, i, o, a, u) and a number stay with what comes after them.
const tidy = (t) => t.replace(/(?<=^|[\s(„])([aiouwzAIOUWZ]) /g, "$1" + String.fromCharCode(160))
  .replace(/(?<=\d) (?=[\p{L}%])/gu, String.fromCharCode(160));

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
  $("error-text").textContent = message;
  retry = again;
  only("error");
  $("retry").focus();
}

// ---- the road ----

// The wagon drives to the stop in a second, its horse taking two strides;
// the way home is one long ride.
function road(done, total, homeward = false) {
  const r = $("road");
  r.classList.toggle("back", homeward);
  r.style.setProperty("--trip", homeward ? "5s" : "1s");
  r.style.setProperty("--steps", homeward ? 10 : 2);
  r.style.setProperty("--p", total ? done / total : 0);
  r.classList.toggle("arrived", total > 0 && done === total && !homeward);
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

// ---- the journey: at every stop a story, a question, then what happens next ----

async function start() {
  try {
    const res = await fetch("api/run");
    if (!res.ok) throw new Error(res.status);
    run = await res.json();
  } catch {
    return fail("Nie udało się wystartować gry. Spróbuj jeszcze raz, a jeśli problem wróci, uruchom program ponownie.", start);
  }
  answers = [];
  i = 0;
  keep(null);
  show();
}

let next = null;   // what the "Dalej" button does at this moment of the stop

function phase(name, label, then) {
  $("story").hidden = name !== "story";
  $("question").hidden = name !== "question";
  $("then").hidden = name !== "then";
  $("go").hidden = name === "question";
  if (name !== "question") {
    $("numeric").hidden = true;
    $("choices").hidden = true;
  }
  $("onward").textContent = label || "Dalej";
  next = then;
  enter($("scene"));
}

function show() {
  const s = run.steps[i];
  busy = false;
  $("where").textContent = `Przystanek ${i + 1} z ${run.steps.length}`;
  road(i, run.steps.length);
  $("scene-art").replaceChildren(...[art(s.id)].filter(Boolean));
  $("title").textContent = s.title;
  $("story").replaceChildren(tag("p", "tale", s.story));
  only("scene");
  phase("story", "Dalej", ask);
  $("onward").focus({ preventScroll: true });
}

function ask() {
  const s = run.steps[i];
  $("text").textContent = tidy(s.text);
  $("ask").textContent = tidy(s.ask);
  const numeric = !s.options || s.options.length === 0;
  phase("question");
  $("numeric").hidden = !numeric;
  $("choices").hidden = numeric;
  $("choices").className = "choices";
  calmPointer();
  if (numeric) {
    $("number").value = "";
    $("unit").textContent = s.unit || "";
    refuse(false);
  } else {
    $("choices").replaceChildren(...s.options.map((o, k) => option(k + 1, o.label, () => choose(o, k))));
  }
  (numeric ? $("number") : $("title")).focus({ preventScroll: true });
}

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

// The picked answer stays lit for a moment, so the click is seen before
// the scene goes on.
function settle(box, k, then) {
  busy = true;
  box.classList.add("done");
  box.children[k].classList.add("picked");
  setTimeout(then, calm.matches ? 0 : 240);
}

function choose(o, k) {
  if (busy) return;
  settle($("choices"), k, () => answer(o.value, o.then));
}

function number() {
  const v = $("number").value.replace(/\s/g, "").replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(v) ? v : null;
}

function refuse(on) {
  $("hint").hidden = !on;
  $("number").setAttribute("aria-invalid", String(on));
}

// The answer is given and stays given: the road goes on with what happens
// next, and the next stop or the fair comes after it.
function answer(value, then) {
  const s = run.steps[i];
  answers.push({ id: s.id, value: String(value) });
  $("then").textContent = tidy(then || s.then || "");
  const last = i === run.steps.length - 1;
  phase("then", last ? "Wjeżdżam na jarmark" : "Ruszam dalej", () => {
    i++;
    if (last) finish();
    else show();
  });
  $("onward").focus({ preventScroll: true });
}

async function finish() {
  road(run.steps.length, run.steps.length);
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
    return fail("Nie udało się zapisać wyniku. Twoje odpowiedzi są bezpieczne: kliknij i spróbuj ponownie.", finish);
  }
  keep(out.review);
  await peersFrom();
  ended(out.review);
}

async function peersFrom() {
  try {
    const res = await fetch("api/stats");
    group = res.ok ? await res.json() : null;
  } catch {
    group = null;
  }
}

// The fair: everything in one place, then the wagon turns for home.
function ended(review) {
  $("reveal").replaceChildren(...results(review));
  only("result");
  $("result-title").focus({ preventScroll: true });
  const n = $("stops").children.length;
  road(n, n);
  clearTimeout(homeward);
  homeward = setTimeout(() => road(0, n, true), calm.matches ? 0 : 1200);
}
let homeward = 0;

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

// ---- the fair: the test's score, the riddles one by one, the three tricks,
// each with the rule to take home ----

let group = null;    // every game on this computer, read once this one is saved
const ENOUGH = 5;    // fewer answers than this say more about chance than about players
const PEERS = 10;    // games with every riddle before the player is compared with them

const tag = (t, cls, text) => {
  const e = document.createElement(t);
  if (cls) e.className = cls;
  if (text != null) e.textContent = tidy(text);
  return e;
};
const num = (n) => {
  const t = String(Math.round(n));
  return t.length > 4 ? t.replace(/\B(?=(\d{3})+$)/g, String.fromCharCode(160)) : t;
};

// The four things the game shows, in the words the player meets them in at
// the fair: the name, the rule that catches it, where it waits.
const TRAPS = {
  crt: { name: "Pierwsza myśl", effect: "refleksja poznawcza",
    rule: "Zanim odpowiesz, podstaw swój wynik z powrotem do treści zadania i sprawdź, czy wszystko się spina.",
    life: "Przydaje się przy promocjach, ratach i procentach." },
  frame: { name: "Te same liczby, inne słowa", effect: "efekt ramowania",
    what: "Ten sam wybór podany raz jako zysk, raz jako strata. Gdy w grze jest zysk, większość ludzi bierze pewnik, a gdy pojawia się strata, nagle ryzykuje.",
    rule: "Odwróć zdanie: zamień zysk na stratę, a stratę na zysk. Jeśli zmieniasz zdanie, decydowały słowa, nie liczby.",
    life: "„90% bez tłuszczu” to dokładnie to samo, co „10% tłuszczu”." },
  sunk: { name: "Już zapłacone", effect: "efekt utopionych kosztów",
    what: "Raz wydanych monet nie odzyskasz, ale głowa wciąż próbuje „ratować” starą decyzję kosztem nowej.",
    rule: "Pytaj, co zyskasz od tego momentu, a nie ile cię to już kosztowało.",
    life: "Działa przy nudnym filmie, nietrafionym kursie i skarbonce na kołach." },
  anchor: { name: "Liczba w pytaniu", effect: "efekt zakotwiczenia",
    what: "Przypadkowa liczba z pytania działa jak kotwica: wysoka ciągnie wycenę w górę, niska zbija ją w dół.",
    rule: "Wymyśl własną kwotę, zanim usłyszysz cudzą. Liczba rzucona przez sprzedawcę to jego interes, nie punkt odniesienia.",
    life: "Uważaj na ceny wyjściowe w negocjacjach i przekreślone metki." },
};

// The scale of the test, split in three. The split is the game's own, not a
// published norm: it only puts the score into words.
const BANDS = [
  { name: "Ufasz pierwszej myśli", style: "styl intuicyjny", to: 0.4,
    what: "Bierzesz to, co głowa podsuwa od razu. Na co dzień taka szybkość się opłaca, ale w zadaniach z haczykiem prowadzi prosto w pułapkę." },
  { name: "Czasem sprawdzasz", style: "styl mieszany", to: 0.7,
    what: "Część pułapek wyłapujesz w locie, ale przy zadaniach, które wyglądają na banalne, odpuszczasz liczenie i dajesz się złapać." },
  { name: "Sprawdzasz pierwszą myśl", style: "styl refleksyjny", to: Infinity,
    what: "Zanim rzucisz odpowiedź, robisz krok w tył i sprawdzasz intuicję. Dlatego rzadko wpadasz w zastawione sidła." },
];
const FREDERICK = ["kowal", "podkowy", "mech"];

function scoreOf(items) {
  const crt = items.filter((x) => x.kind === "crt");
  const right = crt.filter((x) => x.right).length;
  const share = crt.length ? right / crt.length : 0;
  return { crt, right, n: crt.length, first: crt.filter((x) => x.first).length,
    band: BANDS.find((b) => share < b.to) };
}

const pairsOf = (items) => Object.values(Object.groupBy(items.filter((x) => x.kind === "frame"), (x) => x.pair))
  .filter((p) => p.length === 2)
  .map((p) => (p[0].frame === "gain" ? p : [p[1], p[0]]));

// The score on a ruler from 0 to n, its three parts shaded, the player's mark lit.
function scale(right, n) {
  const box = tag("div", "scale");
  box.setAttribute("aria-hidden", "true");
  for (let k = 0; k <= n; k++) {
    const part = BANDS.findIndex((b) => k / n < b.to);
    const c = tag("span", `cell b${part}${k === right ? " you" : ""}`, String(k));
    box.append(c);
  }
  return box;
}

// Where the player stands among the games on this computer, once there are enough.
function peers(right) {
  const scores = group?.scores || [];
  const total = scores.reduce((a, b) => a + b, 0);
  if (total < PEERS) return null;
  const below = scores.slice(0, right).reduce((a, b) => a + b, 0);
  const share = (n) => `${Math.round((n / total) * 100)}%`;
  return `Na tym komputerze niższy wynik ma ${share(below)} graczy, a identyczny ${share(scores[right] || 0)} (łącznie ${total} ${plural(total, "ukończona gra", "ukończone gry", "ukończonych gier")}).`;
}

function diagnosis(items) {
  const s = scoreOf(items);
  const fred = s.crt.filter((x) => FREDERICK.includes(x.id));
  const head = tag("p", "score");
  head.append(tag("b", null, String(s.right)), ` z ${s.n}`);
  const band = tag("p", "band");
  band.append(tag("b", null, s.band.name), ` · ${s.band.style}`);
  const wrong = s.n - s.right;
  const fast = "typowa pierwsza myśl: dokładnie ta odpowiedź, którą podsuwa intuicja";
  const first = !wrong ? null : tag("p", null,
    s.first === 0 ? "Żaden z twoich błędów nie był typową pierwszą myślą: tym razem zawiodły inne rachunki."
      : s.first === wrong ? (wrong === 1 ? `Twój jedyny błąd to ${fast}.` : `Każdy z twoich ${wrong} błędów to ${fast}.`)
        : `Z ${wrong} błędów ${s.first} to ${fast}.`);
  const compare = [
    ...(fred.length === 3 ? [`Trzy z tych zagadek tworzą oryginalny test Fredericka (miecz, kowale, rzęsa). Twój wynik z tej trójki to ${fred.filter((x) => x.right).length} z 3, a średnia w jego badaniach wyniosła 1,24 z 3 (przebadano 3428 osób).`] : []),
    ...[peers(s.right)].filter(Boolean),
  ];
  return [
    head, scale(s.right, s.n), band,
    tag("p", null, s.band.what),
    ...[first].filter(Boolean),
    ...(compare.length ? [tag("h3", "part", "Na tle innych"), ...compare.map((t) => tag("p", null, t))] : []),
    tag("h3", "part", "Co z tego wynika"),
    tag("p", null, "Badania pokazują, że osoby z wyższym wynikiem w tym teście lepiej odróżniają rzetelne informacje od fake newsów (Pennycook i Rand, 2019) i rzadziej ulegają błędom poznawczym, niezależnie od poziomu inteligencji (Toplak, West i Stanovich, 2011)."),
  ];
}

// One situation on a result card: its name, the question, then a line each
// for what was given and what was right.
function item(cls, name, ask) {
  const d = tag("div", `item ${cls}`);
  d.append(tag("p", "name", name));
  if (ask) d.append(tag("p", "q", ask));
  return d;
}
function line(label, value, cls) {
  const p = tag("p", cls ? `line ${cls}` : "line");
  p.append(tag("span", "label", label), tag("b", null, value));
  return p;
}

function riddles(items) {
  const crt = scoreOf(items).crt;
  const wrong = crt.filter((x) => !x.right), right = crt.filter((x) => x.right);
  const out = [];
  if (wrong.length) {
    out.push(tag("h3", "part", `Błędne odpowiedzi: ${wrong.length}`));
    for (const x of wrong) {
      const d = item("wrong", x.title, x.ask);
      d.append(
        line("Twoja odpowiedź", x.said + (x.first ? " (pierwsza myśl)" : ""), "bad"),
        line("Prawidłowa odpowiedź", x.answer, "good"),
        tag("p", "why", x.why));
      out.push(d);
    }
  }
  if (right.length) {
    out.push(tag("h3", "part", `Prawidłowe odpowiedzi: ${right.length}`));
    const list = tag("div", "solved");
    for (const x of right) {
      const r = tag("div", "solved-row");
      r.append(tag("span", "q", x.ask), tag("b", "good", x.said));
      list.append(r);
    }
    out.push(list);
  }
  out.push(tag("p", "why study", "Źródła zagadek: Frederick (2005), Thomson i Oppenheimer (2016), Toplak, West i Stanovich (2014)."), rule(TRAPS.crt));
  return out;
}

// The three tricks on one card: each with the player's outcome first, what
// it is in a sentence, then a short row per situation.
function tricks(items) {
  const pairs = pairsOf(items), sunk = items.filter((x) => x.kind === "sunk");
  const prices = items.filter((x) => x.kind === "anchor");
  const body = [];
  const section = (t, caught, outcome, rows) => {
    const d = tag("section", "trick");
    d.append(tag("h3", "part", t.name), tag("p", "effect", t.effect), tag("p", caught ? "summary caught" : "summary", outcome), tag("p", "lead-in", t.what));
    const list = tag("div", "solved");
    for (const [name, value, bad, note] of rows) {
      const r = tag("div", "solved-row");
      const v = tag("span", "v");
      v.append(tag("b", bad ? "hit" : null, value), ...(note ? [tag("small", null, note)] : []));
      r.append(tag("span", "q", name), v);
      list.append(r);
    }
    d.append(list, rule(t));
    body.push(d);
  };
  if (pairs.length) {
    const changed = pairs.filter(([g, l]) => g.value !== l.value).length;
    section(TRAPS.frame, changed > 0,
      changed ? `Słowa zmieniły twoją decyzję w ${changed} z ${pairs.length} par.` : "W każdej parze wybierasz konsekwentnie tak samo. Opakowanie cię nie zmyliło.",
      pairs.map(([g, l]) => [g.group, g.value !== l.value ? "zmiana decyzji" : "ten sam wybór", g.value !== l.value]));
  }
  if (sunk.length) {
    const stayed = sunk.filter((x) => x.value === "keep").length;
    section(TRAPS.sunk, stayed > 0,
      stayed ? `Trzymasz się opłaconego w ${stayed} z ${sunk.length} sytuacji.` : "Ani razu nie trzymasz się wydanych pieniędzy na siłę.",
      sunk.map((x) => [x.title, x.value === "keep" ? "trzymasz się opłaconego" : "odpuszczasz", x.value === "keep"]));
  }
  if (prices.length) {
    const p = pull(prices);
    const typical = new Map(p ? [[p.hi.id, p.hi.typical], [p.lo.id, p.lo.typical]] : []);
    section(TRAPS.anchor, Boolean(p?.pulled),
      !p ? "Na tym komputerze jest jeszcze za mało gier, żeby porównać twoje wyceny."
        : p.pulled ? "Liczba rzucona w pytaniu ściągnęła twoje wyceny." : "Twoje wyceny nie dały się zakotwiczyć na liczbie z pytania.",
      prices.filter((y) => y.anchor != null).map((y) => [`${y.title}, w pytaniu\u00a0${y.question}`,
        y.said, false, typical.has(y.id) ? `inni bez liczby: ${num(typical.get(y.id))}` : null]));
  }
  return body;
}

// The player's two prices asked with a number, each against the price
// players give the same thing with no number heard. Pulled: after the high
// number the player prices clearly higher, relative to that, than after the
// low one. Needs enough prices with no number to say what is typical.
function pull(prices) {
  const seen = prices.map((y) => {
    const a = (group?.anchors || []).find((g) => g.id === y.id);
    const typical = a?.median?.control;
    if (!a || y.anchor == null || (a.n.control || 0) < ENOUGH || !typical) return null;
    return { id: y.id, high: y.anchor === a.high, typical, ratio: Number(y.value) / typical };
  }).filter(Boolean);
  const hi = seen.find((x) => x.high), lo = seen.find((x) => !x.high);
  return hi && lo ? { hi, lo, pulled: hi.ratio >= 1.5 * lo.ratio } : null;
}

// What to take home from a trick: the rule, and where it waits in everyday life.
function rule(t) {
  const d = tag("div", "rule-box");
  d.append(tag("p", "rule", t.rule), tag("p", "life", t.life));
  return d;
}

function results(items) {
  const trickBody = tricks(items);
  return [
    tag("h3", "sec", "Twój wynik"), ...diagnosis(items),
    tag("h3", "sec", "Zagadki pod lupą"), ...riddles(items),
    ...(trickBody.length ? [tag("h3", "sec", "Trzy sztuczki"), ...trickBody] : []),
  ];
}

// ---- keys: 1, 2… pick an answer, Enter goes on ----

document.addEventListener("keydown", (e) => {
  if ($("scene").hidden || $("choices").hidden || busy || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLInputElement) return;
  const n = Number(e.key);
  if (!Number.isInteger(n) || n < 1) return;
  const b = $("choices").children[n - 1];
  if (b) {
    e.preventDefault();
    b.click();
  }
});

// ---- the start ----

$("wagon").innerHTML = `<svg class="rig" viewBox="0 0 92 36">${RIG}</svg>`;
road(0, Number($("road").dataset.stops));
$("intro-art").replaceChildren(art("intro"));
$("result-art").replaceChildren(art("turn"));

$("start").onclick = start;
$("again").onclick = start;
$("onward").onclick = () => next && next();
$("retry").onclick = () => retry && retry();
$("number").oninput = () => { if (number() != null) refuse(false); };
$("numeric").onsubmit = (e) => {
  e.preventDefault();
  if (busy) return;
  const v = number();
  if (v == null) return refuse(true);
  busy = true;
  answer(v);
};
$("start").focus({ preventScroll: true });

// Coming back from "Wyniki graczy": the result of the game just played is still here.
const back = location.hash === "#wynik" && kept();
if (back) {
  history.replaceState(null, "", "./");
  peersFrom().then(() => ended(back));
}
