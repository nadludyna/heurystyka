package game

import (
	"math"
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

func conf(c float64) *float64 { return &c }

// fixed: dywan high (900), kon low (40), pierscien control.
var fixed = StepsFor(map[string]string{"dywan": VariantHigh, "kon": VariantLow, "pierscien": VariantControl})

func TestReflectivePlayer(t *testing.T) {
	p := Compute(fixed, []Answer{
		{"kowal", "5", conf(100)}, {"podkowy", "5", conf(100)}, {"mech", "47", conf(100)},
		{"wyscig", "2", conf(100)}, {"owce", "8", conf(100)}, {"dol", "0", conf(100)},
		{"dywan", "300", nil}, {"kon", "300", nil}, {"pierscien", "250", nil},
		{"zaraza", "sure", nil}, {"glod", "sure", nil},
		{"napad", "risky", nil}, {"powodz", "risky", nil},
		{"dar", "sure", nil}, {"podatek", "sure", nil},
		{"karczma", "yes", nil}, {"przewoznik", "yes", nil}, {"najemnik", "yes", nil},
		{"pogoda", "yes", nil}, {"brama", "yes", nil},
		{"karawany", "drop", nil}, {"statek", "drop", nil}, {"teatr", "drop", nil},
	}, nil)
	is(t, "reflection", p.Reflection, 1)
	is(t, "overconfidence", p.Overconfidence, 0)
	is(t, "anchoring", p.Anchoring, 0)
	is(t, "framing", p.Framing, 0)
	is(t, "lossAversion", p.LossAversion, 1.2)
	is(t, "sunkCost", p.SunkCost, 0)
	if p.IntuitiveErrors != 0 || p.LossAversionAbove || p.Answered != 23 {
		t.Errorf("intuitive = %d, above = %v, answered = %d", p.IntuitiveErrors, p.LossAversionAbove, p.Answered)
	}
}

func TestIntuitivePlayer(t *testing.T) {
	p := Compute(fixed, []Answer{
		{"kowal", "10", conf(100)}, {"podkowy", "100", conf(80)}, {"mech", "24", conf(60)},
		{"wyscig", "2", conf(100)},
		{"dywan", "900", nil}, // fully anchored: pull 1
		{"kon", "170", nil},   // halfway to the low anchor: pull 0.5
		{"zaraza", "sure", nil}, {"glod", "risky", nil},
		{"napad", "sure", nil}, {"powodz", "risky", nil},
		{"dar", "sure", nil}, {"podatek", "sure", nil},
		{"karczma", "no", nil}, {"przewoznik", "no", nil}, {"najemnik", "yes", nil}, {"brama", "yes", nil},
		{"karawany", "keep", nil}, {"statek", "keep", nil}, {"teatr", "drop", nil},
		{"unknown", "1", nil}, {"kowal", "5", nil}, // unknown id and repeated id are skipped
	}, nil)
	is(t, "reflection", p.Reflection, 0.25)
	if p.IntuitiveErrors != 3 {
		t.Errorf("intuitive = %d, want 3", p.IntuitiveErrors)
	}
	is(t, "overconfidence", p.Overconfidence, 0.85-0.25)
	is(t, "anchoring", p.Anchoring, 0.75)
	is(t, "framing", p.Framing, 2.0/3)
	is(t, "lossAversion", p.LossAversion, 2)
	is(t, "sunkCost", p.SunkCost, 2.0/3)
	if p.Answered != 19 {
		t.Errorf("answered = %d, want 19", p.Answered)
	}
}

func TestRejectingEveryBetIsStrongLossAversion(t *testing.T) {
	p := Compute(fixed, []Answer{
		{"karczma", "no", nil}, {"najemnik", "no", nil}, {"brama", "no", nil},
	}, nil)
	is(t, "lossAversion", p.LossAversion, 3)
	if !p.LossAversionAbove {
		t.Error("lossAversionAbove = false, want true")
	}
}

func TestNoAnswersGiveNoMetrics(t *testing.T) {
	p := Compute(fixed, nil, nil)
	if p.Reflection != nil || p.Anchoring != nil || p.Framing != nil || p.LossAversion != nil ||
		p.Overconfidence != nil || p.SunkCost != nil {
		t.Errorf("metrics without answers: %+v", p)
	}
}

func TestControlItemIsNotScoredAndRefsAreUsed(t *testing.T) {
	answers := []Answer{{"pierscien", "5000", nil}, {"dywan", "500", nil}}
	p := Compute(fixed, answers, nil)
	// dywan: (500-300)/(900-300) = 1/3; pierscien is the control item.
	is(t, "anchoring", p.Anchoring, 1.0/3)
	p = Compute(fixed, answers, map[string]float64{"dywan": 100})
	is(t, "anchoring calibrated", p.Anchoring, 0.5)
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
	p := Compute(fixed, []Answer{{"dywan", "NaN", nil}, {"kowal", "Inf", nil}}, nil)
	if p.Anchoring != nil || p.Reflection != nil || p.Answered != 0 {
		t.Errorf("non-finite answers were counted: %+v", p)
	}
}

func TestConfidenceOutOfRangeIsIgnored(t *testing.T) {
	p := Compute(fixed, []Answer{{"kowal", "5", conf(150)}}, nil)
	if p.Overconfidence != nil {
		t.Errorf("overconfidence = %v, want nil", *p.Overconfidence)
	}
}
