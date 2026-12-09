package main

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"testing"
	"testing/fstest"
	"time"
)

func TestNewer(t *testing.T) {
	for _, c := range []struct {
		a, b string
		want bool
	}{
		{"v2.1.1", "v2.1.0", true},
		{"v2.10.0", "v2.9.9", true},
		{"v3.0.0", "v2.99.99", true},
		{"v2.1.0", "v2.1.0", false},
		{"v2.0.9", "v2.1.0", false},
		{"v2.1.1", "dev", false},
		{"dev", "v2.1.0", false},
		{"v2.1", "v2.0.0", false},
		{"v2.1.x", "v2.0.0", false},
	} {
		if got := newer(c.a, c.b); got != c.want {
			t.Errorf("newer(%q, %q) = %v, want %v", c.a, c.b, got, c.want)
		}
	}
}

// packProgram makes a release archive as scripts/release.sh does: a folder
// with the program, its licence and README inside.
func packProgram(body string) []byte {
	var b bytes.Buffer
	folder := strings.TrimSuffix(strings.TrimSuffix(releaseArchive("v9.9.9"), ".zip"), ".tar.gz") + "/"
	files := []struct{ name, body string }{{"LICENSE", "MIT"}, {programName(), body}, {"README.md", "#"}}
	if strings.HasSuffix(releaseArchive("v"), ".zip") {
		zw := zip.NewWriter(&b)
		for _, f := range files {
			w, _ := zw.Create(folder + f.name)
			w.Write([]byte(f.body))
		}
		zw.Close()
		return b.Bytes()
	}
	gz := gzip.NewWriter(&b)
	tw := tar.NewWriter(gz)
	tw.WriteHeader(&tar.Header{Name: folder, Typeflag: tar.TypeDir, Mode: 0o755})
	for _, f := range files {
		tw.WriteHeader(&tar.Header{Name: folder + f.name, Typeflag: tar.TypeReg, Mode: 0o755, Size: int64(len(f.body))})
		tw.Write([]byte(f.body))
	}
	tw.Close()
	gz.Close()
	return b.Bytes()
}

// fakeRelease is GitHub's API and download for one release; digest "" is the archive's own.
func fakeRelease(t *testing.T, tag string, archive []byte, digest string) {
	if digest == "" {
		h := sha256.Sum256(archive)
		digest = "sha256:" + hex.EncodeToString(h[:])
	}
	var srv *httptest.Server
	srv = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/latest":
			json.NewEncoder(w).Encode(map[string]any{"tag_name": tag, "assets": []map[string]string{
				{"name": "heurystyka-" + tag + "-other-arch.zip", "browser_download_url": srv.URL + "/other", "digest": digest},
				{"name": releaseArchive(tag), "browser_download_url": srv.URL + "/file", "digest": digest},
				{"name": "SHA256SUMS.txt", "browser_download_url": srv.URL + "/sums", "digest": digest},
			}})
		case "/file":
			w.Write(archive)
		default:
			http.NotFound(w, r)
		}
	}))
	t.Cleanup(srv.Close)
	old := latestRelease
	latestRelease = srv.URL + "/latest"
	t.Cleanup(func() { latestRelease = old })
}

// updateSandbox: this program is v2.1.0, its file and its heurystyka-data are in a temp folder.
func updateSandbox(t *testing.T, program string) *updater {
	dir := t.TempDir()
	exe := filepath.Join(dir, programName())
	os.WriteFile(exe, []byte(program), 0o755)
	old := version
	version = "v2.1.0"
	t.Cleanup(func() { version = old })
	return &updater{exe: exe, dir: filepath.Join(dir, "heurystyka-data", "update")}
}

func TestANewVersionGoesInAtTheNextStart(t *testing.T) {
	u := updateSandbox(t, "old")
	fakeRelease(t, "v2.2.0", packProgram("new"), "")
	if err := u.check(); err != nil {
		t.Fatal(err)
	}
	if u.ready() != "v2.2.0" {
		t.Fatalf("the start screen offers %q, want v2.2.0", u.ready())
	}
	if !u.apply() {
		t.Fatal("not applied")
	}
	if b, _ := os.ReadFile(u.exe); string(b) != "new" {
		t.Errorf("the program is %q after the update, want the new one", b)
	}
	if u.ready() != "" || exists(u.staged()) || exists(u.tagFile()) {
		t.Error("the update is still waiting after it went in")
	}
	if b, _ := os.ReadFile(u.old()); string(b) != "old" {
		t.Errorf("the replaced program is %q, want it kept aside until the next start", b)
	}
	if u.apply() || exists(u.old()) {
		t.Error("the next start applied something again, or left the old program")
	}
}

