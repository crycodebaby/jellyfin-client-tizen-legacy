# Fokus-Maps der TV-Oberfläche

Stand: lokaler Quellstand mit horizontaler Kopfnavigation. Dies ist eine Beschreibung des Ist-Verhaltens mit ausdrücklich getrennten Zieländerungen. Kein Laufzeitcode. Nach Navigationsänderungen mit `move`, dem `keydown`-Handler in app.js und den Verhaltenstests abgleichen.

**Nachweise:** B = mit Browser und Pfeiltasten beobachtet; Q = aus Quellcode abgeleitet; T = isolierter Verhaltenstest. Die Browserprüfung nutzte 1920×1080 und eine vorhandene Anmeldung. Kein neuer TV-Test, kein echter Filmstart, keine Änderung an Benutzerkonten oder Wiedergabefortschritt. Private Namen und Medien sind abstrahiert.

## 1. Hauptnavigation und Start

```mermaid
flowchart LR
  N[Kopfleiste: aktiver Bereich] -->|runter auf Start| H[Weiterschauen oder erste Kachel]
  N -->|oben auf Start| P[Profil]
  P -->|links| M[Merkliste]
  M -->|rechts| P
  P -->|unten auf Start| H
  P -->|rechts bei Update| U[Download]
  U -->|links| P
  H -->|links am ersten sichtbaren Film ohne Vorgängerseite| N
  H -->|oben in erster Reihe ohne Tipp| N
  H -->|oben mit sichtbarem Tipp| T[Banneraktion]
  T -->|unten| H
  H -->|unten von Weiterschauen| K[Zuletzt hinzugefügt oder Old but Gold]
  K -->|OK| R[Neue Filme oder Klassiker]
  R -->|Zurück| K
```

T: Runter von Start fokussiert „Weiterschauen“ oder bei leerer Reihe „Zuletzt hinzugefügt“. Runter von „Weiterschauen“ erreicht die waagerecht nächste Kachel. OK auf „Zuletzt hinzugefügt“ öffnet die vorhandene Filmreihe. „Old but Gold“ öffnet eine eigene Ansicht mit Filmen bis einschließlich 2007. Zurück führt zur jeweiligen Kachel. Die Rückkehr zur ersten Reihe zeigt die Begrüßung. Oben erreicht die Banneraktion, sofern vorhanden, sonst den aktiven Menüpunkt. Am linken Rand einer weitergeblätterten Heimreihe lädt links die Vorgängerseite.

Links und rechts wechseln den Fokus in der Kopfleiste. OK aktiviert den Bereich. Runter betritt den aktuell geöffneten Inhalt und stellt die letzte noch sichtbare Karte wieder her. Die aktive Seite hat eine Linie. Ein eigener Rahmen zeigt den Fokus. Q: `move`, `activate`, `headerContentTarget`.

Vom Sammlungsvorschlag führt Rechts zum Ausblenden-Symbol und Links zurück zum Vorschlag. OK auf dem Symbol entfernt den lokalen Vorschlag und gibt den Fokus an die erste verfügbare Filmkarte zurück. T: `home-integration.test.cjs`.

T: Download erscheint nur bei einer verfügbaren oder laufenden Aktualisierung. OK beauftragt den PC. Wenn das Symbol ausgeblendet wird, fällt dessen Fokus auf das Profil zurück. [TV-Updates](TV_UPDATES.md).

## Gemeinsame Suche unter Filme ab 0.1.50

„Alle“ durchsucht Filmtitel und Schauspieler mit derselben Eingabe. Runter aus dem Suchfeld erreicht die erste Filmkarte oder bei fehlenden Filmtreffern eine Person. Runter von einer Filmkarte erreicht die horizontal nächste Person, Hoch von dort führt zu den Filmen oder zum Suchfeld. Rechts am letzten Personentreffer lädt die nächste Fünfergruppe, Links am ersten Treffer einer späteren Gruppe die vorherige. Links am absoluten Anfang führt zur Kopfleiste. OK öffnet die Personenseite. Zurück stellt Suchbegriff, Personengruppe und ausgewählte Karte wieder her. Die beiden Abfragen haben getrennte Fehleranzeigen, der Schauspielerabruf besitzt eine Wiederholaktion. Verspätete Antworten einer älteren Eingabe werden verworfen. T: discovery-integration.test.cjs.

