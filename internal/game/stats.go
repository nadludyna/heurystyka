package game

import (
	"slices"
	"strings"
	"time"
)

// RecordVersion marks the format of saved results. Older lines are ignored.
const RecordVersion = 2

// MinControl is how many control answers an anchor item needs before their
// median replaces the initial reference value.
const MinControl = 10

// Record is one finished game as saved in data/results.jsonl.
type Record struct {
	Version  int               `json:"v"`
	Time     time.Time         `json:"time"`
	Seed     string            `json:"seed"`
	Variants map[string]string `json:"variants"` // anchor id -> variant
	Answers  []Answer          `json:"answers"`
	Profile  Profile           `json:"profile"`
}

// References returns the calibrated reference value of every anchor item that
// has at least MinControl control answers: the median of those answers.
func References(records []Record) map[string]float64 {
	refs := map[string]float64{}
	for id, xs := range anchorAnswers(records)[VariantControl] {
		if len(xs) >= MinControl {
			refs[id] = median(xs)
		}
	}
	return refs
}

// Stats summarizes all saved games.
type Stats struct {
	Players int          `json:"players"`
	Average Average      `json:"average"`
	CRT     []CRTStat    `json:"crt"`
	Anchors []AnchorStat `json:"anchors"`
	Frames  []FrameStat  `json:"frames"`
	Gambles []GambleStat `json:"gambles"`
	Sunk    []ChoiceStat `json:"sunk"`
}

// Average holds the mean of each profile metric over the players who have it
// (the median for loss aversion, which is skewed).
type Average struct {
	Reflection     *float64 `json:"reflection"`
	Overconfidence *float64 `json:"overconfidence"`
	Anchoring      *float64 `json:"anchoring"`
	Framing        *float64 `json:"framing"`
	LossAversion   *float64 `json:"lossAversion"`
	SunkCost       *float64 `json:"sunkCost"`
}

type CRTStat struct {
	ID         string   `json:"id"`
	Title      string   `json:"title"`
	N          int      `json:"n"`
	Correct    float64  `json:"correct"`    // share
	Intuitive  float64  `json:"intuitive"`  // share
	Confidence *float64 `json:"confidence"` // mean, 0..1
}

type AnchorStat struct {
	ID    string  `json:"id"`
	Title string  `json:"title"`
	High  float64 `json:"high"`
	Low   float64 `json:"low"`
	// N and Median per variant (high, low, control).
	N      map[string]int      `json:"n"`
	Median map[string]*float64 `json:"median"`
	// Index: (median high - median low) / (high anchor - low anchor),
	// Jacowitz and Kahneman (1995). 0 = no effect, 1 = estimates follow the anchor.
	Index *float64 `json:"index"`
	// Reference used for individual scores and whether it is calibrated.
	Reference  float64 `json:"reference"`
	Calibrated bool    `json:"calibrated"`
}

type FrameStat struct {
	Pair     string  `json:"pair"`
	Title    string  `json:"title"`
	GainN    int     `json:"gainN"`
	LossN    int     `json:"lossN"`
	SureGain float64 `json:"sureGain"` // share choosing the sure option in the gain frame
	SureLoss float64 `json:"sureLoss"` // same in the loss frame
}

type GambleStat struct {
	Ratio    float64 `json:"ratio"`
	N        int     `json:"n"`
	Accepted float64 `json:"accepted"` // share
}

type ChoiceStat struct {
	ID    string  `json:"id"`
	Title string  `json:"title"`
	N     int     `json:"n"`
	Share float64 `json:"share"` // share of the biased choice
}

