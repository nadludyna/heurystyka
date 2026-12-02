![Heurystyka](docs/social/social-preview.png)

# HEURYSTYKA

Gra diagnostyczna w przeglądarce, która wykrywa błędy poznawcze gracza.
Gracz jest wędrownym kupcem i podejmuje zwykłe decyzje po drodze (targuje się,
obstawia zakłady, ratuje wioskę), a gra po cichu mierzy, jak bardzo ulega
typowym heurystykom. Na końcu pokazuje profil poznawczy na tle innych graczy.

Projekt zaliczeniowy z przedmiotu *Projekt w wybranym zakresie kształcenia*.

## Co mierzy gra

| Wskaźnik | Zadania | Na czym się opiera |
|---|---|---|
| Refleksja | 6 | Cognitive Reflection Test (Frederick, 2005; Thomson i Oppenheimer, 2016) |
| Nadmierna pewność siebie | 6 ocen pewności | Kalibracja (Lichtenstein, Fischhoff i Phillips, 1982) |
| Efekt zakotwiczenia | 3 | Tversky i Kahneman (1974), indeks Jacowitza i Kahnemana (1995) |
| Efekt ramowania | 3 pary | Tversky i Kahneman (1981), Kahneman i Tversky (1979) |
| Awersja do straty | 5 zakładów | Teoria perspektywy (Kahneman i Tversky, 1979) |
| Efekt utopionych kosztów | 3 | Arkes i Blumer (1985) |

Kolejność sytuacji i wysokość kotwic (wysoka, niska albo brak) są losowane dla
każdego gracza. Gracze, którzy dostali pytanie bez kotwicy, tworzą grupę
kontrolną, z której serwer sam kalibruje wartości odniesienia.
Wzory, źródła i ograniczenia: [docs/metodologia.md](docs/metodologia.md).

## Pobierz i zagraj

Gotowe programy dla Windows, macOS i Linuksa są w
[Releases](https://github.com/nadludyna/heurystyka/releases/latest).
Pobierz archiwum, rozpakuj i uruchom `heurystyka` (na Windows `heurystyka.exe`).
Gra sama otworzy się w przeglądarce. Żeby ją wyłączyć, zamknij okno konsoli.

- **Windows:** przy pierwszym uruchomieniu SmartScreen może ostrzec o nieznanym
  wydawcy: „Więcej informacji” → „Uruchom mimo to”.
- **macOS:** program nie jest podpisany, więc za pierwszym razem otwórz go przez
  prawy klik → „Otwórz”.

## Uruchomienie ze źródeł

Wymagany Go 1.27+. Bez zewnętrznych zależności.

```bash
go run ./cmd/heurystyka
```

Gra otwiera się w przeglądarce sama, pod http://localhost:8080 (jeśli port jest
zajęty, wybiera inny i wypisuje adres). Wyniki wszystkich graczy są pod
http://localhost:8080/stats.html. Wyniki zapisują się anonimowo
(bez IP i identyfikatorów) do `data/results.jsonl`.

| Zmienna | Domyślnie | Co ustawia |
|---|---|---|
| `ADDR` | `:8080` | adres serwera |
| `DATA_DIR` | `data` | katalog z wynikami |
| `NO_BROWSER` | (puste) | ustaw na cokolwiek, żeby nie otwierać przeglądarki |

Testy:

```bash
go test ./...
```

Nowe wydanie: dopisz opis w `.github/release-notes/vX.Y.Z.md`, potem wypchnij
tag (`git tag vX.Y.Z && git push origin vX.Y.Z`) albo opublikuj na GitHubie
wydanie z nowym tagiem `vX.Y.Z`. GitHub Actions uruchomi testy, zbuduje
programy (`scripts/release.sh`) i dołączy je do wydania.

## API

| Metoda | Ścieżka | Co robi |
|---|---|---|
| `GET` | `/api/run` | nowa gra: ziarno i 23 kroki (bez klucza odpowiedzi) |
| `POST` | `/api/results` | `{seed, answers}` → profil gracza i średnie innych graczy |
| `GET` | `/api/stats` | zestawienie wszystkich gier |

## Struktura

```
cmd/heurystyka/   serwer HTTP (API, zapis wyników, pliki gry) + testy
internal/game/    sytuacje, losowanie przebiegu, profil, statystyki + testy
web/              gra, dźwięk, rysunki scen i strona statystyk (HTML, CSS, JavaScript)
docs/             metodologia, ściąga na obronę, obrazek projektu
```

## Plan

- [x] Szkielet: serwer w Go, 10 scenariuszy, liczenie profilu, ekran wyników
- [x] Więcej scenariuszy (23) i losowa kolejność, losowe kotwice (wysoka, niska, kontrolna)
- [x] Kalibracja wartości odniesienia na podstawie wyników grupy kontrolnej
- [x] Oprawa graficzna: pasek podróży, ikona, obrazek projektu, rysunek do każdej sceny
- [x] Dźwięk syntetyzowany w przeglądarce, neutralny wobec odpowiedzi
- [x] Nowe efekty: nadmierna pewność siebie, efekt utopionych kosztów
- [x] Zestawienie wyników wszystkich graczy
- [ ] Kotwice na 15. i 85. percentylu grupy kontrolnej
- [ ] Ramowanie w planie międzyosobowym (każdy gracz widzi jedną wersję pary)
- [ ] Eksport wyników do CSV
- [ ] Pełna mapa podróży

## Licencja

[MIT](LICENSE)
