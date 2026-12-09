# Rules for AI agents working on Heurystyka

Heurystyka is a game: the player is a travelling merchant, and 20 stops on the road are a test of
cognitive reflection (10 CRT riddles, scored 0–10) and three decision traps. One Go program with its
own window (Wails and WebView2 on Windows, a Chromium app window on Linux) serves an embedded page
(`web/`). Releases are Windows and Linux, each for x64 and ARM (arm64). The game is in Polish; code, comments, commits, PRs and the README are in English.

## Engineering Workflow & Agent Execution Protocol

### Base
- **Never act on a guess** about what the task is.
- Never write production code while domain terminology, data models, or UX flows remain ambiguous. Resolve open questions upfront so implementation becomes deterministic execution rather than guesswork.
- Always approach requirements from the underlying problem (**why**) before committing to an implementation (**what**).
- **Reproduce Before Fixing:** For UI or behavioral bugs, first build a deterministic reproduction (a Go test, or a Playwright check against `heurystyka -serve`) that fails on the bug, then apply the fix and re-run the exact same check to verify.
- **No Comment Fig Leaves:** Do not write inline comments to excuse workarounds, explain obvious logic, or leave notes for future sessions. Refactor so the workaround is unnecessary, or encode the edge case in a descriptive test name.
- **Ratcheting Rule:** Never introduce new lint, type, or architectural violations. A touched file leaves no worse than it came.
- **One piece, not parts.** A change is done when the whole game still reads as one story, not when the new part works. Before calling it done, play from the start screen to home as a first-time player and read every text in a row: each screen follows from the one before, in one narrator's voice, and the story holds (a merchant on a wagon, driving goods to a fair and back). When a part is added, rework the parts around it so they lead into it and out of it. Look at every drawing enlarged, not only in the layout. The person who owns the game has asked for this more than once; do it without being told.
- **Screens follow `DESIGN.md`.** Before changing a screen, read it; look at the result with a critic's eye, the way the person who owns the game will: an empty band, two left edges, a fourth text size or a picture that changes size is a mistake to fix, not a detail.
- **Shared kit.** The README layout, repo settings, topics, description and social preview follow the profile repo, [nadludyna/nadludyna](https://github.com/nadludyna/nadludyna); read its `AGENTS.md` before changing any of them.

### Measurement
- The tasks, their answer keys and the studies they come from live in `internal/game/scenarios.go`; the score's bands and the words of the result in `web/game.js`. The README says what the game measures and lists the research; a change to a scenario or the scoring is reflected there in the same PR.
- A stop is a story, then the question, then what happens next (`Story`, `Text`, `Then` in `scenarios.go`). The scene after a riddle is one for every answer and carries no doubt: a nudge to check would teach reflection in the middle of the test. Only traps end in a doubt, of the same weight for each choice, never naming the other choice or the mechanism, and with no numbers (`TestEveryAnswerIsFollowedByAScene`).
- Nothing may hint at an answer. The answer key, the task kind and the anchor variant stay on the server (`TestAnswerKeyNotSentToClient`) until the game ends; a scene's drawing shows only what its text says, never the solution, the first thought or the anchor, and gives both sides of a choice the same weight; nothing lights up an answer the player has not pointed at; the two scenes of a framing pair must not look alike.
- The scenarios are adaptations of published experiments. Keep their numbers and structure; reword only so the meaning stays the same, and say in the PR what changed.

### Words
- The player is addressed as *ty*, gender-neutral (no *dałbyś*, *zrobiłeś*). Answers carry the choice on the button (*Na pewno uratujesz 200 osób*), never *Opcja A*.
- Use the game's terms: *przystanek* (a stop), *gracz*, *profil*, *Wyniki graczy*; in code and English text, *scene*, *run*, *seed*, *anchor*, *frame pair*.

### Data
- `heurystyka-data/results.jsonl` is append-only: one line per finished game, nothing that identifies the player. Old lines stay readable (`TestStoreSkipsOldAndBrokenLines`); a format change adds fields, it never rewrites or drops lines. The data is deleted only by the person, by deleting the file.
- The program writes only to `heurystyka-data` next to it (results, log, the window's browser profile, a downloaded update) and, when it updates, over its own file. Nothing in AppData, `~/.config` or the registry.

### I/O
- The page talks to the server only at `/api/run`, `/api/results`, `/api/stats` and `/api/info`, and shows every failure in plain Polish with what to do next. `/api/quit` and `/api/update` exist only when the program runs as a window (not with `-serve`), so nobody on the network can stop or replace a group's game (`TestAServerForAGroupCannotBeEndedFromAPage`).
- The only request to the internet is the window's one question to GitHub about the latest release (`cmd/heurystyka/update.go`), with nothing about the player; a newer release goes in only if its SHA-256 matches the one GitHub lists for the file.
- The window's own buttons (pin, minimise, close, dragging) reach the Windows window as WebView2 messages `heurystyka:*` from `web/frame.js`, never through HTTP (`TestWindowButtonsReachTheWindow`).

### Context
- Hand searches, logs and self-contained tasks to sub-agents. Write decisions into the repo before `/compact`.

## Shared with every nadludyna project

Word for word the rules in the profile's [AGENTS.md](https://github.com/nadludyna/nadludyna/blob/main/AGENTS.md) ("Working in this repo"): change them there and here together.

- **Ask about forks, not steps.** A clear task is done and shown, not announced. Ask only where there is a real choice (what to build, a design direction, a name for something new: a project, a feature, a mode) or before anything hard to undo (deleting, publishing, a release): once, with a recommendation. Rewording a label that is already there, so that it fits, is not a fork: do it and say so in the summary.
- **The agent merges its own work.** Work goes through a pull request; once its checks are green and the diff, read again, does what was asked, the agent squash-merges it. Green CI shows nothing broke, not that the right thing was done: that re-read is the agent's job. Talk about the change in plain words, not by PR number.

## Checks

```sh
gofmt -l .                                  # must print nothing
go vet ./... && GOOS=windows go vet ./...   # part of the code is Windows-only
go test ./...
```

Then look at the result as a player: `go run ./cmd/heurystyka -serve` and Playwright at 660×600 (the window), the
whole run, the result and `stats.html`, dark and light, narrow (~420 px), keyboard only. The
Windows window's look is the same page with `window.chrome.webview` defined, in a 680×620 viewport. The
Windows window can only be checked on Windows: say so in the PR when it wasn't.
