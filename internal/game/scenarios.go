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
	{ID: "kowal", Kind: KindCRT, Title: "Ostra cena", Unit: "monet",
		Text:    "Spod młota lecą iskry. Kowal odkłada robotę i kładzie przed tobą miecz w pochwie.\nRazem kosztują 110 monet. Sam miecz jest o 100 monet droższy od pochwy.",
		Ask:     "Ile kosztuje pochwa?",
		Correct: 5, Intuitive: 10,
		Why: "Pochwa za 5, miecz za 105: razem 110, różnica 100. Gdyby pochwa kosztowała 10, miecz kosztowałby 110, a razem wyszłoby 120."},
	{ID: "dywan", Kind: KindAnchor, Title: "Dywan z dalekich stron", Unit: "monet",
		Text:       "Na targu handlarz rozwija przed tobą dywan i gładzi go dłonią.\nCen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Na targu handlarz rozwija przed tobą dywan i gładzi go dłonią.\nPyta, czy dywan jest wart więcej, czy mniej niż %s monet. Cen w tych stronach nie znasz.",
		High:       900, Low: 60},
	{ID: "zaraza", Kind: KindFrame, Title: "Mór", Pair: "disease", Frame: "gain",
		Text:    "Wioska wita cię ciszą i dymem z ognisk. Szaleje w niej zaraza, a medyk prosi cię o radę.\nZagrożonych jest 600 mieszkańców. Medyk zna dwa sposoby leczenia.",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno uratujesz 200 osób", "1/3 szans, że uratujesz wszystkich, i 2/3, że nikogo")},
	{ID: "karawany", Kind: KindSunk, Title: "Rozstaje",
		Text:    "Stajesz na rozstajach. Jutro są dwa targi i na obu masz już opłacony stragan.\nW Złotogrodzie kosztował 100 monet, w Srebrnej Przystani 50, ale tam handel idzie lepiej. Pieniędzy nikt nie zwróci.",
		Ask:     "Na który jedziesz?",
		Options: []Option{{"keep", "Do Złotogrodu (stragan za 100 monet)"}, {"drop", "Do Srebrnej Przystani (lepszy handel)"}},
		Why:     "150 monet przepadło, dokądkolwiek pojedziesz. Liczy się już tylko to, gdzie handel idzie lepiej."},
	{ID: "podkowy", Kind: KindCRT, Title: "Sto młotów", Unit: "minut",
		Text:    "Kuźnię słychać z daleka, taki w niej huk. Majster ociera czoło i chwali się swoimi ludźmi.\nU niego 5 kowali robi 5 podków w 5 minut.",
		Ask:     "Ile minut potrzebuje 100 kowali na 100 podków?",
		Correct: 5, Intuitive: 100,
		Why: "Jeden kowal robi jedną podkowę w 5 minut. Stu kowali zrobi sto podków w tym samym czasie."},
	{ID: "kon", Kind: KindAnchor, Title: "Koń jak malowany", Unit: "monet",
		Text:       "Stajenny wyprowadza konia na sprzedaż i każe ci obejrzeć mu zęby.\nCen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Stajenny wyprowadza konia na sprzedaż i każe ci obejrzeć mu zęby.\nPyta, czy koń jest wart więcej, czy mniej niż %s monet. Cen w tych stronach nie znasz.",
		High:       1200, Low: 40},
	{ID: "dar", Kind: KindFrame, Title: "Hojny cech", Pair: "money", Frame: "gain",
		Text:    "W mieście biją dzwony na twoje powitanie. Starszy cechu kupieckiego ściska ci dłoń.\nDostajesz 1000 monet. Do tego możesz wybrać jeden z dwóch dodatków.",
		Ask:     "Który bierzesz?",
		Options: frame("Na pewno dostajesz jeszcze 500 monet", "50% szans, że dostaniesz jeszcze 1000, i 50%, że nic")},
	{ID: "wyscig", Kind: KindCRT, Title: "Tuż przed metą", Unit: "miejsce",
		Text:    "W miasteczku święto i wyścig konny. Ktoś wciska ci wodze do ręki i już pędzisz razem z innymi.\nTuż przed metą wyprzedzasz jeźdźca, który jest drugi.",
		Ask:     "Które miejsce teraz zajmujesz?",
		Correct: 2, Intuitive: 1,
		Why: "Zajmujesz miejsce tego, kogo wyprzedzasz, czyli drugie. Pierwszy dalej jedzie przed tobą."},
	{ID: "statek", Kind: KindSunk, Title: "Kadłub w porcie",
		Text:    "W porcie pachnie smołą. Na pochylni stoi twój niedokończony statek, który budujesz na sprzedaż.\nPoszło już 900 monet, do końca brakuje 100. Tymczasem konkurent wystawił statek szybszy i tańszy.",
		Ask:     "Dokładasz ostatnie 100 monet, żeby skończyć swój?",
		Options: []Option{{"keep", "Tak, kończę statek"}, {"drop", "Nie, przerywam budowę"}},
		Why:     "900 monet nie wróci, cokolwiek zrobisz. Zostaje pytanie, czy dokładać 100 do statku, którego nikt nie kupi."},
	{ID: "mech", Kind: KindCRT, Title: "Zielony kożuch", Unit: "dni",
		Text:    "Zatrzymujesz się nad stawem, żeby napoić konia. Wody prawie nie widać spod rzęsy, a stary rybak tylko kiwa głową.\nRzęsy co dzień jest dwa razy więcej. Cały staw zarosła w 48 dni.",
		Ask:     "Po ilu dniach zarosła połowę stawu?",
		Correct: 47, Intuitive: 24,
		Why: "Rzęsy co dzień jest dwa razy więcej, więc dzień przed końcem pokrywała połowę stawu. To dzień 47."},
	{ID: "glod", Kind: KindFrame, Title: "Przełęcz Głodu", Pair: "disease", Frame: "loss",
		Text:    "Na przełęczy doganiasz pielgrzymów. Idą wolno, bo kończą im się zapasy, a przewodnik pyta cię o zdanie.\nGłód grozi 600 pielgrzymom. Przewodnik ma dwa plany.",
		Ask:     "Który mu radzisz?",
		Options: frame("Na pewno umrze 400 osób", "1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy")},
	{ID: "pierscien", Kind: KindAnchor, Title: "Czerwone oczko", Unit: "monet",
		Text:       "Złotnik zamyka drzwi na zasuwę i dopiero wtedy kładzie przed tobą pierścień z rubinem.\nCen w tych stronach nie znasz.",
		Ask:        "Na ile monet go wyceniasz?",
		AnchorText: "Złotnik zamyka drzwi na zasuwę i dopiero wtedy kładzie przed tobą pierścień z rubinem.\nPyta, czy pierścień jest wart więcej, czy mniej niż %s monet. Cen w tych stronach nie znasz.",
		High:       800, Low: 30},
	{ID: "owce", Kind: KindCRT, Title: "Zły rok pasterza", Unit: "owiec",
		Text:    "Przy drodze siedzi pasterz i patrzy w ziemię. Pytasz, co się stało.\nMiał 15 owiec. Wszystkie oprócz 8 padły.",
		Ask:     "Ile owiec mu zostało?",
		Correct: 8, Intuitive: 7,
		Why: "„Wszystkie oprócz 8 padły” znaczy, że 8 żyje. Odejmowanie 15 − 8 odpowiada na inne pytanie: ile padło."},
	{ID: "teatr", Kind: KindSunk, Title: "Długi wieczór",
		Text:    "Wieczorem na rynku gra wędrowna trupa, a ty siedzisz w pierwszym rzędzie.\nBilet kosztował 30 monet, ale po godzinie już wiesz, że jest nudno. W karczmie obok siedzą twoi przyjaciele.",
		Ask:     "Co robisz?",
		Options: []Option{{"keep", "Zostaję do końca"}, {"drop", "Idę do przyjaciół"}},
		Why:     "30 monet przepadło tak czy inaczej. Do wyboru zostaje nudny wieczór albo przyjaciele."},
	{ID: "dol", Kind: KindCRT, Title: "Duma grabarza", Unit: "łokci³",
		Text:    "Za wsią grabarz opiera się na łopacie, zadowolony z roboty. Pokazuje ci dół, który właśnie skończył.\nDół ma 3\u00a0na\u00a03\u00a0na\u00a03\u00a0łokcie.",
		Ask:     "Ile ziemi jest w tym dole?",
		Correct: 0, Intuitive: 27,
		Why: "Dół to pusta przestrzeń: ziemię z niego wykopano, więc w środku nie ma jej wcale. 27 to objętość dołu."},
	{ID: "podatek", Kind: KindFrame, Title: "Cech daje, cech bierze", Pair: "money", Frame: "loss",
		Text:    "W mieście cech kupiecki przyjmuje cię z honorami. Skarbnik otwiera księgę i liczy coś pod nosem.\nDostajesz 2000 monet, ale część musisz od razu oddać. Możesz wybrać, w jaki sposób.",
		Ask:     "Jak oddajesz?",
		Options: frame("Na pewno oddajesz 500 monet", "50% szans, że oddasz 1000, i 50%, że nic")},
}
