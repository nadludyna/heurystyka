// Command heurystyka serves the game and stores results.
package main

import (
	"bufio"
	"crypto/rand"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"slices"
	"sync"
	"time"

	heurystyka "github.com/nadludyna/heurystyka"
	"github.com/nadludyna/heurystyka/internal/game"
)

// version is set at release build time: -ldflags "-X main.version=v1.0.0".
var version = "dev"

func main() {
	st, err := openStore(envOr("DATA_DIR", "data"))
	if err != nil {
		log.Fatal(err)
	}
	ln, err := listen()
	if err != nil {
		log.Fatal(err)
	}
	url := "http://localhost:" + portOf(ln.Addr())
	log.Printf("Heurystyka %s: %s (zapisanych gier: %d)", version, url, len(st.snapshot()))
	log.Print("Zamknij to okno albo naciśnij Ctrl+C, żeby wyłączyć grę.")
	if os.Getenv("NO_BROWSER") == "" {
		openBrowser(url)
	}
	log.Fatal(http.Serve(ln, newServer(st, heurystyka.Web())))
}

// listen opens ADDR, by default :8080. If the default port is taken (for
// example by a second copy of the game), it falls back to any free port.
func listen() (net.Listener, error) {
	if addr := os.Getenv("ADDR"); addr != "" {
		return net.Listen("tcp", addr)
	}
	ln, err := net.Listen("tcp", ":8080")
	if err != nil {
		log.Printf("port 8080 jest zajęty, wybieram inny")
		return net.Listen("tcp", ":0")
	}
	return ln, nil
}

func portOf(a net.Addr) string {
	if t, ok := a.(*net.TCPAddr); ok {
		return fmt.Sprint(t.Port)
	}
	_, port, _ := net.SplitHostPort(a.String())
	return port
}

// openBrowser shows the game in the default browser, so a double-clicked
// program opens the game instead of just a console window.
func openBrowser(url string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	case "darwin":
		cmd = exec.Command("open", url)
	default:
		cmd = exec.Command("xdg-open", url)
	}
	if err := cmd.Start(); err != nil {
		log.Printf("otwórz grę w przeglądarce: %s", url)
		return
	}
	go cmd.Wait()
}

type server struct{ store *store }

func newServer(st *store, web fs.FS) http.Handler {
	s := &server{store: st}
	mux := http.NewServeMux()
	mux.Handle("GET /", http.FileServerFS(web))
	mux.HandleFunc("GET /api/run", s.run)
	mux.HandleFunc("POST /api/results", s.results)
	mux.HandleFunc("GET /api/stats", s.stats)
	return mux
}

// run starts a new game: a random seed and the steps it determines.
func (s *server) run(w http.ResponseWriter, _ *http.Request) {
	var b [8]byte
	rand.Read(b[:])
	writeJSON(w, http.StatusOK, game.NewRun(binary.LittleEndian.Uint64(b[:])))
}

type resultsResponse struct {
	Profile game.Profile `json:"profile"`
	Others  game.Average `json:"others"`
	Players int          `json:"players"` // games the averages are based on
}

func (s *server) results(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Seed    string        `json:"seed"`
		Answers []game.Answer `json:"answers"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10)
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "nieprawidłowe dane"})
		return
	}
	seed, err := game.ParseSeed(req.Seed)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	run := game.NewRun(seed)

	before := s.store.snapshot()
	p := game.Compute(run.Steps, req.Answers, game.References(before))
	if p.Answered == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "brak odpowiedzi"})
		return
	}
	others := game.Aggregate(before)
	rec := game.Record{Version: game.RecordVersion, Time: time.Now().UTC(), Seed: run.Seed,
		Variants: run.Variants(), Answers: req.Answers, Profile: p}
	if err := s.store.add(rec); err != nil {
		log.Printf("save: %v", err) // the player still gets their profile
	}
	writeJSON(w, http.StatusOK, resultsResponse{Profile: p, Others: others.Average, Players: others.Players})
}

func (s *server) stats(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, game.Aggregate(s.store.snapshot()))
}

// store keeps all finished games in memory and appends each new one to
// data/results.jsonl, one JSON object per line.
type store struct {
	mu      sync.Mutex
	path    string
	records []game.Record
}

func openStore(dir string) (*store, error) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}
	s := &store{path: filepath.Join(dir, "results.jsonl")}
	f, err := os.Open(s.path)
	if errors.Is(err, fs.ErrNotExist) {
		return s, nil
	}
	if err != nil {
		return nil, err
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	sc.Buffer(make([]byte, 0, 64<<10), 1<<20)
	skipped := 0
	for sc.Scan() {
		var r game.Record
		if json.Unmarshal(sc.Bytes(), &r) != nil || r.Version != game.RecordVersion {
			skipped++ // a broken line or an older format
			continue
		}
		s.records = append(s.records, r)
	}
	if skipped > 0 {
		log.Printf("pominięto %d wierszy w %s (stary format lub błąd)", skipped, s.path)
	}
	return s, sc.Err()
}

func (s *store) add(r game.Record) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	f, err := os.OpenFile(s.path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		return err
	}
	if err := json.NewEncoder(f).Encode(r); err != nil {
		f.Close()
		return err
	}
	if err := f.Close(); err != nil {
		return err
	}
	s.records = append(s.records, r)
	return nil
}

func (s *store) snapshot() []game.Record {
	s.mu.Lock()
	defer s.mu.Unlock()
	return slices.Clone(s.records)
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
