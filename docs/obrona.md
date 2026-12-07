# Ściąga na obronę

## Jedno zdanie

Heurystyka to krótka gra, w której gracz jako wędrowny kupiec trafia na cztery
klasyczne pułapki myślenia z badań Kahnemana i Tversky'ego, a na końcu widzi,
w które wpadł, i dostaje cztery zasady, jak się przed nimi bronić.

## Pokaz (5 minut)

1. `go run ./cmd/heurystyka -serve` i http://localhost:8080 w przeglądarce
   (tam są DevTools). Zwykłe uruchomienie otwiera własne okno gry.
2. Niech ktoś z komisji zagra. Najlepiej działa, gdy odpowie „10” przy mieczu
   i pochwie.
3. Jarmark, droga powrotna z werdyktem na każdym przystanku, dom z „N razy na
   11” i czterema zasadami.
4. „Wyniki graczy” (`/stats.html`): zagadki, ramowanie, utopione koszty,
   mediany wycen (od 5 gier). Wcześniej warto zebrać prawdziwe dane: `-serve`
   i link dla kilkunastu osób w tej samej sieci.
5. DevTools, odpowiedź `/api/run`: przeglądarka nie dostaje klucza odpowiedzi
   ani nazwy mierzonego efektu.
6. `go test ./...`.

## Architektura

```
okno gry (HTML + JS bez frameworków; Windows: WebView2 przez Wails, Linux: okno Chromium)
   │  GET  /api/run      → ziarno + 16 kroków, bez klucza odpowiedzi
   │  POST /api/results  → odpowiedzi z kluczem i wyjaśnieniami
   │  GET  /api/stats    → zestawienie wszystkich gier
   ▼
serwer w Go (biblioteka standardowa, ten sam program)
   ├─ internal/game/scenarios.go  sytuacje i klucz odpowiedzi
   ├─ internal/game/run.go        kolejność i warianty kotwic z ziarna
   ├─ internal/game/profile.go    przegląd odpowiedzi
   └─ internal/game/stats.go      zestawienie gier
   ▼
heurystyka-data/results.jsonl (jedna gra = jeden wiersz JSON)
```

## Pytania, które mogą paść

**Co gracz wynosi z gry?** Cztery zasady, po jednej na pułapkę: pytanie
kontrolne, które łapie szybką myśl (System 1), zanim zdecyduje, i przykład
z życia (rabaty, „90% bez tłuszczu”, nudny film, przekreślona cena).

**Co gracz wie na starcie?** Trzy ekrany wstępu: czym jest heurystyka, jak
wygląda gra i co dostanie na końcu. Konkretnych pułapek nie zna: uprzedzony
o ramowaniu albo kotwicy odpowiadałby inaczej. To, że wie, że ma uważać,
może osłabić efekty; gra wybiera zrozumiałość.

**Dlaczego serwer nie trzyma sesji?** Cały przebieg wynika z ziarna. Przeglądarka
odsyła ziarno z odpowiedziami, serwer odtwarza przebieg i liczy wynik.

**Dlaczego klucz nie trafia do przeglądarki?** Gracz, który zajrzy w DevTools,
odpowiadałby „pod test”. Nawet wartości przycisków są neutralne („keep” /
„drop”).

**Dlaczego tylko „N na 11”, bez skali?** Przy 2–6 pytaniach na zjawisko skala
wyglądałaby na pomiar, a byłaby szumem. To liczba zdarzeń z jednej gry.

**Dlaczego kotwica jest poza rachunkiem?** Widać ją, porównując wyceny wielu
osób po wysokiej i niskiej liczbie. Karta drogi powrotnej pokazuje to na
wcześniejszych graczach i na kole fortuny z 1974 roku.

**Czy rysunki albo dźwięk nie podpowiadają?** Rysunek to jeden piktogram
rzeczy z treści, bez liczb. Każda odpowiedź daje ten sam dźwięk.

**RODO?** Bez IP, ciasteczek, nazw i identyfikatorów.

**Co dalej?** Kotwice na 15. i 85. percentylu grupy kontrolnej, ramowanie
międzyosobowe (każdy gracz widzi jedną wersję pary), eksport do CSV.

## Ciekawostka

Drogowskaz „SZYBKO / WOLNO” na obrazku projektu to dwa systemy myślenia
z *Pułapek myślenia* Kahnemana. Gra pokazuje, kiedy wygrywa pierwszy.
