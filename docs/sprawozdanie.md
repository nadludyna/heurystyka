# Heurystyka: sprawozdanie z projektu

Gra komputerowa, która mierzy refleksję poznawczą.

## Cel diagnostyczny

Gra sprawdza, czy człowiek zatrzymuje pierwszą, intuicyjną odpowiedź i ją
sprawdza, czy odpowiada tym, co przychodzi od razu. W psychologii nazywa się
to **refleksją poznawczą**, a mierzy ją **Cognitive Reflection Test** (CRT,
Frederick, 2005).

Wynik CRT ma znaczenie praktyczne: osoby z wyższym wynikiem rzadziej ulegają
innym błędom myślenia, także po uwzględnieniu inteligencji (Toplak, West i
Stanovich, 2011), i lepiej odróżniają prawdziwe wiadomości od fałszywych
(Pennycook i Rand, 2019).

## Jak działa gra

Gracz jest kupcem jadącym na jarmark. Po drodze odpowiada na 20 pytań, bez
limitu czasu i bez wyników po drodze. Na końcu gra mówi, że to był test, i
pokazuje wynik, rozwiązanie każdej zagadki, trzy błędy decyzyjne, na które
gracz się złapał lub nie, i cztery zasady na co dzień. Całość trwa około
10 minut.

Gra to jeden program (Go) z własnym oknem, na Windows i Linux, bez
instalacji. Do pobrania: [github.com/nadludyna/heurystyka/releases](https://github.com/nadludyna/heurystyka/releases).

## Co mierzy

**10 zagadek CRT (wynik testu).** W każdej pierwsza odpowiedź brzmi dobrze,
ale jest błędna. Przykład: miecz i pochwa kosztują razem 110 monet, miecz jest
o 100 droższy; ile kosztuje pochwa? Od razu przychodzi 10, a dobrze jest 5.
Zagadki pochodzą z trzech wersji testu: Frederick (2005), Thomson i
Oppenheimer (2016), Toplak, West i Stanovich (2014). Liczby i budowa zadań są
jak w oryginałach, zmieniona jest tylko sceneria.

**10 sytuacji z trzema typowymi błędami decyzyjnymi (obserwacja, poza
wynikiem):**

| Błąd | Sytuacje | Źródło |
|---|---|---|
| Efekt ramowania: ten sam wybór opisany jako zysk albo strata | 2 pary | Tversky i Kahneman (1981); Kahneman i Tversky (1979) |
| Efekt utopionych kosztów: trzymanie się tego, za co już zapłacono | 3 | Arkes i Blumer (1985) |
| Efekt zakotwiczenia: liczba w pytaniu przesuwa wycenę | 3 | Tversky i Kahneman (1974) |

Są poza wynikiem, bo 2–3 sytuacje to za mało, żeby oceniać jedną osobę.

## Wynik i interpretacja

Wynik to liczba dobrze rozwiązanych zagadek, od 0 do 10:

| Wynik | Styl myślenia |
|---|---|
| 0–3 | intuicyjny: najczęściej odpowiada tym, co przychodzi od razu |
| 4–6 | mieszany: część pierwszych myśli sprawdza, część nie |
| 7–10 | refleksyjny: zwykle sprawdza, zanim odpowie |

Podział jest umowny, bo polskich norm nie ma. Dlatego gra pokazuje też dwa
punkty odniesienia: wynik w trzech oryginalnych zagadkach Fredericka na tle
średniej z jego badań (1,24 z 3, 3428 osób) i, od 10 gier, miejsce wśród
graczy na tym samym komputerze. Przy błędach gra liczy osobno typową
pierwszą myśl, bo to ona, a nie dowolna pomyłka, świadczy o myśleniu na skróty.

Odpowiedzi nie są podpowiadane: klucz zostaje na serwerze do końca gry,
kolejność pytań jest losowa, a nazwy zjawisk padają dopiero po ostatniej
odpowiedzi. Wyniki zapisują się anonimowo na komputerze, na którym gra działa.

## Ograniczenia

- Wynik jednej gry to przybliżenie, nie diagnoza: zmęczenie, pośpiech i
  znajomość zadań go zmieniają, a zagadki CRT krążą po internecie.
- Polskie wersje zadań to adaptacje autora, niezwalidowane na polskiej próbie.
- W ramowaniu każdy gracz widzi obie wersje pary (w oryginale różne osoby),
  co może zaniżać efekt.

## Bibliografia

- Arkes, H. R., i Blumer, C. (1985). The psychology of sunk cost. *Organizational Behavior and Human Decision Processes*, 35(1), 124–140.
- Frederick, S. (2005). Cognitive reflection and decision making. *Journal of Economic Perspectives*, 19(4), 25–42.
- Kahneman, D., i Tversky, A. (1979). Prospect theory: An analysis of decision under risk. *Econometrica*, 47(2), 263–291.
- Pennycook, G., i Rand, D. G. (2019). Lazy, not biased: Susceptibility to partisan fake news is better explained by lack of reasoning than by motivated reasoning. *Cognition*, 188, 39–50.
- Thomson, K. S., i Oppenheimer, D. M. (2016). Investigating an alternate form of the cognitive reflection test. *Judgment and Decision Making*, 11(1), 99–113.
- Toplak, M. E., West, R. F., i Stanovich, K. E. (2011). The Cognitive Reflection Test as a predictor of performance on heuristics-and-biases tasks. *Memory & Cognition*, 39(7), 1275–1289.
- Toplak, M. E., West, R. F., i Stanovich, K. E. (2014). Assessing miserly information processing: An expansion of the Cognitive Reflection Test. *Thinking & Reasoning*, 20(2), 147–168.
- Tversky, A., i Kahneman, D. (1974). Judgment under uncertainty: Heuristics and biases. *Science*, 185(4157), 1124–1131.
- Tversky, A., i Kahneman, D. (1981). The framing of decisions and the psychology of choice. *Science*, 211(4481), 453–458.
