"use strict";

const $ = (id) => document.getElementById(id);
const pct = (x) => Math.round(x * 100) + "%";
const fmt = (x) => Math.round(x).toLocaleString("pl-PL");
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// Below this many games a percentage says more about chance than about players.
const ENOUGH = 5;

function few(n) {
  const d = n % 10, h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14);
}
const people = (n) => `${n} ${n === 1 ? "osoba" : few(n) ? "osoby" : "osób"}`;

function games(n) {
  if (n === 1) return "gra";
  return few(n) ? "gry" : "gier";
}

const none = () => el("span", "val none", "brak odpowiedzi");

// One horizontal bar with its value at the end. share is 0..1.
function bar(share, n, color, tip) {
  const row = el("div", "row");
  if (n === 0) {
    row.append(none());
    return row;
  }
  const f = el("div", "fill");
  f.style.width = `calc(${share * 100}% - 48px * ${share})`;
  f.style.background = color;
  row.dataset.tip = `${tip} (${people(n)})`;
  row.append(f, el("span", "val", pct(share)));
  return row;
}

function crt(s) {
  $("crt").replaceChildren(...s.crt.flatMap((q) => {
    const stack = el("div", "stack");
    if (q.n === 0) stack.append(none());
    const other = Math.max(0, 1 - q.correct - q.intuitive);
    for (const [share, color, what] of [
      [q.correct, "var(--series-1)", "dobra odpowiedź"],
      [q.intuitive, "var(--series-2)", "pierwsza myśl, błędna"],
      [other, "var(--series-rest)", "inna"],
    ]) {
      if (q.n === 0 || share <= 0) continue;
      const seg = el("div");
      seg.style.flex = String(share);
      seg.style.background = color;
      seg.dataset.tip = `${q.title}: ${what} ${pct(share)} (${people(q.n)})`;
      stack.append(seg);
    }
    const row = el("div", "row");
    stack.style.flex = "1";
    row.append(stack);
    if (q.n > 0) row.append(el("span", "val", `dobrze ${pct(q.correct)}`));
    return [el("div", "label", q.title), row];
  }));
}

function frames(s) {
  $("frames").replaceChildren(...s.frames.flatMap((f) => {
    const bars = el("div", "bars");
    bars.append(
      bar(f.sureGain, f.gainN, "var(--series-1)", `${f.title}, opis jako zysk: ${pct(f.sureGain)} wybrało pewną opcję`),
      bar(f.sureLoss, f.lossN, "var(--series-2)", `${f.title}, opis jako strata: ${pct(f.sureLoss)} wybrało pewną opcję`),
    );
    return [el("div", "label", f.title), bars];
  }));
}

function sunk(s) {
  $("sunk").replaceChildren(...s.sunk.flatMap((q) => [el("div", "label", q.title),
    bar(q.share, q.n, "var(--series-1)", `${q.title}: ${pct(q.share)} zostało przy opłaconym`)]));
}

function anchors(s) {
  const variants = [["high", "Po wysokiej liczbie"], ["low", "Po niskiej liczbie"], ["control", "Bez liczby"]];
  const head = el("tr");
  for (const h of ["Przedmiot", ...variants.map(([, n]) => n)]) head.append(el("th", null, h));
  $("anchors").replaceChildren(head, ...s.anchors.map((a) => {
    const tr = el("tr");
    const name = el("td", null, a.title);
    name.append(el("div", "dim small", `liczby ${fmt(a.high)} i ${fmt(a.low)}`));
    tr.append(name);
    for (const [v] of variants) {
      const m = a.median[v];
      tr.append(el("td", m == null ? "dim" : null, m == null ? "–" : `${fmt(m)} monet (${people(a.n[v])})`));
    }
    return tr;
  }));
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
  if (s.players < ENOUGH) {
    $("summary").textContent = s.players === 0
      ? `Na tym komputerze nikt jeszcze nie zagrał. Wykresy pojawią się po ${ENOUGH} grach.`
      : `Na tym komputerze: ${s.players} ${games(s.players)}. Wykresy pojawią się po ${ENOUGH} grach, wcześniej procenty mówią więcej o przypadku niż o graczach.`;
    return;
  }
  $("summary").textContent = `Na tym komputerze: ${s.players} ${games(s.players)}.`;
  crt(s);
  frames(s);
  sunk(s);
  anchors(s);
  $("charts").hidden = false;
})();
