//go:build !windows

package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	heurystyka "github.com/nadludyna/heurystyka"
)

// A stand-in browser fetches the page it was asked to show as an app window
// and exits, the way closing the window does; the game then ends.
func TestWindowOpensTheGameAndEndsWithIt(t *testing.T) {
	if _, err := exec.LookPath("curl"); err != nil {
		t.Skip("needs curl")
	}
	dir := t.TempDir()
	out := filepath.Join(dir, "page.html")
	browser := filepath.Join(dir, "browser")
	script := "#!/bin/sh\nfor a; do case $a in --app=*) url=${a#--app=};; --user-data-dir=*) echo \"${a#--user-data-dir=}\" > \"" + dir + "/profile\";; esac; done\n" +
		"curl -sf \"$url\" > \"" + out + "\"\n"
	if err := os.WriteFile(browser, []byte(script), 0o755); err != nil {
		t.Fatal(err)
	}
	t.Setenv("HEURYSTYKA_BROWSER", browser)
	defer func(d time.Duration) { handedOver = d }(handedOver)
	handedOver = 0

	st, err := openStore(dir)
	if err != nil {
		t.Fatal(err)
	}
	done := make(chan error, 1)
	quit := make(chan struct{})
	go func() { done <- runWindow(newServer(st, heurystyka.Web(), quit, nil), dir, quit) }()
	select {
	case err := <-done:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(10 * time.Second):
		t.Fatal("the game did not end when its window closed")
	}
	page, _ := os.ReadFile(out)
	if !strings.Contains(string(page), "<title>Heurystyka</title>") {
		t.Errorf("the window did not get the game's page: %.200q", page)
	}
	profile, _ := os.ReadFile(filepath.Join(dir, "profile"))
	if want := filepath.Join(dir, "browser"); strings.TrimSpace(string(profile)) != want {
		t.Errorf("profile %q, want %q (inside the data folder)", profile, want)
	}
}

// The page's "Zakończ" button ends the game: the window that is still open
// closes and runWindow returns.
func TestQuitClosesTheWindowAndEndsTheGame(t *testing.T) {
	if _, err := exec.LookPath("curl"); err != nil {
		t.Skip("needs curl")
	}
	dir := t.TempDir()
	browser := filepath.Join(dir, "browser")
	script := "#!/bin/sh\nfor a; do case $a in --app=*) url=${a#--app=};; esac; done\n" +
		"curl -sf -X POST \"${url}api/quit\"\nexec sleep 30\n"
	if err := os.WriteFile(browser, []byte(script), 0o755); err != nil {
		t.Fatal(err)
	}
	t.Setenv("HEURYSTYKA_BROWSER", browser)
	st, err := openStore(dir)
	if err != nil {
		t.Fatal(err)
	}
	done := make(chan error, 1)
	quit := make(chan struct{})
	go func() { done <- runWindow(newServer(st, heurystyka.Web(), quit, nil), dir, quit) }()
	select {
	case err := <-done:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(10 * time.Second):
		t.Fatal("the game went on after the player ended it")
	}
}

func TestDataDirIsNextToTheProgram(t *testing.T) {
	t.Setenv("DATA_DIR", "")
	got := dataDir()
	// Tests run from a go-build folder, like "go run": the current folder is used.
	if got != "heurystyka-data" {
		t.Errorf("dataDir() = %q", got)
	}
	t.Setenv("DATA_DIR", "/x/y")
	if got := dataDir(); got != "/x/y" {
		t.Errorf("with DATA_DIR: %q", got)
	}
}
