"use strict";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let run = null;
let answers = [];
let i = 0;
let pending = null; // a numeric answer waiting for its confidence rating
let busy = false;   // an answer was given, the next scene is on its way
let retry = null;

const CONFIDENCE = [[20, "zgaduję"], [40, ""], [60, ""], [80, ""], [100, "na pewno"]];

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
  pending = null;
  $("step").textContent = i + 1;
  road(i, run.steps.length);
  Sound.stage(i);
  const pic = art(s.id);
  $("scene-art").replaceChildren(...(pic ? [pic] : []));
  $("title").textContent = s.title;
  $("text").textContent = s.text;
  $("confidence").hidden = true;

  const numeric = !s.options || s.options.length === 0;
  $("numeric").hidden = !numeric;
  $("choices").hidden = numeric;
  $("choices").className = "choices";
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
  settle($("choices"), k, () => answer({ value }));
}

function number() {
  const v = $("number").value.trim().replace(/\s/g, "").replace(",", ".");
  return v !== "" && Number.isFinite(Number(v)) ? v : null;
}

function askConfidence(value) {
  pending = value;
  const s = run.steps[i];
  $("given").textContent = `${value.replace(".", ",")} ${s.unit || ""}`.trim();
  $("numeric").hidden = true;
  $("confidence").hidden = false;
  const box = $("conf");
  box.className = "seg";
  box.replaceChildren(...CONFIDENCE.map(([c, note], k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.append(`${c}%`);
    const sm = document.createElement("small");
    sm.textContent = note;
    b.append(sm);
    b.onclick = () => rate(c, k);
    return b;
  }));
  enter($("confidence"));
  box.firstChild.focus({ preventScroll: true });
}

function rate(c, k) {
  if (busy) return;
  settle($("conf"), k, () => answer({ value: pending, confidence: c }));
}

function answer({ value, confidence }) {
  const a = { id: run.steps[i].id, value: String(value) };
  if (confidence !== undefined) a.confidence = confidence;
  answers.push(a);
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
  renderProfile(out.profile, out.others, out.players);
  only("result");
  $("again").focus({ preventScroll: true });
}

// ---- the result ----

const pct = (x) => Math.round(x * 100) + "%";
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// Each measure: how to show it and where it sits on a 0..1 scale.
const METRICS = [
  {
    key: "reflection", name: "Refleksja",
    show: (p) => pct(p.reflection),
    pos: (v) => v,
    note: (p) => `Zagadki rozwiązane dobrze. Szybkich, intuicyjnych pomyłek: ${p.intuitiveErrors}.`,
  },
  {
    key: "overconfidence", name: "Nadmierna pewność siebie",
    show: (p) => (p.overconfidence > 0 ? "+" : "") + Math.round(p.overconfidence * 100) + " pp",
    pos: (v) => (v + 1) / 2,
    note: () => "O ile punktów procentowych pewność przewyższa trafność. 0 to idealna kalibracja.",
  },
  {
    key: "anchoring", name: "Efekt zakotwiczenia",
    show: (p) => pct(p.anchoring),
    pos: (v) => v,
    note: () => "Jak mocno pierwsza usłyszana liczba przyciągnęła twoją wycenę. 0% to wcale.",
  },
  {
    key: "framing", name: "Efekt ramowania",
    show: (p) => pct(p.framing),
    pos: (v) => v,
    note: () => "W ilu parach wybór zmienił się tylko przez to, że opisano go jako zysk albo stratę.",
  },
  {
    key: "lossAversion", name: "Awersja do straty",
    show: (p) => (p.lossAversionAbove ? "> ×" : "×") + p.lossAversion.toFixed(1).replace(".", ","),
    pos: (v) => (v - 1) / 2.5,
    note: (p) => p.lossAversionAbove
      ? "Żaden zakład cię nie skusił, nawet z wygraną 3 razy większą od straty."
      : "Ile razy wygrana musi przewyższać stratę, żeby zakład cię skusił. Zwykle około ×2.",
  },
  {
    key: "sunkCost", name: "Efekt utopionych kosztów",
    show: (p) => pct(p.sunkCost),
    pos: (v) => v,
    note: () => "Jak często zostajesz przy czymś tylko dlatego, że to już opłacone.",
  },
];

