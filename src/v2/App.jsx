import { useEffect, useState } from 'react';
import Heute from './Heute.jsx';
import Frei from './Frei.jsx';
import Mehr from './Mehr.jsx';
import { onAuth, signIn } from './api.js';

const TABS = [['heute', 'Heute'], ['frei', 'Frei'], ['mehr', 'Mehr']];
const fromHash = () => { const h = location.hash.replace('#', ''); return TABS.some(([id]) => id === h) ? h : 'heute'; };

export default function App() {
  const [user, setUser] = useState(undefined);
  const [tab, setTab] = useState(fromHash);
  const [err, setErr] = useState(null);
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => onAuth((u) => setUser(u ?? null)), []);
  useEffect(() => {
    const h = () => setTab(fromHash());
    const on = () => setOffline(false), off = () => setOffline(true);
    addEventListener('hashchange', h); addEventListener('online', on); addEventListener('offline', off);
    return () => { removeEventListener('hashchange', h); removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);
  const go = (id) => { location.hash = id; setTab(id); };

  if (user === undefined) return <div className="sup-boot"><p className="sup-boot-msg">Lade…</p></div>;
  if (!user) return (
    <main className="sup-screen" id="main"><div className="sup-hero">
      <h1>Willkommen</h1>
      <div className="sup-cta">
        <button className="sup-btn sup-btn-primary sup-btn-full" onClick={() => signIn().catch((e) => setErr(e?.message ?? 'Anmeldung fehlgeschlagen'))}>Mit Google anmelden</button>
        {err ? <p className="sup-error-line" role="alert">{err}</p> : null}
        <p>Nur beim ersten Mal. Danach bleibst du angemeldet — auch offline.</p>
      </div>
    </div></main>
  );
  return (
    <>
      {offline ? <div className="sup-banner" role="status">Offline — Änderungen werden später gespeichert</div> : null}
      {tab === 'heute' && <Heute user={user} goFrei={() => go('frei')} />}
      {tab === 'frei' && <Frei user={user} />}
      {tab === 'mehr' && <Mehr user={user} />}
      <nav className="tabs v2-tabs" aria-label="Hauptnavigation">
        {TABS.map(([id, label]) => (
          <button key={id} className="tab" aria-current={tab === id ? 'page' : 'false'} onClick={() => go(id)}><span>{label}</span></button>
        ))}
      </nav>
    </>
  );
}
