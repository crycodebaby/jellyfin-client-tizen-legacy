# Versionsverlauf

Private TV-Teststände. Den geprüften Installations- und Gerätestand führt der [Tizen-Leitfaden](docs/TIZEN_BUILD.md).

## Unveröffentlicht

- Im Startbanner erscheint der Profilname nur in der Begrüßung. Die Korrektur ist lokal getestet und wartet auf das nächste TV-Paket.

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
