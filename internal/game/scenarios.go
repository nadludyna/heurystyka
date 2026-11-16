// Package game holds the scenarios of the game and computes the player's
// cognitive profile from their answers.
package game

// Kind of a scenario. Each kind measures one effect.
const (
	KindCRT    = "crt"    // Cognitive Reflection Test style question (numeric answer)
	KindAnchor = "anchor" // estimate after seeing an anchor value (numeric answer)
	KindFrame  = "frame"  // same choice in a gain or a loss frame ("sure" / "risky")
	KindGamble = "gamble" // 50/50 bet, accept or reject ("yes" / "no")
)

// Option is one button the player can press.
type Option struct {
	Value string `json:"value"`
	Label string `json:"label"`
}

// Scenario is one step of the journey. Fields with json:"-" are the answer
// key and never leave the server.
type Scenario struct {
	ID      string   `json:"id"`
	Kind    string   `json:"kind"`
	Title   string   `json:"title"`
	Text    string   `json:"text"`
	Options []Option `json:"options,omitempty"` // empty = numeric input

	Correct   float64 `json:"-"` // crt
	Intuitive float64 `json:"-"` // crt: the typical fast wrong answer
	Anchor    float64 `json:"-"` // anchor
	Reference float64 `json:"-"` // anchor: estimate without an anchor (to be calibrated)
	Pair      string  `json:"-"` // frame: id shared by the gain and loss version
	Frame     string  `json:"-"` // frame: "gain" or "loss"
	Win       float64 `json:"-"` // gamble
	Lose      float64 `json:"-"` // gamble
}

var frameOptions = []Option{{"sure", "Opcja A"}, {"risky", "Opcja B"}}
var gambleOptions = []Option{{"yes", "Gram"}, {"no", "Nie gram"}}

// Scenarios is the full journey in play order. Related items are spread out
// so the player does not notice what is being measured.
var Scenarios = []Scenario{
	{ID: "crt1", Kind: KindCRT, Title: "Kowal",
		Text:    "Miecz i pochwa kosztują razem 110 monet. Miecz jest o 100 monet droższy od pochwy. Ile monet kosztuje pochwa?",
		Correct: 5, Intuitive: 10},
	{ID: "anc1", Kind: KindAnchor, Title: "Dywan",
		Text:   "Handlarz rozwija dywan i pyta: „Dałbyś za niego więcej niż 900 monet?”. Ile monet według ciebie jest wart?",
		Anchor: 900, Reference: 300},
	{ID: "gam1", Kind: KindGamble, Title: "Kości w karczmie",
		Text: "Rzut monetą: orzeł – wygrywasz 120 monet, reszka – tracisz 100. Grasz?", Options: gambleOptions,
		Win: 120, Lose: 100},
	{ID: "frm1", Kind: KindFrame, Title: "Zaraza",
		Text:    "Zaraza zagraża 600 mieszkańcom wioski. Opcja A: na pewno uratujesz 200 osób. Opcja B: 1/3 szans, że uratujesz wszystkich, i 2/3, że nikogo.",
		Options: frameOptions, Pair: "disease", Frame: "gain"},
	{ID: "crt2", Kind: KindCRT, Title: "Podkowy",
		Text:    "5 kowali robi 5 podków w 5 minut. Ile minut zajmie 100 kowalom zrobienie 100 podków?",
		Correct: 5, Intuitive: 100},
	{ID: "gam2", Kind: KindGamble, Title: "Zakład z najemnikiem",
		Text: "Orzeł – wygrywasz 200 monet, reszka – tracisz 100. Grasz?", Options: gambleOptions,
		Win: 200, Lose: 100},
	{ID: "anc2", Kind: KindAnchor, Title: "Koń",
		Text:   "Stajenny mówi: „Dałbyś za tego konia więcej niż 40 monet?”. Ile monet według ciebie jest wart?",
		Anchor: 40, Reference: 300},
	{ID: "crt3", Kind: KindCRT, Title: "Mech na stawie",
		Text:    "Mech na stawie co dzień podwaja swoją powierzchnię. Pokrycie całego stawu zajmuje 48 dni. Po ilu dniach pokrywa połowę?",
		Correct: 47, Intuitive: 24},
	{ID: "gam3", Kind: KindGamble, Title: "Ostatni zakład",
		Text: "Orzeł – wygrywasz 300 monet, reszka – tracisz 100. Grasz?", Options: gambleOptions,
		Win: 300, Lose: 100},
	{ID: "frm2", Kind: KindFrame, Title: "Głód w karawanie",
		Text:    "Głód zagraża 600 osobom w karawanie. Opcja A: 400 osób na pewno umrze. Opcja B: 1/3 szans, że nikt nie umrze, i 2/3, że umrą wszyscy.",
		Options: frameOptions, Pair: "disease", Frame: "loss"},
}
