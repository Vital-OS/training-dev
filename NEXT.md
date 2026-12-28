# NEXT — vos-training

1. **Demo-Einstieg auf der Live-Adresse** (Owner-Entscheid: Interessenten
   sollen die App live als Vorschau sehen): Wie startet ein Interessent ohne
   Login/Plan die Demo auf vos-training.web.app? Offen — Konzept + Umsetzung.
2. **Echter Login-Test am Live-System:** Testplan `vt-e2e-test`
   (fitness/{uid}/macrocycles/vt-e2e-test, coachUid vt-e2e-coach-seed) —
   Login am Handy + Sätze abhaken + Speichern der Session gegen echtes
   Firestore rauchen.
3. **v2-Weg v1.6–v1.10** (Reihenfolge laut Roadmap): v1.6 Session-Notiz,
   v1.7 Verlauf je Übung, v1.8 Plan als Lese-Blatt, v1.9 Erststart-
   Einführung + Installieren-Hinweis, v1.10 Sync-Zustand sichtbar.
4. **Android-APK-Angebot (zu v1.9):** braucht eine eigene training-APK per
   GitHub Release (fehlt); Vorlage `AndroidApkBanner` in 6pack-dev. APK-Name
   so wählen, dass sie von der Webapp unterscheidbar ist.
5. **RPE-Speichern gegen echtes Firestore (zu v1.5):** nur im Demo/Entwurf
   geprüft, Login-Test mit `effort` steht aus (siehe Punkt 2).
6. **Root-Lockfile nicht committet:** `~/.local/vitalos/pnpm-lock.yaml`
   (vite 8.4.0 für training) liegt als lokale Änderung im Vitalos-Root; dort
   committen, wenn der Root-Stand sauber ist (Hooks stagen Submodul-Pointer mit).
7. **Kurswechsel v2 (Owner 2026-12-27):** v2 = Fusion Plan-App + Session-Tab
   (Neuklienten-Onboarding, Pläne zum Loggen präsentieren), nicht der
   `src/v2`-Neubau. Roadmap v1.6–v1.10 (Punkt 3) ist gestoppt; vieles davon
   (Notiz, Verlauf je Übung, Sync-Badge) kann der Session-Tab schon.
   Offen: Owner-Go und Zuschnitt der Fusion. Aufräumen (`src/v2`, Links) ist erledigt, siehe RESULTS 2026-12-28.
8. **Zeit-Sätze ungeprüft:** Stoppuhr/Pausen-Timer nur in Wegwerf-Testseite
   geprüft; Speichern von `duration` in Firestore und Handytest im echten
   Session-Tab stehen aus.
9. **plan-dev:** `sessionDraft.js` setzt dort noch kein `trackingType`, daher
   bekommen Zeit-Übungen aus dem Plan in fitness-dev das Sekundenfeld nicht
   automatisch.
10. **Abhaken in `app/` ungeprüft gegen echtes Firestore:** Speichern als
    Standard-Session (`fitness/{uid}/sessions/{date}`) nur in der Demo geprüft;
    live deployt, Echt-Login steht aus (siehe Punkt 2). Auch ungesehen: ob der
    Session-Tab eine von `app/` angelegte Tages-Session sauber weiterbearbeitet.
11. **Fusion v2 bleibt offen:** Owner-Zuschnitt (Plan-App/Session-Tab) ist
    nicht entschieden; `app/` bleibt bis dahin die einfache Abhak-Ansicht,
    Detail-Loggen nur im Session-Tab.
