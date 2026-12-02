//go:build windows

package main

// The game's own window on Windows: Wails on the Edge WebView2 that comes
// with Windows 10 and 11. The window gets the pages and the API straight from
// the handler, with no network port, so the firewall never asks. A second
// launch from the same folder brings up the window that is already open.

import (
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"path/filepath"
	"strings"
	"sync/atomic"
	"time"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
)

const winWidth, winHeight = 760, 880

func runWindow(h http.Handler, dir string) error {
	abs, err := filepath.Abs(dir)
	if err != nil {
		return err
	}
	id := sha256.Sum256([]byte(strings.ToLower(abs)))

	var win *application.WebviewWindow
	bringUp := func() {
		if win == nil {
			return
		}
		win.Show()
		if win.IsMinimised() {
			win.UnMinimise()
		}
		win.Focus()
	}
	app := application.New(application.Options{
		Name:        "Heurystyka",
		Description: "Gra, która mierzy błędy poznawcze",
		Assets: application.AssetOptions{
			Handler:        h,
			DisableLogging: true,
		},
		SingleInstance: &application.SingleInstanceOptions{
			UniqueID:               "heurystyka-" + hex.EncodeToString(id[:8]),
			OnSecondInstanceLaunch: func(application.SecondInstanceData) { bringUp() },
		},
		Windows: application.WindowsOptions{
			WebviewUserDataPath: filepath.Join(abs, "webview"), // not AppData: the game is portable
		},
	})
	win = app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title:            "Heurystyka",
		Width:            winWidth,
		Height:           winHeight,
		MinWidth:         420,
		MinHeight:        520,
		InitialPosition:  application.WindowCentered,
		Hidden:           true, // shown by place, once it fits the screen
		URL:              "/",
		BackgroundColour: application.NewRGB(0x13, 0x10, 0x16), // the page's dark background, no white flash
		Windows: application.WindowsWindow{
			Theme: application.SystemDefault,
		},
	})

	// The window is made smaller on a small screen (or with big scaling), so
	// its bottom doesn't go under the taskbar, then shown in the middle.
	// Wails runs window calls on the UI thread itself, so place can be
	// called from any goroutine, and runs once.
	var placed atomic.Bool
	place := func() {
		if !placed.CompareAndSwap(false, true) {
			return
		}
		if sc, err := win.GetScreen(); err == nil && sc != nil && sc.WorkArea.Height > 0 {
			if hgt := min(winHeight, sc.WorkArea.Height-24); hgt < winHeight {
				win.SetSize(winWidth, max(hgt, 520))
			}
		}
		win.Center()
		win.Show()
		win.Focus()
	}
	app.Event.OnApplicationEvent(events.Common.ApplicationStarted, func(*application.ApplicationEvent) {
		go place()
	})
	go func() { time.Sleep(3 * time.Second); place() }() // in case the event never comes
	return app.Run()
}
