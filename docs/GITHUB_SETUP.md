# GitHub-Publikation

[crycodebaby/jellyfin-client-tizen-legacy](https://github.com/crycodebaby/jellyfin-client-tizen-legacy) ist die öffentliche Quellcode-Vorschau. Die TV-Testpakete bleiben lokal. Externe Beiträge sind während der Entwicklungsphase geschlossen.

## Geprüfte Einstellungen

Stand 16. Dezember 2026 ist `main` der Standardbranch. Issues, Pull Requests, Discussions, Wiki und Projects sind deaktiviert. Das aktive Ruleset **Protect main history** schützt `main` vor Löschen und Force-Push. Geprüfte Fast-Forward-Updates sind möglich. Das Repository ist öffentlich und kann geforkt werden.

Die GitHub Actions laufen bei Pushes und auf manuelle Anforderung. Sie haben lesenden Zugriff, benötigen keine Projektgeheimnisse und verwenden feste Commit-Referenzen für Drittcode. Die CI installiert Chromium, FFmpeg und Python mit ReportLab.

## Veröffentlichung prüfen

1. Arbeitsbaum mit `node scripts/check-public-history.cjs --worktree` prüfen. Neue Dateien und Änderungen zusätzlich manuell sichten.
2. Mit einer GitHub-Noreply-Adresse committen. Vor dem Push `npm run check:public -- HEAD` für die gesamte Historie des **konkret zu veröffentlichenden Stands** ausführen.
3. Beide TV-Buildprofile aus dem gemeinsamen Arbeitsbaum bauen. Den vorgesehenen Remote und Zielbranch prüfen. Den geprüften Stand per Fast-Forward auf `main` pushen. Nach erfolgreicher CI kann der getestete Quellstand mit seiner Versionsnummer markiert werden. Ältere unveröffentlichte Entwicklungsbranches vor jeder Veröffentlichung gesondert prüfen.
4. Keine Zugangsdaten, privaten Geräteangaben, Medienlisten, Gerätescreenshots, Zertifikate, WGTs oder Logs einchecken. `.gitignore` allein entfernt keine Daten aus bereits verfolgten Dateien oder Commits.
5. Die MIT-Lizenz gilt für Code und Projektdokumentation. Die Marken- und Logoausnahmen stehen in [LICENSE](../LICENSE) und [branding/README.md](../branding/README.md).

## Aktive Entwicklung

Tizen 2.4 und Tizen 9 werden von `main` mit den Profilen `legacy` und `tizen9` gebaut. Der frühere Tizen-9-Pilot ist ein historischer Referenzstand. Änderungen an Oberfläche, Navigation und Wiedergabe gehen in den gemeinsamen Quellbaum. Der [Build-Leitfaden](TIZEN_BUILD.md) führt die tatsächlich installierten Geräteversionen und die ausstehende Abnahme.

Referenzen: [Repository-Einstellungen](https://docs.github.com/en/rest/repos/repos), [GitHub-Rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).
