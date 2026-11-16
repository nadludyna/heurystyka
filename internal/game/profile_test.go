package game

import (
	"encoding/json"
	"math"
	"strings"
	"testing"
)

func near(a, b float64) bool { return math.Abs(a-b) < 1e-9 }

func TestReflectivePlayer(t *testing.T) {
	p := Compute(Scenarios, []Answer{
		{"crt1", "5"}, {"crt2", "5"}, {"crt3", "47"},
		{"anc1", "300"}, {"anc2", "300"},
		{"frm1", "sure"}, {"frm2", "sure"},
		{"gam1", "yes"}, {"gam2", "yes"}, {"gam3", "yes"},
	})
	if !near(p.Reflection, 1) || p.IntuitiveErrors != 0 {
		t.Errorf("reflection = %v, intuitive = %d", p.Reflection, p.IntuitiveErrors)
	}
	if !near(p.Anchoring, 0) || !near(p.Framing, 0) {
		t.Errorf("anchoring = %v, framing = %v, want 0, 0", p.Anchoring, p.Framing)
	}
	if !near(p.LossAversion, 1.2) {
		t.Errorf("lossAversion = %v, want 1.2", p.LossAversion)
	}
	if p.Answered != 10 {
		t.Errorf("answered = %d, want 10", p.Answered)
	}
}

func TestIntuitivePlayer(t *testing.T) {
	p := Compute(Scenarios, []Answer{
		{"crt1", "10"}, {"crt2", "100"}, {"crt3", "24"},
		{"anc1", "900"}, // fully anchored: pull 1
		{"anc2", "170"}, // halfway to the low anchor: pull 0.5
		{"frm1", "sure"}, {"frm2", "risky"},
		{"gam1", "no"}, {"gam2", "yes"}, {"gam3", "yes"},
		{"unknown", "1"}, {"crt1", "abc"},
	})
	if !near(p.Reflection, 0) || p.IntuitiveErrors != 3 {
		t.Errorf("reflection = %v, intuitive = %d", p.Reflection, p.IntuitiveErrors)
	}
	if !near(p.Anchoring, 0.75) {
		t.Errorf("anchoring = %v, want 0.75", p.Anchoring)
	}
	if !near(p.Framing, 1) || !near(p.LossAversion, 2) {
		t.Errorf("framing = %v, lossAversion = %v, want 1, 2", p.Framing, p.LossAversion)
	}
}

func TestAnswerKeyNotSentToClient(t *testing.T) {
	b, err := json.Marshal(Scenarios)
	if err != nil {
		t.Fatal(err)
	}
	for _, field := range []string{"Correct", "correct", "Intuitive", "Reference", "Pair", "Win"} {
		if strings.Contains(string(b), `"`+field+`"`) {
			t.Errorf("answer key field %q leaked into JSON", field)
		}
	}
}
