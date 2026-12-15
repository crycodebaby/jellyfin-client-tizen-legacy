# Wer schaut gerade?

Entwurf für die TV-App. Die Anzeige ist noch nicht implementiert oder auf einem Fernseher geprüft. Sie soll im Heimnetz die freiwillig geteilte laufende Filmwiedergabe anderer Profile sichtbar machen.

## Anzeige und Fokus

| Variante | Bewertung |
| --- | --- |
| Name, Film und Balken dauerhaft in der Kopfzeile | Direkt sichtbar, aber lange Titel konkurrieren auf der 1920er Bühne mit den vier Menüpunkten, Profil und Update. Ein kleiner Balken wäre aus Sitzabstand schwer zu lesen. |
| Kurzer Einstieg auf Start, Details nach OK | **Bevorzugt.** „Gerade läuft · 2“ sitzt in einem festen Kopfbereich. OK öffnet die Übersicht mit Name, Filmtitel und schmalem Fortschrittsbalken. Lange Titel dürfen umbrechen. „Pausiert“ steht neben dem angehaltenen Balken. Fehlt eine belastbare Position oder Laufzeit, entfällt der Balken. |

Pilot nur auf Start. Die Navigation, das Profil und das Update-Symbol behalten ihre Plätze. Innerhalb der Kopfzeile führt Links/Rechts nach sichtbarer Anordnung, OK öffnet die Übersicht, Zurück stellt den vorherigen Fokus wieder her. Vorhandene Abkürzungen bleiben erreichbar. Endet die letzte Sitzung, während der Einstieg fokussiert oder die Übersicht offen ist, bleibt der Fokus stabil und der leere Zustand wird verständlich angezeigt. Beim Verlassen kann der Einstieg verschwinden. Ist er bei Rückkehr nicht mehr verfügbar, geht der Fokus zum aktiven Menüpunkt.

Bei bestätigtem Leerzustand und während des ersten Abrufs bleibt die Kopfzeile ruhig. Bei einem Ausfall verschwinden alte Titel. Eine bereits offene Übersicht zeigt „Aktivität derzeit nicht verfügbar“. Mehrere Sitzungen werden in einer stabilen Reihenfolge angezeigt.

Für einen bestätigten Zustandswechsel im Modus Voll zunächst 160 ms Opazität prüfen, unter Reduziert höchstens 100 ms, unter Aus sofort. Der Fokus erscheint sofort und Eingaben bleiben möglich. Während Idle steht die Anzeige still. Der Balken übernimmt bestätigte Werte ohne Dauerschleife oder laufende Hochrechnung. Die vorhandenen [Bewegungsmodi](MOTION.md) gelten auch hier.

## Datenweg und Grenzen

**Empfehlung für den Pilot:** Teilnehmende Smairys-Clients melden Start, Pause, Fortsetzen, bestätigte Sprünge und Stopp an einen kleinen Dienst auf dem Heimserver. Ein regelmäßiges Lebenszeichen verlängert die Gültigkeit derselben Sitzung auch bei Pause. Es bleibt vom TV-Player und seinen Jellyfin-Wiedergabeberichten getrennt. Bei ausbleibenden Lebenszeichen erlischt der Eintrag nach einem definierten Zeitraum, als Startwert nach 45 Sekunden bei Lebenszeichen spätestens alle 10 Sekunden. Das Lebenszeichen einer pausierten Sitzung bestätigt die Sitzung und lässt die Position stehen. Die Zeiten sind Entwurfswerte für den Gerätetest.

Der Dienst entscheidet über Freigabe und Identität. Er akzeptiert keine vom Client behauptete Benutzeridentität und übernimmt Filmtitel aus Jellyfin. Die Freigabe ist pro Profil anfangs ausgeschaltet. Sende- und Leseseite verwenden eine nachgewiesene Jellyfin-Profilidentität. Der Dienst prüft den Medienzugriff mit den Rechten des lesenden Profils und unterdrückt Einträge bei unklarer Berechtigung. Er speichert weder Wiedergabeverlauf noch Rohdaten fremder Sitzungen. Abmelden, Sperren oder Widerrufen beendet die Freigabe. Der Pilot bleibt im privaten Netz und vermeidet einen zusätzlichen Jellyfin-Administrationsschlüssel. Selbstmeldungen können vom sendenden Client beeinflusst werden und eignen sich als Hinweis für die Familie.

