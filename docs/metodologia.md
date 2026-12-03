# Metodologia

Heurystyka to krótka gra o skrótach myślowych. Gracz jest wędrownym kupcem i po
drodze trafia na 16 przystanków: zagadki, w których pierwsza myśl prowadzi w złą
stronę, ten sam wybór opisany raz jako zysk, a raz jako strata, sytuacje, w
których coś jest już zapłacone, i wyceny po usłyszanej liczbie. Na końcu widzi
swoje odpowiedzi z wyjaśnieniem. Ten dokument opisuje, co gra sprawdza, jak to
liczy, czego celowo nie robi i gdzie są ograniczenia.

## Przebieg gry

- 16 sytuacji w stałej kolejności, bo razem tworzą jedną drogę: kuźnia, staw,
  wioska, miasto, rozstaje, przełęcz, port, jarmark. Każdy przystanek zaczyna
  się tam, gdzie skończył się poprzedni. Losowane są tylko liczby w pytaniach
  o cenę; wyznacza je ziarno (seed) losowane przy starcie gry. Ziarno wraca do serwera razem z odpowiedziami, więc serwer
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

### Początek, przystanek, koniec

- **Ekran startowy mówi, w co gracz gra i po co, a nie co gra sprawdza.**
  Gracz dowiaduje się, że jedzie na jarmark, że czeka go 16 przystanków trzech
  rodzajów (zagadki, wybory, wyceny), że ta droga lubi wyprowadzać kupców w pole i że
  na jarmarku zobaczy, ile razy jej się udało. To jest stawka gry: bez niej
  16 kart nie miało celu. Nazwy pułapek padają dopiero po grze: gracz
  uprzedzony o ramowaniu albo o kotwicy odpowiadałby inaczej.
- **Każdy przystanek ma ten sam układ.** Tytuł, obok rysunek, pod tytułem
  dwa akapity: szarym drukiem opowieść (gdzie jesteś i kto mówi), zwykłym to,
  co trzeba wiedzieć (dane zadania). Pytanie i odpowiedzi stoją na dole
  karty, zawsze w tym samym miejscu. Gracz ma od razu widzieć, co jest
  tłem, co danymi, a o co się go pyta.
- **Po ostatnim przystanku gra się odwraca.** Na jarmarku pada sekret (każdy
  przystanek zastawiał pułapkę na skrót myślowy), a gracz wraca tą samą drogą
  i na każdym przystanku widzi, czy pułapka zadziałała (patrz „Koniec gry”).
- **Na drodze jedzie wóz z koniem i woźnicą.** W drodze powrotnej jest
  odwrócony i jedzie w lewo, a na końcu staje tam, skąd wyruszył.

### Dźwięk i rysunki

- **Po każdej odpowiedzi słychać ten sam neutralny stuk**, niezależnie od
  wyboru. Melodia podróży zależy tylko od numeru przystanku. Dźwięk jest
  syntetyzowany w przeglądarce (Web Audio API) i można go wyłączyć.
- **Każdy przystanek ma rysunek: jeden znany piktogram rzeczy, o której
  mowa** (miecz, podkowa, owca, statek). Opowiada tekst, rysunek ma tylko
  dać oku punkt zaczepienia, więc musi być rozpoznawalny od pierwszego
  spojrzenia. Piktogramy pochodzą z otwartego zbioru Material Design Icons
  (Pictogrammers, licencja Apache 2.0); wóz z koniem i woźnicą jest
  narysowany dla tej gry. Żaden piktogram nie pokazuje liczby, rozwiązania
  ani „pierwszej myśli”, a dwa przystanki jednej pary ramowania mają różne
  znaki (wirus i góry, prezent i moneta na dłoni). Wersja 1.2 nie miała
  rysunków, bo trzy z nich podpowiadały: akcent na jednym drogowskazie
  (Dwa targi, wtedy Dwie karawany), kolor tylko po jednej stronie wyboru
  (Statek), dół narysowany jako pusta przestrzeń (Grabarz).
- Rysunek ma na każdym przystanku ten sam rozmiar i to samo miejsce. Cały
  przystanek mieści się w oknie 760×660 bez przewijania.
- Odpowiedź podświetla się pod kursorem dopiero, gdy kursor się ruszy: kursor
  zostawiony tam, gdzie był przycisk „Dalej”, nie może wyglądać jak wybór
  następnej odpowiedzi.
- Okno ma niebo w nagłówku i pas trawy pod drogą; nic, co jest na drodze,
  na niego nie zachodzi. Nie zmieniają się w
  trakcie gry i nie ma w nich pieniędzy, kości ani słów. Wóz jedzie według
  numeru przystanku, a kropki to przystanki: zapełniają się tylko te już
  minięte, bez względu na odpowiedzi. Nagłówek to sama nazwa gry, bez hasła:
  hasło w rodzaju „szybko czy wolno?” podpowiadałoby, żeby się zastanowić.

