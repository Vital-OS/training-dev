import { useEffect, useRef, useState } from 'react';
import { createStopwatch, formatElapsed, primeAudio } from '../lib/clock.js';
import { useNow } from '../lib/useNow.js';
import { toggleAll, addSet, removeLastSet, toggleSet, updateSet, adoptLast, applyHint, isExerciseDone, lastLabel, progressionHint } from './logic.js';

// Eine Übung: Vorwert-Zeile, Satz-Zeilen (Wdh. | kg | ✓), Steigerungs-Chip.
// Smart = ein Tipp: "Wie letztes Mal" übernimmt, der Chip schlägt die Steigerung vor.
export default function ExerciseCard({ ex, last = [], target = null, onChange, onSetDone }) {
  const [sw, setSw] = useState(null); // { i, h } — Stoppuhr läuft in Satz i
  const swRef = useRef(null);
  swRef.current = sw;
  useNow(!!sw);
  useEffect(() => () => swRef.current?.h.cancel(), []);
  const startSw = (i) => { primeAudio(); sw?.h.cancel(); setSw({ i, h: createStopwatch() }); };
  const stopSw = () => {
    const seconds = sw.h.stop(); const i = sw.i; setSw(null);
    onChange(updateSet(ex, i, { duration: String(seconds), done: true }));
    onSetDone?.(true);
  };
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
      <div className={`v2-cols${time ? ' v2-cols--time' : ''}`} aria-hidden="true">{time ? <><span /><span>Sek.</span><span /><span /></> : <><span /><span>Wdh.</span><span>kg</span><span /></>}</div>
      {ex.sets.map((s, i) => (
        <div className={`v2-set${time ? ' v2-set--time' : ''}`} key={i} data-done={s.done ? 'true' : 'false'}>
          <span className="v2-set-no">{i + 1}</span>
          {time ? (
            <input className="input" inputMode="numeric" aria-label={`Satz ${i + 1} Sekunden`} placeholder={s.target || '–'}
              value={sw?.i === i ? String(sw.h.seconds()) : (s.duration ?? '')} readOnly={sw?.i === i}
              onChange={(e) => onChange(updateSet(ex, i, { duration: e.target.value }))} />
          ) : null}
          {time ? (
            <button type="button" className={`v2-sw${sw?.i === i ? ' is-run' : ''}`}
              aria-label={sw?.i === i ? `Satz ${i + 1} stoppen` : `Satz ${i + 1} Stoppuhr starten`}
              onClick={() => (sw?.i === i ? stopSw() : startSw(i))}>{sw?.i === i ? `■ ${formatElapsed(sw.h.ms())}` : '▶ Start'}</button>
          ) : null}
          {!time ? (
            <>
              <input className="input" inputMode="decimal" aria-label={`Satz ${i + 1} Wiederholungen`} placeholder={s.target || '–'}
                value={s.reps} onChange={(e) => onChange(updateSet(ex, i, { reps: e.target.value }))} />
              <input className="input" inputMode="decimal" aria-label={`Satz ${i + 1} Gewicht in Kilogramm`} placeholder="–"
                value={s.weight} onChange={(e) => onChange(updateSet(ex, i, { weight: e.target.value }))} />
            </>
          ) : null}
          <button type="button" className="v2-check" aria-pressed={s.done} aria-label={`Satz ${i + 1} ${s.done ? 'zurücknehmen' : 'erledigt'}`}
            onClick={() => { if (navigator.vibrate && !s.done) navigator.vibrate(12); if (!s.done) { primeAudio(); onSetDone?.(time); } onChange(toggleSet(ex, i)); }}>✓</button>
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
