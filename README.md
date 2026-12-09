<p align="center">
  <img src="web/icon.svg" width="112" alt="">
</p>

<h1 align="center">HEURYSTYKA</h1>

<p align="center">
  <b>A fifteen-minute road game that tests whether you check your first thought.</b><br><br>
  <a href="https://github.com/nadludyna/heurystyka/releases/latest"><b>Download and play →</b></a>
</p>

<p align="center">
  <a href="https://github.com/nadludyna/heurystyka/releases/latest"><img src="https://img.shields.io/github/v/release/nadludyna/heurystyka?style=flat-square&label=release&labelColor=101510&color=b77ff0" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/WINDOWS_%C2%B7_LINUX-101510?style=flat-square" alt="Windows and Linux">
  <img src="https://img.shields.io/badge/GAME_IN_POLISH-101510?style=flat-square" alt="The game is in Polish">
  <a href="LICENSE"><img src="https://img.shields.io/badge/MIT-101510?style=flat-square" alt="License: MIT"></a>
</p>

**What it measures.** Whether you stop your first, intuitive answer and check it, or go with what comes to mind at once. Psychology calls this *cognitive reflection*, and the game measures it with 10 riddles from the Cognitive Reflection Test (Frederick 2005; Thomson and Oppenheimer 2016; Toplak, West and Stanovich 2014): in each, the first answer sounds right and is wrong. You get a score from 0 to 10, your thinking style, and how you compare with the original study and with other players. On the side it shows three classic decision traps: framing, sunk cost and anchoring.

**What's a heuristic?** A mental shortcut: the answer that comes by itself, without counting or weighing. Shortcuts save time and are usually good enough, but in some situations they mislead almost everyone, always the same way. Daniel Kahneman and Amos Tversky spent their careers mapping those situations; the game is built from their experiments and the ones that followed.

**How it plays.** You are a travelling merchant driving a wagon of cloth to a fair, about fifteen minutes: 20 stops on the road. At each one you first learn where you are and why you stopped, then get the question, then see what happens next; after a trap that scene leaves you wondering whether you chose well, after a riddle it simply goes on, so the score stays clean. Your stop's dot on the road below is held in a ring while you are there and fills once you answer; then it lets go and the wagon drives on, the horse walking and its hooves sounding, while the next stop's situation already comes in to read on the way (a click or Enter brings the wagon there at once). At the fair the game tells you it was a test and puts the reckoning in four tabs, each on one screen: your score, the score among other players, the riddles (pick one to see its solution) and the three traps with how they went, each with a rule for everyday life. Every screen keeps its things in the same places, the way-on button always in the middle of the bottom edge.

> *Na rozstaju zawsze są dwie drogi: szybko i wolno. Gra patrzy, którą wybierasz.*<br>
> At every crossroads there are two roads, fast and slow. The game watches which one you take.

<p align="center">
  <img src="docs/screenshot.png" width="660" alt="The game window, with the shortcut logo in the header, at stop 3 of 20: a dyke between ponds. On top the stop's number and its three steps, the first one lit; under them the stop's title with a small tile of water beside it, and its story across the width (the wagon creeping along and an old fisherman dozing by the water), and in the middle of the bottom a button to get to the point. Below it, a line of mountains, hills, a windmill and the town of the fair drawn in thin lines; on the road at the bottom the wagon stands at its stop, held in a ring">
</p>

---

### // Get started

