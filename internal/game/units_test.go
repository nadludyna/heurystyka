package game

import "testing"

func TestAmountAgreesWithTheNumber(t *testing.T) {
	for _, c := range []struct {
		n    float64
		unit string
		want string
	}{
		{1, "monet", "1 moneta"},
		{2, "monet", "2 monety"},
		{5, "monet", "5 monet"},
		{12, "monet", "12 monet"},
		{22, "monet", "22 monety"},
		{112, "monet", "112 monet"},
		{120.5, "monet", "120,5 monety"},
		{0, "łokci³", "0 łokci sześciennych"},
		{27, "łokci³", "27 łokci sześciennych"},
		{1, "dni", "1 dzień"},
		{47, "dni", "47 dni"},
		{3, "owiec", "3 owce"},
		{100, "minut", "100 minut"},
		{2, "miejsce", "2. miejsce"},
		{1500, "monet", "1500 monet"},
		{10000, "monet", "10" + nbsp + "000 monet"},
		{1234567.5, "monet", "1" + nbsp + "234" + nbsp + "567,5 monety"},
		{-12000, "monet", "-12" + nbsp + "000 monet"},
	} {
		if got := Amount(c.n, c.unit); got != c.want {
			t.Errorf("Amount(%v, %q) = %q, want %q", c.n, c.unit, got, c.want)
		}
	}
}

func TestEveryNumericScenarioHasItsUnitForms(t *testing.T) {
	for _, s := range Scenarios {
		if s.Unit == "" || s.Unit == "miejsce" {
			continue
		}
		if _, ok := units[s.Unit]; !ok {
			t.Errorf("%s: unit %q has no forms", s.ID, s.Unit)
		}
	}
}
