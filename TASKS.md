# Offene Projektaufgaben

Aktueller Stand in [PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md). Produktziele in [ZIELBILD.md](docs/ZIELBILD.md). Erledigte Versionsänderungen stehen im [Versionsverlauf](CHANGELOG.md).

Der [Entwurf für Familienprofile](docs/FAMILY_PROFILES.md) beschreibt den Connect-Einstieg, Profilbearbeitung und die freiwillig geteilte TV-Historie.

Der [Untertitel-Pilot](docs/TV_FORCED_SUBTITLES.md) beschreibt deutsche Forced-Untertitel, die lokale Erstellung und die Abnahme auf beiden TV-Generationen.

## Nächste Geräteabnahme

- [ ] Beim zweiten Legacy-TV die tatsächlich installierte Version vor einem Update separat abfragen. Die ältere Startbestätigung ersetzt keine aktuelle Versionsmeldung.
- [ ] Die Teilabnahme von Spulen und deutschen Untertiteln auf dem ersten Legacy-TV auf dem Neo nachholen. Nach Sprüngen und beim Fortsetzen die Synchronität mit Direktwiedergabe und geeignetem HLS prüfen.

- [ ] Auf Tizen 2.4 und 9 jeweils Fortsetzen, Neuversuch, „Von Anfang an“ und den Wechsel während eines laufenden Sprungs mit echten Filmen prüfen. Den Schlussbericht bei einer kurzen Netzunterbrechung kontrollieren.
- [ ] Avatar-Mikroanimationen in Profilwahl und Filmvorschlägen bei Voll, Reduziert und Aus auf beiden Tizen-Zielen prüfen.

- [ ] Die offenen Geräteprüfungen für den gemeinsamen Player auf dem jeweils installierten Stand fortsetzen. Zuletzt belegt sind 0.1.79 auf dem ersten Legacy-TV und dem Neo sowie 0.1.75 auf dem zweiten Legacy-TV. Vor dem Test die tatsächliche Version prüfen. HUD, schnelles Spulen und Fokus zum sichtbaren Zurückpfeil prüfen. Auf Tizen 9 zusätzlich wiederholte Sprünge, HLS-Neuversuch und Rückkehr zum Fortsetzpunkt prüfen. [Buildprofile](docs/TIZEN_BUILD.md) · [Neo-Player](docs/TIZEN_9_PLAYER.md)
- [x] Fokusrahmen, Scroll-Pfeile, Listenende und gefühltes Tempo auf dem ersten Tizen-2.4-TV mit 0.1.67 bestätigen. Die gemeldete Wartezeit auf die Besetzung wird separat geprüft.
- [x] 0.1.68 auf dem ersten Tizen-2.4-TV durch den Nutzer abnehmen lassen.
- [ ] Wiederaufnahme nach gezielt ausgelöstem WLAN-Aussetzer und die übrigen Geräte aus Sitzabstand prüfen. Suchfeld/TV-Tastatur, Profil mit Update, lange Namen und echte Poster kontrollieren.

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

- [ ] Installierten Filmvorschlag-Pilot auf beiden Tizen-Zielen mit echten Profilen abnehmen. Versand, Anzeige nach Neustart sowie bestätigten Playerstart prüfen. [Entwurf zu Popup, Zustellung und Prüffällen](docs/TV_FILMVORSCHLAEGE.md).

- [ ] „Gerade läuft“ mit freiwilliger Wiedergabefreigabe als TV-Pilot umsetzen und abnehmen. Gestaltung, Grenzen und Prüffälle stehen im [Entwurf zur Wiedergabeaktivität](docs/TV_LIVE_ACTIVITY.md).

- [ ] Neue Personenseite mit Lebensdaten, Biografievorschau und Filmografie auf Tizen aus Sitzabstand abnehmen. Die Vorschau prüft 1080p, ein kleineres PC-Fenster und den Fokus aus Film und Suche.
- [ ] Ladefokus bei verzögerter Antwort außerhalb der Filmübersicht und des Genredialogs prüfen, insbesondere in Sammlungen.
- [ ] Offene Gestaltungspunkte anhand der [Fokus-Maps](docs/TV_FOCUS_MAPS.md) am Gerät abnehmen.

