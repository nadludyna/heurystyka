"use strict";

const $ = (id) => document.getElementById(id);
let run = null;
let answers = [];
let i = 0;
let pending = null; // numeric answer waiting for its confidence rating
let retry = null;

const CONFIDENCE = [
  [20, "20% (zgaduję)"], [40, "40%"], [60, "60%"], [80, "80%"], [100, "100% (na pewno)"],
];

function only(...ids) {
  for (const id of ["intro", "scene", "result", "error"]) $(id).hidden = !ids.includes(id);
}

function fail(message, again) {
  Sound.error();
  $("error-text").textContent = message;
  retry = again;
  only("error");
}

async function start() {
  let res;
  try {
    res = await fetch("api/run");
    if (!res.ok) throw new Error(res.status);
    run = await res.json();
  } catch {
    return fail("Nie udało się połączyć z serwerem gry.", start);
  }
  answers = [];
  i = 0;
  Sound.start();
  $("total").textContent = run.steps.length;
  $("hud").hidden = false;
  $("road").hidden = false;
  only("scene");
  show();
}

function progress(done) {
  const pct = (done / run.steps.length) * 100 + "%";
  $("road").querySelector(".done").style.width = pct;
  $("road").querySelector(".wagon").style.left = pct;
}

function show() {
  const s = run.steps[i];
  $("step").textContent = i + 1;
  progress(i);
  Sound.stage(i);
  const pic = art(s.id);
  $("scene-art").replaceChildren(...(pic ? [pic] : []));
  $("title").textContent = s.title;
  $("text").textContent = s.text;
  const scene = $("scene");
  scene.classList.remove("scene-in");
  void scene.offsetWidth; // restart the animation
  scene.classList.add("scene-in");

  const numeric = !s.options || s.options.length === 0;
  $("numeric").hidden = !numeric;
  $("confidence").hidden = true;
  $("choices").replaceChildren();
  if (numeric) {
    $("number").value = "";
    $("number").focus();
    return;
  }
  for (const o of s.options) $("choices").append(button(o.label, () => answer({ value: o.value })));
}

function button(label, onclick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = onclick;
  return b;
}

function askConfidence(value) {
  pending = value;
  $("numeric").hidden = true;
  $("confidence").hidden = false;
  const box = $("conf-choices");
  box.replaceChildren(...CONFIDENCE.map(([c, label]) =>
    button(label, () => answer({ value: pending, confidence: c }))));
  box.firstChild.focus();
}

function answer({ value, confidence }) {
  Sound.click();
  const a = { id: run.steps[i].id, value: String(value) };
  if (confidence !== undefined) a.confidence = confidence;
  answers.push(a);
  i++;
  if (i < run.steps.length) show();
  else finish();
}

async function finish() {
  progress(run.steps.length);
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
    return fail("Nie udało się wysłać odpowiedzi. Twoje odpowiedzi czekają, spróbuj jeszcze raz.", finish);
  }
  $("hud").hidden = true;
  only("result");
  renderProfile(out.profile, out.others, out.players);
}

// ---- result ----

