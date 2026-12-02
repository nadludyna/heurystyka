// Package game holds the scenarios of the game, builds a randomized run for
// each player and computes the player's cognitive profile from the answers.
package game

// Kind of a scenario. Each kind measures one effect.
const (
	KindCRT    = "crt"    // Cognitive Reflection Test style question (numeric answer)
	KindAnchor = "anchor" // estimate after a high, a low or no anchor (numeric answer)
	KindFrame  = "frame"  // same choice in a gain or a loss frame ("sure" / "risky")
	KindGamble = "gamble" // 50/50 bet, accept or reject ("yes" / "no")
	KindSunk   = "sunk"   // keep paying for a lost cause ("keep") or not ("drop")
)

// Anchor variants. Every player gets each variant once, on a different item.
const (
	VariantHigh    = "high"
	VariantLow     = "low"
	VariantControl = "control" // no anchor: calibrates the reference value
)

// Option is one button the player can press.
type Option struct {
	Value string `json:"value"`
	Label string `json:"label"`
}

// Scenario is one item of the journey. Everything except the id, title, text
// and options is the answer key and never leaves the server (see Step).
type Scenario struct {
	ID         string
	Kind       string
	Title      string
	Text       string // for anchor items: the control text, without an anchor
	AnchorText string // anchor items: text with %s for the anchor value
	Options    []Option
	Unit       string // numeric items: what the number counts, shown next to the input
	Confidence bool   // ask how sure the player is (crt)

	Correct   float64 // crt
	Intuitive float64 // crt: the typical fast wrong answer
	High      float64 // anchor
	Low       float64 // anchor
	Reference float64 // anchor: initial guess of the unanchored estimate, replaced by the control median
	Pair      string  // frame: id shared by the gain and loss version
	Frame     string  // frame: "gain" or "loss"
	Win       float64 // gamble
	Lose      float64 // gamble
}

// PairTitles names the framing pairs on the statistics page.
var PairTitles = map[string]string{
	"disease": "Epidemia",
	"wagons":  "Wozy karawany",
	"money":   "Pieniądze cechu",
}

// frame gives a framing item its two options: the sure one and the risky one.
func frame(sure, risky string) []Option { return []Option{{"sure", sure}, {"risky", risky}} }

var gambleOptions = []Option{{"yes", "Gram"}, {"no", "Nie gram"}}

