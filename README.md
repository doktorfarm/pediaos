# PediaOS: strona

Publiczna strona PediaOS, platformy skupiającej systemy, które ułatwiają rodzicom życie z konkretną chorobą dziecka (dziś GlukoCare i GenCode).

Statyczne pliki bez budowania i bez zewnętrznych zapytań. Wystarczy otworzyć `index.html`.

- `index.html`: treść, czytelna także bez JavaScriptu
- `styles.css`: wygląd, kolory i odstępy na początku pliku, motyw jasny i ciemny
- `strona.js`: wybór choroby, pokaz alarmu, wynik w dwóch językach, kopiowanie adresu
- `worlds.js`: trzy światy z włókien (WebGL, bez niego nieruchomy rysunek SVG)
- `img/swiaty.svg`: obraz światów, gdy JavaScript jest wyłączony
- `scenes.js`, `demo.js`, `img/world-*.svg`: pliki robocze, nieużywane przez stronę, do usunięcia

Pełny kształt oznacza coś, co istnieje, a linia przerywana coś, co jest planowane.
Pokazy używają zmyślonych danych. Teksty medyczne nie zastępują porady lekarza.

Czcionka: Atkinson Hyperlegible Next (licencja OFL, `fonts/OFL.txt`).
