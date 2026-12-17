# EnergieKlar

**Deutsch** · [English](README.en.md)

[![Tests](https://github.com/aayushmotwani-dev/EnergieKlar/actions/workflows/test.yml/badge.svg)](https://github.com/aayushmotwani-dev/EnergieKlar/actions/workflows/test.yml)

EnergieKlar ist eine Web-App zur Stromrechnung eines Beispielhaushalts. Sie zeigt, wie hoch die Nachzahlung am Jahresende voraussichtlich ausfällt und was sich ändert, wenn der Haushalt mehr vorauszahlt oder weniger Strom verbraucht. Die Geräte kann man in einer 3D-Wohnung anklicken.

**[Live-Demo öffnen](https://aayushmotwani-dev.github.io/EnergieKlar/)** (startet auf Deutsch, oben auf Englisch umschaltbar, ohne Anmeldung)

Die App gibt es auch als [einzelne HTML-Datei](https://github.com/aayushmotwani-dev/EnergieKlar/releases/latest/download/EnergieKlar.html) mit rund 0,5 MB, die ohne Internet läuft. Alle Daten sind erfunden.

![Die Maus zeigt auf Geräte in der Wohnung und wählt sie per Klick aus](docs/bedienung.gif)

## Funktionen

- Prognose für 2026 mit Jahreskosten, gezahlten Abschlägen und Nachzahlung oder Guthaben
- Abschlag, Zählerstand und Gerätenutzung ändern und das Ergebnis vergleichen
- Das Energie-Labor zeigt Schritt für Schritt, wie aus der bisherigen die neue Nachzahlung wird.
- Mehrkosten und Nachzahlungen sind rot, Ersparnisse und Guthaben grün. Der Text daneben sagt dasselbe, man muss die Farben also nicht unterscheiden können.
- 3D-Wohnung, die ohne 3D-Bibliothek im Browser gezeichnet wird. In der Live-Demo lässt sich dieselbe Wohnung auch mit Unity WebGL laden.
- Bedienung mit Tastatur und Screenreader, dunkler Modus und Druckansicht
- Wenn die 3D-Grafik oder Unity nicht läuft, wählt man die Geräte über die Knöpfe darunter.

Die App ist mit React 19, TypeScript und Vite gebaut, die zweite 3D-Ansicht mit Unity 6 und C#. Bei jedem Push laufen 31 Unit-Tests (Vitest) und 64 Browsertests (Playwright) in fünf Browserprofilen.

![Stromübersicht mit 104 Euro erwarteter Nachzahlung und monatlichen Verbrauchswerten](docs/uebersicht.png)

Weitere Bilder: [dunkler Modus](docs/nacht.png) und [Energie-Labor](docs/wohnung.png)

## Beispiele

Vor jedem Beispiel unter **Demo** die Ausgangswerte wiederherstellen.

| Änderung | Eingabe | Jahreskosten | Nachzahlung |
| --- | --- | ---: | ---: |
| keine | Übersicht öffnen | 944,00 € | 104,00 € |
| höherer Abschlag | Unter **Abschlag** 96 € übernehmen | 944,00 € | 0,00 € |
| weniger Verbrauch | Im **Energie-Labor** den Trockner von drei auf zwei Durchgänge pro Woche stellen und in die Prognose übernehmen | 932,44 € | 92,44 € |
| anderer Zählerstand | Unter **Zählerstand** 014100 eintragen und die Prognose aktualisieren | 970,86 € | 130,86 € |

Mit einem höheren Abschlag zahlt der Haushalt nur früher. Die Jahreskosten sinken erst, wenn er weniger verbraucht.

## Berechnung

- Die Jahreskosten sind 2.400 kWh × 0,34 €/kWh + 128 € Grundpreis = 944 €.
- Bis August sind 560 € gezahlt, danach folgen vier Abschläge zu je 70 €. Es fehlen also 104 €.
- Ein Trockengang weniger pro Woche spart bis Jahresende 2 kWh × 17 Wochen = 34 kWh. Das sind 11,56 €.
- Der Abschlag kann zwischen 0 € und 1.000 € liegen. Ein Zählerstand unter dem Juli-Wert von 13.835 kWh wird abgelehnt, und mehr als 5.000 kWh in einem Monat muss man bestätigen.
- Gerechnet wird mit einem Zähler und einem festen Tarif. Einspeisung, Zählerwechsel und zeitabhängige Preise kommen nicht vor.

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

Der [Zufallstest](ui/monkey.spec.ts) klickt und tippt zufällig in der App und rechnet danach alle Beträge nach. `EK_STEPS` bestimmt die Zahl der Aktionen pro Lauf, `EK_SEED` den Startwert.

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

- [Studienleitfaden](research/Studienleitfaden.html): Vorlage für Nutzertests. Bisher hat noch kein Test stattgefunden.
- [NOTICE.txt](NOTICE.txt): Lizenzen der verwendeten Bibliotheken und Icons.

Ein Projekt von [Aayush Motwani](https://aayushmotwani.vercel.app/).
