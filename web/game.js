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
  $("count").hidden = true;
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
  return `Na tym komputerze niższy wynik ma ${share(below)} graczy, taki sam ${share(scores[right] || 0)} (${total} ${plural(total, "gra", "gry", "gier")} z pełnym testem).`;
}

function diagnosis(items) {
  const s = scoreOf(items);
  const fred = s.crt.filter((x) => FREDERICK.includes(x.id));
  const head = tag("p", "score");
  head.append(tag("b", null, String(s.right)), ` z ${s.n}`);
  const band = tag("p", "band");
  band.append(tag("b", null, s.band.name), ` · ${s.band.style}`);
  const wrong = s.n - s.right;
  const fast = "typowa pierwsza myśl, czyli odpowiedź, która przychodzi od razu";
  const first = !wrong ? null : tag("p", null,
    s.first === 0 ? "Żaden z twoich błędów nie był typową pierwszą myślą: to były inne pomyłki."
      : s.first === wrong ? (wrong === 1 ? `Twój błąd to ${fast}.` : `Wszystkie ${wrong} ${plural(wrong, "błąd", "błędy", "błędów")} to ${fast}.`)
        : `Z ${wrong} błędów ${s.first} to ${fast}.`);
  const compare = [
    ...(fred.length === 3 ? [`Trzy zagadki to oryginalny test Fredericka (miecz, kowale, rzęsa). Masz z nich ${fred.filter((x) => x.right).length} z 3, a średnia w jego badaniach to 1,24 z 3 (3428 osób).`] : []),
    ...[peers(s.right)].filter(Boolean),
  ];
  return [
    head, scale(s.right, s.n), band,
    tag("p", null, s.band.what),
    ...[first].filter(Boolean),
    ...(compare.length ? [tag("h3", "part", "Na tle innych"), ...compare.map((t) => tag("p", null, t))] : []),
    tag("h3", "part", "Co to znaczy"),
    tag("p", null, "W badaniach osoby z wyższym wynikiem lepiej odróżniają prawdziwe wiadomości od fałszywych (Pennycook i Rand, 2019) i rzadziej ulegają innym błędom myślenia, niezależnie od inteligencji (Toplak, West i Stanovich, 2011)."),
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

function tricks(items) {
  const cards = [], pairs = pairsOf(items), sunk = items.filter((x) => x.kind === "sunk");
  const prices = items.filter((x) => x.kind === "anchor");
  const summary = (caught, text) => tag("p", caught ? "summary caught" : "summary", text);
  if (pairs.length) {
    const changed = pairs.filter(([g, l]) => g.value !== l.value).length;
    cards.push({ art: pairs[0][0].id, trap: TRAPS.frame, body: [
      summary(changed > 0, changed ? `Słowa zmieniły twój wybór w ${changed} z ${pairs.length} par.` : "W każdej parze wybierasz tak samo: słowa cię nie złapały."),
      tag("p", "lead-in", TRAPS.frame.what),
      ...pairs.map(([g, l]) => {
        const d = item("", g.group);
        d.append(
          line("Opis jako zysk", g.label),
          line("Opis jako strata", l.label),
          g.value !== l.value ? verdict(true, "Słowa zmieniły twój wybór") : verdict(false, "Wybierasz tak samo"),
          tag("p", "why", g.why));
        return d;
      }),
      tag("p", "why study", "W badaniach pewną opcję przy zysku wybierało 72–84% osób, przy stracie tylko 22–31% (Tversky i Kahneman, 1981; Kahneman i Tversky, 1979)."),
    ] });
  }
  if (sunk.length) {
    const stayed = sunk.filter((x) => x.value === "keep").length;
    cards.push({ art: sunk[0].id, trap: TRAPS.sunk, body: [
      summary(stayed > 0, stayed ? `Zostajesz przy opłaconym w ${stayed} z ${sunk.length} sytuacji.` : "Ani razu nie zostajesz przy opłaconym."),
      tag("p", "lead-in", TRAPS.sunk.what),
      ...sunk.map((x) => {
        const d = item("", x.title);
        d.append(
          line("Twój wybór", x.label),
          x.value === "keep" ? verdict(true, "Zostajesz przy opłaconym") : verdict(false, "Nie dajesz się"),
          tag("p", "why", x.why));
        return d;
      }),
      tag("p", "why study", "Sytuacje z badań Arkesa i Blumer (1985)."),
    ] });
  }
  if (prices.length) {
    const p = pull(prices);
    const typical = new Map(p ? [[p.hi.id, p.hi.typical], [p.lo.id, p.lo.typical]] : []);
    cards.push({ art: prices[0].id, trap: TRAPS.anchor, body: [
      p ? summary(p.pulled, p.pulled ? "Liczba w pytaniu pociągnęła twoje wyceny." : "Liczba w pytaniu nie pociągnęła twoich wycen.")
        : summary(false, "Na razie za mało gier na tym komputerze, żeby ocenić to u ciebie."),
      tag("p", "lead-in", TRAPS.anchor.what),
      ...prices.filter((y) => y.anchor != null).map((y) => {
        const d = item("", y.title);
        d.append(line("Liczba w pytaniu", `${y.question} monet`), line("Twoja wycena", y.said));
        if (typical.has(y.id)) d.append(line("Inni, bez liczby", `${num(typical.get(y.id))} monet`));
        return d;
      }),
      ...(p ? [] : others(prices)),
      tag("p", "why study", "W badaniu Tversky’ego i Kahnemana (1974) ludzie, którzy wylosowali na kole fortuny 10, oceniali, że kraje Afryki to 25% członków ONZ, a ci, którzy wylosowali 65, że 45%."),
    ] });
  }
  return cards.map((c, k) => ({ art: c.art, kind: `Sztuczka ${k + 1} z ${cards.length}`, title: c.trap.name, body: c.body }));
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

// One player's prices show no pull, since each hears other numbers. The
// players before show it, once there are enough of them.
function others(prices) {
  const rows = (group?.anchors || []).filter((a) => a.n.high >= ENOUGH && a.n.low >= ENOUGH)
    .filter((a) => prices.some((y) => y.id === a.id));
  if (!rows.length) return [tag("p", "why", "Żeby to ocenić, gra porównuje twoje wyceny z wycenami graczy, którzy nie usłyszeli żadnej liczby. Wystarczy 5 takich gier.")];
  const t = tag("table", "pull");
  const head = tag("tr");
  head.append(tag("th", null, "Przedmiot"), tag("th", null, "Po wysokiej liczbie"), tag("th", null, "Po niskiej liczbie"));
  const cell = (price, heard) => {
    const td = tag("td");
    td.append(tag("b", null, `${num(price)} monet`), tag("span", "heard", `w pytaniu ${num(heard)}`));
    return td;
  };
  t.append(head, ...rows.map((a) => {
    const tr = tag("tr");
    tr.append(tag("th", null, a.title), cell(a.median.high, a.high), cell(a.median.low, a.low));
    return tr;
  }));
  return [tag("p", "why", "Tymczasem tak wyceniają inni gracze (środkowa wycena), zależnie od liczby w pytaniu:"), t];
}

function results(items) {
  return [
    { art: "skrot", kind: "Wynik testu", title: "Refleksja poznawcza", body: diagnosis(items) },
    { art: "nauka", kind: "Wynik testu", title: "Zagadki i rozwiązania", body: riddles(items) },
    ...tricks(items),
  ];
}

function reveal() {
  const c = reveals[r], n = $("stops").children.length;
  $("step").textContent = r + 1;
  road(Math.round(n * (1 - (r + 1) / (reveals.length + 1))), n, true);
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

  $("result-title").textContent = tidy(`Wynik testu: ${s.right} z ${s.n}`);
  const anchored = prices.length ? pull(prices) : null;
  const caught = [changed && TRAPS.frame.name, stayed && TRAPS.sunk.name, anchored?.pulled && TRAPS.anchor.name].filter(Boolean).map((n) => `„${n}”`);
  $("result-line").textContent = tidy(`${s.band.name} (${s.band.style}). ` + (caught.length
    ? `${caught.length > 1 ? "Sztuczki, na które się łapiesz" : "Sztuczka, na którą się łapiesz"}: ${caught.length > 1 ? `${caught.slice(0, -1).join(", ")} i ${caught.at(-1)}` : caught[0]}.`
    : "Żadna ze sztuczek cię nie złapała."));

  const cards = [];
  if (s.n) cards.push(trap(TRAPS.crt,
    `Zagadki: dobrze ${s.right} z ${s.n}. ` + (s.first ? `Pierwsza myśl wygrała ${times(s.first)}.` : "Pierwsza myśl ani razu nie wygrała."), s.first > 0));
  if (pairs.length) cards.push(trap(TRAPS.frame,
    changed ? `W ${changed} z ${pairs.length} par słowa zmieniły twój wybór.` : "W każdej parze wybierasz tak samo.", changed > 0));
  if (sunk.length) cards.push(trap(TRAPS.sunk,
    stayed ? `W ${stayed} z ${sunk.length} sytuacji zostajesz przy opłaconym.` : "Ani razu nie zostajesz przy opłaconym.", stayed > 0));
  if (prices.length) cards.push(trap(TRAPS.anchor,
    !anchored ? "Na razie za mało gier na tym komputerze, żeby to ocenić. Widać ją na stronie „Wyniki graczy”."
      : anchored.pulled ? "Liczba w pytaniu pociągnęła twoje wyceny." : "Liczba w pytaniu nie pociągnęła twoich wycen.", anchored?.pulled));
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
$("intro-next").onclick = () => turnPage(page + 1);
$("intro-back").onclick = () => turnPage(page - 1);
$("skip").onclick = start;
$("start").onclick = start;

const about = $("about");
$("help").onclick = () => about.showModal();
about.addEventListener("click", (e) => { if (e.target === about) about.close(); });
$("homeward").onclick = () => {
  r = 0;
  count("Wynik ", reveals.length);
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
