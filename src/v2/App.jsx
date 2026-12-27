import { useEffect, useState } from 'react';
import Session from './Session.jsx';
import Mehr from './Mehr.jsx';
import { onAuth, signIn } from './api.js';

const TABS = [['session', 'Session'], ['mehr', 'Mehr']];
const fromHash = () => { const h = location.hash.replace('#', ''); return TABS.some(([id]) => id === h) ? h : 'session'; };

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
      {tab === 'session' && <Session user={user} />}
      {tab === 'mehr' && <Mehr user={user} />}
      <nav className="tabs v2-tabs" aria-label="Hauptnavigation">
        <button className="tab" aria-current={tab === 'session' ? 'page' : 'false'} onClick={() => go('session')}><span>Session</span></button>
        <a className="tab" href="../session.html#session/logbuch"><span>Logbuch</span></a>
        <button className="tab" aria-current={tab === 'mehr' ? 'page' : 'false'} onClick={() => go('mehr')}><span>Mehr</span></button>
      </nav>
    </>
  );
}
