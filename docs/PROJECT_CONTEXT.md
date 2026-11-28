# Projektkontext

Einstieg für Coding-Agenten und Mitwirkende. Produktziele stehen in [ZIELBILD.md](ZIELBILD.md), offene Arbeit in [TASKS.md](../TASKS.md). Build- und Gerätebelege stehen in [TIZEN_BUILD.md](TIZEN_BUILD.md).

## Produkt und Plattform

Smairys Mediathek ist eine private Familienmediathek auf Jellyfin. Der vorhandene PC bleibt der aktuelle Server. Ein eigener Heimserver und Fernzugriff sind Zukunftsoptionen. Serien sind intern vorbereitet und standardmäßig im UI verborgen.

Zielgerät ist Samsung UE65KU6099, Tizen 2.4 und WebKit r152340. Laufzeitcode bleibt ES5. HTML/CSS und feste 1920×1080-Oberfläche ohne Framework, Bundler oder externe Laufzeit-CDNs. Fernbedienung, sichtbarer Fokus und Lesbarkeit haben Vorrang. Private Geräteadressen und Signierdaten bleiben außerhalb des Repositorys.

## Aktueller Freigabestand

Der Zweig `tizen-9` enthält den eigenständigen Player-Teststand für Samsung Neo QLED mit Tizen 9.0. Er verwendet denselben Paketnamen für datenerhaltende Updates am Zielgerät. Die älteren TV-Testpakete werden im bisherigen Zweig gepflegt. [Player-Testplan](TIZEN_9_PLAYER.md)

- Öffentlicher Quellstand: 0.1.55. Der erste Tizen-2.4-TV meldet 0.1.55 nach direkter Apps2Samsung-Installation. Beide XML-Signaturen und 31 Laufzeitdateien des Pakets wurden geprüft. Die neue zentrale Update-Anzeige ist lokal getestet; sie erscheint bei einem späteren Update von dieser Version aus.
- Der echte Ein-Klick-Pfad 0.1.53 → 0.1.54 ist auf dem ersten TV durch den abgeschlossenen Dienstauftrag, die Versionsmeldung der neu gestarteten App und den Nutzer bestätigt. Der zweite TV bleibt auf dem Kopplungsstand 0.1.53; weitere Updates sind auf Nutzerwunsch vertagt. Die aktuelle Freigabe 0.1.55 gilt ausschließlich für den ersten TV.
- Der Windows-Dienst ist für die Benutzeranmeldung eingerichtet. Eine eng auf beide TVs begrenzte Firewall-Regel wurde eingerichtet. Ein Start vor Windows-Anmeldung und die Funktion nach einem PC-Neustart sind nicht abgenommen.
- Die Layoutkorrektur für dreizeilige Filmtitel ist seit 0.1.52 auf beiden TVs installiert. Sichtprüfung am Gerät steht aus. Version 0.1.53 enthält dieselbe Oberfläche mit zusätzlicher Update-Kopplung.
- Der vollständige lokale Testlauf bestand mit 199 Tests ohne Auslassungen; danach wurden die drei Update-UI-Tests erneut ausgeführt. Details und historische Installationen stehen ausschließlich in [TIZEN_BUILD.md](TIZEN_BUILD.md). Ältere Hinweise auf offene Installationen werden durch den hier genannten Gerätestand ersetzt.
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
