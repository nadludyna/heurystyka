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
	Study     string  // crt, sunk: where the task comes from. Shown after the game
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

// Opening is how the first stop begins; Bridges are what the road does
// between two stops. A run draws one bridge for each stop after the first, so
// any order of stops reads as one journey, with the logic of a dream.
const Opening = "Ledwie wyjeżdżasz za rogatki."

var Bridges = []string{
	"Droga skręca, choć nie pamiętasz zakrętu.",
	"Jedziesz dalej, a dzień robi się dłuższy, niż powinien.",
	"Za wzgórzem okolica jest już inna, jakby ktoś ją podmienił.",
	"Lejce leżą luźno, a wóz i tak wie, dokąd jechać.",
	"Mgła opada i podnosi się w zupełnie innym miejscu.",
	"Ledwie mrugasz, a słońce stoi już gdzie indziej.",
	"Wóz toczy się sam, a ty łapiesz się na tym, że nie patrzysz na drogę.",
	"Mijasz kamień milowy, na którym nie ma liczby.",
	"Ktoś z naprzeciwka kłania ci się jak znajomemu.",
	"Droga schodzi w dół, choć cały czas jedziesz pod górę.",
	"Kurz opada i okazuje się, że jesteś już gdzie indziej.",
	"Wiatr zmienia kierunek i niesie nowe głosy.",
	"Na chwilę zamykasz oczy. Kiedy je otwierasz, okolica jest inna.",
	"Ślady kół przed tobą wyglądają jak twoje własne.",
	"Jedziesz tak długo, że przestajesz liczyć zakręty.",
}

