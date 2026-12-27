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

## v2 = Fusion (geplant)

v1 ist der Session-Tab (`session.html`, `src/views/Session`). v2 wird die Fusion von v1
mit der Plan-App unter `/` (Neuklienten-Onboarding: Plan vorab sehen und loggen).
Der React-Neubau `src/v2` wurde am 2026-12-27 verworfen (Doppelarbeit zum Session-Tab).
