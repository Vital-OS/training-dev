# Firebase in vos-training

## Projekt und Konfiguration

[`.firebaserc`](../.firebaserc) bindet das Hosting-Target `training` an das
Projekt `fitness-aos` und die Site `vos-training`. Die deploybare Hosting-
Konfiguration steht in [`firebase.json`](../firebase.json): Sie veröffentlicht
`dist-training` und erhält die Pfade `/`, `/v1/` und `/v2/`.

Die Web-App-Konfiguration liegt lokal in `firebase.config.js`. Sie wird aus
[`firebase.config.js.template`](../firebase.config.js.template) erstellt und
bleibt gemäß Repo-Regel außerhalb von Git. Die Firebase-Initialisierung liegt
für v1 in `app/js/firebase.js` und für v2 in `src/firebase.js`.

## Datenfluss

Die App verwendet Firebase Auth und das Web-SDK für Firestore direkt. Sie
verwendet dieselbe Firebase-UID und die gemeinsamen Fitness-Daten wie die
Fitness-PWA:

- veröffentlichte Pläne: `fitness/{uid}/macrocycles/{planId}`;
- tatsächlich protokollierte Tages-Sessions:
  `fitness/{uid}/sessions/{date}`.

Plan bleibt die Quelle der Übungsplanung; eine Session beschreibt das
tatsächliche Training. Es gibt keinen zweiten Completion-Datenstand. Details
zum Produktvertrag stehen in [DESIGN.md](DESIGN.md), zur Repo-Aufteilung in
[ARCHITECTURE.md](ARCHITECTURE.md).

Dieses Repo deployt keine Firestore-Regeln und besitzt keine Cloud Functions.
Änderungen an Rules oder Function-Code gehören zum jeweiligen Owner-Repo und
brauchen dessen dokumentierten Releaseweg.

## Veröffentlichung

`pnpm deploy` baut `dist-training` und veröffentlicht das Hosting-Target
`training`. Der Befehl startet keine Cloud-Function- oder Rules-Veröffentlichung.
