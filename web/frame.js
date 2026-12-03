"use strict";

// The frame both pages share: the window itself, with the sky in its header
// and the land along its bottom, and its buttons.
// - The theme is the one picked with the button, else the system's. It is set
//   before the page is drawn, so this file loads in <head>.
// - In the game's own Windows window (WebView2) the page is the whole window:
//   the pin, minimise and close buttons and dragging by the header or the land
//   are messages to cmd/heurystyka/window_windows.go. Elsewhere the browser or
//   the desktop has its own, and those buttons are hidden.
// The drawings never change during a run: no money, no dice, no words, so
// nothing in them leans toward an answer (docs/metodologia.md).

(() => {
  const root = document.documentElement;
  const THEME = "heurystyka-theme";
  const PIN = "heurystyka-pin";
  const system = matchMedia("(prefers-color-scheme: light)");
  const host = window.chrome && window.chrome.webview;
  const send = (m) => host && host.postMessage("heurystyka:" + m);
  const saved = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, v) => { try { localStorage.setItem(key, v); } catch { /* not remembered */ } };

  const theme = () => saved(THEME) || (system.matches ? "light" : "dark");
  root.dataset.theme = theme();
  if (host) root.classList.add("win");

  // ---- drawings: one line style with the scenes (art.js), in the accent colour ----

  // viewBox 0 0 240 56: clouds, birds, and the sun or the moon with stars.
  const SKY = `<svg viewBox="0 0 240 56" preserveAspectRatio="xMidYMid meet">
    <path class="o3" d="M8 46h52a9 9 0 0 0-2.7-17.6 12.5 12.5 0 0 0-23.8-5.2 9.5 9.5 0 0 0-17.4 5.6A8.6 8.6 0 0 0 8 46z"/>
    <path class="o2" d="M140 46h34a6 6 0 0 0-1.7-11.7 8 8 0 0 0-15.3-3 6 6 0 0 0-11 3.6A5.6 5.6 0 0 0 140 46z"/>
    <path class="o1" d="M150 52h26M68 52h18M24 53h12"/>
    <g class="o4"><path d="M84 22q4.5-4.5 9 0q4.5-4.5 9 0"/><path d="M110 11q3-3.5 6 0q3-3.5 6 0"/><path d="M76 35q3-3 6 0q3-3 6 0"/></g>
    <g class="sun o3"><circle cx="212" cy="24" r="7.5"/><path d="M212 11v-4M212 37v4M199 24h-4M225 24h4M202.8 14.8l-2.8-2.8M221.2 14.8l2.8-2.8M202.8 33.2l-2.8 2.8M221.2 33.2l2.8 2.8"/></g>
    <g class="moon o3"><path d="M215 11.6a12 12 0 1 0 8 19.4 10 10 0 0 1-8-19.4z"/>
      <path d="M186 8v6M183 11h6M233 41v4M231 43h4M192 37v4M190 39h4"/></g>
    <g class="dots"><circle cx="66" cy="10" r="1.2"/><circle cx="136" cy="18" r="1"/><circle cx="4" cy="18" r="1"/><circle cx="126" cy="50" r="1"/></g>
  </svg>`;

  // viewBox 0 0 760 80: far hills with a windmill and a town; near them a
  // tree, a fence, a milestone, a sheep, a well and a signpost.
  const LAND = `<svg viewBox="0 0 760 80" preserveAspectRatio="xMidYMax slice">
    <g class="o1">
      <path d="M0 50C70 38 140 35 210 43S350 33 430 39S580 31 660 39S730 44 760 37"/>
      <path d="M255 42l3.5-15h7l3.5 15M262 24l-9-9M262 24l9-9M262 24l-9 9M262 24l9 9"/><circle cx="262" cy="24" r="1.4"/>
      <path d="M452 37V25l4.5-5.5 4.5 5.5v12M467 36v-8h11v8M472.5 28v-3.5M484 35V18l5.5-6.5 5.5 6.5v17M489.5 11.5V5l5.5 2.2-5.5 2.2M501 35v-9l6.5-5.5 6.5 5.5v9"/>
    </g>
    <path class="o3" d="M0 74C40 70 80 72 120 74S220 70 280 73S400 76 460 72S600 70 680 74S740 72 760 73"/>
    <g class="o4">
      <path d="M46 74V50M46 62l-6-5M46 58l5-4"/>
      <path d="M30 50a10 10 0 0 1 4-16 12 12 0 0 1 22-3 10 10 0 0 1 6 19z"/>
      <path d="M74 74V60M94 74V60M114 74V60M70 64h48M70 70h48"/>
      <path d="M169 74V60a7 7 0 0 1 14 0v14M172 66h8"/>
      <path d="M330 70a4.5 4.5 0 0 1 1-8 5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3.5 4.5 4.5 0 0 1-1.5 7.5z"/><circle cx="355" cy="61.5" r="3"/><path d="M334 70v4M346 70v4"/>
      <path d="M590 74V62h24v12M585 49l17-9 17 9M592 49v13M612 49v13M602 49v6M599 55h6l-1 4h-4z"/>
      <path d="M684 74V42M672 45h23l4 4-4 4h-23zM696 57h-23l-4 4 4 4h23z"/>
    </g>
    <g class="o3">
      <path d="M136 73l-2-6M139 73v-8M142 73l2-6M226 73l-2-5M229 73v-7M232 73l2-5M392 74l-2-5M395 74v-7M398 74l2-5M536 72l-2-6M539 72v-8M542 72l2-6M722 73q2-9 6-13M729 73q-1-8 1-12M735 73q1-7 4-9"/>
    </g>
    <g class="dots"><circle cx="154" cy="71" r="1.3"/><circle cx="298" cy="74" r="1.2"/><circle cx="374" cy="71" r="1.2"/><circle cx="566" cy="72" r="1.3"/><circle cx="646" cy="71" r="1.2"/></g>
  </svg>`;

  const ORNAMENT = { sky: SKY, land: LAND };

  function ready() {
    for (const el of document.querySelectorAll("[data-ornament]")) el.innerHTML = ORNAMENT[el.dataset.ornament];

    const themeButton = document.getElementById("theme");
    const themeLabel = () => {
      const t = root.dataset.theme === "dark" ? "Jasny motyw" : "Ciemny motyw";
      themeButton.title = t;
      themeButton.setAttribute("aria-label", t);
    };
    themeLabel();
    themeButton.onclick = () => {
      save(THEME, root.dataset.theme === "dark" ? "light" : "dark");
      root.dataset.theme = theme();
      themeLabel();
    };
    system.addEventListener("change", () => { root.dataset.theme = theme(); themeLabel(); });

    if (!host) return;
    const pin = document.getElementById("pin");
    const pinned = (on) => {
      pin.setAttribute("aria-pressed", String(on));
      pin.title = on ? "Odepnij okno" : "Przypnij okno nad innymi";
      send(on ? "top:on" : "top:off");
    };
    pinned(saved(PIN) === "on");
    pin.onclick = () => {
      const on = pin.getAttribute("aria-pressed") !== "true";
      save(PIN, on ? "on" : "off");
      pinned(on);
    };
    document.getElementById("min").onclick = () => send("min");
    document.getElementById("close").onclick = () => send("close");

    document.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || e.detail > 1 || !e.target.closest("[data-drag]")) return;
      if (e.target.closest("a, button, input, select, summary")) return;
      e.preventDefault();
      send("drag");
    });
    document.addEventListener("contextmenu", (e) => {
      if (!e.target.closest("input") && String(getSelection()) === "") e.preventDefault();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
