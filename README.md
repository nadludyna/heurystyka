<p align="center">
  <img src="web/icon.svg" width="112" alt="">
</p>

<h1 align="center">HEURYSTYKA</h1>

<p align="center">
  <b>A road game about a travelling merchant that measures your cognitive biases.</b><br><br>
  <a href="https://github.com/nadludyna/heurystyka/releases/latest"><b>Download and play →</b></a>
</p>

<p align="center">
  <a href="https://github.com/nadludyna/heurystyka/releases/latest"><img src="https://img.shields.io/github/v/release/nadludyna/heurystyka?style=flat-square&label=release&labelColor=101510&color=b77ff0" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/WINDOWS_%C2%B7_LINUX-101510?style=flat-square" alt="Windows and Linux">
  <img src="https://img.shields.io/badge/GAME_IN_POLISH-101510?style=flat-square" alt="The game is in Polish">
  <a href="LICENSE"><img src="https://img.shields.io/badge/MIT-101510?style=flat-square" alt="License: MIT"></a>
</p>

You play a travelling merchant. On the road you get riddles where the first answer that comes to mind is wrong, the same choice told once as a gain and once as a loss, things already paid for, and prices to guess after hearing a number. Then you ride back the same road and see, stop by stop, where a trap worked on you and why. Made as a university course project (*Projekt w wybranym zakresie kształcenia*), with the tasks taken from classic behavioural economics research.

> *Na rozstaju zawsze są dwie drogi: szybko i wolno. Gra patrzy, którą wybierasz.*<br>
> At every crossroads there are two roads, fast and slow. The game watches which one you take.

<p align="center">
  <img src="docs/screenshot.png" width="760" alt="The game window at the third of its 16 stops: a pond overgrown with duckweed. A title, a pictogram of water, a few lines of story in grey, what the fisherman says, the question and a field for the answer; the wagon on the road at the bottom shows how far the journey has gone">
</p>

---

### // Get started

