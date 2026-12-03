---
name: tidy-up
description: Put a page or window in order: size, placement, empty space, alignment, text and pictures, checked on rendered screenshots. Use when the owner says "наведи порядок", "докрути", "отполируй", "сделай красиво", "убери пустоту/кривизну", or after any change to what the player sees.
---

# Tidy up

The owner judges the result by looking at it, so this skill works on screenshots, not on the CSS.
Nothing is done until every state looks right at every size, in both themes.

## 1. Know the limits first

- Read `AGENTS.md` and `docs/metodologia.md`. In this game a pretty change can still break a
  measurement: ornament, taglines, colours and sounds must not hint at an answer (see the
  "Dźwięk i ilustracje" section). Anything that changes during a run may depend on the stop
  number only.
- Keep the look of the family: ТЯГА (`nadludyna/tyaga`, `docs/ui-principles.md` there) is the
  reference for the window, the frame and the line-art ornament.

## 2. Render every state

The page files are embedded: rebuild and restart the server after each change, and kill the
old one by its port, not by name (a stale server silently serves the old page).

```bash
go build -o "$SCRATCH/heur" ./cmd/heurystyka
DATA_DIR="$SCRATCH/data" ADDR=127.0.0.1:8090 NO_BROWSER=1 "$SCRATCH/heur" -serve &
```

With Playwright, at deviceScaleFactor 1 for yourself:

- the Windows window: 780×900, `window.chrome.webview` stubbed so `html.win` applies, screenshot
  with `omitBackground` (transparent corners);
- a browser tab 1280×800 (the frame floats) and a phone 420×800;
- dark and light;
- states: start, a choice scene, a numeric scene, the confidence step, the result, an error,
  `stats.html` (empty and with games);
- keyboard only (Tab through the header, 1–5, Enter).

Crop and enlarge the details (header, the road and the land, a card's edges) and look at them at
2×: misalignment of 1–2 px only shows there.

## 3. Look for

**Size.** Every element is sized for its role. A small drawing in a big box, or a big control
for a minor action, is wrong. Text and drawings stay readable at 420 px.

**Empty space.** No large blank areas. When the free space varies (scenes of different
lengths), let one element absorb it (the scene drawing grows on its stage panel) instead of
leaving a hole; if nothing can, make the container smaller.

**Placement.** Nothing overlaps anything it shouldn't (the road and the land each have their
own row). Things that belong together share an edge or a baseline; paddings are symmetric;
optical centre beats the box centre (trailing `letter-spacing` shifts a word left: cancel it
with a negative margin).

**Crookedness.** Repeating patterns line up with the marks on them (dashes against stop dots
looked broken: a plain line is better). Equal things have equal gaps, radii and stroke widths.
Objects stand on what they stand on (the wheels touch the top of the road, not its middle).

**Text.** Headings `text-wrap: balance`, paragraphs `pretty`; no single word on the last line
of a heading. Gaps go title → text → answers, each step the same rhythm. Polish rules from
`AGENTS.md`: *ty*, gender-neutral, the choice written on the button.

**Pictures.** One line style: the same stroke width, round caps and joins, the accent for what
matters, faint tiers for ornament. Drawings are not clipped, stay inside their viewBox, scale
together, and none shows a solution.

**Motion.** Small and with a reason (the wagon bumps, its wheels turn, dust once per move),
never during reading, and off with `prefers-reduced-motion`.

## 4. Get a second opinion and new ideas

- Run `ui-design-review:ui-review` on the screenshots for a list nobody here is anchored on;
  fix with `ui-design-review:ui-polish`. `frontend-design` for a new direction, `dataviz`
  before touching a chart.
- Search the web for current solutions before inventing one (new CSS such as container
  queries, `light-dark()`, `text-wrap`, `:has()`; how other games and apps lay out the same
  thing). Use what the window's engine supports: WebView2 and recent Chromium.

## 5. Fix, then show

Fix in order of what the eye hits first. Re-render the exact same shots after every change and
compare with the ones before. Run the repo's checks (`AGENTS.md`). Show the owner a before and
after of what changed, in plain words.

## 6. Learn

When the owner points at something this list didn't catch, add it to the list above (or to
"Learned" below) in the same PR, so the next pass catches it.

## Learned

- A window the page draws itself (frameless, transparent, its own buttons) reads as a product;
  the system frame reads as a web page (from ТЯГА).
- A progress line on top of the ornament looked like a mistake: give it its own row above.
- A short scene in a tall window left a hole under it: the card fills the height and the
  drawing takes the rest, on a soft panel so the space looks meant.
- A tagline like "szybko czy wolno?" would have nudged players to reflect and skewed the CRT
  score: check every new word on screen against the measurement.
