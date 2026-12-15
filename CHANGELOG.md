# Versionsverlauf

Private TV-Teststände. Den geprüften Installations- und Gerätestand führt der [Tizen-Leitfaden](docs/TIZEN_BUILD.md).

## 0.1.72 · Tizen 9

- Filmvorschläge als HTTPS-Pilot. Installation und Abruf am Neo QLED geprüft. Die Familienabnahme steht aus.

## 0.1.66 · Tizen 9

- Horizontale Hauptnavigation und breitere Ansichten für Filme, Suche, Sammlungen und Merkliste.
- Positionsanzeigen für Filmreihen und Besetzung. Beim fehlerhaften Nachladen bleibt der Film fokussiert und die Meldung nennt die Taste zum Wiederholen.

## 0.1.63 · Tizen 9

- „Bereits gesehen“ öffnet die Filmreihe beim Navigieren nach unten und klappt nach dem Verlassen wieder ein.
- Drei sanft pulsierende Lichtpunkte ersetzen den durchlaufenden Balken im Player.

## 0.1.62 · Tizen 9

- Der Player zeigt beim Laden, Puffern und Springen einen animierten Ladebalken. Die Startüberwachung wartet auf eine voranschreitende Filmzeit.
- Auf der Startseite heißt der Verlauf „Bereits gesehen“.

## 0.1.61 · Tizen 9

- Beim erneuten Start bleiben die Filmdaten, der Fortsetzpunkt und die gewählte Wiedergabeart erhalten. Vorübergehende Fehler beim Abruf der Filmdaten lösen einen automatischen Neuversuch aus.

## 0.1.60 · Tizen 9

- Der für die Diagnose konfigurierte Testbuild bietet in der Filmvorschau einen HLS-Test. Der normale Wiedergabepfad steht für den Vergleich zur Verfügung.
- Der Testbuild misst den Abruf der Filmdaten und Videoquelle, den Playerstart, das erste AVPlay-Zeitsignal und die Dauer von Puffer- und Sprungvorgängen. Die Messung erfasst weder Filmtitel noch Jellyfin-Zugangsdaten.

## 0.1.59 · Tizen 9

- Die Quellenabfrage wird nach einem kurzen Netzfehler einmal wiederholt. Zeitüberschreitung, unterbrochene Verbindung, Zugriffsfehler und ungeeignete Videoquelle werden unterschieden.
- Der gespeicherte Fortsetzpunkt bleibt auch nach einem fehlgeschlagenen Abruf der Videoquelle erhalten.

## 0.1.58 · Tizen 9

- Player-Teststand mit 12 Sekunden Nachpuffer, kurzen Ladephasen und einem erneuten Start nach einem Hänger. Auf Wunsch wechselt ein fehlgeschlagener Direktstart zu HLS.
- Mehrere kurze Sprünge werden gesammelt, während AVPlay einen laufenden Sprung abschließt. Die Zeitleiste zeigt das gewünschte Ziel.
- Beim Abspielen können bereits geladene Vorschau-Metadaten wiederverwendet werden.

## 0.1.57

- Startkacheln für Klassiker und zuletzt hinzugefügte Filme mit breitflächigen Kinomotiven und deutlicherem TV-Fokus. Größere Schrift für Kacheln, Filmkarten auf Start und die Anmeldung.
- Connect bietet nach einem Verbindungsfehler einen direkt fokussierten Neuversuch. Der manuelle Jellyfin-Code bleibt bei einem fehlgeschlagenen QR-Abruf gültig.

## 0.1.56

- Gespeicherte Profile lassen sich namentlich abmelden. Die TV-Anmeldung bietet verbleibende Profile direkt zur Auswahl an.
- Quick Connect überbrückt kurze Verbindungsfehler und zeigt bei QR-Problemen den manuellen Jellyfin-Code, solange er gültig ist.

## 0.1.55