## 2. Filme und Sammlungsinhalt

```mermaid
flowchart TD
  N[Kopfleiste] -->|runter| F[Suche oder Filter]
  C -->|links innerhalb der Fünfergruppe| L[Vorgängerkarte]
  C -->|links am ersten Film| N
  C -->|rechts am letzten Film mit weiteren Treffern| NEXT[Nächste Fünfergruppe, erster Film]
  C -->|unten mit weiteren Treffern| BELOW[Nächste Gruppe, gleiche Spalte soweit möglich]
  C -->|oben mit Vorgängern| ABOVE[Vorgängergruppe, gleiche Spalte]
  C -->|oben ohne Vorgänger| F[Kopfzeilenfilter]
  F -->|oben| N
  F -->|unten| FIRST[Filmkarte oder sichtbare Wiederholaktion]
  C -->|OK| D[Filmdetail]
  D -->|Zurück| C
```

T: horizontales Weiterblättern über mehrere Gruppen und Rückkehr nach Detail. Links vom ersten Film erreicht den aktiven Menüpunkt. Runter kehrt zur zuvor fokussierten Karte zurück.

Unter Filme führt runter von der Kopfleiste zu „Suche“. Bei fehlgeschlagenem Laden führt runter direkt zu „Erneut versuchen“. Hoch von der ersten Filmreihe und runter von der Filterleiste wählen das Ziel mit der nächstliegenden horizontalen Mitte. Während des Ladens bleibt der Fokus beim gewählten Filter. Ein abgeschnittener Wert erscheint bei Fokus vollständig unter der Leiste. Scheitert das Laden der leeren Filmliste, führt runter von einem Filter zu „Erneut versuchen“. Während der Wiederholung bleibt der Fokus auf der Aktion „Lädt …“. Das Symbol dreht sich nur im vollen Bewegungsmodus. Bei einem erneuten Fehler zeigt die Aktion wieder „Erneut versuchen“. Nach erfolgreicher Wiederholung geht es zur ersten Filmkarte, sofern die Aktion noch fokussiert ist. Die Filmfilter bleiben beim Hauptseitenwechsel in derselben Sitzung erhalten. Zurück aus dem Suchfeld stellt auch die Filmgruppe und den Sucheinstieg wieder her. Das Reset-Symbol gibt den Fokus nach OK an „Status“ zurück. T: `ui.test.cjs`, `discovery-integration.test.cjs`.

Status, Zeitraum und Sortierung öffnen eine vertikale Auswahl auf dem aktuellen Wert. Hoch und runter bewegen den Fokus. OK übernimmt sofort, Zurück schließt ohne Änderung. Beide Wege kehren zum jeweiligen Filter zurück.

Die räumliche Navigation im Genreraster ist in Abschnitt 4 beschrieben.

Q: Im Bereich Filme bringt Zurück von einer Filmkarte den Fokus zur Kopfleiste. Im Sammlungsinhalt führt Zurück dagegen zur Sammlungsliste und zur Ursprungskarte. Links am ersten Film bleibt der gemeinsame sichere Weg. Die senkrechte Anzeige am Rand zeigt verfügbare Reihen, verbliebene Einträge und das Ende. Bei Fokus auf der letzten Karte einer vollen Reihe erscheint zusätzlich der Rechtspfeil für den Sprung zur nächsten Reihe. Start und Suche verwenden einen waagerechten Positionsmarker. Die Anzeigen selbst sind keine Fokusziele. Scheitert ein angeforderter Reihenwechsel, bleibt der Film fokussiert und dieselbe Richtung wiederholt die Anfrage.

Q: In einer leeren Merkliste führt runter von der Kopfleiste direkt zu „Filme entdecken“. Verzögerte Antworten lassen den gewählten Menüpunkt oder Filter fokussiert.

Gesehene Filme haben einen kleinen grünen Haken im Metadatenbereich unter dem Poster. Das Symbol hat keinen eigenen Fokuspunkt. Der Kartenname enthält den Status für assistive Bedienung.

## 3. Schauspielerfilter: zwei Reihen mit je drei Karten

