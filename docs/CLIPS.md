# Persönliche Clips – aktueller Stand

Stand 5. November 2026. Die Clips werden vom Begleitdienst erstellt und liegen zentral im privaten, lokal konfigurierten Clip-Verzeichnis. Der tatsächliche Pfad steht ausschließlich in .private/clip-settings.local.json.

## Wenn Clips aus einer Bibliothek fehlen

Die private Einstellung `mediaLibrary` kann die lokalen Verknüpfungen einer ausdrücklich gewählten Jellyfin-Filmbibliothek als Quelle nutzen. Dazu werden deren Verzeichnis und die Kennungen der erlaubten Datenträger hinterlegt. Die Verknüpfungen werden bei jedem Auftrag gelesen und ersetzen in diesem Modus `mediaRoots`. Eine Änderung der Jellyfin-Filmordner auf bereits erlaubten Datenträgern braucht keinen Connect-Neustart. Neue Datenträger müssen einmal freigegeben werden. Nach einem Laufwerkswechsel muss auch Jellyfin den neuen Medienpfad kennen. Ohne `mediaLibrary` gilt weiterhin die statische Liste `mediaRoots`.

Die Quelle und Tonspur werden vor der Annahme eines Auftrags geprüft und beim Start des Schnitts erneut geprüft. Ein fehlender Ordner blockiert die anderen Ordner nicht. Fertige Clips bleiben im Clip-Verzeichnis.

Fehler erscheinen im lokalen Connect-Protokoll mit UTC-Zeit und Phase. `preflight` bezeichnet eine abgelehnte Quelle vor der Auftragsannahme, `source` die erneute Prüfung im Schnittdienst, `cut` den Schnitt, `verify` die Prüfung der erzeugten Datei und `storage` die Ablage. Das Protokoll enthält dabei keine Titel, Zugangsdaten oder Dateipfade.

Der Dienst speichert Auftragskennungen bis zu 24 Stunden im privaten SQLite-Verzeichnis. Für dieselbe Quelle, Tonspur und Schnittgrenze desselben Profils liefert ein erneuter Versuch innerhalb von fünf Minuten die Kennung eines bestehenden laufenden oder fertig gespeicherten Auftrags. Nach einem Dienstneustart bestätigt eine vollständige MKV/JSON-Ablage einen fertigen Auftrag. Ein unterbrochener Schnitt kann mit aktueller Anmeldung erneut angefordert werden. Die Datenbank enthält keine Jellyfin-Zugangsdaten.

## Datenmodell

Ablage als root / Jellyfin-Benutzer-ID / Film-ID / Clip-ID.mkv und Clip-ID.json. Die Metadaten enthalten Quelle, Schnittgrenzen, gewählte Tonspur und Erstellzeit. Die Anmeldung autorisiert den tatsächlichen Benutzer über Jellyfin. Ein frei gewählter Anzeigename entscheidet nicht über den Besitzer.

Die Dateien werden nicht automatisch in einer Jellyfin-Bibliothek registriert. Die Eigentümertrennung wird durch die Clip-API durchgesetzt. Wer über das Betriebssystem auf den Clipordner zugreifen kann, kann die Dateien außerhalb dieser API lesen.

## Zugriff

Am TV über Filmdetails → Meine Clips. Dieselbe Jellyfin-Identität kann über mehrere Fernseher dieselben Clips auf demselben Begleitdienst erreichen. Ein anderes Konto erhält diese Clips nicht.

Die Handyoberfläche bietet aktuell weder Clipliste noch Download. Der vorhandene API-Inhaltspfad dient der Wiedergabe mit einem kurzlebigen, an die Netzwerkadresse gebundenen Ticket. Das ist kein dauerhafter Freigabelink.

Der Betreiber kann die MKV-Dateien am PC aus dem Clipordner kopieren und beispielsweise über eine private Dateifreigabe bereitstellen. Eine solche Freigabe muss eigene Rechte erhalten. Es gibt bisher keine geprüfte Downloadfunktion für Familienmitglieder.

## Offene Punkte

- Persönliche Clipübersicht und authentifizierter Download im Handy-Browser.
- Speicherquote je Benutzer, freier Speicher und Fehlerbehandlung bei voller Platte.
- Löschung und Aufräumen alter Clipdateien.
- Migration von Besitzer- und Film-IDs beim Jellyfin-Umzug. Getrennte Server dürfen kein gemeinsames Cliproot mit ungeprüften IDs verwenden.
- Der aktuelle Zugriff verlangt weiterhin Zugriff auf den ursprünglichen Film. Nach Löschung des Films sind vorhandene Clipdateien nicht automatisch über die API zugänglich.
- Ein Neustart unterbricht laufende Schnitte und beendet Wiedergabetickets. Fertige Clipdateien und Metadaten bleiben auf dem Datenträger.
- Stream-Copy garantiert keine bildgenauen Schnittgrenzen und keine universelle MKV-Abspielbarkeit in iOS-Browsern.
