import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ExerciseInsightModal from './components/ExerciseInsightModal';
import { getAnatomy, watchAuth } from '@db';
import { SettingsProvider } from './contexts/SettingsContext';
import { UserContext } from './contexts/UserContext';
import Session from './views/Session';
import './styles.css';

const links = {
  timer: 'https://vos-6pack.web.app/',
  skills: 'https://vos-skills.web.app/',
  plan: './',
};

function Training() {
  const [date, setDate] = useState();
  const [draft, setDraft] = useState();
  const [tab, setTab] = useState(() => /^#session\/(logbuch|history)/.test(location.hash) ? 'logbuch' : 'today');
  const [exercise, setExercise] = useState(null);
  async function inspect(item) {
    setExercise(item);
    const id = item.exercise_id || item.id;
    if (!id || item.lesson) return;
    const lesson = await getAnatomy(id).catch(() => null);
    if (lesson) setExercise(current => current === item ? { ...item, lesson } : current);
  }
  useEffect(() => {
    function route() {
      const match = location.hash.match(/^#session\/(\d{4}-\d{2}-\d{2})$/);
      if (match) {
        setDraft(undefined);
        setDate(match[1]);
        setTab('today');
      }
    }
    route();
    window.addEventListener('hashchange', route);
    return () => window.removeEventListener('hashchange', route);
  }, []);
  function navigate(id) {
    if (Object.hasOwn(links, id)) location.assign(links[id]);
    else {
      history.replaceState(null, '', id === 'logbuch' ? '#session/logbuch' : '#session/today');
      setTab(id);
    }
  }
  return <main className="mx-auto max-w-5xl px-3 pb-32">
    <nav className="flex items-center justify-between py-4 font-semibold" aria-label="Training">
      <a href="./">← Mein Training</a>
      <a href="./v2/">Neu: v2</a>
      <button onClick={() => navigate(tab === 'today' ? 'logbuch' : 'today')}>
        {tab === 'today' ? 'Logbuch' : 'Einheit erfassen'}
      </button>
    </nav>
    <Session onInspectExercise={inspect} shell={false} subTab={tab} onSubNav={navigate}
      initialDate={date} initialDraft={draft} onDateChange={setDate}
      onOpenSession={(day, nextDraft) => {
        setDate(day);
        setDraft(nextDraft);
        navigate('today');
      }} />
    <ExerciseInsightModal exercise={exercise} onClose={() => setExercise(null)} />
  </main>;
}

function App() {
  const [user, setUser] = useState();
  useEffect(() => watchAuth(setUser), []);
  if (user === undefined) return <p>Anmeldung wird geprüft …</p>;
  if (!user) return <a className="block p-6" href="./">Bei Mein Training anmelden →</a>;
  return <UserContext.Provider value={{user}}>
    <SettingsProvider><Training key={user.uid} /></SettingsProvider>
  </UserContext.Provider>;
}

createRoot(document.getElementById('root')).render(<App />);
