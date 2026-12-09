package main

// Heurystyka updates itself, the way ТЯГА does. When the game's window opens,
// and again whenever the player asks on the start screen, the program asks
// GitHub for its latest release; a newer one is downloaded in the background
// into heurystyka-data/update, checked against the SHA-256 GitHub lists for the
// file, and unpacked there. The page follows the check and then offers to
// restart into the new version; if the player doesn't, it goes in at the next
// start. A game served to a group (-serve) and a build without a version
// (go run) never update.

import (
	"archive/tar"
	"archive/zip"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

// latestRelease is GitHub's answer about the game's latest release (a variable for the tests).
var latestRelease = "https://api.github.com/repos/nadludyna/heurystyka/releases/latest"

// updater keeps the program at exe up to date through the folder dir.
type updater struct {
	exe string // this program's file as it was at start: once moved aside, os.Executable would name the moved one
	dir string

	mu    sync.Mutex
	tag   string // a newer version is unpacked and waiting
	state string // the last check: "checking", "ready", "latest", "failed"; "" before the first
}

// newUpdater is the updater for this program, its files in data/update; nil
// when it can't tell where the program is.
func newUpdater(data string) *updater {
	exe, err := os.Executable()
	if err == nil {
		exe, err = filepath.EvalSymlinks(exe)
	}
	if err != nil {
		log.Printf("aktualizacja: nie wiem, gdzie jest program: %v", err)
		return nil
	}
	return &updater{exe: exe, dir: filepath.Join(data, "update")}
}

func programName() string {
	if runtime.GOOS == "windows" {
		return "heurystyka.exe"
	}
	return "heurystyka"
}

func (u *updater) staged() string  { return filepath.Join(u.dir, programName()) }
func (u *updater) tagFile() string { return filepath.Join(u.dir, "version") }

// old is where the replaced program goes: a running program can be renamed on
// Windows, not deleted. It's deleted at the next start.
func (u *updater) old() string { return filepath.Join(u.dir, "old-"+programName()) }

// ready is the version waiting for a restart, "" if none.
func (u *updater) ready() string {
	if u == nil {
		return ""
	}
	u.mu.Lock()
	defer u.mu.Unlock()
	return u.tag
}

func (u *updater) set(tag string) {
	u.mu.Lock()
	u.tag = tag
	u.mu.Unlock()
}

// status is how the last check went, "" if there's no updater or no check yet.
func (u *updater) status() string {
	if u == nil {
		return ""
	}
	u.mu.Lock()
	defer u.mu.Unlock()
	return u.state
}

// look checks for a new version in the background, unless a check is running.
func (u *updater) look() {
	u.mu.Lock()
	if u.state == "checking" {
		u.mu.Unlock()
		return
	}
	u.state = "checking"
	u.mu.Unlock()
	go func() {
		err := u.check()
		state := "latest"
		switch {
		case err != nil:
			log.Printf("aktualizacja: %v", err)
			state = "failed"
		case u.ready() != "":
			state = "ready"
		}
		u.mu.Lock()
		u.state = state
		u.mu.Unlock()
	}()
}

// semver reads "v2.1.0" as {2, 1, 0}.
func semver(v string) ([3]int, bool) {
	var n [3]int
	p := strings.Split(strings.TrimPrefix(v, "v"), ".")
	if len(p) != 3 {
		return n, false
	}
	for i, s := range p {
		x, err := strconv.Atoi(s)
		if err != nil || x < 0 {
			return n, false
		}
		n[i] = x
	}
	return n, true
}

// newer: version a is a later release than b. A version that isn't one (dev)
// is never newer, and nothing is newer than it.
func newer(a, b string) bool {
	x, ok1 := semver(a)
	y, ok2 := semver(b)
	if !ok1 || !ok2 {
		return false
	}
	for i := range x {
		if x[i] != y[i] {
			return x[i] > y[i]
		}
	}
	return false
}

// releaseArchive is the release file for this system, as scripts/release.sh names it.
func releaseArchive(tag string) string {
	ext := ".tar.gz"
	if runtime.GOOS == "windows" {
		ext = ".zip"
	}
	return "heurystyka-" + tag + "-" + runtime.GOOS + "-" + runtime.GOARCH + ext
}

// check downloads the latest release if it's newer than this version and than
// what's waiting.
func (u *updater) check() error {
	req, _ := http.NewRequest("GET", latestRelease, nil)
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "Heurystyka (github.com/nadludyna/heurystyka)")
	c := http.Client{Timeout: 15 * time.Second}
	resp, err := c.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("GitHub odpowiada %s", resp.Status)
	}
	var rel struct {
		Tag    string `json:"tag_name"`
		Assets []struct {
			Name   string `json:"name"`
			URL    string `json:"browser_download_url"`
			Digest string `json:"digest"` // "sha256:<hex>"
		} `json:"assets"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&rel); err != nil {
		return err
	}
	if !newer(rel.Tag, version) || (u.ready() != "" && !newer(rel.Tag, u.ready())) {
		return nil
	}
	name := releaseArchive(rel.Tag)
	for _, a := range rel.Assets {
		if a.Name != name {
			continue
		}
		sum, ok := strings.CutPrefix(a.Digest, "sha256:")
		if !ok || len(sum) != 64 {
			return errors.New(name + " nie ma sumy kontrolnej na GitHubie")
		}
		if err := u.stage(a.URL, sum, rel.Tag); err != nil {
			return err
		}
		u.set(rel.Tag)
		log.Printf("aktualizacja: Heurystyka %s czeka, wejdzie przy następnym uruchomieniu", rel.Tag)
		return nil
	}
	return errors.New("wydanie " + rel.Tag + " nie ma pliku " + name)
}

// stage downloads the archive, checks it and unpacks its program into the update folder.
func (u *updater) stage(url, sum, tag string) error {
	if err := os.MkdirAll(u.dir, 0o755); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(u.dir, "download-*.part")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	c := http.Client{Timeout: 5 * time.Minute}
	resp, err := c.Get(url)
	if err != nil {
		tmp.Close()
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		tmp.Close()
		return fmt.Errorf("serwer odpowiada %s", resp.Status)
	}
	hash := sha256.New()
	_, err = io.Copy(io.MultiWriter(tmp, hash), resp.Body)
	tmp.Close()
	if err != nil {
		return err
	}
	if !strings.EqualFold(hex.EncodeToString(hash.Sum(nil)), sum) {
		return errors.New("pobrany plik jest uszkodzony albo nie jest tym opublikowanym (suma kontrolna się nie zgadza)")
	}
	part := u.staged() + ".part"
	defer os.Remove(part)
	if err := unpackProgram(tmp.Name(), part); err != nil {
		return err
	}
	os.Remove(u.tagFile()) // never a version file next to another version's program
	if err := os.Rename(part, u.staged()); err != nil {
		return err
	}
	return os.WriteFile(u.tagFile(), []byte(tag), 0o644)
}

// unpackProgram writes the program (wherever it is in the .zip or .tar.gz) to dst.
func unpackProgram(archive, dst string) error {
	name := programName()
	if strings.HasSuffix(releaseArchive("v"), ".zip") {
		zr, err := zip.OpenReader(archive)
		if err != nil {
			return err
		}
		defer zr.Close()
		for _, f := range zr.File {
			if path.Base(f.Name) == name && !f.FileInfo().IsDir() {
				r, err := f.Open()
				if err != nil {
					return err
				}
				defer r.Close()
				return writeProgram(r, dst)
			}
		}
		return errors.New("w archiwum nie ma " + name)
	}
	f, err := os.Open(archive)
	if err != nil {
		return err
	}
	defer f.Close()
	gz, err := gzip.NewReader(f)
	if err != nil {
		return err
	}
	tr := tar.NewReader(gz)
	for {
		h, err := tr.Next()
		if err == io.EOF {
			return errors.New("w archiwum nie ma " + name)
		}
		if err != nil {
			return err
		}
		if h.Typeflag == tar.TypeReg && path.Base(h.Name) == name {
			return writeProgram(tr, dst)
		}
	}
}

func writeProgram(r io.Reader, dst string) error {
	f, err := os.OpenFile(dst, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o755)
	if err != nil {
		return err
	}
	if _, err := io.Copy(f, r); err != nil {
		f.Close()
		return err
	}
	return f.Close()
}

func exists(p string) bool {
	_, err := os.Stat(p)
	return err == nil
}

// waiting is the version unpacked in the update folder, if it's newer than
// this one. An older or broken one (a newer game was put in place by hand) is
// cleared away.
func (u *updater) waiting() string {
	b, err := os.ReadFile(u.tagFile())
	tag := strings.TrimSpace(string(b))
	if err == nil && newer(tag, version) && exists(u.staged()) {
		return tag
	}
	if err == nil || exists(u.staged()) {
		os.Remove(u.tagFile())
		os.Remove(u.staged())
	}
	return ""
}

// apply puts the waiting version in place of this program and says whether it
// did: then the caller starts the new one. At start, before the window opens.
func (u *updater) apply() bool {
	os.Remove(u.old())
	tag := u.waiting()
	if tag == "" {
		return false
	}
	if err := os.Rename(u.exe, u.old()); err != nil {
		log.Printf("aktualizacja: nie da się odsunąć wersji %s: %v", version, err)
		return false
	}
	if err := os.Rename(u.staged(), u.exe); err != nil {
		os.Rename(u.old(), u.exe)
		log.Printf("aktualizacja: nie da się wstawić wersji %s: %v", tag, err)
		return false
	}
	os.Remove(u.tagFile())
	u.set("")
	log.Printf("aktualizacja: Heurystyka %s na miejscu", tag)
	return true
}

// start starts this program anew (the new version, after apply) with the same
// arguments; with after, it first waits for this one to quit.
func (u *updater) start(after bool) error {
	args := os.Args[1:]
	if after {
		args = append([]string{"-after", strconv.Itoa(os.Getpid())}, args...)
	}
	return exec.Command(u.exe, args...).Start()
}

// restart is the start screen's "Zaktualizuj teraz": the new version goes in
// place and starts once this one has quit; the caller then ends the game.
func (u *updater) restart() error {
	if u.ready() == "" {
		return errors.New("żadna nowa wersja nie czeka")
	}
	if !u.apply() && u.waiting() != "" {
		return errors.New("nie da się wstawić nowej wersji")
	}
	return u.start(true)
}

// waitGone waits until process pid has quit (10 s at most): the restarted game
// needs the old one's window, and its browser profile or single instance.
func waitGone(pid int) {
	p, err := os.FindProcess(pid)
	if err != nil {
		return
	}
	end := time.Now().Add(10 * time.Second)
	if runtime.GOOS == "windows" {
		done := make(chan struct{})
		go func() { p.Wait(); close(done) }()
		select {
		case <-done:
		case <-time.After(time.Until(end)):
		}
		return
	}
	for time.Now().Before(end) && p.Signal(syscall.Signal(0)) == nil {
		time.Sleep(50 * time.Millisecond)
	}
}