1. Download the archive for your system from [Releases](https://github.com/nadludyna/heurystyka/releases/latest) (`amd64` for most computers, `arm64` for ARM ones: Snapdragon laptops, Raspberry Pi) and unpack it.
2. Run `heurystyka.exe` on Windows or `heurystyka` on Linux. The game opens in a window of its own.
3. Read the one screen on what the game is about, then go through 20 stops on the road, about fifteen minutes. At the fair you get your result; **Wyniki graczy** shows everyone's results and **Zakończ grę** closes the game.

---

### // What it does

- **A test with a score.** 10 riddles from the Cognitive Reflection Test, retold in the merchant's world with the original numbers. Score 0–10 on a scale split into three styles: intuitive (0–3), mixed (4–6), reflective (7–10), plus how many times the typical wrong answer won.
- **Something to compare with.** Three of the riddles are Frederick's original test, shown against his mean of 1.24 out of 3 (3,428 people). After 10 complete games on a computer, the result also says what share of its players scored lower.
- **Three traps on the side.** Two choices told once as a gain and once as a loss (Tversky and Kahneman 1981; Kahneman and Tversky 1979), three chances to throw good money after bad (Arkes and Blumer 1985) and three prices asked with a high number, a low one or none (Tversky and Kahneman 1974). Each gets a verdict and the original study, but none counts toward the score: two or three questions are too few to judge one person. The prices are judged against what players who heard no number paid, once there are five such prices on the computer.
- **A clear ending.** Four tabs, each fitting the window: the score with what it means in research (Toplak, West and Stanovich 2011; Pennycook and Rand 2019), every riddle with the right answer and why, the traps, and under each part its rule for everyday life. The wagon stays at the fair: the merchant gets down and looks back along the road, and the horse grazes.
- **A story, not a form.** Each stop is told in three steps, marked on its top: *Sytuacja* (where you are), *Pytanie* (the question) and *Ciąg dalszy* (what happens next). Its picture and name stay put through all three; only the words change. The scene after a riddle is the same whatever the answer, so it never tells right from wrong and never nudges you to check the next one; only the traps, which aren't scored, leave you with a doubt, equally for each choice.
- **Nothing gives the answer away.** The answer key stays on the server until the end, the order of the stops and the numbers in the price questions are drawn for each player, and no results show during the road.
- **Wyniki graczy.** The distribution of scores, each riddle, the frame pairs, sunk cost and the median prices after a high and a low number, for every game on the computer.

---

### // Good to know

- **Where results go.** Into the `heurystyka-data` folder next to the program: `results.jsonl` holds one line per game, `heurystyka.log` what the program did. Nothing identifies the player: no IP, no names, no cookies. Delete `results.jsonl` to start the statistics from zero. The folder travels with the program, so a copy on a USB stick keeps its own results.
- **The window.** On Windows it is a window of its own with no system frame (WebView2, which Windows 10 and 11 already have): the game draws the frame and has its own buttons to pin the window over the others, turn the sound off, switch between the dark and the light theme, minimise and close. Drag it by the header or the road at the bottom. On Linux it is an app window of Chrome, Chromium, Brave, Edge or Vivaldi, whichever is installed, with its own profile in `heurystyka-data/browser`; without any of them the game opens in your default browser. Closing the window, or **Zakończ grę** at the end, ends the game.
- **Sound.** Hooves in step with the horse, the wheels, the whip and the fair's bell, made in the page itself with no sound files. Nothing sounds on an answer. The speaker button in the header turns it off, and the game remembers that.
- **What it talks to.** The game listens only on your own computer, so nobody else on your network reaches it. On the internet it talks to GitHub alone: when the window opens, it asks once for the latest release, sending nothing about you or your games.
- **Updates itself.** A newer release is downloaded in the background into `heurystyka-data/update` and checked against the SHA-256 checksum GitHub publishes for the file. The start screen then offers **Zaktualizuj teraz**, which restarts the game in the new version; otherwise it goes in at the next start. The start screen also has **Sprawdź aktualizacje**, which asks again and follows the download until the new version is ready. Results and settings stay where they are. A game started with `-serve` never updates itself or asks GitHub anything. `heurystyka -version` says which version you have.
- **A whole group on one computer's statistics.** Start it with `heurystyka -serve`. It then runs as a server at port 8080 (another one if that is taken), and anyone on the same network can play at `http://<your computer's address>:8080`. Their games land in the same `results.jsonl`. Stop it with Ctrl+C.
- **First launch.** Windows SmartScreen may warn about an unknown publisher: "More info" → "Run anyway".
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
| `cmd/heurystyka/` | the program: the window (`window_windows.go`, `window_other.go`), the API (`/api/run`, `/api/results`, `/api/stats`, `/api/info`, and `/api/quit` in the window only), saving results |
| `internal/game/` | the 20 stops, drawing a run, scoring the answers and the statistics |
| `web/` | the game (`game.js`), the road with the walking horse (`road.js`) and its sounds (`sound.js`), the window frame (`frame.js`) and the statistics page |
| `DESIGN.md` | how the screens are built: the content and world zones, the stop block, type sizes, motion, focus |
| `docs/` | the screenshot and the cover |
| `winres/` | the Windows icon and version info, compiled into the `.syso` files |
| `scripts/release.sh` | builds the archives for Windows and Linux, x64 and ARM |

A new release: write `.github/release-notes/vX.Y.Z.md`, then Actions → Release → Run workflow → enter `vX.Y.Z`. It runs the tests, builds the programs and publishes them on the Releases page.

---

### // How it was made

Built with Claude as the coding agent. The tasks are adaptations of published experiments; the Polish versions are mine and not validated on a Polish sample, and one game is a snapshot, not a diagnosis.

- One dependency: [Wails](https://wails.io) for the window on Windows. Everything else is Go's standard library and plain HTML, CSS and JavaScript.
- The font is [Onest](https://github.com/googlefonts/onest) (SIL OFL), bundled in `web/fonts`.
- Research the game is built on:
  - Arkes, H. R., and Blumer, C. (1985). The psychology of sunk cost. *Organizational Behavior and Human Decision Processes*, 35(1), 124–140.
  - Frederick, S. (2005). Cognitive reflection and decision making. *Journal of Economic Perspectives*, 19(4), 25–42.
  - Kahneman, D., and Tversky, A. (1979). Prospect theory: An analysis of decision under risk. *Econometrica*, 47(2), 263–291.
  - Pennycook, G., and Rand, D. G. (2019). Lazy, not biased: Susceptibility to partisan fake news is better explained by lack of reasoning than by motivated reasoning. *Cognition*, 188, 39–50.
  - Thomson, K. S., and Oppenheimer, D. M. (2016). Investigating an alternate form of the cognitive reflection test. *Judgment and Decision Making*, 11(1), 99–113.
  - Toplak, M. E., West, R. F., and Stanovich, K. E. (2011). The Cognitive Reflection Test as a predictor of performance on heuristics-and-biases tasks. *Memory & Cognition*, 39(7), 1275–1289.
  - Toplak, M. E., West, R. F., and Stanovich, K. E. (2014). Assessing miserly information processing: An expansion of the Cognitive Reflection Test. *Thinking & Reasoning*, 20(2), 147–168.
  - Tversky, A., and Kahneman, D. (1974). Judgment under uncertainty: Heuristics and biases. *Science*, 185(4157), 1124–1131.
  - Tversky, A., and Kahneman, D. (1981). The framing of decisions and the psychology of choice. *Science*, 211(4481), 453–458.

---

### // The name

**Heurystyka** is Polish for *heuristics*, from the Greek *heurískō*, "I find" (the same root as *eureka*). In psychology a heuristic is a mental shortcut: fast, usually good enough, and wrong in predictable ways. The game looks for the places where yours take a wrong turn. The logo is that idea: a long winding road and a straight shortcut across it. The signpost on the cover reads *szybko* and *wolno*, fast and slow, after Kahneman's two systems of thinking.

---

<p align="center">
  <a href="https://github.com/nadludyna"><b>nadludyna</b></a> · <a href="LICENSE">MIT</a>
  <br><sub>Obraz jednej podróży, nie ocena człowieka. One journey, not a verdict on a person.</sub>
</p>