## Wiedergabe

- [ ] Filmreihen nach inkonsistenten Jellyfin-Seiten wiederherstellen, den Fokus halten und eine erreichbare Wiederholung anbieten.
- [ ] Einen begrenzten, neustartfesten Diagnosepuffer für Player- und Navigationsfehler entwickeln.

- [ ] Tizen-2.4-Datenpfad mit kaltem und warmem Cache am TV messen. Tastendruck bis Rahmen, erstes Poster, erstes Videobild, Pufferpausen und Stoppmeldung getrennt erfassen. [TV-Performance und Datenfluss](docs/TV_PERFORMANCE.md).

- [ ] Geräteprofil mit repräsentativen Medien prüfen. MKV, HEVC und AC3 sind noch keine freigegebenen Fähigkeiten.
- [ ] Spurwechsel bei pausierter Wiedergabe und Wiederherstellung der Pause verbessern.
- [ ] Externe Textuntertitel während Transcoding und Bilduntertitel untersuchen.
- [x] Kurzzeitige Fehler beim Senden von Fortschritt und Stopp begrenzt wiederholen. Browser-Tests decken Wiederholung, neuere Positionen und Profilwechsel ab. [TV-Performance](docs/TV_PERFORMANCE.md).
- [ ] Wiederaufnahme nach echtem WLAN-Aussetzer und nach längerem Ausfall am Gerät prüfen. Eine dauerhafte Offline-Warteschlange steht aus.
- [ ] Serien bei Bedarf abnehmen. Bis dahin bleibt `enableSeries` aus.

## Konten und Betrieb

- [ ] Auf beiden Profilen die Migration alter Passwortfelder, fehlgeschlagene Speicherzugriffe und die Tokenablage prüfen. Nach einem Neustart kontrollieren, welche Anmeldung erhalten blieb.
- [ ] Namentliches Abmelden und Profilauswahl danach am Tizen-Gerät abnehmen. QR-Fallback bei einem nicht erreichbaren Connect-Dienst prüfen.
- [ ] Registrierten Connect-Autostart nach Windows-Neustart prüfen. Erneuten QR-Versuch und Ablauf auf dem ersten Tizen-2.4-TV mit Handy abnehmen. [Handy-Verbindung](docs/PHONE_COMPANION.md).
- [ ] Jellyfin läuft im interaktiven Windows-Konto. Im Wartungsfenster eine echte Sicherung getrennt wiederherstellen, den automatischen Start von Jellyfin und Smairys einrichten und vor der Windows-Anmeldung abnehmen. [Heimserver](docs/HOME_SERVER.md).
- [ ] Profilbilder anbinden.
- [ ] Ein-Klick-Update auf dem zweiten Tizen-2.4-TV bei einem Folgeupdate prüfen. 0.1.56 wurde dort direkt installiert. Auf dem ersten TV ist 0.1.53 → 0.1.54 bestätigt und 0.1.55 direkt installiert. Neue Update-Anzeige, Profilerhalt, Standby und Windows-Neustart prüfen. Tizen 9 separat koppeln und prüfen. [TV-Updates](docs/TV_UPDATES.md).
- [x] Responsiven Web-Port mit eigenem Jellyfin-Geräteprofil, Anmeldung, Filmstartseite, Suche, Detailansichten und Wiedergabe bereitstellen. [Web-App](docs/WEB_APP.md).
- [ ] Web-App privat über HTTPS erreichbar machen. Installierte PWA und echte Wiedergabe auf iPhone/iPad abnehmen. [Web-App](docs/WEB_APP.md).

## Clips, Fernzugriff und Serverumzug

- [ ] Clipquote, Speicherfehler, Löschung und authentifizierten mobilen Download umsetzen.
- [ ] Clipgrenzen und Ton mit echten Dateien prüfen.
- [ ] Relay für getrennte HTTPS-Adressen, Hostprüfung und QR-Ziele abnehmen.
- [ ] Heimserver und privaten Mobilfunkzugriff bei vorhandener Zielhardware einrichten. Die Vorlagen sind vorbereitet.
- [ ] Sicherung und Migration mit geänderten Medienpfaden und IDs testen.
