# Tizen-Web-Build und private TV-Pakete

Für aktuelle Funktionen gilt der [Projektkontext](PROJECT_CONTEXT.md). Änderungen pro Version stehen im [Versionsverlauf](../CHANGELOG.md). Private Adressen, Gerätekennungen, Zertifikate, Protokolle und WGTs bleiben lokal.

## Zwei Buildprofile aus einem Quellbaum

Führe beide Builds im Hauptarbeitsbaum aus. `-Target legacy` ist der Standard für Tizen 2.4. `-Target tizen9` ergänzt die Neo-Einstellungen in den Geräte-Defaults. Beide Profile verwenden dasselbe Manifest, dieselbe App-ID und dieselben Laufzeitdateien.

```powershell
$cli = (Resolve-Path .build/tizen-6-cli/tools/ide/bin/tizen.bat).Path
./scripts/build-web.ps1 -TizenCliPath $cli -Target legacy
./scripts/build-web.ps1 -TizenCliPath $cli -Target tizen9
```

Die geprüften Ausgaben liegen unter `.build/runtime/.buildResult` und `.build/runtime-tizen9/.buildResult`. Für eine lokale Neo-Vorschau kann man `SMAIRYS_TV_TARGET=tizen9` für den Prozess setzen und `npm run preview` ausführen. Installation und Wiedergabe am Fernseher folgen als eigene Prüfungen. Die frühere Tizen-9-Installation bleibt im folgenden Verlauf dokumentiert. [Neo-Player](TIZEN_9_PLAYER.md)

## Abgleich vom 30.12.2026

Das Manifest im GitHub-Stand `74e0f25f` nannte 0.1.76. Die 33 gemeinsamen Laufzeitdateien entsprechen inhaltlich dem privaten Stand 0.1.79. Manifest und Geräte-Defaults wurden getrennt geprüft. Im Manifest wurde allein die Versionsangabe angeglichen. Die Kennungen und die Mindestanforderungen bleiben erhalten.

- In sechs lokalen WGT-Kopien von 0.1.79 fanden sich vier unterschiedliche Archive. Für jedes Profil gab es eine Fassung mit und eine ohne Signaturdateien. Alle 33 gemeinsamen Dateien stimmten byteweise mit der aktiven Windows-Kopie überein. Gegen die Git-Dateien wurden bei Texten ausschließlich die Zeilenenden vereinheitlicht und Binärdaten unverändert verglichen.
- Das Manifest stimmte nach dem Versionsabgleich inhaltlich überein. Sämtliche Kopien enthielten dieselbe Vorgabenstruktur je Profil. Für Legacy waren Update-Kopplung und Filmvorschläge vorgesehen, für Neo das Tizen-9-Profil und Filmvorschläge. Private Werte bleiben außerhalb von Git. Vorhandensein und XML-Struktur der Signaturdateien belegen keine gültige Signatur oder erfolgreiche Installation.
- Gegenüber den älteren privaten Paketen 0.1.76 unterscheiden sich fünf gemeinsame Dateien. Diese alten Pakete bleiben eigene Teststände. Die geprüften 0.1.75-Pakete passten bei den 33 gemeinsamen Dateien zum Tag `v0.1.75`.
- Der gemeinsame Quellbaum enthält beide Profile. Der frühere Tizen-9-Pilot bleibt als Archiv erhalten. Die Clip-Funktion gehört zum Connect-Dienst. Filmvorschläge, Web-App und Updates haben eigene Serverkomponenten. Diese Dienste werden separat vom TV-Paket betrieben.

Die Zuordnung gibt kein neues WGT frei. Für das nächste abweichende Paket eine bisher unbenutzte höhere Version wählen. Vorher die tatsächlich installierten Versionen und das jeweilige Zielprofil kontrollieren. Für den Neo gilt weiterhin der getrennte Installationsweg aus [TV-Updates](TV_UPDATES.md).

## Quellstand und Nachweise

