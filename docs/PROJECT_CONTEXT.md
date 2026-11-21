# Projektkontext

Einstieg für Coding-Agenten und Mitwirkende. Produktziele stehen in [ZIELBILD.md](ZIELBILD.md), offene Arbeit in [TASKS.md](../TASKS.md). Build- und Gerätebelege stehen in [TIZEN_BUILD.md](TIZEN_BUILD.md).

## Produkt und Plattform

Smairys Mediathek ist eine private Familienmediathek auf Jellyfin. Der vorhandene PC bleibt der aktuelle Server. Ein eigener Heimserver und Fernzugriff sind Zukunftsoptionen. Serien sind intern vorbereitet und standardmäßig im UI verborgen.

Zielgerät ist Samsung UE65KU6099, Tizen 2.4 und WebKit r152340. Laufzeitcode bleibt ES5. HTML/CSS und feste 1920×1080-Oberfläche ohne Framework, Bundler oder externe Laufzeit-CDNs. Fernbedienung, sichtbarer Fokus und Lesbarkeit haben Vorrang. Private Geräteadressen und Signierdaten bleiben außerhalb des Repositorys.

## Aktueller Freigabestand

- 0.1.52 korrigiert den Reihenabstand der Personenfilmografie entsprechend der tatsächlichen Kartenhöhe. Zwei dreizeilige Titel bestehen den Abstandstest in 1080p und im skalierten Vorschaufenster; insgesamt 14 relevante Tests bestanden. Tizen-Web-Build und beide gerätespezifisch signierten Pakete mit je 31 Laufzeitdateien abgeglichen, beide XML-Signaturen kryptografisch geprüft. Apps2Samsung bestätigte Installation und Start auf beiden Tizen-2.4-TVs. Sichtprüfung der korrigierten Abstände am Gerät steht aus.

- 0.1.51 entfernt den automatischen Schauspielertipp aus dem Begrüßungsbanner samt zusätzlichem Filmdetailabruf. Die angepassten Fokuswege und das Startbanner bestanden drei gezielte Tests. Das Paket wurde auf beiden Tizen-2.4-TVs installiert und gestartet. Beide XML-Signaturen und der Laufzeitinhalt wurden geprüft.

- 0.1.50 erweitert die Suche unter Filme um eine gleichzeitig geladene Schauspielerreihe. Der Bereich „Alle“ fragt Titel und Personen getrennt ab. Debounce, Abbruch, getrennte Fehlerzustände, Personenblättern und Rückkehr zum Suchtreffer sind in der Vorschau geprüft. Geräteinstallation offen.

- 0.1.49 ergänzt runde Zurück-Pfeile in Filmvorschau, Personenseite, Biografie und Player. Die Player-Zeitleiste steht unten rechts und wird mit Position und Dauer aus dem Adapter aktualisiert. Größere Besetzungsporträts, Filmrollen und der Filmzähler auf der Personenseite sind lokal umgesetzt. Auf dem zweiten Tizen-2.4-TV wurde 0.1.49 installiert und gestartet. Die Geräteabnahme steht aus. Der erste Tizen-2.4-TV wurde anschließend direkt auf 0.1.51 aktualisiert.

- 0.1.48 wurde auf dem zweiten Tizen-2.4-TV installiert und gestartet. Die neue Besetzungsleiste und Personenseite sind in der lokalen Vorschau geprüft. Die Geräteabnahme steht aus.

- 0.1.47 ergänzt einen privaten TV-Update-Dienst und ein Download-Symbol am Profil. Die Geräte-Kopplung und Paketfreigabe stehen in [TV_UPDATES.md](TV_UPDATES.md). Das neutrale Paket wurde auf dem ersten Tizen-2.4-TV installiert und gestartet. Der gekoppelte Ein-Klick-Update-Pfad und der Profilerhalt müssen am TV noch geprüft werden.

- Version 0.1.46 wurde auf dem ersten Tizen-2.4-TV gestartet. Sie ergänzt die Kino-Kacheln, Listenhinweise, das Intro und die Profilwahl. Sieben gezielte Tests für Start, Suche und Profile bestanden. Die Geräteprüfung aus Sitzabstand steht aus.

- Version 0.1.45 bestand im Wiederholungslauf 179 Tests ohne Auslassungen und wurde auf beiden Tizen-2.4-Geräten gestartet. Auf dem 75-Zoll-Neo-QLED ist 0.1.44 der letzte bestätigte Stand. Geräte- und Paketnachweise stehen im [Tizen-Leitfaden](TIZEN_BUILD.md), die offenen Prüfungen in [TASKS.md](../TASKS.md).
- Profilwechsel prüft die Zielsitzung vor dem Wechsel. Simulierte Tests prüfen erfolgreiche Wechsel, Serverausfall und ungültige Zielanmeldung.
- Direktwiedergabe und HLS verwenden denselben Such- und Bestätigungsablauf zum Fortsetzen. Fortschritt bleibt während eines ausstehenden Sprungs unterdrückt. HLS-Zeitbasis und Suchfähigkeit müssen mit echten Medien am TV verifiziert werden.
- Serverseitiger Tonwechsel versucht, die aktuelle Position nach dem Quellenwechsel wiederherzustellen. Simuliert geprüft, Geräteabnahme offen.
- Das konservative Geräteprofil bleibt auf MP4/H.264/AAC und 12 Mbit/s beschränkt. HLS verwendet Stereo. Weitere Codecs werden erst nach Medien- und Gerätetests freigegeben.

