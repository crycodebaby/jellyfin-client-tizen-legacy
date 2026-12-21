# Deutsche Untertitel für fremdsprachige Filmszenen

## Ziel und Ausgangspunkt

Bei deutscher Tonspur erscheinen deutsche Untertitel für die fremdsprachigen Dialoge, die das Publikum verstehen soll. Eine solche Spur heißt „Forced“. Sie kann aus wenigen Einblendungen im ganzen Film bestehen. Die Originaldatei bleibt unverändert. Jellyfin verwaltet eine kleine SRT-Datei neben dem Film und Smairys zeigt sie bei der Wiedergabe an.

- Mit `ffprobe` wurden zwölf Videodateien aus den beiden aktiven Filmordnern stichprobenartig geprüft. Keine der zwölf enthielt eine eingebettete Untertitelspur. Die Stichprobe erfasst weder separate Dateien noch fest ins Bild eingebrannte Schrift.
- Jellyfin unterstützt externe Spuren wie `Beispielfilm.de.forced.srt` neben `Beispielfilm.mkv`. Der Namensstamm muss zur Videodatei passen. [Jellyfin-Dokumentation](https://jellyfin.org/docs/general/server/media/movies/#external-subtitles-and-audio-tracks)
- Der Ausgangsstand kann manuell gewählte Jellyfin-Textuntertitel bei Direktwiedergabe als WebVTT laden. Der geprüfte Pilot erweitert diesen Abruf auf geeignete HLS-Quellen und übernimmt die Forced-Markierung. Die automatische Auswahl bleibt eine spätere Ausbaustufe. [Jellyfin-Client](../jellyfin-client.js) · [TV-Player](../app.js)
- Der Windows-PC meldet eine GeForce RTX 5070 Ti mit rund 16 GiB VRAM. Die Laufzeit lokal erzeugter Untertitel und die Auswirkung auf paralleles Streaming wurden noch nicht gemessen.

## Entscheidung für den ersten Piloten

| Weg | Wann er sinnvoll ist | Was geprüft werden muss |
| --- | --- | --- |
| Vorhandene Forced-Spur oder passende fertige SRT | Erste Wahl, wenn eine Spur für genau diese Filmfassung existiert | Laufzeit, Schnitt, deutsche Tonfassung und Zeitversatz an Stellen am Anfang, in der Mitte und am Ende. Auf vorhandene Einblendungen im Bild achten. |
| Spracherkennung und Übersetzung am PC | Für Filme ohne passende Spur. Im Piloten mit Subtitle Edit und manuell bekannten Szenen beginnen. | Spracherkennung, Übersetzungsqualität und Zeitmarken durch Anhören prüfen. Die Werkzeuge verarbeiten den Film vor dem Anschauen. |
| Automatischer Durchlauf für die Bibliothek | Später für häufig genutzte Titel oder neu hinzugefügte Filme, wenn der Pilot zuverlässig läuft. | Laufzeit, Auftragswiederaufnahme und Qualitätsprüfung vor der Veröffentlichung. |

Ein vorhandener Untertitel lässt sich optional über das [Jellyfin-Plugin für OpenSubtitles](https://jellyfin.org/docs/general/server/plugins/open-subtitles/) suchen. Eine übereinstimmende Filmfassung bleibt auch bei einem Suchtreffer die Voraussetzung. [Subtitle Edit für Spracherkennung](https://subtitleedit.github.io/subtitleedit/features/speech-to-text.html) · [Subtitle Edit für Übersetzung](https://subtitleedit.github.io/subtitleedit/features/auto-translate.html)

## Konkreter Ablauf für einen Film

1. **Filmfassung und Tonspur bestimmen.** Einen Titel mit bekannter fremdsprachiger Szene und notierter Filmposition auswählen. Den Titel auf dem TV starten und im Jellyfin-Dashboard prüfen, welche Wiedergabemethode verwendet wird. `ffprobe` zeigt alle eingebetteten Ton- und Untertitelspuren samt absolutem Streamindex, Sprachcode, Titel und Markierungen. Sprachlabels können fehlen oder falsch sein. Bei mehreren Tonspuren das Ergebnis kurz anhören. Existiert nur eine deutsche Tonspur, kann der Player keine andere Sprache auswählen. Wenn mehrere Tonspuren vorhanden sind und der Wechsel fehlschlägt, ist das ein eigener TV-Test.

   ```powershell
   $pilotFilm = 'Beispielfilm.mkv'
   ffprobe -v error -show_streams -of json "$pilotFilm"
   ```

   Sind die Programme im Terminal nicht im PATH, können unter Windows die vorhandenen `ffprobe.exe` und `ffmpeg.exe` aus dem Jellyfin-Installationsordner per vollständigem Programmpfad aufgerufen werden.

2. **Den Anzeigeweg zuerst isoliert prüfen.** Für dieselbe Szene von Hand zwei deutsche SRT-Zeilen mit Umlaut und genau gesetzten Filmzeitmarken schreiben. Die Datei zunächst im Arbeitsordner prüfen, dann neben der richtigen Videodatei als `Beispielfilm.de.forced.srt` ablegen. Eine vorhandene Datei gleichen Namens behalten. In Jellyfin die Bibliothek aktualisieren und den Film neu öffnen. Im Browser die Spur manuell wählen. Danach auf dem TV bei bestätigter Direktwiedergabe im Menü „Untertitel“ dieselbe Spur testen. MP4 mit H.264 und AAC ist ein geeigneter erster Kandidat, weil das aktuelle Smairys-Geräteprofil diese Kombination für Direktwiedergabe meldet. So lässt sich ein Anzeigeproblem bereits erkennen, bevor man ein Modell eingerichtet hat. [Geräteprofil](../jellyfin-client.js#L436)
3. **Den Filmschnipsel für Whisper vorbereiten.** Für eine Szene ab Minute 42:10 beispielsweise 25 Sekunden aus der bestätigten Tonspur mit absolutem Streamindex 2 als WAV herausschreiben. Die Befehle verwenden Beispieldaten und müssen an die Filmfassung angepasst werden. `-n` schützt eine bereits vorhandene Ausgabedatei. Arbeitsdateien außerhalb der Jellyfin-Bibliothek ablegen. [FFmpeg-Dokumentation](https://ffmpeg.org/ffmpeg.html)

   ```powershell
   ffmpeg -n -ss 00:42:10 -i "$pilotFilm" -map 0:2 -t 25 -ac 1 -ar 16000 -c:a pcm_s16le "probe.wav"
   ```

4. **Lokal transkribieren.** In Subtitle Edit unter „Video → Speech to text“ einen lokalen Whisper-Backend auswählen, etwa Whisper CPP mit NVIDIA-CUDA und dem mehrsprachigen Modell Large v3 Turbo. Einmalig Backend und Modell herunterladen. Mit einer bekannten und sprachlich einheitlichen Szene die gesprochene Sprache vorgeben, sonst Erkennung auf kurzen Ausschnitten testen. „Transkribieren“ verwenden. Für den ersten kurzen Clip gibt es einen CPU-Rückfall, falls das GPU-Backend nicht startet. [Subtitle Edit – Spracherkennung](https://subtitleedit.github.io/subtitleedit/features/speech-to-text.html)
5. **Ins Deutsche übersetzen und Zeitmarken prüfen.** Für die erste Szene reicht eine gegengehörte deutsche Übersetzung von Hand. Für mehr Zeilen kann Subtitle Edit mit einem lokalen Ollama-Modell übersetzen. Die KI-Ausgabe nur als Vorschlag verwenden. Ein Clip-Cue bei `00:00:03,400` entspricht bei einer Clip-Startzeit von `00:42:10,000` der Filmzeit `00:42:13,400`. Start und Ende jeder Zeile einmal um denselben Versatz verschieben und die Zeilen mit dem Originalbild und -ton prüfen. Neben Schnittunterschieden können Medien mit nicht bei null beginnenden Zeitstempeln zusätzliche Abweichungen verursachen. [Subtitle Edit – lokale Übersetzungsoptionen](https://subtitleedit.github.io/subtitleedit/features/auto-translate.html)
6. **SRT für den Film freigeben.** In UTF-8 exportieren. Fortlaufende Cuenummern, aufsteigende und überlappungsfreie Einblendungen innerhalb der Filmzeit, positive Dauer, Leerzeile zwischen Blöcken und maximal zwei kurze Zeilen pro Einblendung prüfen. Bei Überlappungen bevorzugt der aktuelle TV-Renderer die zuletzt begonnene Zeile. Nur die eigens angelegte Testdatei durch die bestätigte Fassung ersetzen. Die neue Spur nach dem Jellyfin-Scan erneut in Browser und TV prüfen. Erzeugungszeit und erkannte, verpasste sowie irrtümlich hinzugefügte Zeilen getrennt notieren.

### Fehler eingrenzen

| Beobachtung | Nächste Prüfung |
| --- | --- |
| Die SRT erscheint bereits in Jellyfin nicht | Dateistamm, Endung `.de.forced.srt`, Leserechte des Jellyfin-Dienstes, aktiver Filmordner, abgeschlossener Scan und bei mehreren Fassungen die konkrete Quelle prüfen. |
| Jellyfin zeigt die Spur, Smairys nicht | `PlaybackInfo` im selben Nutzerkontext für die aktive Quelle prüfen. Erwartet werden korrekter Index, deutsche Sprache, `IsExternal`, `IsTextSubtitleStream` und `IsForced`. Danach HTTP-Status und gültigen WebVTT-Inhalt am vorhandenen Untertitelendpunkt prüfen. Keine Tokens, Seriennummern oder Filmdateipfade protokollieren. |
| Der TV zeigt „nur Direktwiedergabe“ | Eine ältere App-Version hat eine Transcode-Quelle erhalten. Auf dem Untertitel-Teststand kann eine externe Textspur bei geeigneter HLS-Zeitbasis manuell gewählt werden. |
| Die Zeile erscheint zur falschen Zeit | Zuerst die erwartete Cue-Zeit mit der kompletten Filmfassung abgleichen, dann mit der angezeigten Playerposition. Nach einem Sprung, beim Fortsetzen und später mit HLS separat wiederholen. |
| Eine zweite Tonspur lässt sich nicht auswählen | FFprobe-Spuren mit den Jellyfin-Spuren und AVPlay vergleichen. Eine fehlende Spur im Menü klar melden. Eine vorhandene Spur mit fehlerhafter AVPlay-Zuordnung separat reproduzieren. |

## Architektur für lokale Erstellung

1. **Ton auswählen.** FFmpeg liest die deutsche Wiedergabespur der gewählten Filmfassung. Bei mehreren deutschen Fassungen wie Kino- und Audiodeskriptionsspur wird die konkrete Spur vor dem Lauf festgelegt. Die Zeitmarken bleiben auf die Filmzeit bezogen.
2. **Fremdsprachige Passagen erkennen.** Eine erste Ausbaustufe nimmt manuell bekannte Szenen. Automatisch kann ein lokaler Worker Sprachabschnitte mit Stimmerkennung bestimmen und überlappende Ausschnitte einzeln auf Sprache prüfen. Der Standardaufruf von OpenAI-Whisper ermittelt die Sprache anhand der ersten bis zu 30 Sekunden und liefert damit keinen Nachweis weiterer Sprachwechsel im Film. `faster-whisper` ist ein Kandidat für die Verarbeitung einzelner Ausschnitte mit Wortzeitmarken und optionaler Stimmerkennung. Unklare oder in sich gemischte Passagen landen in der Sichtung. [Whisper-Transkriptionscode](https://github.com/openai/whisper/blob/main/whisper/transcribe.py) · [faster-whisper](https://github.com/SYSTRAN/faster-whisper#vad-filter)
3. **Transkribieren und übersetzen.** Das mehrsprachige Modell schreibt die fremdsprachigen Dialoge mit Zeitmarken mit. Ein separates lokal laufendes Übersetzungsmodell erzeugt daraus Deutsch. Es darf nur den Text verändern. Whisper selbst übersetzt mit seiner Übersetzungsfunktion nach Englisch. Die Eignung des deutschen Übersetzers wird mit echten Szenen und den tatsächlich vorkommenden Sprachen geprüft. [Whisper-Dokumentation](https://github.com/openai/whisper#command-line-usage) · [Subtitle Edit](https://nikse.dk/SubtitleEdit/)
4. **Prüfen und veröffentlichen.** Vor der Freigabe am PC die Abschnitte mit Ton und Bild prüfen. SRT als UTF-8 neben der passenden Videodatei ablegen und Jellyfin die Bibliothek aktualisieren lassen. Ein späterer Worker schreibt zuerst eine temporäre Datei auf demselben Laufwerk und veröffentlicht erst nach Freigabe per Umbenennen ohne Überschreiben. Der Client braucht weder das Modell noch Zugang zum Dateisystem der HDDs.

Filmton und Transkripte bleiben bei der lokalen Verarbeitung auf dem PC. Beim optionalen Abruf externer Spuren kann der Anbieter Suchdaten zur Filmfassung erhalten. Die Filmdatenbank bleibt unter Jellyfins Verwaltung.

## Wiedergabe in Smairys

Der lokale Entwicklungsstand setzt im TV-Wiedergabeprofil `SubtitleStreamIndex: -1`. Damit kann Jellyfin normale Wiedergabe anbieten, ohne die standardmäßig gewählte Spur vom Server einbrennen zu lassen. Die gewünschte Spur wird manuell im TV-Untertitelmenü gewählt. Externe Textspuren können auch bei einer HLS-Quelle ab Filmzeit null gewählt werden, sofern deren URL keine separate Untertitelspur zum Einbrennen auswählt. Startversatz und bereits eingebrannte Spuren bleiben für die separate Anzeige gesperrt. Der Browser-Port hat weiterhin sein eigenes Wiedergabeprofil.

Der TV rendert Textspuren rechts und innerhalb dieser Bildhälfte zentriert mit dunklem Hintergrund. Das gibt eingebrannter Schrift unten Platz. Die Anzeige bleibt beim Nachladen, Spulen und unbestätigten Fortsetzen ausgeblendet und folgt danach wieder der AVPlay-Filmzeit. Vorschautests prüfen Auswahl und Zeitbasis beider Wiedergabepfade. Die Sichtprüfung mit echtem HLS-Stream steht noch aus.

- **Spurwahl pro Jellyfin-Profil.** „Nur fremdsprachige Szenen“ wählt bei deutscher Tonspur eine deutsche, als Forced markierte Textspur derselben Medienquelle. Sprachcodes wie `de`, `deu`, `ger` und `de-DE` werden vereinheitlicht. Bei mehreren gleichwertigen Treffern bleibt die manuelle Wahl verfügbar. „Aus“ und eine bewusst gewählte Spur haben Vorrang. Den Automatismus zuerst in den Piloteinstellungen anbieten.
- **Direktwiedergabe.** `IsForced` bei den Jellyfin-Spuren übernehmen und den bestehenden WebVTT-Weg nutzen. Untertitel asynchron laden. Bei Film-, Ton- oder Spurwechsel alte Antworten verwerfen und die Anzeige zurücksetzen. Beim Spulen und Fortsetzen die Anzeige anhand der aktuellen Medienzeit sofort neu bestimmen. Pro Spur entweder AVPlay oder die eigene Anzeige verwenden, damit die Zeile nur einmal erscheint.
- **HLS und Transkodierung.** Zuerst prüfen, wie die Medienzeit nach Fortsetzen und Sprüngen zur WebVTT-Zeit passt. Die automatische Anzeige für diesen Pfad erst nach bestandener Abnahme aktivieren. Einbrennen bleibt eine mögliche Rückfalllösung für einzelne Clients oder bildbasierte Spuren. Es kostet Videotranscoding und muss separat gemessen werden.
- **Lesbarkeit.** Untertitel mit kontrastreichem Hintergrund, höchstens zwei sinnvoll umgebrochenen Zeilen und genügend Abstand zum Bildschirmrand rendern. Mit eingeblendetem HUD dürfen Untertitel und Timeline einander nicht verdecken. Normale Wiedergabe läuft bei fehlender Spur oder Ladefehler weiter.

### Konsequenzen aus der unabhängigen Codeprüfung

- **Eigener Ladezustand für Untertitel.** Die derzeitige manuelle Aktion hängt am offenen Untertitelmenü und nutzt `playerRequest`. Beim Schließen wird diese Anfrage abgebrochen. Für die automatische Anzeige braucht es einen eigenen abbrechbaren Request mit Gültigkeitsprüfung für Sitzung, Wiedergabe, Medienquelle, bestätigte Tonspur und Auswahl. Ein verspäteter Erfolg darf „Aus“, eine manuelle Auswahl oder einen Film- oder Profilwechsel nicht rückgängig machen. [TV-Player](../app.js#L4286)
- **Tatsächliche Tonspur bestätigen.** `DefaultAudioStreamIndex` aus Jellyfin ist der gewünschte Index. Nach einem nativen AVPlay-Wechsel muss die tatsächlich aktive Spur bekannt sein, bevor die Automatik neu entscheidet. Bei unbekannter Sprache bleibt die manuelle Wahl verfügbar. Beim Quellenwechsel dürfen alte Untertitelindizes nur dann wiederverwendet werden, wenn sie nachweislich zur gleichen Quelle gehören. [Jellyfin-Client](../jellyfin-client.js#L525) · [Tonspurwechsel im TV-Player](../app.js#L5030)
- **Zeitbasis je Wiedergabepfad belegen.** Für native Direktwiedergabe und HLS jeweils Anfang und späten Fortsetzpunkt, Rückwärts- und Vorwärtssprung sowie Beobachtungen vor und nach Segmentwechseln protokollieren. Bleibt die Zeitbeziehung für HLS unklar, behält dieser Pfad bis zur Abnahme seine bestehende Einschränkung. [Zeitabgleich im TV-Player](../app.js#L4275)

## Engpässe und Grenzfälle

| Risiko | Entscheidung und Messung |
| --- | --- |
| Andere Filmfassung oder schleichender Zeitversatz | Zeitmarken auch gegen Ende prüfen. Bei abweichendem Schnitt die Spur für diese Fassung neu aufbauen. |
| Kurze Einwürfe, Musik, Dialekt und schnelle Sprachwechsel | Mit Kontext erneut prüfen und unsichere Stellen markieren. Stimmerkennung kann Gesang erfassen und leise Sprache übersehen. |
| Halluzinationen und absichtlich unübersetzte Dialoge | Übersetzung allein anhand des hörbaren Gesprächs freigeben. Bei bewusst ungelösten Dialogen und vorhandenen Einblendungen entscheidet die Sichtung. Schilder im Bild wären ein eigener OCR-Schritt. |
| GPU- oder HDD-Last neben Jellyfin | Zunächst einen Auftrag gleichzeitig ausführen. Filmstartrate, Zeit bis zum Bild, Pufferstopps und GPU-/CPU-Last mit und ohne Auftrag vergleichen. Bei messbarer Verschlechterung Aufträge in freie Zeitfenster legen. |
| Neustart, Laufwerk offline oder Film ersetzt | Aufträge mit Filmfassung, Audiospur sowie Konfigurations- und Modellversion speichern. Beim Fortsetzen die Quelldatei erneut prüfen. Eine veränderte Fassung neu verarbeiten. Bei fehlendem Laufwerk oder Schreibfehler bleibt die vorhandene Spur erhalten. |
| Auf dem TV fehlt ein Untertitel trotz vorhandener Datei | In Reihenfolge prüfen, ob Jellyfin die Spur indexiert hat, Sprache und Forced-Markierung stimmen, die passende Quelle aktiv ist und WebVTT geladen und zur Playerzeit angezeigt wird. |

## Abnahme vor einer Freigabe

1. **Drei Fälle vorbereiten.** Ein Film mit bekannten fremdsprachigen Dialogen und passender fertiger Spur, ein Film mit leisen oder schnellen Sprachwechseln für die lokale Erstellung und ein rein deutschsprachiger Kontrollausschnitt. Die relevanten und absichtlich unübersetzten Passagen vor dem Lauf mit Zeitmarken erfassen.
2. **Qualität belegen.** Im Pilot alle markierten relevanten Passagen abdecken, keine Einblendung im rein deutschen Kontrollausschnitt und keine erfundene Zeile akzeptieren. Beginn und Ende der Stichprobenzeilen anhand sinnvoller Ein- und Ausblendpunkte prüfen. Ziel sind höchstens 0,5 Sekunden Abweichung an den gesetzten Zeitmarken. Gefundene und verpasste Passagen zählen und Ergebnisse für fertige und erzeugte Spuren getrennt ausweisen.
3. **Beide TV-Generationen testen.** Auf einem Gerät mit Tizen 2.4 und einem mit Tizen 9 jeweils Start, Pause, Fortsetzen, Spulen in beide Richtungen, Tonspurwechsel, „Aus“ und erneutes Öffnen des Films prüfen. Direktwiedergabe und HLS getrennt protokollieren. Voraussetzung für automatische Aktivierung ist ein bestandener Test des jeweiligen Wiedergabepfads. Bei fehlender oder fehlerhafter Spur muss der Film regulär starten.
4. **Leistung vergleichen.** Je Gerät mindestens fünf vergleichbare Starts mit und ohne externe Spur erfassen. Zeit bis zum ersten Bild, Pufferstopps und Wiedergabemethode notieren. Als erstes Pilotkriterium gilt höchstens 250 ms zusätzliche mediane Startzeit bei Direktwiedergabe, weiterhin Direktwiedergabe und keine zusätzlichen Pufferstopps während der geprüften Szene. Separat die Erzeugungszeit pro Filmstunde messen, bevor eine Bibliothekswarteschlange geplant wird.

Die Umsetzung beginnt mit einer SRT für einen Film und der Prüfung in Jellyfin und Smairys. Danach folgen automatische Spurwahl und Geräteabnahme. Erst mit deren Ergebnissen wird entschieden, für welche Filme sich eine lokale Stapelverarbeitung lohnt. Der vorliegende Stand dokumentiert das Konzept und liefert noch keine Pilotmessungen.
