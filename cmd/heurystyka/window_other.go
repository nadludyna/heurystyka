//go:build !windows

package main

// The game's window on Linux: an app window of a Chromium-family
// browser (no tabs, no address bar) with a profile of its own in the data
// folder, so closing the window ends the game, and so does the page's own
// button (quit). Without such a browser the game opens in the default browser
// and runs until Ctrl+C or that button.

import (
	"errors"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"time"
)

// handedOver: a browser that exits this soon most likely passed the window
// to a copy of itself that was already running with the same profile, so the
// game keeps serving it.
var handedOver = 3 * time.Second

func runWindow(h http.Handler, dir string, quit <-chan struct{}) error {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return err
	}
	served := make(chan error, 1)
	go func() { served <- http.Serve(ln, h) }()
	url := "http://127.0.0.1:" + portOf(ln.Addr()) + "/"

	browser := findBrowser()
	if browser == "" {
		log.Printf("Gra działa pod %s. Naciśnij Ctrl+C, żeby ją wyłączyć.", url)
		openBrowser(url)
		return until(served, quit)
	}
	profile, err := filepath.Abs(filepath.Join(dir, "browser"))
	if err != nil {
		return err
	}
	cmd := exec.Command(browser, appArgs(url, profile)...)
	started := time.Now()
	if err := cmd.Start(); err != nil {
		log.Printf("nie udało się uruchomić %s (%v), otwieram zwykłą przeglądarkę", browser, err)
		openBrowser(url)
		return until(served, quit)
	}
	log.Printf("Okno gry: %s", browser)
	closed := make(chan struct{})
	go func() {
		cmd.Wait() // its exit status says nothing about the game
		close(closed)
	}()
	select {
	case <-closed:
	case <-quit:
		cmd.Process.Signal(syscall.SIGTERM)
		select {
		case <-closed:
		case <-time.After(3 * time.Second):
			cmd.Process.Kill()
		}
		return nil
	}
	if time.Since(started) < handedOver {
		log.Printf("Gra działa w już otwartym oknie (%s). Naciśnij Ctrl+C, żeby ją wyłączyć.", url)
		return until(served, quit)
	}
	return nil
}

// until serves the game until the server fails or the player ends the game.
func until(served <-chan error, quit <-chan struct{}) error {
	select {
	case err := <-served:
		return err
	case <-quit:
		return nil
	}
}

// appArgs open url as an app window with a profile of its own, without the
// browser's first-run screens and background services.
func appArgs(url, profile string) []string {
	return []string{
		"--app=" + url,
		"--user-data-dir=" + profile,
		"--window-size=660,640",
		"--no-first-run",
		"--no-default-browser-check",
		"--disable-sync",
		"--disable-background-networking",
		"--disable-component-update",
		"--disable-features=Translate,MediaRouter",
	}
}

// findBrowser returns a Chromium-family browser: HEURYSTYKA_BROWSER if set,
// else the first one installed.
func findBrowser() string {
	if b := os.Getenv("HEURYSTYKA_BROWSER"); b != "" {
		return b
	}
	for _, name := range []string{
		"google-chrome", "google-chrome-stable", "chromium", "chromium-browser",
		"brave-browser", "brave", "microsoft-edge", "microsoft-edge-stable",
		"vivaldi", "vivaldi-stable",
	} {
		if p, err := exec.LookPath(name); err == nil && !errors.Is(err, exec.ErrDot) {
			return p
		}
	}
	return ""
}
