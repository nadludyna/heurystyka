package heurystyka

import (
	"io/fs"
	"regexp"
	"strings"
	"testing"

	"github.com/nadludyna/heurystyka/internal/game"
)

func TestPagesLoadTheirScripts(t *testing.T) {
	for page, scripts := range map[string][]string{
		"index.html": {"frame.js", "sound.js", "art.js", "game.js"},
		"stats.html": {"frame.js", "stats.js"},
	} {
		b, err := fs.ReadFile(Web(), page)
		if err != nil {
			t.Fatal(err)
		}
		for _, js := range scripts {
			if !strings.Contains(string(b), `src="`+js+`"`) {
				t.Errorf("%s does not load %s", page, js)
			}
			if _, err := fs.Stat(Web(), js); err != nil {
				t.Errorf("%s: %v", js, err)
			}
		}
	}
}

func TestEverySceneHasItsDrawingAndNoOther(t *testing.T) {
	b, err := fs.ReadFile(Web(), "art.js")
	if err != nil {
		t.Fatal(err)
	}
	drawn := map[string]bool{}
	for _, m := range regexp.MustCompile("(?m)^  ([a-z]+): `").FindAllStringSubmatch(string(b), -1) {
		drawn[m[1]] = true
	}
	want := map[string]bool{"skrot": true, "intro": true, "nauka": true, "turn": true, "result": true}
	for _, s := range game.Scenarios {
		want[s.ID] = true
		if !drawn[s.ID] {
			t.Errorf("scene %q has no drawing in art.js", s.ID)
		}
	}
	for id := range drawn {
		if !want[id] {
			t.Errorf("art.js draws %q, which is not a scene", id)
		}
	}
}

func TestAnchorDrawingsShowNoNumber(t *testing.T) {
	b, err := fs.ReadFile(Web(), "art.js")
	if err != nil {
		t.Fatal(err)
	}
	for _, s := range game.Scenarios {
		if s.Kind != game.KindAnchor {
			continue
		}
		body := regexp.MustCompile("(?s)\n  " + s.ID + ": `(.*?)`").FindStringSubmatch(string(b))
		if body == nil {
			continue
		}
		if regexp.MustCompile(`<text[^>]*>[^<]*\d`).MatchString(body[1]) {
			t.Errorf("the drawing of %q shows a number", s.ID)
		}
	}
}

// The start explains what a heuristic is, since the game is named after it,
// but no trap of this road may be named before the fair.
func TestNothingNamesATrapBeforeTheFair(t *testing.T) {
	b, err := fs.ReadFile(Web(), "index.html")
	if err != nil {
		t.Fatal(err)
	}
	page := string(b)
	from, to := strings.Index(page, `<section id="intro"`), strings.Index(page, `<section id="turn"`)
	if from < 0 || to < from {
		t.Fatal("index.html: the start and the fair are not where the test expects them")
	}
	seen := []string{page[from:to]}
	for _, s := range game.Scenarios {
		seen = append(seen, s.Title, s.Text, s.AnchorText, s.Ask)
		for _, o := range s.Options {
			seen = append(seen, o.Label)
		}
	}
	for _, text := range seen {
		low := strings.ToLower(text)
		for _, word := range []string{"pułapk", "ramowan", "kotwic", "utopion", "zakotwicz", "pierwsza myśl", "liczba w pytaniu", "już zapłacon", "inne słowa"} {
			if strings.Contains(low, word) {
				t.Errorf("%q is said before the fair in %q", word, text)
			}
		}
	}
}
