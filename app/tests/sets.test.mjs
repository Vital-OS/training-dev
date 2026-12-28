import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasSetGrid, setsOf, setLabel, toggleSetIdx, isExerciseDone } from '../js/sets.js';

test('hasSetGrid: nur bei Coach-Satzvorlage', () => {
  assert.equal(hasSetGrid({ target_sets: 3 }), false);
  assert.equal(hasSetGrid({ templateSets: [] }), false);
  assert.equal(hasSetGrid({ templateSets: [{ reps: 10, weight: 16 }] }), true);
});

test('setsOf: Sätze aus dem Plan, sonst leer', () => {
  assert.deepEqual(setsOf({ templateSets: [{ reps: 12, weight: 40 }, { reps: 12, weight: 40 }] }), [
    { reps: 12, weight: 40 },
    { reps: 12, weight: 40 },
  ]);
  assert.deepEqual(setsOf({ target_sets: 3 }), []);
});

test('setLabel: Wdh × Gewicht, Zeit, Körpergewicht', () => {
  assert.equal(setLabel({ reps: 10, weight: 16 }), '10 × 16 kg');
  assert.equal(setLabel({ reps: '45 Sek.', weight: null }), '45 Sek.');
  assert.equal(setLabel({ reps: 8, weight: null }), '8');
  assert.equal(setLabel({ reps: 15, weight: 12 }), '15 × 12 kg');
});

test('toggleSetIdx: hinzufügen, entfernen, sortiert', () => {
  assert.deepEqual(toggleSetIdx([], 2), [2]);
  assert.deepEqual(toggleSetIdx([0, 2], 1), [0, 1, 2]);
  assert.deepEqual(toggleSetIdx([0, 1, 2], 1), [0, 2]);
});

test('isExerciseDone: erst wenn jeder Satz hakt', () => {
  assert.equal(isExerciseDone(3, [0, 1, 2]), true);
  assert.equal(isExerciseDone(3, [0, 2]), false);
  assert.equal(isExerciseDone(3, [0, 1, 2, 5]), true); //robust gegen Schiefstände
  assert.equal(isExerciseDone(0, [0]), false);
});
