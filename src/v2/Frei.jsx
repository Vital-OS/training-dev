import { useEffect, useRef, useState } from 'react';
import ExerciseCard from './ExerciseCard.jsx';
import Search from './Search.jsx';
import { DEMO, lastSetsFor, loadSessionDoc, saveSessionDoc, warmLog } from './api.js';
import { readDraft, writeDraft, clearDraft } from './draft.js';
import { localDay } from '../../app/js/schedule.js';
import { makeFreeExercise, exercisesFromSession, buildSessionDoc, doneSetCount, volumeOf } from './logic.js';

// Frei loggen: Übung suchen → Sätze (vorbelegt mit dem letzten Mal) → speichern.
// Pro Tag ein Dokument (sessions/{date}__v2free): wird beim Wiederöffnen fortgesetzt.
export default function Frei({ user }) {
  const today = localDay();
  const draftKey = [user.uid, 'free', today];
  const [exercises, setExercises] = useState([]);
  const [lasts, setLasts] = useState({});
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [ready, setReady] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    let alive = true;
    (async () => {
      const saved = readDraft(draftKey);
      let exs = saved?.exercises ?? [];
      if (!exs.length) { try { exs = exercisesFromSession(await loadSessionDoc(user.uid, today, 'v2free') ?? {}); } catch { /* offline: leer starten */ } }
      if (!alive) return;
      setExercises(exs); setReady(true);
      const found = {};
      for (const ex of exs) { const s = await lastSetsFor(user.uid, ex.id); if (s.length) found[ex.key] = s; }
      if (alive) setLasts(found);
    })();
    return () => { alive = false; };
  }, [user.uid]);
  useEffect(() => { if (ready) writeDraft(draftKey, { exercises, startedAt: startedAt.current }); }, [exercises, ready]);

  async function add(rec) {
    setOpen(false);
    const last = await lastSetsFor(user.uid, rec.id);
    const ex = makeFreeExercise(rec, last);
    setExercises((prev) => (prev.some((e) => e.key === ex.key) ? prev : [...prev, ex]));
    if (last.length) setLasts((l) => ({ ...l, [ex.key]: last }));
  }
  const change = (i) => (next) => setExercises((prev) => prev.map((e, idx) => (idx === i ? next : e)));
  const remove = (i) => setExercises((prev) => prev.filter((_, idx) => idx !== i));
  const sets = exercises.reduce((n, e) => n + doneSetCount(e), 0);
  useEffect(() => { if (sets > 0 && !DEMO) warmLog().catch(() => {}); }, [sets > 0]);

  async function save() {
    setBusy(true); setMsg(null);
    try {
      await saveSessionDoc(today, buildSessionDoc({ label: 'Freies Training', exercises, startedAt: startedAt.current }), 'v2free');
      clearDraft(draftKey);
      setMsg(`Gespeichert · ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}${volumeOf(exercises) ? ` · ${Math.round(volumeOf(exercises))} kg bewegt` : ''}`);
    } catch { setMsg('Speichern hat nicht geklappt. Dein Entwurf bleibt auf dem Gerät — versuch es gleich noch einmal.'); }
    setBusy(false);
  }

  return (
    <main className="sup-screen v2-screen" id="main" tabIndex={-1}>
      <div className="sup-head sup-head--mb"><div><div className="sup-kicker">Frei loggen</div><h1 className="sup-title">Was trainierst du?</h1></div></div>
      {DEMO ? <p className="sup-foot-note">Demo — Suche und Speichern brauchen die echte App mit Anmeldung.</p> : null}
      <div className="list">
        {exercises.map((ex, i) => (
          <div key={ex.key}>
            <ExerciseCard ex={ex} last={lasts[ex.key] ?? []} onChange={change(i)} />
            <button type="button" className="v2-link v2-link--center" onClick={() => remove(i)}>Übung entfernen</button>
          </div>
        ))}
      </div>
      <button type="button" className="sup-btn sup-btn-secondary sup-btn-full v2-add" onClick={() => setOpen(true)}>+ Übung</button>
      {msg ? <p className={msg.startsWith('Gespeichert') ? 'v2-ok' : 'sup-error-line'} role="status">{msg}</p> : null}
      {exercises.length ? (
        <div className="v2-actions">
          <button className="sup-btn sup-btn-primary sup-btn-full" disabled={busy || sets === 0} onClick={save}>{busy ? 'Speichert …' : `Speichern${sets ? ` · ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}` : ''}`}</button>
        </div>
      ) : <p className="sup-foot-note">Tipp „+ Übung", such eine Übung — die Werte vom letzten Mal sind schon eingetragen.</p>}
      {open ? <Search uid={user.uid} onPick={add} onClose={() => setOpen(false)} /> : null}
    </main>
  );
}
