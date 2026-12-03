package heurystyka

import (
	"io/fs"
	"strings"
	"testing"
)

func TestPagesLoadTheirScripts(t *testing.T) {
	for page, scripts := range map[string][]string{
		"index.html": {"frame.js", "sound.js", "game.js"},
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
