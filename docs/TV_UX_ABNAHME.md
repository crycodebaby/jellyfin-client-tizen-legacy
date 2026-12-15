# TV-UX-Rat und Geräteabnahme

Die horizontale Kopfleiste und die überarbeiteten TV-Seiten sind in beiden Build-Varianten mit synthetischen Jellyfin-Daten im Browser geprüft. Auf dem ersten Tizen-2.4-Gerät bestätigte der Nutzer in 0.1.67 Fokus, Pfeile, Listenende und einen spürbar schnelleren Seitenwechsel. Als Ausnahme meldete er die Wartezeit auf die Besetzung. Die Geräteabnahme auf Tizen 9 und die unabhängige Neubewertung bleiben getrennte Nachweise. Die aktuellen Wege stehen in den [Fokus-Maps](TV_FOCUS_MAPS.md). Installationsnachweise stehen im [Tizen-Leitfaden](TIZEN_BUILD.md).

## Ablauf für künftige Reviews

Die Projektleitung grenzt die Aufgabe ein und entscheidet über Änderungen und Freigabe. Eine unabhängige UI/UX-Prüfung erhält den Entwurf oder die Version, die Zielgeräte, Aufgaben und Bewertungsrubrik. Sie bekommt weder eine gewünschte Note noch bisherige Bewertungen. Der Gerätecheck liefert die beobachtbaren Ergebnisse mit Fernbedienung am älteren Samsung mit Tizen 2.4 und am 75″ Neo QLED. Diese Rollen können pro Runde unterschiedlich besetzt werden.

„Stelle den Rat zufrieden“ bedeutet: unabhängige Erstkritik einholen, Befunde nach Auswirkung sortieren, kritische Befunde beheben und eine erneute Bewertung mit Belegen einholen. Befunde erhalten jeweils eine Punktzahl, einen konkreten Fehler oder beobachteten Vorteil, eine Prüfmethode und den Belegstatus. Entwurf, Browser mit Tastatur und TV mit Fernbedienung separat kennzeichnen. Fehlende Belege offen lassen. Fokusfallen, verlorene Auswahl und unlesbare Zustände sind Freigabeblocker.

| Kategorie | Zu prüfender Nachweis |
| --- | --- |
| Orientierung | Vom Start zu Filmen, Suche und Genre ohne Einweisung. |
| D-Pad und Fokus | Rasterränder, letzte Teilreihe, Anwenden, Zurück, wiederholte Eingaben und Fokuswiederherstellung. |
| Lesbarkeit | Deutsche Langformen und aktive Filterwerte aus etwa fünf bis sechs Metern. |
| Iconverständlichkeit | Motive ohne Erklärung zuordnen und im Kontext mit sichtbarem Text prüfen. |
| Auswahl und Rückmeldung | Zwei Genres markieren, Auswahl prüfen, übernehmen, abbrechen und leeren. |
| Robustheit | Laden, leere Liste, Fehler, spätes Ergebnis und Kontowechsel. |
| Layout und Ruhe | Ein sichtbarer Fokus, stabile Geometrie, freie Poster und ruhige Farbverteilung. |

Bewertung von 1 bis 10. Um 5 funktioniert der Weg mit deutlicher Reibung. Um 7 ist er im Normalfall klar und hat relevante Schwächen. Um 9 ist er in den relevanten Fällen klar und auf den Zielgeräten belegt. Die Projektleitung prüft jede Kategorie einzeln.

## Prüfrunde für die horizontale Navigation

Ein unabhängiger Prüfer bewertete die aktuelle Desktop-Vorschau mit 8/10 insgesamt und 8/10 für die Scroll-Navigation. Er durchlief mit synthetischen Jellyfin-Antworten alle 249 Reihen eines Katalogs mit 1.244 Filmen und prüfte Restzahlen, Position und den gehaltenen Fokus am Listenende. Als verbleibende Schwächen nannte er kleine Randbeschriftungen, den Abstand des Endhinweises zur kurzen letzten Gruppe und den nur impliziten Rückweg zur Kopfleiste. Die positive Nutzerprüfung auf dem ersten Legacy-TV bestätigt Verständlichkeit am Gerät im getesteten Ablauf. Sie ersetzt die unabhängige Gesamtwertung nicht.

- Von Start nach rechts durch Filme, Sammlungen und Merkliste gehen. Den Fokusrahmen vom Strich unter der aktiven Seite unterscheiden. Erst OK öffnet die fokussierte Seite. Runter betritt den Inhalt, Zurück führt zur Kopfleiste.
- Einen Film mit langer Titelzeile öffnen. Handlung lesen, zurück zur Filmvorschau gehen und in der Besetzung weiterblättern. Über eine Person zur Schauspieler- oder Regieseite wechseln und dieselbe Filmkarte wiederfinden.
- In Suche und Sammlungen je ein einzelnes und mehrere Ergebnisse prüfen. Eine leere Merkliste öffnen und „Filme entdecken“ ausprobieren. In Filmreihen müssen Titel, Jahr und Status lesbar bleiben und vom folgenden Poster getrennt sein.
- Start und Suche waagerecht durch mindestens drei Gruppen blättern. Im Filmkatalog, in Sammlungen, in der Merkliste und in einer Filmografie mit Hoch und Runter prüfen, dass der senkrechte Positionsmarker mitwandert. Am Anfang, in der Mitte und am Ende müssen die jeweils verfügbaren Richtungen erkennbar sein. An der fünften Karte führt auch Rechts zur nächsten Reihe. Beim fehlerhaften Nachladen bleibt der Fokus auf der Filmkarte und dieselbe Pfeiltaste wiederholt den Versuch.
- Mit der Fernbedienung an einem alten Tizen-2.4-Gerät und am Tizen-9-Gerät aus typischem Sitzabstand prüfen. Je Gerät einen Film starten, vorspulen, zur Filmvorschau zurückkehren und später fortsetzen. Gerätemodell, Build und Ergebnis protokollieren.

## Prüfrunde für Filme und Besetzung

Mit synthetischen Jellyfin-Antworten bei 1920 × 1080 geprüft. Die erste Filmladung absichtlich verzögern und scheitern lassen. Von „Filme“ rechts zur Suche gehen, runter drücken und prüfen, dass der Fokus beim Laden stehen bleibt. Bei sichtbarer Wiederholaktion runter und OK drücken. Zwischen einer Filmkarte der ersten Reihe und dem räumlich nächsten Filter wechseln. Einen langen Filterwert vollständig lesen und zwischen „Filme“ und „Merkliste“ wechseln. Die Filter müssen erhalten bleiben.

Im Genreraster den ersten Abruf und einen späteren Abruf ausfallen lassen. Eine bewusst gewählte Aktion behält bei später Antwort den Fokus. Der lange Name einer fokussierten Kachel und der Nachladefehler bleiben zugleich sichtbar. Mit echten Jellyfin-Daten sind die Ergebnisse einer Mehrfachauswahl noch zu prüfen.

In der Besetzung die Schritte 5 ↔ 6, oben und zurück zur gemerkten Person, eine kurze Endgruppe, lange Namen und fehlende Portraits prüfen. Die Rückkehr aus einer Personenseite mit verzögerter Filmdetailantwort darf eine bewusste Fokusbewegung nicht überschreiben. Auch den Weg über den vorgeschlagenen nächsten Sammlungsfilm prüfen. Am Fernseher aus Sitzabstand besonders auf Pfeile, Restzahl, Namenszeile, Filterbeschriftungen und Genre-Icons achten.
