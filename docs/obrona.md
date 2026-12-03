# Ściąga na obronę

## Jedno zdanie

Heurystyka to krótka gra, w której gracz jest wędrownym kupcem i trafia na
klasyczne pułapki myślenia z badań Kahnemana i Tversky'ego, a na końcu
dowiaduje się, czym były przystanki i w które pułapki wpadł.

## Pokaz (5 minut)

1. `go run ./cmd/heurystyka`: gra otwiera się we własnym oknie. Do punktu 5
   lepiej uruchomić `go run ./cmd/heurystyka -serve` i otworzyć
   http://localhost:8080 w zwykłej przeglądarce, bo tam są DevTools.
2. Daj komisji zagrać na swoim laptopie albo zagraj, mówiąc na głos, co
   wybierasz. Najlepiej działa, gdy ktoś z komisji odpowie „10” w pytaniu o
   miecz i pochwę.
3. Pokaż koniec gry: jarmark z sekretem drogi, drogę powrotną (na każdym
   przystanku werdykt i wyjaśnienie), a w domu rachunek „N razy na 11”,
   przydomek i cztery pułapki z nazwami.
4. Otwórz „Wyniki graczy” (`/stats.html`): zagadki, ramowanie, utopione
   koszty i mediany wycen po wysokiej, niskiej i bez liczby (od 5 gier).
5. Pokaż w DevTools odpowiedź `/api/run`: przeglądarka nie dostaje ani klucza
   odpowiedzi, ani nazwy mierzonego efektu.
6. `go test ./...`: testy przeglądu odpowiedzi, losowania, statystyk i serwera.

Przed obroną warto zebrać prawdziwe dane: uruchom `heurystyka -serve` i daj
link kilkunastu osobom w tej samej sieci (albo wystaw go przez ngrok czy VPS),
wtedy statystyki będą na żywych wynikach. Pustego pliku
`heurystyka-data/results.jsonl` nie ma potrzeby się wstydzić: strona statystyk
mówi wtedy „Na tym komputerze nikt jeszcze nie zagrał”.

## Architektura

```
okno gry (HTML + JS, bez frameworków; Windows: WebView2 przez Wails,
Linux: okno aplikacji Chromium)
   │  GET  /api/run      → ziarno + 16 kroków (bez klucza odpowiedzi)
   │  POST /api/results  → podsumowanie + odpowiedzi z kluczem i wyjaśnieniami
   │  GET  /api/stats    → zestawienie wszystkich gier
   ▼
serwer w Go (biblioteka standardowa; w tym samym programie co okno)
   ├─ internal/game/scenarios.go  pula sytuacji i klucz odpowiedzi
   ├─ internal/game/run.go        losowanie kolejności i wariantów kotwic z ziarna
   ├─ internal/game/profile.go    przegląd odpowiedzi i podsumowanie
   └─ internal/game/stats.go      zestawienie wszystkich gier
   ▼
heurystyka-data/results.jsonl obok programu (jedna gra = jeden wiersz JSON)
```

## Decyzje, o które mogą zapytać

**Dlaczego Go?** Jeden plik wykonywalny z wbudowanymi plikami gry (`go:embed`),
łatwe uruchomienie na dowolnym komputerze i proste testy. Jedyna zależność to
Wails, który na Windowsie daje natywne okno z WebView2.

**Dlaczego własne okno, a nie karta przeglądarki?** Gra wygląda jak program,
a nie strona: bez paska adresu, kart i tłumacza, który podsuwałby polskie
pytania po angielsku. Zamknięcie okna kończy program, więc nie zostaje proces
w tle. Serwer słucha tylko na 127.0.0.1, a do gry w sieci służy `-serve`.

**Dlaczego serwer nie trzyma sesji?** Cały przebieg gry wynika z ziarna.
Przeglądarka odsyła ziarno z odpowiedziami, serwer odtwarza przebieg i liczy
wynik. Mniej stanu, mniej błędów, restart serwera nie psuje trwających gier.

