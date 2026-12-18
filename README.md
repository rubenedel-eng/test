# Tic-Tac-Toe — Klassisch & Ultimate

Ein vollständiges Tic-Tac-Toe-Spiel für zwei Personen – spielbar als **Klassisch (3×3)** und **Ultimate Tic-Tac-Toe (9×9)**, jeweils **lokal am selben Gerät** oder im **Online-Multiplayer** über Raumcode und Einladungslink.

## Funktionen

- **Startmenü mit Variantenwahl**: Direkt im Startmenü zwischen **Klassisch (3×3)** und **Ultimate (9×9 Taktik)** wählen und anschließend **Lokal spielen** oder **Online Multiplayer** starten.
- **Ultimate Tic-Tac-Toe (9×9)**:
  - 3×3-Makro-Board mit 9 eingebetteten 3×3-Mikro-Boards (81 Zellen).
  - **Zug-Zwang & Freie Wahl**: Jeder Zug bestimmt über seine lokale Position das nächste aktive Mikro-Board. Ist dieses bereits gewonnen oder voll, gilt automatisch **Freie Wahl** auf alle offenen Teilfelder.
  - Klare visuelle Hervorhebung von aktivem Zielfeld, letztem Zug, gewonnenen/unentschiedenen Teilfeldern und Makro-Gewinnlinie.
- **Online Multiplayer**: Raum erstellen (6-stelliger Code + Einladungslink `?room=...`), beitreten und in Echtzeit in beiden Varianten spielen.
- **Lokal spielen**: 2-Spieler-Hotseat mit Spielernamen, *Zug zurück* (`Strg+Z` / `Cmd+Z`), Best-of-3/5, Tastatursteuerung (`1`–`9` im Klassik-Modus, `Leertaste` für nächste Runde), Dark/Light Mode und Soundeffekten.

## Starten & Testen

Öffne `index.html` über einen lokalen Webserver:

```bash
python3 -m http.server 8080
```

Alle automatisierten Tests ausführen:

```bash
node --test game.test.js ultimate.test.js mqtt-ws.test.js online.test.js
```
