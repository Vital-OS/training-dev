# NEXT — vos-training

1. **Demo-Einstieg auf der Live-Adresse** (Owner-Entscheid: Interessenten
   sollen die App live als Vorschau sehen): Wie startet ein Interessent ohne
   Login/Plan die Demo auf vos-training.web.app? Offen — Konzept + Umsetzung.
2. **Workout-als-done-Kurzweg:** Owner will beide Level — Sets tracken ODER
   Einheit nur als done markieren. v2 zählt heute nur über Sets. Prüfen, ob
   ein „Einheit erledigt"-Kurzgriff fehlt.
3. **Echter Login-Test am Live-System:** Testplan `vt-e2e-test`
   (fitness/{uid}/macrocycles/vt-e2e-test, coachUid vt-e2e-coach-seed) —
   Login am Handy + Sätze abhaken + setLogs-Speicherung gegen echtes
   Firestore rauchen.
4. **Coach-Sicht am Laptop:** Signale (Abschlüsse/setLogs/Rückmeldungen) sind
   im Firestore, aber es gibt noch keine Sicht dafür im Coach-Tool.
