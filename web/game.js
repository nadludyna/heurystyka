"use strict";

const $ = (id) => document.getElementById(id);
let scenarios = [];
let answers = [];
let i = 0;

async function start() {
  const res = await fetch("api/scenarios");
  scenarios = await res.json();
  answers = [];
  i = 0;
  $("total").textContent = scenarios.length;
  $("intro").hidden = true;
  $("result").hidden = true;
  $("scene").hidden = false;
  show();
}

function show() {
  const s = scenarios[i];
  $("step").textContent = i + 1;
  $("title").textContent = s.title;
  $("text").textContent = s.text;

  const choices = $("choices");
  choices.replaceChildren();
  const numeric = !s.options || s.options.length === 0;
  $("numeric").hidden = !numeric;

  if (numeric) {
    $("number").value = "";
    $("number").focus();
    return;
  }
  for (const o of s.options) {
    const b = document.createElement("button");
    b.textContent = o.label;
    b.onclick = () => answer(o.value);
    choices.append(b);
  }
}

function answer(value) {
  answers.push({ id: scenarios[i].id, value: String(value) });
  i++;
  if (i < scenarios.length) show();
  else finish();
}

async function finish() {
  const res = await fetch("api/results", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });
  const p = await res.json();
  $("scene").hidden = true;
  $("result").hidden = false;
  renderProfile(p);
}

function card(name, value, note) {
  const d = document.createElement("div");
  d.className = "stat";
  d.innerHTML = `<div class="name"></div><div class="value"></div><div class="note"></div>`;
  d.querySelector(".name").textContent = name;
  d.querySelector(".value").textContent = value;
  d.querySelector(".note").textContent = note;
  return d;
}

function renderProfile(p) {
  const pct = (x) => Math.round(x * 100) + "%";
  $("profile").replaceChildren(
    card("Refleksja", pct(p.reflection),
      `Pytania-pułapki rozwiązane poprawnie. Odpowiedzi intuicyjne: ${p.intuitiveErrors}.`),
    card("Efekt zakotwiczenia", pct(p.anchoring),
      "Jak mocno pierwsza podana liczba przyciągnęła twoją wycenę."),
    card("Efekt ramowania", pct(p.framing),
      "Czy zmieniasz decyzję, gdy ten sam wybór opisano jako zysk albo stratę."),
    card("Awersja do straty", p.lossAversion ? "×" + p.lossAversion.toFixed(1) : "brak zakładu",
      "Ile razy większa musi być wygrana od straty, żebyś zagrał. Typowo ok. ×2."),
  );
}

$("start").onclick = start;
$("again").onclick = start;
$("numeric").onsubmit = (e) => {
  e.preventDefault();
  const v = $("number").value.trim().replace(",", ".");
  if (v === "" || isNaN(Number(v))) return;
  answer(v);
};
