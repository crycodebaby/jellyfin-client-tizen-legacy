# Player-Testzweig für Tizen 9

`tizen-9` baut auf dem Laufzeitstand 0.1.57 auf und bleibt ES5-kompatibel. Build 0.1.58 wurde auf dem 75-Zoll-Neo-QLED mit Tizen 9.0 installiert und gestartet. Die Version wurde aus dessen App-Liste zurückgelesen. Beide XML-Signaturen und alle 33 Laufzeitdateien wurden lokal geprüft. Die Projektsuite bestand mit 203 Tests ohne Auslassungen.

- AVPlay erhält nach dem Öffnen der Quelle nach Möglichkeit ein Nachpufferziel von 12 Sekunden. Das Startpufferziel bleibt auf dem Standard des Geräts. Die Auswirkung auf Videostart, Nachladen und Spulzeit muss auf Hardware gemessen werden.
- Ab 0.1.59 wiederholt Smairys die Quellenabfrage einmal nach einem vorübergehenden Netz- oder Serverfehler. Fehlerhinweise unterscheiden die Antworten vor dem AVPlay-Start. Wird die Abfrage abgebrochen oder die Sitzung gewechselt, entfällt die Wiederholung.
- Nach 18 Sekunden Vorbereitung oder 25 Sekunden Nachpuffern bietet der Player einen neuen Start an. Nach einem Direktwiedergabefehler kann der Benutzer eine HLS-Quelle anfragen. Die alternative Quelle wird nur bei Bedarf angefordert. Der Fortschritt bleibt auf der bestätigten Position.
- Mehrere ±10-Sekunden-Eingaben während eines laufenden Sprungs werden in einem Ziel zusammengefasst. AVPlay erhält den Folgesprung erst nach dem vorherigen Rückruf und der Pufferung. Längere Sprünge zeigen einen Hinweis. Der native Player bleibt während eines offenen Sprungs geschützt.

## Abnahme am Gerät

Mit demselben Film und derselben Ausgangsposition jeweils Startzeit, Hänger und Anzahl sowie Dauer der Pufferpausen in WLAN und LAN vergleichen. Rücksprung sofort und als Folge von drei Eingaben prüfen. Einen begonnenen Film über die alternative Quelle erneut öffnen und die Rückkehr zur letzten bestätigten Position kontrollieren. Die automatisierten Tests verwenden einen simulierten AVPlay-Adapter.
