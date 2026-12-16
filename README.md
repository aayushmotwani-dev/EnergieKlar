# EnergieKlar

**Deutsch** · [English](README.en.md)

[![Tests](https://github.com/aayushmotwani-dev/EnergieKlar/actions/workflows/test.yml/badge.svg)](https://github.com/aayushmotwani-dev/EnergieKlar/actions/workflows/test.yml)

**Was ändert sich an meiner Stromrechnung, wenn ich mehr vorauszahle oder weniger verbrauche?** EnergieKlar beantwortet beides am Beispiel eines Haushalts. Die Web-App verbindet eine Jahresprognose mit einer 3D-Wohnung, in der man Geräte anklickt und ihre Kosten sieht.

### [▶ Live-Demo öffnen](https://aayushmotwani-dev.github.io/EnergieKlar/)

Ohne Anmeldung und ohne Installation, auf Deutsch und Englisch. Alle Daten sind erfunden.

Lieber offline? [EnergieKlar.html herunterladen](https://github.com/aayushmotwani-dev/EnergieKlar/releases/latest/download/EnergieKlar.html) und im Browser öffnen. Die ganze App steckt in dieser einen Datei mit rund 0,5 MB.

![Die Maus zeigt auf Geräte in der Wohnung und wählt sie per Klick aus](docs/bedienung.gif)

## Das Wichtigste in Kürze

- **Verständliche Prognose:** Jahreskosten, gezahlte Abschläge und Nachzahlung stehen auf einen Blick nebeneinander.
- **3D-Wohnung in zwei Techniken:** Eine schnelle Ansicht ohne 3D-Bibliothek ist sofort da. Auf Wunsch lädt die Live-Demo dieselbe Wohnung mit Unity WebGL.
- **Für alle bedienbar:** Tastatur, Screenreader-Texte, heller und dunkler Modus, hoher Kontrast, reduzierte Bewegung und Druckansicht.
- **Läuft auch, wenn etwas fehlt:** Fällt Unity oder die 3D-Grafik aus, bleiben alle Funktionen über Knöpfe nutzbar.
- **Automatisch geprüft:** 31 Unit-Tests und 64 Browsertests in fünf Browserprofilen bei jedem Push, darunter Zufallstests mit wilden Klicks und Eingaben.

**Technik:** React 19 · TypeScript · Vite · Unity 6 (C#, WebGL) · Vitest · Playwright · GitHub Actions

![Stromübersicht mit 104 Euro erwarteter Nachzahlung und monatlichen Verbrauchswerten](docs/uebersicht.png)

Weitere Bilder: [dunkler Modus](docs/nacht.png) · [Energie-Labor](docs/wohnung.png)

## In einer Minute ausprobieren

Vor jedem Beispiel **Demo → Ausgangswerte wiederherstellen** wählen.

| Experiment | So geht es | Jahreskosten | Nachzahlung |
| --- | --- | ---: | ---: |
| Ausgangslage | Übersicht öffnen | 944,00 € | 104,00 € |
| Mehr vorauszahlen | Unter **Abschlag** 96 € übernehmen | 944,00 € | 0,00 € |
| Weniger verbrauchen | Im **Energie-Labor** den Trockner von drei auf zwei Durchgänge pro Woche stellen und in die Prognose übernehmen | 932,44 € | 92,44 € |
| Zählerstand korrigieren | Unter **Zählerstand** 014100 eintragen und die Prognose aktualisieren | 970,86 € | 130,86 € |

Das Ergebnis zeigt den Unterschied: Ein höherer Abschlag verteilt nur die Zahlung. Wirklich sparen lässt sich nur beim Verbrauch.

## Wie die Prognose rechnet

- **Jahreskosten:** 2.400 kWh × 0,34 €/kWh + 128 € Grundpreis = 944 €.
- **Nachzahlung:** 560 € sind gezahlt, vier Abschläge à 70 € kommen noch. Es fehlen 104 €.
- **Geräte:** Ein Trockengang weniger pro Woche spart 2 kWh × 17 Wochen = 34 kWh, also 11,56 € bis Jahresende.
- **Grenzen der Eingabe:** Der Abschlag geht von 0 € bis 1.000 €. Ein Zählerstand unter dem Juli-Wert von 13.835 kWh wird abgelehnt. Mehr als 5.000 kWh Verbrauch in einem Monat muss man bestätigen.
- **Vereinfachungen:** ein Zähler und ein fester Tarif. Einspeisung, Zählerwechsel und zeitabhängige Preise sind nicht enthalten.

## Aufbau

| Bereich | Umsetzung |
| --- | --- |
| Berechnung | [energy.ts](src/energy.ts) enthält alle Preise und Formeln. Geldbeträge sind ganze Cent, damit keine Rundungsfehler entstehen. Ein [Test](src/numbers.test.ts) verhindert, dass Preise an anderer Stelle im Code stehen. |
| Oberfläche | [main.tsx](src/main.tsx) verwaltet den gemeinsamen Zustand. Jede Seite hat eine eigene Datei: [Übersicht](src/Overview.tsx), [Rechnung](src/Invoice.tsx), [Abschlag](src/Payment.tsx), [Zählerstand](src/Meter.tsx) und [Energie-Labor](src/Lab.tsx). |
| Sprache | [locale.tsx](src/locale.tsx) liefert Texte, Zahlen und Beträge für Deutsch und Englisch. |
| Lokale 3D-Ansicht | [Room.tsx](src/Room.tsx) zeichnet 3.026 Dreiecke mit eigenem Tiefenpuffer in ein Canvas und erkennt, welches Gerät unter der Maus liegt. |
| Unity | [EnergyRoom.cs](Unity/Assets/EnergyRoom.cs) baut dasselbe Modell und zeichnet nur neu, wenn sich etwas ändert. |
| Verbindung | Web-App und Unity tauschen Nachrichten aus. Die App prüft Fenster, Herkunft, Version und Geräte-ID. Gerechnet wird nur in TypeScript. |

## Lokal starten

Getestet mit Node.js 24 unter Windows.

```sh
npm ci
npm run dev
```

Build und Browsertests:

```sh
npm run build
npx playwright install chromium firefox webkit
npm run test:ui
```

Der Build prüft die Typen, führt die Unit-Tests aus und erstellt `dist/EnergieKlar.html`. Die Browsertests laufen in Chromium, Firefox, WebKit und den simulierten Geräten iPhone 13 und Pixel 5, bei Breiten von 320 bis 1.440 Pixeln. [GitHub Actions](.github/workflows/test.yml) führt beides bei jedem Push auf `main` aus und speichert die Screenshots.

Der [Zufallstest](ui/monkey.spec.ts) klickt, tippt und zieht ohne Plan. Danach vergleicht er alle Beträge mit den Formeln. `EK_STEPS` bestimmt die Zahl der Aktionen pro Lauf, `EK_SEED` den Startwert.

Mit `EK_BROWSER=chrome` oder `EK_BROWSER=msedge` nutzt das Chromium-Profil den installierten Browser. `EK_INTER_FILE` gibt für die Schriftprüfung eine lokale Inter-TTF an.

Der Build ist für Chrome und Edge ab 107, Firefox ab 104 und Safari ab 16 gedacht. Auf echten Handys und in Safari selbst wurde die App noch nicht geprüft.

<details>
<summary><b>Unity-Projekt öffnen, bauen und veröffentlichen</b></summary>

### Öffnen und prüfen

1. In Unity Hub **Add → Add project from disk** wählen und den Ordner `Unity/` mit Unity **6000.5.3f1** und dem Web-Build-Modul öffnen.
2. Die Szene [Wohnung.unity](Unity/Assets/Wohnung.unity) laden und Play starten. Das Modell entsteht erst beim Start.
3. Für den [Szenentest](Unity/Assets/Editor/EnergyRoomCheck.cs) den Play-Modus beenden und **EnergieKlar → Test apartment in Play Mode** wählen. Er prüft Modell, Shader und Auswahl aller vier Geräte aus drei Blickwinkeln. Das Ergebnis steht in `Unity/Logs/RoomCheck.txt`.

### Für das Web bauen

Unter Build Profiles die Plattform Web wählen, dann **EnergieKlar → Build WebGL**. Danach im Projektstamm:

```sh
npm run build
node scripts/integrate.mjs
node scripts/test-webgl.mjs
npm run preview -- --host 127.0.0.1
```

Im Energie-Labor **Unity WebGL** wählen. Mit `/?unity=1` startet Unity dort ohne Klick. Unity lädt in der Live-Demo rund 5 MB (entpackt 17 MB), deshalb erst auf Wunsch. Geräte mit höchstens 2 GB gemeldetem Speicher behalten die lokale Ansicht.

Der [WebGL-Test](scripts/test-webgl.mjs) prüft den echten Unity-Player. `EK_ENGINE` wählt `chromium`, `firefox` oder `webkit`, `EK_DEVICE` bei Bedarf `iPhone 13` oder `Pixel 5`.

### Veröffentlichen

```sh
npm run deploy
npm run deploy -- --push
```

Der erste Befehl sammelt die Dateien in `site/`. Er bricht ab, wenn eine Datei fehlt oder nicht erlaubt ist. Erst `--push` veröffentlicht sie auf dem Branch `gh-pages`.

### Modell ändern

[room.mjs](Unity/Tools/room.mjs) erzeugt die Geometrie. Danach die Kopie für den Browser aktualisieren:

```sh
node Unity/Tools/room.mjs
node -e "require('node:fs').copyFileSync('Unity/Assets/Resources/Room.json','src/room.json')"
```

</details>

## Weitere Dateien

- [Studienleitfaden](research/Studienleitfaden.html): leere Vorlage für Nutzertests. Es gibt noch keine Ergebnisse mit Teilnehmenden.
- [NOTICE.txt](NOTICE.txt): Lizenzen der verwendeten Bibliotheken und Icons.

Portfolio-Projekt von [Aayush Motwani](https://aayushmotwani.vercel.app/) mit fiktiven Daten.
