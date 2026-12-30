# vos-training Architektur

Diese Seite ist der technische Einstieg für `training-dev`. Das Produktdesign
und der Nutzerablauf stehen in [DESIGN.md](DESIGN.md); Firebase-Konfiguration und
Hosting stehen in [FIREBASE.md](FIREBASE.md).

## Zuständigkeit

`training-dev` ist die eigenständige Klienten-PWA „Mein Training“ auf
`vos-training.web.app`. Sie zeigt zugewiesene Trainingspläne und protokolliert,
was tatsächlich gemacht wurde. Plan und Session bleiben getrennte Daten:

- `plan-dev` besitzt Planeditor, Planlogik und veröffentlichte Pläne.
- `training-dev` liest veröffentlichte Pläne und schreibt die Tages-Sessions
  nach `fitness/{uid}/sessions/{date}`.
- `fitness-dev` bleibt die umfassendere Fitness-PWA und ist ein eigener Host.
- `6pack-dev` ist Upstream für die gemeinsam verwendete Timer-Mechanik im
  gepinnten `upstream/6pack-dev` Submodul. Das Training-Produkt kopiert keinen
  6Pack-Code.
- `fitness-functions` besitzt die Fitness-Cloud-Functions. Dieses Repo besitzt
  keine Function-Implementierung.

## Quellpfade und Build

- v1: `session.html`, `src/views/Session/`, `src/session.jsx`.
- v2: `v2/` und `src/v2/`.
- Die alten Plan-Oberflächen unter `/` (`app/`) und `/v1/` bleiben getrennte,
  kompatible Einstiege. Die von v2 genutzte Planlogik liegt in
  `app/js/schedule.js` und `app/js/data.js`.
- `pnpm build` baut die Training-Mini-App. `pnpm deploy` baut und veröffentlicht
  das Hosting-Target `training` gemäß [`firebase.json`](../firebase.json).

Die Session- und Firestore-Verträge stehen in [DESIGN.md](DESIGN.md) und
[FIREBASE.md](FIREBASE.md). Bei Änderungen an diesen Verträgen beide Seiten mit
dem Code aktualisieren.
