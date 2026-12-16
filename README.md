# EnergieKlar

**Deutsch** · [English](README.en.md)

**[Live-Demo im Browser öffnen](https://aayushmotwani-dev.github.io/EnergieKlar/)** · Ohne Anmeldung oder Installation. Die Demo verwendet fiktive Daten. Im Energie-Labor lässt sich die Wohnung zusätzlich mit Unity WebGL anzeigen.

**Was ändert sich an meiner Stromrechnung, wenn ich mehr vorauszahle oder weniger verbrauche?** EnergieKlar zeigt beides am selben fiktiven Haushalt. Der Prototyp verbindet eine Jahresprognose mit einem interaktiven 3D-Modell der Wohnung.

![Stromübersicht mit 104 Euro erwarteter Nachzahlung und monatlichen Verbrauchswerten](docs/uebersicht.png)

**Hell oder dunkel** · Die App übernimmt beim ersten Start die Systemeinstellung. Mit dem Mond oder der Sonne oben neben der Sprachauswahl lässt sich die Ansicht jederzeit wechseln. Eingaben bleiben erhalten. Der Browser speichert die Auswahl, sofern möglich.

[Stromübersicht im dunklen Modus ansehen](docs/nacht.png)

## In einer Minute ausprobieren

Beim ersten Öffnen startet die App auf Deutsch. Oben lässt sich die Sprache über **Deutsch** und **English** wechseln, auf kleinen Bildschirmen über **DE** und **EN**. Die aktuelle Ansicht, alle Eingaben und die Prognose bleiben erhalten. Wenn der Browser die lokale Speicherung zulässt, merkt er sich die Sprachwahl.

Die Datei [EnergieKlar.html](https://github.com/aayushmotwani-dev/EnergieKlar/releases/latest/download/EnergieKlar.html) herunterladen und lokal im Browser öffnen. Die Demo funktioniert ohne Anmeldung, Server und externe Daten. **Demo → Ausgangswerte wiederherstellen** setzt alle Eingaben zurück. Vor jedem Beispiel mit den Ausgangswerten starten.

| Experiment | Bedienung | Jahreskosten | Nachzahlung |
| --- | --- | ---: | ---: |
| Ausgangslage am 31. August 2026 | Übersicht öffnen | 944,00 € | 104,00 € |
| Vorauszahlungen erhöhen | Unter „Abschlag“ 96 € für die vier übrigen Monate übernehmen | 944,00 € | 0,00 € |
| Verbrauch senken | Im Energie-Labor den Trockner von drei auf zwei Durchgänge pro Woche stellen und in die Prognose übernehmen | 932,44 € | 92,44 € |
| Zählerstand korrigieren | Für August 014100 eintragen und die Prognose aktualisieren | 970,86 € | 130,86 € |

Die erste Änderung verteilt die Zahlung anders. Nur die beiden anderen verändern den erwarteten Jahresverbrauch. Die Musterrechnung für 2025 bleibt in allen drei Fällen gleich.

## Energie-Labor

Auf der Übersicht öffnet ein Klick auf ein Gerät direkt das **Energie-Labor** mit diesem Gerät. Dort ist die Wohnung sofort sichtbar. Mit **Blickwinkel** lässt sich der Blickwinkel ändern. Ein Klick auf Trockner, Waschmaschine, Fernseher oder Stehlampe öffnet die passenden Einstellungen. Mit der Maus oder einem Stift sehen Sie den Namen und den Verbrauch pro Woche. Ein dicker grüner Rand zeigt die Auswahl. Die vier Gerätetasten unter der Wohnung ermöglichen dieselbe Auswahl per Tastatur. Erst „In Prognose übernehmen“ ändert die Übersicht.

![Die Maus zeigt auf Geräte in der Wohnung und wählt sie per Klick aus](docs/bedienung.gif)

In der Live-Demo stehen unter der Wohnung zwei Ansichten zur Wahl. **Lokale 3D-Ansicht** ist sofort da. **Unity WebGL** lädt beim ersten Klick rund 17 MB nach.

[Energie-Labor in voller Größe ansehen](docs/wohnung.png)

### Wie die Prognose rechnet

- Ausgangswert 2.400 kWh × 0,34 €/kWh + 128 € Grundpreis = 944 €. Bereits gezahlt sind 560 €. Geplant sind vier weitere Abschläge à 70 €.
- Ein entfallener Trockengang pro Woche spart im Beispiel 2 kWh × 17 Wochen = 34 kWh. Bis Jahresende entspricht das 11,56 €. Der 52-Wochen-Vergleich wird separat ausgewiesen.
- Der monatliche Abschlag lässt sich in der Demo von 0 € bis 1.000 € einstellen.
- Ein Zählerstand unter dem Juli-Wert von 13.835 kWh wird abgelehnt. Eine Differenz über 5.000 kWh erfordert eine Bestätigung. Diese Schwelle ist eine Annahme der Demo.
- Der Prototyp verwendet einen einzelnen Stromzähler und einen konstanten Tarif. Einspeisung, Zählerwechsel und zeitvariable Preise sind nicht modelliert. Es werden keine Vertragsdaten geändert.

## Lokale Entwicklung

Getestet mit Node.js 24 unter Windows. Im Projektstamm ausführen.

```sh
npm ci
npm run dev
```

Der Produktionsbuild prüft die Typen, führt 29 automatisierte Tests aus und erstellt eine eigenständige HTML-Datei. Playwright prüft Chromium, Firefox, WebKit und zwei Geräteprofile (iPhone 13 und Pixel 5). Mit `EK_BROWSER=chrome` verwendet das Chromium-Projekt das installierte Chrome. Für die Schriftprüfung lässt sich mit `EK_INTER_FILE` eine lokale Inter-TTF angeben.

```sh
npm run build
npx playwright install chromium firefox webkit
npm run test:ui
```

Die aktuelle portable Fassung liegt nach dem Build in `dist/EnergieKlar.html`. Die Tests prüfen unter anderem den Sprachwechsel, beide Farbmodi, Fensterbreiten von 320 bis 1.440 Pixeln, Tastaturbedienung, Eingabefehler, Szenariowechsel, Rundung und die Auswahl im Raum. Der Test für die Kommunikation mit dem eingebetteten Player simuliert die Gegenstelle. Bei jedem Push auf `main` führt [GitHub Actions](.github/workflows/test.yml) den Build und alle Browsertests aus und speichert die Screenshots.

## Unity und WebGL

Die portable Ansicht zeichnet das Dreiecksmodell lokal in einem Canvas mit Tiefenpuffer. Unity verwendet dieselben 3.026 Dreiecke, eine orthografische Kamera und vier auswählbare Objekte. [EnergyRoom.cs](Unity/Assets/EnergyRoom.cs) verwaltet die Auswahl. Alle Kosten berechnet [energy.ts](src/energy.ts). So bleiben Tarif und Rundungsregeln an einer Stelle. Der Test im Play-Modus prüft Modell, Shader, Auswahl und Hervorhebung aller vier Geräte aus drei Blickwinkeln.

1. In Unity Hub über **Add → Add project from disk** den Ordner `Unity/` auswählen. Das Projekt mit Unity **6000.5.3f1** und installiertem Web-Build-Modul öffnen. Die Szene [Wohnung.unity](Unity/Assets/Wohnung.unity) laden und Play starten. Die Geometrie entsteht beim Start. Für den [Szenentest](Unity/Assets/Editor/EnergyRoomCheck.cs) den Play-Modus beenden und **EnergieKlar → Test apartment in Play Mode** wählen. Das Ergebnis steht in `Unity/Logs/RoomCheck.txt`. Bei Erfolg speichert Unity die Kameraansicht in `Unity/Logs/Apartment.png`.
2. Unter Build Profiles die Plattform Web wählen. Über **EnergieKlar → Build WebGL** einen unkomprimierten Build in `Unity/Build/Room` erstellen.
3. Im Projektstamm die folgenden Befehle in dieser Reihenfolge ausführen. Der Web-Build wird nach dem Vite-Build eingebunden, da Vite das Ausgabeverzeichnis neu erstellt.

```sh
npm run build
node scripts/integrate.mjs
node scripts/test-webgl.mjs
npm run preview -- --host 127.0.0.1
```

Die angezeigte lokale Adresse öffnen, das Energie-Labor aufrufen und **Unity WebGL** wählen. Mit `/?unity=1` startet Unity dort ohne Klick. Bei einem Ladefehler oder Verlust des WebGL-Kontexts wechselt die Demo zur lokalen Ansicht. Über **Lokale 3D-Ansicht** ist der Wechsel jederzeit möglich. Wenn der Browser die 3D-Ansicht blockiert, bleiben die Gerätetasten nutzbar. Ohne JavaScript zeigt die HTML-Datei eine kurze Zusammenfassung. Die Anwendung akzeptiert Auswahlmeldungen ausschließlich aus dem erwarteten Fenster derselben Herkunft mit passender Versionsnummer und gültiger Geräte-ID.

**Prüfstand** · Der [WebGL-Test](scripts/test-webgl.mjs) lädt den exportierten Unity-Player bei 320, 390 und 1.440 Pixeln Fensterbreite. Er lief mit Chromium, Firefox und WebKit sowie den Profilen iPhone 13 und Pixel 5 ohne Fehler. Er prüft den Sprachwechsel, die vier Geräte, die Reaktion auf die Gerätetasten und den Blickwinkel sowie die Prognose von 92,44 €. Die HTML-Datei enthält die portable 3D-Ansicht. Der Unity-Quellcode liegt im Ordner [Unity](Unity/).

### Live-Demo veröffentlichen

```sh
npm run deploy
npm run deploy -- --push
```

Der erste Befehl baut die App und legt die Dateien in `site/` ab. Er braucht einen aktuellen Unity-Build. Das Skript zeigt die Liste an und bricht ab, wenn eine Datei fehlt oder nicht erlaubt ist. Erst `--push` veröffentlicht den Ordner auf dem Branch `gh-pages`.

### Modell bearbeiten

`Unity/Tools/room.mjs` erzeugt die Geometrie. Nach Änderungen beide Kopien aktualisieren und die Tests erneut ausführen.

```sh
node Unity/Tools/room.mjs
node -e "require('node:fs').copyFileSync('Unity/Assets/Resources/Room.json','src/room.json')"
```

## Weitere Dateien

- [Room.tsx](src/Room.tsx) enthält die Projektion, die Auswahl über den Tiefenpuffer und die Anbindung des Players.
- [Studienleitfaden](research/Studienleitfaden.html) ist eine leere Vorlage für moderierte Tests. Es liegen keine Testergebnisse mit Teilnehmenden vor. Exportierte Protokolle gehören außerhalb des Repositories.
- [NOTICE.txt](NOTICE.txt) enthält die Lizenzhinweise der verwendeten Laufzeitbibliotheken und Icons.

Eigenständiger UX- und Softwareprototyp mit fiktiven Daten.

**Browser und Speicher** · Der Build zielt auf Chrome und Edge ab 107, Firefox ab 104 und Safari ab 16. Bei höchstens 2 GB gemeldetem Gerätespeicher bleibt die lokale Ansicht aktiv. Für den WebGL-Test kann man `EK_ENGINE` auf `webkit`, `firefox` oder `chromium` setzen. `EK_DEVICE` wählt bei Bedarf `iPhone 13` mit WebKit oder `Pixel 5` mit Chromium. Geräteprofile sind Simulationen. Auf echten Handys, in Safari und in Edge wurde die App noch nicht geprüft.