func TestOnlyThePublishedNewerFileGoesIn(t *testing.T) {
	u := updateSandbox(t, "old")
	fakeRelease(t, "v2.2.0", packProgram("evil"), "sha256:"+strings.Repeat("0", 64))
	if err := u.check(); err == nil || !strings.Contains(err.Error(), "suma kontrolna") {
		t.Errorf("a wrong checksum: %v", err)
	}
	if u.ready() != "" || u.apply() {
		t.Error("a file with the wrong checksum was offered or applied")
	}
	fakeRelease(t, "v2.1.0", packProgram("same"), "")
	if err := u.check(); err != nil || u.ready() != "" || exists(u.staged()) {
		t.Errorf("the same version was downloaded (%v)", err)
	}
	os.MkdirAll(u.dir, 0o755)
	os.WriteFile(u.staged(), []byte("older"), 0o755)
	os.WriteFile(u.tagFile(), []byte("v2.0.9"), 0o644)
	if u.apply() || exists(u.staged()) {
		t.Error("an older version went in, or was left waiting")
	}
	if b, _ := os.ReadFile(u.exe); string(b) != "old" {
		t.Errorf("the program is %q, want it untouched", b)
	}
}

// "Zaktualizuj teraz" on the start screen: the new version goes in place and
// starts, told to wait for this one, and this game ends.
func TestTheStartScreenRestartsIntoTheNewVersion(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("the new program here is a shell script")
	}
	u := updateSandbox(t, "old")
	ran := filepath.Join(t.TempDir(), "ran")
	fakeRelease(t, "v2.2.0", packProgram("#!/bin/sh\necho \"$@\" > "+ran+"\n"), "")
	if err := u.check(); err != nil {
		t.Fatal(err)
	}
	st, err := openStore(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	quit := make(chan struct{})
	ts := httptest.NewServer(newServer(st, fstest.MapFS{}, quit, u))
	t.Cleanup(ts.Close)

	var info struct{ Update string }
	getJSON(t, ts.URL+"/api/info", &info)
	if info.Update != "v2.2.0" {
		t.Fatalf("/api/info offers %q, want v2.2.0", info.Update)
	}
	if res := post(t, ts.URL+"/api/update", ""); res.StatusCode != http.StatusNoContent {
		t.Fatalf("POST /api/update: %s", res.Status)
	}
	select {
	case <-quit:
	case <-time.After(time.Second):
		t.Fatal("the old game went on")
	}
	var args []byte
	for end := time.Now().Add(5 * time.Second); time.Now().Before(end); time.Sleep(20 * time.Millisecond) {
		if args, _ = os.ReadFile(ran); len(args) > 0 {
			break
		}
	}
	if !strings.HasPrefix(string(args), "-after "+strconv.Itoa(os.Getpid())) {
		t.Errorf("the new version started with %q, want it to wait for this one", args)
	}
}

// The real release: an older game finds it, its checksum matches and what's
// unpacked runs. Off by default (needs the internet): HEURYSTYKA_LIVE=1 go test -run Live ./cmd/heurystyka
func TestLiveUpdate(t *testing.T) {
	if os.Getenv("HEURYSTYKA_LIVE") == "" {
		t.Skip("set HEURYSTYKA_LIVE=1 to ask the real GitHub")
	}
	u := updateSandbox(t, "old")
	version = "v0.0.1"
	if err := u.check(); err != nil {
		t.Fatal(err)
	}
	if !newer(u.ready(), "v2.0.0") {
		t.Fatalf("found %q, want the latest release", u.ready())
	}
	if out, err := exec.Command(u.staged(), "-version").Output(); err == nil {
		t.Logf("the new program says %q", out)
	} else if !strings.Contains(err.Error(), "exit status 2") {
		t.Errorf("the new program doesn't run: %v", err)
	}
}

// The page asks for a new version whenever the player wants: the check runs
// in the background, /api/info says it is running, and once the new version
// is downloaded the page is offered it without a new start.
func TestThePageCanAskForANewVersionAndIsToldWhenItIsReady(t *testing.T) {
	u := updateSandbox(t, "old")
	fakeRelease(t, "v2.2.0", packProgram("new"), "")
	st, err := openStore(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	ts := httptest.NewServer(newServer(st, fstest.MapFS{}, make(chan struct{}), u))
	t.Cleanup(ts.Close)

	var info struct{ Update, Check string }
	getJSON(t, ts.URL+"/api/info", &info)
	if info.Update != "" || info.Check != "" {
		t.Fatalf("before any check /api/info says %+v", info)
	}
	if res := post(t, ts.URL+"/api/update", ""); res.StatusCode != http.StatusAccepted {
		t.Fatalf("POST /api/update with nothing waiting: %s, want a check to start", res.Status)
	}
	for end := time.Now().Add(5 * time.Second); time.Now().Before(end) && info.Update == ""; time.Sleep(20 * time.Millisecond) {
		getJSON(t, ts.URL+"/api/info", &info)
	}
	if info.Update != "v2.2.0" || info.Check != "ready" {
		t.Fatalf("after the check /api/info says %+v, want v2.2.0 ready", info)
	}

	version = "v2.2.0"
	u.set("")
	post(t, ts.URL+"/api/update", "")
	for end := time.Now().Add(5 * time.Second); time.Now().Before(end) && info.Check != "latest"; time.Sleep(20 * time.Millisecond) {
		getJSON(t, ts.URL+"/api/info", &info)
	}
	if info.Check != "latest" || info.Update != "" {
		t.Errorf("with the newest version /api/info says %+v, want latest", info)
	}
}
