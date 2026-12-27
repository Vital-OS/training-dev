import { createRoot } from 'react-dom/client';
import '../../app/design/tokens.css';
import '../../app/design/kit.css';
import './v2.css';
import App from './App.jsx';
import { rememberUi } from './draft.js';

rememberUi('v2');
if ('serviceWorker' in navigator) {
  // Derselbe Service Worker wie die Plan-App (Pfad/Name stabil, Scope "/").
  addEventListener('load', () => navigator.serviceWorker.register('../sw.js').catch(() => {}));
}
createRoot(document.getElementById('root')).render(<App />);