1. Download the archive for your system from [Releases](https://github.com/nadludyna/heurystyka/releases/latest) and unpack it.
2. Run `heurystyka.exe` on Windows or `heurystyka` on Linux. The game opens in a window of its own.
3. Go through 16 stops on the road, a few minutes. At the fair you learn what the stops were, and the way back shows each trap; the **Wyniki graczy** button shows everyone's results.

---

### // What it does

- **Riddles.** Six riddles where the first answer that comes to mind is wrong (the Cognitive Reflection Test, Frederick 2005; Thomson and Oppenheimer 2016). After the game, each wrong answer gets the right one and why.
- **The same choice, other words.** Two pairs of the same choice, once told as gains and once as losses (Tversky and Kahneman 1981; Kahneman and Tversky 1979). After the game you see both of your choices side by side.
- **Already paid for.** Three chances to throw good money after bad (Arkes and Blumer 1985).
- **Prices.** Three things to price, each asked with a high number, a low one or none. The pull of the number shows only across many players, so it is on the **Wyniki graczy** page, not in your result (Tversky and Kahneman 1974; Jacowitz and Kahneman 1995).
- **A different road every time, told as one story.** The order of the stops and the numbers in the price questions are drawn for each player; a sentence about the road before each stop makes any order read as one journey.
- **A drawing at every stop.** One familiar pictogram of what the stop is about, and nothing that leans toward an answer.
- **The road leads merchants astray.** The start says so, without saying how. At the fair you learn that every stop was a trap for a mental shortcut; then you ride back the same road and each stop shows whether its trap worked and why. Home gives the count out of 11 and the four traps by name.
- **A count, not a rating.** One game is too few questions to rate anyone. The result counts the traps that worked in this one game, with no norm or percentile, and says that this is a game, not a diagnosis.

Formulas, sources and limitations are in [docs/metodologia.md](docs/metodologia.md) (in Polish).

---

### // Good to know

- **Where results go.** Into the `heurystyka-data` folder next to the program: `results.jsonl` holds one line per game, `heurystyka.log` what the program did. Nothing identifies the player: no IP, no names, no cookies. Delete `results.jsonl` to start the statistics from zero. The folder travels with the program, so a copy on a USB stick keeps its own results.
- **The window.** On Windows it is a window of its own with no system frame (WebView2, which Windows 10 and 11 already have): the game draws the frame and has its own buttons to pin the window over the others, turn the sound off, switch between the dark and the light theme, minimise and close. Drag it by the header or the road at the bottom. On Linux it is an app window of Chrome, Chromium, Brave, Edge or Vivaldi, whichever is installed, with its own profile in `heurystyka-data/browser`; without any of them the game opens in your default browser. Closing the window ends the game.
- **What it talks to.** Nothing on the internet, and nobody else on your network either: the game listens only on your own computer.
- **A whole group on one computer's statistics.** Start it with `heurystyka -serve`. It then runs as a server at port 8080 (another one if that is taken), and anyone on the same network can play at `http://<your computer's address>:8080`. Their games land in the same `results.jsonl`. Stop it with Ctrl+C.
- **First launch.** Windows SmartScreen may warn about an unknown publisher: "More info" → "Run anyway".
- **Sound** is synthesized in the browser and can be turned off with the button in the corner. Every answer makes the same click, so the sound can't nudge you toward any option.
- **Pictograms** at the stops are [Material Design Icons](https://pictogrammers.com/library/mdi/) by Pictogrammers, under Apache 2.0.

---

### // Run from source

Needs [Go](https://go.dev/dl/) 1.27+.

```sh
go run ./cmd/heurystyka
```

It opens the game window, with the data in `heurystyka-data` in the current folder. The page files are embedded in the program, so restart it after changing anything in `web/`. Tests: `go test ./...`. Settings: `DATA_DIR` (another data folder), `ADDR` (address for `-serve`, default `:8080`), `NO_BROWSER` (with `-serve`, don't open a browser), `HEURYSTYKA_BROWSER` (on Linux, the browser to open the window with).

| | |
|---|---|
| `cmd/heurystyka/` | the program: the window (`window_windows.go`, `window_other.go`), the API (`/api/run`, `/api/results`, `/api/stats`, `/api/info`), saving results |
| `internal/game/` | the 16 situations, drawing a run, going through the answers and the statistics |
| `web/` | the game, sound, the window frame (`frame.js`) and the statistics page |
| `docs/` | methodology, defence notes (both in Polish), screenshot and cover |
| `winres/` | the Windows icon and version info, compiled into the `.syso` file |
| `scripts/release.sh` | builds the archives for Windows and Linux (x64) |

A new release: write `.github/release-notes/vX.Y.Z.md`, then Actions → Release → Run workflow → enter `vX.Y.Z`. It runs the tests, builds the programs and publishes them on the Releases page.

---

### // How it was made

Built for the course *Projekt w wybranym zakresie kształcenia* at university, with Claude as the coding agent. The tasks are adaptations of published experiments; the Polish versions are mine and not validated, which the methodology says too.

- One dependency: [Wails](https://wails.io) for the window on Windows. Everything else is Go's standard library and plain HTML, CSS and JavaScript.
- Sound is synthesized with the Web Audio API, and the font is [Onest](https://github.com/googlefonts/onest) (SIL OFL), bundled in `web/fonts`.
- Research the game is built on: the bibliography in [docs/metodologia.md](docs/metodologia.md#bibliografia).

---

### // The name

**Heurystyka** is Polish for *heuristics*, from the Greek *heurískō*, "I find" (the same root as *eureka*). In psychology a heuristic is a mental shortcut: fast, usually good enough, and wrong in predictable ways. The game looks for the places where yours take a wrong turn. The signpost on the cover reads *szybko* and *wolno*, fast and slow, after Kahneman's two systems of thinking.

---

<p align="center">
  <a href="https://github.com/nadludyna"><b>nadludyna</b></a> · <a href="LICENSE">MIT</a>
  <br><sub>Obraz jednej podróży, nie ocena człowieka. One journey, not a verdict on a person.</sub>
</p>
