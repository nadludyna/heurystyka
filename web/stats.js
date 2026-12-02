"use strict";

const $ = (id) => document.getElementById(id);
const pct = (x) => Math.round(x * 100) + "%";
const fmt = (x) => (x == null ? "–" : Math.round(x).toLocaleString("pl-PL"));
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// Polish plural of "gra".
function games(n) {
  if (n === 1) return "gra";
  const d = n % 10, h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? "gry" : "gier";
}

// One horizontal bar with its value at the end. share is 0..1.
function bar(share, color, tip) {
  const row = el("div", "row");
  const f = el("div", "fill");
  f.style.width = `calc(${share * 100}% - 48px * ${share})`;
  f.style.background = color;
  row.dataset.tip = tip;
  row.append(f, el("span", "val", pct(share)));
  return row;
}

function table(id, head, rows) {
  const t = $(id);
  const tr = el("tr");
  for (const h of head) tr.append(el("th", null, h));
  t.replaceChildren(tr, ...rows.map((r) => {
    const tr = el("tr");
    for (const c of r) tr.append(el("td", null, c));
    return tr;
  }));
}

function tiles(s) {
  const a = s.average;
  const items = [
    ["Refleksja", a.reflection, pct],
    ["Nadmierna pewność", a.overconfidence, (x) => (x > 0 ? "+" : "") + Math.round(x * 100) + " pp"],
    ["Zakotwiczenie", a.anchoring, pct],
    ["Ramowanie", a.framing, pct],
    ["Awersja do straty (mediana)", a.lossAversion, (x) => "×" + x.toFixed(1).replace(".", ",")],
    ["Utopione koszty", a.sunkCost, pct],
  ];
  $("tiles").replaceChildren(...items.map(([name, v, f]) => {
    const t = el("div", "tile");
    t.append(el("div", "name", name), el("div", "value", v == null ? "–" : f(v)));
    return t;
  }));
}

function frames(s) {
  const c = $("frames");
  c.replaceChildren();
  for (const f of s.frames) {
    const bars = el("div", "bars");
    bars.append(
      bar(f.sureGain, "var(--series-1)", `${f.title}, opis jako zysk: ${pct(f.sureGain)} wybrało pewną opcję (n=${f.gainN})`),
      bar(f.sureLoss, "var(--series-2)", `${f.title}, opis jako strata: ${pct(f.sureLoss)} wybrało pewną opcję (n=${f.lossN})`),
    );
    c.append(el("div", "label", f.title), bars);
  }
  table("frames-table", ["Para", "Zysk: pewna opcja", "n", "Strata: pewna opcja", "n"],
    s.frames.map((f) => [f.title, pct(f.sureGain), f.gainN, pct(f.sureLoss), f.lossN]));
}

function anchors(s) {
  const variants = [["high", "wysoka"], ["low", "niska"], ["control", "kontrolna"]];
  table("anchors", ["Przedmiot", "Kotwice", ...variants.map(([, n]) => `Mediana: ${n}`), "Odniesienie", "Indeks"],
    s.anchors.map((a) => [
      a.title,
      `${fmt(a.high)} / ${fmt(a.low)}`,
      ...variants.map(([v]) => `${fmt(a.median[v])} (n=${a.n[v]})`),
      `${fmt(a.reference)} ${a.calibrated ? "(z danych)" : "(wstępne)"}`,
      a.index == null ? "–" : (Math.abs(a.index) < 0.005 ? 0 : a.index).toFixed(2).replace(".", ","),
    ]));
}

function gambles(s) {
  const c = $("gambles");
  c.replaceChildren();
  for (const g of s.gambles) {
    const win = Math.round(g.ratio * 100);
    c.append(el("div", "label", `wygrana ${win}`),
      bar(g.accepted, "var(--series-1)", `Wygrana ${win} / strata 100: zagrało ${pct(g.accepted)} (n=${g.n})`));
  }
  table("gambles-table", ["Wygrana", "Strata", "Przyjęło", "n"],
    s.gambles.map((g) => [Math.round(g.ratio * 100), 100, pct(g.accepted), g.n]));
}

function crt(s) {
  const c = $("crt");
  c.replaceChildren();
  for (const q of s.crt) {
    const stack = el("div", "stack");
    const other = Math.max(0, 1 - q.correct - q.intuitive);
    for (const [share, color, what] of [
      [q.correct, "var(--series-1)", "dobra odpowiedź"],
      [q.intuitive, "var(--series-2)", "intuicyjna pomyłka"],
      [other, "var(--series-rest)", "inna"],
    ]) {
      if (share <= 0) continue;
      const seg = el("div");
      seg.style.flex = String(share);
      seg.style.background = color;
      seg.dataset.tip = `${q.title}: ${what} ${pct(share)} (n=${q.n})`;
      stack.append(seg);
    }
    if (q.n === 0) stack.append(el("span", "val muted", "brak odpowiedzi"));
    c.append(el("div", "label", q.title), stack);
  }
  table("crt-table", ["Zagadka", "Dobra", "Intuicyjna pomyłka", "Średnia pewność", "n"],
    s.crt.map((q) => [q.title, pct(q.correct), pct(q.intuitive), q.confidence == null ? "–" : pct(q.confidence), q.n]));
}

function sunk(s) {
  const c = $("sunk");
  c.replaceChildren();
  for (const q of s.sunk) {
    c.append(el("div", "label", q.title),
      bar(q.share, "var(--series-1)", `${q.title}: ${pct(q.share)} zostało przy opłaconym (n=${q.n})`));
  }
  table("sunk-table", ["Sytuacja", "Zostaje przy opłaconym", "n"], s.sunk.map((q) => [q.title, pct(q.share), q.n]));
}

// Hover tooltip for every mark with data-tip.
const tip = $("tip");
document.addEventListener("mousemove", (e) => {
  const t = e.target.closest("[data-tip]");
  if (!t) {
    tip.hidden = true;
    return;
  }
  tip.textContent = t.dataset.tip;
  tip.hidden = false;
  tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + "px";
  tip.style.top = e.clientY + 14 + "px";
});

(async () => {
  let s;
  try {
    const res = await fetch("api/stats");
    if (!res.ok) throw new Error(res.status);
    s = await res.json();
  } catch {
    $("summary").textContent = "Nie udało się wczytać wyników. Odśwież stronę, a jeśli to nie pomoże, uruchom grę ponownie.";
    return;
  }
  $("summary").textContent = s.players === 0
    ? "Na tym komputerze nikt jeszcze nie zagrał. Wyniki pojawią się tu po pierwszej grze."
    : `Na tym komputerze: ${s.players} ${games(s.players)}. Każda średnia liczy tylko graczy, którzy odpowiedzieli na dane pytanie.`;
  tiles(s);
  frames(s);
  anchors(s);
  gambles(s);
  crt(s);
  sunk(s);
})();
