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
  Sound.error();
  $("error-text").textContent = message;
  retry = again;
  $("count").hidden = true;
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
    return fail("Nie udało się zacząć gry. Spróbuj jeszcze raz, a jeśli to nie pomoże, uruchom grę ponownie.", start);
  }
  answers = [];
  i = 0;
  keep(null);
  Sound.start();
  count("Przystanek ", run.steps.length);
  show();
}

// A stop is told in two breaths: where you are, then what you need to know.
const told = (text) => text.split("\n").map(tidy);

function count(leg, total) {
  $("leg").textContent = leg;
  $("total").textContent = total;
  $("count").hidden = false;
}

function show() {
  const s = run.steps[i];
  busy = false;
  $("step").textContent = i + 1;
  road(i, run.steps.length);
  Sound.stage(i);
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
  $("count").hidden = true;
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
const said = (label, value) => {
  const p = tag("p", "said");
  p.append(tag("span", "label", label), tag("b", null, value));
  return p;
};
const verdict = (caught, text) => tag("p", caught ? "verdict caught" : "verdict", text);
const times = (n) => `${n} ${plural(n, "raz", "razy", "razy")}`;
const num = (n) => {
  const t = String(Math.round(n));
  return t.length > 4 ? t.replace(/\B(?=(\d{3})+$)/g, String.fromCharCode(160)) : t;
};

// The four things the game shows, in the words the player meets them in on
// the result and at home: the name, the rule that catches it, where it waits.
const TRAPS = {
  crt: { name: "Pierwsza myśl", effect: "refleksja poznawcza",
    rule: "Zanim odpowiesz, wstaw odpowiedź z powrotem do zadania i sprawdź, czy się zgadza.",
    life: "Czeka przy rabatach, ratach i procentach." },
  frame: { name: "Te same liczby, inne słowa", effect: "efekt ramowania",
    what: "Ten sam wybór raz podany jako zysk, raz jako strata. Przy zysku większość ludzi wybiera pewność, przy stracie ryzyko.",
    rule: "Powiedz to samo odwrotnie: zysk jako stratę, stratę jako zysk. Jeśli wybór się zmienia, decydowały słowa.",
    life: "„90% bez tłuszczu” to to samo, co „10% tłuszczu”." },
  sunk: { name: "Już zapłacone", effect: "efekt utopionych kosztów",
    what: "Wydanych pieniędzy nie odzyskasz, a mimo to ciągną decyzję za sobą.",
    rule: "Pytaj, co jeszcze zyskasz, a nie ile już wydałeś.",
    life: "Czeka przy nudnym filmie, nietrafionym kursie, naprawie starego auta." },
  anchor: { name: "Liczba w pytaniu", effect: "efekt zakotwiczenia",
    what: "Liczba rzucona w pytaniu ciągnie wycenę za sobą: po wysokiej ludzie wyceniają wyżej, po niskiej niżej.",
    rule: "Oceń sam, zanim usłyszysz cudzą liczbę. Usłyszana liczba to zdanie sprzedawcy, nie fakt.",
    life: "Czeka przy cenie wyjściowej w negocjacjach i przekreślonej cenie na promocji." },
};

// The scale of the test, split in three. The split is the game's own, not a
// published norm: it only puts the score into words.
const BANDS = [
  { name: "Ufasz pierwszej myśli", style: "styl intuicyjny", to: 0.4,
    what: "Najczęściej odpowiadasz tym, co przychodzi od razu. W codziennych sprawach to zwykle wystarcza, ale w zadaniach z haczykiem prowadzi do błędu." },
  { name: "Czasem sprawdzasz", style: "styl mieszany", to: 0.7,
    what: "Część pierwszych myśli łapiesz i poprawiasz, część przechodzi bez sprawdzenia. Haczyk działa wtedy, gdy zadanie wygląda na łatwe." },
  { name: "Sprawdzasz pierwszą myśl", style: "styl refleksyjny", to: Infinity,
    what: "Zanim odpowiesz, zwykle sprawdzasz, czy to, co przyszło od razu, naprawdę się zgadza. Dlatego rzadko łapiesz się na haczyki." },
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
  return `Na tym komputerze niższy wynik miało ${share(below)} graczy, taki sam ${share(scores[right] || 0)} (${total} ${plural(total, "gra", "gry", "gier")} z pełnym testem).`;
}

function diagnosis(items) {
  const s = scoreOf(items);
  const fred = s.crt.filter((x) => FREDERICK.includes(x.id));
  const head = tag("p", "score");
  head.append(tag("b", null, String(s.right)), ` z ${s.n}`);
  const band = tag("p", "band");
  band.append(tag("b", null, s.band.name), ` · ${s.band.style}`);
  return [
    head, scale(s.right, s.n), band,
    tag("p", "why", s.band.what),
    said("Pierwsza myśl wygrała: ", s.first ? `${times(s.first)} na ${s.n}` : "ani razu"),
    ...(fred.length === 3 ? [tag("p", "why", `Trzy zagadki pochodzą z oryginalnego testu Fredericka (miecz, kowale, rzęsa): masz z nich ${fred.filter((x) => x.right).length} z 3. Średnia w jego badaniach to 1,24 z 3 (3428 osób).`)] : []),
    ...[peers(s.right)].filter(Boolean).map((t) => tag("p", "why", t)),
    tag("p", "why study", "Co to znaczy: test mierzy, czy zatrzymujesz pierwszą myśl i ją sprawdzasz. W badaniach osoby z wyższym wynikiem lepiej odróżniają prawdziwe nagłówki od fałszywych (Pennycook i Rand, 2019) i rzadziej ulegają innym błędom myślenia, niezależnie od inteligencji (Toplak, West i Stanovich, 2011)."),
  ];
}

function riddles(items) {
  return [
    ...scoreOf(items).crt.map((x) => {
      const row = tag("div", x.right ? "riddle ok" : "riddle");
      row.append(tag("span", "mark", x.right ? "✓" : "✗"));
      const body = tag("div");
      const head = tag("p", "head");
      head.append(tag("b", null, x.title), " ", tag("span", "q", x.ask));
      body.append(head, tag("p", null, `Twoja odpowiedź: ${x.said}${x.first ? " (pierwsza myśl)" : ""}`));
      if (!x.right) body.append(tag("p", "why", `Dobra: ${x.answer}. ${x.why}`));
      row.append(body);
      return row;
    }),
    tag("p", "why study", "Zagadki: Frederick (2005), Thomson i Oppenheimer (2016), Toplak, West i Stanovich (2014), przeniesione w świat kupca z tymi samymi liczbami."),
  ];
}

function tricks(items) {
  const cards = [], pairs = pairsOf(items), sunk = items.filter((x) => x.kind === "sunk");
  const prices = items.filter((x) => x.kind === "anchor");
  const rule = (t) => tag("p", "rule", `Na przyszłość: ${t.rule}`);
  if (pairs.length) cards.push({ art: pairs[0][0].id, trap: TRAPS.frame, body: [
    tag("p", "lead-in", TRAPS.frame.what),
    ...pairs.flatMap(([g, l]) => [
      said(`${g.title}: `, g.label), said(`${l.title}: `, l.label),
      g.value !== l.value ? verdict(true, "Słowa zmieniły twój wybór") : verdict(false, "Wybierasz tak samo: słowa nie zadziałały"),
      tag("p", "why", g.why),
    ]),
    tag("p", "why study", "W badaniach pewną opcję przy zysku wybierało 72–84% osób, przy stracie tylko 22–31% (Tversky i Kahneman, 1981; Kahneman i Tversky, 1979)."),
    rule(TRAPS.frame),
  ] });
  if (sunk.length) cards.push({ art: sunk[0].id, trap: TRAPS.sunk, body: [
    tag("p", "lead-in", TRAPS.sunk.what),
    ...sunk.flatMap((x) => [
      said(`${x.title}: `, x.label),
      x.value === "keep" ? verdict(true, "Zostajesz przy opłaconym") : verdict(false, "Nie dajesz się"),
      tag("p", "why", x.why),
    ]),
    tag("p", "why study", "Pierwowzory: Arkes i Blumer (1985)."),
    rule(TRAPS.sunk),
  ] });
  if (prices.length) cards.push({ art: prices[0].id, trap: TRAPS.anchor, body: [
    tag("p", "lead-in", TRAPS.anchor.what),
    ...prices.map((y) => said(y.question ? `${y.title}, w pytaniu ${y.question}: ` : `${y.title}, pytanie bez liczby: `, y.said)),
    ...others(prices),
    tag("p", "why study", "W badaniu Tversky’ego i Kahnemana (1974) ludzie, którzy wylosowali na kole fortuny 10, oceniali, że kraje Afryki to 25% członków ONZ, a ci, którzy wylosowali 65, że 45%."),
    rule(TRAPS.anchor),
  ] });
  return cards.map((c, k) => ({ art: c.art, kind: `Sztuczka ${k + 1} z ${cards.length}`, title: c.trap.name, body: c.body }));
}

// One player's prices show no pull, since each hears other numbers. The
// players before show it, once there are enough of them.
function others(prices) {
  const rows = (group?.anchors || []).filter((a) => a.n.high >= ENOUGH && a.n.low >= ENOUGH)
    .filter((a) => prices.some((y) => y.id === a.id));
  if (!rows.length) return [tag("p", "why", "U jednej osoby tego nie widać, bo każdy gracz słyszy inne liczby. Widać to u wielu graczy naraz, na stronie „Wyniki graczy”.")];
  return [tag("p", "why", "Tak wyceniali gracze na tym komputerze (środkowa wycena):"),
    ...rows.map((a) => said(`${a.title}: `,
      `po ${num(a.high)} na ${num(a.median.high)}, po ${num(a.low)} na ${num(a.median.low)} monet`))];
}

function results(items) {
  return [
    { art: "skrot", kind: "Wynik testu", title: "Refleksja poznawcza", body: diagnosis(items) },
    { art: "nauka", kind: "Wynik testu", title: "Zagadki po kolei", body: riddles(items) },
    ...tricks(items),
  ];
}

function reveal() {
  const c = reveals[r], n = $("stops").children.length;
  $("step").textContent = r + 1;
  road(Math.round(n * (1 - (r + 1) / (reveals.length + 1))), n, true);
  Sound.stage(r);
  $("back-art").replaceChildren(...[art(c.art)].filter(Boolean));
  $("back-kind").textContent = c.kind;
  $("back-title").textContent = c.title;
  $("back-body").replaceChildren(...c.body);
  $("onward").textContent = r === reveals.length - 1 ? "Do domu" : "Dalej";
  only("back");
  $("onward").focus({ preventScroll: true });
}

// ---- home: the score in one line and a rule for each of the four ----

function trap(t, you, caught) {
  const d = tag("div", caught ? "trap caught" : "trap");
  const head = tag("div", "head");
  head.append(tag("span", "name", t.name), tag("span", "effect", t.effect));
  d.append(head, tag("p", "you", you), tag("p", "rule", t.rule), tag("p", "life", t.life));
  return d;
}

function renderResult(items) {
  const s = scoreOf(items);
  const sunk = items.filter((x) => x.kind === "sunk"), prices = items.filter((x) => x.kind === "anchor");
  const pairs = pairsOf(items);
  const changed = pairs.filter(([a, b]) => a.value !== b.value).length;
  const stayed = sunk.filter((x) => x.value === "keep").length;

  $("result-title").textContent = tidy(`Refleksja: ${s.right} z ${s.n}. ${s.band.name}`);
  const caught = [changed && TRAPS.frame.name, stayed && TRAPS.sunk.name].filter(Boolean);
  $("result-line").textContent = tidy(caught.length
    ? `Sztuczki, na które się łapiesz: ${caught.join(" i ").toLowerCase()}.`
    : "Żadna ze sztuczek, które da się zobaczyć u jednej osoby, cię nie złapała.");

  const cards = [];
  if (s.n) cards.push(trap(TRAPS.crt,
    `Zagadki: dobrze ${s.right} z ${s.n}. ` + (s.first ? `Pierwsza myśl wygrała ${times(s.first)}.` : "Pierwsza myśl ani razu nie wygrała."), s.first > 0));
  if (pairs.length) cards.push(trap(TRAPS.frame,
    changed ? `W ${changed} z ${pairs.length} par słowa zmieniły twój wybór.` : "W każdej parze wybierasz tak samo.", changed > 0));
  if (sunk.length) cards.push(trap(TRAPS.sunk,
    stayed ? `W ${stayed} z ${sunk.length} sytuacji zostajesz przy opłaconym.` : "Ani razu nie zostajesz przy opłaconym.", stayed > 0));
  if (prices.length) cards.push(trap(TRAPS.anchor,
    "U jednej osoby jej nie widać, pokazują ją „Wyniki graczy”."));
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
    $("games").hidden = line.length === 0 || page !== PAGES;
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
$("wagon").innerHTML = `<svg class="rig" viewBox="0 0 92 36">${RIG}</svg>`;
road(0, Number($("total").textContent));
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
  $("games").hidden = page !== PAGES || !$("games").textContent;
  enter($("intro"));
  (page === PAGES ? $("start") : $("intro-next")).focus({ preventScroll: true });
}
$("intro-next").onclick = () => { Sound.click(); turnPage(page + 1); };
$("intro-back").onclick = () => { Sound.click(); turnPage(page - 1); };
$("skip").onclick = start;
$("start").onclick = start;

const about = $("about");
$("help").onclick = () => about.showModal();
about.addEventListener("click", (e) => { if (e.target === about) about.close(); });
$("homeward").onclick = () => {
  r = 0;
  Sound.click();
  count("Wynik ", reveals.length);
  reveal();
};
$("onward").onclick = () => {
  Sound.click();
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
  Sound.click();
  answer(v);
};
info();
turnPage(1);

// Coming back from "Wyniki graczy": the result of the game just played is still here.
const back = location.hash === "#wynik" && kept();
if (back) {
  history.replaceState(null, "", "./");
  const stops = Number($("total").textContent);
  road(stops, stops);
  home(back);
}
