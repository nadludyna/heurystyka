"use strict";

// The frame both pages share: the window itself, the country and the ground
// under its road, and its buttons.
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

  // ---- the world at the bottom: the country and the land under the road, in
  // the wagon's thin line style. They never change during a run and carry no
  // money, dice or words, so nothing in them leans toward an answer. ----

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

  // The country the road runs through: hills, a copse, a windmill and, by the
  // flag, the town of the fair with its tents. It has a zone of its own at the
  // bottom of the window, with the road; nothing is ever drawn under text.
  const HORIZON = `<svg viewBox="0 0 760 102" preserveAspectRatio="xMaxYMax slice">
    <path class="o1" d="M0 40c18-11 34-21 46-22s20 8 30 9 28-24 42-25 34 24 50 29 24-9 36-10 36 13 52 19M424 40c60-16 120-19 176-9s110 3 160-9"/>
    <path class="o2" d="M0 70c90-20 190-22 280-10s170 18 260 3 150-19 220-8"/>
    <path class="o2" d="M0 98c60-14 150-17 232-4M330 101c80-14 160-14 240-4"/>
    <g class="o3">
      <path d="M50 66v-7M61 64v-9M72 66v-6M40 67v-5"/>
      <circle cx="50" cy="55" r="4.5"/><circle cx="61" cy="52" r="5.5"/><circle cx="72" cy="56" r="4.5"/><circle cx="40" cy="58" r="3.5"/>
      <path d="M296 63l2-15h6l2 15M301 48v-4M301 44l-8-7M301 44l8-7M301 44l-7 8M301 44l7 8"/>
      <path d="M138 95l-5-12-5 12zM150 96l-4-10-4 10zM133 95v3M146 96v2"/>
      <path d="M392 96h18M416 93h22M444 92h18M402 100h24M432 98h22"/>
      <path d="M522 62l-4-9-4 9zM532 61l-4-10-4 10z"/>
    </g>
    <g class="o4" transform="translate(-48 -132)">
      <path d="M628 232v-14l10-8 10 8v14zM635 232v-7h6v7"/>
      <path d="M660 232v-30M653 210l7-16 7 16M653 232v-22h14v22M657 232v-6h6v6"/>
      <path d="M676 232v-11l8-7 8 7v11z"/>
      <path d="M698 232l11-15 11 15zM709 217v-8l8 3-8 3M724 232l9-12 9 12zM733 220v-7l7 2.5-7 2.5"/>
      <path d="M709 217l24 3" class="d"/>
      <path d="M618 232h134"/>
    </g>
    <g class="dots"><circle cx="190" cy="30" r="1.2"/><circle cx="410" cy="56" r="1.1"/><circle cx="560" cy="26" r="1.2"/><circle cx="604" cy="84" r="1.1"/><circle cx="268" cy="86" r="1.2"/></g>
  </svg>`;

  const ORNAMENT = { land: LAND, horizon: HORIZON };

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
