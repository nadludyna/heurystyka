package heurystyka

import (
	"io/fs"
	"strings"
	"testing"

	"github.com/nadludyna/heurystyka/internal/game"
)

// Every scenario needs an illustration in web/art.js.
func TestEveryScenarioHasArt(t *testing.T) {
	b, err := fs.ReadFile(Web(), "art.js")
	if err != nil {
		t.Fatal(err)
	}
	src := string(b)
	for _, s := range game.Scenarios {
		if !strings.Contains(src, "\n  "+s.ID+": `") {
			t.Errorf("no illustration for %q in web/art.js", s.ID)
		}
	}
}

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
