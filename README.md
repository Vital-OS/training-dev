# Mein Training

Die Klienten-App auf vos-training.web.app kombiniert das Plan-Onboarding
unter `/` mit dem Krafttraining unter `/session.html`. Der Einstieg ohne
zugewiesenen Plan führt direkt zum freien Training. Das Logbuch ist unter
`/session.html#session/logbuch` erreichbar. Der Freeze unter `/v1/` bleibt erhalten.

## Lokal bauen

Im App-Verzeichnis die lokale `firebase.config.js` anhand der Vorlage
einrichten. Sie bleibt ignoriert. Dann `pnpm install --frozen-lockfile`
und `pnpm build` ausführen. `pnpm dev` baut und zeigt den Stand auf Port
8920. Die Startseite nutzt lokal Demo-Daten. Der Logger braucht eine echte
Firebase-Anmeldung und erscheint deshalb im Demo-Modus nicht in der Navigation.

Nur dieses Repo baut die neue Version für das Hosting-Ziel `training`
im Projekt `fitness-aos`. Die Veröffentlichung erfolgt manuell nach
Abnahme. Vorher den bisherigen Fitness-Workflow auf master ablösen.
Firestore-Regeln gehören zu VitalOS.

## Herkunft und Daten

Der Subtree stammt aus fitness-dev f408e8ce, Pfad src/views/Session.
Die benötigten Firestore-, Logbuch- und Offline-Module sind lokale Quellen.
Die Katalogdateien und der Muskelindex sind Snapshots der Fitness-KB.
Die Plan-Hilfen stammen aus plan-dev, workoutDoc.js aus 6pack-dev.
Änderungen in diesen Quellen werden nicht automatisch übernommen.

Planabschlüsse und planResponses gehören weiter zur Klienten-App.
Der Logger verwendet fitness/{uid}/sessions. Lokale Entwürfe auf
vos-logbuch.web.app bleiben an diese Herkunft gebunden. Vor einer
Umleitung müssen dort ungesendete Änderungen synchronisiert sein.

## v2 (neben v1)

`/v2/` ist die Erneuerung des Session-Tabs: ein Bildschirm mit den Übungen des Tages.
Übungen kommen aus dem Coach-Plan („Plan übernehmen") oder aus der Suche („+ Übung") und
werden gleich dargestellt und gleich gespeichert (Standardformat, kanonische Tages-Session).
Satz-Grid mit Vorwerten vom letzten Mal, „Übung erledigt" pro Übung, gespeichert wird nur
Abgehaktes. Der Session-Tab v1 (`session.html`) und `/v1/` bleiben unverändert; Umschalter
„Neu: v2" in v1 und „Zurück zu v1" unter „Mehr" in v2.
Quelle: `v2/index.html`, `src/v2/` (Logik + Tests in `logic.js`). Design und
Entscheidungen: `docs/superpowers/specs/2026-12-27-training-v2-design.md`.
Der Katalog-Chunk (~3,5 MB) lädt erst bei Suche und Speichern, nicht beim Start.