function stat(m, p, others) {
  const d = document.createElement("div");
  d.className = "stat";
  d.innerHTML = `<div class="head"><span class="name"></span><span class="value"></span></div>
    <div class="scale"><div class="bar"></div></div><div class="note"></div>`;
  d.querySelector(".name").textContent = m.name;
  const v = p[m.key];
  const value = d.querySelector(".value");
  value.textContent = v == null ? "brak danych" : m.show(p);
  if (v == null) value.classList.add("none");
  d.querySelector(".note").textContent = m.note(p);
  const scale = d.querySelector(".scale");
  const avg = others ? others[m.key] : null;
  if (avg != null) {
    const t = document.createElement("div");
    t.className = "avg";
    t.style.left = clamp01(m.pos(avg)) * 100 + "%";
    t.title = "Średnia innych graczy";
    scale.append(t);
  }
  if (v != null) {
    const y = document.createElement("div");
    y.className = "you";
    y.style.left = clamp01(m.pos(v)) * 100 + "%";
    scale.append(y);
  }
  return d;
}

// The headline: the strongest of the measured tendencies.
function archetype(p) {
  const score = {
    reflection: p.reflection == null ? 0 : 1 - p.reflection,
    overconfidence: p.overconfidence == null ? 0 : clamp01(p.overconfidence * 2),
    anchoring: p.anchoring == null ? 0 : clamp01(p.anchoring),
    framing: p.framing == null ? 0 : p.framing,
    lossAversion: p.lossAversion == null ? 0 : clamp01((p.lossAversion - 1) / 2) * (p.lossAversionAbove ? 1 : 0.9),
    sunkCost: p.sunkCost == null ? 0 : p.sunkCost,
  };
  const names = {
    reflection: ["Szybka ręka", "Ufasz pierwszej myśli. Zwykle oszczędza to czas, czasem kosztuje monety."],
    overconfidence: ["Prorok z jarmarku", "Pewność wyprzedza u ciebie trafność. Handlarze bardzo to lubią."],
    anchoring: ["Echo targowiska", "Pierwsza usłyszana liczba zostaje w głowie dłużej, niż powinna."],
    framing: ["Słuchacz opowieści", "Słowa „uratujesz” i „stracisz” ważą dla ciebie więcej niż same liczby."],
    lossAversion: ["Strażnik sakiewki", "Strata boli cię mocniej, niż cieszy taka sama wygrana."],
    sunkCost: ["Obrońca straconych spraw", "Trudno ci odpuścić coś, co już kosztowało cię monety."],
  };
  const [key, top] = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  if (top < 0.4) return ["Chłodny rachmistrz", "Heurystyki próbowały, ale tym razem wygrała zimna kalkulacja."];
  return names[key];
}

function renderProfile(p, others, players) {
  const [name, text] = archetype(p);
  $("arch-name").textContent = name;
  $("arch-text").textContent = text;
  $("legend").hidden = players === 0;
  $("profile").replaceChildren(...METRICS.map((m) => stat(m, p, players > 0 ? others : null)));
  $("players").textContent = players > 0
    ? `Średnia z ${players} ${plural(players, "wcześniejszej gry", "wcześniejszych gier", "wcześniejszych gier")} na tym komputerze.`
    : "To pierwsza gra na tym komputerze, więc nie ma jeszcze z kim porównać.";
}

// ---- keys: 1, 2… pick an answer, Enter goes on ----

document.addEventListener("keydown", (e) => {
  if ($("scene").hidden || busy || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLInputElement) return;
  const n = Number(e.key);
  if (!Number.isInteger(n) || n < 1) return;
  const box = $("confidence").hidden ? $("choices") : $("conf");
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
$("intro-art").replaceChildren(art("intro"));
$("result-art").replaceChildren(art("result"));
road(0, Number($("total").textContent));

$("start").onclick = start;
$("again").onclick = start;
$("retry").onclick = () => retry && retry();
$("number").oninput = () => { $("next").disabled = number() == null; };
$("numeric").onsubmit = (e) => {
  e.preventDefault();
  const v = number();
  if (v == null || busy) return;
  if (run.steps[i].confidence) {
    Sound.click();
    askConfidence(v);
  } else {
    busy = true;
    Sound.click();
    answer({ value: v });
  }
};
$("change").onclick = () => {
  $("confidence").hidden = true;
  $("numeric").hidden = false;
  $("number").value = pending.replace(".", ",");
  $("next").disabled = false;
  enter($("numeric"));
  $("number").focus();
};
info();
