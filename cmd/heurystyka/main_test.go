package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/nadludyna/heurystyka/internal/game"
)

func newTest(t *testing.T) (*httptest.Server, string) {
	t.Helper()
	dir := t.TempDir()
	st, err := openStore(dir)
	if err != nil {
		t.Fatal(err)
	}
	web := fstest.MapFS{"index.html": {Data: []byte("<h1>gra</h1>")}}
	ts := httptest.NewServer(newServer(st, web, nil, nil))
	t.Cleanup(ts.Close)
	return ts, dir
}

func getJSON(t *testing.T, url string, v any) {
	t.Helper()
	res, err := http.Get(url)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		t.Fatalf("GET %s: %s", url, res.Status)
	}
	if err := json.NewDecoder(res.Body).Decode(v); err != nil {
		t.Fatal(err)
	}
}

func post(t *testing.T, url, body string) *http.Response {
	t.Helper()
	res, err := http.Post(url, "application/json", strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { res.Body.Close() })
	return res
}

func TestFullGame(t *testing.T) {
	ts, dir := newTest(t)

	var run struct {
		Seed  string `json:"seed"`
		Steps []struct {
			ID      string `json:"id"`
			Options []struct{ Value string }
		} `json:"steps"`
	}
	getJSON(t, ts.URL+"/api/run", &run)
	if run.Seed == "" || len(run.Steps) != len(game.Scenarios) {
		t.Fatalf("run: seed %q, %d steps", run.Seed, len(run.Steps))
	}

	var answers []game.Answer
	for _, st := range run.Steps {
		v := "5"
		if len(st.Options) > 0 {
			v = st.Options[0].Value
		}
		answers = append(answers, game.Answer{ID: st.ID, Value: v})
	}
	body, _ := json.Marshal(map[string]any{"seed": run.Seed, "answers": answers})
	res := post(t, ts.URL+"/api/results", string(body))
	if res.StatusCode != http.StatusOK {
		t.Fatalf("results: %s", res.Status)
	}
	var out resultsResponse
	if err := json.NewDecoder(res.Body).Decode(&out); err != nil {
		t.Fatal(err)
	}
	if out.Profile.Answered != len(game.Scenarios) || len(out.Review) != len(game.Scenarios) {
		t.Errorf("answered = %d, review = %d", out.Profile.Answered, len(out.Review))
	}

	var stats game.Stats
	getJSON(t, ts.URL+"/api/stats", &stats)
	if stats.Players != 1 {
		t.Errorf("stats players = %d, want 1", stats.Players)
	}

	// The record survives a restart.
	st, err := openStore(dir)
	if err != nil {
		t.Fatal(err)
	}
	if recs := st.snapshot(); len(recs) != 1 || recs[0].Seed != run.Seed || len(recs[0].Variants) != 3 {
		t.Errorf("reloaded records = %+v", recs)
	}
}

func TestBadResults(t *testing.T) {
	ts, _ := newTest(t)
	for name, body := range map[string]string{
		"not json":   "{",
		"bad seed":   `{"seed":"x","answers":[{"id":"kowal","value":"5"}]}`,
		"no answers": `{"seed":"1","answers":[]}`,
		"only junk":  `{"seed":"1","answers":[{"id":"kowal","value":"NaN"}]}`,
	} {
		if res := post(t, ts.URL+"/api/results", body); res.StatusCode != http.StatusBadRequest {
			t.Errorf("%s: %s, want 400", name, res.Status)
		}
	}
}

func TestStoreSkipsOldAndBrokenLines(t *testing.T) {
	dir := t.TempDir()
	lines := `{"time":"2026-01-01T00:00:00Z","answers":[],"profile":{}}
not json
{"v":2,"seed":"5","variants":{"dywan":"high"},"answers":[{"id":"dywan","value":"500"}]}
`
	if err := os.WriteFile(filepath.Join(dir, "results.jsonl"), []byte(lines), 0o644); err != nil {
		t.Fatal(err)
	}
	st, err := openStore(dir)
	if err != nil {
		t.Fatal(err)
	}
	if n := len(st.snapshot()); n != 1 {
		t.Errorf("loaded %d records, want 1", n)
	}
}

func TestStaticFiles(t *testing.T) {
	ts, _ := newTest(t)
	res, err := http.Get(ts.URL + "/")
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusOK {
		t.Errorf("GET /: %s", res.Status)
	}
}

// Every message the page's window buttons send (web/frame.js) is one the
// Windows window handles (window_windows.go), checked on any system.
func TestWindowButtonsReachTheWindow(t *testing.T) {
	page, err := os.ReadFile(filepath.Join("..", "..", "web", "frame.js"))
	if err != nil {
		t.Fatal(err)
	}
	win, err := os.ReadFile("window_windows.go")
	if err != nil {
		t.Fatal(err)
	}
	var sent []string
	for _, call := range regexp.MustCompile(`send\(([^)]*)\)`).FindAllStringSubmatch(string(page), -1) {
		for _, m := range regexp.MustCompile(`"([^"]+)"`).FindAllStringSubmatch(call[1], -1) {
			sent = append(sent, m[1])
		}
	}
	if len(sent) < 5 {
		t.Fatalf("found only %q in frame.js", sent)
	}
	for _, m := range sent {
		if !strings.Contains(string(win), `case "heurystyka:`+m+`":`) {
			t.Errorf("the page sends %q, the window doesn't handle it", "heurystyka:"+m)
		}
	}
}

// A game served to a group can't be stopped or replaced from a page: there
// is no quit and no update, and the page is told so.
func TestAServerForAGroupCannotBeEndedFromAPage(t *testing.T) {
	ts, _ := newTest(t)
	for _, api := range []string{"/api/quit", "/api/update"} {
		if res := post(t, ts.URL+api, ""); res.StatusCode == http.StatusNoContent {
			t.Errorf("POST %s: %s", api, res.Status)
		}
	}
	var info struct {
		Quit   bool
		Update string
	}
	getJSON(t, ts.URL+"/api/info", &info)
	if info.Quit || info.Update != "" {
		t.Errorf("/api/info offers the page a way to end or replace the game: %+v", info)
	}
}
