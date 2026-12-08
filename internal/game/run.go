package game

import (
	"fmt"
	"math/rand/v2"
	"strconv"
)

// Step is one scenario as a particular player sees it. Only the id, title,
// story, text, question, options, unit and what happens next are sent to the
// browser, so a curious player cannot read in the developer tools what is
// being measured.
type Step struct {
	ID      string   `json:"id"`
	Title   string   `json:"title"`
	Story   string   `json:"story"`
	Text    string   `json:"text"`
	Ask     string   `json:"ask"`
	Options []Option `json:"options,omitempty"` // empty = numeric input
	Unit    string   `json:"unit,omitempty"`
	Then    string   `json:"then,omitempty"` // after any answer; else after the option, in Option.Then

	Scenario Scenario `json:"-"`
	Variant  string   `json:"-"` // anchor: high, low or control
	Anchor   float64  `json:"-"` // anchor value shown (0 for control)
}

// Run is the journey of one player: scenarios in a random order with randomly
// assigned anchor variants. It is fully determined by the seed, so the server
// does not need to keep any session state.
type Run struct {
	Seed  string `json:"seed"`
	Steps []Step `json:"steps"`
}

// NewRun builds the run for a seed.
func NewRun(seed uint64) Run {
	rng := rand.New(rand.NewPCG(seed, seed^0x9e3779b97f4a7c15))

	// Every player sees each anchor variant once, on a different item, so each
	// player contributes one control answer that calibrates the reference value.
	var anchorIDs []string
	for _, s := range Scenarios {
		if s.Kind == KindAnchor {
			anchorIDs = append(anchorIDs, s.ID)
		}
	}
	cycle := []string{VariantHigh, VariantLow, VariantControl}
	vs := make([]string, len(anchorIDs))
	for i := range vs {
		vs[i] = cycle[i%len(cycle)]
	}
	rng.Shuffle(len(vs), func(i, j int) { vs[i], vs[j] = vs[j], vs[i] })
	variants := make(map[string]string, len(anchorIDs))
	for i, id := range anchorIDs {
		variants[id] = vs[i]
	}

	steps := StepsFor(variants)
	order := make([]Step, len(steps))
	for range 10000 {
		copy(order, steps)
		rng.Shuffle(len(order), func(i, j int) { order[i], order[j] = order[j], order[i] })
		if wellSpread(order) {
			return Run{Seed: strconv.FormatUint(seed, 10), Steps: order}
		}
	}
	// Practically unreachable; the pool order is spread out by hand.
	return Run{Seed: strconv.FormatUint(seed, 10), Steps: steps}
}

// ParseSeed reads a seed sent back by the browser.
func ParseSeed(s string) (uint64, error) {
	n, err := strconv.ParseUint(s, 10, 64)
	if err != nil {
		return 0, fmt.Errorf("nieprawidłowy seed: %q", s)
	}
	return n, nil
}

// StepsFor builds the steps in pool order for the given anchor variants
// (anchor id -> variant). Anchor items without a variant get the control one.
func StepsFor(variants map[string]string) []Step {
	steps := make([]Step, 0, len(Scenarios))
	for _, s := range Scenarios {
		st := Step{ID: s.ID, Title: s.Title, Story: s.Story, Text: s.Text, Ask: s.Ask, Options: s.Options, Unit: s.Unit, Then: s.Then, Scenario: s}
		if s.Kind == KindAnchor {
			st.Variant = variants[s.ID]
			switch st.Variant {
			case VariantHigh:
				st.Anchor = s.High
			case VariantLow:
				st.Anchor = s.Low
			default:
				st.Variant = VariantControl
			}
			if st.Anchor != 0 {
				st.Text = fmt.Sprintf(s.AnchorText, Number(st.Anchor))
			}
		}
		steps = append(steps, st)
	}
	return steps
}

// Variants returns the anchor variants of a run (anchor id -> variant).
func (r Run) Variants() map[string]string {
	m := map[string]string{}
	for _, st := range r.Steps {
		if st.Variant != "" {
			m[st.ID] = st.Variant
		}
	}
	return m
}

// wellSpread rejects orders where two situations of the same kind are next
// to each other, three riddles come in a row, or the two frames of one pair
// are closer than 4 steps.
func wellSpread(steps []Step) bool {
	pairPos := map[string]int{}
	for i, st := range steps {
		s := st.Scenario
		if i > 0 && steps[i-1].Scenario.Kind == s.Kind {
			if s.Kind != KindCRT || (i > 1 && steps[i-2].Scenario.Kind == KindCRT) {
				return false
			}
		}
		if s.Pair != "" {
			if j, ok := pairPos[s.Pair]; ok && i-j < 4 {
				return false
			}
			pairPos[s.Pair] = i
		}
	}
	return true
}
