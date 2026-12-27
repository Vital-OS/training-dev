import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  num, topReps, makeExercise, makeFreeExercise, addSet, removeLastSet, toggleSet, adoptLast,
  lastLabel, progressionHint, applyHint, isExerciseDone, progressOf,
  toSessionExercises, mergeIntoSession, volumeOf,
  fillBlanks, toggleAll, parseSeconds, exercisesFromSession, addPlanExercises, orderRoutines,
  shiftDay, dayLabel, effortLabel,
} from './logic.js';

test('num: Komma, leer, Müll', () => {
  assert.equal(num('12,5'), 12.5);
  assert.equal(num(''), null);
  assert.equal(num(null), null);
  assert.equal(num('abc'), null);
  assert.equal(num(0), 0);
});

test('topReps: Bereich, Zahl, Text', () => {
  assert.equal(topReps('8-12'), 12);
  assert.equal(topReps(10), 10);
  assert.equal(topReps('AMRAP'), null);
  assert.equal(topReps(null), null);
});

test('makeExercise: Plan-Zahlen vorbelegt, Bereich leer, Vorwert füllt Lücke', () => {
  const ex = makeExercise(
    { id: 'a', name: 'Kniebeuge', templateSets: [{ reps: 10, weight: 40 }, { reps: '8-12', weight: null }] },
    [{ reps: 9, weight: 42 }, { reps: 8, weight: 42 }],
  );
  assert.equal(ex.sets[0].reps, '10');
  assert.equal(ex.sets[0].weight, '40');
  assert.equal(ex.sets[1].reps, '8'); // Bereich → Vorwert
  assert.equal(ex.sets[1].weight, '42');
  assert.equal(ex.sets[1].target, '8-12');
  assert.equal(ex.sets.every((s) => s.done === false), true);
});

test('makeExercise: ohne templateSets → target_sets leere Sätze', () => {
  const ex = makeExercise({ name: 'Plank', target_sets: 2 });
  assert.equal(ex.sets.length, 2);
  assert.equal(ex.sets[0].reps, '');
});

test('makeFreeExercise: inbox-Slug ohne id, Vorwerte vorbelegt', () => {
  const ex = makeFreeExercise({ displayName: 'Meine Übung' }, [{ reps: 10, weight: 20 }, { reps: 10, weight: 20 }]);
  assert.equal(ex.id, 'inbox_meine-ubung');
  assert.equal(ex.source, 'inbox');
  assert.equal(ex.sets.length, 2);
  assert.equal(ex.sets[0].weight, '20');
  assert.equal(makeFreeExercise({ id: 'bench', name: 'Bankdrücken' }).sets.length, 1);
});

test('Sätze: addSet kopiert letzten Satz, removeLastSet lässt min. 1', () => {
  let ex = makeExercise({ name: 'X', templateSets: [{ reps: 10, weight: 5 }] });
  ex = addSet(ex);
  assert.equal(ex.sets.length, 2);
  assert.equal(ex.sets[1].reps, '10');
  assert.equal(ex.sets[1].done, false);
  ex = removeLastSet(removeLastSet(ex));
  assert.equal(ex.sets.length, 1);
});

test('Erledigt: Übung nur wenn alle Sätze, Fortschritt', () => {
  let a = makeExercise({ id: 'a', name: 'A', templateSets: [{ reps: 5 }, { reps: 5 }] });
  const b = makeExercise({ id: 'b', name: 'B', templateSets: [{ reps: 5 }] });
  a = toggleSet(a, 0);
  assert.equal(isExerciseDone(a), false);
  a = toggleSet(a, 1);
  assert.equal(isExerciseDone(a), true);
  assert.deepEqual(progressOf([a, b]), { done: 1, total: 2 });
  assert.equal(isExerciseDone({ sets: [] }), false);
});

test('adoptLast: übernimmt Vorwerte, fehlender Index = letzter Wert', () => {
  const ex = makeExercise({ name: 'X', templateSets: [{}, {}, {}] });
  const out = adoptLast(ex, [{ reps: 10, weight: 30 }, { reps: 9, weight: 30 }]);
  assert.deepEqual(out.sets.map((s) => s.reps), ['10', '9', '9']);
  assert.equal(adoptLast(ex, []), ex);
});

