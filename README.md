# Tic-Tac-Toe — 2-Spieler-Duell

Ein vollständiges lokales Tic-Tac-Toe-Spiel für zwei Personen am selben Gerät.

## Funktionen

- **2-Spieler-Hotseat**: Abwechselnde Züge auf demselben Laptop mit animierten `X`- und `O`-Symbolen sowie Vorschau beim Überfahren freier Felder.
- **Eigene Spielernamen**: Namen für Spieler X und Spieler O lassen sich über das Einstellungsmenü anpassen und bleiben lokal gespeichert.
- **Spielmodi**: Freies Spiel (Endlos), Best of 3 (First to 2) und Best of 5 (First to 3).
- **Fairer Rundenstart**: Optionaler automatischer Wechsel des Startspielers pro Runde.
- **Zug zurück (Undo)**: Letzten Zug innerhalb einer laufenden Runde rückgängig machen (`Strg+Z` / `Cmd+Z` oder Button).
- **Tastatursteuerung**: Tasten `1`–`9` setzen direkt das jeweilige Feld; `Leertaste` startet nach Rundenende die nächste Runde.
- **Sound-Effekte**: Dezente Web-Audio-Töne für Züge, Sieg und Unentschieden (abschaltbar).

## Starten & Testen

Öffne `index.html` direkt im Browser oder starte einen lokalen Webserver:

```bash
python3 -m http.server 8080
```

Unit-Tests für die Spiellogik (`game.js`) ausführen:

```bash
node --test game.test.js
```
