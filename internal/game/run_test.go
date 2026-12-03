package game

import (
	"encoding/json"
	"regexp"
	"slices"
	"strings"
	"testing"
)

func TestRunIsDeterministic(t *testing.T) {
	a, b := NewRun(42), NewRun(42)
	ja, _ := json.Marshal(a)
	jb, _ := json.Marshal(b)
	if string(ja) != string(jb) {
		t.Fatal("same seed gave different runs")
	}
	if !slices.Equal(ids(NewRun(1).Steps), ids(NewRun(1).Steps)) {
		t.Fatal("order not reproducible")
	}
}

func TestRunsDiffer(t *testing.T) {
	orders := map[string]bool{}
	for seed := range uint64(20) {
		orders[strings.Join(ids(NewRun(seed).Steps), ",")] = true
	}
	if len(orders) < 15 {
		t.Errorf("only %d different orders out of 20 seeds", len(orders))
	}
}

func TestRunContainsEveryScenarioOnce(t *testing.T) {
	for seed := range uint64(200) {
		r := NewRun(seed)
		got := ids(r.Steps)
		slices.Sort(got)
		var want []string
		for _, s := range Scenarios {
			want = append(want, s.ID)
		}
		slices.Sort(want)
		if !slices.Equal(got, want) {
			t.Fatalf("seed %d: steps %v", seed, got)
		}
		if !wellSpread(r.Steps) {
			t.Fatalf("seed %d: order not spread out", seed)
		}
	}
}

func TestEveryPlayerGetsEachAnchorVariantOnce(t *testing.T) {
	seen := map[string]map[string]bool{} // id -> variants seen across seeds
	for seed := range uint64(200) {
		r := NewRun(seed)
		count := map[string]int{}
		for _, st := range r.Steps {
			if st.Scenario.Kind != KindAnchor {
				continue
			}
			count[st.Variant]++
			if seen[st.ID] == nil {
				seen[st.ID] = map[string]bool{}
			}
			seen[st.ID][st.Variant] = true
			hasNumber := strings.Contains(st.Text, "czy mniej niż")
			if (st.Variant == VariantControl) == hasNumber {
				t.Fatalf("seed %d %s (%s): text %q", seed, st.ID, st.Variant, st.Text)
			}
		}
		if count[VariantHigh] != 1 || count[VariantLow] != 1 || count[VariantControl] != 1 {
			t.Fatalf("seed %d: variants %v", seed, count)
		}
	}
	for id, vs := range seen {
		if len(vs) != 3 {
			t.Errorf("%s never got some variant: %v", id, vs)
		}
	}
}

func TestPoolOrderIsSpreadOut(t *testing.T) {
	if !wellSpread(StepsFor(nil)) {
		t.Error("fallback order in Scenarios is not spread out")
	}
}

func TestAnswerKeyNotSentToClient(t *testing.T) {
	b, err := json.Marshal(NewRun(7))
	if err != nil {
		t.Fatal(err)
	}
	for _, field := range []string{"Kind", "kind", "Correct", "correct", "Intuitive", "Reference",
		"Pair", "Frame", "Why", "why", "Variant", "variant", "Anchor", "anchor", "Scenario"} {
		if strings.Contains(string(b), `"`+field+`"`) {
			t.Errorf("answer key field %q leaked into JSON", field)
		}
	}
	for _, s := range Scenarios {
		if strings.Contains(string(b), `"`+s.Kind+`"`) {
			t.Errorf("kind %q leaked into JSON", s.Kind)
		}
	}
}

func TestParseSeed(t *testing.T) {
	if n, err := ParseSeed("18446744073709551615"); err != nil || n != 1<<64-1 {
		t.Errorf("max seed: %v %v", n, err)
	}
	for _, s := range []string{"", "-1", "abc", "1.5"} {
		if _, err := ParseSeed(s); err == nil {
			t.Errorf("ParseSeed(%q) accepted", s)
		}
	}
}

func ids(steps []Step) []string {
	out := make([]string, len(steps))
	for i, s := range steps {
		out[i] = s.ID
	}
	return out
}

// The text names the choice on the buttons themselves: no button may say just
// "Opcja A", and the text must not repeat what the buttons say.
func TestOptionsCarryTheChoice(t *testing.T) {
	for _, s := range Scenarios {
		for _, o := range s.Options {
			if strings.HasPrefix(o.Label, "Opcja") {
				t.Errorf("%s: option %q says nothing about the choice", s.ID, o.Label)
			}
			if len(o.Label) > 8 && strings.Contains(s.Text, o.Label) {
				t.Errorf("%s: the text repeats option %q", s.ID, o.Label)
			}
		}
		if len(s.Options) == 0 && s.Unit == "" {
			t.Errorf("%s: a numeric item needs a unit", s.ID)
		}
	}
}

func TestEverySceneIsASituationAndThenAQuestion(t *testing.T) {
	for _, st := range NewRun(7).Steps {
		if !strings.HasSuffix(st.Ask, "?") {
			t.Errorf("%s: the question %q does not end with a question mark", st.ID, st.Ask)
		}
		if strings.HasSuffix(st.Text, "?") {
			t.Errorf("%s: the situation %q ends with a question", st.ID, st.Text)
		}
		if strings.Contains(st.Text, st.Ask) {
			t.Errorf("%s: the situation repeats the question", st.ID)
		}
	}
}

func TestEveryStopOpensWithTheRoadAndNoBridgeRepeats(t *testing.T) {
	digit := regexp.MustCompile(`\d`)
	for _, b := range append([]string{Opening}, Bridges...) {
		if digit.MatchString(b) {
			t.Errorf("a sentence of the road carries a number: %q", b)
		}
	}
	for seed := range uint64(50) {
		seen := map[string]bool{}
		for i, st := range NewRun(seed).Steps {
			lead := Opening
			if i > 0 {
				lead = ""
				for _, b := range Bridges {
					if strings.HasPrefix(st.Text, b+" ") {
						lead = b
					}
				}
			}
			if lead == "" || !strings.HasPrefix(st.Text, lead+" ") || seen[lead] {
				t.Fatalf("seed %d, stop %d: opens with %q", seed, i+1, st.Text)
			}
			seen[lead] = true
		}
	}
}
