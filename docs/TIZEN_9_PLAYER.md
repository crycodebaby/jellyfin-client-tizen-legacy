# Player-Profil für Tizen 9

Aus dem gemeinsamen Quellbaum erzeugt `scripts/build-web.ps1 -Target tizen9` den Neo-Build. Das Profil aktiviert die Neo-Eigenschaften in derselben ES5-Laufzeit wie beim Legacy-Build. Der frühere separate Pilot endete bei 0.1.72. Installierte Versionen und noch offene Bedienprüfungen stehen im [Build-Leitfaden](TIZEN_BUILD.md).

- AVPlay erhält nach dem Öffnen der Quelle nach Möglichkeit ein Nachpufferziel von 12 Sekunden. Das Startpufferziel bleibt auf dem Standard des Geräts. Die Auswirkung auf Videostart, Nachladen und Spulzeit muss auf Hardware gemessen werden.
- Ab 0.1.59 wiederholt Smairys die Quellenabfrage einmal nach einem vorübergehenden Netz- oder Serverfehler. Fehlerhinweise unterscheiden die Antworten vor dem AVPlay-Start. Wird die Abfrage abgebrochen oder die Sitzung gewechselt, entfällt die Wiederholung.
- Ab 0.1.62 wartet die App bis zu 24 Sekunden auf die native Vorbereitung und anschließend bis zu 10 Sekunden auf eine voranschreitende Filmzeit. Bei Nachpuffern gilt weiter eine eigene Frist von 25 Sekunden. Nach einem Direktwiedergabefehler kann der Benutzer eine HLS-Quelle anfragen.
- Mehrere ±10-Sekunden-Eingaben während eines laufenden Sprungs werden in einem Ziel zusammengefasst. AVPlay erhält den Folgesprung erst nach dem vorherigen Rückruf und der Pufferung. Längere Sprünge zeigen einen Hinweis. Der native Player bleibt während eines offenen Sprungs geschützt.
- Die Messung benötigt zusätzlich `SMAIRYS_PLAYBACK_MEASUREMENT_CONFIG` mit einem privaten Konfigurationspfad. Dadurch wird auch der HLS-Test in der Filmvorschau sichtbar. Im normalen Neo-Build bleiben Messübertragung und Testaktion deaktiviert.

## Abnahme am Gerät

Auf 0.1.62 bestätigte der Nutzer, dass der Testfilm startete und die Ladeanimation sichtbar war. 0.1.63 gestaltet die Ladeanzeige mit drei pulsierenden Punkten neu und klappt die Filmreihe „Bereits gesehen“ beim Verlassen ein.

Auf 0.1.60 wurde ein HLS-Start am Zielgerät mit rund 12,5 Sekunden bis zum ersten AVPlay-Zeitsignal gemessen. Es folgten mehrere Pufferpausen. Das zugehörige Jellyfin-Remuxing lief ohne Fehler durch. Andere Starts brachen beim Abruf der Filmdaten oder bei der nativen Vorbereitung ab. Für die Zuordnung der Pufferpausen fehlt der zeitliche Abgleich mit dem Datenfluss auf der Jellyfin-Verbindung.

0.1.61 verwendet die bereits geladenen Filmdaten beim Neuversuch weiter, behält die HLS-Auswahl nach einem Fehler bei und wiederholt die Filmdatenabfrage bei einem vorübergehenden Fehler einmal. Die echte Wiedergabe mit diesem Stand ist noch am Gerät zu prüfen.

Ab 0.1.62 endet die Messphase `clock` erst, wenn die Filmzeit in zwei aufeinanderfolgenden akzeptierten AVPlay-Ereignissen voranschreitet. Der Wert ist mit dem früheren Einzelereignis nur eingeschränkt vergleichbar. Der Ladebalken zeigt Start, Nachpuffern und Sprünge ohne Prozentangabe.

0.1.62 wurde auf dem Tizen-9-Zielgerät installiert und gestartet. Beide Paketsignaturen und 34 Laufzeitdateien wurden geprüft. 206 automatisierte Tests bestanden. Die erste eingegangene Messung nach der Installation zeigt Direktwiedergabe und 2,57 Sekunden bis zur bestätigten Filmzeit. Das ist eine Einzelmessung. Die Zuordnung längerer Pufferpausen steht aus.

Bei regulärer Nutzung im WLAN denselben Film ab derselben Ausgangsposition direkt und über HLS starten. Startzeit sowie Anzahl und Dauer der Pufferpausen vergleichen. Für die Zuordnung der Pausen gleichzeitig am PC die TCP-Verbindung zwischen TV und Jellyfin beobachten. Zeit bis zu den ersten Daten, Übertragungsunterbrechungen und erneute Sendungen mit den Zeitstempeln aus dem Player abgleichen. Die Verbindung bleibt lokal. Eine Aufzeichnung auf den TV und Jellyfin-Port begrenzen und keine HTTP-Inhalte speichern.

Rücksprung sofort und als Folge von drei Eingaben prüfen. Einen begonnenen Film über die alternative Quelle erneut öffnen und die Rückkehr zur letzten bestätigten Position kontrollieren. Die automatisierten Tests verwenden einen simulierten AVPlay-Adapter.
