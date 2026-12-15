# Private TV-Updates

Smairys fragt einen separaten Windows-Dienst nach freigegebenen App-Versionen. Der Dienst nutzt die vorhandene Apps2Samsung-CLI und das Signaturprofil des Zielgeräts. Jellyfin bleibt für Bibliothek und Wiedergabedaten zuständig. Die TV-Versionsprüfung benötigt keine Jellyfin-Sitzung.

Der Ein-Klick-Dienst veröffentlicht derzeit das neutrale Legacy-Paket. Installiere den Tizen-9-Build mit seinem eigenen Profil gezielt per Apps2Samsung. Für zwei verschiedene Pakete mit derselben Version braucht der Dienst getrennte Freigabemanifeste. Die Einrichtung dafür steht aus. [Buildprofile](TIZEN_BUILD.md)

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
         "identityMode": "sdb",
         "duid": "<von Apps2Samsung ermittelte DUID>",
         "token": "<zufällige 64 Hex-Zeichen>",
         "signingDirectory": "<absoluter Pfad zum bestehenden privaten Signaturprofil>"
       }
     ]
   }
   ```

   Ein eigenes Token pro TV mit `node -p "require('node:crypto').randomBytes(32).toString('hex')"` erzeugen und privat verwahren. `identityMode: "sdb"` prüft die DUID über `tv <TV-IP> --json`; dieser Weg unterstützt die vorhandenen Tizen-2.4-TVs ohne erreichbaren Samsung-HTTP-Endpunkt. Alternativ prüft `identityMode: "http"` die zusätzliche Eigenschaft `tvIdentity` gegen `device.id` von `http://<TV-IP>:8001/api/v2/`. Keiner der Wege akzeptiert allein eine IP-Adresse als Geräteidentität. Das vorhandene Signaturprofil muss bereits zum Gerät passen. Vorab `cert --data-dir <Signaturordner> --json` prüfen. Bei einem bestehenden Partner-Profil `partner: true` setzen. Meldet ein älterer Fernseher nach überprüfter Gerätezuordnung fälschlich einen Entwicklermodus-Hinweis, kann der Betreiber für genau diesen TV `allowDeveloperWarning: true` setzen. Der Installer nutzt dabei weiterhin die Geräte-, Paket- und Zertifikatsprüfung.
3. Für den ersten Geräte-Build eine private JSON-Datei mit `url` (Basisadresse des Update-Diensts), `id` und `token` erstellen. Beim [Web-Build](TIZEN_BUILD.md) den Pfad über `SMAIRYS_UPDATE_PAIRING` setzen. Pro Gerät einmalig das passende Paket mit der vorhandenen Autorensignatur installieren. Anschließend die Umgebungsvariable entfernen. Die App übernimmt die Kopplung in ihren lokalen Speicher. Alle Folgepakete werden mit neutralen Vorgaben gebaut und behalten die gespeicherte Kopplung. Bei Neuinstallation oder zurückgesetztem App-Speicher ist die Kopplung erneut nötig.
4. Den Dienst für den Probelauf mit `node updater/service.cjs .private/tv-updater.local.json` starten. `scripts/register-tv-updater.ps1 -Config .private/tv-updater.local.json` richtet ihn automatisch für die **Windows-Anmeldung** des Signaturprofil-Besitzers ein. Danach braucht es im Alltag keine offene Apps2Samsung-Oberfläche. Nach einem Windows-Neustart ohne Benutzeranmeldung startet diese Task-Variante erst beim Login. Mit `-RunBeforeLogon` lässt sich alternativ eine Aufgabe für den Windows-Start einrichten. Windows fragt dabei einmal lokal nach dem Windows-Kennwort des Kontos mit Zugriff auf das Signaturprofil. Den ersten Neustart in diesem Modus separat prüfen.

HTTP überträgt das gerätegebundene Token unverschlüsselt. Diese Einstellung nur im privaten, vertrauenswürdigen Heimnetz mit auf TV-Adressen begrenzter Firewall-Regel verwenden. Der Dienst unterstützt HTTPS mit `tls.cert` und `tls.key` als lokalen Dateipfaden. Zertifikat und Vertrauenskette müssen auf den Ziel-TVs geprüft sein. Der Dienst erwartet direkte Verbindungen von gekoppelten IPv4-Adressen und ist für den LAN-Betrieb vorgesehen.