// Aggregate computes the statistics of all records. Profiles are recomputed
// with the current calibrated references, so old and new games are comparable.
func Aggregate(records []Record) Stats {
	st := Stats{Players: len(records)}
	refs := References(records)

	var refl, over, anch, fram, sunk, loss []float64
	type tally struct {
		n, a, b int
		conf    []float64
	}
	items := map[string]*tally{}
	byID := map[string]Scenario{}
	for _, s := range Scenarios {
		byID[s.ID] = s
	}
	for _, r := range records {
		steps := StepsFor(r.Variants)
		p := Compute(steps, r.Answers, refs)
		add := func(xs *[]float64, v *float64) {
			if v != nil {
				*xs = append(*xs, *v)
			}
		}
		add(&refl, p.Reflection)
		add(&over, p.Overconfidence)
		add(&anch, p.Anchoring)
		add(&fram, p.Framing)
		add(&sunk, p.SunkCost)
		add(&loss, p.LossAversion)

		seen := map[string]bool{}
		for _, a := range r.Answers {
			s, ok := byID[a.ID]
			if !ok || seen[a.ID] {
				continue
			}
			seen[a.ID] = true
			t := items[a.ID]
			if t == nil {
				t = &tally{}
				items[a.ID] = t
			}
			v := strings.TrimSpace(a.Value)
			switch s.Kind {
			case KindCRT:
				n, ok := ParseNumber(v)
				if !ok {
					continue
				}
				t.n++
				if n == s.Correct {
					t.a++
				} else if n == s.Intuitive {
					t.b++
				}
				if c := a.Confidence; c != nil && *c >= 0 && *c <= 100 {
					t.conf = append(t.conf, *c/100)
				}
			case KindFrame:
				if v == "sure" || v == "risky" {
					t.n++
					if v == "sure" {
						t.a++
					}
				}
			case KindGamble:
				if v == "yes" || v == "no" {
					t.n++
					if v == "yes" {
						t.a++
					}
				}
			case KindSunk:
				if v == "keep" || v == "drop" {
					t.n++
					if v == "keep" {
						t.a++
					}
				}
			}
		}
	}
	st.Average = Average{
		Reflection: mean(refl), Overconfidence: mean(over), Anchoring: mean(anch),
		Framing: mean(fram), SunkCost: mean(sunk),
	}
	if len(loss) > 0 {
		st.Average.LossAversion = ptr(median(loss))
	}

	get := func(id string) tally {
		if t := items[id]; t != nil {
			return *t
		}
		return tally{}
	}
	share := func(a, n int) float64 {
		if n == 0 {
			return 0
		}
		return float64(a) / float64(n)
	}
	anchors := anchorAnswers(records)
	pairs := map[string]*FrameStat{}
	var pairOrder []string
	for _, s := range Scenarios {
		t := get(s.ID)
		switch s.Kind {
		case KindCRT:
			st.CRT = append(st.CRT, CRTStat{ID: s.ID, Title: s.Title, N: t.n,
				Correct: share(t.a, t.n), Intuitive: share(t.b, t.n), Confidence: mean(t.conf)})
		case KindAnchor:
			as := AnchorStat{ID: s.ID, Title: s.Title, High: s.High, Low: s.Low,
				N: map[string]int{}, Median: map[string]*float64{}, Reference: s.Reference}
			for _, v := range []string{VariantHigh, VariantLow, VariantControl} {
				xs := anchors[v][s.ID]
				as.N[v] = len(xs)
				if len(xs) > 0 {
					as.Median[v] = ptr(median(xs))
				} else {
					as.Median[v] = nil
				}
			}
			if h, l := as.Median[VariantHigh], as.Median[VariantLow]; h != nil && l != nil {
				as.Index = ptr((*h - *l) / (s.High - s.Low))
			}
			if ref, ok := refs[s.ID]; ok {
				as.Reference, as.Calibrated = ref, true
			}
			st.Anchors = append(st.Anchors, as)
		case KindFrame:
			fs := pairs[s.Pair]
			if fs == nil {
				fs = &FrameStat{Pair: s.Pair, Title: PairTitles[s.Pair]}
				pairs[s.Pair] = fs
				pairOrder = append(pairOrder, s.Pair)
			}
			if s.Frame == "gain" {
				fs.GainN, fs.SureGain = t.n, share(t.a, t.n)
			} else {
				fs.LossN, fs.SureLoss = t.n, share(t.a, t.n)
			}
		case KindGamble:
			st.Gambles = append(st.Gambles, GambleStat{Ratio: s.Win / s.Lose, N: t.n, Accepted: share(t.a, t.n)})
		case KindSunk:
			st.Sunk = append(st.Sunk, ChoiceStat{ID: s.ID, Title: s.Title, N: t.n, Share: share(t.a, t.n)})
		}
	}
	slices.Sort(pairOrder) // stable output
	for _, p := range pairOrder {
		st.Frames = append(st.Frames, *pairs[p])
	}
	slices.SortFunc(st.Gambles, func(a, b GambleStat) int {
		switch {
		case a.Ratio < b.Ratio:
			return -1
		case a.Ratio > b.Ratio:
			return 1
		}
		return 0
	})
	return st
}

// anchorAnswers groups the numeric answers to anchor items: variant -> id -> values.
func anchorAnswers(records []Record) map[string]map[string][]float64 {
	out := map[string]map[string][]float64{}
	for _, r := range records {
		seen := map[string]bool{}
		for _, a := range r.Answers {
			v, ok := r.Variants[a.ID]
			if !ok || seen[a.ID] {
				continue
			}
			n, ok := ParseNumber(a.Value)
			if !ok {
				continue
			}
			seen[a.ID] = true
			if out[v] == nil {
				out[v] = map[string][]float64{}
			}
			out[v][a.ID] = append(out[v][a.ID], n)
		}
	}
	return out
}

func mean(xs []float64) *float64 {
	if len(xs) == 0 {
		return nil
	}
	var s float64
	for _, x := range xs {
		s += x
	}
	return ptr(s / float64(len(xs)))
}

func median(xs []float64) float64 {
	s := slices.Clone(xs)
	slices.Sort(s)
	n := len(s)
	if n%2 == 1 {
		return s[n/2]
	}
	return (s[n/2-1] + s[n/2]) / 2
}