// Scenarios is the full pool. The order here is also the fallback play order,
// with related items spread out so the player does not notice what is measured.
var Scenarios = []Scenario{
	{ID: "kowal", Kind: KindCRT, Title: "Kowal", Confidence: true, Unit: "monet",
		Text:    "Miecz i pochwa kosztują razem 110 monet. Miecz jest o 100 monet droższy od pochwy. Ile monet kosztuje pochwa?",
		Correct: 5, Intuitive: 10},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan", Unit: "monet",
		Text:       "Handlarz rozwija przed tobą dywan. Ile monet według ciebie jest wart?",
		AnchorText: "Handlarz rozwija przed tobą dywan i pyta: „Jest wart więcej czy mniej niż %s monet?”. Ile monet według ciebie jest wart?",
		High:       900, Low: 60, Reference: 300},
	{ID: "karczma", Kind: KindGamble, Title: "Kości w karczmie", Options: gambleOptions,
		Text: "Nieznajomy w karczmie proponuje rzut monetą. Orzeł: wygrywasz 120 monet. Reszka: tracisz 100. Grasz?",
		Win:  120, Lose: 100},
	{ID: "zaraza", Kind: KindFrame, Title: "Zaraza", Pair: "disease", Frame: "gain",
		Text:    "Zaraza zagraża 600 mieszkańcom wioski. Medyk zna dwa sposoby leczenia. Który wybierasz?",
		Options: frame("Na pewno uratujesz 200 osób", "1/3 szans, że uratujesz wszystkich, i 2/3, że nikogo")},
	{ID: "karawany", Kind: KindSunk, Title: "Dwie karawany",
		Text:    "Masz opłacone dwa miejsca: za 100 monet w karawanie do Złotogrodu i za 50 monet w karawanie do Srebrnej Przystani, gdzie czeka lepszy targ. Dopiero teraz okazuje się, że obie wyruszają tego samego ranka. Pieniędzy nikt nie zwróci. Z którą jedziesz?",
		Options: []Option{{"keep", "Do Złotogrodu (miejsce za 100 monet)"}, {"drop", "Do Srebrnej Przystani (lepszy targ)"}}},
	{ID: "podkowy", Kind: KindCRT, Title: "Podkowy", Confidence: true, Unit: "minut",
		Text:    "5 kowali robi 5 podków w 5 minut. Ile minut zajmie 100 kowalom zrobienie 100 podków?",
		Correct: 5, Intuitive: 100},
	{ID: "napad", Kind: KindFrame, Title: "Napad na karawanę", Pair: "wagons", Frame: "gain",
		Text:    "Bandyci napadli na twoją karawanę z 6 wozami. Możesz bronić się na dwa sposoby. Który wybierasz?",
		Options: frame("Na pewno ocalisz 3 wozy", "50% szans, że ocalisz wszystkie, i 50%, że żadnego")},
	{ID: "najemnik", Kind: KindGamble, Title: "Zakład z najemnikiem", Options: gambleOptions,
		Text: "Najemnik rzuca monetą. Orzeł: wygrywasz 200 monet. Reszka: tracisz 100. Grasz?",
		Win:  200, Lose: 100},
	{ID: "kon", Kind: KindAnchor, Title: "Koń", Unit: "monet",
		Text:       "Stajenny wyprowadza konia. Ile monet według ciebie jest wart?",
		AnchorText: "Stajenny wyprowadza konia i pyta: „Jest wart więcej czy mniej niż %s monet?”. Ile monet według ciebie jest wart?",
		High:       1200, Low: 40, Reference: 300},
	{ID: "wyscig", Kind: KindCRT, Title: "Wyścig na jarmarku", Confidence: true, Unit: "miejsce",
		Text:    "Bierzesz udział w wyścigu konnym na jarmarku. Wyprzedzasz jeźdźca, który jest na drugim miejscu. Na którym miejscu teraz jesteś?",
		Correct: 2, Intuitive: 1},
	{ID: "dar", Kind: KindFrame, Title: "Dar cechu", Pair: "money", Frame: "gain",
		Text:    "Cech kupiecki daje ci 1000 monet na start i pozwala wybrać dodatek. Który wybierasz?",
		Options: frame("Na pewno dostajesz jeszcze 500 monet", "50% szans, że dostaniesz jeszcze 1000, i 50%, że nic")},
	{ID: "przewoznik", Kind: KindGamble, Title: "Przewoźnik", Options: gambleOptions,
		Text: "Przewoźnik proponuje zakład o rzut monetą. Orzeł: wygrywasz 150 monet. Reszka: tracisz 100. Grasz?",
		Win:  150, Lose: 100},
	{ID: "statek", Kind: KindSunk, Title: "Statek",
		Text:    "W budowę twojego statku handlowego poszło już 900 monet, do końca brakuje 100. Właśnie konkurent zwodował statek znacznie szybszy i tańszy w utrzymaniu. Dokładasz ostatnie 100 monet, żeby skończyć swój?",
		Options: []Option{{"keep", "Tak, kończę statek"}, {"drop", "Nie, przerywam budowę"}}},
	{ID: "mech", Kind: KindCRT, Title: "Mech na stawie", Confidence: true, Unit: "dni",
		Text:    "Mech na stawie co dzień podwaja swoją powierzchnię. Cały staw pokrywa po 48 dniach. Po ilu dniach pokrywa połowę stawu?",
		Correct: 47, Intuitive: 24},
	{ID: "glod", Kind: KindFrame, Title: "Głód w karawanie", Pair: "disease", Frame: "loss",
		Text:    "Głód zagraża 600 osobom w twojej karawanie. Są dwa plany ratunku. Który wybierasz?",
		Options: frame("Na pewno umrze 400 osób", "1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy")},
	{ID: "pierscien", Kind: KindAnchor, Title: "Pierścień", Unit: "monet",
		Text:       "Złotnik pokazuje pierścień z rubinem. Ile monet według ciebie jest wart?",
		AnchorText: "Złotnik pokazuje pierścień z rubinem i pyta: „Jest wart więcej czy mniej niż %s monet?”. Ile monet według ciebie jest wart?",
		High:       800, Low: 30, Reference: 200},
	{ID: "pogoda", Kind: KindGamble, Title: "Zakład o pogodę", Options: gambleOptions,
		Text: "Wróżka zakłada się z tobą, czy jutro będzie padać (szanse pół na pół). Jeśli wygrasz, dostajesz 250 monet. Jeśli przegrasz, tracisz 100. Grasz?",
		Win:  250, Lose: 100},
	{ID: "owce", Kind: KindCRT, Title: "Pasterz", Confidence: true, Unit: "owiec",
		Text:    "Pasterz miał 15 owiec. Wszystkie oprócz 8 padły. Ile owiec mu zostało?",
		Correct: 8, Intuitive: 7},
	{ID: "powodz", Kind: KindFrame, Title: "Powódź", Pair: "wagons", Frame: "loss",
		Text:    "Powódź zagraża 6 wozom twojej karawany. Są dwie drogi ucieczki. Którą wybierasz?",
		Options: frame("Na pewno stracisz 3 wozy", "50% szans, że nie stracisz żadnego, i 50%, że stracisz wszystkie")},
	{ID: "teatr", Kind: KindSunk, Title: "Wędrowna trupa",
		Text:    "Bilet na przedstawienie wędrownej trupy kosztował cię 30 monet. Po godzinie wiadomo już, że jest nudne, a w karczmie obok czekają przyjaciele. Co robisz?",
		Options: []Option{{"keep", "Zostaję do końca"}, {"drop", "Idę do przyjaciół"}}},
	{ID: "dol", Kind: KindCRT, Title: "Grabarz", Confidence: true, Unit: "łokci³",
		Text:    "Grabarz wykopał dół o wymiarach 3 × 3 × 3 łokcie. Ile łokci sześciennych ziemi jest w tym dole?",
		Correct: 0, Intuitive: 27},
	{ID: "brama", Kind: KindGamble, Title: "Zakład u bram miasta", Options: gambleOptions,
		Text: "Strażnik u bram miasta rzuca monetą. Orzeł: wygrywasz 300 monet. Reszka: tracisz 100. Grasz?",
		Win:  300, Lose: 100},
	{ID: "podatek", Kind: KindFrame, Title: "Podatek cechu", Pair: "money", Frame: "loss",
		Text:    "Cech kupiecki daje ci 2000 monet na start, ale część trzeba oddać. Który sposób wybierasz?",
		Options: frame("Na pewno oddajesz 500 monet", "50% szans, że oddasz 1000, i 50%, że nic")},
}
