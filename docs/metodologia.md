# Metodologia

Heurystyka to gra, w której gracz nie wie dokładnie, co jest mierzone. Każda
decyzja po drodze jest przeniesieniem klasycznego zadania z psychologii
poznawczej do świata wędrownego kupca. Ten dokument opisuje, co mierzy każdy
wskaźnik, jak go liczymy i gdzie są ograniczenia.

## Przebieg gry

- 23 sytuacje w losowej kolejności, wyznaczonej przez ziarno (seed) losowane
  przy starcie gry. Ziarno wraca do serwera razem z odpowiedziami, więc serwer
  odtwarza przebieg bez przechowywania sesji.
- Kolejność jest losowana z ograniczeniami: dwie sytuacje tego samego rodzaju
  nie stoją obok siebie, a dwie wersje tej samej pary ramowania dzieli co
  najmniej 4 kroki. Gracz nie powinien zauważyć, że to samo pytanie wraca w
  innym przebraniu.
- Przeglądarka dostaje tylko tytuł, treść i przyciski. Klucz odpowiedzi,
  rodzaj zadania i wariant kotwicy zostają na serwerze (pilnuje tego test
  `TestAnswerKeyNotSentToClient`).
- Gra nie pokazuje wyników po drodze. Gdyby gracz widział rosnącą sakiewkę,
  wcześniejsze wygrane zmieniałyby jego skłonność do ryzyka (efekt „pieniędzy
  kasyna”, Thaler i Johnson, 1990).

### Dźwięk i ilustracje

Gra ma dźwięk i rysunek do każdej sceny, ale żadne z nich nie może wpływać
na pomiar:

- **Po każdej odpowiedzi słychać ten sam neutralny stuk**, niezależnie od
  wyboru. Nie ma dźwięku wygranej ani przegranej. Gdyby „Gram” brzmiało jak
  brzęk monet, gra nagradzałaby jedną z odpowiedzi i zawyżała skłonność do
  ryzyka, czyli psuła pomiar awersji do straty.
- Melodia podróży zależy tylko od numeru etapu (kolejna nuta skali doryckiej),
  a nie od treści sceny ani od odpowiedzi.
- Dźwięk jest syntetyzowany w przeglądarce (Web Audio API, struna szarpana
  algorytmem Karplusa–Stronga), bez plików i cudzych licencji. Można go
  wyłączyć przyciskiem, wybór jest zapamiętywany.
- Każdy rysunek pokazuje to, o co pyta scena, i nic ponad to. Zagadki CRT
  mają na rysunku tylko dane z treści (np. miecz i pochwę z klamrą „110
  razem”), nigdy rozwiązanie. Zakłady to moneta z dwiema gałęziami: 50%,
  +wygrana i −100. Wyceny pokazują przedmiot z pustą metką „?”, bez kotwicy.
  Utopione koszty zestawiają to, co już zapłacone, z tym, co jest do wyboru.
- Rysunki ramowania pokazują tylko sytuację, bez wyników, a obie wersje tej
  samej pary wyglądają zupełnie inaczej (domy i flakony medyka przy zarazie,
  pusty worek i miska przy głodzie), żeby gracz nie rozpoznał drugiej wersji
  tego samego problemu.
- Okno ma własne ozdoby: niebo w nagłówku i krajobraz na dole (drzewo,
  płot, kamień milowy, owca, studnia, drogowskaz, wiatrak i miasteczko w
  oddali). Są zawsze takie same, przez całą grę i dla każdej odpowiedzi, i
  nie ma w nich pieniędzy, kości ani napisów (drogowskaz ma puste strzałki).
  Hasło w nagłówku, „Na szlaku kupców”, też jest neutralne: hasło w rodzaju
  „szybko czy wolno?” podpowiadałoby, żeby się zastanowić, i zawyżało wynik
  zagadek CRT. Wóz na drodze nad krajobrazem jedzie tylko według numeru
  przystanku, a kropki na drodze to przystanki: zapełniają się tylko te
  już minięte, bez względu na odpowiedzi. Motyw (ciemny albo jasny) wybiera gracz albo system, nie scena.

## Wskaźniki

### 1. Refleksja (Cognitive Reflection Test)

Sześć pytań, w których pierwsza, szybka odpowiedź jest błędna:

| Pytanie | Poprawna | Intuicyjna | Źródło |
|---|---|---|---|
| Kowal (miecz i pochwa) | 5 | 10 | Frederick (2005) |
| Podkowy | 5 | 100 | Frederick (2005) |
| Mech na stawie | 47 | 24 | Frederick (2005) |
| Wyścig na jarmarku | 2 | 1 | Thomson i Oppenheimer (2016) |
| Pasterz | 8 | 7 | Thomson i Oppenheimer (2016) |
| Grabarz (dół 3×3×3) | 0 | 27 | Thomson i Oppenheimer (2016) |

**Refleksja** = odsetek poprawnych odpowiedzi. Osobno liczymy odpowiedzi
intuicyjne: to one, a nie dowolne błędy, świadczą o „Systemie 1” (Kahneman, 2011).

