# NEXT — vos-training

1. **Demo-Einstieg auf der Live-Adresse** (Owner-Entscheid: Interessenten
   sollen die App live als Vorschau sehen): Wie startet ein Interessent ohne
   Login/Plan die Demo auf vos-training.web.app? Offen — Konzept + Umsetzung.
2. **Echter Login-Test am Live-System:** Testplan `vt-e2e-test`
   (fitness/{uid}/macrocycles/vt-e2e-test, coachUid vt-e2e-coach-seed) —
   Login am Handy + Sätze abhaken + Speichern der Session gegen echtes
   Firestore rauchen.
3. **v2-Weg v1.3–v1.10** (Reihenfolge laut Roadmap): v1.3 Datum wählen/
   nachträglich loggen, v1.4 Stoppuhr + Pausen-Timer (Uhr-Logik aus
   `6pack-dev/skills/runner`, nicht das Skill-Modell), v1.5 Anstrengung 1–10,
   v1.6 Session-Notiz, v1.7 Verlauf je Übung, v1.8 Plan als Lese-Blatt,
   v1.9 Erststart-Einführung + Installieren-Hinweis, v1.10 Sync-Zustand sichtbar.
4. **Android-APK-Angebot (zu v1.9):** braucht eine eigene training-APK per
   GitHub Release (fehlt); Vorlage `AndroidApkBanner` in 6pack-dev. APK-Name
   so wählen, dass sie von der Webapp unterscheidbar ist.
