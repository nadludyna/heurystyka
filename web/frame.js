"use strict";

// The frame both pages share: the window itself, with the sky in its header
// and the ground under its road, and its buttons.
// - The theme is the one picked with the button, else the system's. It is set
//   before the page is drawn, so this file loads in <head>.
// - In the game's own Windows window (WebView2) the page is the whole window:
//   the pin, minimise and close buttons and dragging by the header or the road
//   are messages to cmd/heurystyka/window_windows.go. Elsewhere the browser or
//   the desktop has its own, and those buttons are hidden.

(() => {
  const root = document.documentElement;
  const THEME = "heurystyka-theme";
  const PIN = "heurystyka-pin";
  const system = matchMedia("(prefers-color-scheme: light)");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const host = window.chrome && window.chrome.webview;
  const send = (m) => host && host.postMessage("heurystyka:" + m);
  const saved = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, v) => { try { localStorage.setItem(key, v); } catch { /* not remembered */ } };

  const theme = () => saved(THEME) || (system.matches ? "light" : "dark");
  root.dataset.theme = theme();
  if (host) root.classList.add("win");

  // The ring that marks where the keys act shows only once the keys are in
  // use: on a new page and after a click, the button with the focus stays plain.
  root.classList.add("pointing");
  addEventListener("pointerdown", () => root.classList.add("pointing"), true);
  addEventListener("keydown", () => root.classList.remove("pointing"), true);

  // ---- the sky in the header and the land under the road: one line style with
  // the scenes (art.js). They never change during a run and carry no money,
  // dice or words, so nothing in them leans toward an answer. ----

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

  // The ground: one straight line with tufts of grass standing on it, a strip
  // of its own under the road, so the wagon, the stops and the flag never
  // cross it.
  const LAND = `<svg viewBox="0 62 760 16" preserveAspectRatio="xMidYMid slice">
    <path class="o3" d="M0 73H760"/>
    <g class="o3">
      <path d="M136 73l-2-6M139 73v-8M142 73l2-6M226 73l-2-5M229 73v-7M232 73l2-5M392 73l-2-5M395 73v-7M398 73l2-5M536 73l-2-6M539 73v-8M542 73l2-6M722 73q2-9 6-13M729 73q-1-8 1-12M735 73q1-7 4-9"/>
    </g>
    <g class="dots"><circle cx="154" cy="70" r="1.3"/><circle cx="298" cy="70" r="1.2"/><circle cx="374" cy="69" r="1.2"/><circle cx="566" cy="70" r="1.3"/><circle cx="646" cy="69" r="1.2"/></g>
  </svg>`;

  // The country behind the road: hills, a copse, a windmill and, by the flag,
  // the town of the fair with its tents. The card covers it while it has
  // much to say and leaves it in sight when it has little.
  const HORIZON = `<svg viewBox="0 0 760 240" preserveAspectRatio="xMaxYMax slice">
    <path class="o1" d="M0 124c18-16 34-30 46-31s20 12 30 13 28-36 42-37 34 36 50 42 24-14 36-15 36 20 52 28M424 120c60-26 120-30 176-14s110 4 160-14"/>
    <path class="o2" d="M0 170c90-30 190-32 280-14s170 26 260 4 150-28 220-12"/>
    <path class="o2" d="M0 216c60-22 150-26 232-6M330 228c80-22 160-22 240-6"/>
    <g class="o3">
      <path d="M58 166v-10M72 164v-13M86 166v-9M44 168v-8"/>
      <circle cx="58" cy="150" r="6.5"/><circle cx="72" cy="146" r="7.5"/><circle cx="86" cy="152" r="6"/><circle cx="44" cy="155" r="5"/>
      <path d="M300 160l3-24h8l3 24M307 136v-5M307 131l-11-10M307 131l11-10M307 131l-10 11M307 131l10 11"/>
      <path d="M138 206l-7-16-7 16zM152 208l-6-13-6 13zM131 206v4M146 208v3"/>
      <path d="M392 216h22M420 212h28M454 210h22M402 222h30M440 219h26"/>
      <path d="M520 150l-5-11-5 11zM532 148l-5-12-5 12zM515 150v3M527 148v3"/>
    </g>
    <g class="o4" transform="translate(-48 0)">
      <path d="M628 232v-14l10-8 10 8v14zM635 232v-7h6v7"/>
      <path d="M660 232v-30M653 210l7-16 7 16M653 232v-22h14v22M657 232v-6h6v6"/>
      <path d="M676 232v-11l8-7 8 7v11z"/>
      <path d="M698 232l11-15 11 15zM709 217v-8l8 3-8 3M724 232l9-12 9 12zM733 220v-7l7 2.5-7 2.5"/>
      <path d="M709 217l24 3" class="d"/>
      <path d="M618 232h134"/>
    </g>
    <g class="dots"><circle cx="190" cy="132" r="1.2"/><circle cx="410" cy="150" r="1.1"/><circle cx="560" cy="128" r="1.2"/><circle cx="604" cy="196" r="1.1"/><circle cx="268" cy="200" r="1.2"/><circle cx="350" cy="96" r="1"/></g>
  </svg>`;

  const ORNAMENT = { sky: SKY, land: LAND, horizon: HORIZON };

  function ready() {
    for (const el of document.querySelectorAll("[data-ornament]")) el.innerHTML = ORNAMENT[el.dataset.ornament];

    const themeButton = document.getElementById("theme");
    const themeLabel = () => {
      const t = root.dataset.theme === "dark" ? "Włącz jasny motyw" : "Włącz ciemny motyw";
      themeButton.title = t;
      themeButton.setAttribute("aria-label", t);
    };
    themeLabel();
    themeButton.onclick = () => {
      save(THEME, root.dataset.theme === "dark" ? "light" : "dark");
      turn(themeButton);
    };
    system.addEventListener("change", () => turn(null));

    // The new theme spreads from the button in a circle. Nothing fades on its
    // own meanwhile: a colour that eased over after the rest had changed would blink.
    function turn(from) {
      const apply = () => { root.dataset.theme = theme(); themeLabel(); };
      root.classList.add("theming");
      const still = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theming")));
      if (!document.startViewTransition || !from || calm.matches) {
        apply();
        return still();
      }
      const r = from.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      root.style.setProperty("--tx", `${x}px`);
      root.style.setProperty("--ty", `${y}px`);
      root.style.setProperty("--tr", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
      document.startViewTransition(apply).finished.finally(still);
    }

    const info = fetch("api/info").then((r) => r.json()).catch(() => ({}));
    const farewell = (title, text) => {
      document.querySelector("main").innerHTML = `<section class="card enter"><h2>${title}</h2><p class="lead">${text}</p></section>`;
    };

    // "Zakończ grę": in the Windows window it closes the window like the X;
    // in the Linux window the program stops its browser window and ends. A
    // game served to a group has no such button.
    for (const b of document.querySelectorAll("#quit")) {
      if (host) b.hidden = false;
      else info.then((i) => { b.hidden = !i.quit; });
      b.onclick = () => {
        if (host) return send("close");
        fetch("api/quit", { method: "POST" }).catch(() => {}).finally(() => {
          window.close();
          farewell("Do zobaczenia na trakcie", "Gra jest wyłączona. To okno możesz już zamknąć.");
        });
      };
    }

    // A new version the window downloaded when it opened (cmd/heurystyka/update.go):
    // the start screen offers to restart into it. A game served to a group never has one.
    const update = document.getElementById("update");
    if (update) info.then((i) => {
      if (!i.update) return;
      document.getElementById("update-tag").textContent = i.update;
      update.hidden = false;
      const now = document.getElementById("update-now");
      now.onclick = () => {
        now.disabled = true;
        now.textContent = "Aktualizuję…";
        fetch("api/update", { method: "POST" }).then((r) => {
          if (!r.ok) throw new Error(r.status);
          farewell("Ruszamy w nowej wersji", `Heurystyka ${i.update} za chwilę otworzy się sama.`);
        }).catch(() => {
          update.textContent = "Nie udało się zaktualizować teraz. Spróbuj przy następnym uruchomieniu; " +
            "co poszło nie tak, zapisano w heurystyka-data/heurystyka.log.";
        });
      };
    });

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
