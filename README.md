# Tic-Tac-Toe — Lokal & Online Multiplayer

Ein vollständiges Tic-Tac-Toe-Spiel für zwei Personen – mit **Startmenü**, **lokalem 2-Spieler-Modus** (am selben Gerät) und **Online-Multiplayer** über Raumcode oder Einladungslink.

## Funktionen

- **Startmenü**: Direkte Auswahl zwischen **Lokal spielen** und **Online Multiplayer** (Dark Mode standardmäßig aktiv, jederzeit umschaltbar).
- **Online Multiplayer**:
  - **Raum erstellen (Spieler X)**: Generiert einen 6-stelligen Raumcode sowie einen direkt teilbaren Einladungslink (`?room=...`).
  - **Raum beitreten (Spieler O)**: Beitritt über Code oder Einladungslink, automatische Zug-Synchronisation, Best-of-3/5-Unterstützung und Verbindungsanzeige.
- **Lokal spielen**:
  - **2-Spieler-Hotseat** auf demselben Laptop mit animierten `X`- und `O`-Symbolen, Hover-Vorschau und Gewinnlinie.
  - **Zug zurück (Undo)** via Button oder `Strg+Z` / `Cmd+Z`.
- **Komfort**: Anpassbare Spielernamen, optionaler Startspieler-Wechsel pro Runde, Tastatursteuerung (`1`–`9`, `Leertaste`) und abschaltbare Web-Audio-Soundeffekte.

## Starten & Testen

Öffne `index.html` über einen lokalen Webserver:

```bash
python3 -m http.server 8080
```

Alle automatisierten Tests ausführen:

```bash
node --test game.test.js mqtt-ws.test.js online.test.js
```
