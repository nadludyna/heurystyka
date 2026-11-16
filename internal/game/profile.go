package game

import (
	"math"
	"strconv"
	"strings"
)

// Answer is what the player chose or typed for one scenario.
type Answer struct {
	ID    string `json:"id"`
	Value string `json:"value"`
}

// Profile is the result shown to the player at the end.
type Profile struct {
	// Reflection: share of CRT questions answered correctly (0..1).
	Reflection float64 `json:"reflection"`
	// IntuitiveErrors: how many CRT answers were the typical fast wrong answer.
	IntuitiveErrors int `json:"intuitiveErrors"`
	// Anchoring: mean pull of the estimate towards the anchor.
	// 0 = ignored the anchor, 1 = answered the anchor itself.
	Anchoring float64 `json:"anchoring"`
	// Framing: share of frame pairs where the choice flipped
	// (sure option when framed as gains, risky option when framed as losses).
	Framing float64 `json:"framing"`
	// LossAversion: smallest win/lose ratio the player accepted.
	// About 1 = neutral, about 2 = typical loss aversion. 0 = no bet accepted.
	LossAversion float64 `json:"lossAversion"`
	Answered     int     `json:"answered"`
}

// Compute builds the profile from the answers against the given scenarios.
// Unknown ids and unparsable values are skipped.
func Compute(scenarios []Scenario, answers []Answer) Profile {
	byID := make(map[string]Scenario, len(scenarios))
	for _, s := range scenarios {
		byID[s.ID] = s
	}

	var p Profile
	var crtTotal, crtCorrect int
	var anchorSum float64
	var anchorN int
	frames := map[string]map[string]string{} // pair -> frame -> choice
	minRatio := math.Inf(1)

	for _, a := range answers {
		s, ok := byID[a.ID]
		if !ok {
			continue
		}
		v := strings.TrimSpace(a.Value)
		switch s.Kind {
		case KindCRT:
			n, err := parseNumber(v)
			if err != nil {
				continue
			}
			crtTotal++
			if n == s.Correct {
				crtCorrect++
			} else if n == s.Intuitive {
				p.IntuitiveErrors++
			}
		case KindAnchor:
			n, err := parseNumber(v)
			if err != nil || s.Anchor == s.Reference {
				continue
			}
			pull := (n - s.Reference) / (s.Anchor - s.Reference)
			anchorSum += clamp(pull, -1, 2)
			anchorN++
		case KindFrame:
			if v != "sure" && v != "risky" {
				continue
			}
			if frames[s.Pair] == nil {
				frames[s.Pair] = map[string]string{}
			}
			frames[s.Pair][s.Frame] = v
		case KindGamble:
			if v != "yes" && v != "no" {
				continue
			}
			if v == "yes" && s.Lose > 0 {
				minRatio = math.Min(minRatio, s.Win/s.Lose)
			}
		default:
			continue
		}
		p.Answered++
	}

	if crtTotal > 0 {
		p.Reflection = float64(crtCorrect) / float64(crtTotal)
	}
	if anchorN > 0 {
		p.Anchoring = anchorSum / float64(anchorN)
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
		p.Framing = float64(flipped) / float64(pairs)
	}
	if !math.IsInf(minRatio, 1) {
		p.LossAversion = minRatio
	}
	return p
}

func parseNumber(s string) (float64, error) {
	return strconv.ParseFloat(strings.ReplaceAll(s, ",", "."), 64)
}

func clamp(x, lo, hi float64) float64 { return math.Max(lo, math.Min(hi, x)) }
