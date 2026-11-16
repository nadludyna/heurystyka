# HEURYSTYKA

Gra diagnostyczna w przeglądarce, która wykrywa błędy poznawcze gracza.
Gracz jest wędrownym kupcem i podejmuje zwykłe decyzje po drodze (targuje się,
obstawia zakłady, ratuje wioskę), a gra po cichu mierzy, jak bardzo ulega
typowym heurystykom. Na końcu pokazuje profil poznawczy.

Projekt zaliczeniowy z przedmiotu *Projekt w wybranym zakresie kształcenia*.

## Co mierzy gra

| Wskaźnik | Na czym się opiera |
|---|---|
| Refleksja | Cognitive Reflection Test (Frederick, 2005): pytania, w których pierwsza intuicyjna odpowiedź jest błędna |
| Efekt zakotwiczenia | Tversky i Kahneman (1974): wycena po zobaczeniu wysokiej lub niskiej liczby |
| Efekt ramowania | „Asian disease problem” (Tversky i Kahneman, 1981): ten sam wybór opisany jako zysk albo strata |
| Awersja do straty | Teoria perspektywy (Kahneman i Tversky, 1979): zakłady 50/50 z różną wygraną |

## Uruchomienie

Wymagany Go 1.27+. Bez zewnętrznych zależności.

```bash
go run ./cmd/heurystyka
```

Gra działa pod http://localhost:8080. Wyniki (anonimowo) zapisują się do
`data/results.jsonl`.

Testy:

```bash
go test ./...
```

## Struktura

```
cmd/heurystyka/   serwer HTTP (API + pliki gry)
internal/game/    scenariusze i liczenie profilu + testy
web/              interfejs gry (HTML, CSS, JavaScript)
```

## Plan

- [x] Szkielet: serwer w Go, 10 scenariuszy, liczenie profilu, ekran wyników
- [ ] Więcej scenariuszy i losowa kolejność, losowe kotwice (wysoka/niska)
- [ ] Kalibracja wartości odniesienia na podstawie wyników grupy kontrolnej
- [ ] Oprawa graficzna i dźwięk, mapa podróży
- [ ] Nowe efekty: nadmierna pewność siebie, efekt utopionych kosztów
- [ ] Zestawienie wyników wszystkich graczy
