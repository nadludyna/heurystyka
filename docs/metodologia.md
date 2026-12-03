# Metodologia

Heurystyka to krótka gra o skrótach myślowych. Gracz jest wędrownym kupcem i po
drodze trafia na 16 przystanków: zagadki, w których pierwsza myśl prowadzi w złą
stronę, ten sam wybór opisany raz jako zysk, a raz jako strata, sytuacje, w
których coś jest już zapłacone, i wyceny po usłyszanej liczbie. Na końcu widzi
swoje odpowiedzi z wyjaśnieniem. Ten dokument opisuje, co gra sprawdza, jak to
liczy, czego celowo nie robi i gdzie są ograniczenia.

## Przebieg gry

- 16 sytuacji w losowej kolejności, wyznaczonej przez ziarno (seed) losowane
  przy starcie gry. Ziarno wraca do serwera razem z odpowiedziami, więc serwer
  odtwarza przebieg bez przechowywania sesji.
- Kolejność jest losowana z ograniczeniami: dwie sytuacje tego samego rodzaju
  nie stoją obok siebie, a dwie wersje tej samej pary ramowania dzieli co
  najmniej 4 kroki. Gracz nie powinien zauważyć, że to samo pytanie wraca w
  innym przebraniu.
- W trakcie gry przeglądarka dostaje tylko tytuł, treść i przyciski. Klucz
  odpowiedzi, rodzaj zadania i wariant kotwicy zostają na serwerze (pilnuje tego
  test `TestAnswerKeyNotSentToClient`). Dopiero po ostatniej odpowiedzi serwer
  odsyła razem z wynikiem dobre odpowiedzi i wyjaśnienia.
- Gra nie pokazuje wyników po drodze, żeby wcześniejsze odpowiedzi nie
  zmieniały kolejnych.

### Dźwięk i rysunki

- **Po każdej odpowiedzi słychać ten sam neutralny stuk**, niezależnie od
  wyboru. Melodia podróży zależy tylko od numeru przystanku. Dźwięk jest
  syntetyzowany w przeglądarce (Web Audio API) i można go wyłączyć.
- **Sceny to sam tekst, bez rysunków.** Każdy rysunek powtarzał dane z treści,
  a niektóre same coś podpowiadały: akcent na jednym z drogowskazów (Dwie
  karawany), kolor na jednej stronie wyboru (Statek), dół narysowany jako pusta
  przestrzeń, czyli rozwiązanie (Grabarz).
- Odpowiedź podświetla się pod kursorem dopiero, gdy kursor się ruszy: kursor
  zostawiony tam, gdzie był przycisk „Dalej”, nie może wyglądać jak wybór
  następnej odpowiedzi.
- Okno nie ma ozdób poza drogą z wozem na dole. Wóz jedzie według numeru
  przystanku, a kropki to przystanki: zapełniają się tylko te już minięte, bez
  względu na odpowiedzi. Nagłówek to sama nazwa gry, bez hasła: hasło w rodzaju
  „szybko czy wolno?” podpowiadałoby, żeby się zastanowić.

## Co gra sprawdza

### 1. Zagadki (Cognitive Reflection Test)

Sześć zagadek, w których pierwsza, szybka odpowiedź jest błędna:

| Zagadka | Dobra | Pierwsza myśl | Źródło |
|---|---|---|---|
| Kowal (miecz i pochwa) | 5 | 10 | Frederick (2005) |
| Podkowy | 5 | 100 | Frederick (2005) |
| Mech na stawie | 47 | 24 | Frederick (2005) |
| Wyścig na jarmarku | 2 | 1 | Thomson i Oppenheimer (2016) |
| Pasterz | 8 | 7 | Thomson i Oppenheimer (2016) |
| Grabarz (dół 3×3×3) | 0 | 27 | Thomson i Oppenheimer (2016) |

Gracz dostaje liczbę dobrych odpowiedzi („dobrze 4 z 6”) i przy każdej błędnej
dobrą odpowiedź z wyjaśnieniem. Gdy błędna odpowiedź to ta typowa, gra oznacza
ją jako „pierwszą myśl”: to ona, a nie dowolny błąd, świadczy o „Systemie 1”
(Kahneman, 2011).

### 2. Ten sam wybór, inne słowa (efekt ramowania)

Dwie pary decyzji. W każdej parze opcje są matematycznie identyczne, różni się
tylko opis: raz jako zysk, raz jako strata.