test('lastLabel: gleich → "3 × 10 · 40 kg", variabel → Liste, leer → ""', () => {
  assert.equal(lastLabel([{ reps: 10, weight: 40 }, { reps: 10, weight: 40 }, { reps: 10, weight: 40 }]), '3 × 10 · 40 kg');
  assert.equal(lastLabel([{ reps: 10, weight: 40 }, { reps: 8, weight: 42.5 }]), '10×40 · 8×42,5');
  assert.equal(lastLabel([]), '');
});

test('progressionHint: oberes Ziel erreicht → Gewicht; darunter → Wdh.; sonst null', () => {
  const full = [{ reps: 12, weight: 40 }, { reps: 12, weight: 40 }];
  assert.deepEqual(progressionHint(full, '8-12'), { kind: 'weight', weight: 42.5, label: '+2,5 kg → 42,5 kg' });
  const part = [{ reps: 10, weight: 40 }, { reps: 9, weight: 40 }];
  assert.equal(progressionHint(part, '8-12').kind, 'reps');
  assert.equal(progressionHint(part, '8-12').reps, 10);
  assert.equal(progressionHint(part, null), null);
  assert.equal(progressionHint([], '8-12'), null);
  assert.equal(progressionHint([{ reps: 12, weight: 40 }, { reps: 12, weight: 45 }], '8-12'), null);
});

test('applyHint setzt Gewicht bzw. Wdh. aller Sätze', () => {
  const ex = makeExercise({ name: 'X', templateSets: [{ reps: 10, weight: 40 }, { reps: 10, weight: 40 }] });
  assert.equal(applyHint(ex, { kind: 'weight', weight: 42.5 }).sets[1].weight, '42.5');
  assert.equal(applyHint(ex, { kind: 'reps', reps: 11 }).sets[0].reps, '11');
  assert.equal(applyHint(ex, null), ex);
});

test('Session-Übungen: nur erledigte Sätze, Standardformat, keine leeren Übungen', () => {
  let a = makeExercise({ id: 'a', name: 'A', templateSets: [{ reps: 10, weight: 20 }, { reps: 10, weight: 20 }] });
  const b = makeExercise({ id: 'b', name: 'B', templateSets: [{ reps: 5 }] });
  a = toggleSet(a, 0);
  const ex = toSessionExercises([a, b]);
  assert.equal(ex.length, 1);
  assert.deepEqual(ex[0].setsArray, [{ reps: '10', weight: '20', setType: 'normal', rir: '' }]);
  assert.equal(ex[0].slotId, null);
  assert.equal(ex[0].exercise_id, 'a');
});

test('mergeIntoSession: neue Session im Standardformat, Dauer, kein Fremdfeld', () => {
  let a = makeExercise({ id: 'a', name: 'A', templateSets: [{ reps: 10, weight: 20 }] });
  a = toggleSet(a, 0);
  const doc = mergeIntoSession({}, [a], { label: 'Tag 1', startedAt: 0, now: 45 * 60000 });
  assert.equal(doc.block, 'Tag 1');
  assert.equal(doc.duration, 45);
  assert.equal(doc.sessionMode, 'strength');
  assert.deepEqual(doc.slots, []);
  assert.equal('source' in doc, false);
  assert.equal('duration' in mergeIntoSession({}, [a], { label: 'x' }), false);
});

test('mergeIntoSession: Plan + frei in derselben Session, gleiche Übung ersetzt, Fremdes bleibt', () => {
  const existing = {
    block: 'Push', notes: 'Notiz', activityAddons: [{ type: 'run' }], duration: 60,
    exercises: [
      { id: 'a', exercise_id: 'a', name: 'A', setsArray: [{ reps: '5', weight: '10' }] },
      { id: 'z', exercise_id: 'z', name: 'Z', setsArray: [{ reps: '8', weight: '30' }] },
    ],
  };
  let a = makeExercise({ id: 'a', name: 'A', templateSets: [{ reps: 6, weight: 12 }] });
  let c = makeFreeExercise({ id: 'c', name: 'C' }, [{ reps: 9, weight: 15 }]);
  a = toggleSet(a, 0); c = toggleSet(c, 0);
  const doc = mergeIntoSession(existing, [a, c], { label: 'Egal', startedAt: 0, now: 60000 });
  assert.deepEqual(doc.exercises.map((e) => e.id), ['a', 'z', 'c']);
  assert.equal(doc.exercises[0].setsArray[0].reps, '6');
  assert.equal(doc.exercises[1].name, 'Z');
  assert.equal(doc.block, 'Push');
  assert.equal(doc.duration, 60);
  assert.equal(doc.notes, 'Notiz');
  assert.deepEqual(doc.activityAddons, [{ type: 'run' }]);
});