## Codekarte

| Bereich | Einstieg |
| --- | --- |
| UI, Fokus, Sitzungskoordination | app.js, index.html, styles.css |
| Texte und Auswahl | banner-texts.js, selectBanner in app.js |
| Jellyfin-Transport und Datenmodelle | jellyfin-http.js, jellyfin-client.js |
| Wiedergabezustände und Samsung-Adapter | playback.js, avplay-adapter.js |
| Connect-TV-Client | companion-tv.js |
| TV-Updates | updater-tv.js, updater/service.cjs, scripts/publish-tv-update.ps1 |
| LAN-Dienst und Handyoberfläche | companion/relay.cjs, companion/web |
| Clipauswahl und Schnitt | clip-selection.js, companion/clip-*.cjs |
| Build und Dateiliste | scripts/build-web.ps1, scripts/runtime-files.cjs |
| Prüfungen | package.json, tests, .github/workflows/checks.yml |

## Sitzungen und Daten

Jellyfin ist Quelle für Benutzer, Rechte, Medien und Wiedergabestatus. Token und Gerätekennung werden für gespeicherte Profile dauerhaft im localStorage abgelegt. Dieser Speicher ist nicht als verschlüsselt nachgewiesen. Ein Passwort-Fallback besteht bei Speicherfehlern noch. Abmelden entfernt das aktive Profil, andere gespeicherte Profile bleiben erhalten. HTTP im LAN ist unverschlüsselt. Medien-URLs enthalten Tokens, deshalb keine vollständigen URLs protokollieren.

Profile und Sammlungsverknüpfungen sind nach Serveradresse und Benutzer-ID getrennt. Der Wechsel einer Serveradresse ist keine automatische Datenmigration. Neue Jellyfin-IDs erfordern einen eigenen Umzugsablauf.

## Grenzen

- Fortschritt bei Netzwerkausfall hat keine dauerhafte Offline-Warteschlange.
- Externe Textuntertitel und Clips sind auf Direktwiedergabe beschränkt.
- Clipdateien liegen zentral und benutzergetrennt auf dem PC. Keine mobile Downloadoberfläche, keine Speicherquote. Details in [CLIPS.md](CLIPS.md).
- Clientseitige HTTPS-Connect-Adresse ist konfigurierbar. Relay-Hostprüfung und QR-Bilder sind noch nicht für beliebigen Proxybetrieb freigegeben.
- Serienfunktionen nur mit lokalem enableSeries=true für Entwicklung sichtbar.
- Heimserver-Compose wurde als Konfiguration validiert, nicht auf neuer Hardware gestartet.
- Vollständige Medien-, Fernbedienungs- und Wiederherstellungsabnahme bleibt Freigabetor.

## Arbeitsweise und Abnahme

Aktuelle Bedienwege stehen in den [Fokus-Maps](TV_FOCUS_MAPS.md), die offenen Prüfungen im [TV-Abnahmeplan](TV_UX_ABNAHME.md). Die [Designanleitung](../SKILL.md) trennt Hardwaregrenzen, Produktwünsche und veränderbare Gestaltung. Der [Ausgangsaudit](TV_UX_REVIEW.md) hält frühere Beobachtungen fest.

Die Darsteller-Rangliste zählt die verfügbaren Filme des angemeldeten Profils. Der Client lädt deren Besetzung seitenweise und hält die Rangliste bis zu fünf Minuten im Speicher. Bei fehlenden Filmzahlen bleibt die Personensuche nutzbar.

npm test prüft Basis und UI. Für vollständige Medienprüfungen SMAIRYS_TEST_FFMPEG und SMAIRYS_TEST_FFPROBE auf FFmpeg setzen. SMAIRYS_QR_PYTHON muss auf Python mit ReportLab zeigen. CI installiert diese Werkzeuge ebenfalls.

npm run check prüft ES5, Manifest und Dokumentlinks. npm run check:public prüft Git-Historie. node scripts/check-public-history.cjs --worktree prüft zusätzlich den vorgesehenen Arbeitsbaum. Kein automatischer Scanner ersetzt die Durchsicht neuer Dateien.

Tests und Build nacheinander ausführen, weil beide den Runtime-Ordner vorbereiten. Laufzeitdateien ausschließlich aus runtime-files.cjs paketieren. Signierdaten und private Servervorgaben gehören nur in lokale Testpakete.

Zusätzliche Anleitungen in [HOME_SERVER.md](HOME_SERVER.md), [SERVER_CONNECTIONS.md](SERVER_CONNECTIONS.md) und [PHONE_COMPANION.md](PHONE_COMPANION.md). Frühere Entscheidungen können durch diese aktuelle Übersicht ausdrücklich überholt sein.
