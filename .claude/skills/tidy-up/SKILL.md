---
name: tidy-up
description: Put Heurystyka's window and pages in order: size, placement, empty space, alignment, text and pictures, judged on rendered screenshots. Use when the maintainer says "наведи порядок", "докрути", "отполируй", "сделай красиво", "убери пустоту/кривизну", or after any change to what the player sees.
---

# Tidy up: Heurystyka

First read the shared checklist and follow it; this file only adds what is Heurystyka's own.

```bash
gh api repos/nadludyna/nadludyna/contents/skills/tidy-up/SKILL.md -H "Accept: application/vnd.github.raw"
```

## Limits

- `docs/metodologia.md`, section "Dźwięk i ilustracje": nothing the player sees may lean toward
  an answer. The frame's ornament is the same all game, with no money, dice or words; what moves
  (the wagon, the stop dots) depends on the stop number only. Check every new word on screen
  against the measurement, and give a change there its line in `metodologia.md`.
- Scene drawings (`web/art.js`) show the givens, never the solution or the anchor; the two scenes
  of a framing pair must not look alike.

## Render

The page files are embedded in the program: rebuild and restart after each change.

```bash
go build -o "$SCRATCH/heur" ./cmd/heurystyka
DATA_DIR="$SCRATCH/data" ADDR=127.0.0.1:8090 NO_BROWSER=1 "$SCRATCH/heur" -serve &
```

- The Windows window: viewport 780×900 with `window.chrome = { webview: { postMessage() {} } }`
  set in an init script, so `html.win` applies; screenshot with `omitBackground`.
- A browser tab 1280×800 (the frame floats in the middle) and 420×800.
- States: the start, a choice scene, a numeric scene and its confidence step, the result,
  an error, `stats.html` empty and with games. A run is random: answer through it in a loop, or
  reorder `/api/run` with `page.route` to put a given scene at a given stop.
- The README screenshot is the Windows window at stop 12 (Przewoźnik), dark, deviceScaleFactor 2.

## Learned here

- The road with the wagon has its own row above the land; the wheels stand on the line.
- Stop dots on a dashed line never matched the dashes: the line is plain.
- The start and the scenes fill the window's height; the scene drawing takes what the text leaves,
  on a soft panel (`#scene-art`, container query units), capped at 360 px wide so the bet numbers
  don't shout.