test('volumeOf: nur erledigte Sätze', () => {
  let a = makeExercise({ id: 'a', name: 'A', templateSets: [{ reps: 10, weight: 20 }, { reps: 10, weight: 20 }] });
  a = toggleSet(a, 0);
  assert.equal(volumeOf([a]), 200);
});

test('fillBlanks: nur leere Felder, Eingetipptes bleibt', () => {
  const ex = { key: 'a', sets: [{ reps: '', weight: '', done: false }, { reps: '7', weight: '', done: false }] };
  const out = fillBlanks(ex, [{ reps: 10, weight: 30 }]);
  assert.deepEqual(out.sets.map((s) => [s.reps, s.weight]), [['10', '30'], ['7', '30']]);
  assert.equal(fillBlanks(ex, []), ex);
});

test('toggleAll: hakt alle Sätze ab, nochmal = zurück, andere Übungen unberührt', () => {
  const ex = makeExercise({ id: 'a', name: 'A', templateSets: [{}, {}] });
  const on = toggleAll(ex);
  assert.deepEqual(on.sets.map((s) => s.done), [true, true]);
  assert.deepEqual(toggleAll(on).sets.map((s) => s.done), [false, false]);
  assert.deepEqual(toggleAll(toggleSet(ex, 0)).sets.map((s) => s.done), [true, true]);
});

test('Teilweise gemacht: nicht gemachte Übung bleibt aus der Session', () => {
  const a = toggleAll(makeExercise({ id: 'a', name: 'A', templateSets: [{ reps: 5, weight: 10 }] }));
  const b = makeExercise({ id: 'b', name: 'B', templateSets: [{ reps: 5, weight: 10 }] });
  assert.deepEqual(mergeIntoSession({}, [a, b]).exercises.map((e) => e.id), ['a']);
});

test('exercisesFromSession: Roundtrip über mergeIntoSession, Sätze gelten als erledigt', () => {
  let a = makeFreeExercise({ id: 'a', name: 'A' }, [{ reps: 8, weight: 50 }]);
  a = toggleSet(a, 0);
  const back = exercisesFromSession(mergeIntoSession({}, [a]));
  assert.equal(back[0].sets[0].reps, '8');
  assert.equal(back[0].sets[0].done, true);
  assert.equal(back[0].name, 'A');
});

test('addPlanExercises: hängt Plan-Übungen an, Vorhandenes bleibt', () => {
  const routine = { id: 'r1', label: 'Tag 1', exercises: [{ id: 'a', name: 'A', templateSets: [{ reps: 5 }] }, { id: 'b', name: 'B' }] };
  const mine = toggleAll(makeFreeExercise({ id: 'a', name: 'A' }, [{ reps: 9, weight: 1 }]));
  const out = addPlanExercises([mine], routine);
  assert.deepEqual(out.map((e) => e.key), ['a', 'b']);
  assert.equal(out[0], mine);
  assert.equal(out[1].routineLabel, 'Tag 1');
});

test('orderRoutines: Wochentags-Treffer zuerst, sonst Reihenfolge', () => {
  const rs = [{ id: 'a', weekdays: [0] }, { id: 'b', weekdays: [2] }, { id: 'c' }];
  assert.deepEqual(orderRoutines(rs, 2).map((r) => r.id), ['b', 'a', 'c']);
  assert.deepEqual(orderRoutines(rs, 5).map((r) => r.id), ['a', 'b', 'c']);
});

test('parseSeconds: Sek./s/Min, sonst null', () => {
  assert.equal(parseSeconds('45 Sek.'), 45);
  assert.equal(parseSeconds('30 s'), 30);
  assert.equal(parseSeconds('2 Min'), 120);
  assert.equal(parseSeconds('1,5 min'), 90);
  assert.equal(parseSeconds('10'), null);
  assert.equal(parseSeconds('8-12'), null);
  assert.equal(parseSeconds(null), null);
});

