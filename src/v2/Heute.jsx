import { useEffect, useMemo, useRef, useState } from 'react';
import ExerciseCard from './ExerciseCard.jsx';
import { DEMO, loadToday, saveDay, saveIntoDaySession, lastSetsFor, warmLog } from './api.js';
import { readDraft, writeDraft, clearDraft } from './draft.js';
import { headDate, localDay, todaySession, versionOf } from '../../app/js/schedule.js';
import {
  makeExercise, fillBlanks, applySetLogs, setLogsOf, doneExerciseKeys,
  progressOf, doneSetCount, volumeOf, isExerciseDone,
} from './logic.js';

const exTarget = (planEx) => planEx?.templateSets?.[0]?.reps ?? planEx?.target_reps ?? null;

export default function Heute({ user, goFrei }) {
  const [data, setData] = useState({ status: 'loading' });
  const [exercises, setExercises] = useState([]);
  const [lasts, setLasts] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const startedAt = useRef(Date.now());
  const today = localDay();

  async function load() {
    setData({ status: 'loading' });
    try {
      const { plan, completions } = await loadToday(user.uid);
      setData({ status: 'ready', plan, completions });
    } catch { setData({ status: 'error' }); }
  }
  useEffect(() => { load(); }, [user.uid]);

  const [early, setEarly] = useState(false);
  const base = useMemo(() => (data.plan ? todaySession(data.plan, data.completions) : { state: 'none' }), [data]);
  // Ruhetag: die nächste Einheit darf der Klient vorziehen.
  const session = base.state === 'rest' && early ? { state: 'open', routine: base.routine } : base;
  const routine = session.state === 'open' || session.state === 'done' ? session.routine : null;
  const draftKey = routine ? [user.uid, data.plan.id, routine.id, today] : null;

  // Einheit aufbauen: Plan → Satz-Draft; lokaler Entwurf oder gespeicherte setLogs gewinnen.
  useEffect(() => {
    if (!routine) { setExercises([]); return; }
    let exs = (routine.exercises ?? []).map((p) => makeExercise(p, []));
    const saved = readDraft(draftKey);
    if (saved && saved.exercises.length === exs.length) {
      exs = saved.exercises;
      if (saved.startedAt) startedAt.current = saved.startedAt;
    } else {
      const doc = (data.completions ?? []).find((c) => c.date === today && (c.routineId ?? c.routine_id) === routine.id);
      exs = applySetLogs(exs, doc?.setLogs);
    }
    setExercises(exs);
    // Vorwerte der letzten Einheit leise nachladen — nur leere Felder werden gefüllt.
    let alive = true;
    (async () => {
      const found = {};
      for (const p of routine.exercises ?? []) {
        const id = p.exercise_id ?? p.id;
        const sets = await lastSetsFor(user.uid, id);
        if (sets.length) found[String(p.id ?? p.exercise_id ?? p.name)] = sets;
      }
      if (!alive) return;
      setLasts(found);
      setExercises((prev) => prev.map((ex) => (found[ex.key] ? fillBlanks(ex, found[ex.key]) : ex)));
    })();
    return () => { alive = false; };
  }, [routine?.id, data.plan?.id]);

  useEffect(() => { if (draftKey && exercises.length && session.state === 'open') writeDraft(draftKey, { exercises, startedAt: startedAt.current }); }, [exercises]);

  const change = (i) => (next) => setExercises((prev) => prev.map((e, idx) => (idx === i ? next : e)));
  const prog = progressOf(exercises);
  const sets = exercises.reduce((n, e) => n + doneSetCount(e), 0);
  // Erster abgehakter Satz = Speichern kommt bald → Logbuch-Modul im Hintergrund vorladen.
  useEffect(() => { if (sets > 0 && !DEMO) warmLog().catch(() => {}); }, [sets > 0]);

  async function persist(logs, withSession) {
    setBusy(true); setMsg(null);
    try {
      await saveDay(user.uid, data.plan.id, routine, today, logs.doneExerciseIds, logs.setLogs);
      let sessionOk = true;
      if (withSession) {
        try { await saveIntoDaySession(today, exercises, { label: routine.label ?? routine.name ?? '', startedAt: startedAt.current }); }
        catch { sessionOk = false; }
      }
      clearDraft(draftKey);
      const { completions } = await loadToday(user.uid);
      setData((d) => ({ ...d, completions }));
      if (!sessionOk) setMsg('Abschluss gespeichert. Das Logbuch hat die Sätze nicht übernommen — dein Coach sieht die Einheit trotzdem.');
    } catch { setMsg('Speichern hat nicht geklappt. Prüf deine Verbindung und versuch es noch einmal.'); }
    setBusy(false);
  }
  const finish = () => persist({ doneExerciseIds: doneExerciseKeys(exercises), setLogs: setLogsOf(exercises) }, true);

  if (data.status === 'loading') return <main className="sup-screen"><div className="sup-hero sup-hero--mid"><p className="sup-boot-msg">Plan wird geladen…</p></div></main>;
  if (data.status === 'error') return (
    <main className="sup-screen"><div className="sup-hero"><h2>Plan konnte nicht geladen werden</h2><p>Prüf deine Verbindung und versuch es noch einmal.</p>
      <div className="sup-cta"><button className="sup-btn sup-btn-secondary sup-btn-full" onClick={load}>Erneut versuchen</button></div></div></main>
  );
  if (!data.plan || session.state === 'none') return (
    <main className="sup-screen"><div className="sup-hero"><h2>Noch kein Plan für dich</h2><p>Dein Coach stellt ihn bereit. Bis dahin kannst du frei trainieren und loggen.</p>
      <div className="sup-cta"><button className="sup-btn sup-btn-primary sup-btn-full" onClick={goFrei}>Frei loggen</button></div></div></main>
  );
  if (session.state === 'rest') return (
    <main className="sup-screen"><div className="sup-hero sup-hero--mid"><h2>Heute Pause.</h2>
      <p>Nächste Einheit: {session.routine.label}</p>
      <div className="sup-cta v2-stack">
        <button className="sup-btn sup-btn-primary sup-btn-full" onClick={() => setEarly(true)}>Nächste Einheit jetzt machen</button>
        <button className="sup-btn sup-btn-secondary sup-btn-full" onClick={goFrei}>Etwas anderes loggen</button>
      </div></div></main>
  );

  const done = session.state === 'done';
  return (
    <main className="sup-screen v2-screen" id="main" tabIndex={-1}>
      <div className="sup-head sup-head--mb">
        <div><div className="sup-kicker">{done ? 'Heute erledigt' : `Heute · ${headDate()}`}</div><h1 className="sup-title">{routine.label ?? 'Einheit'}</h1></div>
      </div>
      <div className="sup-row sup-row--tags">
        <span className="sup-tag">{data.plan.name ?? 'Plan'}</span>
        <span className="sup-tag">Version {versionOf(data.plan)}</span>
        <span className="sup-tag">{exercises.length} Übungen</span>
      </div>
      {done ? (
        <div className="sup-note-card sup-note-card--done sup-head--mb">
          <span className="sup-tag sup-tag-done">{prog.done === prog.total ? 'Erledigt — gut gemacht.' : `${prog.done} von ${prog.total} Übungen gemacht`}</span>
          <p className="v2-done-line">{sets ? `${sets} ${sets === 1 ? 'Satz' : 'Sätze'}` : 'Einheit abgehakt'}{volumeOf(exercises) ? ` · ${Math.round(volumeOf(exercises))} kg bewegt` : ''}</p>
          <button className="sup-btn sup-btn-secondary sup-btn-full" onClick={goFrei}>Noch etwas loggen</button>
        </div>
      ) : (
        <div className="sup-meter" aria-live="polite">
          <div className="sup-progress"><i style={{ width: `${prog.total ? (prog.done / prog.total) * 100 : 0}%` }} /></div>
          <p>{prog.done}/{prog.total} Übungen erledigt</p>
        </div>
      )}
      <div className="list">
        {done ? exercises.map((ex) => (
          <div className="v2-sum" key={ex.key}>
            <span className="v2-sum-name">{ex.name}</span>
            <span className={`sup-tag${isExerciseDone(ex) ? ' sup-tag-done' : ''}`}>
              {isExerciseDone(ex) ? 'gemacht' : doneSetCount(ex) ? `${doneSetCount(ex)}/${ex.sets.length} Sätze` : 'nicht gemacht'}
            </span>
          </div>
        )) : exercises.map((ex, i) => (
          <ExerciseCard key={ex.key} ex={ex} last={lasts[ex.key] ?? []} target={exTarget(routine.exercises[i])} onChange={change(i)} />
        ))}
      </div>
      {msg ? <p className="sup-error-line" role="alert">{msg}</p> : null}
      {!done && (
        <div className="v2-actions">
          <button className="sup-btn sup-btn-primary sup-btn-full" disabled={busy || sets === 0} onClick={finish}>{busy ? 'Speichert …' : `Einheit speichern${sets ? ` · ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}` : ''}`}</button>
          <p className="v2-hint">Gespeichert wird nur, was du abgehakt hast. Nicht gemachte Übungen bleiben offen.</p>
        </div>
      )}
      {DEMO ? <p className="sup-foot-note">Demo — es wird nichts gespeichert.</p> : null}
    </main>
  );
}
