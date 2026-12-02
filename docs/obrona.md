# Ściąga na obronę

## Jedno zdanie

Heurystyka to gra w przeglądarce, w której gracz jest wędrownym kupcem, a gra
po cichu mierzy sześć błędów poznawczych opisanych przez Kahnemana i Tversky'ego
i na końcu pokazuje graczowi jego profil na tle innych.

## Pokaz (5 minut)

1. `go run ./cmd/heurystyka`, otwórz http://localhost:8080.
2. Daj komisji zagrać na swoim laptopie albo zagraj sam, mówiąc na głos, co
   wybierasz. Najlepiej działa, gdy ktoś z komisji odpowie „10” w pytaniu o
   miecz i pochwę.
3. Pokaż profil: sześć skal, kropka = ty, kreska = średnia graczy, etykieta na górze.
4. Otwórz „Wyniki wszystkich graczy” (`/stats.html`): ramowanie obok wyników
   z 1981 roku, indeks zakotwiczenia, krzywa zakładów.
5. Pokaż w DevTools odpowiedź `/api/run`: przeglądarka nie dostaje ani klucza
   odpowiedzi, ani nazwy mierzonego efektu.
6. `go test ./...`: testy liczenia profilu, losowania, statystyk i serwera.

Przed obroną warto zebrać prawdziwe dane: wyślij link kilkunastu osobom
(np. przez ngrok albo na dowolny VPS), wtedy statystyki i kalibracja kotwic
będą na żywych wynikach. Pustego pliku `data/results.jsonl` nie ma potrzeby
wstydzić się: strona statystyk mówi wtedy „Nikt jeszcze nie zagrał”.

## Architektura

```
przeglądarka (HTML + JS, bez frameworków)
   │  GET  /api/run      → ziarno + 23 kroki (bez klucza odpowiedzi)
   │  POST /api/results  → profil gracza + średnie innych
   │  GET  /api/stats    → zestawienie wszystkich gier
   ▼
serwer w Go (biblioteka standardowa, zero zależności)
   ├─ internal/game/scenarios.go  pula sytuacji i klucz odpowiedzi
   ├─ internal/game/run.go        losowanie kolejności i wariantów kotwic z ziarna
   ├─ internal/game/profile.go    liczenie profilu
   └─ internal/game/stats.go      zestawienie, kalibracja kotwic
   ▼
data/results.jsonl (jedna gra = jeden wiersz JSON)
```

## Decyzje, o które mogą zapytać

**Dlaczego Go?** Jeden plik wykonywalny z wbudowanymi plikami gry (`go:embed`),
zero zależności, łatwe uruchomienie na dowolnym komputerze i proste testy.

**Dlaczego serwer nie trzyma sesji?** Cały przebieg gry wynika z ziarna.
Przeglądarka odsyła ziarno z odpowiedziami, serwer odtwarza przebieg i liczy
wynik. Mniej stanu, mniej błędów, restart serwera nie psuje trwających gier.

**Dlaczego klucz odpowiedzi nie trafia do przeglądarki?** Gracz, który zajrzy w
DevTools, zobaczyłby, co jest mierzone, i odpowiadał „pod test”. Nawet
identyfikatory kroków to zwykłe słowa („kowal”, „dywan”), a wartości przycisków
są neutralne („keep” / „drop” zamiast „sunk” / „cut”).

**Skąd wartości odniesienia dla kotwic?** Z grupy kontrolnej, którą tworzą sami
gracze: każdy dostaje jeden przedmiot bez kotwicy. Po 10 odpowiedziach mediana
zastępuje wartość wstępną. Szczegóły w [metodologii](metodologia.md).

**Czy jedna gra może kogoś zdiagnozować?** Nie, i gra mówi to wprost. Mało pytań
na wskaźnik, plan wewnątrzosobowy przy ramowaniu, zakłady hipotetyczne. To
narzędzie do pokazania zjawisk w grupie i do rozmowy o nich.

**Dlaczego gra nie pokazuje monet zdobytych po drodze?** Bo wcześniejsze wygrane
zmieniają skłonność do ryzyka (efekt pieniędzy kasyna, Thaler i Johnson, 1990)
i zepsułyby pomiar awersji do straty.

**Czy dźwięk nie wpływa na odpowiedzi?** Nie, bo po każdej odpowiedzi słychać
ten sam neutralny stuk. Gra nigdy nie nagradza dźwiękiem jednego wyboru: brzęk
monet po „Gram” zachęcałby do ryzyka i psuł pomiar awersji do straty.
Melodia zależy tylko od numeru etapu.

**Co ze zgodnością z RODO?** Nie zapisujemy IP, ciasteczek, nazw ani żadnego
identyfikatora. Wiersz z wynikami nie pozwala ustalić, kto grał.

**Co dalej?** Kotwice na 15. i 85. percentylu grupy kontrolnej, ramowanie w
planie międzyosobowym (każdy gracz widzi tylko jedną wersję pary), eksport do
CSV i pełna mapa podróży.

## Ciekawostka na koniec

Na obrazku projektu w prawym dolnym rogu stoi drogowskaz „SZYBKO / WOLNO”. To
dwa systemy myślenia z *Pułapek myślenia* Kahnemana: System 1 (szybki,
intuicyjny) i System 2 (wolny, analityczny). Cała gra mierzy, kiedy wygrywa
pierwszy z nich.
