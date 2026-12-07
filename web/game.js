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
  for (const s of ["intro", "scene", "turn", "back", "result", "error"]) $(s).hidden = s !== id;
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
  $("error-text").textContent = message;
  retry = again;
  only("error");
  $("retry").focus();
}

// ---- the road ----

function road(done, total, homeward = false) {
  const r = $("road");
  r.classList.toggle("back", homeward);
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

// ---- the journey ----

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

// A stop is told in two breaths: where you are, then what you need to know.
const told = (text) => text.split("\n").map(tidy);

function show() {
  const s = run.steps[i];
  busy = false;
  $("where").textContent = `Przystanek ${i + 1} z ${run.steps.length}`;
  road(i, run.steps.length);
  $("scene-art").replaceChildren(...[art(s.id)].filter(Boolean));
  $("title").textContent = s.title;
  const [tale, facts] = told(s.text);
  $("text").replaceChildren(tag("p", "tale", tale), tag("p", "facts", facts));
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

// The picked answer stays lit for a moment, so the click is seen before the
// next scene comes.
function settle(box, k, then) {
  busy = true;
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
  try {
    const res = await fetch("api/stats");
    group = res.ok ? await res.json() : null;
  } catch {
    group = null;
  }
  ended(out.review);
}

function ended(review) {
  played = review;
  reveals = results(review);
  only("turn");
  $("homeward").focus({ preventScroll: true });
}

function home(review) {
  const n = $("stops").children.length;
  road(0, n, true);
  renderResult(review);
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

// ---- the result: the test's score, the riddles one by one, the three tricks ----

let played = [];
let reveals = [];
let r = 0;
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

// The four things the game shows, in the words the player meets them in on
// the result and at home: the name, the rule that catches it, where it waits.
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
  out.push(tag("p", "why study", "Źródła zagadek: Frederick (2005), Thomson i Oppenheimer (2016), Toplak, West i Stanovich (2014)."));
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
    d.append(tag("h3", "part", t.name), tag("p", caught ? "summary caught" : "summary", outcome), tag("p", "lead-in", t.what));
    const list = tag("div", "solved");
    for (const [name, value, bad, note] of rows) {
      const r = tag("div", "solved-row");
      const v = tag("span", "v");
      v.append(tag("b", bad ? "hit" : null, value), ...(note ? [tag("small", null, note)] : []));
      r.append(tag("span", "q", name), v);
      list.append(r);
    }
    d.append(list);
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
  return body.length ? [{ kind: "Wynik", title: "Trzy sztuczki", body }] : [];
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

function results(items) {
  return [
    { kind: "Wynik", title: "Refleksja poznawcza", body: diagnosis(items) },
    { kind: "Wynik", title: "Zagadki pod lupą", body: riddles(items) },
    ...tricks(items),
  ];
}

function reveal() {
  const c = reveals[r], n = $("stops").children.length;
  road(n, n);
  $("back-kind").textContent = `${c.kind} · ${r + 1} z ${reveals.length}`;
  $("back-title").textContent = c.title;
  $("back-body").replaceChildren(...c.body);
  $("onward").textContent = r === reveals.length - 1 ? "Wracam do domu" : "Dalej";
  only("back");
  $("onward").focus({ preventScroll: true });
}

// ---- home: the score in one line and a rule for each of the four ----

function trap(t, caught) {
  const d = tag("div", caught ? "trap caught" : "trap");
  const head = tag("div", "head");
  head.append(tag("span", "name", t.name), tag("span", "effect", t.effect));
  d.append(head, tag("p", "rule", t.rule), tag("p", "life", t.life));
  return d;
}

function renderResult(items) {
  const s = scoreOf(items);
  const sunk = items.filter((x) => x.kind === "sunk"), prices = items.filter((x) => x.kind === "anchor");
  const pairs = pairsOf(items);
  const changed = pairs.filter(([a, b]) => a.value !== b.value).length;
  const stayed = sunk.filter((x) => x.value === "keep").length;

  $("result-title").textContent = tidy(`Wynik testu: ${s.right} z ${s.n}`);
  const anchored = prices.length ? pull(prices) : null;
  const caught = [changed && TRAPS.frame.name, stayed && TRAPS.sunk.name, anchored?.pulled && TRAPS.anchor.name].filter(Boolean).map((n) => `„${n}”`);
  $("result-line").textContent = tidy(`${s.band.name} (${s.band.style}). ` + (caught.length
    ? `${caught.length > 1 ? "Sztuczki, które cię złapały" : "Sztuczka, która cię złapała"}: ${caught.length > 1 ? `${caught.slice(0, -1).join(", ")} i ${caught.at(-1)}` : caught[0]}.`
    : "Żadna ze sztuczek cię nie złapała."));

  const cards = [];
  if (s.n) cards.push(trap(TRAPS.crt, s.first > 0));
  if (pairs.length) cards.push(trap(TRAPS.frame, changed > 0));
  if (sunk.length) cards.push(trap(TRAPS.sunk, stayed > 0));
  if (prices.length) cards.push(trap(TRAPS.anchor, Boolean(anchored?.pulled)));
  $("traps").replaceChildren(...cards);
}

// ---- keys: 1, 2… pick an answer, Enter goes on ----

document.addEventListener("keydown", (e) => {
  if ($("scene").hidden || busy || $("about").open || e.ctrlKey || e.metaKey || e.altKey) return;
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

$("wagon").innerHTML = `<svg class="rig" viewBox="0 0 92 36">${RIG}</svg>`;
road(0, Number($("road").dataset.stops));
$("intro-art-1").replaceChildren(art("skrot"));
$("intro-art-2").replaceChildren(art("intro"));
$("intro-art-3").replaceChildren(art("nauka"));
$("result-art").replaceChildren(art("result"));
$("turn-art").replaceChildren(art("turn"));

// ---- the start: what a heuristic is, what the road is, what comes at the end ----

let page = 1;
const PAGES = 3;
function turnPage(to) {
  page = Math.max(1, Math.min(PAGES, to));
  for (const d of document.querySelectorAll("#intro .page")) d.hidden = Number(d.dataset.page) !== page;
  $("intro-back").hidden = page === 1;
  $("intro-next").hidden = page === PAGES;
  $("start").hidden = page !== PAGES;
  $("skip").hidden = page === PAGES;
  enter($("intro"));
  (page === PAGES ? $("start") : $("intro-next")).focus({ preventScroll: true });
}
$("intro-next").onclick = () => turnPage(page + 1);
$("intro-back").onclick = () => turnPage(page - 1);
$("skip").onclick = start;
$("start").onclick = start;

const about = $("about");
$("help").onclick = () => about.showModal();
about.addEventListener("click", (e) => { if (e.target === about) about.close(); });
$("homeward").onclick = () => {
  r = 0;
  reveal();
};
$("onward").onclick = () => {
  r++;
  if (r < reveals.length) reveal();
  else home(played);
};
$("again").onclick = start;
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
turnPage(1);

// Coming back from "Wyniki graczy": the result of the game just played is still here.
const back = location.hash === "#wynik" && kept();
if (back) {
  history.replaceState(null, "", "./");
  const stops = Number($("road").dataset.stops);
  road(stops, stops);
  home(back);
}
