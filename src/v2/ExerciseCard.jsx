import { toggleAll, addSet, removeLastSet, toggleSet, updateSet, adoptLast, applyHint, isExerciseDone, lastLabel, progressionHint } from './logic.js';

// Eine Übung: Vorwert-Zeile, Satz-Zeilen (Wdh. | kg | ✓), Steigerungs-Chip.
// Smart = ein Tipp: "Wie letztes Mal" übernimmt, der Chip schlägt die Steigerung vor.
export default function ExerciseCard({ ex, last = [], target = null, onChange }) {
  const done = isExerciseDone(ex);
  const time = ex.trackingType === 'duration';
  const label = lastLabel(last);
  const hint = progressionHint(last, target ?? ex.sets.find((s) => s.target)?.target ?? null);
  return (
    <section className="v2-ex" data-done={done ? 'true' : 'false'} aria-label={ex.name}>
      <header className="v2-ex-head">
        <h3 className="v2-ex-name">{ex.name}</h3>
        {done && <span className="sup-tag sup-tag-done">erledigt</span>}
      </header>
      {ex.planned ? <p className="v2-plan">Plan: {ex.planned}</p> : null}
      {ex.note ? <p className="v2-ex-note">{ex.note}</p> : null}
      {label ? (
        <div className="v2-smart">
          <span className="v2-last">Letztes Mal: {label}</span>
          <button type="button" className="v2-chip" onClick={() => onChange(adoptLast(ex, last))}>Übernehmen</button>
          {hint ? <button type="button" className="v2-chip v2-chip--up" onClick={() => onChange(applyHint(ex, hint))}>{hint.label}</button> : null}
        </div>
      ) : null}
      <div className={`v2-cols${time ? ' v2-cols--time' : ''}`} aria-hidden="true">{time ? <><span /><span>Sek.</span><span /></> : <><span /><span>Wdh.</span><span>kg</span><span /></>}</div>
      {ex.sets.map((s, i) => (
        <div className={`v2-set${time ? ' v2-set--time' : ''}`} key={i} data-done={s.done ? 'true' : 'false'}>
          <span className="v2-set-no">{i + 1}</span>
          {time ? (
            <input className="input" inputMode="numeric" aria-label={`Satz ${i + 1} Sekunden`} placeholder={s.target || '–'}
              value={s.duration ?? ''} onChange={(e) => onChange(updateSet(ex, i, { duration: e.target.value }))} />
          ) : (
            <>
              <input className="input" inputMode="decimal" aria-label={`Satz ${i + 1} Wiederholungen`} placeholder={s.target || '–'}
                value={s.reps} onChange={(e) => onChange(updateSet(ex, i, { reps: e.target.value }))} />
              <input className="input" inputMode="decimal" aria-label={`Satz ${i + 1} Gewicht in Kilogramm`} placeholder="–"
                value={s.weight} onChange={(e) => onChange(updateSet(ex, i, { weight: e.target.value }))} />
            </>
          )}
          <button type="button" className="v2-check" aria-pressed={s.done} aria-label={`Satz ${i + 1} ${s.done ? 'zurücknehmen' : 'erledigt'}`}
            onClick={() => { if (navigator.vibrate && !s.done) navigator.vibrate(12); onChange(toggleSet(ex, i)); }}>✓</button>
        </div>
      ))}
      <div className="v2-set-actions">
        <button type="button" className="v2-link" onClick={() => onChange(toggleAll(ex))}>{done ? 'Zurücknehmen' : 'Übung erledigt'}</button>
        <button type="button" className="v2-link" onClick={() => onChange(addSet(ex))}>+ Satz</button>
        {ex.sets.length > 1 ? <button type="button" className="v2-link" onClick={() => onChange(removeLastSet(ex))}>− Satz</button> : null}
      </div>
    </section>
  );
}