## Co gra sprawdza

### 1. Zagadki (Cognitive Reflection Test)

Sześć zagadek, w których pierwsza, szybka odpowiedź jest błędna:

| Zagadka | Dobra | Pierwsza myśl | Źródło |
|---|---|---|---|
| Ostra cena (miecz i pochwa) | 5 | 10 | Frederick (2005) |
| Sto młotów (podkowy) | 5 | 100 | Frederick (2005) |
| Zielony kożuch (rzęsa na stawie) | 47 | 24 | Frederick (2005) |
| Tuż przed metą (wyścig) | 2 | 1 | Thomson i Oppenheimer (2016) |
| Zły rok pasterza (owce) | 8 | 7 | Thomson i Oppenheimer (2016) |
| Duma grabarza (dół 3×3×3) | 0 | 27 | Thomson i Oppenheimer (2016) |

Gracz dostaje liczbę dobrych odpowiedzi („dobrze 4 z 6”) i przy każdej błędnej
dobrą odpowiedź z wyjaśnieniem. Gdy błędna odpowiedź to ta typowa, gra oznacza
ją jako „pierwszą myśl”: to ona, a nie dowolny błąd, świadczy o „Systemie 1”
(Kahneman, 2011).

### 2. Ten sam wybór, inne słowa (efekt ramowania)

Dwie pary decyzji. W każdej parze opcje są matematycznie identyczne, różni się
tylko opis: raz jako zysk, raz jako strata.

| Para | Źródło | Wynik oryginalny (pewna opcja: zysk / strata) |
|---|---|---|
| Zaraza i głód (przystanki „Mór” i „Przełęcz Głodu”) | Tversky i Kahneman (1981) | 72% / 22% |
| Dar i podatek cechu („Hojny cech” i „Cech daje, cech bierze”) | Kahneman i Tversky (1979), problemy 11 i 12 | 84% / 31% |

Gracz widzi w drodze powrotnej oba swoje wybory z pary obok siebie, wyjaśnienie,
dlaczego to ten sam wybór, i wynik oryginału. W wersji 1.3 obie sytuacje pary
„Zaraza i głód” pytają o radę („Który mu radzisz?”), bo kupiec nie leczy wioski
ani nie prowadzi pielgrzymów: bez tego gracz nie wiedział, czemu decyzja jest
jego. W oryginale badani też wskazywali program, który popierają. Liczby i
opcje są bez zmian.

### 3. Już zapłacone (efekt utopionych kosztów)

Trzy sytuacje, w których wcześniejszy wydatek nie powinien mieć znaczenia:

| Sytuacja | Pierwowzór |
|---|---|
| Rozstaje (dwa targi: droższy i gorszy czy tańszy i lepszy) | wycieczka narciarska, Arkes i Blumer (1985) |
| Kadłub w porcie (dokończyć statek na sprzedaż, choć inny szkutnik wystawił lepszy i tańszy) | samolot niewidzialny dla radarów, Arkes i Blumer (1985) |
| Długi wieczór (zostać na nudnym przedstawieniu) | bilet do teatru, Arkes i Blumer (1985) |

Gracz widzi, w ilu sytuacjach został przy tym, co już opłacone, i przy
każdej, dlaczego zapłacone pieniądze nie powinny decydować.

Do wersji 1.2 gracz budował statek dla siebie. Wtedy dopłata 100 monet do
prawie gotowego statku była rozsądna i wybór „kończę” nie świadczył o
utopionych kosztach. Od wersji 1.3 statek jest na sprzedaż, jak samolot w
pierwowzorze: lepszy i tańszy produkt konkurenta odbiera mu kupców. Liczby
(900 z 1000) są bez zmian.

### 4. Wyceny (efekt zakotwiczenia)

Trzy wyceny: dywan, koń, pierścień. Każdy gracz dostaje każdy wariant dokładnie
raz, na losowo wybranym przedmiocie: pytanie z wysoką liczbą („Jest wart więcej
czy mniej niż 900 monet?”), z niską albo bez liczby.

Kotwica działa na grupę, a nie da się jej rzetelnie zmierzyć u jednej osoby z
trzech wycen. Dlatego gracz widzi tylko, jaka liczba padła w pytaniu i jaka
była jego wycena, a efekt pokazuje strona „Wyniki graczy”: środkowa wycena
(mediana) po wysokiej liczbie, po niskiej i bez liczby (Tversky i Kahneman,
1974; Jacowitz i Kahneman, 1995).