- Update-Start mit zentraler, fernsehgerecht lesbarer Anzeige, Versionsnummer und drei tatsächlichen Phasen statt nur einem kleinen Statustext. Erledigte Schritte erhalten Häkchen. Keine geschätzten Prozentwerte.
- Dezente Aktivitätspunkte im vollständigen Animationsmodus; die Modi Reduziert und Aus bleiben ohne Dauerschleife. Nach dem Neustart bestätigt eine kurze Erfolgsmeldung das Update.
- Fokus bleibt während des Installationsvorgangs in der Anzeige. Fehler und länger verlorene Verbindungen bieten eine Rückkehr zur Mediathek, ohne fälschlich den Abbruch eines möglichen PC-Auftrags zu melden.

## 0.1.54

- Neutrales Folgepaket für die Prüfung des privaten Ein-Klick-Update-Pfads. Gespeicherte Gerätekopplungen werden weiterverwendet.
- PC-Dienst prüft ältere TVs über die SDB-Gerätekennung, hält nach unklarem Installer-Abbruch eine Wiederherstellungssperre und protokolliert die zuletzt gemeldete Version ohne Sitzungstoken.
- Windows-Autostart wählt einen einzelnen Node-Pfad, prüft die Konfigurationsdatei und beendet einen fehlenden Programmaufruf ohne störenden Script-Host-Dialog.

## 0.1.53

- Private Erstpakete zur einmaligen Update-Kopplung beider Tizen-2.4-Geräte. Gerätetokens bleiben außerhalb des Repositorys.

## 0.1.52

- Filmografie auf Personenseiten: Die nächste Posterreihe folgt der tatsächlichen Höhe der aktuellen Reihe statt einem festen Abstand. Dreizeilige Titel, Jahr und Wiedergabestatus bleiben oberhalb der nächsten Poster. Regressionstests mit zwei langen Titeln, jeweils 16 Filmen und skaliertem Vorschaufenster ergänzt.

## 0.1.51

- Automatischen Schauspieler-Entdecken-Button aus dem Begrüßungsbanner und den zugehörigen Detailabruf entfernt. Hoch von den Startkacheln führt direkt zum Profil, wenn keine aktive Sammlung vorgeschlagen wird.

## 0.1.50

- Die Suche unter Filme findet gleichzeitig Filmtitel und Schauspieler. Beide Trefferarten stehen in eigenen Reihen und sind ohne Wechsel des Suchbereichs erreichbar.
- Schauspieler lassen sich mit Bildern seitenweise durchblättern. Nach dem Öffnen einer Person bleibt beim Zurückgehen Suchbegriff, Treffergruppe und ausgewählte Karte erhalten.
- Suchanfragen sind verzögert und abbrechbar. Fehler einer Trefferart lassen die andere nutzbar. Ohne Filmantwort rückt die Schauspielerreihe nach oben.

## 0.1.49

- Runde Zurück-Pfeile in Filmvorschau, Personenseite, Biografie und Player. Die Fokuswege folgen den neuen Positionen.
- Player mit Zeitleiste unten rechts, laufender Zeit und Gesamtdauer. Links und rechts springen zehn Sekunden, OK pausiert. HUD und oberer Zurück-Pfeil werden gemeinsam ausgeblendet.
- Clip-Symbol rechts oben. Vollständige HUD-Navigation und Rückkehr zur Filmvorschau mit simuliertem Player geprüft.

- Größere Besetzungsporträts mit mittig eingepassten Bildern, mehr Abstand und ruhigem Fokus-Hintergrund.
- Filmrollen unter dem Namen, sofern vorhanden. Abgeschnittene Namen oder Rollen werden im Fokus zusätzlich ausgeschrieben.
- Randpfeile und Restzahl bleiben außerhalb der Bilder. Lange Namen sind bis zum unteren Dialogrand geprüft.

## 0.1.48

- Besetzungsleiste mit dezentem Randpfeil und kompakter Restzahl. Rechts blättert direkt zur nächsten Person.
- Personenseite mit getrennten Lebensdaten, Kurzbiografie und Filmografie. Längere Biografien lassen sich mit der Fernbedienung vollständig lesen. Der Rückweg behält die ursprüngliche Besetzungs- oder Suchkarte.

## 0.1.47

- Gerätegebundener Update-Hinweis am Profil mit Start per Fernbedienung und kurzer Startbestätigung.
- Lokaler Windows-Update-Dienst mit Paketprüfung, gespeicherten Aufträgen und gestaffelter Freigabe über Apps2Samsung.

## 0.1.46

