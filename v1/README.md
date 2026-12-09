# v1 — eingefrorener Erst-Release (NICHT ändern)

Exakter Stand von https://vos-training.web.app/v1/ wie am 2026-12-09 deployed
(Build 2026-12-09T16:59:10.649Z, Commits 2e85389 + 29cd8d4). Gebündelte,
hash-benannte Dateien — hier wird nichts mehr gebaut oder gepatcht.

Der Build (scripts/build-static-app.mjs Schritt 6) kopiert diesen Ordner bei
jedem Deploy nach dist-training/v1/, damit das Hosting die Lane nicht löscht
(firebase deploy entfernt remote alles, was lokal fehlt). Root bleibt die
aktuelle Version; /v1/ ist die dauerhaft erreichbare, unabhängig installierbare
v1 für bestehende Lesezeichen und PWAs.
