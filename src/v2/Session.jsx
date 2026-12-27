import { useEffect, useRef, useState } from 'react';
import ExerciseCard from './ExerciseCard.jsx';
import Search from './Search.jsx';
import { createRestTimer, formatClock, formatElapsed, primeAudio, signal } from '../lib/clock.js';
import { useNow } from '../lib/useNow.js';
import { DEMO, loadPlan, loadDaySession, lastSetsFor, saveIntoDaySession, warmLog } from './api.js';
import { readDraft, writeDraft, clearDraft } from './draft.js';
import { localDay, routinesOf, weekdayIndex, weekdayFull, todaySession, setsSummary } from '../../app/js/schedule.js';
import {
  makeFreeExercise, addPlanExercises, orderRoutines, fillBlanks, exercisesFromSession,
  doneSetCount, volumeOf, isExerciseDone, progressOf, shiftDay, dayLabel, effortLabel,
} from './logic.js';

// Der Session-Tab v2: ein Bildschirm, die Übungen des Tages. Woher sie kommen (Coach-Plan
// oder Suche), ist egal — sie werden gleich dargestellt und gleich gespeichert.
export default function Session({ user }) {
  const today = localDay();
  const [date, setDate] = useState(today);
  const draftKey = [user.uid, 'session', date];
  const [exercises, setExercises] = useState([]);
  const [lasts, setLasts] = useState({});
  const [plan, setPlan] = useState(null);
  const [sheet, setSheet] = useState(null); // 'plan' | 'search' | null
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [effort, setEffort] = useState(null); // 1–10, optional
  const startedAt = useRef(Date.now());
  // Pausen-Timer: startet nach jedem abgehakten Satz (Uhr-Mechanik aus dem 6pack-Runner, siehe clock.js).
  const [rest, setRest] = useState(null);
  const restRef = useRef(null);
  restRef.current = rest;
  useNow(!!rest);
  useEffect(() => () => restRef.current?.stop(), []);
  function startRest(seconds) {
    primeAudio(); rest?.stop();
    setRest(createRestTimer(seconds, { onRestEnd: signal }));
  }
  const stopRest = () => { rest?.stop(); setRest(null); };

  // Öffnen: lokaler Entwurf gewinnt, sonst was heute schon gespeichert ist. Plan leise dazuladen.
  useEffect(() => {
    let alive = true;
    (async () => {
      startedAt.current = Date.now();
      const draft = readDraft(draftKey);
      let exs = draft?.exercises ?? [];
      let eff = draft?.effort ?? null;
      if (draft?.startedAt) startedAt.current = draft.startedAt;
      if (!exs.length) { try { const day = (await loadDaySession(user.uid, date)) ?? {}; exs = exercisesFromSession(day); eff = Number.isInteger(day.effort) ? day.effort : eff; } catch { /* offline: leer starten */ } }
      if (!alive) return;
      setExercises(exs); setEffort(eff); setReady(true);
      loadPlan(user.uid).then((p) => { if (alive) setPlan(p); }).catch(() => {});
      await loadLasts(exs, () => alive);
    })();
    return () => { alive = false; };
  }, [user.uid, date]);
  useEffect(() => { if (ready) writeDraft(draftKey, { exercises, effort, startedAt: startedAt.current }); }, [exercises, effort, ready]);

  // Tag wechseln: Entwurf des alten Tages liegt schon lokal; neuer Tag lädt Entwurf oder Gespeichertes.
  function goTo(next) {
    if (!next || next > today || next === date) return;
    stopRest(); setReady(false); setExercises([]); setEffort(null); setLasts({}); setMsg(null); setSheet(null);
    setDate(next);
  }

  async function loadLasts(list, stillAlive = () => true) {
    const found = {};
    for (const ex of list) { const s = await lastSetsFor(user.uid, ex.id); if (s.length) found[ex.key] = s; }
    if (!stillAlive()) return;
    setLasts((l) => ({ ...l, ...found }));
    setExercises((prev) => prev.map((ex) => (found[ex.key] && !ex.sets.some((s) => s.done) ? fillBlanks(ex, found[ex.key]) : ex)));
  }

  function takePlan(routine) {
    setSheet(null);
    const before = exercises.map((e) => e.key);
    const next = addPlanExercises(exercises, routine);
    setExercises(next);
    loadLasts(next.filter((e) => !before.includes(e.key)));
  }
  async function addFree(rec) {
    setSheet(null);
    const last = await lastSetsFor(user.uid, rec.id);
    const ex = makeFreeExercise(rec, last);
    setExercises((prev) => (prev.some((e) => e.key === ex.key) ? prev : [...prev, ex]));
    if (last.length) setLasts((l) => ({ ...l, [ex.key]: last }));
  }
  const change = (i) => (next) => setExercises((prev) => prev.map((e, idx) => (idx === i ? next : e)));
  const remove = (i) => setExercises((prev) => prev.filter((_, idx) => idx !== i));

  const sets = exercises.reduce((n, e) => n + doneSetCount(e), 0);
  const prog = progressOf(exercises);
  useEffect(() => { if (sets > 0 && !DEMO) warmLog().catch(() => {}); }, [sets > 0]);

  async function save() {
    setBusy(true); setMsg(null);
    const label = exercises.find((e) => e.routineLabel)?.routineLabel ?? 'Training';
    try {
      await saveIntoDaySession(date, exercises, { label, effort, startedAt: date === today ? startedAt.current : null });
    } catch {
      setMsg('Speichern hat nicht geklappt. Dein Entwurf bleibt auf dem Gerät — versuch es gleich noch einmal.');
      setBusy(false); return;
    }
    clearDraft(draftKey);
    setMsg(`Gespeichert · ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}${volumeOf(exercises) ? ` · ${Math.round(volumeOf(exercises))} kg bewegt` : ''}.`);
    setBusy(false);
  }

  const routines = plan ? orderRoutines(routinesOf(plan), weekdayIndex()) : [];
  const empty = ready && exercises.length === 0;
  // Was der Plan für heute vorsieht (Planung). Ohne Wochentage: der nächste Plantag der Reihe nach.
  const next = plan ? todaySession(plan, []) : null;
  const suggest = next?.routine ? {
    routine: next.routine,
    kicker: next.state === 'rest' ? `Als Nächstes im Plan · ${weekdayFull(next.weekday)}` : next.rotation ? 'Nächster im Plan' : 'Heute laut Plan',
  } : null;
  return (
    <main className="sup-screen v2-screen" id="main" tabIndex={-1}>
      <div className="sup-head sup-head--mb"><div><h1 className="sup-title">Training</h1></div></div>
      <nav className="v2-day" aria-label="Tag wählen">
        <button type="button" className="v2-day-btn" aria-label="Vorheriger Tag" onClick={() => goTo(shiftDay(date, -1))}>‹</button>
        <label className="v2-day-label">
          <span>{dayLabel(date, today)}</span>
          <input type="date" value={date} max={today} onChange={(e) => goTo(e.target.value)} aria-label="Datum wählen" />
        </label>
        <button type="button" className="v2-day-btn" aria-label="Nächster Tag" disabled={date >= today} onClick={() => goTo(shiftDay(date, 1))}>›</button>
      </nav>
      {exercises.length ? (
        <div className="sup-meter" aria-live="polite">
          <div className="sup-progress"><i style={{ width: `${prog.total ? (prog.done / prog.total) * 100 : 0}%` }} /></div>
          <p>{prog.done}/{prog.total} Übungen erledigt</p>
        </div>
      ) : null}
      {!ready ? <p className="sup-boot-msg v2-center">Lädt …</p> : null}
      {empty ? (
        <div className="v2-empty">
          {suggest ? (
            <section className="v2-suggest" aria-label="Plan">
              <div className="sup-kicker">{suggest.kicker}{plan?.name ? ` · ${plan.name}` : ''}</div>
              <h2 className="v2-suggest-title">{suggest.routine.label ?? suggest.routine.name ?? 'Plan'}</h2>
              <ul className="v2-suggest-list">
                {(suggest.routine.exercises ?? []).map((p) => (
                  <li key={p.id ?? p.name}><span>{p.name}</span><span className="v2-plan">{setsSummary(p)}</span></li>
                ))}
              </ul>
              {plan?.description ? <details className="v2-coachnote"><summary>Hinweis von deinem Coach</summary><p>{plan.description}</p></details> : null}
              <button className="sup-btn sup-btn-primary sup-btn-full" onClick={() => takePlan(suggest.routine)}>Übernehmen und loggen</button>
              {routines.length > 1 ? <button type="button" className="v2-link v2-link--center" onClick={() => setSheet('plan')}>Anderer Plantag</button> : null}
            </section>
          ) : <p>{date === today ? 'Was trainierst du heute?' : 'Was hast du an diesem Tag trainiert?'}</p>}
          <button className={`sup-btn sup-btn-${suggest ? 'secondary' : 'primary'} sup-btn-full`} onClick={() => setSheet('search')}>Etwas anderes loggen · + Übung</button>
        </div>
      ) : null}
      <div className="list">
        {exercises.map((ex, i) => (
          <div key={ex.key}>
            <ExerciseCard ex={ex} last={lasts[ex.key] ?? []} onChange={change(i)} onSetDone={(time) => startRest(time ? 60 : 90)} />
            {!isExerciseDone(ex) && doneSetCount(ex) === 0 ? <button type="button" className="v2-link v2-link--center" onClick={() => remove(i)}>Übung entfernen</button> : null}
          </div>
        ))}
      </div>
      {exercises.length ? (
        <div className="v2-add-row">
          <button type="button" className="sup-btn sup-btn-secondary" onClick={() => setSheet('search')}>+ Übung</button>
          {routines.length ? <button type="button" className="sup-btn sup-btn-secondary" onClick={() => setSheet('plan')}>Plan übernehmen</button> : null}
        </div>
      ) : null}
      {exercises.length ? (
        <section className="v2-effort" aria-label="Anstrengung">
          <div className="v2-effort-head"><span>Anstrengung (RPE)</span><span className="v2-effort-val">{effort ? `${effort} · ${effortLabel(effort)}` : 'optional'}</span></div>
          <div className="v2-effort-grid">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button key={n} type="button" className="v2-effort-btn" aria-pressed={effort === n} onClick={() => setEffort(effort === n ? null : n)}>{n}</button>
            ))}
          </div>
        </section>
      ) : null}
      {msg ? <p className={msg.startsWith('Gespeichert') ? 'v2-ok' : 'sup-error-line'} role="status">{msg}</p> : null}
      {exercises.length ? (
        <div className="v2-actions">
          {rest ? (() => { const st = rest.state(); return (
            <div className={`v2-rest${st.ended ? ' is-over' : ''}`} role="timer" aria-live="off">
              <span className="v2-rest-label">{st.ended ? 'Weiter geht’s' : 'Pause'}</span>
              <strong className="v2-rest-time">{st.ended ? `+${formatElapsed(st.over)}` : formatClock(st.left)}</strong>
              <button type="button" className="v2-chip" onClick={() => rest.add(30000)}>+30 s</button>
              <button type="button" className="v2-chip" onClick={stopRest}>{st.ended ? 'Weiter' : 'Überspringen'}</button>
            </div>
          ); })() : null}
          <button className="sup-btn sup-btn-primary sup-btn-full" disabled={busy || sets === 0} onClick={save}>{busy ? 'Speichert …' : `Speichern${sets ? ` · ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}` : ''}`}</button>
          <p className="v2-hint">Gespeichert wird nur, was du abgehakt hast.</p>
        </div>
      ) : null}
      {DEMO ? <p className="sup-foot-note">Demo — Suche und Speichern brauchen die echte App mit Anmeldung.</p> : null}
      {sheet === 'search' ? <Search uid={user.uid} onPick={addFree} onClose={() => setSheet(null)} /> : null}
      {sheet === 'plan' ? (
        <div className="v2-search" role="dialog" aria-modal="true" aria-label="Plan übernehmen">
          <div className="v2-search-bar"><h2 className="v2-sheet-h">Aus deinem Plan</h2><button type="button" className="sup-btn sup-btn-secondary" onClick={() => setSheet(null)}>Schließen</button></div>
          <div className="v2-search-list">
            {routines.map((r) => (
              <button key={r.id ?? r.label} type="button" className="exrow" onClick={() => takePlan(r)}>
                <span className="sup-ex-body">
                  <span className="sup-ex-name">{r.label ?? r.name ?? 'Plan'}</span>
                  <span className="sup-ex-meta">{(r.exercises ?? []).length} Übungen</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </main>
  );
}