test('Zeit-Übung: Plank aus dem Plan bekommt Sekunden statt Wdh./kg', () => {
  const ex = makeExercise({ id: 'p', name: 'Plank', templateSets: [{ reps: '45 Sek.' }, { reps: '45 Sek.' }] });
  assert.equal(ex.trackingType, 'duration');
  assert.deepEqual(ex.sets.map((s) => [s.duration, s.reps, s.weight]), [['45', '', ''], ['45', '', '']]);
  assert.equal(ex.sets[0].target, '45 Sek.');
  assert.equal(makeExercise({ id: 'k', name: 'K', templateSets: [{ reps: 10, weight: 5 }] }).trackingType, 'weight_reps');
});

test('Zeit-Übung: Session-Format mit duration, Roundtrip, Vorwerte', () => {
  let ex = makeExercise({ id: 'p', name: 'Plank', templateSets: [{ reps: '45 Sek.' }] });
  ex = toggleSet(ex, 0);
  const out = toSessionExercises([ex])[0];
  assert.equal(out.trackingType, 'duration');
  assert.deepEqual(out.setsArray, [{ reps: '', weight: '', duration: '45', setType: 'normal', rir: '' }]);
  const back = exercisesFromSession(mergeIntoSession({}, [ex]))[0];
  assert.equal(back.trackingType, 'duration');
  assert.equal(back.sets[0].duration, '45');
  assert.equal(lastLabel([{ duration: 45 }, { duration: 45 }, { duration: 45 }]), '3 × 45 Sek.');
  assert.equal(lastLabel([{ duration: 40 }, { duration: 30 }]), '40 Sek. · 30 Sek.');
  const free = makeFreeExercise({ id: 'p2', name: 'Wandsitzen' }, [{ duration: 60 }]);
  assert.equal(free.trackingType, 'duration');
  assert.equal(free.sets[0].duration, '60');
  const blank = { ...ex, sets: [{ ...ex.sets[0], duration: '' }] };
  assert.equal(fillBlanks(blank, [{ duration: 50 }]).sets[0].duration, '50');
  assert.equal(adoptLast(ex, [{ duration: 55 }]).sets[0].duration, '55');
  assert.equal(addSet(ex).sets[1].duration, '45');
});

test('shiftDay: über Monats- und Jahresgrenze, Zeitumstellung', () => {
  assert.equal(shiftDay('2026-12-27', -1), '2026-12-26');
  assert.equal(shiftDay('2026-01-01', -1), '2025-12-31');
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDay('2026-03-29', 1), '2026-03-30'); // Zeitumstellung
  assert.equal(shiftDay('2026-10-25', -1), '2026-10-24');
  assert.equal(shiftDay('2026-12-27', 0), '2026-12-27');
});

test('dayLabel: Heute, Gestern, sonst Wochentag und Datum', () => {
  assert.equal(dayLabel('2026-12-27', '2026-12-27'), 'Heute');
  assert.equal(dayLabel('2026-12-26', '2026-12-27'), 'Gestern');
  assert.equal(dayLabel('2026-12-24', '2026-12-27'), 'Do, 24. Dez');
  assert.equal(dayLabel('2026-03-02', '2026-12-27'), 'Mo, 2. März');
});

test('Anstrengung: neue Angabe gewinnt, ohne Angabe bleibt Vorhandenes, ungültig wird ignoriert', () => {
  const drafts = [];
  assert.equal(mergeIntoSession({ effort: 6 }, drafts, { effort: 8 }).effort, 8);
  assert.equal(mergeIntoSession({ effort: 6 }, drafts, {}).effort, 6);
  assert.equal(mergeIntoSession({ effort: 6 }, drafts, { effort: null }).effort, 6);
  assert.equal(mergeIntoSession({}, drafts, { effort: 7 }).effort, 7);
  assert.equal(mergeIntoSession({}, drafts, {}).effort, null);
  assert.equal(mergeIntoSession({ effort: 6 }, drafts, { effort: 11 }).effort, 6);
  assert.equal(mergeIntoSession({ effort: 6 }, drafts, { effort: 0 }).effort, 6);
});

test('effortLabel', () => {
  assert.equal(effortLabel(2), 'leicht');
  assert.equal(effortLabel(5), 'mittel');
  assert.equal(effortLabel(8), 'hart');
  assert.equal(effortLabel(10), 'am Limit');
  assert.equal(effortLabel(null), '');
  assert.equal(effortLabel(11), '');
});
