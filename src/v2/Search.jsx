import { useEffect, useRef, useState } from 'react';
import { searchCatalog, recentExercises } from './api.js';

// Übungssuche als Blatt. Katalog über searchExercises, darunter zuletzt Benutzte.
// Nichts gefunden → eigene Übung anlegen (id-los, landet als inbox_<slug> im Logbuch).
export default function Search({ uid, onPick, onClose }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [recents, setRecents] = useState([]);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);

  useEffect(() => { input.current?.focus(); recentExercises(uid).then(setRecents); }, []);
  useEffect(() => {
    const term = q.trim();
    if (!term) { setResults([]); return; }
    setBusy(true);
    const t = setTimeout(async () => {
      try { setResults(await searchCatalog(term)); } catch { setResults([]); }
      setBusy(false);
    }, 200);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [onClose]);

  const list = q.trim() ? results : recents;
  const pick = (r) => onPick({ id: r.exercise_id ?? r.id ?? null, name: r.displayName ?? r.name, primaryMuscles: r.primaryMuscles, secondaryMuscles: r.secondaryMuscles, stabilizers: r.stabilizers, source: r.source });
  return (
    <div className="v2-search" role="dialog" aria-modal="true" aria-label="Übung suchen">
      <div className="v2-search-bar">
        <input ref={input} className="input" type="search" placeholder="Übung suchen …" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="sup-btn sup-btn-secondary" onClick={onClose}>Schließen</button>
      </div>
      <div className="v2-search-list">
        {!q.trim() && recents.length ? <p className="v2-search-h">Zuletzt benutzt</p> : null}
        {list.map((r, i) => (
          <button key={`${r.exercise_id ?? r.id ?? r.name}-${i}`} type="button" className="exrow" onClick={() => pick(r)}>
            <span className="sup-ex-body">
              <span className="sup-ex-name">{r.displayName ?? r.name}</span>
              {(r.primaryMuscles ?? []).length ? <span className="sup-ex-meta">{r.primaryMuscles.slice(0, 2).join(', ')}</span> : null}
            </span>
          </button>
        ))}
        {q.trim() && !busy && !results.length ? <p className="v2-search-h">Keine Treffer im Katalog.</p> : null}
        {q.trim() ? (
          <button type="button" className="sup-btn sup-btn-secondary sup-btn-full" onClick={() => onPick({ id: null, name: q.trim(), source: 'inbox' })}>
            „{q.trim()}“ als eigene Übung hinzufügen
          </button>
        ) : null}
      </div>
    </div>
  );
}
