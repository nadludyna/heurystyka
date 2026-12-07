package game

import (
	"math"
	"strconv"
	"strings"
)

// forms are the shapes a unit takes after a number in Polish: after 1, after
// 2–4 (but not 12–14), after everything else, and after a fraction.
type forms struct{ one, few, many, part string }

// units maps a scenario's Unit, as shown next to the input, to its forms.
// A unit that is not here is a place in a row ("2. miejsce").
var units = map[string]forms{
	"monet":  {"moneta", "monety", "monet", "monety"},
	"minut":  {"minuta", "minuty", "minut", "minuty"},
	"dni":    {"dzień", "dni", "dni", "dnia"},
	"owiec":  {"owca", "owce", "owiec", "owcy"},
	"osób":   {"osoba", "osoby", "osób", "osoby"},
	"łokci³": {"łokieć sześcienny", "łokcie sześcienne", "łokci sześciennych", "łokcia sześciennego"},
}

// nbsp is a no-break space, in bytes so that it shows in the source.
const nbsp = "\xc2\xa0"

// Number writes n the Polish way: a decimal comma, and from five digits on
// the thousands apart, as the page writes them ("1500", "10 000").
func Number(n float64) string {
	whole, frac, _ := strings.Cut(strconv.FormatFloat(math.Abs(n), 'f', -1, 64), ".")
	if len(whole) > 4 {
		var b strings.Builder
		for i, d := range whole {
			if i > 0 && (len(whole)-i)%3 == 0 {
				b.WriteString(nbsp)
			}
			b.WriteRune(d)
		}
		whole = b.String()
	}
	if frac != "" {
		whole += "," + frac
	}
	if n < 0 {
		return "-" + whole
	}
	return whole
}

// Amount writes n with its unit in the form the number asks for.
func Amount(n float64, unit string) string {
	f, ok := units[unit]
	if !ok {
		if unit == "" {
			return Number(n)
		}
		return Number(n) + ". " + unit
	}
	a := math.Abs(n)
	word := f.many
	switch d, h := math.Mod(a, 10), math.Mod(a, 100); {
	case a != math.Trunc(a):
		word = f.part
	case a == 1:
		word = f.one
	case d >= 2 && d <= 4 && (h < 12 || h > 14):
		word = f.few
	}
	return Number(n) + " " + word
}