```mermaid
flowchart TD
  S[Optionale Suche] -->|unten in Filme| AZ[Buchstabenauswahl]
  AZ -->|unten| A1[Portrait 1]
  S -->|unten ohne Buchstabenauswahl| A1
  A1 <-->|links / rechts| A2[Portrait 2]
  A2 <-->|links / rechts| A3[Portrait 3]
  A1 <-->|unten / oben| A4[Portrait 4]
  A2 <-->|unten / oben| A5[Portrait 5]
  A3 <-->|unten / oben| A6[Portrait 6]
  A4 -->|unten| ACT[Weitere, Vorherige oder Filter aufheben]
  A5 -->|unten| ACT
  A6 -->|unten| ACT
  ACT -->|oben| KEEP[Gemerkter Platz im Raster]
  ACT <-->|links / rechts| OTHER[Weitere Fußaktionen]
```

B/T: „Weitere“ und „Vorherige“ haben feste Plätze. OK behält den Fokus beim Blättern. Am Seitenende bleibt die Taste sichtbar und deaktiviert. Oben führt zur gemerkten Rasterposition, auf einer Teilseite bei Bedarf zur letzten verfügbaren Karte. Unter Filme ist über der ersten Reihe der Buchstabenfilter erreichbar. OK auf einem Portrait wählt den Darsteller, Escape schließt zum Filterauslöser.

## 4. Genre-Dialog

```mermaid
flowchart LR
  G[Gemerkte Kachel im Dreierspaltenraster] <-->|Richtung innerhalb des Rasters| GN[Andere Genres]
  G -->|rechts am Rasterrand| APPLY[Anwenden]
  APPLY -->|links| G
  APPLY <-->|oben / unten| CLEAR[Auswahl leeren]
  CLEAR <-->|oben / unten| CANCEL[Abbrechen]
  CANCEL <-->|bei Ladefehler| RETRY[Erneut versuchen]
```

B/T: Öffnen fokussiert das erste gewählte Genre oder die erste Kachel. Beim Erstladen ohne Kacheln startet der Fokus auf „Abbrechen“. Eine verspätete Antwort lässt die gewählte Aktion stehen. Nur nach erfolgreicher Wiederholung mit weiterhin fokussiertem „Erneut versuchen“ wechselt der Fokus zur gemerkten Kachel oder bei leerem Ergebnis zu „Abbrechen“. Links aus der Aktionsspalte führt zur gemerkten Kachel. OK markiert ein Genre, „Anwenden“ übernimmt die Auswahl und Zurück verwirft den Entwurf. T: `discovery-integration.test.cjs`.

## 5. Profil und Einstellungen

```mermaid
flowchart TD
  P[Profil oben rechts] -->|OK| ACTIVE[Aktive Profilkachel]
  ACTIVE <-->|links / rechts| USERS[Weitere gespeicherte Profile]
  USERS -->|runter| ADD[Profil hinzufügen]
  ADD -->|hoch| USERS
  ADD <-->|Steuerkreuz| SETTINGS[Kontowerkzeuge und Einstellungen]
  SETTINGS -->|OK| URL[Serveradresse]
  URL -->|unten| CHECK[Verbindung prüfen]
  CHECK <-->|links / rechts| BACK[Zurück im Dialog]
  CHECK -->|unten| MOTION[Aktuelle Bewegungseinstellung]
  BACK -->|unten| MOTION
  MOTION -->|unten| FORGET[Gespeicherte Anmeldung löschen]
```

Gespeicherte Profile liegen in einer waagerechten Avatarreihe. Runter öffnet den Fokusweg zu den Kontowerkzeugen, Hoch von deren erster Reihe kehrt zum letzten Avatar zurück. Die Werkzeuge haben drei Spalten. In Einstellungen öffnet „Profile einzeln abmelden“ ebenfalls eine horizontale Profilreihe. Links und rechts wählen das jeweilige Profil, Hoch führt zur Überschriftaktion zurück. Die Bewegungsauswahl nutzt weiterhin links und rechts.

Q: Escape schließt `connection` insgesamt über `closeConnection` und stellt den ursprünglichen Fokus wieder her; der sichtbare Zurück-Button in Einstellungen kehrt dagegen ins Profil zurück. Diese beiden Bedeutungen bei einer Überarbeitung vereinheitlichen oder bewusst erklären.

