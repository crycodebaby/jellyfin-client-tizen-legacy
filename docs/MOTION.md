# Bewegung, Laden und Diagnose

Beim Wechsel der Filmreihe blendet Modus Voll die neue aktive Reihe kurz richtungsabhängig ein; Reduziert nutzt ein kurzes Einblenden, Aus keine Animation. Die Navigation und der Fokus warten nicht auf das Animationsende. Die Darstellung und Leistung auf dem Ziel-TV sind noch zu prüfen.

Die folgenden Funktionen wurden im Desktop-Browser geprüft. Für die installierten Versionen und Geräteprüfungen gilt der [Tizen-Leitfaden](TIZEN_BUILD.md).

## Bewegungsmodi

Im Verbindungsdialog stehen **Voll**, **Reduziert** und **Aus** zur Auswahl. Die Auswahl wird, soweit verfügbar, lokal gespeichert. Ohne gespeicherte Auswahl wird die Systemvorgabe berücksichtigt; wenn sie nicht zuverlässig ermittelt oder die Speicherung nicht gelesen werden kann, startet die App reduziert. Eine ausdrückliche Auswahl hat Vorrang. Navigation und sichtbarer Fokus ändern sich sofort und warten nicht auf Animationen.

`motion.css` enthält die gemeinsamen Zeiten und die Modi. Voll nutzt kurze Bewegungen für Fokus, Seiten und Dialoge; reduziert beschränkt Bewegung und zeigt die Ladeanzeige statisch. Aus schaltet Animationen und Übergänge ab. CSS-Variablen werden nicht vorausgesetzt, CSS-Eigenschaften für ältere WebKit-Versionen sind zusätzlich mit Präfix angegeben. Das ersetzt keinen Test auf dem Fernseher.

## Start und Rückkehr

Beim Öffnen der TV-App erscheint das Logo im Modus Voll für rund 0,7 Sekunden, reduziert als kurze Blende und bei Aus ohne Intro. Eine Eingabe überspringt die Blende. Bei einer vom Fernseher gemeldeten Rückkehr aus dem Hintergrund erscheint das Intro nach mindestens fünf Minuten erneut. Wiedergabe und offene Dialoge haben Vorrang.

Nach erfolgreicher automatischer Anmeldung zeigt die App kurz den Profilnamen. Bei mehreren gespeicherten Profilen desselben Servers öffnet sich ein Profilwähler. Nach sechs Sekunden ohne Eingabe bleibt das aktive Profil ausgewählt. Eine Eingabe hebt das Zeitlimit auf. Zurück schließt den Wähler. OK auf einem anderen Profil prüft dessen gespeicherte Sitzung beim Server. Bei einem Fehler bleibt das bisherige Profil angemeldet. Die Rückkehr aus dem Standby muss auf den Zielgeräten geprüft werden.

## Profil- und Empfängerwahl

In der Profil- und Empfängerreihe bleibt der Rahmen unbewegt. Im Modus Voll reagiert der Avatar beim Fokussieren kurz mit einer kleinen Anhebung. Nach 2,4 Sekunden ohne Eingabe hellt der Avatar-Rand einmal auf. Auch ein Tastendruck am Rand setzt die Wartezeit zurück. Die Empfängermarkierung erscheint kurz animiert und bleibt danach sichtbar. Reduziert verwendet nur eine kurze Blende der Markierung, Aus zeigt alle Zustände statisch.

## Verbindungsprüfung

Der Orbit erscheint erst nach 200 ms bei einer noch laufenden Verbindungsprüfung. Eine zweite Prüfung währenddessen wird verhindert. Erfolg, Fehler und Zeitüberschreitung beenden den Ladezustand. Beim Verlassen des Dialogs oder Ändern der Adresse wird die Anfrage abgebrochen und ihre spätere Antwort verworfen. In den Modi Reduziert und Aus bleibt die Anzeige statisch.

