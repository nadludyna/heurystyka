// Command heurystyka serves the game and stores results.
package main

import (
	"bufio"
	"crypto/rand"
	"encoding/binary"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"sync"
	"time"

	heurystyka "github.com/nadludyna/heurystyka"
	"github.com/nadludyna/heurystyka/internal/game"
)

// version is set at release build time: -ldflags "-X main.version=v1.0.0".
var version = "dev"

func main() {
	serve := flag.Bool("serve", false, "tylko serwer HTTP (ADDR, domyślnie :8080), żeby grać z innych komputerów w sieci")
	after := flag.Int("after", 0, "najpierw poczekaj, aż ten proces się zakończy (gra uruchamia się ponownie po aktualizacji)")
	showVersion := flag.Bool("version", false, "wypisz wersję i zakończ")
	flag.Parse()
	if *showVersion {
		fmt.Println("Heurystyka", version)
		return
	}

	dir := dataDir()
	if err := os.MkdirAll(dir, 0o755); err != nil {
		log.Fatal(err)
	}
	logTo(dir)
	st, err := openStore(dir)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("Heurystyka %s, dane w %s (zapisanych gier: %d)", version, dir, len(st.snapshot()))
	if *serve {
		log.Fatal(serveHTTP(newServer(st, heurystyka.Web(), nil, nil)))
	}
	if *after != 0 {
		waitGone(*after)
	}
	var upd *updater
	if _, release := semver(version); release {
		upd = newUpdater(dir)
	}
	if upd != nil {
		if upd.apply() && upd.start(false) == nil {
			return
		}
		upd.look()
	}
	quit := make(chan struct{})
	if err := runWindow(newServer(st, heurystyka.Web(), quit, upd), dir, quit); err != nil {
		log.Fatal(err)
	}
}

// dataDir is where the results, the log and the window's browser files go:
// DATA_DIR if set, else a heurystyka-data folder next to the program, so the
// game is portable and its results are easy to find. Under "go run" the
// program lives in a temporary folder, so the folder is made in the current
// one instead.
func dataDir() string {
	if d := os.Getenv("DATA_DIR"); d != "" {
		return d
	}
	const name = "heurystyka-data"
	exe, err := os.Executable()
	if err == nil {
		exe, err = filepath.EvalSymlinks(exe)
	}
	if err != nil || strings.Contains(exe, string(filepath.Separator)+"go-build") {
		return name
	}
	return filepath.Join(filepath.Dir(exe), name)
}

// logTo writes the log to heurystyka.log in dir as well as to the console:
// the Windows program has no console. A log over 1 MB starts over.
func logTo(dir string) {
	path := filepath.Join(dir, "heurystyka.log")
	if fi, err := os.Stat(path); err == nil && fi.Size() > 1<<20 {
		os.Remove(path)
	}
	f, err := os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		return
	}
	// The file goes first: io.MultiWriter stops at the first writer that
	// fails, and a program without a console fails to write to it.
	log.SetOutput(io.MultiWriter(f, os.Stderr))
}

// serveHTTP serves the game on ADDR (by default :8080, or any free port if
// that one is taken), so it can be played from other computers on the
// network, and opens it in the browser unless NO_BROWSER is set.
func serveHTTP(h http.Handler) error {
	ln, err := listen()
	if err != nil {
		return err
	}
	url := "http://localhost:" + portOf(ln.Addr())
	log.Printf("Gra działa pod %s. Inni gracze w tej sieci: adres tego komputera i port %s.", url, portOf(ln.Addr()))
	log.Print("Naciśnij Ctrl+C, żeby wyłączyć serwer.")
	if os.Getenv("NO_BROWSER") == "" {
		openBrowser(url)
	}
	return http.Serve(ln, h)
}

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

// openBrowser shows url in the default browser.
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

type server struct {
	store  *store
	quit   chan struct{} // closed when the player ends the game; nil when the game is a server for a group
	once   sync.Once
	update *updater // nil when the game doesn't update itself
}

// newServer serves the game. With a quit channel the page gets a button that
// ends the game, which closes the channel, and with an updater also one that
// restarts the game into its new version; without them (heurystyka -serve)
// nobody on the network can stop or replace it from a page.
func newServer(st *store, web fs.FS, quit chan struct{}, upd *updater) http.Handler {
	s := &server{store: st, quit: quit, update: upd}
	mux := http.NewServeMux()
	mux.Handle("GET /", http.FileServerFS(web))
	mux.HandleFunc("GET /api/run", s.run)
	mux.HandleFunc("POST /api/results", s.results)
	mux.HandleFunc("GET /api/stats", s.stats)
	mux.HandleFunc("GET /api/info", s.info)
	if quit != nil {
		mux.HandleFunc("POST /api/quit", s.end)
		if upd != nil {
			mux.HandleFunc("POST /api/update", s.renew)
		}
	}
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
	Review  []game.Item  `json:"review"` // the answers with the answer key, in the order they were given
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

	p := game.Compute(run.Steps, req.Answers)
	if p.Answered == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "brak odpowiedzi"})
		return
	}
	rec := game.Record{Version: game.RecordVersion, Time: time.Now().UTC(), Seed: run.Seed,
		Variants: run.Variants(), Answers: req.Answers, Profile: p}
	if err := s.store.add(rec); err != nil {
		log.Printf("save: %v", err) // the player still gets their profile
	}
	writeJSON(w, http.StatusOK, resultsResponse{Profile: p, Review: game.Review(run.Steps, req.Answers)})
}

// info is what the page needs to know about the program: the version, how
// many games were played here so far, whether the page may end the game, the
// new version waiting for a restart, if any, and how the last check for one
// went.
func (s *server) info(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"version": version, "games": len(s.store.snapshot()),
		"quit": s.quit != nil, "update": s.update.ready(), "check": s.update.status()})
}

// end ends the game: the window closes and the program exits.
func (s *server) end(w http.ResponseWriter, _ *http.Request) {
	w.WriteHeader(http.StatusNoContent)
	s.once.Do(func() { close(s.quit) })
}

// renew puts the new version in place, starts it and ends this game; with
// no new version waiting, it looks for one.
func (s *server) renew(w http.ResponseWriter, r *http.Request) {
	if s.update.ready() == "" {
		s.update.look()
		w.WriteHeader(http.StatusAccepted)
		return
	}
	if err := s.update.restart(); err != nil {
		log.Printf("aktualizacja: %v", err)
		writeJSON(w, http.StatusConflict, map[string]string{"error": err.Error()})
		return
	}
	s.end(w, r)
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
