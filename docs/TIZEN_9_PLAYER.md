# Player-Testzweig für Tizen 9

`tizen-9` baut auf dem Laufzeitstand 0.1.57 auf und bleibt ES5-kompatibel. Der Build 0.1.58 ist für den 75-Zoll-Neo-QLED mit Tizen 9.0 vorgesehen. Bei einer Installation werden vorhandene Profile über dieselbe App-ID weiterverwendet.

- AVPlay erhält nach dem Öffnen der Quelle nach Möglichkeit ein Nachpufferziel von 12 Sekunden. Das Startpufferziel bleibt auf dem Standard des Geräts. Die Auswirkung auf Videostart, Nachladen und Spulzeit muss auf Hardware gemessen werden.
- Nach 18 Sekunden Vorbereitung oder 25 Sekunden Nachpuffern bietet der Player einen neuen Start an. Nach einem Direktwiedergabefehler kann der Benutzer eine HLS-Quelle anfragen. Die alternative Quelle wird nur bei Bedarf angefordert. Der Fortschritt bleibt auf der bestätigten Position.
- Mehrere ±10-Sekunden-Eingaben während eines laufenden Sprungs werden in einem Ziel zusammengefasst. AVPlay erhält den Folgesprung erst nach dem vorherigen Rückruf und der Pufferung. Längere Sprünge zeigen einen Hinweis. Der native Player bleibt während eines offenen Sprungs geschützt.

## Abnahme am Gerät

Mit demselben Film und derselben Ausgangsposition jeweils Startzeit, Hänger und Anzahl sowie Dauer der Pufferpausen in WLAN und LAN vergleichen. Rücksprung sofort und als Folge von drei Eingaben prüfen. Einen begonnenen Film über die alternative Quelle erneut öffnen und die Rückkehr zur letzten bestätigten Position kontrollieren. Die automatisierten Tests verwenden einen simulierten AVPlay-Adapter.
