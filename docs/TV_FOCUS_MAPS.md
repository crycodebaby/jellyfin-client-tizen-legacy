# Fokus-Maps der TV-Oberfläche

Stand: lokaler Quellstand nach 0.1.43. Dies ist eine Beschreibung des Ist-Verhaltens mit ausdrücklich getrennten Zieländerungen. Kein Laufzeitcode. Nach Navigationsänderungen mit `move`, dem `keydown`-Handler in app.js und den Verhaltenstests abgleichen.

**Nachweise:** B = mit Browser und Pfeiltasten beobachtet; Q = aus Quellcode abgeleitet; T = isolierter Verhaltenstest. Die Browserprüfung nutzte 1920×1080 und eine vorhandene Anmeldung. Kein neuer TV-Test, kein echter Filmstart, keine Änderung an Benutzerkonten oder Wiedergabefortschritt. Private Namen und Medien sind abstrahiert.

## 1. Hauptnavigation und Start

```mermaid
flowchart LR
  N[Sidebar: aktiver Bereich] -->|rechts auf Start| H[Erste verfügbare Heimreihe]
  N -->|oben auf Start| P[Profil]
  P -->|links ohne Kopfzeilenfilter| N
  P -->|unten auf Start| H
  H -->|links am ersten sichtbaren Film ohne Vorgängerseite| N
  H -->|oben in erster Reihe ohne Tipp| P
  H -->|oben mit sichtbarem Tipp| T[Banneraktion]
  T -->|unten| H
  H -->|unten / oben| R[Benachbarte nicht leere Heimreihe]
  R -->|links am ersten Film ohne Vorgängerseite| N
```

B: Start + oben → Profil, Start + rechts → erste Filmreihe. Auf und Ab wechseln zwischen den Reihen im begrenzten Inhaltsbereich unter der Kopfzeile. Die Rückkehr zur ersten Reihe zeigt die Begrüßung wieder. Ist eine Banneraktion sichtbar, erreicht man sie aus der ersten Filmreihe mit oben. Q: Spalte beim Reihenwechsel möglichst erhalten. Nicht vorhandene Reihen werden übersprungen. Am linken Rand einer bereits weitergeblätterten Heimreihe lädt links zunächst die Vorgängerseite. Dieser Unterschied zur allgemeinen Filmliste bleibt zu bewerten.

Sidebar hoch/runter wechselt den Fokus, OK aktiviert den Bereich. Rechts betritt den aktuell geöffneten Inhalt, aktiviert nicht automatisch die nur fokussierte andere Sidebar-Zeile. Q: `move`, `activate`, `firstHomeCard`.

Vom Sammlungsvorschlag führt Rechts zum Ausblenden-Symbol und Links zurück zum Vorschlag. OK auf dem Symbol entfernt den lokalen Vorschlag und gibt den Fokus an die erste verfügbare Filmkarte zurück. T: `home-integration.test.cjs`.

## 2. Filme und Sammlungsinhalt

```mermaid
flowchart TD
  N[Sidebar] -->|rechts nach geladenen Daten| C[Filmkarte]
  C -->|links innerhalb der Fünfergruppe| L[Vorgängerkarte]
  C -->|links am ersten Film| N
  C -->|rechts am letzten Film mit weiteren Treffern| NEXT[Nächste Fünfergruppe, erster Film]
  C -->|unten mit weiteren Treffern| BELOW[Nächste Gruppe, gleiche Spalte soweit möglich]
  C -->|oben mit Vorgängern| ABOVE[Vorgängergruppe, gleiche Spalte]
  C -->|oben ohne Vorgänger| F[Kopfzeilenfilter]
  F -->|rechts nach letztem Filter| P[Profil]
  P -->|links| LAST[Letzter sichtbarer Filter]
  F -->|unten| FIRST[Filmkarte oder sichtbare Wiederholaktion]
  C -->|OK| D[Filmdetail]
  D -->|Zurück| C
```

B: Filter aus Profil per links erreichbar; Sammlungsinhalt + links vom ersten Film → Sidebar. T: horizontales Weiterblättern über mehrere Gruppen, links zur Sidebar, rechts zur gemerkten Karte und Rückkehr nach Detail.

Unter Filme führt rechts von der Sidebar zu „Suche“. Hoch von der ersten Filmreihe und runter von der Filterleiste wählen das Ziel mit der nächstliegenden horizontalen Mitte. Während des Ladens bleibt der Fokus beim gewählten Filter. Ein abgeschnittener Wert erscheint bei Fokus vollständig unter der Leiste. Scheitert das Laden der leeren Filmliste, führt runter von einem Filter zu „Erneut versuchen“. Nach erfolgreicher Wiederholung geht es zur ersten Filmkarte, sofern die Aktion noch fokussiert ist. Die Filmfilter bleiben beim Hauptseitenwechsel in derselben Sitzung erhalten. Zurück aus dem Suchfeld stellt auch die Filmgruppe und den Sucheinstieg wieder her. Das Reset-Symbol gibt den Fokus nach OK an „Status“ zurück. T: `ui.test.cjs`, `discovery-integration.test.cjs`.

Status, Zeitraum und Sortierung öffnen eine vertikale Auswahl auf dem aktuellen Wert. Hoch und runter bewegen den Fokus. OK übernimmt sofort, Zurück schließt ohne Änderung. Beide Wege kehren zum jeweiligen Filter zurück.

Die räumliche Navigation im Genreraster ist in Abschnitt 4 beschrieben.

