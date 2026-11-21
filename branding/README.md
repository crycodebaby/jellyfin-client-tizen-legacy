# Branding austauschen

Alle Markenwerte für die Oberfläche stehen in `config.js`. Dort können App-Titel, beide Namenszeilen, Avatar-Buchstabe und Slogan geändert werden. Der Slogan wird für die zugängliche Markenbezeichnung verwendet; er erscheint nicht dauerhaft auf jeder Seite.

Die mitgelieferten Bilddateien können mit den gleichen Dateinamen ersetzt werden:

| Datei | Verwendung | Format |
| --- | --- | --- |
| `app-icon.png` | Original des Smairys-Zeichens | Quadratisches PNG |
| `tv-mark.png` | Seitenleiste und Anmeldung | Quadratisches, transparentes PNG mit kräftigeren Innenlinien |
| `tv-icon.png` | App-Symbol für das lokale TV-Paket | Breites PNG mit schwarzem Hintergrund; Darstellung am Ziel-TV prüfen |
| `wordmark-horizontal.png` | Seitliche Wortmarke für spätere Branding-Flächen | Transparentes PNG |
| `wordmark-full.png` | Vollständige Wortmarke für spätere Branding-Flächen | Transparentes PNG |
| `preview.png` | Screenshot der Smairys-Vorschau für die README | Enthält das Smairys-Logo |

Für den Namen unter dem TV-App-Symbol zusätzlich `<name>` in `config.xml` ändern. Die Tizen-App-ID ist hiervon unabhängig; eine Änderung der Paketidentität kann spätere Updates beeinflussen.

Die mitgelieferten Smairys-Logos, das daraus gestaltete TV-Symbol und der Screenshot mit Logo sind nicht von der MIT-Lizenz erfasst. Für ein eigenes Projekt bitte Bilder verwenden, für die entsprechende Nutzungsrechte bestehen. Die MIT-Lizenz gewährt keine Rechte an Smairys-Namen oder Marken.
