package game

import (
	"math"
	"slices"
	"strconv"
	"strings"
)

// Answer is what the player chose or typed for one step.
type Answer struct {
	ID    string `json:"id"`
	Value string `json:"value"`
}

// Profile is what one finished game says, saved with it. A nil share means
// the player gave no usable answer for it.
type Profile struct {
	// Reflection: share of riddles answered correctly (0..1).
	Reflection *float64 `json:"reflection"`
	// IntuitiveErrors: how many riddles got the typical fast wrong answer.
	IntuitiveErrors int `json:"intuitiveErrors"`
	// Framing: share of frame pairs where the choice flipped in the predicted
	// way (sure option for gains, risky option for losses).
	Framing *float64 `json:"framing"`
	// SunkCost: share of choices that kept paying for a lost cause.
	SunkCost *float64 `json:"sunkCost"`
	Answered int      `json:"answered"`
}

// Item is one answer as the player sees it after the game: what they gave
// and the answer key: for a riddle the correct answer and why, for a pair and
// a paid-for choice why the words or the money paid do not change it. Sent
// only with the result.
type Item struct {
	ID     string   `json:"id"`
	Title  string   `json:"title"`
	Kind   string   `json:"kind"`
	Text   string   `json:"text"` // the stop as the player saw it
	Ask    string   `json:"ask"`
	Value  string   `json:"value"`           // as given: a number or an option value
	Label  string   `json:"label,omitempty"` // the option's words
	Unit   string   `json:"unit,omitempty"`
	Pair   string   `json:"pair,omitempty"`
	Group  string   `json:"group,omitempty"` // frame: the pair's name
	Frame  string   `json:"frame,omitempty"`
	Anchor *float64 `json:"anchor,omitempty"` // the number in the question; none for the control variant

	Correct   *float64 `json:"correct,omitempty"`
	Intuitive *float64 `json:"intuitive,omitempty"`
	Right     bool     `json:"right,omitempty"`
	Why       string   `json:"why,omitempty"`
	Study     string   `json:"study,omitempty"` // what the published experiment was or found

	Said     string `json:"said,omitempty"`     // a numeric answer in words: "5 monet"
	Answer   string `json:"answer,omitempty"`   // crt: the correct answer in words
	First    bool   `json:"first,omitempty"`    // crt: the typical fast wrong answer was given
	Question string `json:"question,omitempty"` // anchor: the number in the question, in words
}

// usable checks that a value fits its step's kind and returns it trimmed.
func usable(st Step, v string) (string, bool) {
	v = strings.TrimSpace(v)
	if st.Scenario.Kind == KindCRT && len(st.Scenario.Options) > 0 {
		return v, slices.ContainsFunc(st.Scenario.Options, func(o Option) bool { return o.Value == v })
	}
	switch st.Scenario.Kind {
	case KindCRT, KindAnchor:
		_, ok := ParseNumber(v)
		return v, ok
	case KindFrame:
		return v, v == "sure" || v == "risky"
	case KindSunk:
		return v, v == "keep" || v == "drop"
	}
	return v, false
}

// Review lists the usable answers in the order of the given steps. Unknown
// ids, repeated ids (the first counts) and unusable values are skipped.
func Review(steps []Step, answers []Answer) []Item {
	given := map[string]string{}
	for _, a := range answers {
		if _, dup := given[a.ID]; !dup {
			given[a.ID] = a.Value
		}
	}
	var out []Item
	for _, st := range steps {
		raw, ok := given[st.ID]
		if !ok {
			continue
		}
		v, ok := usable(st, raw)
		if !ok {
			continue
		}
		s := st.Scenario
		it := Item{ID: s.ID, Title: s.Title, Kind: s.Kind, Text: st.Text, Ask: st.Ask, Value: v, Unit: s.Unit, Pair: s.Pair, Frame: s.Frame}
		for _, o := range s.Options {
			if o.Value == v {
				it.Label = o.Label
			}
		}
		switch s.Kind {
		case KindCRT:
			it.Why, it.Study = s.Why, s.Study
			if len(s.Options) > 0 {
				it.Right, it.First, it.Said = v == s.Right, v == s.First, it.Label
				for _, o := range s.Options {
					if o.Value == s.Right {
						it.Answer = o.Label
					}
				}
				break
			}
			n, _ := ParseNumber(v)
			it.Correct, it.Intuitive, it.Right = ptr(s.Correct), ptr(s.Intuitive), n == s.Correct
			it.Said, it.Answer, it.First = Amount(n, s.Unit), Amount(s.Correct, s.Unit), n == s.Intuitive
		case KindSunk:
			it.Why, it.Study = s.Why, s.Study
		case KindFrame:
			it.Group, it.Why, it.Study = PairTitles[s.Pair], PairNotes[s.Pair], PairStudies[s.Pair]
		case KindAnchor:
			n, _ := ParseNumber(v)
			it.Said = Amount(n, s.Unit)
			if st.Anchor != 0 {
				it.Anchor, it.Question = ptr(st.Anchor), Number(st.Anchor)
			}
		}
		out = append(out, it)
	}
	return out
}

// Compute builds the profile from the answers to the given steps.
func Compute(steps []Step, answers []Answer) Profile {
	var p Profile
	var crtN, crtCorrect, sunkN, sunkYes int
	frames := map[string]map[string]string{} // pair -> frame -> choice
	for _, it := range Review(steps, answers) {
		p.Answered++
		switch it.Kind {
		case KindCRT:
			crtN++
			if it.Right {
				crtCorrect++
			} else if it.First {
				p.IntuitiveErrors++
			}
		case KindFrame:
			if frames[it.Pair] == nil {
				frames[it.Pair] = map[string]string{}
			}
			frames[it.Pair][it.Frame] = it.Value
		case KindSunk:
			sunkN++
			if it.Value == "keep" {
				sunkYes++
			}
		}
	}
	if crtN > 0 {
		p.Reflection = ptr(float64(crtCorrect) / float64(crtN))
	}
	var pairs, flipped int
	for _, f := range frames {
		g, okG := f["gain"]
		l, okL := f["loss"]
		if !okG || !okL {
			continue
		}
		pairs++
		if g == "sure" && l == "risky" {
			flipped++
		}
	}
	if pairs > 0 {
		p.Framing = ptr(float64(flipped) / float64(pairs))
	}
	if sunkN > 0 {
		p.SunkCost = ptr(float64(sunkYes) / float64(sunkN))
	}
	return p
}

// ParseNumber reads a number typed by the player: a decimal comma is allowed,
// spaces are ignored, and only finite values are accepted.
func ParseNumber(s string) (float64, bool) {
	s = strings.ReplaceAll(strings.ReplaceAll(strings.TrimSpace(s), " ", ""), ",", ".")
	n, err := strconv.ParseFloat(s, 64)
	if err != nil || math.IsNaN(n) || math.IsInf(n, 0) {
		return 0, false
	}
	return n, true
}

func ptr(x float64) *float64 { return &x }