| Version | Web-Build | Installation und Start | Nutzerabnahme |
| --- | --- | --- | --- |
| 0.1.79 · Tizen 2.4 und 9 | Lokale Pakete aus den vorhandenen Gerätefassungen mit bytegleichem Player- und Untertitelcode. Beide Profile in der Vorschau mit schnellen Richtungswechseln, nativer Ablehnung und ausbleibender Rückmeldung geprüft. Je 35 Laufzeitdateien und zwei Signaturdateien in den Installationspaketen abgeglichen | Am 21.12.2026 auf dem ersten Legacy-TV und dem Neo installiert und gestartet. Der Update-Dienst beziehungsweise die Neo-App-Liste bestätigt 0.1.79 | Spul-Fix und Anzeige der deutschen Untertitel auf dem ersten Legacy-TV abgenommen. Wiedergabeprüfung von Spulen und Untertiteln am Neo steht aus |
| 0.1.78 · Tizen 2.4 | Privates Untertitel-Testpaket auf Basis von 0.1.77. 35 Laufzeitdateien und beide Signaturdateien im Installationspaket abgeglichen. Separate Textspur bei Direktwiedergabe und geeignetem HLS in der Vorschau geprüft | Am 20.12.2026 auf dem ersten Legacy-TV installiert und gestartet. Der Update-Dienst meldet 0.1.78 vom Gerät | Lesbarkeit, Synchronität nach Sprüngen und getrennte Anzeige bei realer Direktwiedergabe und HLS offen |
| 0.1.77 · Tizen 2.4 | Privates Testpaket auf Basis von 0.1.76. Player-Korrektur und Manifestversion geändert. 35 Laufzeitdateien und beide Signaturdateien im Installationspaket abgeglichen | Am 20.12.2026 auf dem ersten Legacy-TV installiert und gestartet. 0.1.77 wurde vom Gerät gemeldet | Verhalten beim Spulen mit echten Medien prüfen |
| 0.1.76 · Tizen 2.4 und 9 | Beide SDK-Profile mit je 35 Laufzeitdateien abgeglichen. Die privaten Pakete für beide Legacy-TVs und den Neo tragen jeweils zwei geprüfte XML-Signaturen | Am 18.12.2026 auf dem ersten Legacy-TV und dem Neo installiert und gestartet. Der Update-Dienst beziehungsweise die Neo-App-Liste bestätigt 0.1.76. Zweiter Legacy-TV steht zur Installation aus | Fortsetzen und Start von Anfang an, Wechsel bei offenem Sprung, Fortschrittsmeldung und Profilwahl am TV prüfen |
| 0.1.75 · Tizen 2.4 und 9 | Beide Profile mit je 35 Laufzeitdateien und beide XML-Signaturen pro Paket geprüft. Nur Geräte-Defaults unterscheiden sich | Auf beiden Legacy-TVs und dem 75-Zoll-TV als Update installiert und gestartet. Der erste Legacy-TV meldet die Version über den Update-Dienst, der Neo über seine App-Liste. Für den zweiten Legacy-TV bestätigt der Installer Installation und Start, ein separater Versionsabruf steht aus | HUD, schnelles Spulen und Zurückpfeil am TV offen |
| 0.1.74 · Tizen 2.4 | 35 Laufzeitdateien abgeglichen, beide XML-Signaturen geprüft | Am 16.12.2026 auf dem ersten Legacy-TV installiert und gestartet. Gerät meldet 0.1.74 | Schnelles Spulen mit der Fernbedienung und Lesbarkeit des HUD offen |
| 0.1.72 · Tizen 9 | 35 Laufzeitdateien abgeglichen, beide XML-Signaturen geprüft | Am 09.12.2026 auf dem 75-Zoll-TV installiert und gestartet. App-Liste meldet 0.1.72. Separates Test-Widget bestätigte den HTTPS-Abruf über TLS 1.3 | Filmvorschlag mit echten Profilen offen |
| 0.1.71 · Tizen 2.4 | Signierte Pilotpakete für beide Legacy-Zielgeräte. Beim zweiten Gerät 34 Laufzeitdateien und beide XML-Signaturen geprüft | Am 09.12.2026 auf beiden Legacy-TVs installiert und gestartet. Das zweite Gerät meldete 0.1.71 in der SDB-App-Liste. Separate Test-Widgets bestätigten HTTPS über TLS 1.2 | Filmvorschlag mit echten Profilen offen |
| 0.1.69 · Tizen 2.4 | 33 Laufzeitdateien abgeglichen, beide XML-Signaturen des ersten Gerätepakets kryptografisch geprüft | Am 04.12.2026 auf dem ersten Tizen-2.4-TV installiert und gestartet. Die App meldete 0.1.69. Am 06.12.2026 bestätigte Apps2Samsung Installation und Start auf dem zweiten Tizen-2.4-TV nach Identitätsabgleich an dessen neuer Netzwerkadresse. Die App-Liste war danach nicht erreichbar | 200 Tests im Standardlauf und die fünf zunächst übersprungenen FFmpeg- und QR-Tests im Nachlauf bestanden. Sichtprüfung des Hakens in der Merkliste am TV offen |
| 0.1.68 · Tizen 2.4 | 33 Laufzeitdateien geprüft. Die signierte Kopie enthält beide Signaturdateien und dieselben Laufzeitdateien | Am 04.12.2026 auf dem ersten Tizen-2.4-TV installiert und gestartet. Die App meldete 0.1.68 an den Update-Dienst | 205 automatisierte Tests bestanden. Nutzer hat den Stand auf diesem Fernseher abgenommen. Ein gezielt ausgelöster WLAN-Aussetzer bleibt separat zu prüfen |
| 0.1.67 · Tizen 2.4 | 33 Laufzeitdateien geprüft. Die signierte Kopie enthält beide Signaturdateien sowie dieselben Laufzeitdateien | Am 04.12.2026 auf dem ersten Tizen-2.4-TV installiert und gestartet. Die App meldete 0.1.67 an den lokalen Update-Dienst | Nutzer bestätigt schnelleres Tempo und verständliche Scroll-Hinweise. Besetzung lädt langsamer als erwartet |
| 0.1.66 · Tizen 9 | 34 Laufzeitdateien geprüft. Die aufbewahrte signierte Kopie enthält beide Signaturdateien und dieselben Laufzeitdateien | Am 04.12.2026 auf dem 75-Zoll-TV als Update von 0.1.65 installiert und gestartet. App-Liste meldet 0.1.66 | Bedienung und Wiedergabe am Gerät stehen zur Sichtprüfung aus |
| 0.1.65 | Signierte Pakete für Tizen 2.4 und Tizen 9.0 mit 33 bzw. 34 Laufzeitdateien abgeglichen. Jeweils beide XML-Signaturen geprüft | Auf dem 75-Zoll-TV mit Tizen 9.0 installiert, gestartet und per App-Liste bestätigt. Am 04.12.2026 auf dem ersten Tizen-2.4-TV installiert und gestartet. Der lokale Update-Dienst erhielt die Versionsmeldung 0.1.65 | 202 automatisierte Tests auf dem Hauptstand und 12 gezielte Tests für Tizen 9. Regie-Navigation und schnelles Spulen am TV noch abzunehmen |
| 0.1.64 | Web-Build und signiertes WGT mit 33 Laufzeitdateien abgeglichen. Beide XML-Signaturen geprüft | Auf dem ersten Tizen-2.4-TV am 29.11.2026 installiert und gestartet. Die App meldet 0.1.64 an den lokalen Update-Dienst | 201 automatisierte Tests bestanden. Gerätesichtprüfung von Merkliste, einklappbarem Verlauf und Player-Fokus steht aus |
| 0.1.57 | Web-Build und beide signierten WGTs mit 33 Laufzeitdateien abgeglichen. Beide XML-Signaturen je Paket kryptografisch geprüft | Am 28.11.2026 auf dem ersten Tizen-2.4-TV und dem 75-Zoll-Neo-QLED mit Tizen 9.0 installiert und gestartet. Version durch Updater-Rückmeldung beziehungsweise App-Liste bestätigt | 200 Projekttests bestanden. Startkacheln mit Panoramamotiven und sichtbarem Fokus in 1080p geprüft. Sichtprüfung aus Sitzabstand offen |
| 0.1.56 | Web-Build und signiertes Paket mit 31 Laufzeitdateien abgeglichen. Beide XML-Signaturen geprüft | Am 23.11.2026 auf dem zweiten Tizen-2.4-TV durch Apps2Samsung installiert und gestartet. Am 27.11.2026 auf dem 75-Zoll-Neo-QLED mit Tizen 9.0 als Update von 0.1.44 installiert und gestartet. 0.1.56 danach aus der App-Liste des Geräts zurückgelesen | Einzelabmeldung, Profilauswahl und QR-Fallback in der Vorschau geprüft. Bedienprüfung am Gerät offen |
| 0.1.55 | Neutraler Web-Build sowie signiertes Paket mit 31 Laufzeitdateien abgeglichen, beide XML-Signaturen geprüft | Auf dem ersten Tizen-2.4-TV direkt durch Apps2Samsung installiert und gestartet; Dienst meldet 0.1.55. Zweiter TV bleibt auf Nutzerwunsch bei 0.1.53 | 199 Tests ohne Auslassungen, danach drei Update-UI-Tests erneut bestanden. Neue Darstellung mit Phasen, Fokusfalle, Fehlern und Verbindungsverlust lokal geprüft; Sichtprüfung während eines Folgeupdates offen |
| 0.1.54 | Neutraler Tizen-Web-Build und signiertes Folgepaket mit 31 Laufzeitdateien abgeglichen, beide XML-Signaturen geprüft | Auf dem ersten Tizen-2.4-TV durch echten Ein-Klick-Auftrag installiert. Dienstauftrag endet mit done, neu gestartete App meldet 0.1.54 | Nutzer bestätigt Download-Start und erfolgreiche Rückkehr. Zweites Gerät vertagt; dies war vor der zentralen Statusanzeige aus 0.1.55 |
| 0.1.53 | Zwei private Kopplungsbuilds mit je 31 Laufzeitdateien gegen die vorgesehenen Geräte-Vorgaben geprüft; beide XML-Signaturen beider Pakete geprüft | Auf beiden Tizen-2.4-TVs durch Apps2Samsung installiert und gestartet | Erster TV durch Folgeupdate abgenommen, zweiter TV auf Nutzerwunsch vertagt |
| 0.1.52 | 31 Laufzeitdateien im Web-Build und in beiden signierten WGTs abgeglichen. Jeweils beide XML-Signaturen kryptografisch geprüft | Am 22.11.2026 auf beiden Tizen-2.4-TVs durch Apps2Samsung als Update installiert und gestartet | 14 relevante Tests bestanden. Dreizeilige Titel und Metadaten in der Personenfilmografie lokal geprüft; Sichtprüfung am TV offen |
| 0.1.51 | Signierte Pakete auf beiden Geräten mit 31 Laufzeitdateien und beiden XML-Signaturen geprüft | Auf beiden Tizen-2.4-TVs durch Apps2Samsung installiert und gestartet | Drei Startseitentests bestanden. Sichtprüfung ohne Schauspielertipp am TV offen |
| 0.1.50 | 31 Laufzeitdateien im Tizen-Web-Build abgeglichen. Neutrales WGT erstellt | Installation offen | 193 Tests ohne Auslassungen bestanden. Gemeinsame Suche, Rückweg, Personenblättern, getrennte Fehler und verspätete Antworten simuliert geprüft |
| 0.1.49 | 31 Laufzeitdateien durch Tizen-Web-Build geprüft. Signiertes WGT und beide XML-Signaturen geprüft | Auf dem zweiten Tizen-2.4-TV durch Apps2Samsung installiert und gestartet. Erster TV war ausgeschaltet und bleibt auf 0.1.47 | Vollständiger Lauf mit 192 bestandenen Tests. Danach drei gezielte Player-, Tonwechsel- und Cliptests einschließlich fehlender Dauer und HUD-Ausblendung bestanden. Echte Medien am Gerät offen |
| 0.1.48 | 31 Laufzeitdateien im aktuellen Web-Build und im signierten WGT abgeglichen. Beide XML-Signaturen kryptografisch geprüft | Auf dem zweiten Tizen-2.4-TV installiert und durch Apps2Samsung gestartet | Besetzungsleiste und Personenseite am Gerät offen. Vorheriger Verhaltenstest mit 192 bestandenen Tests |
| 0.1.47 | Neutraler und synthetisch gekoppelter Web-Build mit je 31 Laufzeitdateien geprüft. Neutrales WGT erstellt. Freigabe, Erweiterung und Rücknahme im lokalen Testordner geprüft | Neutrales WGT auf dem ersten Tizen-2.4-TV installiert und per Apps2Samsung gestartet. Beide XML-Signaturen und 31 unveränderte Laufzeitdateien geprüft | Intro und Profil am Gerät offen. Ein-Klick-Ablauf in der Vorschau simuliert |
| 0.1.46 | 30 Laufzeitdateien geprüft, beide XML-Signaturen validiert | Apps2Samsung bestätigte Update und Start auf dem ersten Tizen-2.4-TV | Lesbarkeit, Rückkehr aus Standby und Profilwahl noch am Gerät zu prüfen |
| 0.1.45 | 27 Laufzeitdateien und beide XML-Signaturen geprüft | Apps2Samsung bestätigte Update und Start auf beiden Tizen-2.4-Geräten. Zuvor waren dort 0.1.43 und 0.1.39 dokumentiert | Filme, Genre, Besetzung und Startbanner noch abzunehmen |
| 0.1.44 (`tv-v0.1.44`) | 27 Laufzeitdateien stimmen mit dem markierten Git-Stand überein. Autoren- und Distributor-Signatur kryptografisch validiert | Apps2Samsung bestätigte das Update und den Start auf dem 75-Zoll-Neo-QLED mit Tizen 9.0. Dasselbe Zertifikatspaar wie beim vorherigen Update | Filme, Genre und Besetzung am TV noch abzunehmen |
| 0.1.43 | 27 Laufzeitdateien geprüft, beide XML-Signaturen kryptografisch validiert | Apps2Samsung bestätigte Update und Start auf dem Tizen-2.4-TV und auf dem 75-Zoll-Neo-QLED | Anmeldung am Neo QLED bestätigt. Gesehen-Status und Sammlungsvorschlag noch abzunehmen |
| 0.1.42 | 27 Laufzeitdateien geprüft, Autoren- und Distributor-Signatur des WGT kryptografisch validiert | Apps2Samsung bestätigte Update und Start auf dem ersten TV | Neuer Bedienstand ausstehend |
| 0.1.41 | Geprüft | Apps2Samsung bestätigte Installation und Start auf dem ersten TV | Fortsetzen nach Beenden und erneutem Öffnen bei einem Film bestätigt. Wiedergabeart nicht erfasst. |
| 0.1.39 | Geprüft | Apps2Samsung meldete den Stand auf dem zweiten TV | Einzelne frühere Nutzerprüfungen bleiben in der Historie nachvollziehbar. |

