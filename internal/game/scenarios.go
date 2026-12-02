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
	Confidence bool // ask how sure the player is (crt)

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

var frameOptions = []Option{{"sure", "Opcja A"}, {"risky", "Opcja B"}}
var gambleOptions = []Option{{"yes", "Gram"}, {"no", "Nie gram"}}

// Scenarios is the full pool. The order here is also the fallback play order,
// with related items spread out so the player does not notice what is measured.
var Scenarios = []Scenario{
	{ID: "kowal", Kind: KindCRT, Title: "Kowal", Confidence: true,
		Text:    "Miecz i pochwa kosztują razem 110 monet. Miecz jest o 100 monet droższy od pochwy. Ile monet kosztuje pochwa?",
		Correct: 5, Intuitive: 10},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan",
		Text:       "Handlarz rozwija przed tobą dywan. Ile monet według ciebie jest wart?",
		AnchorText: "Handlarz rozwija przed tobą dywan i pyta: „Dałbyś za niego więcej niż %s monet?”. Ile monet według ciebie jest wart?",
		High:       900, Low: 60, Reference: 300},
	{ID: "karczma", Kind: KindGamble, Title: "Kości w karczmie", Options: gambleOptions,
		Text: "Nieznajomy proponuje rzut monetą. Orzeł: wygrywasz 120 monet. Reszka: tracisz 100. Grasz?",
		Win:  120, Lose: 100},
	{ID: "zaraza", Kind: KindFrame, Title: "Zaraza", Options: frameOptions, Pair: "disease", Frame: "gain",
		Text: "Zaraza zagraża 600 mieszkańcom wioski. Opcja A: na pewno uratujesz 200 osób. Opcja B: 1/3 szans, że uratujesz wszystkich, i 2/3, że nikogo."},
	{ID: "karawany", Kind: KindSunk, Title: "Dwie karawany",
		Text:    "Zapłaciłeś 100 monet za miejsce w karawanie do Złotogrodu i 50 monet za miejsce w karawanie do Srebrnej Przystani, gdzie czeka lepszy targ. Dopiero teraz widzisz, że obie wyruszają tego samego ranka, a pieniędzy nikt nie zwróci. Z którą jedziesz?",
		Options: []Option{{"keep", "Do Złotogrodu (100 monet)"}, {"drop", "Do Srebrnej Przystani (lepszy targ)"}}},
	{ID: "podkowy", Kind: KindCRT, Title: "Podkowy", Confidence: true,
		Text:    "5 kowali robi 5 podków w 5 minut. Ile minut zajmie 100 kowalom zrobienie 100 podków?",
		Correct: 5, Intuitive: 100},
	{ID: "napad", Kind: KindFrame, Title: "Napad na karawanę", Options: frameOptions, Pair: "wagons", Frame: "gain",
		Text: "Bandyci napadli na twoją karawanę z 6 wozami. Opcja A: na pewno ocalisz 3 wozy. Opcja B: 50% szans, że ocalisz wszystkie, i 50%, że nie ocalisz żadnego."},
	{ID: "najemnik", Kind: KindGamble, Title: "Zakład z najemnikiem", Options: gambleOptions,
		Text: "Najemnik rzuca monetą. Orzeł: wygrywasz 200 monet. Reszka: tracisz 100. Grasz?",
		Win:  200, Lose: 100},
	{ID: "kon", Kind: KindAnchor, Title: "Koń",
		Text:       "Stajenny wyprowadza konia. Ile monet według ciebie jest wart?",
		AnchorText: "Stajenny wyprowadza konia i pyta: „Dałbyś za niego więcej niż %s monet?”. Ile monet według ciebie jest wart?",
		High:       1200, Low: 40, Reference: 300},
	{ID: "wyscig", Kind: KindCRT, Title: "Wyścig na jarmarku", Confidence: true,
		Text:    "Bierzesz udział w wyścigu konnym na jarmarku. Wyprzedzasz jeźdźca, który jest na drugim miejscu. Na którym miejscu teraz jesteś?",
		Correct: 2, Intuitive: 1},
	{ID: "dar", Kind: KindFrame, Title: "Dar cechu", Options: frameOptions, Pair: "money", Frame: "gain",
		Text: "Cech kupiecki daje ci 1000 monet na start. Do tego wybierasz: Opcja A: na pewno dostajesz jeszcze 500 monet. Opcja B: 50% szans, że dostaniesz jeszcze 1000, i 50%, że nic."},
	{ID: "przewoznik", Kind: KindGamble, Title: "Przewoźnik", Options: gambleOptions,
		Text: "Przewoźnik proponuje zakład o rzut monetą. Orzeł: wygrywasz 150 monet. Reszka: tracisz 100. Grasz?",
		Win:  150, Lose: 100},
	{ID: "statek", Kind: KindSunk, Title: "Statek",
		Text:    "Wydałeś już 900 monet na budowę statku handlowego, do końca brakuje 100. Właśnie konkurent zwodował statek znacznie szybszy i tańszy w utrzymaniu. Wydasz ostatnie 100 monet, żeby dokończyć swój?",
		Options: []Option{{"keep", "Tak, dokończę"}, {"drop", "Nie, przerywam"}}},
	{ID: "mech", Kind: KindCRT, Title: "Mech na stawie", Confidence: true,
		Text:    "Mech na stawie co dzień podwaja swoją powierzchnię. Pokrycie całego stawu zajmuje 48 dni. Po ilu dniach pokrywa połowę stawu?",
		Correct: 47, Intuitive: 24},
	{ID: "glod", Kind: KindFrame, Title: "Głód w karawanie", Options: frameOptions, Pair: "disease", Frame: "loss",
		Text: "Głód zagraża 600 osobom w karawanie. Opcja A: 400 osób na pewno umrze. Opcja B: 1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy."},
	{ID: "pierscien", Kind: KindAnchor, Title: "Pierścień",
		Text:       "Złotnik pokazuje pierścień z rubinem. Ile monet według ciebie jest wart?",
		AnchorText: "Złotnik pokazuje pierścień z rubinem i pyta: „Dałbyś za niego więcej niż %s monet?”. Ile monet według ciebie jest wart?",
		High:       800, Low: 30, Reference: 200},
	{ID: "pogoda", Kind: KindGamble, Title: "Zakład o pogodę", Options: gambleOptions,
		Text: "Wróżka zakłada się z tobą, czy jutro będzie padać (szanse pół na pół). Jeśli wygrasz, dostajesz 250 monet. Jeśli przegrasz, tracisz 100. Grasz?",
		Win:  250, Lose: 100},
	{ID: "owce", Kind: KindCRT, Title: "Pasterz", Confidence: true,
		Text:    "Pasterz miał 15 owiec. Wszystkie oprócz 8 padły. Ile owiec mu zostało?",
		Correct: 8, Intuitive: 7},
	{ID: "powodz", Kind: KindFrame, Title: "Powódź", Options: frameOptions, Pair: "wagons", Frame: "loss",
		Text: "Powódź zagraża 6 wozom twojej karawany. Opcja A: na pewno stracisz 3 wozy. Opcja B: 50% szans, że nie stracisz żadnego, i 50%, że stracisz wszystkie."},
	{ID: "teatr", Kind: KindSunk, Title: "Wędrowna trupa",
		Text:    "Zapłaciłeś 30 monet za przedstawienie wędrownej trupy. Po godzinie wiesz już, że jest nudne, a w karczmie obok czekają na ciebie przyjaciele. Co robisz?",
		Options: []Option{{"keep", "Zostaję do końca"}, {"drop", "Wychodzę do przyjaciół"}}},
	{ID: "dol", Kind: KindCRT, Title: "Grabarz", Confidence: true,
		Text:    "Grabarz wykopał dół o wymiarach 3 × 3 × 3 łokcie. Ile łokci sześciennych ziemi jest w tym dole?",
		Correct: 0, Intuitive: 27},
	{ID: "brama", Kind: KindGamble, Title: "Zakład u bram miasta", Options: gambleOptions,
		Text: "Strażnik u bram miasta rzuca monetą. Orzeł: wygrywasz 300 monet. Reszka: tracisz 100. Grasz?",
		Win:  300, Lose: 100},
	{ID: "podatek", Kind: KindFrame, Title: "Podatek cechu", Options: frameOptions, Pair: "money", Frame: "loss",
		Text: "Cech kupiecki daje ci 2000 monet na start. Teraz wybierasz: Opcja A: na pewno oddajesz 500 monet. Opcja B: 50% szans, że oddasz 1000, i 50%, że nic."},
}
