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
	"disease": "Uratować 200 z 600 osób to to samo, co stracić 400, a szansa 1/3 na ocalenie wszystkich jest w obu wersjach jednakowa. Zmienia się tylko opis: raz mowa o ratunku, raz o śmierci.",
	"money":   "W obu wersjach wybierasz między pewnymi 1500 monetami a rzutem monetą o 1000 albo 2000. Zmienia się tylko opis: raz to dodatek, raz oddawanie.",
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
	{ID: "kowal", Kind: KindCRT, Title: "Miecz i pochwa", Unit: "monet",
		Text:    "Kowal wyciera ręce w fartuch i kładzie na ladzie miecz w pochwie. — Razem 110 monet — mówi. — Sam miecz jest o 100 droższy od pochwy.",
		Ask:     "Ile kosztuje pochwa?",
		Correct: 5, Intuitive: 10,
		Why: "Pochwa za 5, miecz za 105: razem 110, różnica 100. Gdyby pochwa kosztowała 10, miecz kosztowałby 110, a razem wyszłoby 120."},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan", Unit: "monet",
		Text:       "Na targu handlarz rozwija przed tobą dywan i gładzi go dłonią. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Na targu handlarz rozwija przed tobą dywan i mruży oko: — Jak myślisz, wart więcej czy mniej niż %s monet? Cen w tych stronach nie znasz.",
		High:       900, Low: 60},
	{ID: "zaraza", Kind: KindFrame, Title: "Zaraza", Pair: "disease", Frame: "gain",
		Text:    "W wiosce biją dzwony: zaraza zagraża 600 mieszkańcom. Medyk łapie twój wóz za burtę. — Kupcze, ty znasz świat. Mam dwa sposoby leczenia, doradź!",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno uratujesz 200 osób", "1/3 szans, że uratujesz wszystkich, i 2/3, że nikogo")},
	{ID: "karawany", Kind: KindSunk, Title: "Dwa targi",
		Text:    "Jutro dwa targi naraz, a ty masz opłacony stragan na obu: za 100 monet w Złotogrodzie i za 50 w Srebrnej Przystani, gdzie handel idzie lepiej. Pieniędzy nikt nie zwróci.",
		Ask:     "Na który jedziesz?",
		Options: []Option{{"keep", "Do Złotogrodu (stragan za 100 monet)"}, {"drop", "Do Srebrnej Przystani (lepszy handel)"}},
		Why:     "150 monet przepadło, dokądkolwiek pojedziesz. Liczy się już tylko to, gdzie handel idzie lepiej."},
	{ID: "podkowy", Kind: KindCRT, Title: "Kuźnia", Unit: "minut",
		Text:    "Z kuźni bije żar i huk młotów. Majster chwali się, nie przerywając roboty: — U mnie 5 kowali robi 5 podków w 5 minut!",
		Ask:     "Ile minut zajmie 100 kowalom zrobienie 100 podków?",
		Correct: 5, Intuitive: 100,
		Why: "Jeden kowal robi jedną podkowę w 5 minut. Stu kowali zrobi sto podków w tym samym czasie."},
	{ID: "kon", Kind: KindAnchor, Title: "Koń na sprzedaż", Unit: "monet",
		Text:       "Stajenny wyprowadza na plac konia na sprzedaż i klepie go po szyi. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Stajenny wyprowadza na plac konia na sprzedaż i zagaduje: — Jak myślisz, wart więcej czy mniej niż %s monet? Cen w tych stronach nie znasz.",
		High:       1200, Low: 40},
	{ID: "dar", Kind: KindFrame, Title: "Dar cechu", Pair: "money", Frame: "gain",
		Text:    "W mieście starszy cechu kupieckiego ściska ci dłoń. — Na dobry początek 1000 monet od cechu. A do tego wybierz sobie dodatek.",
		Ask:     "Który bierzesz?",
		Options: frame("Na pewno dostajesz jeszcze 500 monet", "50% szans, że dostaniesz jeszcze 1000, i 50%, że nic")},
	{ID: "wyscig", Kind: KindCRT, Title: "Wyścig", Unit: "miejsce",
		Text:    "Miasteczko świętuje i urządza wyścig konny. Dajesz się namówić, wskakujesz na siodło i tuż przed metą wyprzedzasz jeźdźca, który jest drugi.",
		Ask:     "Na którym miejscu teraz jedziesz?",
		Correct: 2, Intuitive: 1,
		Why: "Zajmujesz miejsce tego, kogo wyprzedzasz, czyli drugie. Pierwszy dalej jedzie przed tobą."},
	{ID: "statek", Kind: KindSunk, Title: "Statek",
		Text:    "W porcie stoi kadłub statku, który budujesz na sprzedaż. Poszło już 900 monet, do końca brakuje 100. Cieśla pokazuje brodą sąsiednią pochylnię: konkurent właśnie wystawił statek szybszy i tańszy.",
		Ask:     "Dokładasz ostatnie 100 monet, żeby skończyć swój?",
		Options: []Option{{"keep", "Tak, kończę statek"}, {"drop", "Nie, przerywam budowę"}},
		Why:     "900 monet nie wróci, cokolwiek zrobisz. Zostaje pytanie, czy dokładać 100 do statku, którego nikt nie kupi."},
	{ID: "mech", Kind: KindCRT, Title: "Zielony staw", Unit: "dni",
		Text:    "Poisz konia nad stawem zarośniętym mchem. Stary rybak kręci głową: — Ten mech co dzień podwaja powierzchnię. Cały staw zarósł w 48 dni.",
		Ask:     "Po ilu dniach mech pokrywał połowę stawu?",
		Correct: 47, Intuitive: 24,
		Why: "Mech co dzień się podwaja, więc dzień przed końcem pokrywał połowę stawu. To dzień 47."},
	{ID: "glod", Kind: KindFrame, Title: "Głód na przełęczy", Pair: "disease", Frame: "loss",
		Text:    "Na przełęczy doganiasz 600 pielgrzymów. Zapasy się kończą i grozi im głód. Przewodnik odciąga cię na bok: — Mam dwa plany. Doradź, kupcze.",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno umrze 400 osób", "1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy")},
	{ID: "pierscien", Kind: KindAnchor, Title: "Pierścień z rubinem", Unit: "monet",
		Text:       "Złotnik kładzie na suknie pierścień z rubinem i przysuwa świecę. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Złotnik kładzie na suknie pierścień z rubinem i pyta półgłosem: — Jak myślisz, wart więcej czy mniej niż %s monet? Cen w tych stronach nie znasz.",
		High:       800, Low: 30},
	{ID: "owce", Kind: KindCRT, Title: "Pasterz", Unit: "owiec",
		Text:    "Przy drodze siedzi pasterz z głową w dłoniach. — Miałem 15 owiec — wzdycha. — Wszystkie oprócz 8 padły.",
		Ask:     "Ile owiec mu zostało?",
		Correct: 8, Intuitive: 7,
		Why: "„Wszystkie oprócz 8 padły” znaczy, że 8 żyje. Odejmowanie 15 − 8 odpowiada na inne pytanie: ile padło."},
	{ID: "teatr", Kind: KindSunk, Title: "Wędrowna trupa",
		Text:    "Wieczorem wędrowna trupa gra na rynku. Bilet kosztował 30 monet, a po godzinie ziewasz: nuda. Z karczmy obok dobiega śmiech twoich przyjaciół.",
		Ask:     "Co robisz?",
		Options: []Option{{"keep", "Zostaję do końca"}, {"drop", "Idę do przyjaciół"}},
		Why:     "30 monet przepadło tak czy inaczej. Do wyboru zostaje nudny wieczór albo przyjaciele."},
	{ID: "dol", Kind: KindCRT, Title: "Grabarz", Unit: "łokci³",
		Text:    "Za wsią grabarz opiera się na łopacie i ociera pot z czoła. — Dół gotowy — mówi z dumą. — 3\u00a0na\u00a03\u00a0na\u00a03\u00a0łokcie.",
		Ask:     "Ile ziemi jest w tym dole?",
		Correct: 0, Intuitive: 27,
		Why: "Dół to pusta przestrzeń: ziemię z niego wykopano, więc w środku nie ma jej wcale. 27 to objętość dołu."},
	{ID: "podatek", Kind: KindFrame, Title: "Podatek cechu", Pair: "money", Frame: "loss",
		Text:    "W mieście skarbnik cechu kupieckiego wypłaca ci 2000 monet i od razu wyciąga rękę. — Część wraca do cechu. Jak, to już twój wybór.",
		Ask:     "Jak oddajesz?",
		Options: frame("Na pewno oddajesz 500 monet", "50% szans, że oddasz 1000, i 50%, że nic")},
}