- Startseite mit „Weiterschauen“ und zwei Einstiegen zu „Zuletzt hinzugefügt“ und „Old but Gold“ bis einschließlich 2007.
- Filmreihen zeigen Gesamtzahl und Randpfeile. Längere Filmlisten zeigen ihre Position.
- Kräftigeres TV-Logo und kurzes Intro. Gespeicherte Profile lassen sich im Willkommensfenster wechseln.
- Größere Restzahl, deutlichere Pfeile und lesbarere Profileinträge für die Bedienung aus Sitzabstand.

## 0.1.45

- Im Startbanner erscheint der Profilname nur in der Begrüßung.

## 0.1.44

- „Filme“ bündelt Suche, kombinierbare Filter und Sortierung aus „Entdecken“. Filter bleiben in derselben Sitzung beim Hauptseitenwechsel erhalten.
- Die Fernbedienung wechselt zwischen Filmen und räumlich nahen Filtern. Der Fokus bleibt beim Laden stabil. Ein fehlgeschlagener Erstabruf der Filme lässt sich direkt wiederholen.
- Genre-Mehrfachwahl im Dreierspaltenraster mit Symbolen. Lange Namen werden im Fokus ausgeschrieben, auch wenn gleichzeitig ein Nachladefehler angezeigt wird.
- Die Besetzung zeigt Randpfeile und Restzahl. Der Fokus kehrt zur gemerkten Person zurück, auch nach dem Öffnen des nächsten ungesehenen Sammlungsfilms.

## 0.1.43

- Gesehene Filme haben einen matten salbeigrünen Posterrand und ein farblich passendes Badge unter dem Titel. Die Bildfläche bleibt frei.
- Eine gültige Fortsetzungsposition bleibt auch bei bereits gesehenen Filmen als eigener Fortschrittsbalken sichtbar.
- Klopapierwitz im Begrüßungsbanner für Deutsch neu formuliert.
- Alte Sammlungsvorschläge auf Start zurückgesetzt. Neue Vorschläge laufen nach sieben Tagen ab und lassen sich direkt ausblenden.

## 0.1.42

- Startseite mit fester Kopfzeile, besserem Umbruch der Begrüßung und Platz für längere Filmtitel.
- Suche in Entdecken integriert. Kombinierbare Status-, Genre-, Darsteller- und Jahrzehntfilter. Sortierung nach Erscheinungsjahr in beide Richtungen, Titel oder Hinzufügungsdatum. Sichtbare aktive Werte und gemeinsames Reset-Symbol.
- Größere Darstellerporträts, A–Z-Auswahl und stabile Navigation beim Blättern. Entdecken sortiert Darsteller nach der Anzahl verfügbarer Filme.
- Erscheinungsjahr, Gesehen-Markierung und Fortschrittsbalken unter den Filmplakaten.
- Profilaktionen gruppiert und den nächsten ungesehenen Film einer begonnenen Sammlung auf Start verlinkt.
- Projektkontext, Fokusregeln, GitHub-Publikation und Geräteabnahme konsolidiert.

## 0.1.41

- Gespeicherte Familienprofile mit serverseitiger Prüfung vor dem Wechsel.
- Fortsetzen und Tonwechsel mit Bestätigung der neuen Wiedergabeposition vor dem Melden des Fortschritts.
- Serienfunktionen intern vorbereitet und standardmäßig ausgeblendet.
- Heimserver- und Fernzugriffsoptionen dokumentiert.

## Frühere Teststände

- 0.1.38–0.1.40: Begrüßungstexte, Filmvorschau, Besetzung und Profilmenü weiterentwickelt.
- 0.1.34–0.1.37: Spulen mit direkten Zehn-Sekunden-Sprüngen, Personenseite und Personentipp.
- 0.1.27–0.1.33: Persönliche Clips, Geräteprüfung auf einem zweiten TV, Filter und Darstellerraster.
- Bis 0.1.26: Jellyfin-Anmeldung, Filmwiedergabe, Profileinstieg, Smairys Connect, Sammlungen und Navigation aufgebaut.

Ältere Testprotokolle sind über die Git-Historie des [Tizen-Leitfadens](docs/TIZEN_BUILD.md) nachvollziehbar.