const pct = (x) => Math.round(x * 100) + "%";
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// Each metric: how to show it and where it sits on a 0..1 scale.
const METRICS = [
  {
    key: "reflection", name: "Refleksja",
    show: (p) => pct(p.reflection),
    pos: (v) => v,
    note: (p) => `Pytania-pułapki rozwiązane poprawnie. Szybkie, intuicyjne błędy: ${p.intuitiveErrors}.`,
  },
  {
    key: "overconfidence", name: "Nadmierna pewność siebie",
    show: (p) => (p.overconfidence > 0 ? "+" : "") + Math.round(p.overconfidence * 100) + " pp",
    pos: (v) => (v + 1) / 2,
    note: () => "O ile punktów procentowych twoja pewność przewyższa trafność. 0 = idealna kalibracja.",
  },
  {
    key: "anchoring", name: "Efekt zakotwiczenia",
    show: (p) => pct(p.anchoring),
    pos: (v) => v,
    note: () => "Jak mocno pierwsza usłyszana liczba przyciągnęła twoją wycenę. 0% = w ogóle.",
  },
  {
    key: "framing", name: "Efekt ramowania",
    show: (p) => pct(p.framing),
    pos: (v) => v,
    note: () => "W ilu parach zmieniłeś decyzję, gdy ten sam wybór opisano jako zysk albo stratę.",
  },
  {
    key: "lossAversion", name: "Awersja do straty",
    show: (p) => (p.lossAversionAbove ? "> ×" : "×") + p.lossAversion.toFixed(1),
    pos: (v) => (v - 1) / 2.5,
    note: (p) => p.lossAversionAbove
      ? "Nie przyjąłeś żadnego zakładu, nawet gdy wygrana była 3 razy większa od straty."
      : "Ile razy większa musi być wygrana od straty, żebyś zagrał. Typowo około ×2.",
  },
  {
    key: "sunkCost", name: "Efekt utopionych kosztów",
    show: (p) => pct(p.sunkCost),
    pos: (v) => v,
    note: () => "Jak często dalej płaciłeś za coś tylko dlatego, że już w to zainwestowałeś.",
  },
];

function stat(m, p, others) {
  const d = document.createElement("div");
  d.className = "stat";
  d.innerHTML = `<div class="head"><span class="name"></span><span class="value"></span></div>
    <div class="scale"><div class="bar"></div></div><div class="note"></div>`;
  d.querySelector(".name").textContent = m.name;
  const v = p[m.key];
  d.querySelector(".value").textContent = v == null ? "brak danych" : m.show(p);
  d.querySelector(".note").textContent = m.note(p);
  const scale = d.querySelector(".scale");
  const avg = others ? others[m.key] : null;
  if (avg != null) {
    const t = document.createElement("div");
    t.className = "avg";
    t.style.left = clamp01(m.pos(avg)) * 100 + "%";
    t.title = "średnia graczy";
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
    reflection: ["Szybki Kupiec", "Ufasz pierwszej myśli. Zwykle to oszczędza czas, czasem kosztuje monety."],
    overconfidence: ["Pewny Swego", "Twoja pewność wyprzedza twoją trafność. Handlarze to lubią."],
    anchoring: ["Echo Targowiska", "Pierwsza liczba, którą usłyszysz, zostaje w głowie dłużej, niż byś chciał."],
    framing: ["Słuchacz Opowieści", "Słowa „ocalisz” i „stracisz” ważą u ciebie więcej niż same liczby."],
    lossAversion: ["Strażnik Sakiewki", "Strata boli cię mocniej, niż cieszy równa wygrana."],
    sunkCost: ["Wierny Inwestycji", "Trudno ci odpuścić coś, za co już zapłaciłeś."],
  };
  const [key, top] = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  if (top < 0.4) return ["Chłodny Rachmistrz", "Heurystyki próbowały, ale tym razem liczyłeś na zimno."];
  return names[key];
}

function renderProfile(p, others, players) {
  const [name, text] = archetype(p);
  $("arch-name").textContent = name;
  $("arch-text").textContent = text;
  $("profile").replaceChildren(...METRICS.map((m) => stat(m, p, players > 0 ? others : null)));
  $("players").textContent = players > 0
    ? `Średnia z ${players} wcześniejszych ${players === 1 ? "gry" : "gier"}.`
    : "Jesteś pierwszym graczem, więc nie ma jeszcze z kim porównać.";
}

const soundButton = $("sound");
soundButton.setAttribute("aria-pressed", String(Sound.on));
soundButton.onclick = () => soundButton.setAttribute("aria-pressed", String(Sound.toggle()));
$("intro-art").replaceChildren(art("intro"));
$("result-art").replaceChildren(art("result"));

$("start").onclick = start;
$("again").onclick = start;
$("retry").onclick = () => retry && retry();
$("numeric").onsubmit = (e) => {
  e.preventDefault();
  const v = $("number").value.trim().replace(/\s/g, "").replace(",", ".");
  if (v === "" || !Number.isFinite(Number(v))) return;
  if (run.steps[i].confidence) {
    Sound.click();
    askConfidence(v);
  }
  else answer({ value: v });
};
