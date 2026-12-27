// Pure v2-Logik — frei von Firebase/React, testbar ohne Netz (logic.test.mjs).

import { setsSummary } from '../../app/js/schedule.js';

const blank = (v) => v === null || v === undefined || v === '';

export const num = (v) => {
  if (blank(v)) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

// "8-12" → 12, 10 → 10, "AMRAP" → null
export function topReps(target) {
  if (blank(target)) return null;
  const parts = String(target).split(/[-–]/).map(num).filter((n) => n !== null);
  return parts.length ? Math.max(...parts) : null;
}

const fmt = (n) => String(n).replace('.', ',');

// Zeit-Angaben aus dem Plan: "45 Sek.", "30 s", "2 Min" → Sekunden; sonst null.
export function parseSeconds(v) {
  if (blank(v)) return null;
  const m = String(v).trim().match(/^(\d+(?:[.,]\d+)?)\s*(sek\.?|sec\.?|s|min\.?)$/i);
  if (!m) return null;
  const n = Number(m[1].replace(',', '.'));
  return /^min/i.test(m[2]) ? Math.round(n * 60) : Math.round(n);
}
const hasTime = (sets = []) => sets.some((s) => num(s?.duration) !== null);

// Satz aus Plan-Vorlage (templateSets) oder Vorwert: Zahlen werden vorbelegt,
// Bereiche wie "8-12" bleiben leer (nichts erfinden), Ziel steht als Text daneben.
function planSet(t = {}, last = null, time = false) {
  const targetReps = t.reps ?? t.targetReps ?? null;
  if (time) {
    const secs = parseSeconds(targetReps) ?? num(last?.duration);
    return {
      reps: '', weight: '', duration: secs === null ? '' : String(secs),
      setType: t.setType || 'normal', done: false,
      target: targetReps !== null && targetReps !== '' ? String(targetReps) : '',
    };
  }
  const targetWeight = t.weight ?? t.targetWeight ?? null;
  const reps = num(targetReps) ?? num(last?.reps);
  const weight = num(targetWeight) ?? num(last?.weight);
  return {
    reps: reps === null ? '' : String(reps),
    weight: weight === null ? '' : String(weight),
    setType: t.setType || 'normal',
    done: false,
    target: targetReps !== null && targetReps !== '' ? String(targetReps) : '',
  };
}

// Übung aus dem Plan → Draft mit Sätzen. lastSets = Sätze vom letzten Mal.
export function makeExercise(planEx = {}, lastSets = [], from = null) {
  const tpl = Array.isArray(planEx.templateSets) && planEx.templateSets.length
    ? planEx.templateSets
    : Array.from({ length: Math.max(1, Number(planEx.target_sets ?? planEx.targetSets) || 3) }, () => ({
      reps: planEx.target_reps ?? null,
      weight: planEx.target_weight ?? planEx.weight ?? null,
    }));
  const time = ['duration', 'time'].includes(planEx.trackingType)
    || tpl.some((t) => parseSeconds(t.reps ?? t.targetReps ?? planEx.target_reps) !== null);
  return {
    key: String(planEx.id ?? planEx.exercise_id ?? planEx.name),
    id: planEx.exercise_id ?? planEx.id ?? null,
    name: planEx.name ?? 'Übung',
    note: planEx.note ?? '',
    trackingType: time ? 'duration' : 'weight_reps',
    planned: setsSummary(planEx),
    source: 'plan',
    routineLabel: from?.label ?? from?.name ?? '',
    sets: tpl.map((t, i) => planSet(t, lastSets[i] ?? lastSets[lastSets.length - 1] ?? null, time)),
  };
}

// Freie Übung: ein Satz, vorbelegt mit dem ersten Vorwert.
export function makeFreeExercise(rec = {}, lastSets = []) {
  const id = rec.exercise_id ?? rec.id ?? null;
  const name = rec.displayName ?? rec.name ?? 'Übung';
  const slug = String(name).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const seed = lastSets.length ? lastSets : [{}];
  const time = hasTime(lastSets);
  return {
    key: String(id ?? `inbox_${slug}`),
    id: id ?? `inbox_${slug}`,
    name,
    note: '',
    source: rec.source ?? (id ? 'unknown' : 'inbox'),
    trackingType: time ? 'duration' : 'weight_reps',
    sets: seed.map((s) => planSet({}, s, time)),
  };
}

export const addSet = (ex) => {
  const last = ex.sets[ex.sets.length - 1] ?? {};
  return { ...ex, sets: [...ex.sets, { reps: last.reps ?? '', weight: last.weight ?? '', ...(ex.trackingType === 'duration' ? { duration: last.duration ?? '' } : {}), setType: 'normal', done: false, target: last.target ?? '' }] };
};
export const removeLastSet = (ex) => (ex.sets.length > 1 ? { ...ex, sets: ex.sets.slice(0, -1) } : ex);
export const updateSet = (ex, i, patch) => ({ ...ex, sets: ex.sets.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) });
export const toggleSet = (ex, i) => updateSet(ex, i, { done: !ex.sets[i].done });

