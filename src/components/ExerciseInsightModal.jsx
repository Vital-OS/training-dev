import { useEffect, useRef } from 'react';
import { buildExerciseInsights } from '../lib/exerciseInsights.js';

export default function ExerciseInsightModal({ exercise, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (exercise) dialog.current.showModal();
  }, [exercise]);
  if (!exercise) return null;
  const info = buildExerciseInsights(exercise);
  return <dialog ref={dialog} onClose={onClose} aria-labelledby="exercise-name"
    className="m-auto max-h-[85dvh] w-11/12 max-w-md rounded-xl bg-[var(--card)] p-5 text-[var(--ink)] backdrop:bg-black/60">
    <h2 id="exercise-name" className="text-xl font-bold">{info.title}</h2>
    <p className="my-3">{info.learningGoal}</p>
    <ul className="list-disc space-y-2 pl-5">
      {info.coachCues.map(cue => <li key={cue}>{cue}</li>)}
    </ul>
    <button className="mt-5 min-h-11 font-bold" onClick={() => dialog.current.close()}>Zurück zum Training</button>
  </dialog>;
}
