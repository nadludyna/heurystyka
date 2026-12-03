// Package game holds the scenarios of the game, builds a randomized run for
// each player and, at the end, goes through the player's answers.
package game

// Kind of a scenario. Each kind is one effect.
const (
	KindCRT    = "crt"    // a riddle where the first answer that comes to mind is wrong (numeric answer)
	KindAnchor = "anchor" // an estimate after a high, a low or no number (numeric answer)
	KindFrame  = "frame"  // the same choice told as a gain or as a loss ("sure" / "risky")
	KindSunk   = "sunk"   // keep paying for a lost cause ("keep") or not ("drop")
)

// Anchor variants. Every player gets each variant once, on a different item.
const (
	VariantHigh    = "high"
	VariantLow     = "low"
	VariantControl = "control" // no number in the question
)

// Option is one button the player can press.
type Option struct {
	Value string `json:"value"`
	Label string `json:"label"`
}

// Scenario is one item of the journey. Everything except the id, title, text,
// question, options and unit is the answer key and leaves the server only after the game
// (see Step and Review).
type Scenario struct {
	ID         string
	Kind       string
	Title      string
	Text       string // the situation; for anchor items, without a number
	Ask        string // the question, shown apart from the situation
	AnchorText string // anchor items: text with %s for the number
	Options    []Option
	Unit       string // numeric items: what the number counts, shown next to the input

	Correct   float64 // crt
	Intuitive float64 // crt: the typical fast wrong answer
	Why       string  // crt: why the correct answer is correct; sunk: why the money paid does not count. Shown after the game
	High      float64 // anchor
	Low       float64 // anchor
	Pair      string  // frame: id shared by the gain and loss version
	Frame     string  // frame: "gain" or "loss"
}

// PairTitles names the framing pairs after the game and on the statistics page.
var PairTitles = map[string]string{
	"disease": "Zaraza i głód",
	"money":   "Dar i podatek cechu",
}

// PairNotes says, after the game, why the two versions of a pair are the same choice.
var PairNotes = map[string]string{
	"disease": "Z 600 osób uratować 200 to to samo, co stracić 400, a szansa 1/3 na wszystkich jest w obu wersjach ta sama. Różni się tylko opis: raz jako ratunek, raz jako śmierć.",
	"money":   "W obu wersjach wybierasz między pewnymi 1500 monet a rzutem: 1000 albo 2000. Różni się tylko opis: raz jako dodatek, raz jako oddawanie.",
}

// PairStudies says, after the game, what the published experiment behind a pair found.
var PairStudies = map[string]string{
	"disease": "W badaniu Tversky’ego i Kahnemana (1981) pewną opcję wybrało 72% osób, gdy mowa była o uratowanych, i tylko 22%, gdy o zmarłych.",
	"money":   "W badaniu Kahnemana i Tversky’ego (1979) pewną opcję wybrało 84% osób, gdy mowa była o dodatku, i tylko 31%, gdy o oddawaniu.",
}

// frame gives a framing item its two options: the sure one and the risky one.
func frame(sure, risky string) []Option { return []Option{{"sure", sure}, {"risky", risky}} }

