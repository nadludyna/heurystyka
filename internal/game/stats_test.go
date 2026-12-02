package game

import (
	"strconv"
	"testing"
)

func record(variants map[string]string, answers ...Answer) Record {
	return Record{Version: RecordVersion, Variants: variants, Answers: answers}
}

func TestReferencesNeedEnoughControlAnswers(t *testing.T) {
	v := map[string]string{"dywan": VariantControl}
	var rs []Record
	for i := range MinControl - 1 {
		rs = append(rs, record(v, Answer{ID: "dywan", Value: strconv.Itoa(100 + i*10)}))
	}
	if refs := References(rs); len(refs) != 0 {
		t.Fatalf("calibrated too early: %v", refs)
	}
	rs = append(rs, record(v, Answer{ID: "dywan", Value: "1000"}))
	refs := References(rs)
	// 100..180 and 1000: median of 10 values = (140 + 150) / 2
	if got, ok := refs["dywan"]; !ok || got != 145 {
		t.Errorf("refs = %v, want dywan 145", refs)
	}
}

func TestAggregate(t *testing.T) {
	hi := map[string]string{"dywan": VariantHigh, "kon": VariantLow, "pierscien": VariantControl}
	lo := map[string]string{"dywan": VariantLow, "kon": VariantControl, "pierscien": VariantHigh}
	rs := []Record{
		record(hi,
			Answer{ID: "kowal", Value: "10", Confidence: conf(100)},
			Answer{ID: "dywan", Value: "700"},
			Answer{ID: "zaraza", Value: "sure"}, Answer{ID: "glod", Value: "risky"},
			Answer{ID: "karczma", Value: "no"}, Answer{ID: "najemnik", Value: "yes"},
			Answer{ID: "statek", Value: "keep"}),
		record(lo,
			Answer{ID: "kowal", Value: "5", Confidence: conf(50)},
			Answer{ID: "dywan", Value: "100"},
			Answer{ID: "zaraza", Value: "sure"}, Answer{ID: "glod", Value: "sure"},
			Answer{ID: "karczma", Value: "yes"}, Answer{ID: "najemnik", Value: "yes"},
			Answer{ID: "statek", Value: "drop"}),
	}
	st := Aggregate(rs)
	if st.Players != 2 {
		t.Errorf("players = %d", st.Players)
	}
	is(t, "average reflection", st.Average.Reflection, 0.5)
	is(t, "average framing", st.Average.Framing, 0.5)
	is(t, "median loss aversion", st.Average.LossAversion, (2+1.2)/2.0)
	is(t, "average sunk cost", st.Average.SunkCost, 0.5)

	kowal := st.CRT[0]
	if kowal.ID != "kowal" || kowal.N != 2 || kowal.Correct != 0.5 || kowal.Intuitive != 0.5 {
		t.Errorf("crt kowal = %+v", kowal)
	}
	is(t, "kowal confidence", kowal.Confidence, 0.75)

	var dywan AnchorStat
	for _, a := range st.Anchors {
		if a.ID == "dywan" {
			dywan = a
		}
	}
	// (700 - 100) / (900 - 60)
	is(t, "dywan index", dywan.Index, 600.0/840)
	if dywan.Calibrated || dywan.Reference != 300 || dywan.N[VariantHigh] != 1 {
		t.Errorf("dywan = %+v", dywan)
	}

	var disease FrameStat
	for _, f := range st.Frames {
		if f.Pair == "disease" {
			disease = f
		}
	}
	if disease.SureGain != 1 || disease.SureLoss != 0.5 || disease.GainN != 2 {
		t.Errorf("disease = %+v", disease)
	}
	if len(st.Gambles) != 5 || st.Gambles[0].Ratio != 1.2 || st.Gambles[0].Accepted != 0.5 {
		t.Errorf("gambles = %+v", st.Gambles)
	}
}

func TestAggregateEmpty(t *testing.T) {
	st := Aggregate(nil)
	if st.Players != 0 || st.Average.Reflection != nil || len(st.CRT) != 6 || len(st.Frames) != 3 {
		t.Errorf("empty stats = %+v", st)
	}
}
