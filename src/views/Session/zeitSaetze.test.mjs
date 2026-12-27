import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routineToSessionDraft, mergeDraftIntoExercises } from '../Plan/lib/sessionDraft.js';
import { prevSetsFromHistory, progressSets, formatPrevSummary } from './utils.js';

const routine = {
  label: 'Core',
  exercises: [
    { exercise_id: 'plank', name: 'Plank', trackingType: 'duration', templateSets: [{ duration: 45 }, { duration: 45 }] },
    { exercise_id: 'bank', name: 'Bankdrücken', templateSets: [{ reps: 8, weight: 60 }] },
  ],
};

test('Plan-Entwurf: Zeit-Übung bekommt trackingType und Sekunden-Sätze, keine Sekunden-im-Reps-Notiz', () => {
  const { exercises } = routineToSessionDraft(routine);
  const [plank, bank] = exercises;
  assert.equal(plank.trackingType, 'duration');
  assert.equal(plank.setsArray.length, 2);
  assert.deepEqual(plank.setsArray[0], { reps: '', weight: '', duration: '' });
  assert.ok(!String(plank.note).includes('Wdh.-Feld'));
  assert.equal(bank.trackingType, undefined);
  assert.deepEqual(bank.setsArray[0], { reps: '', weight: '' });
});

test('Entwurf in bestehende Session: trackingType bleibt erhalten', () => {
  const { exercises } = routineToSessionDraft(routine);
  const merged = mergeDraftIntoExercises([{ id: 'plank', name: 'Plank', setsArray: [{ reps: '30', weight: '' }] }], { exercises });
  assert.equal(merged[0].trackingType, 'duration');
  assert.equal(merged[0].setsArray.length, 3);
});

test('Letztes Mal: Zeit-Sätze bleiben erhalten und werden als Sekunden zusammengefasst', () => {
  const prev = { setsArray: [{ duration: '45' }, { duration: '45' }, { duration: '50' }] };
  assert.deepEqual(prevSetsFromHistory(prev).map((s) => s.duration), ['45', '45', '50']);
  assert.equal(formatPrevSummary({ setsArray: [{ duration: '45' }, { duration: '45' }] }), '2× 45 s');
  assert.equal(formatPrevSummary(prev), '45 s, 45 s, 50 s');
});

test('Progression: Zeit-Satz +5 s, Kraftsatz wie bisher', () => {
  assert.equal(progressSets([{ reps: '', weight: '', duration: '45' }])[0].duration, '50');
  assert.equal(progressSets([{ reps: '8', weight: '60' }])[0].weight, '62.5');
});
