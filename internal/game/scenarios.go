// Package game holds the scenarios of the game, builds a randomized run for
// each player and, at the end, goes through the player's answers.
package game

// Kind of a scenario. Each kind is one effect.
const (
	KindCRT    = "crt"    // a riddle where the first answer that comes to mind is wrong (a number, or one of its options)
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
	Right     string  // crt with options: the value of the correct option
	First     string  // crt with options: the value of the typical fast wrong option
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
	"money":   "Dar i podatek",
}

// PairNotes says, after the game, why the two versions of a pair are the same choice.
var PairNotes = map[string]string{
	"disease": "Ocalić 200 z 600 osób to to samo, co stracić 400, a szansa 1/3 na ocalenie wszystkich jest w obu wersjach jednakowa. Zmienia się tylko opis: raz mowa o ratunku, raz o śmierci.",
	"money":   "W obu wersjach wybierasz między pewnymi 1500 monetami a rzutem monetą o 1000 albo 2000. Zmienia się tylko opis: raz to dodatek do 1000, raz podatek od 2000.",
}

// PairStudies says, after the game, what the published experiment behind a pair found.
var PairStudies = map[string]string{
	"disease": "W badaniu Tversky’ego i Kahnemana (1981) pewną opcję wybrało 72% osób, gdy mowa była o uratowanych, i tylko 22%, gdy o zmarłych.",
	"money":   "W badaniu Kahnemana i Tversky’ego (1979) pewną opcję wybrało 84% osób, gdy mowa była o dodatku, i tylko 31%, gdy o oddawaniu.",
}

// frame gives a framing item its two options: the sure one and the risky one.
func frame(sure, risky string) []Option { return []Option{{"sure", sure}, {"risky", risky}} }