Trzy pytania z CRT-2 dodaliśmy, bo oryginalne zadania Fredericka są bardzo
znane i część graczy może pamiętać odpowiedzi.

### 2. Nadmierna pewność siebie

Po każdym pytaniu CRT gracz ocenia, jaka jest szansa, że odpowiedział
poprawnie (20, 40, 60, 80 albo 100%).

**Nadmierna pewność** = średnia deklarowana pewność − odsetek poprawnych
odpowiedzi (w punktach procentowych). 0 to idealna kalibracja, wartość
dodatnia oznacza, że gracz jest pewniejszy, niż wynika z trafności. To
klasyczna miara kalibracji (Lichtenstein, Fischhoff i Phillips, 1982).
Pytania CRT dobrze się do tego nadają, bo błędna odpowiedź intuicyjna
„wydaje się” oczywista.

### 3. Efekt zakotwiczenia

Trzy wyceny: dywan, koń, pierścień. Każdy gracz dostaje **każdy wariant
dokładnie raz**, na losowo wybranym przedmiocie:

- **wysoka kotwica**: „Jest wart więcej czy mniej niż 900 monet?”,
- **niska kotwica**: „…więcej czy mniej niż 60 monet?”,
- **grupa kontrolna**: samo pytanie o cenę, bez liczby.

Na poziomie grupy liczymy **indeks zakotwiczenia** (Jacowitz i Kahneman, 1995):

```
indeks = (mediana wycen po wysokiej kotwicy − mediana po niskiej) / (wysoka kotwica − niska kotwica)
```

0 oznacza brak efektu, 1 oznacza, że wyceny przesuwają się tak samo jak kotwica.

Dla pojedynczego gracza liczymy, jak mocno jego wycena przesunęła się od
wartości odniesienia w stronę kotwicy:

```
przyciąganie = (wycena − odniesienie) / (kotwica − odniesienie)
```

i uśredniamy po dwóch przedmiotach z kotwicą (wynik przycinany do [−1, 2],
żeby jedna absurdalna odpowiedź nie zniszczyła średniej).

**Skąd wartość odniesienia?** Z grupy kontrolnej. Dopóki dany przedmiot nie ma
co najmniej 10 odpowiedzi kontrolnych, używamy wartości wstępnej przyjętej przez
autora (300, 300 i 200 monet). Potem serwer automatycznie podstawia medianę
odpowiedzi kontrolnych. Każdy gracz dorzuca jedną odpowiedź kontrolną, więc
kalibracja dzieje się sama w trakcie zbierania danych. Strona statystyk
pokazuje, czy odniesienie jest jeszcze wstępne, czy już „z danych”.

### 4. Efekt ramowania

Trzy pary decyzji. W każdej parze opcje są matematycznie identyczne, różni się
tylko opis: raz jako zysk („uratujesz 200 osób”), raz jako strata („400 osób umrze”).

| Para | Źródło | Wynik oryginalny (pewna opcja: zysk / strata) |
|---|---|---|
| Epidemia (zaraza / głód) | Tversky i Kahneman (1981) | 72% / 22% |
| Wozy karawany (napad / powódź) | wariant autora, ta sama struktura z szansą 50/50 | – |
| Pieniądze cechu (dar / podatek) | Kahneman i Tversky (1979), problemy 11 i 12 | 84% / 31% |

**Ramowanie** = odsetek par, w których gracz wybrał pewną opcję przy opisie
zysku i ryzykowną przy opisie straty, czyli zmienił decyzję dokładnie tak, jak
przewiduje teoria perspektywy.

### 5. Awersja do straty

Pięć zakładów 50/50 ze stałą stratą 100 monet i wygraną 120, 150, 200, 250 albo
300. To uproszczona wersja paradygmatu mieszanych zakładów (Tom i in., 2007).

**Awersja do straty** λ ≈ najmniejszy stosunek wygranej do straty, przy którym
gracz przyjął zakład. Osoba neutralna wobec ryzyka przyjmuje każdy z nich
(λ ≈ 1,2 lub mniej), typowa wartość w literaturze to około 2
(Kahneman i Tversky, 1979). Gracz, który odrzucił wszystkie zakłady, dostaje
wynik „> ×3”: jego λ jest większa niż największy oferowany stosunek, a nie
„brak danych”.

### 6. Efekt utopionych kosztów

Trzy sytuacje, w których wcześniejszy wydatek nie powinien mieć znaczenia dla
decyzji:

| Sytuacja | Pierwowzór |
|---|---|
| Dwie karawany (droższa i gorsza czy tańsza i lepsza) | wycieczka narciarska, Arkes i Blumer (1985) |
| Statek (dokończyć, choć konkurent ma lepszy) | samolot niewidzialny dla radarów, Arkes i Blumer (1985) |
| Wędrowna trupa (zostać na nudnym przedstawieniu) | bilet do teatru, Arkes i Blumer (1985) |

**Utopione koszty** = odsetek wyborów „płacę dalej”.

