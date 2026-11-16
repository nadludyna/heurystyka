// Command heurystyka serves the game and stores results.
package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"

	heurystyka "github.com/nadludyna/heurystyka"
	"github.com/nadludyna/heurystyka/internal/game"
)

type server struct {
	mu      sync.Mutex
	dataDir string
}

func main() {
	addr := envOr("ADDR", ":8080")
	s := &server{dataDir: envOr("DATA_DIR", "data")}

	mux := http.NewServeMux()
	mux.Handle("GET /", http.FileServerFS(heurystyka.Web()))
	mux.HandleFunc("GET /api/scenarios", s.scenarios)
	mux.HandleFunc("POST /api/results", s.results)

	log.Printf("Heurystyka: http://localhost%s", addr)
	log.Fatal(http.ListenAndServe(addr, mux))
}

func (s *server) scenarios(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, game.Scenarios)
}

func (s *server) results(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Answers []game.Answer `json:"answers"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10)
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "nieprawidłowe dane"})
		return
	}
	p := game.Compute(game.Scenarios, req.Answers)
	if err := s.save(req.Answers, p); err != nil {
		log.Printf("save: %v", err) // the player still gets their profile
	}
	writeJSON(w, http.StatusOK, p)
}

// save appends one anonymous result per line to data/results.jsonl.
func (s *server) save(answers []game.Answer, p game.Profile) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if err := os.MkdirAll(s.dataDir, 0o755); err != nil {
		return err
	}
	f, err := os.OpenFile(filepath.Join(s.dataDir, "results.jsonl"), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		return err
	}
	defer f.Close()
	return json.NewEncoder(f).Encode(map[string]any{
		"time": time.Now().UTC(), "answers": answers, "profile": p,
	})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func envOr(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
