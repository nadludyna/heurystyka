package game

import (
	"slices"
	"time"
)

// RecordVersion marks the format of saved results. Older lines are ignored.
const RecordVersion = 2

// Record is one finished game as saved in data/results.jsonl.
type Record struct {
	Version  int               `json:"v"`
	Time     time.Time         `json:"time"`
	Seed     string            `json:"seed"`
	Variants map[string]string `json:"variants"` // anchor id -> variant
	Answers  []Answer          `json:"answers"`
	Profile  Profile           `json:"profile"`
}

// Stats counts the answers of all saved games, item by item. Answers to items
// no longer in the game are left out.
type Stats struct {
	Players int `json:"players"`
	// Scores counts the games with every riddle answered by how many were
	// right: Scores[k] games scored k. Older games with fewer riddles are left out.
	Scores  []int        `json:"scores"`
	CRT     []CRTStat    `json:"crt"`
	Anchors []AnchorStat `json:"anchors"`
	Frames  []FrameStat  `json:"frames"`
	Sunk    []ChoiceStat `json:"sunk"`
}

type CRTStat struct {
	ID        string  `json:"id"`
	Title     string  `json:"title"`
	N         int     `json:"n"`
	Correct   float64 `json:"correct"`   // share
	Intuitive float64 `json:"intuitive"` // share
}

type AnchorStat struct {
	ID    string  `json:"id"`
	Title string  `json:"title"`
	High  float64 `json:"high"`
	Low   float64 `json:"low"`
	// N and Median per variant (high, low, control).
	N      map[string]int      `json:"n"`
	Median map[string]*float64 `json:"median"`
}

type FrameStat struct {
	Pair     string  `json:"pair"`
	Title    string  `json:"title"`
	GainN    int     `json:"gainN"`
	LossN    int     `json:"lossN"`
	SureGain float64 `json:"sureGain"` // share choosing the sure option in the gain frame
	SureLoss float64 `json:"sureLoss"` // same in the loss frame
}

type ChoiceStat struct {
	ID    string  `json:"id"`
	Title string  `json:"title"`
	N     int     `json:"n"`
	Share float64 `json:"share"` // share of the biased choice
}

// Aggregate computes the statistics of all records.
func Aggregate(records []Record) Stats {
	riddles := 0
	for _, s := range Scenarios {
		if s.Kind == KindCRT {
			riddles++
		}
	}
	st := Stats{Players: len(records), Scores: make([]int, riddles+1)}
	type tally struct{ n, a, b int }
	items := map[string]*tally{}
	anchors := map[string]map[string][]float64{} // variant -> id -> estimates
	for _, r := range records {
		steps := StepsFor(r.Variants)
		variant := map[string]string{}
		for _, s := range steps {
			variant[s.ID] = s.Variant
		}
		answered, right := 0, 0
		for _, it := range Review(steps, r.Answers) {
			if it.Kind == KindCRT {
				answered++
				if it.Right {
					right++
				}
			}
			t := items[it.ID]
			if t == nil {
				t = &tally{}
				items[it.ID] = t
			}
			t.n++
			switch it.Kind {
			case KindCRT:
				if it.Right {
					t.a++
				} else if it.First {
					t.b++
				}
			case KindAnchor:
				n, _ := ParseNumber(it.Value)
				v := variant[it.ID]
				if anchors[v] == nil {
					anchors[v] = map[string][]float64{}
				}
				anchors[v][it.ID] = append(anchors[v][it.ID], n)
			case KindFrame:
				if it.Value == "sure" {
					t.a++
				}
			case KindSunk:
				if it.Value == "keep" {
					t.a++
				}
			}
		}
		if answered == riddles {
			st.Scores[right]++
		}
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
	pairs := map[string]*FrameStat{}
	var pairOrder []string
	for _, s := range Scenarios {
		t := get(s.ID)
		switch s.Kind {
		case KindCRT:
			st.CRT = append(st.CRT, CRTStat{ID: s.ID, Title: s.Title, N: t.n,
				Correct: share(t.a, t.n), Intuitive: share(t.b, t.n)})
		case KindAnchor:
			as := AnchorStat{ID: s.ID, Title: s.Title, High: s.High, Low: s.Low,
				N: map[string]int{}, Median: map[string]*float64{}}
			for _, v := range []string{VariantHigh, VariantLow, VariantControl} {
				xs := anchors[v][s.ID]
				as.N[v] = len(xs)
				as.Median[v] = nil
				if len(xs) > 0 {
					as.Median[v] = ptr(median(xs))
				}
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
		case KindSunk:
			st.Sunk = append(st.Sunk, ChoiceStat{ID: s.ID, Title: s.Title, N: t.n, Share: share(t.a, t.n)})
		}
	}
	for _, p := range pairOrder {
		st.Frames = append(st.Frames, *pairs[p])
	}
	return st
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
