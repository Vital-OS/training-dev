// Satz-Grid (v2): Satz-Sprache aus fitness-devs Session-View (SetGridEditor),
// für den Klienten auf Ansehen + Abhaken reduziert. Werte kommen aus dem Plan
// des Coaches (templateSets) — der Klient editiert nichts, er trainiert.
export const hasSetGrid = (ex = {}) => Array.isArray(ex.templateSets) && ex.templateSets.length > 0;

export const setsOf = (ex = {}) => (hasSetGrid(ex) ? ex.templateSets : []);

export function setLabel(set = {}) {
  const reps = set.reps ?? null;
  const weight = set.weight ?? null;
  const hasR = reps !== null && reps !== undefined && reps !== '';
  const hasW = weight !== null && weight !== undefined && weight !== '';
  if (hasR && hasW) return `${reps} × ${weight}${typeof weight === 'number' ? ' kg' : ''}`;
  if (hasR) return String(reps);
  if (hasW) return `${weight}${typeof weight === 'number' ? ' kg' : ''}`;
  return 'Satz';
}

export function toggleSetIdx(doneIdxs = [], idx) {
  const s = new Set(doneIdxs);
  if (s.has(idx)) s.delete(idx);
  else s.add(idx);
  return [...s].sort((a, b) => a - b);
}

// Übung gilt als erledigt, wenn JEDER Satz abgehakt ist (Index 0..n-1 vollständig).
export function isExerciseDone(totalSets, doneIdxs = []) {
  if (!totalSets || totalSets < 1) return false;
  const have = new Set(doneIdxs);
  return Array.from({ length: totalSets }, (_, i) => i).every((i) => have.has(i));
}