**Spätere Option für fremde Jellyfin-Apps:** Der normale Aufruf von `GET /Sessions` beschränkt normale Benutzer im geprüften Jellyfin-Quellstand auf eigene, zugeordnete und benutzerlose Sitzungen. Ein globaler Abruf benötigt ein privilegiertes Geheimnis auf dem Server. Der TV bekommt nur bereits gefilterte Einträge. Die Fernsteuerungsrechte der TV-Nutzer bleiben unabhängig davon. [Sitzungsroute](https://github.com/jellyfin/jellyfin/blob/master/Jellyfin.Api/Controllers/SessionController.cs#L40-L64) · [Sitzungsfilter](https://github.com/jellyfin/jellyfin/blob/master/Emby.Server.Implementations/Session/SessionManager.cs#L1903-L1974)

Jellyfin kann in seinem Sitzungsobjekt den Fortschritt automatisch fortschreiben. Die dort gezeigte Position und der Check-in-Zeitpunkt ersetzen deshalb keinen Nachweis, dass das Gerät noch abspielt. Die laufende TV-Wiedergabe meldet Jellyfin im vorhandenen Code alle zehn Sekunden Fortschritt. Der periodische Bericht entfällt in Pause und beim schnellen Spulen. Ein eigener Statusabruf etwa alle fünf Sekunden ist für beide Tizen-Versionen mit der vorhandenen HTTP-Technik machbar. Start, Wiedergabestatus und Fortschritt sind getrennt zu messen. Die zuvor geschätzten 10–20 Sekunden sind keine nachgewiesene Obergrenze. [Jellyfin-Fortschrittsfortschreibung](https://github.com/jellyfin/jellyfin/blob/master/MediaBrowser.Controller/Session/SessionInfo.cs#L371-L408) · [TV-Berichtsintervall](../app.js)

Statusabrufe laufen nur bei sichtbarer Startseite oder offener Aktivitätsübersicht. Nach Standby, Rückkehr oder Profilwechsel folgt eine frische Anfrage. Alte Antworten werden nach einem Profil- oder Serverwechsel verworfen. Ein langsamer Abruf erzeugt keine parallelen Anfragen. Je Antwort ändern sich nur die betroffenen Anzeigeelemente.

## Abnahme für den ersten Pilot

- **Fokus und Lesbarkeit:** Auf beiden Tizen-Versionen aus Sitzabstand mit langem Titel, Update-Symbol, mehreren Sitzungen und langer Profilschreibweise prüfen. Die letzte Sitzung während des Fokus und während des Dialogs beenden. Zurück und Profilzugriff müssen weiterhin eindeutig funktionieren. Bewegung in Voll, Reduziert und Aus prüfen.
- **Freigabe:** Zwei normale Testprofile mit unterschiedlichen Bibliotheksrechten verwenden. Freigabe einschalten und widerrufen, Profil während eines langsamen Abrufs wechseln und einen Film testen, den das lesende Profil nicht sehen darf. Name, Titel und Anzahl dürfen keine gesperrten Sitzungen verraten.
- **Wiedergabe:** Start, Pause länger als die Gültigkeitsdauer, Fortsetzen, bestätigten Sprung, Stopp, verlorenen Stopp und Standby prüfen. Unbekannte Laufzeit und zwei aktive Geräte desselben Profils einschließen. Netztrennung und Dienstneustart dürfen alte Titel nicht erneut anzeigen.
- **Messung:** Zeit vom Ereignis auf dem sendenden Gerät bis zur sichtbaren Änderung auf dem empfangenden Gerät protokollieren, ohne Titel oder Profildaten in die Messprotokolle aufzunehmen. Start, Pause, Sprung und Fortschritt getrennt betrachten. Zulässige HTTP-Last und Zielzeit erst anhand dieser Werte bestätigen.