Frühere Geräteprüfungen bestätigten unter anderem Anmeldung, Wiedergabe mit Bild und Ton, grundlegende Sprünge, deutsche Tonspur bei einem Film, Sammlungen, Merkliste, QR-Kopplung und die Wiederaufnahme einer Connect-Verbindung im selben Handy-Tab. Die Einzelprüfungen belegen keine allgemeine Freigabe für andere Medien, Fernseher oder Netzwerkkonstellationen.

## Isolierte CLI und Web-Build

Voraussetzungen für den hier geprüften Windows-Weg sind Node.js, 7-Zip und ein vorhandenes JDK mit `bin\java.exe`. Die CLI stammt aus dem offiziellen [Tizen-Studio-6.0-Archiv](https://download.tizen.org/sdk/Installer/tizen-studio_6.0/). Das Vorbereitungsskript verifiziert Windows-Signatur und SHA-256 des geprüften Installers. Die vorhandene Studio-Installation bleibt getrennt. Projekt-, CLI- und JDK-Pfade dürfen bei diesem Batch-Weg keine Leerzeichen oder Shell-Sonderzeichen enthalten.

```powershell
# Einmalig, falls die isolierte CLI fehlt
& .\scripts\prepare-tizen-6-cli.ps1 `
  -InstallerPath '.\.build\tizen-studio-6.0-web-cli-installer.exe' `
  -JdkPath 'C:\tizen-studio\jdk'

# Nach den Tests ausführen. Beide Wege können .build/runtime neu erzeugen.
& .\scripts\build-web.ps1 -TizenCliPath '.\.build\tizen-6-cli\tools\ide\bin\tizen.bat'
```

Der Build vergleicht Dateiliste und SHA-256-Werte mit den vorgesehenen Laufzeitdateien. Der erste gekoppelte TV-Build verwendet für die Geräte-Vorgaben den über [TV_UPDATES.md](TV_UPDATES.md) beschriebenen privaten Eingabeparameter und verifiziert diese Variante. Das Ergebnis in `.build/runtime/.buildResult` ist der Eingang zur Paketierung. Bei der älteren lokalen CLI trat im Web-Builder ein Eclipse-Klassenfehler auf. Den geprüften isolierten Build bevorzugen.

## Paketierung und Geräteinstallation

1. Die **Dateien im** geprüften Build-Ordner als ZIP mit Endung `.wgt` unter `.build/tv-package/` paketieren. `config.xml` muss im Archiv auf oberster Ebene liegen. Paket- und App-ID beim Update beibehalten.
2. Falls nötig, eine bereits geprüfte private, editierbare Servervorgabe ausschließlich in der Paket-Arbeitskopie ergänzen. Der veröffentlichbare Quellstand bleibt neutral. Ein privates Erstpaket für TV-Updates enthält ausschließlich das gerätegebundene Update-Token nach dem Ablauf in [TV_UPDATES.md](TV_UPDATES.md). Jellyfin-Zugangsdaten gehören in kein Paket.
3. Ziel-TV im Entwicklermodus und über die Debugverbindung identifizieren. Apps2Samsung verwendet ein passendes Samsung-Zertifikat, signiert eine Kopie für die Installation und kann die App anschließend starten. Bei der Installation die bestehende App samt Daten erhalten.
4. Build, Paketinhalt, Ergebnis der Signierung, Installation, Start und Nutzerabnahme getrennt festhalten. Signaturdateien im Archiv allein beweisen weder die Gültigkeit der Zertifikatskette noch die Gerätekompatibilität.

```powershell
# Beispiel mit lokal vorhandener Apps2Samsung-CLI
& $apps2SamsungCli tv $tvAddress
& $apps2SamsungCli install $packagePath --tv $tvAddress --data-dir $privateSigningDirectory --keep --launch
```

Die Eingabedatei der Apps2Samsung-CLI bleibt unverändert. Für ein separat aufbewahrtes signiertes WGT die signierte Kopie prüfen und privat ablegen. Das WGT kann Geräteinformationen enthalten. Den regulären Tizen-Paketierweg nur mit einem gültigen passenden Profil nutzen. Siehe [Samsung Certificate Manager](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html) und [Samsung CLI](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/command-line-interface.html).
