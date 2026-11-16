// Package heurystyka embeds the browser part of the game.
package heurystyka

import (
	"embed"
	"io/fs"
)

//go:embed web
var webFS embed.FS

// Web returns the static files (index.html, game.js, style.css).
func Web() fs.FS {
	sub, err := fs.Sub(webFS, "web")
	if err != nil {
		panic(err)
	}
	return sub
}
