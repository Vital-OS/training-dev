# Mein Training v2 — Design (2026-12-27)

## Intent und Warum
Neue Fitness-Klienten sollen nicht in der Vielfalt der VitalOS-Shell oder des
alten Session-Tabs untergehen. v2 zeigt den Coach-Plan, lässt ihn mobil
tracken (eine Hand, zwischen den Sätzen) und erlaubt freies sowie smartes
Loggen. v2 ersetzt v1 nicht: alles Bestehende (Plan-App unter `/`,
`session.html`, Freeze unter `/v1/`) bleibt unverändert und ist "v1".

## Ziele
- Ein Session-Screen für den Tag: Übungen aus dem Coach-Plan ("Plan übernehmen") oder per Suche,
  editierbares Satz-Grid, Vorwerte vorbelegt, ein Tipp pro Satz. Woher eine Übung kommt, ist egal.
- Kurzweg "Übung erledigt" pro Übung (kein Satz-Tracking nötig), nie pauschal für alles.
- Smart: "Letztes Mal" je Übung, "Wie letztes Mal übernehmen", Steigerungsvorschlag.
- In-App-Umschalter v1 ↔ v2, Wahl wird gemerkt, kein Zwangs-Redirect.

## Nicht-Ziele / Anti-Ziele
- Kein Ersatz oder Umbau von v1, `/v1/`, `session.html`.
- Keine neuen Firestore-Collections, keine Rules-Änderung.
- Kein Dashboard, kein Coach-Werkzeug, keine Streaks.
- Anti-Ziel: v2 wird so schwer wie der Session-Tab (Mehrfach-Sessions, Slots, Gate, Cardio).

## Constraints
- Alte PWA-Installationen laufen weiter (Pfade, SW-Name `sw.js`, Icons stabil).
- `firebase.config.js` nie committen. Deploy manuell (`pnpm deploy`), nicht Teil dieser Arbeit.
- 48-px-Touchflächen, Floor 320 px, Deutsch per Du.

## Ansätze
- A (gewählt, Owner): eigener Einstieg `/v2/`, React, gezielte Wiederverwendung (Datenschicht,
  Plan-Logik aus `app/js`), schwere Teile lazy.
- B: Vanilla-JS unter `/v2/` — verworfen: Grid/Suche neu schreiben.
- C: Session-Tab in `session.html` ersetzen — verworfen: "v2 neben v1" wäre verletzt.

## Entscheidungen (Claude, nicht vom Owner)
- Eigene Suche auf `searchExercises` statt `ExerciseSearchOverlay` (Tailwind-Theme-Variablen
  würden `tokens.css` überschreiben).
- Egal woher die Übungen stammen (Plan oder frei): dieselben Übungen im Standardformat des
  Session-Tabs, zusammengeführt in die kanonische Tages-Session (`sessions/{date}`).
  Gleiche Übung wird ersetzt, neue angehängt, Fremdfelder bleiben. Keine eigenen Session-IDs.
- Plan = Planung, Session = was wirklich gemacht wurde. Der Plan ist nur eine Quelle für Übungen
  ("Plan übernehmen"); gespeichert wird allein die Tages-Session (`fitness/{uid}/sessions/{date}`).
  Es gibt keinen zweiten Stand (kein `completions`, keine Plan-Abschlüsse). Der Coach schaut sich
  die Logs des Klienten an.
- Gespeichert wird nur, was abgehakt ist; "Übung erledigt" gibt es pro Übung, nie pauschal.
- Steigerung: alle Sätze am oberen Rep-Ziel → +2,5 kg; sonst Wiederholung +1.
- Umschalter ohne Auto-Redirect (alte Lesezeichen/PWAs unberührt).

## Offen für spätere Runden
Wochenplan-Tab in v2, Übungs-Detail/Anatomie, Pausen-Timer, Verlauf in v2,
Demo-Einstieg.
