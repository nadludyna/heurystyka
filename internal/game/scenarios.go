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
	Then  string `json:"then,omitempty"` // what happens after this choice, for a choice that tells nothing about the answer key
}

// Scenario is one item of the journey. Everything except the id, title, story,
// text, question, options, unit and what happens next is the answer key and
// leaves the server only after the game (see Step and Review).
type Scenario struct {
	ID         string
	Kind       string
	Title      string
	Story      string // where the merchant is and why: told first, on a screen of its own, with no numbers of the task
	Text       string // the facts of the task; for anchor items, without a number
	Ask        string // the question, shown apart from the facts
	AnchorText string // anchor items: the facts with %s for the number
	Then       string // what happens after any answer; choices of a trap carry their own in Option.Then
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

// frame gives a framing item its two options, the sure one and the risky one,
// each with what happens after it.
func frame(sure, sureThen, risky, riskyThen string) []Option {
	return []Option{{"sure", sure, sureThen}, {"risky", risky, riskyThen}}
}

// Scenarios is the full pool: ten riddles of the Cognitive Reflection Test,
// which make the score, and ten situations that show three tricks. The order
// here is also the fallback play order, a riddle every other stop.
var Scenarios = []Scenario{
	{ID: "kowal", Kind: KindCRT, Title: "Ostra cena", Unit: "monet",
		Story:   "Pod murami miasta zatrzymujesz wóz, bo od rana chodzi ci po głowie porządna broń na drogę. Trakt bywa niespokojny, a sam bat na zbójców to trochę mało.",
		Text:    "Płatnerz rozkłada na ławie świeżo wykutą broń. „Miecz i pochwa kosztują razem 110 monet”, mówi i stuka w klingę. „Miecz jest o 100 monet droższy od pochwy”.",
		Ask:     "Ile kosztuje sama pochwa?",
		Then:    "Płatnerz kiwa głową i wraca do polerowania klingi. Wracasz na kozioł: do jarmarku jeszcze kawał drogi, a Siwek już przebiera kopytami.",
		Correct: 5, Intuitive: 10,
		Why:   "Pochwa kosztuje 5 monet, a miecz 105: razem 110, różnica wynosi dokładnie 100. Gdyby pochwa kosztowała 10, za miecz trzeba by dać 110, czyli 120 za komplet.",
		Study: "W oryginale: kij i piłka za 1,10 dolara (Frederick, 2005)."},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan z dalekich stron", Unit: "monet",
		Story:      "Na gwarnym targu przeciskasz się z wozem między straganami. Masz pod plandeką jeszcze trochę miejsca i myślisz, czy nie dokupić czegoś, co dobrze pójdzie na jarmarku.",
		Text:       "Obcy kupiec rozwija przed tobą wzorzysty dywan i patrzy wyczekująco, co powiesz. Nie znasz tutejszych cen dywanów.",
		Ask:        "Na ile monet go wyceniasz?",
		Then:       "Kupiec mruży oczy, długo milczy, w końcu bez słowa zwija dywan. Nie wiadomo, czy to go rozbawiło, czy obraziło. Jeszcze za rogatkami wracasz do tej rozmowy i nie masz pewności, czy dobrze poszła.",
		AnchorText: "Obcy kupiec rozwija przed tobą wzorzysty dywan. „Jest wart więcej czy mniej niż %s monet?”, pyta z uśmiechem. Nie znasz tutejszych cen dywanów.",
		High:       900, Low: 60},
	{ID: "beczka", Kind: KindCRT, Title: "Beczka wody", Unit: "dni",
		Story:   "Słońce praży, Siwek zwiesza łeb i ciągnie coraz wolniej. Zjeżdżasz na popas przy studni, gdzie odpoczywa już inny woźnica ze swoim koniem.",
		Text:    "Dzielisz z nim jedną beczkę wody. Twój koń opróżnia całą taką beczkę w 6 dni, a jego koń w 12 dni.",
		Ask:     "W ile dni oba konie wypiją ją razem?",
		Then:    "Woźnica wzrusza ramionami i nalewa wody do wiadra. Siwek pije, aż mu się uszy trzęsą, i rusza dalej raźniejszym krokiem.",
		Correct: 4, Intuitive: 9,
		Why:   "Twój koń wypija dziennie 1/6 beczki, drugi 1/12, razem 3/12, czyli 1/4 beczki na dzień. Wystarczy więc na 4 dni. 9 to zwykła średnia z 6 i 12, a przecież dwa konie piją szybciej niż jeden.",
		Study: "W oryginale: John i Mary piją beczkę wody (Toplak, West i Stanovich, 2014)."},
	{ID: "zaraza", Kind: KindFrame, Title: "Mór", Pair: "disease", Frame: "gain",
		Story: "We wsi przy trakcie panuje dziwna cisza, okiennice zamknięte na głucho. Na środku drogi stoi medyk i macha do ciebie: kupcy widzieli niejedno, może coś doradzisz.",
		Text:  "We wsi wybuchła zaraza, która zagraża 600 mieszkańcom. Medyk ma dwa sposoby leczenia, ale musi wybrać jeden.",
		Ask:   "Który mu doradzasz?",
		Options: frame("Na pewno ocaleje 200 osób", "Medyk kiwa głową i biegnie do chorych z twoją radą. Wyjeżdżasz ze wsi, zanim cokolwiek się wyjaśni, a za zakrętem łapiesz się na tym, że wciąż o tym myślisz. Czy to była dobra rada?",
			"1/3 szans, że ocaleją wszyscy, i 2/3, że nikt", "Medyk bierze głęboki oddech i biegnie do chorych z twoją radą. Wyjeżdżasz ze wsi, zanim cokolwiek się wyjaśni, a lejce ciążą ci w dłoniach bardziej niż zwykle. Czy to była dobra rada?")},
	{ID: "podkowy", Kind: KindCRT, Title: "Sto młotów", Unit: "minut",
		Story:   "Siwek od wczoraj stąpa jakoś krzywo, a do jarmarku daleko. Zajeżdżasz do wielkiej kuźni, gdzie dzwonią młoty i bucha żar z palenisk.",
		Text:    "„U mnie 5 kowali wykuwa 5 podków w 5 minut”, chwali się majster przy palenisku.",
		Ask:     "Ile minut potrzebuje 100 kowali na wykucie 100 podków?",
		Then:    "Majster gwiżdże na czeladnika i po chwili Siwek ma nowe podkowy. Stuka nimi o bruk tak dumnie, jakby sam je wykuł.",
		Correct: 5, Intuitive: 100,
		Why:   "Każdy kowal wykuwa jedną podkowę w 5 minut. Jeśli postawisz przy kowadłach 100 kowali naraz, każdy zrobi swoją w te same 5 minut.",
		Study: "W oryginale: 5 maszyn, 5 części, 5 minut (Frederick, 2005)."},
	{ID: "karawany", Kind: KindSunk, Title: "Rozstaje",
		Story: "Trakt rozwidla się przy starym drogowskazie. Zatrzymujesz wóz i rozkładasz na kolanach pomiętą mapę.",
		Text:  "Na końcu każdej z dróg czeka jarmark i na obu masz już opłacone stoisko, ale zdążysz tylko na jeden. W Złotogrodzie miejsce kosztowało 100 monet, w Srebrnej Przystani 50, za to w Srebrnej Przystani handel idzie znacznie lepiej. Pieniędzy nikt nie zwróci.",
		Ask:   "Którą drogę wybierasz?",
		Options: []Option{
			{"keep", "Jadę do Złotogrodu (stoisko za 100 monet)", "Skręcasz na Złotogród. Droga jest szeroka i równa, a ty przez długą chwilę nie możesz przestać zerkać na mapę."},
			{"drop", "Jadę do Srebrnej Przystani (lepszy handel)", "Skręcasz na Srebrną Przystań. Droga wije się między wzgórzami, a ty przez długą chwilę nie możesz przestać zerkać na mapę."}},
		Why:   "Te 150 monet już poszło i nie wróci, niezależnie od tego, gdzie skręcisz. Liczy się tylko to, gdzie jutro więcej zarobisz.",
		Study: "Pierwowzór: dwa opłacone wyjazdy na narty (Arkes i Blumer, 1985)."},
	{ID: "kolejka", Kind: KindCRT, Title: "Kolejka do bramy", Unit: "osób",
		Story:   "Do miasta wpuszczają tylko jedną bramą, a strażnik ogląda każdy wóz z osobna. Zostawiasz Siwka w cieniu i idziesz sprawdzić, ile to potrwa.",
		Text:    "Przed bramą ciągnie się długi sznur ludzi i ustawiasz się w nim. Po chwili orientujesz się, że stoisz 15. od początku i jednocześnie 15. od końca.",
		Ask:     "Ile osób stoi w całej kolejce?",
		Then:    "Kolejka posuwa się wolno, ale w końcu strażnik macha ręką. Przejeżdżasz przez bramę, a Siwek parska na miejskie gołębie.",
		Correct: 29, Intuitive: 30,
		Why:   "Przed tobą stoi 14 osób, za tobą też 14, a pośrodku ty: 14 + 14 + 1 = 29. Dodając 15 + 15, liczysz siebie dwa razy.",
		Study: "W oryginale: uczeń z 15. oceną od góry i 15. od dołu (Toplak, West i Stanovich, 2014)."},
	{ID: "kon", Kind: KindAnchor, Title: "Koń jak malowany", Unit: "monet",
		Story:      "Siwek dzielnie ciągnie, ale wóz jest ciężki, a droga długa. Przy gościńcu zerkasz na stajnię i myślisz, czy nie dokupić mu kompana do zaprzęgu.",
		Text:       "Stajenny wyprowadza wierzchowca na sprzedaż i czeka na twoje słowo. Nie orientujesz się w tutejszych cenach zwierząt.",
		Ask:        "Na ile monet go wyceniasz?",
		Then:       "Stajenny drapie się po brodzie i odprowadza konia do boksu. Siwek patrzy na ciebie z wyrzutem, a ty jeszcze długo nie wiesz, czy twoja cena była rozsądna.",
		AnchorText: "Stajenny wyprowadza wierzchowca na sprzedaż. „Jest wart więcej czy mniej niż %s monet?”, pyta, klepiąc konia po karku. Nie orientujesz się w tutejszych cenach zwierząt.",
		High:       1200, Low: 40},
	{ID: "wyscig", Kind: KindCRT, Title: "Tuż przed metą", Unit: "miejsce",
		Story:   "W miasteczku przy drodze trwa święto i wszyscy ściągają na błonia. Do wyścigu brakuje jednego jeźdźca, więc ktoś pożycza ci konia pod siodło.",
		Text:    "Stajesz na starcie z miejscowymi. Tuż przed samą metą wyprzedzasz jeźdźca, który jedzie na drugim miejscu.",
		Ask:     "Które miejsce teraz zajmujesz?",
		Then:    "Tłum wiwatuje, a ktoś wciska ci w rękę kufel podpiwka. Oddajesz pożyczonego konia i wracasz do Siwka, który przez cały wyścig skubał trawę.",
		Correct: 2, Intuitive: 1,
		Why:   "Wchodzisz na miejsce osoby, którą wyprzedzasz, czyli na drugie. Lider wciąż pędzi przed tobą.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "dar", Kind: KindFrame, Title: "Hojny cech", Pair: "money", Frame: "gain",
		Story: "Wjeżdżasz do miasta, w którym kupcy trzymają się razem jak jedna rodzina. Ledwie zatrzymujesz wóz, a już wita cię starszyzna cechu kupieckiego.",
		Text:  "Na dobry początek dostajesz 1000 monet. Do tego możesz wybrać jedną z dwóch premii.",
		Ask:   "Którą bierzesz?",
		Options: frame("Na pewno dostajesz jeszcze 500 monet", "Skarbnik wpisuje twój wybór do księgi cechu, a goniec dowiezie monety na trakt. W drodze wracasz myślami do tamtej chwili i nie możesz rozstrzygnąć, czy to był dobry wybór.",
			"50% szans, że dostaniesz jeszcze 1000, i 50%, że nic", "Skarbnik wpisuje twój wybór do księgi cechu: los rozstrzygnie się wieczorem, a goniec dogoni cię na trakcie. W drodze wracasz myślami do tamtej chwili i nie możesz rozstrzygnąć, czy to był dobry wybór.")},
	{ID: "swinia", Kind: KindCRT, Title: "Świnia na sprzedaż", Unit: "monet",
		Story:   "Na wiejskim targowisku pachnie sianem i świeżym chlebem. Sprzedajesz kilka beli sukna, a z rozpędu próbujesz szczęścia w handlu żywym towarem.",
		Text:    "Kupujesz świnię za 60 monet i sprzedajesz ją za 70. Później odkupujesz ją za 80 i sprzedajesz za 90.",
		Ask:     "Ile monet w sumie na tym zarabiasz?",
		Then:    "Świnia ostatecznie ląduje u gospodyni z sąsiedniej wsi i chyba jest z tego najbardziej zadowolona. Wracasz do wozu, a Siwek obwąchuje ci ręce z wielkim zainteresowaniem.",
		Correct: 20, Intuitive: 10,
		Why:   "To dwie osobne transakcje: na pierwszej zyskujesz 10 monet (70 − 60), na drugiej kolejne 10 (90 − 80). Razem 20 monet. Odkupienie za 80 to nowy zakup, a nie strata.",
		Study: "W oryginale: mężczyzna kupuje i sprzedaje świnię za dolary (Toplak, West i Stanovich, 2014)."},
	{ID: "statek", Kind: KindSunk, Title: "Kadłub w porcie",
		Story: "Droga schodzi nad morze, do portu pełnego mew i zapachu smoły. Od dawna marzysz, żeby kiedyś wozić towar statkiem, a nie wozem.",
		Text:  "W stoczni szkutnik kończy dla ciebie statek handlowy. W budowę poszło już 900 monet, do wodowania brakuje ostatnich 100. Właśnie dziś konkurent wystawił na sprzedaż statek szybszy i tańszy od twojego.",
		Ask:   "Dokładasz brakujące 100 monet, żeby dokończyć budowę?",
		Options: []Option{
			{"keep", "Tak, kończę statek", "Szkutnik bierze monety i wraca do pracy, a młotki dudnią w kadłubie aż do zmierzchu. Odjeżdżając z portu, oglądasz się jeszcze na maszt i nie wiesz, co o tym myśleć."},
			{"drop", "Nie, przerywam budowę", "Szkutnik wzrusza ramionami i odkłada narzędzia. Odjeżdżając z portu, oglądasz się jeszcze na pusty kadłub i nie wiesz, co o tym myśleć."}},
		Why:   "Tamte 900 monet przepadło bezpowrotnie. Jedynym pytaniem jest to, czy warto dorzucać kolejne 100 do statku, którego nikt od ciebie nie kupi.",
		Study: "Pierwowzór: niedokończony samolot i lepszy samolot konkurenta (Arkes i Blumer, 1985)."},
	{ID: "mech", Kind: KindCRT, Title: "Zielony kożuch", Unit: "dni",
		Story:   "Wóz toczy się wolno groblą między stawami, a Siwek co chwilę przystaje, żeby skubnąć trawy. Nad wodą drzemie stary rybak i najwyraźniej ma ochotę pogadać.",
		Text:    "„Rzęsa codziennie podwaja swoją powierzchnię”, mówi, patrząc na staw. „Cały staw zarosła w 48 dni”.",
		Ask:     "Po ilu dniach rzęsa pokrywała dokładnie połowę stawu?",
		Then:    "Rybak ziewa, poprawia kapelusz i znów zapada w drzemkę. Nad stawem bzyczą ważki, a ty cmokasz na Siwka i ruszasz dalej.",
		Correct: 47, Intuitive: 24,
		Why:   "Skoro każdego dnia rzęsy jest dwa razy więcej, to dzień przed zarośnięciem całego stawu musiała przykrywać jego połowę. To 47. dzień.",
		Study: "W oryginale: lilie wodne na jeziorze (Frederick, 2005)."},
	{ID: "pierscien", Kind: KindAnchor, Title: "Czerwone oczko", Unit: "monet",
		Story:      "W bocznej uliczce trafiasz do warsztatu złotnika. Błyskotki dobrze schodzą na jarmarkach, więc rozglądasz się za czymś do sprzedania.",
		Text:       "W półmroku złotnik podsuwa ci pod lampę pierścień z rubinem i czeka na twoją ocenę. Nie znasz tutejszych cen klejnotów.",
		Ask:        "Na ile monet go wyceniasz?",
		Then:       "Złotnik chowa pierścień do szkatułki i gasi lampę. Na ulicy jeszcze raz przywołujesz w myślach tamten czerwony błysk i nie masz pewności, czy twoja ocena była trafna.",
		AnchorText: "W półmroku złotnik podsuwa ci pod lampę pierścień z rubinem. „Jest wart więcej czy mniej niż %s monet?”, pyta, obracając klejnot w palcach. Nie znasz tutejszych cen klejnotów.",
		High:       800, Low: 30},
	{ID: "owce", Kind: KindCRT, Title: "Zły rok pasterza", Unit: "owiec",
		Story:   "Za zakrętem droga wspina się na łąkę, gdzie wiatr kładzie trawę. Na kamieniu siedzi przygnębiony pasterz, więc zatrzymujesz wóz i częstujesz go chlebem.",
		Text:    "„Miałem 15 owiec”, wzdycha pasterz. „Wszystkie oprócz 8 padły”.",
		Ask:     "Ile owiec mu zostało?",
		Then:    "Pasterz dojada chleb, otrzepuje okruchy i wraca do swoich owiec. Na pożegnanie macha ci jeszcze laską.",
		Correct: 8, Intuitive: 7,
		Why:   "Skoro „wszystkie oprócz 8 padły”, to właśnie te 8 przeżyło. Działanie 15 − 8 daje liczbę owiec, które padły, a nie tych, które zostały.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "glod", Kind: KindFrame, Title: "Przełęcz Głodu", Pair: "disease", Frame: "loss",
		Story: "Droga wspina się na przełęcz, gdzie wiatr gwiżdże między skałami. Na samej górze doganiasz kolumnę wychudzonych pielgrzymów, a ich przewodnik zastępuje ci drogę.",
		Text:  "Głód grozi 600 pielgrzymom. Przewodnik ma dwa plany ratunku i prosi cię o decyzję.",
		Ask:   "Który plan mu doradzasz?",
		Options: frame("Na pewno umrze 400 osób", "Przewodnik dziękuje skinieniem głowy i prowadzi ludzi dalej. Zjeżdżasz z przełęczy w drugą stronę i do wieczora zastanawiasz się, czy to była dobra podpowiedź.",
			"1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy", "Przewodnik zaciska usta i prowadzi ludzi w stronę doliny. Zjeżdżasz z przełęczy w drugą stronę i do wieczora zastanawiasz się, czy to była dobra podpowiedź.")},
	{ID: "zboze", Kind: KindCRT, Title: "Zapas zboża",
		Story:   "Przy trakcie stoi spichlerz, w którym co roku trzymasz zapas ziarna dla siebie i dla Siwka. Zaglądasz do środka, żeby sprawdzić, jak się trzyma.",
		Text:    "Wiosną kupujesz zboże za 8000 monet. Pół roku później jest warte o 50% mniej. Przez kolejne trzy miesiące jego cena rośnie o 75%.",
		Ask:     "Jak teraz wychodzisz na tym zapasie?",
		Then:    "Spichlerz skrzypi na wietrze, a ty nabierasz garść ziarna dla Siwka. Reszta poczeka do zimy.",
		Options: []Option{{"even", "Wychodzę na zero", ""}, {"ahead", "Jestem na plusie", ""}, {"behind", "Jestem na minusie", ""}},
		Right:   "behind", First: "ahead",
		Why:   "Po spadku o 50% ziarno jest warte 4000 monet. Wzrost o 75% liczy się od tych 4000, a nie od początkowych 8000: to daje 3000 więcej, czyli razem 7000 monet. Jesteś 1000 monet pod kreską.",
		Study: "W oryginale: 8000 dolarów w akcjach w 2008 roku (Toplak, West i Stanovich, 2014)."},
	{ID: "teatr", Kind: KindSunk, Title: "Długi wieczór",
		Story: "Wieczór zastaje cię w miasteczku, więc wóz zostaje na noc w zajeździe. Na rynku wędrowna trupa rozstawia scenę i postanawiasz zrobić sobie wolne.",
		Text:  "Siedzisz w pierwszym rzędzie. Bilet kosztował 30 monet, ale po godzinie przedstawienie ciągnie się jak flaki z olejem. W karczmie za rogiem siedzą już znajomi kupcy.",
		Ask:   "Co robisz?",
		Options: []Option{
			{"keep", "Zostaję do końca przedstawienia", "Zostajesz do ostatniego ukłonu aktorów. Kiedy wychodzisz, karczma jest już ciemna, a ty idziesz spać z pytaniem, czy to był udany wieczór."},
			{"drop", "Wychodzę do przyjaciół", "W karczmie gwarno, kufle stukają o stół. Przez chwilę myślisz o pustym krześle w pierwszym rzędzie i nie wiesz, czy to był udany wieczór."}},
		Why:   "30 monet przepadło tak czy inaczej. Do wyboru masz już tylko nudny wieczór albo dobre towarzystwo.",
		Study: "Pierwowzór: opłacony bilet do teatru (Arkes i Blumer, 1985)."},
	{ID: "dol", Kind: KindCRT, Title: "Duma grabarza", Unit: "łokci³",
		Story:   "Droga prowadzi wzdłuż cmentarnego muru, a słońce chyli się już ku zachodowi. Grabarz opiera się o łopatę i woła cię, bo rzadko ma z kim pogadać.",
		Text:    "Z dumą pokazuje swoje dzieło. „Dół 3\u00a0na\u00a03\u00a0na\u00a03\u00a0łokcie”, mówi. „Równiutki jak pod sznurek”.",
		Ask:     "Ile ziemi jest w tym dole?",
		Then:    "Grabarz rechocze, zarzuca łopatę na ramię i odchodzi, pogwizdując. Siwek strzyże uszami i sam z siebie przyspiesza kroku.",
		Correct: 0, Intuitive: 27,
		Why:   "W dole nie ma żadnej ziemi: po to się go kopie, żeby była w nim pustka. 27 łokci³ to jego objętość.",
		Study: "Zagadka z testu Thomsona i Oppenheimera (2016)."},
	{ID: "podatek", Kind: KindFrame, Title: "Książęcy poborca", Pair: "money", Frame: "loss",
		Story: "Na zamku przy trakcie czeka na ciebie stara sprawa. Książę od dawna jest ci winien za sukno i wreszcie postanowił się rozliczyć.",
		Text:  "Dostajesz do ręki 2000 monet, ale poborca od razu upomina się o podatek i pozwala wybrać sposób zapłaty.",
		Ask:   "Jak płacisz?",
		Options: frame("Na pewno oddajesz 500 monet", "Poborca odlicza swoją część i zamyka szkatułę na klucz. Zjeżdżasz z zamkowego wzgórza z lżejszą sakiewką i nie możesz się zdecydować, czy dobrze wyszło.",
			"50% szans, że oddasz 1000, i 50%, że nic", "Poborca wpisuje twój wybór do rejestru: o wszystkim rozstrzygnie losowanie po żniwach. Zjeżdżasz z zamkowego wzgórza z dziwnym uczuciem w żołądku i nie możesz się zdecydować, czy dobrze wyszło.")},
}
