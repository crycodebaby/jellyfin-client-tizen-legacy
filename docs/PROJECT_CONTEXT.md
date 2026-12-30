# Projektkontext

Einstieg für Coding-Agenten und Mitwirkende. Produktziele stehen in [ZIELBILD.md](ZIELBILD.md), offene Arbeit in [TASKS.md](../TASKS.md). Build- und Gerätebelege stehen in [TIZEN_BUILD.md](TIZEN_BUILD.md).

## Produkt und Plattform

Smairys ist eine private Familienmediathek auf Jellyfin. Der Windows-PC ist der aktuelle Server. Der eigenständige [Web-Port](WEB_APP.md) ist lokal auf dem PC startbar. Privater Fernzugriff und die Abnahme auf iPhone/iPad stehen aus. Smairys Connect dient zur Anmeldung und Steuerung am TV. Serien bleiben standardmäßig verborgen.

Zielgerät ist Samsung UE65KU6099 mit Tizen 2.4 und WebKit r152340. TV-Laufzeit: ES5, feste 1920 × 1080 Designfläche, Wiedergabe über Samsung AVPlay. Keine CSS-Variablen, kein CSS Grid und keine ungeprüften Browser-APIs. Ohne Framework, Bundler oder externe Laufzeit-CDNs. Gestaltung für Pfeiltasten, OK und Zurück mit sichtbarem Fokus und aus Sitzabstand lesbarem Text. Desktop-Vorschau prüft Layout und Interaktion, Hardwaretests prüfen WebKit, Bildschirmtastatur und echte Medien. Private Adressen und Signierdaten bleiben außerhalb des Repositorys.

## Lokaler Stand der TV-Oberfläche

Tizen 2.4 und Tizen 9 verwenden ab 0.1.73 denselben ES5-Quellbaum. Für den Neo QLED aktiviert das Buildprofil `tizen9` die passenden AVPlay-Puffergrenzen, den Wiederanlauf und die Player-Ladeanzeige. Das Standardprofil `legacy` bleibt für Tizen 2.4. Beide Builds verwenden dieselbe horizontale Navigation auf der 1920 × 1080 großen Bühne. Fokuswege stehen in den [Fokus-Maps](TV_FOCUS_MAPS.md). [Buildprofile](TIZEN_BUILD.md) · [Neo-Player](TIZEN_9_PLAYER.md)

Die TV-Laufzeit hält Start, Filme und die zuletzt geöffnete Vorschau kurz im Speicher. Verborgene Poster werden später geladen. Der Wiedergabebericht fasst wartende Zwischenstände zusammen. Regeln, Quellstellen und Messgrenzen stehen in [TV-Performance und Datenfluss](TV_PERFORMANCE.md).

## Aktueller Freigabestand

- Das Quellmanifest steht seit dem Abgleich vom 30.12.2026 auf 0.1.79. Am 21.12. wurden Installation und Start dieser privaten Version auf dem ersten Legacy-TV und dem Neo belegt. Spulen und deutsche Untertitel sind auf dem ersten Legacy-TV bestätigt. Die entsprechende Neo-Prüfung bleibt offen. Beim zweiten Legacy-TV sind Installation und Start von 0.1.75 belegt. Es gab beim Abgleich keine neue Geräteabfrage. [Gerätehistorie](TIZEN_BUILD.md)
- Filmvorschläge haben einen eigenen HTTPS-Dienst mit SQLite. Die TV-Transporte wurden auf den Zielgeräten geprüft. Versand und Wiedergabe mit Familienprofilen bleiben eine eigene Abnahme. [Filmvorschläge](TV_FILMVORSCHLAEGE.md)
- Die Web-App ist lokal startbar. Ein aktuell laufender Dienst und privater Fernzugriff sind getrennt zu prüfen. [Web-App](WEB_APP.md)
- Direktwiedergabe und HLS verwenden denselben Ablauf zum Fortsetzen. HLS-Sprünge und Tonwechsel brauchen Prüfungen mit echten Medien. Das Legacy-Geräteprofil bleibt auf MP4/H.264/AAC mit 12 Mbit/s begrenzt.

## Codekarte

| Bereich | Einstieg |
| --- | --- |
| UI, Fokus, Sitzungskoordination | app.js, index.html, styles.css |
| Responsive Web-App und privater Web-Dienst | web/app.js, web/player.js, web/server.cjs |
| Texte und Auswahl | banner-texts.js, selectBanner in app.js |
| Jellyfin-Transport und Datenmodelle | jellyfin-http.js, jellyfin-client.js |
| Wiedergabezustände und Samsung-Adapter | playback.js, avplay-adapter.js |
| Connect-TV-Client | companion-tv.js |
| TV-Updates | updater-tv.js, updater/service.cjs, scripts/publish-tv-update.ps1 |
| LAN-Dienst und Handyoberfläche | companion/relay.cjs, companion/web |
| Clipauswahl, Aufträge und Schnitt | clip-selection.js, companion/clip-api.cjs, companion/clip-jellyfin.cjs, companion/clip-worker.cjs |
| Filmvorschläge und Posteingang | recommendations-tv.js, companion/recommendation-service.cjs, companion/recommendation-inbox.cjs |
| Build und Dateiliste | scripts/build-web.ps1, scripts/runtime-files.cjs |
| Prüfungen | package.json, tests, .github/workflows/checks.yml |

## Sitzungen und Daten

Jellyfin ist Quelle für Benutzer, Rechte, Medien und Wiedergabestatus. Token und Gerätekennung werden für gespeicherte Profile dauerhaft im localStorage abgelegt. Dieser Speicher ist nicht als verschlüsselt nachgewiesen. Die Verbindungseinstellung enthält Server und Benutzername. Beim Lesen älterer Einstellungen versucht die App, ein noch vorhandenes Passwortfeld zu entfernen. Ein Schreibfehler kann die Bereinigung verhindern. Abmelden entfernt das aktive Profil, andere gespeicherte Profile bleiben erhalten. HTTP im LAN ist unverschlüsselt. Medien-URLs enthalten Tokens, deshalb keine vollständigen URLs protokollieren.

Profile und Sammlungsverknüpfungen sind nach Serveradresse und Benutzer-ID getrennt. Der Wechsel einer Serveradresse ist keine automatische Datenmigration. Neue Jellyfin-IDs erfordern einen eigenen Umzugsablauf.

## Grenzen

- Fortschritt bei Netzwerkausfall hat keine dauerhafte Offline-Warteschlange.
- Externe Textuntertitel sind bei Direktwiedergabe und für HLS mit vollständiger Zeitachse vorgesehen. Andere HLS-Zeitachsen bleiben gesperrt. Die Clipauswahl ist auf Direktwiedergabe beschränkt.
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