Od wersji 1.3 każda wycena mówi wprost: „Cen w tych stronach nie znasz”, a
pytanie brzmi „Na ile monet go wyceniasz?”. Wcześniej gracz nie wiedział, czy
ma zgadywać, czy powinien znać cenę. Niepewność co do wartości to warunek, w
którym kotwica działa (Jacowitz i Kahneman, 1995), więc zdanie nazywa to, co
i tak było założeniem zadania.

## Koniec gry

Koniec ma trzy kroki.

1. **Jarmark.** Dwa zdania: każdy przystanek zastawiał pułapkę na skrót
   myślowy, czyli heurystykę, a gracz wraca tą samą drogą.
2. **Droga powrotna.** Te same przystanki w odwrotnej kolejności, jedna karta
   naraz, z rysunkiem przystanku. Zagadka i sytuacja „już zapłacone” mają
   własną kartę: treść, odpowiedź gracza, werdykt („Pułapka zadziałała” albo
   „Pułapka nie zadziałała”) i wyjaśnienie. Para ramowania ma jedną kartę z
   obydwoma wyborami obok siebie, wyjaśnieniem i wynikiem oryginalnego badania
   (72% i 22%; 84% i 31%). Trzy wyceny mają jedną kartę bez werdyktu: liczby z
   pytań, wyceny gracza i zdanie, że tę pułapkę widać dopiero w grupie. Razem
   12 kart. Dźwięk karty zależy tylko od numeru przystanku, nie od werdyktu.
3. **Dom.** Zdanie „Droga wyprowadziła cię w pole N razy na 11” i cztery
   pułapki: zwykła nazwa, nazwa z literatury, jedno zdanie o tym, na czym
   polega, i jedno o odpowiedziach gracza („Dobrze 4 z 6. Pierwsza myśl wygrała
   2 razy.”). Pułapka, w którą gracz wpadł choć raz, jest wyróżniona. Na końcu
   zdanie: „To obraz jednej podróży, a nie ocena człowieka”.

**Rachunek 11 pułapek** to 6 zagadek (liczy się „pierwsza myśl”, czyli typowa
błędna odpowiedź; inna pomyłka nie), 2 pary ramowania (liczy się zmiana wyboru)
i 3 sytuacje „już zapłacone” (liczy się zostanie przy opłaconym). Wyceny są
poza rachunkiem. To liczba zdarzeń z tej jednej gry, a nie wynik na skali:
nie ma przy niej normy, procentu ani porównania z innymi. Wersja 1.2 nie
pokazywała żadnej liczby i przez to gracz nie wiedział, po co grał.

Wersja 1.1 miała archetyp z sześcioma skalami co do punktu procentowego,
a wczesna 1.3 przydomek („Szybka ręka”). Oba zostały wycięte: gra pokazuje
odpowiedzi i ich wyjaśnienia, a nie etykietę dla gracza.

Zdania o parach i o tym, co już zapłacone, opisują wybór i go nie oceniają
(„wybierasz inaczej”, „zostajesz przy opłaconym”). Ocena zostaje w wyjaśnieniu
pod każdą sytuacją.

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

## Co wróciło i dlaczego (wersja 1.3)

Wersja 1.2 była rzetelna, ale nowy gracz nie wiedział, w co gra: 16 kart
tekstu bez związku i przegląd odpowiedzi, który nigdzie nie mówił, o czym
były. Wersja 1.3 zostawia 16 przystanków i brak skal, a dokłada początek i
koniec:

- **Ekran startowy** mówi, co się wydarzy i o co toczy się gra.
- **Rysunki scen i niebo** wróciły, z poprawionymi rysunkami, które
  podpowiadały.
- **Sytuacja i pytanie** stoją osobno, a teksty są krótsze. Liczby i struktura
  zadań są bez zmian; „Statek” ma nową treść (patrz „Już zapłacone”).
- **Stawka.** Start mówi, że droga lubi wyprowadzać kupców w pole, a dom mówi,
  ile razy jej się udało.
- **Droga powrotna** zastąpiła listę odpowiedzi: wyjaśnienie przychodzi przy
  przystanku, którego dotyczy, razem z jego rysunkiem.
- **Przydomek** wrócił jako żart bez skali, a potem zniknął: mówienie graczowi,
  „jaki jest”, na podstawie kilku odpowiedzi było dziecinne. Zostały same
  odpowiedzi i ich wyjaśnienia.
- **Jedna droga zamiast losowej kolejności.** Przystanki w losowej kolejności
  nie składały się w historię i gracz odpowiadał byle jak. Teraz kolejność
  jest stała, a opowieść ma logikę snu: trochę dziwną, ale ciągłą (majster
  czeka od rana, koń sam skręca do stawu, w księdze cechu jest już twoje
  imię). Postaci mówią własnymi słowami, w cudzysłowie; dane zadań są bez
  zmian. Dwa przystanki jednej pary ramowania dzieli co najmniej 7 innych.
