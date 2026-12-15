# Smairys Web-App

## Lokal starten

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm run web
```

Auf dem Server-PC im Browser `http://127.0.0.1:8085/` öffnen und mit dem vorhandenen Jellyfin-Benutzer anmelden. Der Dienst lauscht nur auf Loopback. Standardmäßig verbindet er sich mit dem Jellyfin-Dienst desselben PCs. Beim Serverumzug `SMAIRYS_JELLYFIN_URL` für den Prozess konfigurieren. Der feste Endpunkt wird beim Start validiert. Der Browser kann keine andere Gegenstelle für den Proxy auswählen.

## Privat auf iPad und iPhone öffnen

Bei verbundenem Tailscale und aktivierten HTTPS-Zertifikaten den Web-Dienst auf dem PC mit Tailscale Serve im privaten Tailnet verfügbar machen. Vor dem Einrichten `tailscale serve status` prüfen, damit eine bestehende Freigabe erhalten bleibt.

```powershell
tailscale serve --bg 8085
```

Die dabei ausgegebene HTTPS-Adresse in Safari mit verbundenem Tailscale öffnen. Über „Teilen“ und „Zum Home-Bildschirm“ lässt sich Smairys als Web-App öffnen. Jellyfin und der Web-Dienst müssen während der Nutzung laufen.

- [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve)
- [Web-App zum Home-Bildschirm hinzufügen](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios)

## Funktionsumfang und Betrieb

- Startseite mit Weiterschauen, ungesehenen Klassikern bis einschließlich 2007, zuletzt hinzugefügten und zuletzt gesehenen Filmen. Filme und Schauspieler sind gemeinsam suchbar. Details führen zur Besetzung, Filmografie, Merkliste und Wiedergabe.
- Jellyfin-Transport und Datenmodelle liegen weiterhin in den gemeinsamen Dateien. Das Browser-Geräteprofil verwendet HTML-Video, MP4 mit H.264/AAC sowie natives HLS auf Apple-Geräten und HLS.js auf unterstützten Desktop-Browsern. TV-Pakete enthalten keine Web-Oberfläche und keine HLS.js-Abhängigkeit.
- Der Proxy leitet die verwendeten Routen einschließlich Video-Bytebereichen an einen fest eingestellten Jellyfin-Server weiter. Browser-Sitzungen überleben ein Neuladen im selben Tab. Passwörter werden nicht in der App gespeichert. Der Service Worker speichert nur die statische Offline-Seite. Filmdateien, Filmdaten und Sitzungsschlüssel werden nicht für Offline-Nutzung zwischengespeichert.
- Sammlungen, Clips, Smairys Connect und Serien sind keine Web-Funktionen dieses Meilensteins. Die Wiedergabeposition wird regelmäßig, beim Pausieren und beim Verlassen des Players gemeldet. Bei erzwungenem Schließen des Browsers kann die letzte Meldung ausfallen.

## Prüfen

`npm run test:web` startet isolierte Browserprüfungen mit synthetischen Jellyfin-Daten und prüft Authentifizierung, Mobilansichten, Suche, Rücknavigation und die Medienweiterleitung. Mit `SMAIRYS_TEST_FFMPEG` auf einer verfügbaren FFmpeg-Installation erzeugen die Medientests ihre eigenen kurzen Dateien. iPhone und iPad müssen mit dem echten Safari, als installierte Web-App und mit repräsentativen Medien geprüft werden.