Die aktive Filmreihe zeigt bis zu fünf Karten. Der Status beim Nachladen und das Wiederverwenden von Reihen sind in [TV-Performance und Datenfluss](TV_PERFORMANCE.md) beschrieben. Bildladeverhalten und tatsächliche Ressourcenlast müssen auf dem Zielgerät gemessen werden.

## Lokale Diagnose

Mit `npm run preview` starten und `http://127.0.0.1:8000/?diagnostics=1` öffnen. In der Browserkonsole liefert `window.SMAIRYS_DIAGNOSTICS.snapshot()` lokale Zeitereignisse und die Anzahl sichtbarer Karten; `window.SMAIRYS_DIAGNOSTICS.clear()` leert den begrenzten Puffer. Speicherangaben und Long-Task-Ereignisse sind nur verfügbar, wenn der jeweilige Browser sie unterstützt. Ohne diesen URL-Parameter ist die Diagnose ausgeschaltet. Sie versendet keine Daten und speichert keine Serveradresse oder Zugangsdaten.

Die Ereignisse erfassen unter anderem DOM-Aktualisierungen und einen angeforderten Frame-Callback. Dieser Callback belegt nicht, wann ein Bild tatsächlich sichtbar wurde. Für belastbare Aussagen sind Messungen direkt auf dem TV nötig.

## Desktop-Prüfung und Grenzen

`npm test` prüft unter anderem schnelle Richtungswechsel, Bewegungseinstellungen, Verbindungsabbruch, Fehler und Zeitüberschreitung. `npm run screenshot:motion` erstellt unter `.build/motion-preview.png` eine lokale Vorschau mit künstlich verzögerter Testantwort; `.build` wird nicht veröffentlicht.

`npm run measure:navigation` misst 30 synthetische, abwechselnde Tastendrücke in einem Headless-Desktop-Chromium. In je einem isolierten Lauf lagen die synchronen Bearbeitungszeiten vor der Änderung bei durchschnittlich 0,28 ms, p95 0,30 ms und maximal 2,20 ms; danach bei durchschnittlich 0,10 ms, p95 0,20 ms und maximal 0,50 ms. Diese Einzelmessungen sind durch die Zeitauflösung begrenzt und weder ein belastbarer Leistungsvergleich noch eine Messung sichtbarer Bildausgabe, Seitenwechsel oder TV-Reaktionszeit.

Die ältere lokale CLI hatte einen Eclipse-Klassenfehler. Der aktuelle Build verwendet die isolierte CLI aus dem [Tizen-Leitfaden](TIZEN_BUILD.md). Die Prüfung der jeweiligen Animationen, Fernbedienung, Speicherlast und Netzwerkabbrüche am TV bleibt eine eigene Abnahme.

## Zurück-Pfeile und Player ab 0.1.49

Der Fokusrahmen des runden Zurück-Pfeils erscheint sofort. Im Modus Voll wechselt der Hintergrund über 140 ms und der gedrückte Button wird kurz auf 97 % skaliert. Reduziert und Aus verwenden diese zusätzliche Bewegung nicht. Die Player-Zeitleiste aktualisiert die laufende Filmzeit alle 500 ms. Beim Spulen folgt der Zeiger jeder verarbeiteten Eingabe direkt. Im Modus Voll wachsen Griff und Fokus weich in ihren Zustand hinein, und ein Ring zeigt einen laufenden Sprung an. Reduziert und Aus zeigen die Zustände statisch. Beim Ausblenden des HUDs werden auch die oberen Aktionen verborgen. Untertitel erhalten bei sichtbarem HUD mehr Abstand zu den Wiedergabeaktionen.
## Update-Anzeige

Die seltene Update-Anzeige blendet im Modus Voll innerhalb von 180 ms ein. Drei Aktivitätspunkte wechseln ihre Deckkraft sanft, solange eine Phase läuft; sie stellen keinen prozentualen Fortschritt dar. Die Modi Reduziert und Aus verwenden statische Punkte. Phasenwechsel und Fokus reagieren unmittelbar. Bei Fehlern ist die Aktivitätsanzeige ausgeblendet.
