import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionForDay, withSetValue, routineDoneIn, exerciseDone, completionsFromSessions, mergeCompletions } from '../js/sessionlog.js';

const routine = {
  id: 't1', label: 'Tag 1',
  exercises: [
    { id: 'e1', name: 'Kniebeuge', templateSets: [{ reps: 10, weight: 16 }, { reps: 10, weight: 16 }] },
    { id: 'e2', name: 'Plank', trackingType: 'duration', templateSets: [{ duration: 45 }] },
  ],
};
const plan = { id: 'p1', name: 'Kraft', published: { routines: [routine] } };

test('sessionForDay: Plan-Entwurf im Session-Format, ohne Ist-Werte', () => {
  const s = sessionForDay(null, routine, plan, '2026-12-28');
  assert.equal(s.date, '2026-12-28');
  assert.equal(s.routineId, 't1');
  assert.deepEqual(s.exercises.map((e) => e.id), ['e1', 'e2']);
  assert.deepEqual(s.exercises[0].setsArray, [{ reps: '', weight: '' }, { reps: '', weight: '' }]);
  assert.equal(s.exercises[1].trackingType, 'duration');
  assert.deepEqual(s.exercises[1].setsArray, [{ reps: '', weight: '', duration: '' }]);
  assert.equal(s.exercises[0].source, 'plan');
});

test('sessionForDay: bestehende Session bleibt, nichts wird überschrieben', () => {
  const ex = { id: 'e1', name: 'Kniebeuge', setsArray: [{ reps: '8', weight: '20' }] };
  const free = { id: 'frei', name: 'Curls', setsArray: [{ reps: '12', weight: '10' }] };
  const s = sessionForDay({ block: 'Mein Block', effort: 7, exercises: [ex, free] }, routine, plan, '2026-12-28');
  assert.equal(s.block, 'Mein Block');
  assert.equal(s.effort, 7);
  assert.deepEqual(s.exercises.map((e) => e.id), ['e1', 'frei', 'e2']);
  assert.deepEqual(s.exercises[0].setsArray, [{ reps: '8', weight: '20' }]);
});

test('Satz eintragen → Übung und Einheit erledigt', () => {
  let s = sessionForDay(null, routine, plan, '2026-12-28');
  s = withSetValue(s, 'e1', 0, 'reps', '10');
  assert.equal(exerciseDone(s.exercises[0]), false);
  s = withSetValue(s, 'e1', 1, 'reps', '9');
  s = withSetValue(s, 'e1', 1, 'weight', '16');
  assert.equal(exerciseDone(s.exercises[0]), true);
  assert.equal(routineDoneIn(s, routine), false);
  s = withSetValue(s, 'e2', 0, 'duration', '45');
  assert.equal(routineDoneIn(s, routine), true);
});

test('completionsFromSessions: nur vollständig geloggte Einheiten', () => {
  let s = sessionForDay(null, routine, plan, '2026-12-28');
  assert.deepEqual(completionsFromSessions([s], plan), []);
  s = withSetValue(withSetValue(withSetValue(s, 'e1', 0, 'reps', '10'), 'e1', 1, 'reps', '10'), 'e2', 0, 'duration', '45');
  const c = completionsFromSessions([s], plan);
  assert.equal(c.length, 1);
  assert.equal(c[0].routineId, 't1');
  assert.equal(c[0].date, '2026-12-28');
});

test('Zuordnung ohne routineId über den Blocknamen (Session-Tab „Plan übernehmen")', () => {
  const s = { date: '2026-12-27', block: 'Tag 1 · Kraft', exercises: [
    { id: 'e1', setsArray: [{ reps: '10' }] }, { id: 'e2', trackingType: 'duration', setsArray: [{ duration: '40' }] } ] };
  assert.equal(completionsFromSessions([s], plan).length, 1);
});

test('mergeCompletions: alte nur lesen, keine Doppelten', () => {
  const m = mergeCompletions([{ routineId: 't1', date: '2026-12-28' }, { routineId: 't2', date: '2026-12-20' }], [{ routineId: 't1', date: '2026-12-28' }]);
  assert.equal(m.length, 2);
});
