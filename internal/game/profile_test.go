package game

import (
	"math"
	"strings"
	"testing"
)

func near(a, b float64) bool { return math.Abs(a-b) < 1e-9 }

func is(t *testing.T, name string, got *float64, want float64) {
	t.Helper()
	if got == nil {
		t.Errorf("%s = nil, want %v", name, want)
	} else if !near(*got, want) {
		t.Errorf("%s = %v, want %v", name, *got, want)
	}
}

// fixed: dywan high (900), kon low (40), pierscien control.
var fixed = StepsFor(map[string]string{"dywan": VariantHigh, "kon": VariantLow, "pierscien": VariantControl})

func TestReflectivePlayer(t *testing.T) {
	p := Compute(fixed, []Answer{
		{"kowal", "5"}, {"podkowy", "5"}, {"mech", "47"}, {"wyscig", "2"}, {"owce", "8"}, {"dol", "0"},
		{"beczka", "4"}, {"kolejka", "29"}, {"swinia", "20"}, {"zboze", "behind"},
		{"dywan", "300"}, {"kon", "300"}, {"pierscien", "250"},
		{"zaraza", "sure"}, {"glod", "sure"}, {"dar", "sure"}, {"podatek", "sure"},
		{"karawany", "drop"}, {"statek", "drop"}, {"teatr", "drop"},
	})
	is(t, "reflection", p.Reflection, 1)
	is(t, "framing", p.Framing, 0)
	is(t, "sunkCost", p.SunkCost, 0)
	if p.IntuitiveErrors != 0 || p.Answered != len(Scenarios) {
		t.Errorf("intuitive = %d, answered = %d", p.IntuitiveErrors, p.Answered)
	}
}

func TestIntuitivePlayer(t *testing.T) {
	p := Compute(fixed, []Answer{
		{"kowal", "10"}, {"podkowy", "100"}, {"mech", "24"}, {"wyscig", "2"},
		{"zaraza", "sure"}, {"glod", "risky"}, {"dar", "sure"}, {"podatek", "sure"},
		{"karawany", "keep"}, {"statek", "keep"}, {"teatr", "drop"},
		{"unknown", "1"}, {"kowal", "5"}, // unknown id and repeated id are skipped
	})
	is(t, "reflection", p.Reflection, 0.25)
	if p.IntuitiveErrors != 3 {
		t.Errorf("intuitive = %d, want 3", p.IntuitiveErrors)
	}
	is(t, "framing", p.Framing, 0.5)
	is(t, "sunkCost", p.SunkCost, 2.0/3)
	if p.Answered != 11 {
		t.Errorf("answered = %d, want 11", p.Answered)
	}
}

func TestARiddleWithOptionsIsScoredByItsOption(t *testing.T) {
	cases := map[string][2]bool{"behind": {true, false}, "ahead": {false, true}, "even": {false, false}}
	for v, want := range cases {
		items := Review(fixed, []Answer{{"zboze", v}})
		if len(items) != 1 || items[0].Right != want[0] || items[0].First != want[1] || items[0].Answer != "Jestem na minusie" || items[0].Said == "" {
			t.Errorf("%s: %+v", v, items)
		}
	}
	if items := Review(fixed, []Answer{{"zboze", "7000"}}); len(items) != 0 {
		t.Errorf("a number for a riddle with options was taken: %+v", items)
	}
}

func TestNoAnswersGiveNoShares(t *testing.T) {
	p := Compute(fixed, nil)
	if p.Reflection != nil || p.Framing != nil || p.SunkCost != nil || p.Answered != 0 {
		t.Errorf("shares without answers: %+v", p)
	}
}

func TestReviewShowsTheKeyAndTheNumberHeard(t *testing.T) {
	r := Review(fixed, []Answer{{"podatek", "risky"}, {"kowal", " 10 "}, {"dywan", "500"}, {"pierscien", "250"}, {"mech", "abc"}})
	if len(r) != 4 {
		t.Fatalf("review = %+v", r)
	}
	byID := map[string]Item{}
	for _, it := range r {
		byID[it.ID] = it
	}
	k := byID["kowal"]
	if k.Value != "10" || k.Right || *k.Correct != 5 || *k.Intuitive != 10 || k.Why == "" || k.Unit != "monet" {
		t.Errorf("kowal = %+v", k)
	}
	if k.Said != "10 monet" || k.Answer != "5 monet" || !k.First {
		t.Errorf("kowal in words = %q, %q, first %v", k.Said, k.Answer, k.First)
	}
	d := byID["dywan"]
	if d.Anchor == nil || *d.Anchor != 900 || d.Said != "500 monet" || d.Question != "900" {
		t.Errorf("dywan = %+v", d)
	}
	if byID["pierscien"].Anchor != nil {
		t.Error("the control item has no number in the question")
	}
	if p := byID["podatek"]; p.Label != "50% szans, że oddasz 1000, i 50%, że nic" || p.Pair != "money" || p.Frame != "loss" {
		t.Errorf("podatek = %+v", p)
	}
	if !strings.Contains(d.Text, "900") || k.Text == "" || k.Ask == "" {
		t.Errorf("the way back shows each stop as the player saw it: %q, %q, %q", d.Text, k.Text, k.Ask)
	}
	if byID["podatek"].Study == "" {
		t.Error("a pair comes with what its experiment found")
	}
	if r[0].ID != "kowal" {
		t.Errorf("review follows the order of the steps, got %s first", r[0].ID)
	}
}

func TestEveryAnswerKeyExplainsItself(t *testing.T) {
	for _, s := range Scenarios {
		switch {
		case (s.Kind == KindCRT || s.Kind == KindSunk) && s.Why == "":
			t.Errorf("%s: no explanation", s.ID)
		case s.Kind == KindFrame && (PairNotes[s.Pair] == "" || PairTitles[s.Pair] == "" || PairStudies[s.Pair] == ""):
			t.Errorf("%s: pair %q has no name, note or study", s.ID, s.Pair)
		}
	}
}

func TestNonFiniteNumbersAreRejected(t *testing.T) {
	for _, v := range []string{"NaN", "Inf", "-Infinity", "1e999", "abc", ""} {
		if _, ok := ParseNumber(v); ok {
			t.Errorf("ParseNumber(%q) accepted", v)
		}
	}
	for v, want := range map[string]float64{"1 000": 1000, "0,05": 0.05, " 47 ": 47} {
		if n, ok := ParseNumber(v); !ok || n != want {
			t.Errorf("ParseNumber(%q) = %v, %v", v, n, ok)
		}
	}
	p := Compute(fixed, []Answer{{"dywan", "NaN"}, {"kowal", "Inf"}})
	if p.Reflection != nil || p.Answered != 0 {
		t.Errorf("non-finite answers were counted: %+v", p)
	}
}