// Scenarios is the full pool: ten riddles of the Cognitive Reflection Test,
// which make the score, and ten situations that show three tricks. The order
// here is also the fallback play order, a riddle every other stop.
var Scenarios = []Scenario{
	{ID: "kowal", Kind: KindCRT, Title: "Ostra cena", Unit: "monet",
		Text:    "Pod murem miasta płatnerz sprzedaje broń.\n„Miecz i pochwa kosztują razem 110 monet”, mówi. „Miecz jest o 100 monet droższy od pochwy”.",
		Ask:     "Ile kosztuje pochwa?",
		Correct: 5, Intuitive: 10,
		Why:   "Pochwa za 5, miecz za 105: razem 110, różnica 100. Gdyby pochwa kosztowała 10, miecz kosztowałby 110, a razem wyszłoby 120.",
		Study: "W oryginale: kij i piłka za 1,10 dolara (Frederick, 2005)."},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan z dalekich stron", Unit: "monet",
		Text:       "Na targu handlarz rozwija przed tobą dywan.\nHandlarz czeka, co powiesz. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Na targu handlarz rozwija przed tobą dywan.\n„Jest wart więcej czy mniej niż %s monet?”, pyta. Cen w tych stronach nie znasz.",
		High:       900, Low: 60},
	{ID: "beczka", Kind: KindCRT, Title: "Beczka wody", Unit: "dni",
		Text:    "Na postoju dzielisz beczkę wody z innym woźnicą.\nTwój koń wypija całą beczkę w 6 dni, a jego koń w 12 dni.",
		Ask:     "W ile dni oba konie razem wypiją jedną beczkę?",
		Correct: 4, Intuitive: 9,
		Why:   "Twój koń wypija dziennie 1/6 beczki, drugi 1/12, razem 3/12, czyli 1/4 beczki. Starczy jej na 4 dni. 9 to średnia z 6 i 12, a dwa konie piją szybciej niż jeden.",
		Study: "W oryginale: John i Mary piją beczkę wody (Toplak, West i Stanovich, 2014)."},
	{ID: "zaraza", Kind: KindFrame, Title: "Mór", Pair: "disease", Frame: "gain",
		Text:    "We wsi przy drodze szaleje zaraza, a miejscowy medyk prosi cię o radę.\nChoroba zagraża 600 mieszkańcom. Medyk zna dwa sposoby leczenia.",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno ocaleje 200 osób", "1/3 szans, że ocaleją wszyscy, i 2/3, że nikt")},
	{ID: "podkowy", Kind: KindCRT, Title: "Sto młotów", Unit: "minut",
		Text:    "Zatrzymujesz się w kuźni, żeby podkuć konia.\n„U mnie 5 kowali robi 5 podków w 5 minut”, chwali się majster.",
		Ask:     "Ile minut potrzebuje 100 kowali na 100 podków?",
		Correct: 5, Intuitive: 100,
		Why:   "Jeden kowal robi jedną podkowę w 5 minut. Stu kowali zrobi sto podków w tym samym czasie.",
		Study: "W oryginale: 5 maszyn, 5 części, 5 minut (Frederick, 2005)."},
	{ID: "karawany", Kind: KindSunk, Title: "Rozstaje",
		Text:    "Dojeżdżasz do rozstajów.\nNa jutro masz opłacone stragany na dwóch targach, a zdążysz tylko na jeden. W Złotogrodzie stragan kosztował 100 monet, w Srebrnej Przystani 50, ale tam handel idzie lepiej. Pieniędzy nikt nie zwróci.",
		Ask:     "Na który targ jedziesz?",
		Options: []Option{{"keep", "Do Złotogrodu (stragan za 100 monet)"}, {"drop", "Do Srebrnej Przystani (lepszy handel)"}},
		Why:     "150 monet przepadło, dokądkolwiek pojedziesz. Liczy się już tylko to, gdzie handel idzie lepiej.",
		Study:   "Pierwowzór: dwa opłacone wyjazdy na narty (Arkes i Blumer, 1985)."},
	{ID: "kolejka", Kind: KindCRT, Title: "Kolejka do bramy", Unit: "osób",
		Text:    "Przed bramą miasta stoi długa kolejka i ustawiasz się w niej.\nPo chwili widzisz, że jesteś 15. licząc od początku i 15. licząc od końca.",
		Ask:     "Ile osób stoi w kolejce?",
		Correct: 29, Intuitive: 30,
		Why:   "Przed tobą stoi 14 osób, za tobą 14, a ty w środku: 14 + 14 + 1 = 29. W rachunku 15 + 15 liczysz siebie dwa razy.",
		Study: "W oryginale: uczeń z 15. oceną od góry i 15. od dołu (Toplak, West i Stanovich, 2014)."},
	{ID: "kon", Kind: KindAnchor, Title: "Koń jak malowany", Unit: "monet",
		Text:       "Przy trakcie stajenny wyprowadza konia na sprzedaż.\nStajenny czeka, co powiesz. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Przy trakcie stajenny wyprowadza konia na sprzedaż.\n„Jest wart więcej czy mniej niż %s monet?”, pyta. Cen w tych stronach nie znasz.",
		High:       1200, Low: 40},
	{ID: "wyscig", Kind: KindCRT, Title: "Tuż przed metą", Unit: "miejsce",
		Text:    "W miasteczku po drodze trwa wyścig konny i stajesz do niego razem z innymi.\nTuż przed metą wyprzedzasz jeźdźca, który jest drugi.",
		Ask:     "Które miejsce teraz zajmujesz?",
		Correct: 2, Intuitive: 1,
		Why:   "Zajmujesz miejsce tego, kogo wyprzedzasz, czyli drugie. Pierwszy dalej jedzie przed tobą.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "dar", Kind: KindFrame, Title: "Hojny cech", Pair: "money", Frame: "gain",
		Text:    "W mieście wita cię cech kupiecki.\nNa powitanie dostajesz 1000 monet. Do tego możesz wybrać jeden z dwóch dodatków.",
		Ask:     "Który bierzesz?",
		Options: frame("Na pewno dostajesz jeszcze 500 monet", "50% szans, że dostaniesz jeszcze 1000, i 50%, że nic")},
	{ID: "swinia", Kind: KindCRT, Title: "Świnia na sprzedaż", Unit: "monet",
		Text:    "Na wiejskim targu handlujesz świnią.\nKupujesz ją za 60 monet i sprzedajesz za 70. Potem odkupujesz ją za 80 i sprzedajesz za 90.",
		Ask:     "Ile monet w sumie zarabiasz?",
		Correct: 20, Intuitive: 10,
		Why:   "To dwa osobne interesy: 70 − 60 = 10 i 90 − 80 = 10. Razem 20 monet. Odkupienie za 80 to nowy zakup, a nie strata.",
		Study: "W oryginale: mężczyzna kupuje i sprzedaje świnię za dolary (Toplak, West i Stanovich, 2014)."},
	{ID: "statek", Kind: KindSunk, Title: "Kadłub w porcie",
		Text:    "W porcie szkutnik buduje dla ciebie statek na sprzedaż.\nPoszło już 900 monet, do końca brakuje 100. Tymczasem konkurencja wystawiła statek szybszy i tańszy od twojego.",
		Ask:     "Dokładasz ostatnie 100 monet, żeby skończyć swój?",
		Options: []Option{{"keep", "Tak, kończę statek"}, {"drop", "Nie, przerywam budowę"}},
		Why:     "900 monet nie wróci, cokolwiek zrobisz. Zostaje pytanie, czy dokładać 100 do statku, którego nikt nie kupi.",
		Study:   "Pierwowzór: niedokończony samolot i lepszy samolot konkurenta (Arkes i Blumer, 1985)."},
	{ID: "mech", Kind: KindCRT, Title: "Zielony kożuch", Unit: "dni",
		Text:    "Mijasz staw zarośnięty rzęsą, nad którym siedzi rybak.\n„Rzęsy co dzień jest dwa razy więcej”, mówi. „Cały staw zarosła w 48 dni”.",
		Ask:     "Po ilu dniach rzęsa zarosła połowę stawu?",
		Correct: 47, Intuitive: 24,
		Why:   "Rzęsy co dzień jest dwa razy więcej, więc dzień przed końcem pokrywała połowę stawu. To dzień 47.",
		Study: "W oryginale: lilie wodne na jeziorze (Frederick, 2005)."},
	{ID: "pierscien", Kind: KindAnchor, Title: "Czerwone oczko", Unit: "monet",
		Text:       "W warsztacie przy rynku złotnik pokazuje ci pierścień z rubinem.\nZłotnik czeka, co powiesz. Cen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "W warsztacie przy rynku złotnik pokazuje ci pierścień z rubinem.\n„Jest wart więcej czy mniej niż %s monet?”, pyta. Cen w tych stronach nie znasz.",
		High:       800, Low: 30},
	{ID: "owce", Kind: KindCRT, Title: "Zły rok pasterza", Unit: "owiec",
		Text:    "Przy drodze siedzi zmartwiony pasterz.\n„Miałem 15 owiec”, mówi. „Wszystkie oprócz 8 padły”.",
		Ask:     "Ile owiec mu zostało?",
		Correct: 8, Intuitive: 7,
		Why:   "„Wszystkie oprócz 8 padły” znaczy, że 8 żyje. Odejmowanie 15 − 8 odpowiada na inne pytanie: ile padło.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "glod", Kind: KindFrame, Title: "Przełęcz Głodu", Pair: "disease", Frame: "loss",
		Text:    "Na przełęczy doganiasz pielgrzymów bez jedzenia, a ich przewodnik pyta cię o zdanie.\nGłód grozi 600 pielgrzymom. Przewodnik ma dwa plany.",
		Ask:     "Który plan mu radzisz?",
		Options: frame("Na pewno umrze 400 osób", "1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy")},
	{ID: "zboze", Kind: KindCRT, Title: "Zapas zboża",
		Text:    "W spichlerzu robisz zapas zboża na cały rok.\nNa początku roku kupujesz zboże za 8000 monet. Pół roku później jest warte o 50% mniej. Przez następne trzy miesiące jego cena rośnie o 75%.",
		Ask:     "Jak teraz wychodzisz na tym zbożu?",
		Options: []Option{{"even", "Wychodzę na zero"}, {"ahead", "Jestem na plusie"}, {"behind", "Jestem na minusie"}},
		Right:   "behind", First: "ahead",
		Why:   "Po spadku o 50% zboże jest warte 4000. Wzrost o 75% liczy się od 4000, a nie od 8000: to 3000 więcej, razem 7000. Tracisz 1000 monet.",
		Study: "W oryginale: 8000 dolarów w akcjach w 2008 roku (Toplak, West i Stanovich, 2014)."},
	{ID: "teatr", Kind: KindSunk, Title: "Długi wieczór",
		Text:    "Wieczorem na rynku gra wędrowna trupa, a ty siedzisz w pierwszym rzędzie.\nBilet kosztował 30 monet, ale po godzinie wiesz już, że jest nudno. W karczmie obok siedzą twoi przyjaciele.",
		Ask:     "Co robisz?",
		Options: []Option{{"keep", "Zostaję do końca"}, {"drop", "Idę do przyjaciół"}},
		Why:     "30 monet przepadło tak czy inaczej. Do wyboru zostaje nudny wieczór albo przyjaciele.",
		Study:   "Pierwowzór: opłacony bilet do teatru (Arkes i Blumer, 1985)."},
	{ID: "dol", Kind: KindCRT, Title: "Duma grabarza", Unit: "łokci³",
		Text:    "Grabarz przy drodze z dumą pokazuje ci swoją robotę.\n„Dół 3\u00a0na\u00a03\u00a0na\u00a03\u00a0łokcie”, mówi. „Równiutki”.",
		Ask:     "Ile ziemi jest w tym dole?",
		Correct: 0, Intuitive: 27,
		Why:   "Dół to pusta przestrzeń: ziemię z niego wykopano, więc w środku nie ma jej wcale. 27 to objętość dołu.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "podatek", Kind: KindFrame, Title: "Książęcy poborca", Pair: "money", Frame: "loss",
		Text:    "Na zamku książę oddaje ci stary dług.\nDostajesz 2000 monet, ale poborca od razu żąda podatku i pozwala ci wybrać, jak go zapłacisz.",
		Ask:     "Jak płacisz?",
		Options: frame("Na pewno oddajesz 500 monet", "50% szans, że oddasz 1000, i 50%, że nic")},
}
