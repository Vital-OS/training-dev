// Plan-Logging im Standard-Session-Format (Owner-Regel 2026-12-28): Was die Plan-App
// loggt, ist dieselbe Tages-Session wie im Session-Tab — fitness/{uid}/sessions/{date}
// mit exercises[{id,name,setsArray:[{reps,weight[,duration]}],note,source:'plan'}].
// Die Plan-App führt kein eigenes Log-Format (kein setLogs/completions mehr).
// Pure Logik, frei von Firebase: testbar ohne Netz (tests/sessionlog.test.mjs).
import { routineToSessionDraft } from '../../src/views/Plan/lib/sessionDraft.js';

// Dieselbe Übungs-ID wie der Plan-Entwurf des Session-Tabs (sessionDraft.js).
export const exId = (ex, i) => ex.exercise_id || ex.id || `plan_${i}`;

const blank = (v) => v === '' || v === null || v === undefined;
export const isTime = (ex) => ex?.trackingType === 'duration';

// Ein Satz zählt, wenn sein Hauptwert (Wdh., bei Zeit-Sätzen Sekunden) eingetragen ist —
// oder, hat die Plan-Vorgabe keinen Wert, wenn er ausdrücklich als gemacht markiert ist (done).
export const setDone = (set, ex) => set?.done === true || !blank(isTime(ex) ? set?.duration : set?.reps);

export const exerciseDone = (ex) =>
  Array.isArray(ex?.setsArray) && ex.setsArray.length > 0 && ex.setsArray.every((s) => setDone(s, ex));

export function draftFor(routine, plan) {
  return routineToSessionDraft(routine, { planName: plan?.name ?? '' });
}

// Bestehende Tages-Session + Plan-Entwurf → Session mit allen Plan-Übungen.
// Schon vorhandene Übungen (gleiche id) bleiben unangetastet; nichts wird überschrieben.
export function sessionForDay(existing, routine, plan, date) {
  const draft = draftFor(routine, plan);
  const base = existing && typeof existing === 'object' ? existing : {};
  const have = Array.isArray(base.exercises) ? base.exercises.map((e) => ({ ...e })) : [];
  for (const ex of draft.exercises) {
    if (!have.some((e) => e.id === ex.id)) have.push({ ...ex, setsArray: ex.setsArray.map((s) => ({ ...s })) });
  }
  return {
    ...base,
    date,
    block: base.block || draft.block,
    exercises: have,
    planId: base.planId ?? plan?.id ?? null,
    routineId: base.routineId ?? routine?.id ?? null,
  };
}

const text = (v) => (blank(v) ? '' : String(v));

// Abhaken = „wie geplant gemacht": die Plan-Werte (Wdh., kg bzw. Sekunden) werden als Ist-Satz
// eingetragen. Wieder abhaken leert den Satz. Fehlt dem Plan der Hauptwert, steht stattdessen done:true.
export function checkSet(session, id, setIdx, tpl, on) {
  return {
    ...session,
    exercises: (session.exercises || []).map((e) => {
      if (e.id !== id) return e;
      const setsArray = (e.setsArray || []).map((s, i) => {
        if (i !== setIdx) return s;
        const { done, ...rest } = s;
        if (!on) return { ...rest, reps: '', weight: '', ...(isTime(e) ? { duration: '' } : {}) };
        const t = tpl || {};
        // plan-dev speichert templateSets mit targetReps/targetWeight/targetDuration;
        // ältere Entwürfe und die Demo verwenden reps/weight/duration.
        const next = {
          ...rest,
          reps: isTime(e) ? '' : text(t.reps ?? t.targetReps),
          weight: isTime(e) ? '' : text(t.weight ?? t.targetWeight),
          ...(isTime(e) ? { duration: text(t.duration ?? t.targetDuration) } : {}),
        };
        return setDone(next, e) ? next : { ...next, done: true };
      });
      return { ...e, setsArray };
    }),
  };
}

export function checkExercise(session, id, tplSets, on) {
  const ex = (session.exercises || []).find((e) => e.id === id);
  let out = session;
  (ex?.setsArray || []).forEach((_, i) => {
    out = checkSet(out, id, i, tplSets?.[i] ?? tplSets?.[tplSets.length - 1], on);
  });
  return out;
}

export function withSetValue(session, id, setIdx, field, value) {
  return {
    ...session,
    exercises: (session.exercises || []).map((e) => {
      if (e.id !== id) return e;
      const setsArray = (e.setsArray || []).map((s, i) => (i === setIdx ? { ...s, [field]: value } : s));
      return { ...e, setsArray };
    }),
  };
}

// Sind alle Plan-Übungen der Einheit in dieser Session vollständig geloggt?
export function routineDoneIn(session, routine) {
  if (!session || !routine) return false;
  const ids = (routine.exercises || []).map(exId);
  if (!ids.length) return false;
  return ids.every((id) => exerciseDone((session.exercises || []).find((e) => e.id === id)));
}

// Gehört diese Session zu dieser Einheit? (routineId, sonst Blockname wie der Session-Tab ihn speichert)
const belongs = (s, routine) =>
  s?.routineId ? s.routineId === routine.id : String(s?.block || '').startsWith(String(routine.label || '\u0000'));

// Abschlüsse aus Sessions abgeleitet — gleiche Form wie die alten completions, damit
// schedule.js (heute dran / erledigt / Rotation) unverändert bleibt.
export function completionsFromSessions(sessions = [], plan) {
  const routines = plan?.published?.routines ?? [];
  const out = [];
  for (const s of sessions) {
    const r = routines.find((x) => belongs(s, x));
    if (r && routineDoneIn(s, r)) out.push({ routineId: r.id, date: s.date, completedAt: `${s.date}T12:00:00.000Z` });
  }
  return out;
}

// Alte Abschlüsse (nur lesen) + abgeleitete; je Einheit und Tag nur einmal.
export function mergeCompletions(legacy = [], derived = []) {
  const seen = new Set();
  return [...derived, ...legacy].filter((c) => {
    const k = `${c.routineId ?? c.routine_id}|${c.date ?? String(c.completedAt || '').slice(0, 10)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
