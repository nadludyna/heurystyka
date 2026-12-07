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
	"disease": "Uratować 200 z 600 osób to dokładnie to samo, co stracić 400, a szansa 1/3 na ocalenie wszystkich jest w obu sytuacjach identyczna. Zmieniło się tylko opakowanie: raz mowa o ocaleniu, raz o śmierci.",
	"money":   "W obu sytuacjach wybierasz między pewnymi 1500 monetami w kieszeni a rzutem monetą o 1000 albo 2000. Zmieniły się tylko słowa: raz to premia do 1000, raz podatek od 2000.",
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
		Text:    "Pod murami miasta płatnerz rozkłada na ławie świeżo wykutą broń.\n„Miecz i pochwa kosztują razem 110 monet”, mówi i stuka w klingę. „Miecz jest o 100 monet droższy od pochwy”.",
		Ask:     "Ile kosztuje sama pochwa?",
		Correct: 5, Intuitive: 10,
		Why:   "Pochwa kosztuje 5 monet, a miecz 105: razem 110, różnica wynosi dokładnie 100. Gdyby pochwa kosztowała 10, za miecz trzeba by dać 110, czyli 120 za komplet.",
		Study: "W oryginale: kij i piłka za 1,10 dolara (Frederick, 2005)."},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan z dalekich stron", Unit: "monet",
		Text:       "Na gwarnym targu obcy kupiec rozwija przed tobą wzorzysty dywan.\nKupiec patrzy wyczekująco, co powiesz. W tych stronach nie znasz lokalnych stawek.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Na gwarnym targu obcy kupiec rozwija przed tobą wzorzysty dywan.\n„Jest wart więcej czy mniej niż %s monet?”, pyta z uśmiechem. W tych stronach nie znasz lokalnych stawek.",
		High:       900, Low: 60},
	{ID: "beczka", Kind: KindCRT, Title: "Beczka wody", Unit: "dni",
		Text:    "Na popasie dzielisz jedną beczkę wody z innym woźnicą.\nTwój koń opróżnia całą taką beczkę w 6 dni, a jego koń w 12 dni.",
		Ask:     "W ile dni oba konie wypiją ją razem?",
		Correct: 4, Intuitive: 9,
		Why:   "Twój koń wypija dziennie 1/6 beczki, drugi 1/12, razem 3/12, czyli 1/4 beczki na dzień. Wystarczy więc na 4 dni. 9 to zwykła średnia z 6 i 12, a przecież dwa konie piją szybciej niż jeden.",
		Study: "W oryginale: John i Mary piją beczkę wody (Toplak, West i Stanovich, 2014)."},
	{ID: "zaraza", Kind: KindFrame, Title: "Mór", Pair: "disease", Frame: "gain",
		Text:    "We wsi przy trakcie wybuchła zaraza, a zrozpaczony medyk prosi cię o radę.\nChoroba zagraża 600 mieszkańcom. Medyk ma dwa sposoby leczenia, ale musi wybrać jeden.",
		Ask:     "Który mu doradzasz?",
		Options: frame("Na pewno ocaleje 200 osób", "1/3 szans, że ocaleją wszyscy, i 2/3, że nikt")},
	{ID: "podkowy", Kind: KindCRT, Title: "Sto młotów", Unit: "minut",
		Text:    "Zajeżdżasz do wielkiej kuźni, żeby podkuć konia.\n„U mnie 5 kowali wykuwa 5 podków w 5 minut”, chwali się majster przy palenisku.",
		Ask:     "Ile minut potrzebuje 100 kowali na wykucie 100 podków?",
		Correct: 5, Intuitive: 100,
		Why:   "Każdy kowal wykuwa jedną podkowę w 5 minut. Jeśli postawisz przy kowadłach 100 kowali naraz, każdy zrobi swoją w te same 5 minut.",
		Study: "W oryginale: 5 maszyn, 5 części, 5 minut (Frederick, 2005)."},
	{ID: "karawany", Kind: KindSunk, Title: "Rozstaje",
		Text:    "Dojeżdżasz do rozstajów dróg i patrzysz na mapę.\nNa jutro masz już opłacone stoiska na dwóch jarmarkach, ale zdążysz tylko na jeden. W Złotogrodzie miejsce kosztowało 100 monet, w Srebrnej Przystani 50, za to w Srebrnej Przystani handel idzie znacznie lepiej. Pieniędzy nikt nie zwróci.",
		Ask:     "Którą drogę wybierasz?",
		Options: []Option{{"keep", "Jadę do Złotogrodu (stoisko za 100 monet)"}, {"drop", "Jadę do Srebrnej Przystani (lepszy handel)"}},
		Why:     "Te 150 monet już poszło i nie wróci, niezależnie od tego, gdzie skręcisz. Liczy się tylko to, gdzie jutro więcej zarobisz.",
		Study:   "Pierwowzór: dwa opłacone wyjazdy na narty (Arkes i Blumer, 1985)."},
	{ID: "kolejka", Kind: KindCRT, Title: "Kolejka do bramy", Unit: "osób",
		Text:    "Przed bramą miasta ciągnie się długi sznur ludzi, a ty stajesz na końcu.\nPo chwili orientujesz się, że stoisz 15. od początku i jednocześnie 15. od końca.",
		Ask:     "Ile osób stoi w całej kolejce?",
		Correct: 29, Intuitive: 30,
		Why:   "Przed tobą stoi 14 osób, za tobą też 14, a pośrodku ty: 14 + 14 + 1 = 29. Dodając 15 + 15, liczysz siebie dwa razy.",
		Study: "W oryginale: uczeń z 15. oceną od góry i 15. od dołu (Toplak, West i Stanovich, 2014)."},
	{ID: "kon", Kind: KindAnchor, Title: "Koń jak malowany", Unit: "monet",
		Text:       "Przy gościńcu stajenny wyprowadza ze stajni karego wierzchowca na sprzedaż.\nStajenny czeka na twoje słowo. Nie orientujesz się w tutejszych cenach zwierząt.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Przy gościńcu stajenny wyprowadza ze stajni karego wierzchowca na sprzedaż.\n„Jest wart więcej czy mniej niż %s monet?”, pyta, klepiąc konia po karku. Nie orientujesz się w tutejszych cenach zwierząt.",
		High:       1200, Low: 40},
	{ID: "wyscig", Kind: KindCRT, Title: "Tuż przed metą", Unit: "miejsce",
		Text:    "W miasteczku przy drodze trwa wyścig konny, a ty stajesz na starcie z miejscowymi.\nTuż przed samą metą wyprzedzasz jeźdźca, który jedzie na drugim miejscu.",
		Ask:     "Które miejsce teraz zajmujesz?",
		Correct: 2, Intuitive: 1,
		Why:   "Wchodzisz na miejsce osoby, którą wyprzedzasz, czyli na drugie. Lider wciąż pędzi przed tobą.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "dar", Kind: KindFrame, Title: "Hojny cech", Pair: "money", Frame: "gain",
		Text:    "U bram miasta wita cię starszyzna cechu kupieckiego.\nNa dobry początek dostajesz 1000 monet. Do tego możesz wybrać jedną z dwóch premii.",
		Ask:     "Którą bierzesz?",
		Options: frame("Na pewno dostajesz jeszcze 500 monet", "50% szans, że dostaniesz jeszcze 1000, i 50%, że nic")},
	{ID: "swinia", Kind: KindCRT, Title: "Świnia na sprzedaż", Unit: "monet",
		Text:    "Na wiejskim targowisku dobijasz targu przy zagrodzie.\nKupujesz świnię za 60 monet i sprzedajesz ją za 70. Później odkupujesz ją za 80 i sprzedajesz za 90.",
		Ask:     "Ile monet w sumie na tym zarabiasz?",
		Correct: 20, Intuitive: 10,
		Why:   "To dwie osobne transakcje: na pierwszej zyskujesz 10 monet (70 − 60), na drugiej kolejne 10 (90 − 80). Razem 20 monet. Odkupienie za 80 to nowy zakup, a nie strata.",
		Study: "W oryginale: mężczyzna kupuje i sprzedaje świnię za dolary (Toplak, West i Stanovich, 2014)."},
	{ID: "statek", Kind: KindSunk, Title: "Kadłub w porcie",
		Text:    "W portowej stoczni szkutnik kończy dla ciebie statek handlowy.\nW budowę poszło już 900 monet, do wodowania brakuje ostatnich 100. Właśnie dziś konkurent wystawił na sprzedaż statek szybszy i tańszy od twojego.",
		Ask:     "Dokładasz brakujące 100 monet, żeby dokończyć budowę?",
		Options: []Option{{"keep", "Tak, kończę statek"}, {"drop", "Nie, przerywam budowę"}},
		Why:     "Tamte 900 monet przepadło bezpowrotnie. Jedynym pytaniem jest to, czy warto dorzucać kolejne 100 do statku, którego nikt od ciebie nie kupi.",
		Study:   "Pierwowzór: niedokończony samolot i lepszy samolot konkurenta (Arkes i Blumer, 1985)."},
	{ID: "mech", Kind: KindCRT, Title: "Zielony kożuch", Unit: "dni",
		Text:    "Mijasz staw porośnięty rzęsą, nad którym drzemie stary rybak.\n„Rzęsa codziennie podwaja swoją powierzchnię”, mówi, patrząc na wodę. „Cały staw zarosła w 48 dni”.",
		Ask:     "Po ilu dniach rzęsa pokrywała dokładnie połowę stawu?",
		Correct: 47, Intuitive: 24,
		Why:   "Skoro każdego dnia rzęsy jest dwa razy więcej, to dzień przed zarośnięciem całego stawu musiała przykrywać jego połowę. To 47. dzień.",
		Study: "W oryginale: lilie wodne na jeziorze (Frederick, 2005)."},
	{ID: "pierscien", Kind: KindAnchor, Title: "Czerwone oczko", Unit: "monet",
		Text:       "W półmroku warsztatu złotnik podsuwa ci pod lampę pierścień z rubinem.\nZłotnik czeka na twoją ocenę. Nie znasz tutejszych cen kruszców.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "W półmroku warsztatu złotnik podsuwa ci pod lampę pierścień z rubinem.\n„Jest wart więcej czy mniej niż %s monet?”, pyta, obracając klejnot w palcach. Nie znasz tutejszych cen kruszców.",
		High:       800, Low: 30},
	{ID: "owce", Kind: KindCRT, Title: "Zły rok pasterza", Unit: "owiec",
		Text:    "Na kamieniu przy drodze siedzi przygnębiony pasterz.\n„Miałem 15 owiec”, wzdycha. „Wszystkie oprócz 8 padły”.",
		Ask:     "Ile owiec mu zostało?",
		Correct: 8, Intuitive: 7,
		Why:   "Skoro „wszystkie oprócz 8 padły”, to właśnie te 8 przeżyło. Działanie 15 − 8 daje liczbę owiec, które padły, a nie tych, które zostały.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "glod", Kind: KindFrame, Title: "Przełęcz Głodu", Pair: "disease", Frame: "loss",
		Text:    "Na przełęczy doganiasz głodnych pielgrzymów, a ich przewodnik prosi cię o decyzję.\nGłód grozi 600 pielgrzymom. Przewodnik ma dwa plany ratunku.",
		Ask:     "Który plan mu doradzasz?",
		Options: frame("Na pewno umrze 400 osób", "1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy")},
	{ID: "zboze", Kind: KindCRT, Title: "Zapas zboża",
		Text:    "W spichlerzu robisz zapas ziarna na cały rok.\nWiosną kupujesz zboże za 8000 monet. Pół roku później jest warte o 50% mniej. Przez kolejne trzy miesiące jego cena rośnie o 75%.",
		Ask:     "Jak teraz wychodzisz na tym zapasie?",
		Options: []Option{{"even", "Wychodzę na zero"}, {"ahead", "Jestem na plusie"}, {"behind", "Jestem na minusie"}},
		Right:   "behind", First: "ahead",
		Why:   "Po spadku o 50% ziarno jest warte 4000 monet. Wzrost o 75% liczy się od tych 4000, a nie od początkowych 8000: to daje 3000 więcej, czyli razem 7000 monet. Jesteś 1000 monet pod kreską.",
		Study: "W oryginale: 8000 dolarów w akcjach w 2008 roku (Toplak, West i Stanovich, 2014)."},
	{ID: "teatr", Kind: KindSunk, Title: "Długi wieczór",
		Text:    "Wieczorem na rynku występuje wędrowna trupa, a ty siedzisz w pierwszym rzędzie.\nBilet kosztował 30 monet, ale po godzinie przedstawienie ciągnie się jak flaki z olejem. W karczmie za rogiem siedzą już twoi przyjaciele.",
		Ask:     "Co robisz?",
		Options: []Option{{"keep", "Zostaję do końca przedstawienia"}, {"drop", "Wychodzę do przyjaciół"}},
		Why:     "30 monet przepadło tak czy inaczej. Do wyboru masz już tylko nudny wieczór albo dobre towarzystwo.",
		Study:   "Pierwowzór: opłacony bilet do teatru (Arkes i Blumer, 1985)."},
	{ID: "dol", Kind: KindCRT, Title: "Duma grabarza", Unit: "łokci³",
		Text:    "Grabarz przy cmentarnym murze opiera się o łopatę i z dumą pokazuje swoje dzieło.\n„Dół 3\u00a0na\u00a03\u00a0na\u00a03\u00a0łokcie”, mówi. „Równiutki jak pod sznurek”.",
		Ask:     "Ile ziemi jest w tym dole?",
		Correct: 0, Intuitive: 27,
		Why:   "W dole nie ma żadnej ziemi: po to się go kopie, żeby była w nim pustka. 27 łokci³ to jego objętość.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "podatek", Kind: KindFrame, Title: "Książęcy poborca", Pair: "money", Frame: "loss",
		Text:    "Na zamku książę spłaca ci stary dług.\nDostajesz do ręki 2000 monet, ale poborca od razu upomina się o podatek i pozwala wybrać sposób zapłaty.",
		Ask:     "Jak płacisz?",
		Options: frame("Na pewno oddajesz 500 monet", "50% szans, że oddasz 1000, i 50%, że nic")},
}