## 6. Filmdetail und Besetzung

```mermaid
flowchart TD
  CARD[Filmkarte] -->|OK| PLAY[Abspielen oder Fortsetzen]
  PLAY <-->|links / rechts| ACTIONS[Weitere sichtbare Detailaktionen]
  PLAY -->|unten| CAST[Erste oder gemerkte Besetzungskarte]
  ACTIONS -->|unten| CAST
  CAST -->|oben| PLAY
  CAST <-->|links / rechts, mit Seitenwechsel| CASTNEXT[Weitere Besetzung]
  CAST -->|OK| PERSON[Personenseite]
  PERSON -->|Zurück über actorOrigin| DETAIL[Ursprüngliches Filmdetail]
```

B/T: Detail öffnet mit Abspielen. Unten führt zur ersten oder gemerkten Karte. Während eine sichtbare Besetzungsleiste noch leer ist, bleibt der Fokus bei unten auf der Detailaktion. OK öffnet die Personenseite. Zurück stellt die Person und ihre Fünfergruppe wieder her, auch aus dem vorgeschlagenen nächsten Sammlungsfilm. Wurde der Fokus während des Abrufs aktiv verschoben, bleibt er auf der aktuellen Aktion. Oben aus der Besetzung führt zur Hauptaktion. Oben von einer Filmaktion erreicht den runden Zurück-Pfeil oberhalb des Posters; runter vom Pfeil führt zur Hauptaktion. Links und rechts wechseln an der Gruppengrenze direkt zur benachbarten Person. An den absoluten Listenenden bleibt der Fokus stehen. Pfeile sind reine Hinweise. Der Positionsbalken und die Restzahl stehen im rechten Randbereich. Am Ende bleibt der Positionsbalken mit „Ende“ sichtbar. Porträts messen 224 × 211 Pixel. Filmrollen stehen unter den Namen. Abgeschnittene Namen und Rollen werden im Fokus oberhalb der Porträts ausgeschrieben. T: `integration.test.cjs`.

Q: Detail + Zurück → Ursprungskarte. Lesedialog ist eigener Zustand; hoch/runter scrollt Text, Zurück schließt ihn. Auf der Personenseite richtet sich „Zurück“ nach dem Einstieg aus Film, Suche oder Start. Aus der Suche führt es zur ausgewählten Person und erhält den Suchbegriff. Vom Zurück-Button erreicht Runter die Biografie, falls sie gekürzt wurde, oder direkt die Filme. In der vollständigen Biografie scrollen Hoch und Runter. Zurück stellt den Fokus auf „Biografie lesen“ wieder her.

Bei vorhandener Regie führt Hoch von den Filmaktionen zur ersten Regieperson. Links und rechts wechseln die Namen. Randpfeile zeigen verdeckte Einträge. Hoch von Regie erreicht den Zurück-Pfeil, runter führt zu „Abspielen“. Runter von den Filmaktionen erreicht die Besetzung. OK auf einem Regienamen öffnet dessen Regie-Filmografie. Zurück stellt den Regienamen wieder her, auch wenn die Person zugleich in der Besetzung steht. Die Vorschau überspringt die Regiezeile bei fehlenden Angaben.

Auf Regie- und Schauspielerseiten, in der Staffeln- und Episodenansicht sowie bei „Old but Gold“ führt Runter aus der Kopfleiste zum sichtbaren Zurück-Pfeil. Hoch von der ersten Kartenreihe oder von „Erneut versuchen“ führt ebenfalls zum Pfeil. In einer Personenansicht führt Links von „Biografie lesen“ zum Pfeil.

## 7. Player und Anmeldung: gesonderte Prüfgrenze

Die folgenden Regeln wurden in dieser Runde nicht am echten Player oder an der TV-Tastatur bedient. Quellen: `keydown`, `showLogin`, `startLoginQuick`, Player- und Login-Tests.