**Dlaczego klucz odpowiedzi nie trafia do przeglądarki w trakcie gry?** Gracz,
który zajrzy w DevTools, zobaczyłby, co jest mierzone, i odpowiadał „pod test”.
Klucz przychodzi dopiero z wynikiem, po ostatniej odpowiedzi. Nawet
identyfikatory kroków to zwykłe słowa („kowal”, „dywan”), a wartości przycisków
są neutralne („keep” / „drop” zamiast „sunk” / „cut”).

**Dlaczego gra nie daje wyniku w liczbach?** Bo przy 2–6 pytaniach na zjawisko
taka liczba wygląda na pomiar, a jest w dużej części szumem. Wersja 1.1 miała
sześć wskaźników i archetyp; teraz gra mówi zwykłymi słowami, co widać w
odpowiedziach, i tłumaczy każdą pułapkę. Co wycięto i dlaczego, opisuje
metodologia (rozdział „Co wycięliśmy i dlaczego”).

**Dlaczego efekt kotwicy jest tylko na stronie wyników?** Kotwica działa na
grupę: widać ją, porównując wyceny po wysokiej i niskiej liczbie u wielu osób.
Z trzech wycen jednej osoby nie da się jej rzetelnie policzyć.

**Czy rysunki nie podpowiadają?** Rysunek pokazuje tylko to, co stoi w treści:
dane zagadki bez rozwiązania, rzecz na sprzedaż bez żadnej liczby, obie strony wyboru z tą
samą wagą. Trzy rysunki, które w wersji 1.1 podpowiadały, są narysowane od
nowa.

**Dlaczego gra na początku nie mówi, co sprawdza?** Bo gracz uprzedzony o
ramowaniu albo kotwicy odpowiadałby inaczej. Ekran startowy mówi, co się
wydarzy i o co toczy się gra: droga lubi wyprowadzać kupców w pole. Wyjaśnienie
przychodzi po ostatniej odpowiedzi, w drodze powrotnej.

**Co to znaczy, że gra jest diagnostyczna?** Diagnozuje sposób podejmowania
decyzji w czterech sytuacjach opisanych w literaturze. Gracz dostaje diagnozę
swojej jednej gry: na każdym przystanku drogi powrotnej widzi, czy pułapka
zadziałała, a w domu rachunek „N razy na 11” i cztery pułapki z nazwami.
Diagnozę grupy pokazują „Wyniki graczy”. Gra mówi wprost, że to obraz jednej podróży, a nie
ocena człowieka.

**Po co droga powrotna?** Sama lista odpowiedzi na końcu nie uczyła: gracz nie
pamiętał już pytań. W drodze powrotnej wyjaśnienie stoi przy przystanku,
którego dotyczy, z jego rysunkiem i odpowiedzią gracza.

**Skąd przydomek i rachunek „N razy na 11”?** Przydomek to żart: dostaje go
pułapka, w którą gracz wpadał najczęściej. Rachunek to liczba pułapek, które
zadziałały w tej jednej grze (wyceny się nie liczą), bez normy i bez
porównania z innymi. Każdą z nich gracz widział wcześniej w drodze powrotnej.

**Czy jedna gra może ocenić człowieka?** Nie, i gra mówi to wprost. Mało pytań
na zjawisko i plan wewnątrzosobowy przy ramowaniu. To
narzędzie do pokazania zjawisk w grupie i do rozmowy o nich.

**Czy dźwięk nie wpływa na odpowiedzi?** Nie, bo po każdej odpowiedzi słychać
ten sam neutralny stuk. Gra nigdy nie nagradza dźwiękiem jednego wyboru.
Melodia zależy tylko od numeru etapu.

**Co ze zgodnością z RODO?** Nie zapisujemy IP, ciasteczek, nazw ani żadnego
identyfikatora. Wiersz z wynikami nie pozwala ustalić, kto grał.

**Co dalej?** Kotwice na 15. i 85. percentylu grupy kontrolnej, ramowanie w
planie międzyosobowym (każdy gracz widzi tylko jedną wersję pary) i eksport
do CSV.

## Ciekawostka na koniec

Na obrazku projektu w prawym dolnym rogu stoi drogowskaz „SZYBKO / WOLNO”. To
dwa systemy myślenia z *Pułapek myślenia* Kahnemana: System 1 (szybki,
intuicyjny) i System 2 (wolny, analityczny). Cała gra mierzy, kiedy wygrywa
pierwszy z nich.
