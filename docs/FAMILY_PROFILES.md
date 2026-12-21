# Familienprofile in Smairys Connect

Entwurf für die Umsetzung. Das TV-Redesign für bestehende Profilauswahl und Filmvorschläge ist davon unabhängig.

## Handy und Fernseher verbinden

```mermaid
flowchart TD
  TV["TV: Profil → Smairys Connect"] --> QR["QR mit dem Handy scannen"]
  QR --> HOME["Handy: Connect · verbunden mit dem TV"]
  QR -->|Code abgelaufen| NEWQR["Am TV neuen Code öffnen"]
  NEWQR --> QR
  HOME --> ID{"Eigene Jellyfin-Identität bestätigt?"}
  ID -->|Ja, etwa über die Anmeldekopplung| LOAD["Eigenes Smairys-Profil laden"]
  ID -->|Nein| ICON["Avatar-Icon: Mein Profil"]
  ICON --> AUTH["HTTPS: Mit meinem Jellyfin-Konto anmelden"]
  AUTH -->|Bestätigt| LOAD
  AUTH -->|Abbrechen| REMOTE["Connect-Fernbedienung mit Avatar-Icon"]
  REMOTE -->|Mein Profil| ICON
  LOAD --> FIRST{"Einrichtung schon abgeschlossen oder auf später verschoben?"}
  FIRST -->|Nein| FORM["Einrichtung: Name · Bild · Banner · Farbe"]
  FIRST -->|Ja| READY["Connect-Fernbedienung mit Avatar-Icon"]
  FORM -->|Speichern oder Später, vom Server bestätigt| READY
  FORM -->|Verbindung verloren| AGAIN["Entwurf behalten · erneut versuchen"]
  AGAIN --> FORM
  READY -->|Mein Profil| EDIT["Profil bearbeiten · Vorschau"]
  EDIT -->|Speichern oder Abbrechen| READY
  EDIT -->|Berechtigung abgelaufen · Entwurf bleibt| AUTH
```

In der Einrichtung steht oben eine Vorschau aus Banner, rundem Avatar und Name. Darunter folgen **Anzeigename**, **Profilbild auswählen**, **Banner auswählen** und eine kleine Farbpalette. Bild und Banner sind optional. Ohne Bild verwendet der Avatar die Initiale. **Speichern** übernimmt die Gestaltung, **Später** merkt sich die Entscheidung für dieses Konto. Danach ist **Mein Profil** über das Avatar-Icon in der Handy-Kopfleiste erreichbar. Bei einem Fehler bleiben Entwurf und zuletzt gespeichertes Profil erhalten. Angaben zur Freigabe des Sehverlaufs gehören in einen eigenen Bereich, der standardmäßig ausgeschaltet ist.

### Gast am zweiten Fernseher

Der QR-Code koppelt die Fernbedienung an den Fernseher. Die bestehende Connect-Kopplung weist das Handykonto nicht nach. Auch Quick Connect speichert derzeit nur das Ergebnis der Autorisierung. Es kann die Profilberechtigung erst ausstellen, wenn der Server während der vorübergehenden Anmeldung die Jellyfin-Identität verifiziert und sie einem einmaligen, an die HTTPS-Anwendung gebundenen Austausch zuordnet. Andernfalls meldet sich die Besucherin bei **Mein Profil** mit ihrem eigenen Jellyfin-Konto an. Sie kann ihr Profil anlegen oder bearbeiten, während der Fernseher weiter Profil A als aktives Wiedergabeprofil zeigt. Erst der ausdrückliche und am TV bestätigte Wechsel auf die Besucherins Jellyfin-Sitzung ändert, wem die nächste Wiedergabe zugeordnet wird. Beim regulären Profilwechsel während eines Films muss dessen Sitzung beendet und der neue Kontext separat geöffnet werden.

## Wo die Familie am TV sichtbar wird

**Filmvorschau.** Unter den Wiedergabeaktionen und vor der Besetzung steht bei verfügbaren Freigaben eine kompakte Zeile **In der Familie**. Bis zu drei Avatare und gegebenenfalls `+N` stehen außerhalb des Filmplakats. OK öffnet die vollständige Liste mit Avatar, Name und **Gesehen**. Ein Druck nach unten erreicht aus den Filmaktionen die Zeile und danach die Besetzung. Hoch kehrt zur Filmaktion zurück. Zurück aus der Liste fokussiert die Filmzeile. Ohne Freigaben bleibt der bisherige Weg direkt zur Besetzung. Späte Ergebnisse dürfen den Fokus und die sichtbare Position der Besetzung nicht verschieben. Auf knappem TV-Layout erscheint die Zeile gegebenenfalls erst beim erneuten Öffnen der Vorschau. Nach einem Widerruf werden die betroffenen Avatare auch aus der geöffneten Liste entfernt. Wird sie dadurch leer, kehrt der Fokus zur vorherigen Filmaktion zurück.

