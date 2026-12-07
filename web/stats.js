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

// Below this many answers a percentage or a median says more about chance
// than about players.
const ENOUGH = 5;

// Polish plural: one, few (2-4, not 12-14), many.
function plural(n, one, few, many) {
  if (n === 1) return one;
  const d = n % 10, h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}
const games = (n) => `${n} ${plural(n, "gra", "gry", "gier")}`;
const estimates = (n) => `${n} ${plural(n, "wycena", "wyceny", "wycen")}`;

// One row of a chart: parts of a track that is the whole group, then the
// number in words. A part is [share 0..1, colour, class].
function row(parts, n, text, tip) {
  const r = el("div", "row");
  if (n === 0) {
    r.append(el("span", "val none", "brak odpowiedzi"));
    return r;
  }
  const track = el("div", "track");
  for (const [share, color, cls] of parts) {
    if (share <= 0) continue;
    const part = el("div", cls);
    part.style.width = share * 100 + "%";
    part.style.background = color;
    track.append(part);
  }
  r.append(track, el("span", "val", text));
  r.setAttribute("role", "img");
  r.setAttribute("aria-label", tip);
  r.dataset.tip = tip;
  return r;
}

const of = (share, n) => `${Math.round(share * n)} z ${n}`;

function crt(s) {
  $("crt").replaceChildren(...s.crt.flatMap((q) => {
    const other = Math.max(0, 1 - q.correct - q.intuitive);
    if (q.n < ENOUGH) return [el("div", "label", q.title), el("span", "val none", `za mało danych (${q.n} z ${ENOUGH})`)];
    return [el("div", "label", q.title), row([
      [q.correct, "var(--series-1)"],
      [q.intuitive, "var(--series-2)"],
      [other, "var(--series-rest)", "rest"],
    ], q.n, `dobrze ${pct(q.correct)} · ${of(q.correct, q.n)}`,
    `${q.title}: dobra odpowiedź ${pct(q.correct)}, pierwsza myśl ${pct(q.intuitive)}, inny błąd ${pct(other)}; ${games(q.n)}`)];
  }));
}

// How many riddles each player solved, over the games where every one was answered.
function scores(s) {
  const counts = s.scores || [];
  const total = counts.reduce((a, b) => a + b, 0);
  if (total < ENOUGH) {
    $("scores-note").textContent = `Wykres pojawi się po ${ENOUGH} pełnych grach. Na razie: ${total}.`;
    $("scores").replaceChildren();
    return;
  }
  $("scores").replaceChildren(...counts.flatMap((n, k) => [el("div", "label", `${k} z ${counts.length - 1}`),
    row([[n / total, "var(--series-1)"]], total, `${pct(n / total)} · ${n} z ${total}`,
      `${k} z ${counts.length - 1} dobrze: ${games(n)} z ${total}`)]));
}

function frames(s) {
  $("frames").replaceChildren(...s.frames.flatMap((f) => {
    const bars = el("div", "bars");
    bars.append(
      row([[f.sureGain, "var(--series-1)"]], f.gainN, `zysk ${pct(f.sureGain)} · ${of(f.sureGain, f.gainN)}`,
        `${f.title}, opis jako zysk: pewny wynik wybrano w ${of(f.sureGain, f.gainN)} gier`),
      row([[f.sureLoss, "var(--series-2)"]], f.lossN, `strata ${pct(f.sureLoss)} · ${of(f.sureLoss, f.lossN)}`,
        `${f.title}, opis jako strata: pewny wynik wybrano w ${of(f.sureLoss, f.lossN)} gier`),
    );
    return [el("div", "label", f.title), bars];
  }));
}

function sunk(s) {
  $("sunk").replaceChildren(...s.sunk.flatMap((q) => [el("div", "label", q.title),
    row([[q.share, "var(--series-2)"]], q.n, `${pct(q.share)} · ${of(q.share, q.n)}`,
      `${q.title}: to, co już opłacone, wybrano w ${of(q.share, q.n)} gier`)]));
}

function anchors(s) {
  const variants = [["low", "Niska liczba"], ["control", "Bez liczby"], ["high", "Wysoka liczba"]];
  const head = el("tr");
  for (const h of ["Przedmiot", ...variants.map(([, n]) => n)]) {
    const th = el("th", null, h);
    th.scope = "col";
    head.append(th);
  }
  const thead = el("thead");
  thead.append(head);
  const tbody = el("tbody");
  tbody.append(...s.anchors.map((a) => {
    const tr = el("tr");
    const name = el("th", null, a.title);
    name.scope = "row";
    name.append(el("div", "dim small", `liczby ${fmt(a.low)} i ${fmt(a.high)}`));
    tr.append(name);
    for (const [v] of variants) {
      const n = a.n[v], m = a.median[v];
      const td = el("td", n < ENOUGH ? "dim" : null, n < ENOUGH ? "za mało wycen" : fmt(m));
      td.append(el("div", "dim small", n < ENOUGH ? `${n} z ${ENOUGH}` : estimates(n)));
      tr.append(td);
    }
    return tr;
  }));
  $("anchors").replaceChildren(thead, tbody);
}

// A pointer over a row shows its numbers in full above that row's bar, clear
// of the numbers beside the bars; below it when there is no room above.
const tip = $("tip");
let shown = null;
const hideTip = () => { tip.hidden = true; shown = null; };
document.addEventListener("mousemove", (e) => {
  const t = e.target.closest("[data-tip]");
  if (!t) return hideTip();
  if (t === shown) return;
  shown = t;
  tip.textContent = t.dataset.tip;
  tip.hidden = false;
  const row = t.getBoundingClientRect(), box = $("app").getBoundingClientRect();
  const above = row.top - tip.offsetHeight - 6;
  tip.style.left = Math.max(8, Math.min(row.left, innerWidth - tip.offsetWidth - 8)) + "px";
  tip.style.top = (above < box.top ? row.bottom + 6 : above) + "px";
});
document.addEventListener("mouseleave", hideTip);
$("app").addEventListener("scroll", hideTip);

// The game just played is still open on the other page: go back to its result.
try {
  if (sessionStorage.getItem("heurystyka-result")) {
    $("back").href = "./#wynik";
    $("back").querySelector("span").textContent = "Wróć do wyniku";
  }
} catch { /* the link then leads to the start */ }

async function load() {
  $("failed").hidden = true;
  $("summary").textContent = "Wczytuję wyniki…";
  let s;
  try {
    const res = await fetch("api/stats");
    if (!res.ok) throw new Error(res.status);
    s = await res.json();
  } catch {
    $("summary").textContent = "Nie udało się wczytać statystyk. Spróbuj jeszcze raz, a jeśli problem wróci, uruchom program ponownie.";
    $("failed").hidden = false;
    $("retry").focus();
    return;
  }
  if (s.players < ENOUGH) {
    $("summary").textContent = s.players === 0
      ? `Na tym komputerze nie ma jeszcze zapisanych gier. Wykresy odblokują się po ${ENOUGH} rozgrywkach.`
      : `Ukończone gry na tym komputerze: ${s.players}. Wykresy odblokują się po ${ENOUGH} rozgrywkach, wcześniej procenty mówią więcej o przypadku niż o graczach.`;
    return;
  }
  $("summary").textContent = `Ukończone gry na tym komputerze: ${s.players}.`;
  scores(s);
  crt(s);
  frames(s);
  sunk(s);
  anchors(s);
  $("app").classList.add("wide");
  $("charts").hidden = false;
}

$("retry").onclick = load;
load();