Q: Im Bereich Filme bringt Zurück von einer Filmkarte den Fokus zur Sidebar. Im Sammlungsinhalt führt Zurück dagegen zur Sammlungsliste und zur Ursprungskarte. Links am ersten Film bleibt der gemeinsame sichere Weg.

Q: Außerhalb von Filme kann rechts von der Sidebar auf Profil ausweichen, während die Karten noch laden. Für Filme ist die Verzögerung getestet.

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
  P[Profil oben rechts] -->|OK| ACTIVE[Aktive gespeicherte Profilzeile]
  ACTIVE <-->|hoch / runter| USERS[Weitere gespeicherte Profile]
  USERS <-->|hoch / runter| ADD[Profil hinzufügen]
  ADD <-->|hoch / runter| CONNECT[Smairys Connect]
  CONNECT <-->|hoch / runter| SETTINGS[Einstellungen]
  SETTINGS <-->|hoch / runter| LOGOUT[Abmelden]
  LOGOUT <-->|hoch / runter| CLOSE[Schließen]
  SETTINGS -->|OK| URL[Serveradresse]
  URL -->|unten| CHECK[Verbindung prüfen]
  CHECK <-->|links / rechts| BACK[Zurück im Dialog]
  CHECK -->|unten| MOTION[Aktuelle Bewegungseinstellung]
  BACK -->|unten| MOTION
  MOTION -->|unten| FORGET[Gespeicherte Anmeldung löschen]
```

B: aktives Profil als Eintritt, anschließend Profileinstellungen sichtbar geprüft. Q: Profilaktionen sind vertikal; links/rechts bewirken dort keinen Wechsel. Die Zahl der Zeilen hängt von gespeicherten Profilen und Anmeldestatus ab. Q: Bewegung hoch → Verbindung prüfen, nicht zur zuletzt verwendeten der beiden Aktionen. Innerhalb der Bewegungsauswahl links/rechts. Löschen + oben → gewählte Bewegung.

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

B/T: Detail öffnet mit Abspielen. Unten führt zur ersten oder gemerkten Karte. Während eine sichtbare Besetzungsleiste noch leer ist, bleibt der Fokus bei unten auf der Detailaktion. OK öffnet die Personenseite. Zurück stellt die Person und ihre Fünfergruppe wieder her, auch aus dem vorgeschlagenen nächsten Sammlungsfilm. Wurde der Fokus während des Abrufs aktiv verschoben, bleibt er auf der aktuellen Aktion. Oben führt zur Hauptaktion. Links und rechts wechseln an der Gruppengrenze direkt zur benachbarten Person. An den absoluten Listenenden bleibt der Fokus stehen. Pfeile und Restzahl sind keine Fokusziele. Abgeschnittene Namen werden im Fokus unter der Leiste ausgeschrieben. T: `integration.test.cjs`.

Q: Detail + Zurück → Ursprungskarte. Lesedialog ist eigener Zustand; hoch/runter scrollt Text, Zurück schließt ihn. Personenseite nutzt intern Suche als Bereich; die Beschriftung „Zurück zur Suche“ ist deshalb nach Einstieg aus einem Film möglicherweise irreführend. Rückkehrfunktion separat von der Beschriftung prüfen.

## 7. Player und Anmeldung: gesonderte Prüfgrenze

Die folgenden Regeln wurden in dieser Runde nicht am echten Player oder an der TV-Tastatur bedient. Quellen: `keydown`, `showLogin`, `startLoginQuick`, Player- und Login-Tests.

- Anmeldung: hoch/runter durch sichtbare Login-Elemente. Enter auf Benutzername → Passwort; Enter auf Passwort → Anmeldung; im Serverfeld → Server speichern. QR- und Passwortpfad müssen unabhängig verfügbar bleiben. Wiederherstellung einer gespeicherten Sitzung nicht durch einen falschen Ladezustand blockieren.
- Player mit ausgeblendetem HUD: links/rechts zeigt Steuerung und springt unmittelbar ±10 Sekunden. Sichtbares HUD: links/rechts wechselt die Playeraktionen, OK aktiviert sie.
- Pause + oben → Clip-Symbol, wenn für die Wiedergabe verfügbar; Clip-Symbol + unten → Play/Pause. Ohne verfügbares Clip-Feature keine unsichtbaren Fokusziele.
- Native Spultasten starten beschleunigte Sprünge; OK oder Zurück beendet zuerst das Spulen. Reguläres Zurück beendet sonst den Player.
- Clip-Zeitlinie: links/rechts verschiebt die Auswahl, wiederholte Eingaben vergrößern den Schritt. Hoch/runter wechselt Markieren/Speichern entsprechend Bereitschaft; Zurück verlässt zuerst die Clipauswahl.

T: Login, QR-Ausfall, gespeicherte Sitzung, Profilwechsel und horizontale Playersteuerung in zehn ausgewählten Tests bestanden. Dies bestätigt keine native Videowiedergabe im Desktop und keine TV-Tastaturgeometrie.

## Änderungen prüfen

Bei einem geänderten Fokuspfad jeweils Eingang, vier Richtungen, OK, Zurück, leere Liste, letzte Teilreihe, langsame Antwort und Rückkehr prüfen. Relevante Tests: `horizontal-navigation.test.cjs`, `profiles.test.cjs`, `login-screen.test.cjs`, `player-navigation.test.cjs`, zusätzlich je nach Änderung Discovery-, Home- und UI-Tests.

Prioritäten und Akzeptanzkriterien: [TV-UX-Analyse](TV_UX_REVIEW.md).
