# AGENTS.md — vos-training (Produkt-Ordner)

Klienten-App „Mein Training" (vos-training.web.app). Eigener Ordner, geforkt
aus plan-dev + fitness-dev (Remotes unten, Ausgangsmaterial-Kopien in
~/.vibe/forks/vos-training/). v1 = Basis, v2 entsteht hier mit plan-dev-Design.

- Bauen: `pnpm build` (Tests müssen grün sein), Deploy: `pnpm deploy` — manuell
  vom Laptop, KEIN CI-Deploy (Owner 2026-12-09).
- firebase.config.js: lokal, nie committen (Vorlage: .template).
- Alte PWA-Installationen müssen immer weiter funktionieren (Pfade, SW-Name, Icons).
- Doku: TODO.md/RESULTS.md/NEXT.md im Root; RESULTS.md nie committen.