- **Skąd zadanie.** Karta drogi powrotnej podaje przy zagadce i przy „już
  zapłacone” pierwowzór zadania (np. kij i piłka za 1,10 dolara).
- **Większe okno.** 760×660 zamiast 640×560, żeby opowieść miała miejsce
  bez ściskania tekstu.
- **Wóz ma konia i woźnicę.**
- **Rysunki jako pojedyncze piktogramy.** Własne rysunki (zestawy znaków,
  potem całe scenki) trzeba było odczytywać, a i tak nie były jasne. Zamiast
  nich każdy przystanek ma jeden powszechnie znany piktogram.
- **Opowieść przy ognisku.** Tytuły przystanków nie są już etykietami
  („Pasterz”, „Kuźnia”), tylko mają zaciekawić („Zły rok pasterza”, „Sto
  młotów”); żaden nie nazywa pułapki ani nie podsuwa odpowiedzi. Każdy
  przystanek zaczyna jedno lub dwa zdania opowieści, a dane zadania stoją
  w osobnym akapicie, słowo w słowo jak przedtem. W drodze powrotnej
  cytowany jest tylko akapit z danymi i pytanie.
- **Rzęsa zamiast mchu.** W zagadce o stawie rośnie rzęsa, bo to ona
  zarasta stawy; liczby i budowa zadania z Fredericka (2005) bez zmian.
- **Zwykły język.** Postać mówi do kupca w mowie zależnej („Majster chwali
  się, że u niego 5 kowali robi 5 podków w 5 minut”), bez dialogów z myślnikami.
- **Jeden narrator i jedna historia.** Każdy przystanek zaczyna się od zdania,
  które stawia kupca w miejscu („Przy drodze siedzi zmartwiony pasterz”,
  „Mijasz staw”, „W porcie czeka twój statek”), a dopiero potem podaje dane.
  Trzy sytuacje nie pasowały do kupca z wozem jadącego na jarmark i dostały
  nową scenę z tymi samymi liczbami: „Dwie karawany” to teraz „Dwa targi”
  (opłacone stragany zamiast miejsc w karawanach), w „Głodzie” kupiec dogania
  pielgrzymów na przełęczy, a „Wyścig na jarmarku” to „Wyścig” w miasteczku po
  drodze, bo jarmark jest celem podróży. Zwrot „wyprowadzić w pole” wraca na
  starcie, na jarmarku i w domu.
- Ekran startowy nie mówi już, że w wyborach „dobrej odpowiedzi nie ma”, bo
  wyjaśnienia po grze mówią, że wydane pieniądze nie powinny decydować. Mówi,
  że w wyborach i wycenach liczy się zdanie gracza.

## Ograniczenia

- **Mało pytań.** 2 do 6 pytań na zjawisko wystarczy, żeby pokazać je w grupie
  i porozmawiać o nim, ale nie do oceny jednej osoby. Dlatego „N razy na 11”
  jest rachunkiem jednej gry, bez normy i bez porównań.
- **Stała kolejność.** Każdy gracz przechodzi przystanki w tej samej
  kolejności, a w parze ramowania zawsze najpierw widzi wersję o zysku.
  Wpływu kolejności nie da się więc oddzielić od wpływu samych zadań. To cena
  za spójną historię; do wersji 1.2 kolejność była losowa.
- **Ramowanie w planie wewnątrzosobowym.** Każdy gracz widzi obie wersje pary.
  W oryginale (Tversky i Kahneman, 1981) różne osoby widziały różne wersje.
  Gracz, który rozpozna parę, może chcieć być konsekwentny, co zaniża efekt.
  Rozsunięcie par w czasie i zmiana historii to łagodzi, ale nie usuwa.
- **Kotwice nie są jeszcze dobrane do rozkładu.** Jacowitz i Kahneman ustawiali
  kotwice na 15. i 85. percentylu odpowiedzi grupy kontrolnej. Gdy zbierze się
  grupa kontrolna, kotwice warto przestawić w ten sposób.
- **Treści sprzed wersji 1.3 i po niej różnią się.** „Statek” to inne pytanie,
  wyceny dostały zdanie o nieznanych cenach, a „Zaraza” i „Głód” pytają o
  radę. Stare odpowiedzi dalej liczą się w „Wynikach graczy” razem z nowymi;
  rozdzielić je można po dacie gry w pliku wyników.
- **Zapowiedź, że droga wyprowadza w pole.** Gracz wie, że ma uważać,
  choć nie wie na co. To może zmniejszać liczbę „pierwszych myśli” i zaniżać
  efekty względem oryginałów; nie zawyża ich.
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