| Para | Źródło | Wynik oryginalny (pewna opcja: zysk / strata) |
|---|---|---|
| Zaraza i głód | Tversky i Kahneman (1981) | 72% / 22% |
| Dar i podatek cechu | Kahneman i Tversky (1979), problemy 11 i 12 | 84% / 31% |

Gracz widzi, w ilu parach jego decyzja się zmieniła, i dla każdej pary oba
swoje wybory obok siebie z wyjaśnieniem, dlaczego to ten sam wybór.

### 3. Już zapłacone (efekt utopionych kosztów)

Trzy sytuacje, w których wcześniejszy wydatek nie powinien mieć znaczenia:

| Sytuacja | Pierwowzór |
|---|---|
| Dwie karawany (droższa i gorsza czy tańsza i lepsza) | wycieczka narciarska, Arkes i Blumer (1985) |
| Statek (dokończyć, choć konkurent ma lepszy) | samolot niewidzialny dla radarów, Arkes i Blumer (1985) |
| Wędrowna trupa (zostać na nudnym przedstawieniu) | bilet do teatru, Arkes i Blumer (1985) |

Gracz widzi, w ilu sytuacjach został przy tym, co już opłacone, i przy
każdej, dlaczego zapłacone pieniądze nie powinny decydować.

### 4. Wyceny (efekt zakotwiczenia)

Trzy wyceny: dywan, koń, pierścień. Każdy gracz dostaje każdy wariant dokładnie
raz, na losowo wybranym przedmiocie: pytanie z wysoką liczbą („Jest wart więcej
czy mniej niż 900 monet?”), z niską albo bez liczby.

Kotwica działa na grupę, a nie da się jej rzetelnie zmierzyć u jednej osoby z
trzech wycen. Dlatego gracz widzi tylko, jaka liczba padła w pytaniu i jaka
była jego wycena, a efekt pokazuje strona „Wyniki graczy”: środkowa wycena
(mediana) po wysokiej liczbie, po niskiej i bez liczby (Tversky i Kahneman,
1974; Jacowitz i Kahneman, 1995).

## Koniec gry

Gracz nie dostaje wyniku w punktach, procentach ani etykiety. Dostaje trzy
zdania w zwykłych słowach (zagadki, pary, już zapłacone) i swoje odpowiedzi
jedną po drugiej, z dobrą odpowiedzią i wyjaśnieniem tam, gdzie ma to sens. Na
końcu zdanie: „To gra, nie diagnoza”.

Zdania o parach i o tym, co już zapłacone, opisują wybór i go nie oceniają
(„wybierasz inaczej przy opisie zysku niż przy opisie straty”, „zostajesz przy
tym, co już opłacone”): ekran startowy mówi, że w wyborach nie ma dobrej
odpowiedzi, więc wynik nie może twierdzić, że był „lepszy wybór”. Ocena zostaje
w wyjaśnieniu pod każdą sytuacją.

## Wyniki graczy

Strona `/stats.html` pokazuje wyniki wszystkich gier na tym komputerze: przy
każdej zagadce udział dobrych odpowiedzi i typowej pomyłki, przy każdej parze
ramowania udział pewnej opcji przy opisie zysku i straty, przy sytuacjach
„już zapłacone” udział zostających przy opłaconym, a przy wycenach mediany po
wysokiej liczbie, niskiej i bez liczby. Wykresy pojawiają się od 5 gier:
wcześniej procenty mówią więcej o przypadku niż o graczach. Z tego samego
powodu mediana wyceny pokazuje się dopiero od 5 wycen w danym wariancie; każdy
gracz daje jedną wycenę na wariant, więc trzeba na to kilkunastu gier.

Na stronę prowadzi tylko przycisk na ekranie końcowym, nie ma go na starcie.
Strona nazywa typowe błędne odpowiedzi i pokazuje liczby, które padają w
pytaniach o cenę, więc gracz, który zajrzałby tam przed pierwszą grą, znałby
zadania. Z wyników wraca się do przeglądu swoich odpowiedzi.

## Dane i prywatność

Każda zakończona gra to jeden wiersz w `heurystyka-data/results.jsonl`: czas,
ziarno, warianty kotwic, odpowiedzi i krótkie podsumowanie. Serwer nie zapisuje
adresu IP, nazwy, ciasteczek ani żadnego identyfikatora gracza. Plik tylko
przyrasta. Wiersze z wersji 1.0 i 1.1 dalej się liczą: odpowiedzi na pytania,
których już nie ma w grze (zakłady, napad i powódź), są pomijane, pozostałe
wchodzą do statystyk.

