<p align="center">
  <img src="web/icon.svg" width="112" alt="">
</p>

<h1 align="center">HEURYSTYKA</h1>

<p align="center">
  <b>A browser game that quietly measures your cognitive biases.</b><br><br>
  <a href="https://github.com/nadludyna/heurystyka/releases/latest"><b>Download and play →</b></a>
</p>

<p align="center">
  <a href="https://github.com/nadludyna/heurystyka/releases/latest"><img src="https://img.shields.io/github/v/release/nadludyna/heurystyka?style=flat-square&label=release&labelColor=101510&color=b77ff0" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/GO_%C2%B7_STDLIB_ONLY-101510?style=flat-square" alt="Go, standard library only">
  <img src="https://img.shields.io/badge/GAME_IN_POLISH-101510?style=flat-square" alt="The game is in Polish">
  <a href="LICENSE"><img src="https://img.shields.io/badge/MIT-101510?style=flat-square" alt="License: MIT"></a>
</p>

You play a travelling merchant: you haggle, take bets, save a village and decide whether to finish a ship a rival has already outbuilt. Meanwhile the game measures how much you give in to well-known thinking shortcuts and, at the end, shows your profile next to everyone who played before you. Made as a university course project (*Projekt w wybranym zakresie kształcenia*), with the tasks taken from classic behavioural economics research.

> *Na rozstaju zawsze są dwie drogi: szybko i wolno. Gra patrzy, którą wybierasz.*<br>
> At every crossroads there are two roads, fast and slow. The game watches which one you take.

<p align="center">
  <img src="docs/screenshot.png" width="640" alt="Stage 7 of 23: the ferryman offers a coin toss, win 150 or lose 100, with a line drawing of his boat and the buttons Gram and Nie gram">
</p>

---

### // Get started

1. Download the archive for your system from [Releases](https://github.com/nadludyna/heurystyka/releases/latest) and unpack it.
2. Run `heurystyka` (`heurystyka.exe` on Windows). The game opens in your browser by itself.
3. Go through 23 situations on the road. At the end you get your profile; everyone's results are at `/stats.html`.

---

### // What it does

- **Reflection.** Six riddles where the first answer that comes to mind is wrong (the Cognitive Reflection Test, Frederick 2005; Thomson and Oppenheimer 2016).
- **Overconfidence.** After each riddle you say how sure you are; the game compares that with how often you were right (calibration, Lichtenstein, Fischhoff and Phillips 1982).
- **Anchoring.** Three prices, each preceded by a high number, a low one or none. Players who got none form the control group, and the server calibrates its reference values from them (Tversky and Kahneman 1974; the anchoring index of Jacowitz and Kahneman 1995).
- **Framing.** Three pairs of the same choice, once told as gains and once as losses (Tversky and Kahneman 1981).
- **Loss aversion.** Five coin tosses, each risking 100 coins against a bigger win. The smallest win you still accept says how much more a loss hurts than a gain pleases (prospect theory, Kahneman and Tversky 1979; mixed gambles after Tom et al. 2007).
- **Sunk costs.** Three chances to throw good money after bad (Arkes and Blumer 1985).
- **A different game every time.** The order of situations and the anchors are drawn for each player, so the results can be compared between groups.
- **A profile, not a grade.** The result names your archetype, puts each measure on a scale against the other players' average and says plainly that this is a game, not a diagnosis.

Formulas, sources and limitations are in [docs/metodologia.md](docs/metodologia.md) (in Polish).

---

### // Good to know

- **Where results go.** Into `data/results.jsonl` in the folder the program runs from, one line per game. Nothing identifies the player: no IP, no names, no cookies. Delete the file to start the statistics from zero.
- **What it talks to.** Nothing on the internet. The program is a small server on your computer, at <http://localhost:8080> (another port if that one is taken). Other people on the same network can play at your computer's address, and their games land in the same statistics; that's handy for collecting a group's results.
- **First launch.** Windows SmartScreen may warn about an unknown publisher: "More info" → "Run anyway". On macOS the program isn't signed, so open it the first time with right click → "Open".
- **To stop it,** close the console window.
- **Sound** is synthesized in the browser and can be turned off with the button in the corner. Every answer makes the same click, so the sound can't nudge you toward any option.

---

### // Run from source

Needs [Go](https://go.dev/dl/) 1.27+.

```sh
go run ./cmd/heurystyka
```

It opens <http://localhost:8080>. The page files are embedded in the program, so restart it after changing anything in `web/`. Tests: `go test ./...`. Settings: `ADDR` (default `:8080`), `DATA_DIR` (default `data`), `NO_BROWSER` (set to anything to keep the browser closed).

| | |
|---|---|
| `cmd/heurystyka/` | the server: `/api/run`, `/api/results`, `/api/stats`, saving results |
| `internal/game/` | the 23 situations, drawing a run, computing the profile and the statistics |
| `web/` | the game, sound, scene drawings and the statistics page |
| `docs/` | methodology, defence notes (both in Polish), screenshot and cover |
| `scripts/release.sh` | builds the archives for Windows, macOS and Linux |

A new release: write `.github/release-notes/vX.Y.Z.md`, then push the tag `vX.Y.Z` or publish a release with that new tag on GitHub. GitHub Actions runs the tests, builds the programs and attaches them to the release.

---

### // How it was made

Built for the course *Projekt w wybranym zakresie kształcenia* at university, with Claude as the coding agent. The tasks are adaptations of published experiments; the Polish versions are mine and not validated, which the methodology says too.

- No libraries: Go's standard library on the server, plain HTML, CSS and JavaScript in the browser.
- Sound is synthesized with the Web Audio API, the drawings are hand-written SVG (`web/art.js`). No outside assets.
- Research the game is built on: the bibliography in [docs/metodologia.md](docs/metodologia.md#bibliografia).

---

### // The name

**Heurystyka** is Polish for *heuristics*, from the Greek *heurískō*, "I find" (the same root as *eureka*). In psychology a heuristic is a mental shortcut: fast, usually good enough, and wrong in predictable ways. The game looks for the places where yours take a wrong turn. The signpost on the cover reads *szybko* and *wolno*, fast and slow, after Kahneman's two systems of thinking.

---

<p align="center">
  <a href="https://github.com/nadludyna"><b>nadludyna</b></a> · <a href="LICENSE">MIT</a>
  <br><sub>To gra, nie diagnoza. It's a game, not a diagnosis.</sub>
</p>
