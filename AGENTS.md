# AGENTS.md — vos-training

Einstieg für neue Fitness-Klienten (vos-training.web.app): Coach-Plan zeigen, mobil tracken,
manuell/smart loggen — ohne die Vielfalt der VitalOS-Shell. Erleichtert den Einstieg in die
Fitness-App; schreibt in dieselben Daten.

## Modell (Owner-Vorgabe)
- **Plan = Planung. Session = was wirklich gemacht wurde.** Der Plan ist nur Quelle für Übungen.
- Gespeichert wird allein die Tages-Session `fitness/{uid}/sessions/{date}`. Kein zweiter Stand
  (kein `completions`). Der Coach liest die Logs.
- Plan- und Such-Übungen sind gleich: gleiche Darstellung, gleiches Format. Nie pauschal abhaken.
- In der UI kein Wort „Einheit"/„Plantag". Übungen, Sätze, Session.

## Was ist was
- **v1** = Session-Tab: `session.html`, `src/views/Session`, `src/session.jsx` (Logbuch inbegriffen).
- **v2** = `/v2/`: `v2/index.html`, `src/v2/` (React). Entsteht in Schritten **v1.1 → v1.10 → v2**;
  jeder Schritt ein Commit mit Tag `training-v1.N`. Fahrplan: `docs/superpowers/specs/`.
- Älter, nicht anfassen: Plan-App unter `/` (`app/`) und Freeze `/v1/` (`v1/`). Nur ihre Plan-
  Logik (`app/js/schedule.js`, `data.js`) wird von v2 gelesen.

## Dokumentationsvertrag

- Jede Verhaltensänderung, Erweiterung, Architektur- oder Releaseänderung wird
  im selben Commit in der zuständigen Repo-Doku beschrieben.
- Einstieg und technische Zuständigkeiten: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
- Firebase-Projekt, Client-Konfiguration und Hosting: [`docs/FIREBASE.md`](docs/FIREBASE.md).
- Produktablauf und Screens: [`docs/DESIGN.md`](docs/DESIGN.md). Datenverträge
  dort und in der Architektur-Doku zusammen mit dem Code aktuell halten.
- Dieses Repo besitzt keine Cloud-Function-Implementierung. Änderungen an deren
  Code und Deploy gehören ins Repo
  [Vital-OS/fitness-functions](https://github.com/Vital-OS/fitness-functions),
  dokumentiert in dessen `docs/CLOUD-FUNCTIONS.md` und `docs/FIREBASE.md`.
- `RESULTS.md` bleibt gemäß Owner-Regel uncommitted; dauerhafte technische
  Dokumentation gehört in die verlinkten Repo-Dokumente.

## Arbeiten
- `pnpm test` (Logik in `src/v2/logic.js`), `pnpm build`, `pnpm dev` (Port 8920, Demo-Modus).
- **Immer committen und pushen** (Owner 2026-12-27), Tags mitpushen. Deploy bleibt manuell: `pnpm deploy`.
- Code lesen, nicht Docs glauben — `PRODUCT.md`/`NEXT.md` können veraltet sein.
- `firebase.config.js` lokal, nie committen (Vorlage `.template`). `RESULTS.md` nie committen.
- Alte PWA-Installationen müssen weiterlaufen (Pfade, SW-Name `sw.js`, Icons).
- **Upstream Calisthenics**: `upstream/6pack-dev` (Git-Submodule, gepinnt) ist die dauerhafte Quelle für Stoppuhr/Timer (`skills/runner/engine.js`, `signals.js`). Nie kopieren, nie dort editieren; nur importieren. Aktualisieren: `git submodule update --remote upstream/6pack-dev`, testen, Pointer committen. Nach Clone: `git submodule update --init`. Nur die Uhr-Mechanik nutzen, nicht das Skill-Modell (skill/stage/RPE).
- Katalog-Chunk (~3,5 MB) nur bei Suche/Speichern laden, nie beim Start von v2.
- Änderungen unter `src/views/Session`: dortige `AGENTS.md` beachten.