// Scenarios is the full pool. The order here is also the fallback play order,
// with related items spread out so the player does not notice what is measured.
var Scenarios = []Scenario{
	{ID: "kowal", Kind: KindCRT, Title: "Kowal", Unit: "monet",
		Text:    "Miecz i pochwa kosztują razem 110 monet. Miecz jest o 100 droższy od pochwy.",
		Ask:     "Ile kosztuje pochwa?",
		Correct: 5, Intuitive: 10,
		Why: "Pochwa 5, miecz 105: razem 110, a różnica 100. Przy pochwie za 10 miecz kosztowałby 110, a razem wyszłoby 120."},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan", Unit: "monet",
		Text:       "Handlarz rozwija przed tobą dywan. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Handlarz rozwija przed tobą dywan. Cen w tych stronach nie znasz, a on pyta: „Wart więcej czy mniej niż %s monet?”",
		High:       900, Low: 60},
	{ID: "zaraza", Kind: KindFrame, Title: "Zaraza", Pair: "disease", Frame: "gain",
		Text:    "Wjeżdżasz do wioski, w której zaraza zagraża 600 mieszkańcom. Medyk zna dwa sposoby leczenia i prosi cię o radę.",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno uratujesz 200 osób", "1/3 szans, że uratujesz wszystkich, i 2/3, że nikogo")},
	{ID: "karawany", Kind: KindSunk, Title: "Dwie karawany",
		Text:    "Masz opłacone miejsca w dwóch karawanach: za 100 monet do Złotogrodu i za 50 do Srebrnej Przystani, gdzie targ jest lepszy. Obie wyruszają tego samego ranka, a pieniędzy nikt nie zwróci.",
		Ask:     "Z którą jedziesz?",
		Options: []Option{{"keep", "Do Złotogrodu (miejsce za 100 monet)"}, {"drop", "Do Srebrnej Przystani (lepszy targ)"}},
		Why:     "150 monet przepadło, niezależnie od tego, którą karawanę wybierzesz. Liczy się już tylko, gdzie czeka lepszy targ."},
	{ID: "podkowy", Kind: KindCRT, Title: "Podkowy", Unit: "minut",
		Text:    "5 kowali robi 5 podków w 5 minut.",
		Ask:     "Ile zajmie 100 kowalom zrobienie 100 podków?",
		Correct: 5, Intuitive: 100,
		Why: "Każdy kowal robi jedną podkowę w 5 minut. 100 kowali zrobi 100 podków w tym samym czasie."},
	{ID: "kon", Kind: KindAnchor, Title: "Koń", Unit: "monet",
		Text:       "Stajenny wyprowadza konia na sprzedaż. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Stajenny wyprowadza konia na sprzedaż. Cen w tych stronach nie znasz, a on pyta: „Wart więcej czy mniej niż %s monet?”",
		High:       1200, Low: 40},
	{ID: "dar", Kind: KindFrame, Title: "Dar cechu", Pair: "money", Frame: "gain",
		Text:    "Cech kupiecki daje ci na start 1000 monet. Do tego wybierasz jeden z dwóch dodatków.",
		Ask:     "Który bierzesz?",
		Options: frame("Na pewno dostajesz jeszcze 500 monet", "50% szans, że dostaniesz jeszcze 1000, i 50%, że nic")},
	{ID: "wyscig", Kind: KindCRT, Title: "Wyścig na jarmarku", Unit: "miejsce",
		Text:    "Ścigasz się konno na jarmarku. Wyprzedzasz jeźdźca, który jest drugi.",
		Ask:     "Które miejsce teraz zajmujesz?",
		Correct: 2, Intuitive: 1,
		Why: "Zajmujesz miejsce tego, kogo wyprzedzasz, czyli drugie. Pierwszy jedzie dalej przed tobą."},
	{ID: "statek", Kind: KindSunk, Title: "Statek",
		Text:    "Budujesz statek na sprzedaż. Poszło już 900 monet, do końca brakuje 100. Właśnie inny szkutnik wystawił szybszy i tańszy.",
		Ask:     "Dokładasz ostatnie 100 monet, żeby skończyć swój?",
		Options: []Option{{"keep", "Tak, kończę statek"}, {"drop", "Nie, przerywam budowę"}},
		Why:     "900 monet nie wróci, cokolwiek zrobisz. Pytanie brzmi tylko, czy warto dać jeszcze 100 na statek, którego nikt nie kupi, skoro obok stoi szybszy i tańszy."},
	{ID: "mech", Kind: KindCRT, Title: "Mech na stawie", Unit: "dni",
		Text:    "Mech na stawie co dzień podwaja powierzchnię. Po 48 dniach pokrywa cały staw.",
		Ask:     "Po ilu dniach pokrywał połowę?",
		Correct: 47, Intuitive: 24,
		Why: "Skoro mech co dzień się podwaja, dzień przed całym stawem pokrywał połowę: dzień 47."},
	{ID: "glod", Kind: KindFrame, Title: "Głód", Pair: "disease", Frame: "loss",
		Text:    "Idziesz przez góry z 600 pielgrzymami, którym grozi głód. Przewodnik ma dwa plany i pyta cię o zdanie.",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno umrze 400 osób", "1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy")},
	{ID: "pierscien", Kind: KindAnchor, Title: "Pierścień", Unit: "monet",
		Text:       "Złotnik pokazuje pierścień z rubinem. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Złotnik pokazuje pierścień z rubinem. Cen w tych stronach nie znasz, a on pyta: „Wart więcej czy mniej niż %s monet?”",
		High:       800, Low: 30},
	{ID: "owce", Kind: KindCRT, Title: "Pasterz", Unit: "owiec",
		Text:    "Pasterz miał 15 owiec. Wszystkie oprócz 8 padły.",
		Ask:     "Ile mu zostało?",
		Correct: 8, Intuitive: 7,
		Why: "„Wszystkie oprócz 8 padły” znaczy, że 8 przeżyło. Odejmowanie 15 − 8 odpowiada na inne pytanie."},
	{ID: "teatr", Kind: KindSunk, Title: "Wędrowna trupa",
		Text:    "Bilet na występ wędrownej trupy kosztował 30 monet. Po godzinie już wiesz, że jest nudny, a w karczmie obok czekają przyjaciele.",
		Ask:     "Co robisz?",
		Options: []Option{{"keep", "Zostaję do końca"}, {"drop", "Idę do przyjaciół"}},
		Why:     "30 monet przepadło tak czy inaczej. Zostaje sam wybór: nudny wieczór albo przyjaciele."},
	{ID: "dol", Kind: KindCRT, Title: "Grabarz", Unit: "łokci³",
		Text:    "Grabarz wykopał dół o wymiarach 3\u00a0×\u00a03\u00a0×\u00a03\u00a0łokcie.",
		Ask:     "Ile ziemi jest w tym dole?",
		Correct: 0, Intuitive: 27,
		Why: "Dół to pusta przestrzeń: ziemię z niego wykopano, więc w dole nie ma jej wcale. 27 to objętość dołu."},
	{ID: "podatek", Kind: KindFrame, Title: "Podatek cechu", Pair: "money", Frame: "loss",
		Text:    "Cech kupiecki daje ci na start 2000 monet, ale część musisz oddać. Sposób wybierasz ty.",
		Ask:     "Jak oddajesz?",
		Options: frame("Na pewno oddajesz 500 monet", "50% szans, że oddasz 1000, i 50%, że nic")},
}
