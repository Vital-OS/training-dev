import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionForDay, checkSet, checkExercise, routineDoneIn, exerciseDone, completionsFromSessions, mergeCompletions } from '../js/sessionlog.js';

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

test('Abhaken trägt die Plan-Werte als Ist-Satz ein, Wieder-Abhaken leert', () => {
  let s = sessionForDay(null, routine, plan, '2026-12-28');
  s = checkSet(s, 'e1', 0, { reps: 10, weight: 16 }, true);
  assert.deepEqual(s.exercises[0].setsArray[0], { reps: '10', weight: '16' });
  assert.equal(exerciseDone(s.exercises[0]), false);
  s = checkSet(s, 'e1', 1, { reps: 10, weight: 16 }, true);
  assert.equal(exerciseDone(s.exercises[0]), true);
  s = checkSet(s, 'e1', 1, { reps: 10, weight: 16 }, false);
  assert.deepEqual(s.exercises[0].setsArray[1], { reps: '', weight: '' });
  assert.equal(exerciseDone(s.exercises[0]), false);
});

test('Zeit-Übung: Sekunden aus dem Plan; ohne Plan-Wert done:true', () => {
  let s = sessionForDay(null, routine, plan, '2026-12-28');
  s = checkSet(s, 'e2', 0, { duration: 45 }, true);
  assert.equal(s.exercises[1].setsArray[0].duration, '45');
  s = checkSet(s, 'e2', 0, {}, true);
  assert.equal(s.exercises[1].setsArray[0].done, true);
  assert.equal(exerciseDone(s.exercises[1]), true);
});

test('plan-dev target-* Werte werden beim Abhaken als Ist-Satz gespeichert', () => {
  const targetRoutine = {
    id: 'target', label: 'Target',
    exercises: [
      { id: 'strength', name: 'Kniebeuge', templateSets: [{ targetReps: 8, targetWeight: 60 }] },
      { id: 'time', name: 'Plank', trackingType: 'duration', templateSets: [{ targetDuration: 45 }] },
    ],
  };
  const targetPlan = { id: 'target-plan', published: { routines: [targetRoutine] } };
  let s = sessionForDay(null, targetRoutine, targetPlan, '2026-12-28');
  s = checkSet(s, 'strength', 0, targetRoutine.exercises[0].templateSets[0], true);
  assert.deepEqual(s.exercises[0].setsArray[0], { reps: '8', weight: '60' });
  s = checkSet(s, 'time', 0, targetRoutine.exercises[1].templateSets[0], true);
  assert.deepEqual(s.exercises[1].setsArray[0], { reps: '', weight: '', duration: '45' });
});

test('Einheit erledigt, wenn jede Übung komplett abgehakt ist', () => {
  let s = sessionForDay(null, routine, plan, '2026-12-28');
  s = checkExercise(s, 'e1', routine.exercises[0].templateSets, true);
  assert.equal(routineDoneIn(s, routine), false);
  s = checkExercise(s, 'e2', routine.exercises[1].templateSets, true);
  assert.equal(routineDoneIn(s, routine), true);
  assert.equal(completionsFromSessions([s], plan).length, 1);
  s = checkExercise(s, 'e2', routine.exercises[1].templateSets, false);
  assert.equal(completionsFromSessions([s], plan).length, 0);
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
