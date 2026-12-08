//go:build windows

package main

// The game's own window on Windows: Wails on the Edge WebView2 that comes
// with Windows 10 and 11. The window gets the pages and the API straight from
// the handler, with no network port, so the firewall never asks. A second
// launch from the same folder brings up the window that is already open.
//
// The window has no system frame and no background: the page draws it (a
// rounded frame with its own buttons, web/frame.js) and the desktop shows
// around it. The page's buttons and dragging reach the window as WebView2
// messages, not through the HTTP API.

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
	"github.com/wailsapp/wails/v3/pkg/w32"
)

// The page's frame is 760×660; the rest is room for its shadow.
const winWidth, winHeight = 780, 680

func runWindow(h http.Handler, dir string, quit <-chan struct{}) error {
	abs, err := filepath.Abs(dir)
	if err != nil {
		return err
	}
	id := sha256.Sum256([]byte(strings.ToLower(abs)))

	var win *application.WebviewWindow
	var app *application.App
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
	app = application.New(application.Options{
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
		RawMessageHandler: func(_ application.Window, msg string, _ *application.OriginInfo) {
			control(app, win, msg)
		},
	})
	win = app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title:           "Heurystyka",
		Width:           winWidth,
		Height:          winHeight,
		DisableResize:   true,
		InitialPosition: application.WindowCentered,
		Hidden:          true, // shown by place, once it fits the screen
		URL:             "/",
		Frameless:       true,
		BackgroundType:  application.BackgroundTypeTransparent,
		Windows: application.WindowsWindow{
			Theme:                             application.SystemDefault,
			DisableFramelessWindowDecorations: true, // no square frame or shadow around the page's own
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
				win.SetSize(winWidth, max(hgt, 540))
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
	go func() { <-quit; app.Quit() }()
	return app.Run()
}

// control does what the page's window buttons ask (web/frame.js).
func control(app *application.App, win *application.WebviewWindow, msg string) {
	if win == nil {
		return
	}
	switch msg {
	case "heurystyka:drag":
		// Started the way Windows' own title bars start it. Wails' "wails:drag"
		// gives up when nothing holds the mouse capture; this doesn't.
		application.InvokeSync(func() {
			if h := w32.HWND(uintptr(win.NativeWindow())); h != 0 {
				w32.ReleaseCapture()
				w32.PostMessage(h, w32.WM_NCLBUTTONDOWN, w32.HTCAPTION, 0)
			}
		})
	case "heurystyka:min":
		win.Minimise()
	case "heurystyka:close":
		app.Quit()
	case "heurystyka:top:on":
		win.SetAlwaysOnTop(true)
	case "heurystyka:top:off":
		win.SetAlwaysOnTop(false)
	}
}
