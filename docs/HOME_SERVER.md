# Heimserver und privater Fernzugriff

Stand 4. Dezember 2026. Der Windows-PC bleibt der aktuelle Server. Connect und der TV-Updater laufen dort als Aufgaben bei Benutzeranmeldung. Jellyfin und die Tray-App liefen in der interaktiven Benutzersitzung. Es wurde kein Jellyfin-Systemdienst gefunden. Die Umstellung und der Neustart ohne Anmeldung stehen aus. Für Linux ist die Compose-Konfiguration geprüft. Eine Inbetriebnahme auf Zielhardware steht aus.

## Windows-Server ohne Anmeldung

1. Ein Wartungsfenster einplanen und zuerst die Jellyfin-Version, die aktuellen Daten- und Konfigurationspfade und den Starttyp aufnehmen. In einer administrativen PowerShell können `Get-Service -Name '*Jellyfin*' -ErrorAction SilentlyContinue` und `Get-Process -Name jellyfin,jellyfintray -ErrorAction SilentlyContinue` bei der Zuordnung helfen. Die Pfade selbst in Jellyfin und in der bestehenden Installation prüfen.
2. Bei vorhandener Dienstinstallation den Starttyp des ermittelten Diensts prüfen und bei Bedarf mit `Set-Service -Name '<ermittelter Dienstname>' -StartupType Automatic` einstellen. Bei Tray-Installation Jellyfin vollständig beenden, den Tray-Autostart deaktivieren und offline sichern. Mit einem passenden offiziellen Installer den Dienst einrichten. Für den ersten Test dieselbe Jellyfin-Version und eine geprüfte Kopie der Daten verwenden. Den tatsächlich verwendeten Datenpfad in der Installationskonfiguration prüfen. Das Dienstkonto braucht Schreibrechte für Daten und Cache sowie Leserechte für alle Medien. Anmeldelaufwerke sind in einer Dienstsitzung unter Umständen nicht verfügbar. Lokale Pfade oder UNC-Pfade mit ausdrücklichen Berechtigungen für das Dienstkonto verwenden. Vor dem Start prüfen, dass nur eine Jellyfin-Instanz auf die Datenbank zugreift. Für eine Rückkehr den Dienst zuerst stoppen und dann zur Tray-Installation mit dem Originaldatenbestand zurückkehren. [Windows-Installation](https://jellyfin.org/docs/general/installation/windows/), [Jellyfin-Konfigurationspfade](https://jellyfin.org/docs/general/administration/configuration/).
3. Die LAN-Adresse des PCs im Router reservieren. Aus dem Projektordner in einer Windows PowerShell unter dem vorgesehenen Konto arbeiten. Falls die lokale Skriptausführung deaktiviert ist, öffnet `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned` eine Sitzung für lokale Skripte. Das Konto braucht Zugriff auf Node.js, Python mit ReportLab, Projektdateien, Clip-Pfade, private Update-Konfiguration und Apps2Samsung. Das Windows-Kennwort beim lokalen Dialog eingeben. Die Aufgaben laufen mit eingeschränkten Rechten. Nach einer Änderung des Windows-Kennworts die Aufgaben erneut registrieren.
4. Die bisher laufenden Aufgaben oder manuellen Prozesse im Wartungsfenster beenden. Bei manuell gestarteten Prozessen den Prozess vor dem Stoppen eindeutig zuordnen. Die Befehle mit den vorhandenen privaten Pfaden ausführen. Die ersten beiden Namen bleiben beim Wechsel von Anmeldung auf Systemstart gleich.

   ```powershell
   .\scripts\register-phone-companion.ps1 -ServerAddress 'http://<LAN-IP>:8096' -Python '<Pfad zu Python>' -RunBeforeLogon
   .\scripts\register-tv-updater.ps1 -Config '.private/tv-updater.local.json' -RunBeforeLogon
   npm ci --ignore-scripts --no-audit --no-fund
   .\scripts\register-web-app.ps1
   Start-ScheduledTask -TaskName 'Smairys Connect'
   Start-ScheduledTask -TaskName 'Smairys Web'
   ```

   Der Updater startet und prüft seinen Port bereits bei der Registrierung. Die Web-App bindet an Loopback auf Port 8085. Für einen anderen lokalen Jellyfin-Endpunkt kann bei der Registrierung `-JellyfinAddress` gesetzt werden. Connect und der Updater benötigen die LAN-Adresse beim Start. Windows versucht nach einem Fehler bis zu fünf Neustarts im Minutenabstand. Connect und Web schreiben nach `.build/connect-task.log` und `.build/web-task.log`.

5. Vor dem Neustart Jellyfin am öffentlichen Informationsendpunkt `/System/Info/Public`, Connect an `/health` auf Port 8787, Web über `http://127.0.0.1:8085/` einschließlich `/jellyfin/System/Info/Public` und den Updater über die Versionsabfrage eines gekoppelten TVs prüfen. In der Aufgabenplanung müssen die drei Smairys-Aufgaben den Trigger **Beim Start** haben. Startzeit und Rückgabecode mit `Get-ScheduledTaskInfo` kontrollieren.
6. Den PC neu starten und am Anmeldebildschirm lassen. Von einem zweiten Gerät Jellyfin, Connect und den TV-Updater erneut prüfen. Für Web den privaten Tailnet-Zugang verwenden, falls eingerichtet. Sonst beim späteren Login anhand der Startzeit der Aufgabe prüfen, ob Web bereits vor der Anmeldung lief, und den lokalen Endpunkt testen. Jellyfin-Anmeldung und eine kurze Wiedergabe mit zwei getrennten Konten im Anschluss abnehmen. Für die Rückkehr zum Start bei Anmeldung Connect und Updater ohne `-RunBeforeLogon` erneut registrieren. Den Web-Autostart in der Aufgabenplanung deaktivieren.

## Linux-Zielsystem

Linux mit Docker Compose und Jellyfin. System, Konfiguration und Cache liegen auf SSD. Filme liegen auf fest eingebundenen Datenträgern. Die Compose-Datei unter deploy/home-server verwendet getrennte Verzeichnisse und nur lesenden Medienzugriff. Fehlende Verzeichnisse werden nicht automatisch angelegt. Bei separaten Datenträgern muss der Betreiber vor dem Start zusätzlich den tatsächlichen Mount prüfen. Ein vorhandener leerer Mountpunkt beweist keinen eingebundenen Datenträger.

1. Linux mit systemd sowie Docker mit Compose-Plugin installieren. Datenträgerzustand und Sicherung prüfen.
2. Filme über einen stabilen Mountpunkt wie `/srv/media` einbinden. In `/etc/fstab` die Datenträgerkennung verwenden. Für weitere Platten separate read-only Bind-Mounts ergänzen.
3. Konfigurations- und Cacheverzeichnisse anlegen und dem gewählten Dienstbenutzer zugänglich machen.
4. `deploy/home-server/.env.example` nach `.env` kopieren. Passenden Benutzer, Pfade und eine ausdrücklich geprüfte Image-Version oder einen Digest eintragen. Im Verzeichnis der Compose-Datei mit `docker compose config --quiet` prüfen und vor dem ersten Systemstart mit `docker compose pull jellyfin` das Image laden.
5. Die Vorlage [smairys-jellyfin.service](../deploy/home-server/smairys-jellyfin.service) auf die tatsächlichen Pfade, das korrekte Mount-Unit und den Docker-Pfad anpassen. Den Namen einer Mount-Unit liefert beispielsweise `systemd-escape --path --suffix=mount /srv/media`. Für jeden separaten Datenträger `RequiresMountsFor`, `BindsTo`, `After` und `AssertPathIsMountPoint` anpassen. Wenn sich der Medienordner unterhalb des Mountpunkts befindet, muss die Mountprüfung auf den Mountpunkt zeigen. Vorlage und Compose-Dateien gehören auf den Zielserver in einen nur durch Administratoren schreibbaren Pfad.
6. Die angepasste Datei mit `systemd-analyze verify` prüfen, als `/etc/systemd/system/smairys-jellyfin.service` installieren und nach `sudo systemctl daemon-reload` mit `sudo systemctl enable --now smairys-jellyfin` starten. systemd steuert den Start erst bei verfügbaren Mounts. Die Compose-Richtlinie `on-failure` erlaubt Wiederanläufe nach Prozessfehlern. Auf einem bereits verwendeten Zielserver muss die Compose-Vorlage einmal angewendet werden, damit ein älterer Container seine bisherige Richtlinie `unless-stopped` ablegt. [Docker-Neustartrichtlinien](https://docs.docker.com/engine/containers/start-containers-automatically/), [systemd-Mountabhängigkeiten](https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html#RequiresMountsFor=).
7. `findmnt /srv/media`, `systemctl status smairys-jellyfin`, `journalctl -u smairys-jellyfin` und Jellyfins `/System/Info/Public` prüfen. Danach zwei Teststarts durchführen, einmal mit eingebundenem Datenträger und einmal ohne ihn. Der zweite Start muss bereits vor dem Containerstart fehlschlagen.
8. Quick Sync erst ergänzen, wenn `/dev/dri` und Rendergruppen auf dem Zielgerät geprüft sind. Die Vorlage enthält noch keine GPU-Freigabe.

Standardmäßig wird Jellyfin nur über Loopback veröffentlicht. Für den TV im Heimnetz die feste LAN-Adresse des Heimservers als JELLYFIN_BIND_IP wählen und die Erreichbarkeit aus dem Internet gesondert ausschließen. Docker-Portfreigaben und Routerkonfiguration gemeinsam prüfen.

Die Compose-Datei startet Jellyfin. Web und Connect können separat mit Node.js betrieben werden. Für Connect zusätzlich Python, ReportLab und die korrekten FFmpeg-, Medien- und Clip-Pfade vorsehen. Einen Umzug des TV-Updaters erst mit einer nachweislich funktionierenden Apps2Samsung-Installation und gültigen Signaturprofilen auf dem Zielsystem einplanen.

## Tailscale zuerst für Jellyfin

Tailscale auf dem neuen Server und den berechtigten Mobilgeräten anmelden. Zugriff auf die benötigten Dienste durch Tailnet-Regeln begrenzen. Auf dem Server kann tailscale serve --bg 8096 einen privaten HTTPS-Zugang bereitstellen. Servername und Zertifikat werden dabei im Tailnet eingerichtet. Dieser Schritt erfordert die Anmeldung des Besitzers und wurde hier noch nicht ausgeführt.

Mit Mobilfunk testen, während WLAN ausgeschaltet ist. Anmeldung, Bild, Ton, Spulen und Wiederaufnahme prüfen. Tailscale Serve ist für private Tailnet-Zugriffe gedacht. Die Veröffentlichung im öffentlichen Internet wäre ein gesonderter Umfang.

Connect bleibt vorerst ein LAN-Dienst mit Host- und Herkunftsprüfung. Die neue TV-Konfiguration erlaubt HTTPS-Adressen, beweist aber noch keinen funktionierenden Proxybetrieb des Relay. Fremde Hostnamen, Bilder, Quick-Connect-Freigaben und QR-Ziele müssen gemeinsam angepasst und geprüft werden.

## Windows-Sicherung und Wiederherstellung

Das PowerShell-7-Skript sichert Jellyfin-Daten, optional eine getrennte Jellyfin-Konfiguration, Clips und ausgewählte private Laufzeitdateien. Auch leere Ordner werden übernommen. Dateiinhalte werden mit SHA-256 geprüft. Für eine Wiederherstellungsprobe kopiert das Skript die geprüfte Sicherung in einen neuen Ordner. Die Übernahme in eine laufende Installation erfolgt separat.

1. Version, genaue Pfade, Dienstkonto sowie Medien- und Clip-Zuordnungen außerhalb des Repositorys erfassen. Wiedergabe beenden, Jellyfin einschließlich der Tray-App vollständig schließen, Connect für Clipdaten stoppen und laufende TV-Update-Aufträge abschließen. Alle weiteren Prozesse, die in Sicherungsquellen schreiben, vor dem Kopieren stoppen. Liegt die Jellyfin-Konfiguration bereits im Datenverzeichnis, ist ein zusätzlicher `-JellyfinConfig`-Pfad überflüssig.
2. Backup auf einen separaten Datenträger mit eingeschränktem Zugriff schreiben. Für `-ServiceState` einen gezielt zusammengestellten privaten Ordner verwenden, beispielsweise für Relay-Einstellungen, Update-Konfiguration, Freigabemanifest und benötigte WGT-Dateien. Signaturprofile und für Dienste nötige Schlüssel separat sicher verwahren. Ein vollständiger Medienbestand braucht eine eigene Sicherung. Cache bleibt ersetzbar. Das Skript kopiert alle Dateien der angegebenen Ordner und lehnt Verzeichnisverknüpfungen ab.

   ```powershell
   pwsh -NoProfile -File .\scripts\home-server-backup.ps1 -JellyfinData '<Jellyfin-Datenordner>' -Clips '<Clipordner>' -ServiceState '<ausgewählte Laufzeitdateien>' -Destination '<privater Sicherungsordner mit neuem datierten Namen>'
   pwsh -NoProfile -File .\scripts\home-server-backup.ps1 -RestoreFrom '<fertiger Sicherungsordner>' -Destination '<neuer privater Testordner>'
   ```

   Der Zielordner darf noch nicht existieren. Der übergeordnete Ordner muss bereits vorhanden sein. Fertige Sicherungen enthalten `payload` und `manifest.json`. Bei einem abgebrochenen Kopiervorgang kann ein Ordner namens `.smairys-incomplete-…` zurückbleiben. Der endgültige Zielname erscheint erst nach erfolgreicher Prüfung.
3. In einer separaten Wiederherstellungsumgebung Jellyfin in derselben Version installieren und die geprüften Daten aus `payload/jellyfin-data` sowie gegebenenfalls `payload/jellyfin-config` übernehmen. Passende Schreibrechte für das Dienstkonto setzen. Testdienst mit eigenen Ports und eigenen Datenverzeichnissen starten. Zwei Konten, Bibliothek, Verlauf, Fortsetzen sowie Clips bei vorhandener Pfadzuordnung prüfen. Nach bestandenem Test den Produktionswechsel im Wartungsfenster planen. Originalordner vor einer Übernahme zur Seite legen und bis zur erfolgreichen Abnahme behalten. [Jellyfin-Sicherung und Wiederherstellung](https://jellyfin.org/docs/general/administration/backup-and-restore/).

## Umzug auf Linux

Den alten Server bis zum bestandenen Umzugstest behalten. Geänderte Medienpfade brauchen eine separate Wiederherstellungsprobe für die Datenbank. Für jeden Windows-Medienpfad den neuen Containerpfad festlegen und auf einer separaten Kopie prüfen, ob Bibliothek, Benutzer, Wiedergabestand und Clipzuordnungen erhalten bleiben. Bei Neuinstallation können Benutzer- und Film-IDs wechseln. Lokale Sammlungsverknüpfungen und Clipzuordnungen dann ausdrücklich migrieren oder zurücksetzen. [Jellyfin-Migration](https://jellyfin.org/docs/general/administration/migrate/).

Für eine neue Serveradresse verwendet die App getrennte Profile nach Server-URL. Anmeldungen an der alten Adresse werden nicht automatisch an die neue übertragen. In Einstellungen die gespeicherte Adresse ändern, neu prüfen und anmelden. Bestehende Server-URLs im Profilverzeichnis bleiben getrennt. Ein Benutzer kann derzeit nicht per eigener Serverprofil-Auswahl zwischen mehreren Servern wechseln.

## Offene Abnahme

- Windows-Dienstumstellung und Neustart bis zum Anmeldebildschirm mit erreichbaren Diensten.
- Linux-Neustart mit und ohne eingebundene Datenträger.
- Wiederherstellung eines echten Jellyfin-Datenbestands auf einem Testsystem. Der Sicherungslauf, die Wiederherstellung in einen getrennten Ordner und die Ablehnung einer manipulierten Datei wurden mit synthetischen Dateien geprüft.
- Zwei echte Konten mit getrenntem Verlauf.
- Private Wiedergabe über Mobilfunk.
- Tizen-Zertifikatsverträglichkeit, Durchsatz und Upload des Heimanschlusses.
- Speichergrenzen für Clips und geprüfte Relay-Freigaben.

- [Offizieller Jellyfin-Container](https://jellyfin.org/docs/general/installation/container/)
- [Privater Docker-Server über Tailscale](https://tailscale.com/docs/solutions/host-private-server-docker)
