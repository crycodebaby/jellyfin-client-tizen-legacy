# Private TV-Updates

Smairys fragt einen separaten Windows-Dienst nach freigegebenen App-Versionen. Der Dienst nutzt die vorhandene Apps2Samsung-CLI und das Signaturprofil des Zielgeräts. Jellyfin bleibt für Bibliothek und Wiedergabedaten zuständig. Die TV-Versionsprüfung benötigt keine Jellyfin-Sitzung.

## Einmalige Einrichtung

1. Eine feste Zuordnung der lokalen IPv4-Adressen im Router einrichten. Der Update-Dienst bindet an die private LAN-Adresse des PCs. Nur die gekoppelten TVs benötigen Zugriff auf seinen Port. Entwicklermodus und Host-PC-Adresse wie bei bisherigen WGT-Installationen einrichten.
2. Update-Konfiguration ausschließlich in einem privaten Ordner speichern, etwa `.private/tv-updater.local.json`. Beispiel mit Platzhaltern:

   ```json
   {
     "bind": "<LAN-IPv4 des PCs>",
     "port": 8790,
     "allowHttp": true,
     "directory": "<absoluter privater Arbeitsordner>",
     "cli": "<absoluter Pfad zur geprüften Apps2Samsung-CLI>",
     "devices": [
       {
         "id": "pilot-tv",
         "address": "<LAN-IPv4 des TVs>",
         "tvIdentity": "<device.id aus der TV-Geräteinfo>",
         "duid": "<von Apps2Samsung ermittelte DUID>",
         "token": "<zufällige 64 Hex-Zeichen>",
         "signingDirectory": "<absoluter Pfad zum bestehenden privaten Signaturprofil>"
       }
     ]
   }
   ```

   Ein eigenes Token pro TV mit `node -p "require('node:crypto').randomBytes(32).toString('hex')"` erzeugen und privat verwahren. Der Samsung-Endpunkt `http://<TV-IP>:8001/api/v2/` liefert `device.id`. Die CLI liefert die DUID über `tv <TV-IP> --json`. Beide Werte dienen unterschiedlichen Prüfungen. Beim manuellen Test von 0.1.47 auf dem ersten Tizen-2.4-Gerät war der Samsung-HTTP-Endpunkt nicht erreichbar, die Apps2Samsung-Abfrage lieferte die DUID über die Entwicklerverbindung. Vor der Einrichtung dieses TV den Update-Dienst auf diese Geräteprüfung umstellen. Das vorhandene Signaturprofil muss bereits zum Gerät passen. Vorab `cert --data-dir <Signaturordner> --json` prüfen. Bei einem bestehenden Partner-Profil `partner: true` setzen. Meldet ein älterer Fernseher nach überprüfter Gerätezuordnung fälschlich einen Entwicklermodus-Hinweis, kann der Betreiber für genau diesen TV `allowDeveloperWarning: true` setzen. Der Installer nutzt dabei weiterhin die Geräte-, Paket- und Zertifikatsprüfung.
3. Für den ersten Geräte-Build eine private JSON-Datei mit `url` (Basisadresse des Update-Diensts), `id` und `token` erstellen. Beim [Web-Build](TIZEN_BUILD.md) den Pfad über `SMAIRYS_UPDATE_PAIRING` setzen. Pro Gerät einmalig das passende Paket mit der vorhandenen Autorensignatur installieren. Anschließend die Umgebungsvariable entfernen. Die App übernimmt die Kopplung in ihren lokalen Speicher. Alle Folgepakete werden mit neutralen Vorgaben gebaut und behalten die gespeicherte Kopplung. Bei Neuinstallation oder zurückgesetztem App-Speicher ist die Kopplung erneut nötig.
4. Den Dienst für den Probelauf mit `node updater/service.cjs .private/tv-updater.local.json` starten. `scripts/register-tv-updater.ps1 -Config .private/tv-updater.local.json` richtet ihn automatisch für die **Windows-Anmeldung** des Signaturprofil-Besitzers ein. Danach braucht es im Alltag keine offene Apps2Samsung-Oberfläche. Nach einem Windows-Neustart ohne Benutzeranmeldung startet diese Task-Variante erst beim Login. Mit `-RunBeforeLogon` lässt sich alternativ eine Aufgabe für den Windows-Start einrichten. Windows fragt dabei einmal lokal nach dem Windows-Kennwort des Kontos mit Zugriff auf das Signaturprofil. Den ersten Neustart in diesem Modus separat prüfen.

HTTP überträgt das gerätegebundene Token unverschlüsselt. Diese Einstellung nur im privaten, vertrauenswürdigen Heimnetz mit auf TV-Adressen begrenzter Firewall-Regel verwenden. Der Dienst unterstützt HTTPS mit `tls.cert` und `tls.key` als lokalen Dateipfaden. Zertifikat und Vertrauenskette müssen auf den Ziel-TVs geprüft sein. Der Dienst erwartet direkte Verbindungen von gekoppelten IPv4-Adressen und ist für den LAN-Betrieb vorgesehen.

## Freigabe

- Einen neutralen WGT-Build mit höherer Versionsnummer erstellen und prüfen. Danach `scripts/publish-tv-update.ps1 -Config <Datei> -Package <WGT> -Device pilot-tv` ausführen. Ohne `-Device` erscheint die Freigabe auf allen registrierten Geräten. Derselbe unveränderte Build lässt sich später für weitere TVs freigeben.
- Das Skript prüft App-ID, Version und neutrale Geräte-Vorgaben und legt das WGT nach SHA-256 ab. Erst danach wird das Freigabemanifest ersetzt. Die CLI signiert die private Installationskopie mit dem zum Ziel gehörenden Profil. Die CLI-Version bewusst festlegen und testen.
- `-Withdraw` nimmt das Update aus der Anzeige und stoppt Aufträge, deren Installationsschritt noch nicht begonnen hat. Für eine bereits installierte fehlerhafte Version ein Paket mit höherer Versionsnummer aus einem geprüften Stand bauen.
- Lokale Zustände und freigegebene Paketdateien liegen im privaten Arbeitsordner. Aufträge werden nach einem Dienstneustart abgeglichen. Der Dienst startet keinen alten Auftrag erneut. Einen ungeklärten Start meldet er als solchen. Fehler, die das Öffnen der App verhindern, werden am PC überprüft und gegebenenfalls über die vorhandene Apps2Samsung-Installation behoben.

## Bedienung und Abnahme

Auf **Start** führt **Hoch** zum Profil, **Rechts** zum Download-Symbol. **OK** startet ein verfügbares Update. Die App bestätigt die neue Versionsnummer beim nächsten Start. Die Vorschau simuliert Tizen und den Installer. Im Windows-Test wurde das neutrale WGT freigegeben, auf weitere Geräte erweitert und zurückgezogen. Der Freigabeprozess hat ein synthetisch gekoppeltes Erstpaket abgewiesen. Der reale Pilot auf Tizen 2.4 und danach Tizen 9 muss noch belegen, dass Apps2Samsung die App wieder öffnet, die gespeicherten Profile erhalten bleiben und der Dienst nach Windows-Anmeldung verfügbar ist. Außerdem Zielgerät, WLAN-Ausfall und Standby prüfen, bevor alle TVs freigeschaltet werden.
