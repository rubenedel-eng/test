# Tic-Tac-Toe — Klassisch & Ultimate

Ein vollständiges Tic-Tac-Toe-Spiel – spielbar als **Klassisch (3×3)** und **Ultimate Tic-Tac-Toe (9×9)**, jeweils **gegen Bots**, **lokal zu zweit** oder im **Online-Multiplayer** per Code, Link oder QR-Code.

## Funktionen

- **Startmenü mit Variantenwahl**: Direkt im Startmenü zwischen **Klassisch (3×3)** und **Ultimate (9×9 Taktik)** wählen und anschließend **Gegen Bot spielen**, **Lokal spielen** oder **Online Multiplayer** starten.
- **Bot-Modus (Einzelspieler)**:
  - Drei Schwierigkeitsgrade (**Leicht**, **Mittel**, **Schwer**) für **Klassisch** und **Ultimate**.
  - Klassisch *Schwer* nutzt vollständiges Minimax mit Alpha-Beta-Pruning (unschlagbar); Ultimate *Mittel/Schwer* nutzt tiefen- und zeitbegrenztes Minimax mit Alpha-Beta-Pruning und Makro-/Mikro-Heuristik.
  - Wahlweise als **X** (du startest) oder **O** (Bot startet), inkl. *Zug zurück* und Schwierigkeitswechsel im Spiel.
- **Ultimate Tic-Tac-Toe (9×9)**: 3×3-Makro-Board mit 9 Mikro-Boards (81 Zellen), Zug-Zwang, automatischer *Freier Wahl*, Mikro-/Makro-Auswertung und Hervorhebung des letzten Zugs.
- **Online Multiplayer & QR-Code**: Raum erstellen (6-stelliger Code, Einladungslink `?room=...` und QR-Code), per Smartphone-Kamera oder In-App-QR-Scanner (`jsQR` + `BarcodeDetector`) beitreten.
- **2-Minuten-Zug-Timer**: Standardmäßig 2 Minuten pro Zug (anpassbar auf 1 Min, 3 Min oder Aus) mit Warn-/Alarm-Anzeige und automatischem Verlust bei Zeitablauf.

## Starten & Testen

Öffne `index.html` über einen lokalen Webserver:

```bash
python3 -m http.server 8080
```

Alle automatisierten Tests ausführen:

```bash
node --test game.test.js ultimate.test.js bot.test.js qr.test.js mqtt-ws.test.js online.test.js
```