// Übung als Ganzes abhaken (ohne Werte zu erfinden) bzw. wieder zurücknehmen.
export const toggleAll = (ex) => {
  const all = ex.sets.length > 0 && ex.sets.every((s) => s.done);
  return { ...ex, sets: ex.sets.map((s) => ({ ...s, done: !all })) };
};

// "Wie letztes Mal": Werte vom letzten Mal übernehmen (Anzahl bleibt, fehlende = letzter Wert).
export function adoptLast(ex, lastSets = []) {
  if (!lastSets.length) return ex;
  return {
    ...ex,
    sets: ex.sets.map((s, i) => {
      const l = lastSets[i] ?? lastSets[lastSets.length - 1];
      if (ex.trackingType === 'duration') { const d = num(l.duration); return { ...s, duration: d === null ? s.duration : String(d) }; }
      const reps = num(l.reps);
      const weight = num(l.weight);
      return { ...s, reps: reps === null ? s.reps : String(reps), weight: weight === null ? s.weight : String(weight) };
    }),
  };
}

export const lastLabel = (lastSets = []) => {
  if (hasTime(lastSets)) {
    const t = lastSets.filter((x) => num(x.duration) !== null).map((x) => num(x.duration));
    return t.every((x) => x === t[0]) ? `${t.length} × ${fmt(t[0])} Sek.` : t.map((x) => `${fmt(x)} Sek.`).join(' · ');
  }
  const sets = lastSets.filter((s) => num(s.reps) !== null || num(s.weight) !== null);
  if (!sets.length) return '';
  const w = num(sets[0].weight);
  const same = sets.every((s) => num(s.reps) === num(sets[0].reps) && num(s.weight) === w);
  const unit = (n) => (n === null ? '' : ` · ${fmt(n)} kg`);
  if (same) return `${sets.length} × ${fmt(num(sets[0].reps) ?? '?')}${unit(w)}`;
  return sets.map((s) => `${fmt(num(s.reps) ?? '?')}${num(s.weight) === null ? '' : `×${fmt(num(s.weight))}`}`).join(' · ');
};

// Steigerungsvorschlag aus dem letzten Mal. null = keiner (ehrlich: nichts raten).
export function progressionHint(lastSets = [], targetReps = null) {
  const sets = lastSets.filter((s) => num(s.reps) !== null);
  if (!sets.length) return null;
  const top = topReps(targetReps);
  const reps = sets.map((s) => num(s.reps));
  const weights = sets.map((s) => num(s.weight));
  const w0 = weights[0];
  if (top !== null && reps.every((r) => r >= top) && w0 !== null && weights.every((w) => w === w0)) {
    return { kind: 'weight', weight: w0 + 2.5, label: `+2,5 kg → ${fmt(w0 + 2.5)} kg` };
  }
  const minReps = Math.min(...reps);
  if (top !== null && minReps < top && weights.every((w) => w === w0)) {
    return { kind: 'reps', reps: minReps + 1, label: `${minReps + 1} Wdh. schaffen` };
  }
  return null;
}

export function applyHint(ex, hint) {
  if (!hint) return ex;
  if (hint.kind === 'weight') return { ...ex, sets: ex.sets.map((s) => ({ ...s, weight: String(hint.weight) })) };
  return { ...ex, sets: ex.sets.map((s) => ({ ...s, reps: String(hint.reps) })) };
}

export const isExerciseDone = (ex) => ex.sets.length > 0 && ex.sets.every((s) => s.done);
export const doneSetCount = (ex) => ex.sets.filter((s) => s.done).length;
export const progressOf = (exs) => ({ done: exs.filter(isExerciseDone).length, total: exs.length });

// Nur erledigte Sätze landen im Logbuch. Leere Felder werden nicht erfunden.
export function toSessionExercises(exs) {
  return exs
    .map((ex) => ({
      id: ex.id,
      exercise_id: ex.id,
      name: ex.name,
      note: ex.note ?? '',
      source: ex.source ?? 'unknown',
      primaryMuscles: ex.primaryMuscles ?? [],
      secondaryMuscles: ex.secondaryMuscles ?? [],
      stabilizers: ex.stabilizers ?? [],
      ...(ex.trackingType === 'duration' ? { trackingType: 'duration' } : {}),
      setsArray: ex.sets
        .filter((s) => s.done)
        .map((s) => (ex.trackingType === 'duration'
          ? { reps: '', weight: '', duration: s.duration ?? '', setType: s.setType || 'normal', rir: '' }
          : { reps: s.reps ?? '', weight: s.weight ?? '', setType: s.setType || 'normal', rir: '' })),
      slotId: null,
    }))
    .filter((ex) => ex.setsArray.length > 0);
}

const exId = (e) => String(e?.exercise_id ?? e?.id ?? e?.name ?? '');

