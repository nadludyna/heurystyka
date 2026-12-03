"use strict";

// The frame both pages share: the window itself and its buttons.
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
  const host = window.chrome && window.chrome.webview;
  const send = (m) => host && host.postMessage("heurystyka:" + m);
  const saved = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, v) => { try { localStorage.setItem(key, v); } catch { /* not remembered */ } };

  const theme = () => saved(THEME) || (system.matches ? "light" : "dark");
  root.dataset.theme = theme();
  if (host) root.classList.add("win");

  function ready() {
    const themeButton = document.getElementById("theme");
    const themeLabel = () => {
      const t = root.dataset.theme === "dark" ? "Włącz jasny motyw" : "Włącz ciemny motyw";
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