## Co wycięliśmy i dlaczego (3 grudnia 2026)

Wersja 1.1 miała 23 przystanki i pokazywała na końcu sześć wskaźników z
dokładnością do punktu procentowego, archetyp gracza i średnie innych. Przy
2–6 pytaniach na wskaźnik takie liczby wyglądały na pomiar, a były w dużej
części szumem. Dlatego:

- **Nadmierna pewność siebie**: usunięta ocena pewności po każdej zagadce.
  Pięć ocen to za mało na kalibrację, a pytanie wydłużało każdą zagadkę.
- **Awersja do straty**: usunięte pięć zakładów o rzut monetą. Próg przyjęcia
  zakładu z pięciu hipotetycznych pytań mówi niewiele, a zakłady zajmowały
  piątą część gry.
- **Para „wozy karawany”** (napad i powódź): usunięta, bo była wariantem autora
  bez pierwowzoru w literaturze.
- **Wskaźnik zakotwiczenia u gracza**: usunięty, zostaje tylko wynik grupy
  (patrz wyżej). Razem z nim zniknęła kalibracja wartości odniesienia.
- **Profil z liczbami, skale, archetyp i porównanie ze średnią**: zastąpione
  zdaniami w zwykłych słowach i przeglądem odpowiedzi.
- **Ozdoby okna** (niebo, krajobraz, hasło) i rysunki scen: usunięte.
- Treść „Głodu” przeniesiona z karawany kupca do grupy pielgrzymów, z którymi
  gracz idzie przez góry: 600 osób w karawanie nie pasowało do świata gry.
  Liczby i struktura zadania są bez zmian.

## Ograniczenia

- **Mało pytań.** 2 do 6 pytań na zjawisko wystarczy, żeby pokazać je w grupie
  i porozmawiać o nim, ale nie do oceny jednej osoby. Dlatego gra nie daje
  wyniku w liczbach.
- **Ramowanie w planie wewnątrzosobowym.** Każdy gracz widzi obie wersje pary.
  W oryginale (Tversky i Kahneman, 1981) różne osoby widziały różne wersje.
  Gracz, który rozpozna parę, może chcieć być konsekwentny, co zaniża efekt.
  Rozsunięcie par w czasie i zmiana historii to łagodzi, ale nie usuwa.
- **Kotwice nie są jeszcze dobrane do rozkładu.** Jacowitz i Kahneman ustawiali
  kotwice na 15. i 85. percentylu odpowiedzi grupy kontrolnej. Gdy zbierze się
  grupa kontrolna, kotwice warto przestawić w ten sposób.
- **Znajomość zadań.** Zagadki CRT i problem epidemii są znane z internetu i
  wykładów. Historia kupca częściowo to maskuje.
- **Dobór próby.** Grają osoby, które same zechciały zagrać (najczęściej
  studenci), więc wyniki nie są reprezentatywne.
- **Polskie wersje zadań nie są zwalidowane.** To tłumaczenia i adaptacje autora.

## Bibliografia

- Arkes, H. R., i Blumer, C. (1985). The psychology of sunk cost. *Organizational Behavior and Human Decision Processes*, 35(1), 124–140.
- Frederick, S. (2005). Cognitive reflection and decision making. *Journal of Economic Perspectives*, 19(4), 25–42.
- Jacowitz, K. E., i Kahneman, D. (1995). Measures of anchoring in estimation tasks. *Personality and Social Psychology Bulletin*, 21(11), 1161–1166.
- Kahneman, D. (2011). *Thinking, Fast and Slow*. Farrar, Straus and Giroux. (Wyd. pol. *Pułapki myślenia. O myśleniu szybkim i wolnym*, Media Rodzina, 2012.)
- Kahneman, D., i Tversky, A. (1979). Prospect theory: An analysis of decision under risk. *Econometrica*, 47(2), 263–291.
- Thomson, K. S., i Oppenheimer, D. M. (2016). Investigating an alternate form of the cognitive reflection test. *Judgment and Decision Making*, 11(1), 99–113.
- Tversky, A., i Kahneman, D. (1974). Judgment under uncertainty: Heuristics and biases. *Science*, 185(4157), 1124–1131.
- Tversky, A., i Kahneman, D. (1981). The framing of decisions and the psychology of choice. *Science*, 211(4481), 453–458.
