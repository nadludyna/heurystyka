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

// A card comes in with a short rise, once per change of card.
function enter(el) {
  el.classList.remove("enter");
  void el.offsetWidth;
  el.classList.add("enter");
}

// Within a card, what changes fades out where it is and the new comes in
// with a short rise; the rest of the card doesn't move.
const OUT = { duration: 140, easing: "ease-in", fill: "forwards" };
const IN = { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" };
const fade = (els) => Promise.all(els.map((e) => calm.matches ? null : e.animate({ opacity: 0 }, OUT).finished.catch(() => {})));
async function swap(els, change) {
  await fade(els);
  change();
  for (const e of els) {
    e.getAnimations().forEach((x) => x.cancel());
    if (!calm.matches) e.animate({ opacity: [0, 1], transform: ["translateY(6px)", "none"] }, IN);
  }
}

function fail(message, again) {
  $("error-text").textContent = message;
  retry = again;
  only("error");
  $("retry").focus();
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
  road.place(0, run.steps.length);
  approach(0);
  only("scene");
  await document.fonts.ready;
  size(0);
  steps("story");
  lay("story", "Do rzeczy", story(run.steps[0]));
  arrive();
}

let next = null;   // what the button under the stop does at this moment

// A stop has three parts, marked on its top: the situation, the question,
// and what comes of the answer. The card shows its number, its picture and
// its name through all three; only the words and the buttons change.
const PARTS = ["story", "question", "then", "road"];
function steps(name) {
  const now = PARTS.indexOf(name);
  for (const li of $("steps").children) {
    const k = PARTS.indexOf(li.dataset.phase);
    li.classList.toggle("now", k === now);
    li.classList.toggle("past", k < now);
    if (k === now) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  }
}

// Puts one part of the stop on the block: which words show, what the
// bottom holds.
function lay(name, label, fill) {
  const el = $("scene");
  fill?.();
  el.dataset.phase = name;
  $("story").hidden = name !== "story";
  $("text").hidden = name !== "question";
  $("ask").hidden = name !== "question";
  $("after").hidden = name !== "then";
  $("go").hidden = name === "question";
  $("numeric").hidden = name !== "question" || el.dataset.kind !== "numeric";
  $("choices").hidden = name !== "question" || el.dataset.kind !== "choices";
  $("onward").textContent = label || "Dalej";
}

function phase(name, label, then, fill) {
  next = null;
  steps(name);
  $("onward").removeAttribute("aria-describedby");
  return swap([$("body"), $("bottom")], () => {
    lay(name, label, fill);
    $("app").scrollTop = 0;
  }).then(() => { next = then; });
}

// The words of each part, for stop s.
const story = (s) => () => { $("story").textContent = tidy(s.story); };
const after = (said, then) => () => {
  $("echo").textContent = tidy(said);
  $("then").textContent = tidy(then || "");
};
function question(s) {
  const numeric = !s.options || s.options.length === 0;
  return () => {
    $("scene").dataset.kind = numeric ? "numeric" : "choices";
    $("text").textContent = tidy(s.text);
    $("ask").textContent = tidy(s.ask);
    $("choices").className = "choices";
    if (numeric) {
      $("number").value = "";
      $("unit").textContent = s.unit || "";
      refuse(false);
    } else {
      $("choices").replaceChildren(...s.options.map((o, k) => option(k + 1, o.label, () => choose(o, k))));
    }
  };
}

// The block takes the height of stop k's tallest part, the situation, the
// question or the longest scene that can follow, so nothing in it moves while
// the stop lasts. Each part is put on in turn and measured before anything is
// painted, then the part on show is put back as it was: each part's words
// live in their own elements, so the part on show keeps its words, its answer
// half typed and the focus.
function size(k) {
  const el = $("scene"), s = run.steps[k], now = el.dataset.phase;
  const label = $("onward").textContent, focus = document.activeElement;
  const said = [$("echo").textContent, $("then").textContent];
  el.style.minHeight = "";
  const ends = s.options?.length ? s.options.map((o) => [o.label, o.then || s.then])
    : [[["0000", s.unit].filter(Boolean).join(" "), s.then]];
  const parts = [["story", story(s)], ["question", question(s)], ...ends.map(([words, then]) => ["then", after(words, then)])];
  let top = 0;
  for (const [name, fill] of parts) {
    lay(name, "Wjeżdżam na jarmark", name === now && name === "question" ? null : fill);
    top = Math.max(top, el.getBoundingClientRect().height);
  }
  el.style.minHeight = `${Math.ceil(top)}px`;
  [$("echo").textContent, $("then").textContent] = said;
  lay(now, label);
  if (focus !== document.activeElement) focus?.focus({ preventScroll: true });
}

// A window of another size wraps the words anew: once it stops changing, the
// block is measured again for the stop it shows, or when the wagon stands.
let stale = false;
let resizing = 0;
addEventListener("resize", () => {
  clearTimeout(resizing);
  resizing = setTimeout(() => {
    stale = true;
    refit();
  }, 120);
});
function refit() {
  const el = $("scene");
  if (!run || el.hidden || "moving" in el.dataset || busy || i >= run.steps.length) return;
  stale = false;
  size(i);
}

// The card goes from its old height to its new one, so its bottom edge
// slides instead of jumping.
function grow(el, was) {
  const now = el.offsetHeight;
  if (now !== was && !calm.matches) el.animate({ height: [`${was}px`, `${now}px`] }, IN);
}

// The stop the wagon is heading for: its number, its picture, its name.
function approach(k) {
  const s = run.steps[k];
  $("where").textContent = `Przystanek ${k + 1} z ${run.steps.length}`;
  $("steps").hidden = false;
  $("scene-art").replaceChildren(...[art(s.id)].filter(Boolean));
  $("title").textContent = s.title;
}

// The wagon stands at the stop: its dot on the road is held, and under the
// situation, told on the way, the button to go on comes in. A key still held
// from the drive doesn't press it: the button waits for the key to be let go,
// so the situation is never skipped unread.
let down = false;
let held = false;
addEventListener("keydown", () => { down = true; }, true);
addEventListener("keyup", () => { down = held = false; }, true);

function arrive() {
  const bottom = $("bottom"), go = $("onward");
  busy = false;
  held = down;
  road.hold(i);
  if (stale) refit();
  bottom.getAnimations().forEach((x) => x.cancel());
  if (!calm.matches) bottom.animate({ opacity: [0, 1], transform: ["translateY(6px)", "none"] }, IN);
  next = ask;
  go.setAttribute("aria-describedby", "story");
  go.focus({ preventScroll: true });
}

// While the wagon drives, a click on the page or Enter or Space brings it
// there at once. The key goes no further, and a key held down doesn't hurry.
function hurry(e) {
  if (!("moving" in $("scene").dataset)) return;
  if (e.type === "keydown") {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
  }
  road.hurry();
}
addEventListener("keydown", hurry, true);
$("app").addEventListener("pointerdown", hurry);

async function ask() {
  const s = run.steps[i];
  const numeric = !s.options || s.options.length === 0;
  calmPointer();
  await phase("question", null, null, question(s));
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
  settle($("choices"), k, () => answer(o.value, o.then, o.label));
}

function number() {
  const v = $("number").value.replace(/\s/g, "").replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(v) ? v : null;
}

function refuse(on) {
  $("hint").hidden = !on;
  $("number").setAttribute("aria-invalid", String(on));
}

// The answer is given and stays given: its dot on the road fills, and the
// stop goes on with what comes of it.
async function answer(value, then, said) {
  const s = run.steps[i];
  answers.push({ id: s.id, value: String(value) });
  road.fill();
  const last = i === run.steps.length - 1;
  await phase("then", last ? "Wjeżdżam na jarmark" : "Ruszam dalej", () => travel(last),
    after(said || [value, s.unit].filter(Boolean).join(" "), then || s.then));
  $("onward").focus({ preventScroll: true });
}

// The dot lets go and the words leave the block. While the wagon drives, the
// block takes the next stop, its head, its height and its situation to read
// on the way; the button comes when the wagon stands.
async function travel(last) {
  if (busy === "road") return;
  busy = "road";
  const n = run.steps.length, el = $("scene");
  next = null;
  steps("road");
  $("onward").removeAttribute("aria-describedby");
  await Promise.all([road.release(), fade([$("body"), $("bottom")])]);
  el.dataset.moving = "";
  lay("road");
  const ride = road.drive(i + 1, n, { arrived: last });
  await swap([$("where"), $("scene-art"), $("title"), $("body")], () => {
    if (last) return fair();
    const was = el.offsetHeight;
    approach(i + 1);
    size(i + 1);
    steps("story");
    lay("story", "Do rzeczy", story(run.steps[i + 1]));
    grow(el, was);
  });
  await ride;
  delete el.dataset.moving;
  i++;
  if (last) {
    road.hear.bell();
    finish();
  } else arrive();
}

function fair() {
  $("where").textContent = "Jarmark";
  $("steps").hidden = true;
  $("scene-art").replaceChildren(art("turn"));
  $("title").textContent = "Siwek czuje już zapach pierników";
  const was = $("scene").offsetHeight;
  $("scene").style.minHeight = "";
  grow($("scene"), was);
}

async function finish() {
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

// The fair: the reckoning in three tabs on one card; the wagon turns for home.
function ended(review) {
  const items = review;
  $("pane-score").replaceChildren(...diagnosis(items));
  $("pane-riddles").replaceChildren(...riddles(items));
  const t = tricks(items);
  $("pane-tricks").replaceChildren(...t);
  $("tab-tricks").hidden = !t.length;
  pick($("tab-score"));
  only("result");
  $("result-title").focus({ preventScroll: true });
  const n = Number($("road").dataset.stops);
  road.place(n, n, { arrived: true });
  clearTimeout(homeward);
  homeward = setTimeout(() => road.drive(0, n, { home: true }).then(() => road.place(0, n)), calm.matches ? 0 : 1500);
}
let homeward = 0;

const PANES = { "tab-score": "pane-score", "tab-riddles": "pane-riddles", "tab-tricks": "pane-tricks" };
const TABS = Object.keys(PANES);
function pick(tab) {
  for (const id of TABS) {
    const t = $(id), on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    $(PANES[id]).hidden = !on;
  }
}
for (const id of TABS) {
  $(id).onclick = () => pick($(id));
  $(id).onkeydown = (e) => {
    const shown = TABS.map($).filter((t) => !t.hidden);
    const k = shown.indexOf($(id));
    const to = e.key === "ArrowRight" ? shown[(k + 1) % shown.length]
      : e.key === "ArrowLeft" ? shown[(k - 1 + shown.length) % shown.length] : null;
    if (!to) return;
    e.preventDefault();
    pick(to);
    to.focus();
  };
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
    ...(fred.length === 3 ? [`W trzech zagadkach z oryginalnego testu Fredericka (miecz, kowale, rzęsa) masz ${fred.filter((x) => x.right).length} z 3. Średnia w jego badaniach: 1,24 z 3 (3428 osób).`] : []),
    ...[peers(s.right)].filter(Boolean),
  ];
  return [
    head, band,
    tag("p", null, s.band.what),
    ...[first].filter(Boolean),
    ...(compare.length ? [tag("h3", "part", "Na tle innych"), ...compare.map((t) => tag("p", null, t))] : []),
    tag("h3", "part", "Co z tego wynika"),
    tag("p", null, "Wyższy wynik w tym teście idzie w parze z lepszym odróżnianiem fake newsów (Pennycook i Rand, 2019) i rzadszymi błędami poznawczymi, niezależnie od inteligencji (Toplak, West i Stanovich, 2011)."),
  ];
}

// One line of the reckoning that opens to say more: a mark, the name, what
// it came to; inside, the details.
function fold(mark, name, value, valueCls, inside, open = false) {
  const d = document.createElement("details");
  d.className = "fold";
  d.open = open;
  const head = document.createElement("summary");
  const m = tag("span", `mark ${mark}`);
  m.setAttribute("aria-hidden", "true");
  head.append(m, tag("span", "name", name), tag("b", valueCls, value));
  const body = tag("div", "inside");
  body.append(...inside);
  d.append(head, body);
  return d;
}

// The riddles, wrong ones first: each shows what was given, and opens to the
// question, the right answer and why.
function riddles(items) {
  const crt = scoreOf(items).crt;
  const wrong = crt.filter((x) => !x.right), right = crt.filter((x) => x.right);
  const head = tag("p", "tally");
  head.append(tag("b", null, String(right.length)), " dobrze, ", tag("b", null, String(wrong.length)), " źle. Kliknij zagadkę, żeby zobaczyć rozwiązanie.");
  const list = tag("div", "folds");
  for (const x of [...wrong, ...right]) {
    const inside = [tag("p", "q", x.ask)];
    if (!x.right) inside.push(tag("p", "fix", `Prawidłowa odpowiedź: ${x.answer}${x.first ? ". Twoja to typowa pierwsza myśl." : "."}`));
    inside.push(tag("p", "why", x.why));
    list.append(fold(x.right ? "ok" : "no", x.title, x.said, x.right ? "good" : "bad", inside));
  }
  return [head, list, rule(TRAPS.crt),
    tag("p", "study", "Źródła zagadek: Frederick (2005), Thomson i Oppenheimer (2016), Toplak, West i Stanovich (2014).")];
}

// The three tricks: each says in one line how it went, and opens to what it
// is, the situations one by one and the rule to take home.
function tricks(items) {
  const pairs = pairsOf(items), sunk = items.filter((x) => x.kind === "sunk");
  const prices = items.filter((x) => x.kind === "anchor");
  const body = [];
  const section = (t, caught, outcome, rows, verdict) => {
    const list = tag("div", "solved");
    for (const [name, value, bad, note] of rows) {
      const r = tag("div", "solved-row");
      const v = tag("span", "v");
      v.append(tag("b", bad ? "hit" : null, value), ...(note ? [tag("small", null, note)] : []));
      r.append(tag("span", "q", name), v);
      list.append(r);
    }
    const d = fold(caught ? "caught" : "free", t.name, verdict || (caught ? "złapało cię" : "nie dało rady"), caught ? "hit" : verdict ? "dim" : "good",
      [tag("p", "summary", outcome), tag("p", "effect", t.effect), tag("p", "lead-in", t.what), list, rule(t)]);
    d.classList.add("trick");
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
        y.said, false, typical.has(y.id) ? `inni bez liczby: ${num(typical.get(y.id))}` : null]),
      p ? null : "jeszcze nie wiadomo");
  }
  if (body.length) body.unshift(tag("p", "tally", "Trzy sztuczki, które działają na prawie każdego. Kliknij, żeby zobaczyć, jak poszło i jak się bronić."));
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

road.place(0, Number($("road").dataset.stops));
$("intro-art").replaceChildren(art("intro"));
$("result-art").replaceChildren(art("turn"));

$("start").onclick = start;
$("onward").onclick = (e) => {
  if (held && e.detail === 0) return;
  next?.();
};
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