// Egal woher die Übungen stammen (Plan, frei): dieselben Übungen im selben Standardformat,
// in dieselbe Tages-Session (kanonisches Dokument `date`, wie der Session-Tab sie liest).
// Vorhandenes bleibt: gleiche Übung wird ersetzt, neue angehängt, fremde Felder bleiben.
export function mergeIntoSession(existing = {}, drafts = [], { label = '', startedAt = null, effort = null, now = Date.now() } = {}) {
  const incoming = toSessionExercises(drafts);
  const base = Array.isArray(existing.exercises) ? existing.exercises : [];
  const byId = new Map(incoming.map((e) => [exId(e), e]));
  const merged = base.map((e) => byId.get(exId(e)) ?? e);
  const have = new Set(base.map(exId));
  for (const e of incoming) if (!have.has(exId(e))) merged.push(e);
  const minutes = startedAt !== null && startedAt !== undefined ? Math.max(1, Math.round((now - startedAt) / 60000)) : null;
  const blank = (v) => v === null || v === undefined || v === '';
  return {
    effort: null, mood: '', location: '', notes: '', trainingsart: '', sessionMode: 'strength', slots: [],
    ...existing,
    block: blank(existing.block) ? label : existing.block,
    // Angabe von jetzt gewinnt; ohne Angabe bleibt, was schon in der Session steht.
    ...(Number.isInteger(effort) && effort >= 1 && effort <= 10 ? { effort } : {}),
    exercises: merged,
    ...(blank(existing.duration) && minutes ? { duration: minutes } : {}),
  };
}

export const volumeOf = (exs) => exs.reduce((sum, ex) => sum + ex.sets.reduce((a, s) => (s.done ? a + (num(s.reps) ?? 0) * (num(s.weight) ?? 0) : a), 0), 0);

// Vorwerte nachträglich einsetzen — nur in leere Felder, nie über Eingetipptes.
export function fillBlanks(ex, lastSets = []) {
  if (!lastSets.length) return ex;
  return {
    ...ex,
    sets: ex.sets.map((s, i) => {
      const l = lastSets[i] ?? lastSets[lastSets.length - 1];
      if (ex.trackingType === 'duration') { const d = num(l.duration); return { ...s, duration: (s.duration === '' || s.duration == null) && d !== null ? String(d) : s.duration }; }
      const reps = num(l.reps);
      const weight = num(l.weight);
      return {
        ...s,
        reps: s.reps === '' && reps !== null ? String(reps) : s.reps,
        weight: s.weight === '' && weight !== null ? String(weight) : s.weight,
      };
    }),
  };
}

// Gespeicherte Tages-Session wieder als Draft-Übungen (Session öffnen = sehen, was schon geloggt ist).
export function exercisesFromSession(session = {}) {
  return (session.exercises ?? []).map((ex) => ({
    key: String(ex.id ?? ex.exercise_id ?? ex.name),
    id: ex.id ?? ex.exercise_id ?? null,
    name: ex.name ?? 'Übung',
    note: ex.note ?? '',
    source: ex.source ?? 'unknown',
    primaryMuscles: ex.primaryMuscles ?? [],
    secondaryMuscles: ex.secondaryMuscles ?? [],
    stabilizers: ex.stabilizers ?? [],
    trackingType: ex.trackingType === 'duration' || hasTime(ex.setsArray ?? ex.sets) ? 'duration' : 'weight_reps',
    sets: (ex.setsArray ?? ex.sets ?? []).map((s) => ({
      reps: blank(s.reps) ? '' : String(s.reps),
      weight: blank(s.weight) ? '' : String(s.weight),
      ...(!blank(s.duration) ? { duration: String(s.duration) } : {}),
      setType: s.setType || 'normal',
      done: true,
      target: '',
    })),
  }));
}

// Plan-Übungen zur Auswahl hinzufügen — Vorhandenes (gleicher Schlüssel) bleibt unberührt.
export function addPlanExercises(current = [], routine = {}) {
  const have = new Set(current.map((e) => e.key));
  const fresh = (routine.exercises ?? [])
    .map((p) => makeExercise(p, [], routine))
    .filter((e) => !have.has(e.key));
  return [...current, ...fresh];
}

// Plan-Tage: der zum Wochentag passende zuerst (0 = Montag), Rest in Planreihenfolge.
export function orderRoutines(routines = [], weekday = 0) {
  const hit = (r) => (Array.isArray(r.weekdays) && r.weekdays.includes(weekday) ? 0 : 1);
  return [...routines].sort((a, b) => hit(a) - hit(b));
}

// ── Tageswahl (nachträglich loggen) ──
// ISO-Tag verschieben; Mittag als Anker, damit Zeitumstellung den Tag nicht kippt.
export function shiftDay(iso, delta = 0) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + delta);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MONTHS = ['Jan', 'Feb', 'März', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export function dayLabel(iso, todayIso) {
  if (iso === todayIso) return 'Heute';
  if (iso === shiftDay(todayIso, -1)) return 'Gestern';
  const d = new Date(`${iso}T12:00:00`);
  return `${DAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}

// Anstrengung 1–10 (wie der Regler im Session-Tab). Kurzer Hinweistext zur Einordnung.
export function effortLabel(n) {
  if (!Number.isInteger(n) || n < 1 || n > 10) return '';
  if (n <= 3) return 'leicht';
  if (n <= 6) return 'mittel';
  if (n <= 8) return 'hart';
  return 'am Limit';
}