- Anmeldung: hoch/runter durch sichtbare Login-Elemente. Enter auf Benutzername → Passwort; Enter auf Passwort → Anmeldung; im Serverfeld → Server speichern. QR- und Passwortpfad müssen unabhängig verfügbar bleiben. Wiederherstellung einer gespeicherten Sitzung nicht durch einen falschen Ladezustand blockieren.
- Player mit ausgeblendetem HUD: links/rechts zeigt Steuerung und springt unmittelbar ±10 Sekunden. Sichtbares HUD: links/rechts wechselt die Playeraktionen, OK aktiviert sie.
- Bei einem transkodierten Stream verschieben Links und Rechts den Zielzeiger mit kürzeren Schritten. Halten beschleunigt weiter. Erst OK startet den Sprung. Beim Verlassen der Zeitleiste wird ein unbestätigtes Ziel verworfen.
- Bei ausgeblendetem HUD zeigt Hoch die Steuerung mit Fokus auf Play/Pause. Das nächste Hoch führt zum Zurück-Pfeil links oben, auch wenn das Clip-Symbol sichtbar ist. Rechts vom Pfeil erreicht das Clip-Symbol, sofern verfügbar. Links vom Clip-Symbol führt zum Pfeil. Runter vom Pfeil erreicht Play/Pause, runter vom Clip-Symbol die Zeitleiste. Rechts nach der letzten sichtbaren Playeraktion erreicht die Zeitleiste. Auf der Zeitleiste verschieben Links und Rechts den Zielzeiger sofort. Halten beschleunigt die Auswahl. Nach 200 ms ohne weitere Pfeileingabe oder mit OK springt der Player zum Ziel. Ein laufender Sprung wird abgeschlossen und danach das neueste gesendete Ziel übernommen. Zurück verwirft eine noch nicht gesendete Auswahl. OK ohne neue Auswahl pausiert oder setzt fort. Runter von der Zeitleiste führt zur letzten sichtbaren Playeraktion.
- Native Spultasten starten beschleunigte Sprünge; OK oder Zurück beendet zuerst das Spulen. Reguläres Zurück beendet sonst den Player.
- Bei einem fehlgeschlagenen Fortsetzen erhält der Neuversuch den Fokus. OK versucht erneut, die gespeicherte Position zu erreichen. Rechts führt zu „Von Anfang an“. Die obere Zurück-Aktion und die Zurück-Taste bleiben erreichbar.
- Clip-Zeitlinie: links/rechts verschiebt die Auswahl, wiederholte Eingaben vergrößern den Schritt. Hoch/runter wechselt Markieren/Speichern entsprechend Bereitschaft; Zurück verlässt zuerst die Clipauswahl.

T: Login, QR-Ausfall, gespeicherte Sitzung, Profilwechsel und horizontale Playersteuerung in zehn ausgewählten Tests bestanden. Dies bestätigt keine native Videowiedergabe im Desktop und keine TV-Tastaturgeometrie.

## Änderungen prüfen

### Private TV-Updates

Start → Hoch zum Profil → Rechts zum verfügbaren Download-Symbol → OK. Während Prüfen, Installieren und Starten liegt der Fokus auf der zentralen Statusanzeige; wiederholtes OK erzeugt keinen zweiten Auftrag. Bei einem bestätigten Fehler erhält „Zur Mediathek“ den Fokus. Nach längerem Verbindungsverlust ist dieselbe Rückkehr möglich, ohne den möglicherweise weiterlaufenden PC-Installer als abgebrochen darzustellen. Zurück oder OK schließt dann die Anzeige und stellt den sichtbaren Ausgangsfokus wieder her. Nach erfolgreichem App-Neustart bleibt die Startseite nutzbar; die Bestätigung ist eine kurze Meldung. Der technische Update-Pfad ist auf dem ersten Tizen-2.4-TV bestätigt; diese neue Darstellung wurde bislang in der Vorschau geprüft.

Bei einem geänderten Fokuspfad jeweils Eingang, vier Richtungen, OK, Zurück, leere Liste, letzte Teilreihe, langsame Antwort und Rückkehr prüfen. Relevante Tests: `horizontal-navigation.test.cjs`, `profiles.test.cjs`, `login-screen.test.cjs`, `player-navigation.test.cjs`, zusätzlich je nach Änderung Discovery-, Home- und UI-Tests.

Prioritäten und Akzeptanzkriterien: [TV-UX-Analyse](TV_UX_REVIEW.md).
