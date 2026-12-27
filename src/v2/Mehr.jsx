import { signOut, DEMO } from './api.js';
import { rememberUi } from './draft.js';

export default function Mehr({ user }) {
  return (
    <main className="sup-screen v2-screen" id="main" tabIndex={-1}>
      <div className="sup-head sup-head--mb"><div><div className="sup-kicker">Konto &amp; Ansichten</div><h1 className="sup-title">Mehr</h1></div></div>
      <p className="sup-foot-note v2-left">{user.displayName ?? user.email ?? 'Angemeldet'}</p>
      <div className="list">
        <a className="sup-btn sup-btn-secondary sup-btn-full" href="../session.html#session/logbuch">Logbuch ansehen</a>
        <a className="sup-btn sup-btn-secondary sup-btn-full" href="../session.html">Vollversion Training (alt)</a>
        <a className="sup-btn sup-btn-secondary sup-btn-full" href="../" onClick={() => rememberUi('v1')}>Zur klassischen Ansicht (v1)</a>
        {DEMO ? null : <button className="sup-btn sup-btn-secondary sup-btn-full" onClick={() => signOut()}>Abmelden</button>}
      </div>
      <p className="sup-foot-note">Mein Training · v2</p>
    </main>
  );
}