// Scenarios is the full pool. The order here is also the fallback play order,
// with related items spread out so the player does not notice what is measured.
var Scenarios = []Scenario{
	{ID: "kowal", Kind: KindCRT, Title: "Ostra cena", Unit: "monet",
		Text:    "Pod murem rozłożył się płatnerz. Bez słowa kładzie przed tobą miecz w pochwie, jeszcze ciepły.\n„Razem kosztują 110 monet”, mówi. „Sam miecz jest o 100 monet droższy od pochwy”.",
		Ask:     "Ile kosztuje pochwa?",
		Correct: 5, Intuitive: 10,
		Why:   "Pochwa za 5, miecz za 105: razem 110, różnica 100. Gdyby pochwa kosztowała 10, miecz kosztowałby 110, a razem wyszłoby 120.",
		Study: "W oryginale: kij i piłka za 1,10 dolara (Frederick, 2005)."},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan z dalekich stron", Unit: "monet",
		Text:       "Wjeżdżasz prosto na targ. Handlarz rozwija przed tobą dywan, zanim zdążysz zsiąść z wozu.\nHandlarz milczy i czeka. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Wjeżdżasz prosto na targ. Handlarz rozwija przed tobą dywan, zanim zdążysz zsiąść z wozu.\n„Jak myślisz, jest wart więcej, czy mniej niż %s monet?”, pyta. Cen w tych stronach nie znasz.",
		High:       900, Low: 60},
	{ID: "zaraza", Kind: KindFrame, Title: "Mór", Pair: "disease", Frame: "gain",
		Text:    "Wjeżdżasz do wioski, w której nikt nie wychodzi z domów. Na progu ostatniej chaty czeka medyk i od razu bierze cię za kogoś, kto zna się na rzeczy.\nZaraza zagraża 600 mieszkańcom. Medyk zna dwa sposoby leczenia i prosi cię o radę.",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno uratujesz 200 osób", "1/3 szans, że uratujesz wszystkich, i 2/3, że nikogo")},
	{ID: "karawany", Kind: KindSunk, Title: "Rozstaje",
		Text:    "Stajesz na rozstajach. Drogowskaz przypomina ci o czymś, co widocznie załatwiasz zawczasu.\nJutro są dwa targi i na obu masz już opłacony stragan. W Złotogrodzie kosztował 100 monet, w Srebrnej Przystani 50, ale tam handel idzie lepiej. Pieniędzy nikt nie zwróci.",
		Ask:     "Na który jedziesz?",
		Options: []Option{{"keep", "Do Złotogrodu (stragan za 100 monet)"}, {"drop", "Do Srebrnej Przystani (lepszy handel)"}},
		Why:     "150 monet przepadło, dokądkolwiek pojedziesz. Liczy się już tylko to, gdzie handel idzie lepiej.",
		Study:   "Pierwowzór: dwa opłacone wyjazdy na narty (Arkes i Blumer, 1985)."},
	{ID: "podkowy", Kind: KindCRT, Title: "Sto młotów", Unit: "minut",
		Text:    "Słychać kuźnię, zanim ją widać. Majster dostrzega cię w drzwiach i macha, jakby czekał tu na ciebie od rana.\n„U mnie 5 kowali robi 5 podków w 5 minut”, chwali się. „A teraz ty mi coś powiedz, kupcze”.",
		Ask:     "Ile minut potrzebuje 100 kowali na 100 podków?",
		Correct: 5, Intuitive: 100,
		Why:   "Jeden kowal robi jedną podkowę w 5 minut. Stu kowali zrobi sto podków w tym samym czasie.",
		Study: "W oryginale: 5 maszyn, 5 części, 5 minut (Frederick, 2005)."},
	{ID: "kon", Kind: KindAnchor, Title: "Koń jak malowany", Unit: "monet",
		Text:       "Przy trakcie stoi stajnia. Stajenny wyprowadza konia, jakby wiedział, że nadjeżdżasz.\nKoń jest na sprzedaż. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Przy trakcie stoi stajnia. Stajenny wyprowadza konia, jakby wiedział, że nadjeżdżasz.\n„Jak myślisz, jest wart więcej, czy mniej niż %s monet?”, pyta. Cen w tych stronach nie znasz.",
		High:       1200, Low: 40},
	{ID: "dar", Kind: KindFrame, Title: "Hojny cech", Pair: "money", Frame: "gain",
		Text:    "Wieść o tobie dotarła do miasta przed tobą, choć nikomu nie mówisz, jak się nazywasz. Starszy cechu kupieckiego wychodzi ci naprzeciw z otwartą szkatułą.\nNa powitanie dostajesz 1000 monet. Do tego możesz wybrać jeden z dwóch dodatków.",
		Ask:     "Który bierzesz?",
		Options: frame("Na pewno dostajesz jeszcze 500 monet", "50% szans, że dostaniesz jeszcze 1000, i 50%, że nic")},
	{ID: "wyscig", Kind: KindCRT, Title: "Tuż przed metą", Unit: "miejsce",
		Text:    "W miasteczku trwa święto. Nie pamiętasz, żeby ktoś pytał cię o zgodę, ale siedzisz już w siodle i pędzisz w wyścigu razem z innymi.\nTuż przed metą wyprzedzasz jeźdźca, który jest drugi.",
		Ask:     "Które miejsce teraz zajmujesz?",
		Correct: 2, Intuitive: 1,
		Why:   "Zajmujesz miejsce tego, kogo wyprzedzasz, czyli drugie. Pierwszy dalej jedzie przed tobą.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "statek", Kind: KindSunk, Title: "Kadłub w porcie",
		Text:    "Schodzisz na nabrzeże i poznajesz statek na pochylni. To twój, budujesz go na sprzedaż, choć dopiero teraz sobie o tym przypominasz.\nPoszło już 900 monet, do końca brakuje 100. Tymczasem konkurent wystawił statek szybszy i tańszy.",
		Ask:     "Dokładasz ostatnie 100 monet, żeby skończyć swój?",
		Options: []Option{{"keep", "Tak, kończę statek"}, {"drop", "Nie, przerywam budowę"}},
		Why:     "900 monet nie wróci, cokolwiek zrobisz. Zostaje pytanie, czy dokładać 100 do statku, którego nikt nie kupi.",
		Study:   "Pierwowzór: niedokończony samolot i lepszy samolot konkurenta (Arkes i Blumer, 1985)."},
	{ID: "mech", Kind: KindCRT, Title: "Zielony kożuch", Unit: "dni",
		Text:    "Koń sam skręca do stawu. Na brzegu siedzi rybak z wędką bez haczyka i patrzy na wodę, której nie widać spod rzęsy.\n„Rzęsy co dzień jest dwa razy więcej”, mówi, nie odwracając głowy. „Cały staw zarosła w 48 dni”.",
		Ask:     "Po ilu dniach zarosła połowę stawu?",
		Correct: 47, Intuitive: 24,
		Why:   "Rzęsy co dzień jest dwa razy więcej, więc dzień przed końcem pokrywała połowę stawu. To dzień 47.",
		Study: "W oryginale: lilie wodne na jeziorze (Frederick, 2005)."},
	{ID: "glod", Kind: KindFrame, Title: "Przełęcz Głodu", Pair: "disease", Frame: "loss",
		Text:    "Robi się zimno, bo jesteś już w górach. Na przełęczy doganiasz pielgrzymów, którzy idą coraz wolniej, a ich przewodnik patrzy najpierw na twój wóz, potem na ciebie.\nGłód grozi 600 pielgrzymom. Przewodnik ma dwa plany i pyta cię o zdanie.",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno umrze 400 osób", "1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy")},
	{ID: "pierscien", Kind: KindAnchor, Title: "Czerwone oczko", Unit: "monet",
		Text:       "W portowym mieście pachnie solą. Złotnik wciąga cię do warsztatu, zamyka drzwi na zasuwę i dopiero wtedy kładzie przed tobą pierścień z rubinem.\nZłotnik milczy i czeka. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "W portowym mieście pachnie solą. Złotnik wciąga cię do warsztatu, zamyka drzwi na zasuwę i dopiero wtedy kładzie przed tobą pierścień z rubinem.\n„Jak myślisz, jest wart więcej, czy mniej niż %s monet?”, pyta. Cen w tych stronach nie znasz.",
		High:       800, Low: 30},
	{ID: "owce", Kind: KindCRT, Title: "Zły rok pasterza", Unit: "owiec",
		Text:    "Na kamieniu przy drodze siedzi pasterz i liczy coś na palcach, raz po raz od nowa.\n„Miałem 15 owiec”, mówi. „Wszystkie oprócz 8 padły”.",
		Ask:     "Ile owiec mu zostało?",
		Correct: 8, Intuitive: 7,
		Why:   "„Wszystkie oprócz 8 padły” znaczy, że 8 żyje. Odejmowanie 15 − 8 odpowiada na inne pytanie: ile padło.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "teatr", Kind: KindSunk, Title: "Długi wieczór",
		Text:    "Zapada wieczór i na rynku staje scena. Gra wędrowna trupa, a ty masz miejsce w pierwszym rzędzie.\nBilet kosztował 30 monet, ale po godzinie już wiesz, że jest nudno. W karczmie obok siedzą twoi przyjaciele.",
		Ask:     "Co robisz?",
		Options: []Option{{"keep", "Zostaję do końca"}, {"drop", "Idę do przyjaciół"}},
		Why:     "30 monet przepadło tak czy inaczej. Do wyboru zostaje nudny wieczór albo przyjaciele.",
		Study:   "Pierwowzór: opłacony bilet do teatru (Arkes i Blumer, 1985)."},
	{ID: "dol", Kind: KindCRT, Title: "Duma grabarza", Unit: "łokci³",
		Text:    "Przy drodze ktoś pogwizduje. To grabarz opiera się na łopacie, zadowolony jak po żniwach, i pokazuje ci swoją robotę.\n„Dół 3\u00a0na\u00a03\u00a0na\u00a03\u00a0łokcie”, mówi z dumą. „Równiutki”.",
		Ask:     "Ile ziemi jest w tym dole?",
		Correct: 0, Intuitive: 27,
		Why:   "Dół to pusta przestrzeń: ziemię z niego wykopano, więc w środku nie ma jej wcale. 27 to objętość dołu.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "podatek", Kind: KindFrame, Title: "Cech daje, cech bierze", Pair: "money", Frame: "loss",
		Text:    "U bram miasta czeka cech kupiecki. Skarbnik otwiera księgę, w której jest już twoje imię.\nCech wypłaca ci 2000 monet, ale część musisz od razu oddać. Możesz wybrać, w jaki sposób.",
		Ask:     "Jak oddajesz?",
		Options: frame("Na pewno oddajesz 500 monet", "50% szans, że oddasz 1000, i 50%, że nic")},
}