## Profil i porównanie

Na końcu gracz widzi sześć wskaźników, każdy na skali z zaznaczoną średnią
wcześniejszych graczy, oraz jedną etykietę-podsumowanie (np. „Strażnik
Sakiewki”), wybraną według najsilniej zaznaczonej tendencji. Etykieta służy
zabawie i zapamiętaniu wyniku, nie diagnozie.

Strona `/stats.html` pokazuje wyniki całej grupy: średnie wskaźników, wykres
ramowania obok wartości z oryginalnych badań, tabelę zakotwiczenia z indeksem
Jacowitza i Kahnemana, krzywą przyjmowania zakładów i wyniki każdego pytania CRT.

## Dane i prywatność

Każda zakończona gra to jeden wiersz w `heurystyka-data/results.jsonl`: czas, ziarno,
warianty kotwic, odpowiedzi i obliczony profil. Serwer nie zapisuje adresu IP,
nazwy, ciasteczek ani żadnego identyfikatora gracza. Profile w statystykach są
przeliczane od nowa z aktualnymi wartościami odniesienia, więc stare i nowe gry
są porównywalne.

## Ograniczenia

- **Mało pozycji na wskaźnik.** 2 do 6 pytań na efekt to dość, żeby pokazać
  zjawisko w grupie, ale wynik pojedynczej osoby jest zaszumiony. Dlatego gra
  mówi wprost: „to gra, nie diagnoza”.
- **Ramowanie w planie wewnątrzosobowym.** Każdy gracz widzi obie wersje pary.
  W oryginale (Tversky i Kahneman, 1981) różne osoby widziały różne wersje.
  Gracz, który rozpozna parę, może chcieć być konsekwentny, co zaniża efekt.
  Rozsunięcie par w czasie i zmiana fabuły (zaraza / głód) to łagodzi, ale nie
  usuwa.
- **Odniesienie dla kotwic na starcie jest wstępne.** Dopóki nie ma 10 odpowiedzi
  kontrolnych na przedmiot, wynik indywidualny zależy od wartości przyjętej przez
  autora. Indeks grupowy z niej nie korzysta.
- **Kotwice nie są jeszcze dobrane do rozkładu.** Jacowitz i Kahneman ustawiali
  kotwice na 15. i 85. percentylu odpowiedzi grupy kontrolnej. Gdy zbierze się
  grupa kontrolna, kotwice warto przestawić w ten sposób.
- **Znajomość zadań.** Pytania CRT i problem epidemii są znane z internetu i
  wykładów. Fabuła kupca częściowo to maskuje.
- **Zakłady są hipotetyczne.** Nikt nie traci prawdziwych pieniędzy. Badania
  pokazują podobne wzorce przy zakładach realnych i hipotetycznych, ale siła
  efektu może się różnić.
- **Dobór próby.** Grają osoby, które same zechciały zagrać (najczęściej
  studenci), więc wyniki nie są reprezentatywne dla populacji.
- **Polskie wersje zadań nie są zwalidowane.** To tłumaczenia i adaptacje autora.

## Bibliografia

- Arkes, H. R., i Blumer, C. (1985). The psychology of sunk cost. *Organizational Behavior and Human Decision Processes*, 35(1), 124–140.
- Frederick, S. (2005). Cognitive reflection and decision making. *Journal of Economic Perspectives*, 19(4), 25–42.
- Jacowitz, K. E., i Kahneman, D. (1995). Measures of anchoring in estimation tasks. *Personality and Social Psychology Bulletin*, 21(11), 1161–1166.
- Kahneman, D. (2011). *Thinking, Fast and Slow*. Farrar, Straus and Giroux. (Wyd. pol. *Pułapki myślenia. O myśleniu szybkim i wolnym*, Media Rodzina, 2012.)
- Kahneman, D., i Tversky, A. (1979). Prospect theory: An analysis of decision under risk. *Econometrica*, 47(2), 263–291.
- Lichtenstein, S., Fischhoff, B., i Phillips, L. D. (1982). Calibration of probabilities: The state of the art to 1980. W: D. Kahneman, P. Slovic, A. Tversky (red.), *Judgment under Uncertainty: Heuristics and Biases* (s. 306–334). Cambridge University Press.
- Thaler, R. H., i Johnson, E. J. (1990). Gambling with the house money and trying to break even. *Management Science*, 36(6), 643–660.
- Thomson, K. S., i Oppenheimer, D. M. (2016). Investigating an alternate form of the cognitive reflection test. *Judgment and Decision Making*, 11(1), 99–113.
- Tom, S. M., Fox, C. R., Trepel, C., i Poldrack, R. A. (2007). The neural basis of loss aversion in decision-making under risk. *Science*, 315(5811), 515–518.
- Tversky, A., i Kahneman, D. (1974). Judgment under uncertainty: Heuristics and biases. *Science*, 185(4157), 1124–1131.
- Tversky, A., i Kahneman, D. (1981). The framing of decisions and the psychology of choice. *Science*, 211(4481), 453–458.