## Freigabe

- Einen neutralen WGT-Build mit höherer Versionsnummer erstellen und prüfen. Danach `scripts/publish-tv-update.ps1 -Config <Datei> -Package <WGT> -Device pilot-tv` ausführen. Ohne `-Device` erscheint die Freigabe auf allen registrierten Geräten. Derselbe unveränderte Build lässt sich später für weitere TVs freigeben.
- Das Skript prüft App-ID, Version und neutrale Geräte-Vorgaben und legt das WGT nach SHA-256 ab. Erst danach wird das Freigabemanifest ersetzt. Die CLI signiert die private Installationskopie mit dem zum Ziel gehörenden Profil. Die CLI-Version bewusst festlegen und testen.
- `-Withdraw` nimmt das Update aus der Anzeige und stoppt Aufträge, deren Installationsschritt noch nicht begonnen hat. Für eine bereits installierte fehlerhafte Version ein Paket mit höherer Versionsnummer aus einem geprüften Stand bauen.
- Lokale Zustände und freigegebene Paketdateien liegen im privaten Arbeitsordner. Aufträge werden nach einem Dienstneustart abgeglichen. Der Dienst startet keinen alten Auftrag erneut. Einen ungeklärten Start meldet er als solchen. Fehler, die das Öffnen der App verhindern, werden am PC überprüft und gegebenenfalls über die vorhandene Apps2Samsung-Installation behoben.
- Auch nach einem unklaren CLI-Abbruch bleibt die Installationssperre fünf Minuten erhalten: Ein Kindprozess könnte noch laufen. Danach ist ein erneuter Versuch möglich. Authentisierte TV-Anfragen hinterlegen unter `presence/<Geräte-ID>.json` nur die gemeldete App-Version und den Empfangszeitpunkt. Tokens und Jellyfin-Sitzungen werden dort nicht gespeichert.

## Lokaler Betriebsstand

Am 22.11.2026 wurden der Autostart bei Windows-Anmeldung, zwei getrennte private Kopplungen und die auf diese TVs begrenzte Firewall-Freigabe eingerichtet. Der Dienst lauscht am konfigurierten LAN-Port. Die privaten Erstpakete 0.1.53 wurden auf beiden Tizen-2.4-Geräten installiert und gestartet. Auf dem ersten Gerät ist das echte Folgeupdate auf 0.1.54 bestätigt: Dienstauftrag done, Versionsmeldung der neu gestarteten App und Nutzerbestätigung der Rückkehr. Dieses Gerät wurde anschließend direkt auf 0.1.55 aktualisiert und hat diese Version gemeldet. Das zweite Gerät wurde am 23.11.2026 direkt auf 0.1.56 aktualisiert. Die Freigabe über den Update-Dienst bleibt auf den ersten TV begrenzt. Ein Windows-Neustart und ein Start ohne Benutzeranmeldung sind nicht abgenommen.

## Bedienung und Abnahme

Auf **Start** führt **Hoch** zum Profil, **Rechts** zum Download-Symbol. **OK** startet ein verfügbares Update. Ab Client 0.1.55 zeigt eine zentrale Anzeige die tatsächlichen Schritte Prüfen, Installieren und Starten. Aktivitätspunkte sind kein Prozentfortschritt. Wiederholtes OK startet keinen zweiten Auftrag. Bei einem bestätigten Fehler oder längerem Verbindungsverlust ist die Rückkehr zur Mediathek möglich; sie bricht einen eventuell weiterlaufenden PC-Installer nicht ab. Die App bestätigt die neue Versionsnummer beim nächsten Start, ohne einen weiteren Pflichtdialog. Die neue Darstellung ist in der Vorschau geprüft und auf dem ersten TV installiert; die Sichtprüfung während eines Folgeupdates aus 0.1.55 bleibt offen. Der technische Vorgängerablauf ist auf dem ersten Tizen-2.4-TV bestätigt. Profilerhalt, Windows-Neustart, WLAN-Ausfall und Standby sowie das zweite Gerät und Tizen 9 werden separat abgenommen.
