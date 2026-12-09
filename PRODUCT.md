# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (PWA auf vos-training.web.app; Handy-first, Installation/Lesezeichen existieren)

## Users

- **Krafttrainings-Klient:in** (primär): 40+, kein Fitness-App-Poweruser. Öffnet
  die App im Studio auf dem Handy — eine Hand, zwischen den Sätzen. Frage im
  Kopf: „Was ist heute dran?“
- **Interessent** (Live-Adresse ist auch Schaufenster, Owner 2026-12-09): ohne
  zugewiesenen Plan, sieht die App als Demo-Vorschau.
- **Coach** (Daniel): schreibt am Laptop den Trainingsplan (plan-dev-Editor,
  veröffentlichen, zuweisen) und liest die Signale des Klienten.

## Product Purpose

Der Coach schreibt am Laptop einen Trainingsplan; der Klient öffnet die App auf
dem Handy und sieht genau diesen Plan — Sätze abhaken oder die Einheit als
erledigt markieren. Erfolg (Owner 2026-12-09): Die Nutzung der App selbst ist
das Signal — der Klient trackt seine Sätze oder markiert das Workout als done,
und diese Rückmeldung kommt beim Coach am Laptop an und bestätigt, dass er
trainiert.

## Positioning

Die App IST der Plan: eine Adresse, ein Bildschirm im Fokus, null Ablenkung
durch andere Module. Bestehende PWA-Installationen und Lesezeichen auf
vos-training.web.app bleiben das Tor — das Produkt entsteht unter dieser
Adresse weiter, nicht woanders. Kein Klienten-Dashboard, kein Coach-Werkzeug in
der App selbst.

## Operating Context

- **Plan-Fluss:** Coach veröffentlicht/zuweist in plan-dev (Firestore:
  `fitness/{uid}/macrocycles` mit `status:published`, `published.at`,
  `coachUid != uid`) — die App lädt den zugewiesenen Plan des eingeloggten
  Klienten.
- **Datenverträge (bestehend, keine neuen Collections):** Abschlüsse
  `fitness/{uid}/macrocycles/{planId}/completions/{date}` (routineId, date,
  doneExerciseIds, setLogs, completedAt), Gesehen-Marker `receipts/v{n}`,
  Empfangs-/Rückmeldungen `planResponses/{uid}/plans/{planId}/versions/v{n}`.
- **Demo-Modus:** Demo-Daten laufen automatisch auf Dev-/Localhost-Hosts;
  auf der Live-Adresse ist die Demo als Verkaufs-Vorschau ausdrücklich
  gewollt (Owner 2026-12-09) — der konkrete Einstieg ist noch offen.
- **Deploy:** manuell vom Laptop (`pnpm deploy`), KEIN CI-Deploy
  (Owner 2026-12-09).
- **Statischer Build:** Vanilla JS (esbuild-Bundle), Firebase-SDK, Service
  Worker; kein Framework.

## Capabilities and Constraints

- Willkommen (einmal Google-Login, danach dauerhaft angemeldet) → Heute
  (Satz-Grid: Sätze einzeln abhaken, Übung erledigt wenn alle Sätze Haken) →
  Plan (Wochenübersicht, Versions-Bestätigung, Rückmeldung an den Coach).
- Beide Erledigungs-Level sind gültig: Sets tracken ODER Workout nur als done
  markieren (Owner 2026-12-09) — beide zählen als Trainings-Signal.
- Offline-fähig (App-Shell-SW + Firestore-Persistenz); erste Nutzung offline
  ohne Plan nicht möglich (Login braucht Netz).
- Deutsch per Du, Coaching-Stimme, keine Motivations-Floskeln.
- Alte PWA-Installationen müssen immer weiterlaufen (Pfade, SW-Name, Icons
  stabil); v1 ist eingefroren erreichbar unter `/v1/`.
- `firebase.config.js` lokal, nie committet (Vorlage committet).

## Brand Commitments

- Name: „Mein Training“ (Kurz: „Training“).
- Coach-Stimme: „Coach“, kein Menschenname (Owner 2026-12-09).

## Evidence on Hand

- Live: v2 deployed 2026-12-09 (Build 2026-12-09T21:30:23Z, Bundle
  `app-P4MG5B6J.js`), v1-Referenz eingefroren unter `/v1/` (Build
  2026-12-09T16:59:10Z).
- Demo-Datensatz in `app/js/demo.js` (nur Dev/Localhost, live noch kein
  Demo-Einstieg).
- Testplan `vt-e2e-test` (fitness/{uid}/macrocycles/vt-e2e-test, coachUid
  `vt-e2e-coach-seed`) — echter Login-Test am Live-System noch offen.
- 17 Pure-Logik-Tests grün (`pnpm test`).
- **Noch nicht vorhanden (nicht erfinden):** kein echter Klient hat die App je
  genutzt; keine Coach-Sicht auf Abschlüsse/Rückmeldungen im Laptop-Tool
  gebaut; keine Echo/Kundenstimmen.

## Product Principles

1. **Die App IST der Plan — null Ablenkung** (Owner-bestätigt 2026-12-09):
   ein Klient, ein Plan, ein Bildschirm im Fokus.
2. **Nutzung ist das Signal:** Was der Klient abhakt oder als done markiert,
   kommt als Bestätigung beim Coach an — die App meldet Training durch
   Benutzung, nicht durch Pflicht-Dialoge.
3. **Die Live-Adresse ist beides:** zuverlässiger Zugang für zugewiesene
   Klienten und Schaufenster für Interessenten — nichts davon darf das
   andere stören.

## Accessibility & Inclusion

- 48-px-Touch-Flächen, bedienbar mit einer Hand, Floor 320 px Breite.
