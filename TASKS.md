# Offene Projektaufgaben

Aktueller Stand in [PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md). Produktziele in [ZIELBILD.md](docs/ZIELBILD.md). Erledigte Versionsänderungen stehen im [Versionsverlauf](CHANGELOG.md).

## Nächste Geräteabnahme

- [ ] Filmografie-Korrektur in 0.1.52 auf beiden Tizen-2.4-TVs prüfen (Update und Start bestätigt): Eine Person mit mindestens vier Filmreihen öffnen, zu einer Reihe mit dreizeiligem Filmtitel wechseln und sicherstellen, dass Jahr und Status das nächste Poster nicht überlagern. Vor- und zurückblättern.

- [ ] Gemeinsame Suche am aktuellen TV-Stand prüfen: Titel und Schauspielernamen suchen, zwischen Trefferreihen wechseln und aus einer Personenseite zur vorherigen Suchkarte zurückkehren.

- [ ] Startseite am aktuellen TV-Stand aus Sitzabstand abnehmen, insbesondere ohne automatischen Schauspielertipp. Installation und Start des Kopplungspakets 0.1.53 sind für beide Geräte bestätigt.

- [ ] Zurück-Pfeile, HUD-Ausblendung, Zeitleiste rechts unten, Spulen per Zeitleiste und Clip-Einstieg rechts oben am aktuellen TV-Stand mit echten Medien abnehmen.

- [ ] Version 0.1.44 am 75-Zoll-TV und 0.1.45 auf beiden Tizen-2.4-Geräten aus Sitzabstand prüfen. Zwei Genres kombinieren und die Treffer mit Jellyfin abgleichen. Suche, Filter und Fokus beim Zurückgehen prüfen. [Abnahmeplan](docs/TV_UX_ABNAHME.md).
- [ ] Vergrößerte Besetzungsporträts und Filmrollen aus Sitzabstand prüfen. Randpfeile und Restzahl erkennen, zwischen Person 5 und 6 wechseln und aus der Personenseite zur Ursprungskarte zurückkehren. Lange Namen und Rollen müssen vollständig im Dialog sichtbar bleiben.
- [ ] Auf dem zweiten Tizen-2.4-TV prüfen, ob der Profilname im Startbanner nur in der Begrüßung erscheint.
- [ ] Sammlungsvorschläge ausblenden, Gesehen-Badge mit Fortsetzungsposition und Profilnavigation am Gerät prüfen.
- [ ] Weitere reale Medienformate, HLS-Suchvorgänge, Tonwechsel, Textuntertitel und Wiedergabeende prüfen.
- [ ] Fehlerfälle mit zwei echten Konten, TV-Neustart, Speicherfehler und Serverausfall am Gerät prüfen.

## TV-UI und Bedienung

- [ ] Neue Personenseite mit Lebensdaten, Biografievorschau und Filmografie auf Tizen aus Sitzabstand abnehmen. Die Vorschau prüft 1080p, ein kleineres PC-Fenster und den Fokus aus Film und Suche.
- [ ] Ladefokus bei verzögerter Antwort außerhalb der Filmübersicht und des Genredialogs prüfen, insbesondere in Sammlungen.
- [ ] Offene Gestaltungspunkte anhand der [Fokus-Maps](docs/TV_FOCUS_MAPS.md) am Gerät abnehmen.

## Wiedergabe

- [ ] Tizen 9 im regulären Betrieb prüfen: Direktstart und HLS an derselben Position messen und Pufferpausen mit dem Verkehr zum Jellyfin-PC abgleichen. Anleitung und Befund im [Player-Testplan](docs/TIZEN_9_PLAYER.md).

- [ ] Geräteprofil mit repräsentativen Medien prüfen. MKV, HEVC und AC3 sind noch keine freigegebenen Fähigkeiten.
- [ ] Spurwechsel bei pausierter Wiedergabe und Wiederherstellung der Pause verbessern.
- [ ] Externe Textuntertitel während Transcoding und Bilduntertitel untersuchen.
- [ ] Wiederholung fehlgeschlagener Fortschrittsmeldungen und Offline-Verhalten entwickeln.
- [ ] Serien bei Bedarf abnehmen. Bis dahin bleibt `enableSeries` aus.

## Konten und Betrieb

- [ ] Passwort-Fallback und sichere Tokenablage auf Tizen prüfen.
- [ ] Profilbilder anbinden und gespeicherte Profile gezielt entfernen können.
- [ ] Ein-Klick-Update auf dem zweiten Tizen-2.4-TV an einem späteren Termin prüfen; dieser bleibt auf Nutzerwunsch auf 0.1.53. Erster TV: 0.1.53 → 0.1.54 ist technisch und durch Nutzer bestätigt, inzwischen 0.1.55 direkt installiert. Neue Update-Anzeige bei einem Folgeupdate aus 0.1.55 heraus am Gerät abnehmen. Profilerhalt, Standby und Windows-Neustart separat prüfen. Tizen 9 separat koppeln und prüfen. [TV-Updates](docs/TV_UPDATES.md).
- [ ] Plattformunabhängige Geräteprofile und mobile Oberfläche vorbereiten.

## Clips, Fernzugriff und Serverumzug

- [ ] Clipquote, Speicherfehler, Löschung und authentifizierten mobilen Download umsetzen.
- [ ] Clipgrenzen und Ton mit echten Dateien prüfen.
- [ ] Relay für getrennte HTTPS-Adressen, Hostprüfung und QR-Ziele abnehmen.
- [ ] Heimserver und privaten Mobilfunkzugriff bei vorhandener Zielhardware einrichten. Die Vorlagen sind vorbereitet.
- [ ] Sicherung und Migration mit geänderten Medienpfaden und IDs testen.
