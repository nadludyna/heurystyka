package game

import (
	"math"
	"strconv"
	"strings"
)

// Answer is what the player chose or typed for one step.
type Answer struct {
	ID    string `json:"id"`
	Value string `json:"value"`
	// Confidence in percent (0..100) that the answer is correct, for steps
	// that ask for it.
	Confidence *float64 `json:"confidence,omitempty"`
}

// Profile is the result shown to the player at the end. A nil metric means
// the player gave no usable answer for it.
type Profile struct {
	// Reflection: share of CRT questions answered correctly (0..1).
	Reflection *float64 `json:"reflection"`
	// IntuitiveErrors: how many CRT answers were the typical fast wrong answer.
	IntuitiveErrors int `json:"intuitiveErrors"`
	// Overconfidence: mean stated confidence minus the share of correct CRT
	// answers (-1..1). Above 0 = more sure than right.
	Overconfidence *float64 `json:"overconfidence"`
	// Anchoring: mean pull of the estimate towards the anchor.
	// 0 = ignored the anchor, 1 = answered the anchor itself.
	Anchoring *float64 `json:"anchoring"`
	// Framing: share of frame pairs where the choice flipped in the predicted
	// way (sure option for gains, risky option for losses).
	Framing *float64 `json:"framing"`
	// LossAversion: smallest win/lose ratio the player accepted.
	// About 1 = neutral, about 2 = typical loss aversion.
	LossAversion *float64 `json:"lossAversion"`
	// LossAversionAbove: no bet was accepted, the real value is above LossAversion.
	LossAversionAbove bool `json:"lossAversionAbove,omitempty"`
	// SunkCost: share of choices that kept paying for a lost cause.
	SunkCost *float64 `json:"sunkCost"`
	Answered int      `json:"answered"`
}

// Compute builds the profile from the answers to the given steps.
// refs holds calibrated reference values of anchor items (id -> unanchored
// estimate); items missing there use the initial Scenario.Reference.
// Unknown ids, repeated ids and unusable values are skipped.
func Compute(steps []Step, answers []Answer, refs map[string]float64) Profile {
	byID := make(map[string]Step, len(steps))
	for _, st := range steps {
		byID[st.ID] = st
	}

	var p Profile
	var crtN, crtCorrect, confN, confCorrect int
	var confSum, anchorSum float64
	var anchorN, sunkN, sunkYes int
	frames := map[string]map[string]string{} // pair -> frame -> choice
	minAccepted, maxRejected := math.Inf(1), math.Inf(-1)
	seen := map[string]bool{}

	for _, a := range answers {
		st, ok := byID[a.ID]
		if !ok || seen[a.ID] {
			continue
		}
		s := st.Scenario
		v := strings.TrimSpace(a.Value)
		switch s.Kind {
		case KindCRT:
			n, ok := ParseNumber(v)
			if !ok {
				continue
			}
			crtN++
			correct := n == s.Correct
			if correct {
				crtCorrect++
			} else if n == s.Intuitive {
				p.IntuitiveErrors++
			}
			if c := a.Confidence; c != nil && *c >= 0 && *c <= 100 {
				confN++
				confSum += *c / 100
				if correct {
					confCorrect++
				}
			}
		case KindAnchor:
			n, ok := ParseNumber(v)
			if !ok {
				continue
			}
			if st.Variant != VariantControl {
				ref, ok := refs[s.ID]
				if !ok {
					ref = s.Reference
				}
				if st.Anchor != ref {
					anchorSum += clamp((n-ref)/(st.Anchor-ref), -1, 2)
					anchorN++
				}
			}
		case KindFrame:
			if v != "sure" && v != "risky" {
				continue
			}
			if frames[s.Pair] == nil {
				frames[s.Pair] = map[string]string{}
			}
			frames[s.Pair][s.Frame] = v
		case KindGamble:
			if (v != "yes" && v != "no") || s.Lose <= 0 {
				continue
			}
			if r := s.Win / s.Lose; v == "yes" {
				minAccepted = math.Min(minAccepted, r)
			} else {
				maxRejected = math.Max(maxRejected, r)
			}
		case KindSunk:
			if v != "keep" && v != "drop" {
				continue
			}
			sunkN++
			if v == "keep" {
				sunkYes++
			}
		default:
			continue
		}
		seen[a.ID] = true
		p.Answered++
	}

	if crtN > 0 {
		p.Reflection = ptr(float64(crtCorrect) / float64(crtN))
	}
	if confN > 0 {
		p.Overconfidence = ptr(confSum/float64(confN) - float64(confCorrect)/float64(confN))
	}
	if anchorN > 0 {
		p.Anchoring = ptr(anchorSum / float64(anchorN))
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
	switch {
	case !math.IsInf(minAccepted, 1):
		p.LossAversion = ptr(minAccepted)
	case !math.IsInf(maxRejected, -1):
		p.LossAversion = ptr(maxRejected)
		p.LossAversionAbove = true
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

func clamp(x, lo, hi float64) float64 { return math.Max(lo, math.Min(hi, x)) }
