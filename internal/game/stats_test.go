package game

import "testing"

func record(variants map[string]string, answers ...Answer) Record {
	return Record{Version: RecordVersion, Variants: variants, Answers: answers}
}

func TestAggregate(t *testing.T) {
	hi := map[string]string{"dywan": VariantHigh, "kon": VariantLow, "pierscien": VariantControl}
	lo := map[string]string{"dywan": VariantLow, "kon": VariantControl, "pierscien": VariantHigh}
	rs := []Record{
		record(hi, Answer{"kowal", "10"}, Answer{"dywan", "700"},
			Answer{"zaraza", "sure"}, Answer{"glod", "risky"}, Answer{"statek", "keep"},
			Answer{"karczma", "yes"}), // an item no longer in the game
		record(lo, Answer{"kowal", "5"}, Answer{"dywan", "100"}, Answer{"dywan", "999"},
			Answer{"zaraza", "sure"}, Answer{"glod", "sure"}, Answer{"statek", "drop"}),
	}
	st := Aggregate(rs)
	if st.Players != 2 {
		t.Errorf("players = %d", st.Players)
	}
	if k := st.CRT[0]; k.ID != "kowal" || k.N != 2 || k.Correct != 0.5 || k.Intuitive != 0.5 {
		t.Errorf("crt kowal = %+v", k)
	}
	d := st.Anchors[0]
	if d.ID != "dywan" || d.N[VariantHigh] != 1 || d.N[VariantLow] != 1 || d.N[VariantControl] != 0 ||
		*d.Median[VariantHigh] != 700 || *d.Median[VariantLow] != 100 || d.Median[VariantControl] != nil {
		t.Errorf("dywan = %+v", d)
	}
	if f := st.Frames[0]; f.Pair != "disease" || f.SureGain != 1 || f.SureLoss != 0.5 || f.GainN != 2 {
		t.Errorf("disease = %+v", f)
	}
	for _, s := range st.Sunk {
		if s.ID == "statek" && (s.N != 2 || s.Share != 0.5) {
			t.Errorf("statek = %+v", s)
		}
	}
}

func TestAggregateEmpty(t *testing.T) {
	st := Aggregate(nil)
	if st.Players != 0 || len(st.CRT) != 10 || len(st.Frames) != 2 || len(st.Anchors) != 3 || len(st.Sunk) != 3 || len(st.Scores) != 11 {
		t.Errorf("empty stats = %+v", st)
	}
}

func TestScoresCountOnlyGamesWithEveryRiddle(t *testing.T) {
	all := []Answer{{"kowal", "5"}, {"beczka", "9"}, {"podkowy", "5"}, {"kolejka", "29"}, {"wyscig", "1"},
		{"swinia", "20"}, {"mech", "47"}, {"owce", "8"}, {"zboze", "ahead"}, {"dol", "0"}}
	st := Aggregate([]Record{
		{Variants: map[string]string{}, Answers: all},
		{Variants: map[string]string{}, Answers: all[:6]},
	})
	if st.Scores[7] != 1 || st.Players != 2 {
		t.Errorf("scores = %v", st.Scores)
	}
}