**Profilmenü.** **Familienprofile** öffnet die freigegebenen Profile. OK auf einem Avatar öffnet Banner, Name und freiwillig geteilte, für den Betrachter verfügbare zuletzt gesehene Filme. Links und rechts blättern durch die Avatare, runter führt zu den Filmkarten. Zurück springt zur aufrufenden Kachel. Eine Familienprofilseite ist lesend. Der bestehende Profilwähler bleibt der Einstieg zum Wechseln einer angemeldeten Sitzung.

**Wiedergabe.** Die Anzeige bleibt in der Filmvorschau und im Profilmenü. Im Player bleibt das HUD auf Wiedergabe und Spulen ausgerichtet.

## Technischer Vertrag

| Baustein | Zuständigkeit |
| --- | --- |
| Identität | serverseitig bestätigte Jellyfin-ID plus stabile Server-ID. Jellyfin bleibt für Anmeldung und Medienrechte zuständig |
| Connect | kurzlebige Kopplung an einen Fernseher. Für **Mein Profil** getrennte, begrenzte Sitzung über HTTPS. Ein vorhandener Connect-Token darf keine Profilrechte erben |
| Gestaltung | Smairys speichert die Profilfelder und den Einrichtungsstatus pro Konto zentral, etwa in SQLite. Revisionsprüfung verhindert stilles Überschreiben bei parallelen Änderungen |
| Bilder | eigene Uploads für Avatar und Banner mit Grenzen für Format, Dateigröße und Abmessungen. Serverseitig neu codieren. Bilder nur für das eigene Konto und ausdrücklich berechtigte Familienprofile ausliefern |
| Aktivität | für die erste Ausbaustufe nur nach einem tatsächlichen eigenen Wiedergabeereignis nach der Freigabe erfassen. **Gesehen** erfordert einen frisch bestätigten Jellyfin-Status und einen belegbaren neuen Sehvorgang. Eine alte oder manuell gesetzte Gesehen-Markierung reicht allein nicht aus. Angefangene Filme und laufende Wiedergabe bleiben separate, optionale Freigaben |
| Zugriff | beim Lesen Familienzugehörigkeit, aktuelle Freigabe und Filmzugriff prüfen. Widerruf entfernt die Anzeige. Ausfall zeigt keinen alten Verlauf. Fremde Sitzungstoken bleiben vom Handy und TV getrennt |

Die erste Ausbaustufe erfasst freiwillig freigegebene Ereignisse ab Freigabe, ohne eine komplette Jellyfin-Vorgeschichte oder Wiedergaben aus anderen Clients zu versprechen. Einrichtung, Wiedergabe und Freigabe haben getrennte Zustände. Ein eigenes Profil anlegen darf jederzeit möglich sein, auch wenn gerade ein anderes Familienmitglied den TV verwendet.

## Abnahmeszenarien

- Ein Gast verbindet sein Handy mit dem zweiten Fernseher, bearbeitet sein eigenes Profil und sieht dieselbe Gestaltung bei einer späteren Kopplung an einem zweiten TV. Profil A bleibt bis zu einem bestätigten Wechsel das Wiedergabeprofil.
- **Später** unterdrückt die automatische Einrichtung nach bestätigter Speicherung. Ein Profil kann danach über das Avatar-Icon bearbeitet werden.
- Abgelaufener QR-Code, abgebrochene Anmeldung, fremde Profil-ID und abgelaufene Profilberechtigung gewähren keinen Zugriff auf den Editor. Die Connect-Fernbedienung bleibt bei abgebrochener optionaler Anmeldung benutzbar.
- Fehlerhafte Bilder, zwei gleichzeitige Bearbeitungen und ein Verbindungsabbruch lassen das letzte gespeicherte Profil intakt.
- Ein privater, widerrufener oder für den Betrachter unsichtbarer Titel erscheint weder im Profil noch in der Filmzeile. Beim Wechsel des TV-Profils darf keine verspätete Antwort die vorherigen Daten anzeigen.
