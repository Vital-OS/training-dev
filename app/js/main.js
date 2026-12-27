// „Mein Training" — Klienten-App für vos-training.web.app.
// Ein Screen pro Moment: Willkommen → Heute → Plan. Konzept: docs/DESIGN.md.
import {
  WEEKDAY_LABELS, weekdayFull, headDate, localDay, todaySession,
  routinesOf, setsSummary, versionOf, currentWeek, doneIdsOn,
} from './schedule.js';
import { hasSetGrid, setsOf, setLabel, toggleSetIdx, isExerciseDone } from './sets.js';
import * as api from './data.js';
import { demoUser, demoPlan, demoCompletions } from './demo.js';

const $app = document.getElementById('app');
// Deploytes Target (web.app/firebaseapp.com) = echte App mit Google-Login.
// Alles andere (localhost, LAN-/Tailnet-IPs, jeder Dev-Server) startet OHNE Login
// direkt in der Demo — der Login-Test gehört auf das deployte Target, nicht auf dev.
// `?demo` erzwingt die Demo zusätzlich auch auf dem deployten Target (Review ohne Konto).
const PROD_TARGET = /(^|\.)web\.app$/.test(location.hostname) || /(^|\.)firebaseapp\.com$/.test(location.hostname);
const DEMO = !PROD_TARGET || new URLSearchParams(location.search).has('demo');

const state = {
  user: null,
  authReady: false,
  loading: false,
  error: null,
  plan: null,
  completions: [],
  session: null,
  doneToday: [],
  setsDoneToday: {},
  tab: 'today',
  offline: !navigator.onLine,
  sheetOpen: false,
  note: '',
  noteStatus: null, // null | 'sent' | 'error'
  signInError: null,
  seenVersion: null,
};

/* ── Helfer ── */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const qs = (sel, root = document) => root.querySelector(sel);

const ICONS = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-2.87 1.2V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-2.87-1.2l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 12 4.6a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.87 1.2l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 11a2 2 0 1 1 0 4z"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6M20 9v6M6.5 7v10M17.5 7v10M6.5 12h11"/></svg>',
};

/* ── Bildschirme ── */
const screenWelcome = () => `
  <main class="sup-screen" id="main" tabindex="-1">
    <div class="sup-hero">
      <div class="sup-hero-mark" aria-hidden="true">${ICONS.logo}</div>
      <h1>Willkommen</h1>
      <div class="sup-cta">
        <button class="sup-btn sup-btn-primary sup-btn-full" data-act="signin">Mit Google anmelden</button>
        ${state.signInError ? `<p class="sup-error-line" role="alert">${esc(state.signInError)}</p>` : ''}
      </div>
    </div>
  </main>`;

const screenLoading = () => `
  <main class="sup-screen"><div class="sup-hero sup-hero--mid"><p class="sup-boot-msg">Plan wird geladen…</p></div></main>`;

const screenEmpty = () => `
  <main class="sup-screen" id="main" tabindex="-1">
    <div class="sup-hero">
      <h2>${state.error ? 'Plan konnte nicht geladen werden' : 'Noch kein Plan für dich'}</h2>
      <p>${state.error
        ? 'Prüf deine Verbindung und versuch es noch einmal.'
        : 'Dein Coach stellt ihn bereit.'}</p>
      ${DEMO ? '' : '<a class="sup-btn sup-btn-secondary" href="./session.html">Freies Training erfassen</a>'}
      ${state.error ? `<div class="sup-cta"><button class="sup-btn sup-btn-secondary sup-btn-full" data-act="retry">Erneut versuchen</button></div>` : ''}
    </div>
  </main>`;

const tabBar = () => `
  <nav class="tabs" aria-label="Hauptnavigation">
    <button class="tab" data-act="tab" data-tab="today" aria-current="${state.tab === 'today' ? 'page' : 'false'}">
      ${ICONS.today}<span>Heute</span>
    </button>
    <button class="tab" data-act="tab" data-tab="plan" aria-current="${state.tab === 'plan' ? 'page' : 'false'}">
      ${ICONS.plan}<span>Plan</span>
    </button>
    ${DEMO ? '' : '<a class="tab" href="./session.html"><span>Logbuch</span></a>'}
  </nav>`;

const versionChip = () => {
  const v = versionOf(state.plan);
  if (state.seenVersion === v) return '';
  return `
    <div class="sup-note-card sup-note-card--done sup-head--mb">
      <span class="sup-tag sup-tag-done">Neue Plan-Version ${v}</span>
      <button class="sup-btn sup-btn-secondary sup-btn-full" data-act="confirm-version">Gelesen — bestätigen</button>
    </div>`;
};

// Übungskarte (v2): mit Coach-Satzvorlage → Satz-Grid wie im Session-View des
// Coach-Systems — jeder Satz einzeln abhakbar, Übung erledigt sich selbst.
// Ohne Satzvorlage → ganze Übung abhakbar (wie v1).
const exKeyOf = (ex) => String(ex.id ?? ex.name);

const exerciseCard = (ex, done) => {
  const key = esc(exKeyOf(ex));
  const head = `
    <span class="sup-check" aria-hidden="true">✓</span>
    <span class="sup-ex-body">
      <span class="sup-ex-name">${esc(ex.name ?? 'Übung')}</span>
      <span class="sup-ex-meta">${esc(setsSummary(ex))}</span>
      ${ex.note ? `<span class="sup-ex-note">${esc(ex.note)}</span>` : ''}
    </span>`;
  if (!hasSetGrid(ex)) {
    return `<button class="exrow" data-act="toggle-ex" data-ex="${key}" aria-pressed="${done ? 'true' : 'false'}">${head}</button>`;
  }
  const sets = setsOf(ex);
  const doneIdxs = state.setsDoneToday[exKeyOf(ex)] ?? [];
  return `<div class="exrow sup-exrow--grid${done ? ' sup-is-done' : ''}">
    <div class="sup-ex-head">${head}</div>
    <div class="sup-setgrid">
      ${sets.map((s, i) => {
        const sd = doneIdxs.includes(i);
        return `<button class="sup-setrow" data-act="toggle-set" data-ex="${key}" data-idx="${i}" aria-pressed="${sd ? 'true' : 'false'}">
          <span class="sup-set-no">${i + 1}</span>
          <span class="sup-set-vals">${esc(setLabel(s))}</span>
          <span class="sup-set-check" aria-hidden="true">✓</span>
        </button>`;
      }).join('')}
    </div>
  </div>`;
};

const screenToday = () => {
  const s = state.session ?? { state: 'none' };

  if (s.state === 'none') {
    return `<main class="sup-screen" id="main" tabindex="-1">
      <div class="sup-hero sup-hero--mid"><h2>Dein Plan wird gerade vorbereitet</h2>
      <p>Dein Coach hat noch keine Trainingstage hinterlegt.</p></div>
    </main>${tabBar()}`;
  }

  if (s.state === 'rest') {
    const when = s.inDays === 1 ? 'morgen' : `am ${weekdayFull(s.weekday)}`;
    return `<main class="sup-screen" id="main" tabindex="-1">
      <div class="sup-hero sup-hero--mid">
        <h2>Heute Pause.</h2>
        <p>${s.routine ? `Nächste Einheit ${when}: <strong>${esc(s.routine.label ?? 'Training')}</strong>` : 'Deine nächste Einheit folgt.'}</p>
      </div>
    </main>${tabBar()}`;
  }

  const r = s.routine;
  const exercises = r?.exercises ?? [];
  const total = exercises.length;
  const doneCount = state.doneToday.length;
  const allDone = total > 0 && doneCount >= total;
  const kicker = s.rotation
    ? 'Deine nächste Einheit'
    : `Heute · ${headDate()}${s.state === 'done' ? ' · erledigt' : ''}`;

  return `<main class="sup-screen" id="main" tabindex="-1">
    <header class="sup-head sup-head--mb">
      <div>
        <p class="sup-kicker">${esc(kicker)}</p>
        <h1 class="sup-title">${esc(r?.label ?? 'Dein Training')}</h1>
      </div>
      <button class="sup-iconbtn" data-act="open-sheet" aria-label="Einstellungen">${ICONS.gear}</button>
    </header>
    ${versionChip()}
    <div class="sup-row sup-row--tags">
      ${state.plan?.name ? `<span class="sup-tag">${esc(state.plan.name)}</span>` : ''}
      <span class="sup-tag">${total} ${total === 1 ? 'Übung' : 'Übungen'}</span>
    </div>
    <div class="sup-meter">
      <div class="sup-progress"><i data-progress="${total ? Math.round((doneCount / total) * 100) : 0}"></i></div>
      <p>${doneCount}/${total} erledigt</p>
    </div>
    <div class="sup-stack">
      <div class="sup-exwrap">
        ${exercises.map((ex) => exerciseCard(ex, state.doneToday.includes(String(ex.id ?? ex.name)))).join('')}
      </div>
      ${allDone ? `
        <div class="sup-note-card sup-note-card--done" role="status">
          <strong>Erledigt — gut gemacht.</strong>
          ${s.next?.routine ? `<p>Nächste Einheit: ${esc(s.next.routine.label ?? '')}.</p>` : ''}
        </div>` : ''}
    </div>
  </main>${tabBar()}`;
};

const screenPlan = () => {
  const plan = state.plan;
  const routines = routinesOf(plan);
  const week = currentWeek(plan);
  const version = versionOf(plan);
  return `
    <main class="sup-screen" id="main" tabindex="-1">
      <header class="sup-head sup-head--mb">
        <div>
          <p class="sup-kicker">${esc(plan?.name ?? 'Dein Plan')}</p>
          <h1 class="sup-title">Dein Plan</h1>
        </div>
        <button class="sup-iconbtn" data-act="open-sheet" aria-label="Einstellungen">${ICONS.gear}</button>
      </header>
      ${versionChip()}
      <div class="sup-row sup-row--tags">
        <span class="sup-tag sup-tag-accent">Version ${version}</span>
        ${week && plan?.totalWeeks ? `<span class="sup-tag">Woche ${week} von ${esc(plan.totalWeeks)}</span>` : ''}
        <span class="sup-tag">${routines.length} ${routines.length === 1 ? 'Trainingstag' : 'Trainingstage'}</span>
      </div>
      ${plan?.description ? `
        <div class="sup-note-card sup-head--mb">
          <p class="sup-kicker">Hinweis von deinem Coach</p>
          <p>${esc(plan.description)}</p>
        </div>` : ''}
      <div class="sup-stack">
        ${routines.map((r) => `
          <details class="sup-day sup-card">
            <summary>
              <span class="sup-summary">
                <span>
                  <span class="sup-s-title">${esc(r.label ?? 'Trainingstag')}</span>
                  <span class="sup-s-meta">
                    ${r.weekdays?.length ? `${r.weekdays.map((w) => WEEKDAY_LABELS[w]).join(' · ')} — ` : ''}${(r.exercises ?? []).length} ${(r.exercises ?? []).length === 1 ? 'Übung' : 'Übungen'}
                  </span>
                </span>
                ${ICONS.chevron}
              </span>
            </summary>
            <ol>
              ${(r.exercises ?? []).map((ex) => `<li><span>${esc(ex.name ?? 'Übung')}</span><span class="sup-ex-meta">${esc(setsSummary(ex))}</span></li>`).join('')}
            </ol>
          </details>`).join('')}
      </div>
    </main>${tabBar()}`;
};

const sheetEl = () => {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const installHint = standalone
    ? 'Bereits installiert — öffnet wie eine eigene App.'
    : ios
      ? 'In Safari: Teilen-Taste ⟶ »Zum Home-Bildschirm«.'
      : 'Im Browser-Menü: »App installieren«.';
  return `
    <dialog class="sup-sheet" id="sheet" aria-labelledby="sheet-title">
      <div class="sup-head" >
        <h2 class="sup-sheet-title" id="sheet-title">Einstellungen</h2>
        <button class="sup-iconbtn sup-iconbtn--sm" data-act="close-sheet" aria-label="Schließen" autofocus>✕</button>
      </div>
      <div class="sup-sheet-body">
        <div class="sup-sheet-row"><span>Angemeldet</span><span class="sup-value">${esc(state.user?.email ?? '—')}</span></div>
        <div class="sup-sheet-row"><span>App installieren</span><span class="sup-value">${esc(installHint)}</span></div>
        <div class="sup-stack">
          <label class="sup-field">
            <span class="sup-label">Rückmeldung an deinen Coach — Frage zum Plan, eine Übung, ein Termin</span>
            <textarea class="sup-textarea" data-input="note" maxlength="2000">${esc(state.note)}</textarea>
          </label>
          ${state.noteStatus === 'sent'
            ? '<p role="status" class="sup-tag sup-tag-done">Gesendet.</p>'
            : state.noteStatus === 'error'
              ? '<p class="sup-error-line" role="alert">Konnte nicht gespeichert werden — versuch es später noch einmal (offline?).</p>'
              : ''}
          <button class="sup-btn sup-btn-secondary sup-btn-full" data-act="send-note" ${state.note.trim() ? '' : 'disabled'}>Senden</button>
        </div>
        <a class="sup-btn sup-btn-secondary sup-btn-full" href="./v2/">Neue Ansicht ausprobieren (v2)</a>
        <button class="sup-btn sup-btn-secondary sup-btn-full" data-act="signout">Abmelden</button>
        <p class="sup-foot-note">Mein Training · von deinem Coach · VitalOS</p>
      </div>
    </dialog>`;
};

/* ── Render ── */
function render() {
  const banners = [
    DEMO ? '<div class="sup-banner" role="status">Demo-Modus — Beispieldaten</div>' : '',
    state.offline ? '<div class="sup-banner" role="status">Offline — Änderungen werden später gespeichert.</div>' : '',
  ].join('');

  let html;
  if (!state.authReady && !DEMO) html = screenLoading();
  else if (!state.user) html = screenWelcome();
  else if (state.loading) html = screenLoading();
  else if (!state.plan) html = screenEmpty();
  else html = state.tab === 'plan' ? screenPlan() : screenToday();

  $app.innerHTML = html + sheetEl() + banners;

  // Progress-Breite per CSSOM — kein Inline-Style im Markup (CSP bleibt ohne unsafe-inline)
  const bar = qs('[data-progress]');
  if (bar) requestAnimationFrame(() => { bar.style.width = `${bar.dataset.progress}%`; });

  if (state.sheetOpen) {
    const dlg = qs('#sheet');
    if (dlg && !dlg.open) dlg.showModal();
  }
  const main = qs('#main');
  if (main) main.focus({ preventScroll: true });
}

/* ── Aktionen ── */
const fireAndForget = (p) => Promise.resolve(p).catch(() => {});

async function loadPlanAndCompletions() {
  state.loading = true;
  state.error = null;
  render();
  try {
    const plan = DEMO ? demoPlan : await api.loadPlan(state.user.uid);
    state.plan = plan;
    state.completions = plan
      ? (DEMO ? demoCompletions : await api.loadCompletions(state.user.uid, plan.id))
      : [];
    state.seenVersion = plan ? localStorage.getItem(`vt.seen.${plan.id}`) : null;
    state.tab = 'today';
    refreshSession();
    state.error = null;
  } catch {
    state.plan = null;
    state.completions = [];
    state.error = 'Plan konnte nicht geladen werden.';
  } finally {
    state.loading = false;
    render();
  }
}

function refreshSession() {
  state.session = state.plan ? todaySession(state.plan, state.completions) : null;
  const s = state.session;
  if (s?.routine && (s.state === 'open' || s.state === 'done')) {
    state.doneToday = doneIdsOn(state.completions, s.routine.id).map(String);
    // Satz-Status des Tages aus dem Abschluss-Doc; fehlt er (alte v1-Daten),
    // gilt eine erledigte Übung als komplett abgehakt — visuell konsistent.
    const dayDoc = state.completions.find(
      (c) => c.routineId === (s.routine?.id ?? null) && c.date === localDay(),
    );
    const logs = { ...(dayDoc?.setLogs ?? {}) };
    for (const ex of s.routine.exercises ?? []) {
      const key = exKeyOf(ex);
      if (hasSetGrid(ex) && state.doneToday.includes(key) && !logs[key]) {
        logs[key] = setsOf(ex).map((_, i) => i);
      }
    }
    state.setsDoneToday = logs;
  } else {
    state.doneToday = [];
    state.setsDoneToday = {};
  }
}

function toggleExercise(exKey) {
  if (!state.session?.routine || DEMO === false && !state.user) return;
  const set = new Set(state.doneToday);
  if (set.has(exKey)) set.delete(exKey);
  else {
    set.add(exKey);
    navigator.vibrate?.(8);
  }
  state.doneToday = [...set];
  if (!DEMO) fireAndForget(api.saveDay(state.user.uid, state.plan.id, state.session.routine, localDay(), state.doneToday, state.setsDoneToday));
  render();
}

// Ein Satz abhaken (v2): Übung gilt erst als erledigt, wenn jeder Satz hakt.
function toggleSet(exKey, idx) {
  if (!state.session?.routine || DEMO === false && !state.user) return;
  const ex = (state.session.routine.exercises ?? []).find((x) => exKeyOf(x) === exKey);
  const total = hasSetGrid(ex) ? setsOf(ex).length : 0;
  const prev = state.setsDoneToday[exKey] ?? [];
  const next = toggleSetIdx(prev, idx);
  state.setsDoneToday = { ...state.setsDoneToday, [exKey]: next };
  if (!prev.includes(idx)) navigator.vibrate?.(8);
  const done = new Set(state.doneToday);
  if (isExerciseDone(total, next)) done.add(exKey);
  else done.delete(exKey);
  state.doneToday = [...done];
  if (!DEMO) fireAndForget(api.saveDay(state.user.uid, state.plan.id, state.session.routine, localDay(), state.doneToday, state.setsDoneToday));
  render();
}

async function signIn() {
  state.signInError = null;
  render();
  if (DEMO) {
    state.user = demoUser;
    await loadPlanAndCompletions();
    return;
  }
  try {
    await api.signInGoogle();
  } catch (err) {
    state.signInError = err?.code === 'auth/popup-closed-by-user'
      ? 'Anmeldung abgebrochen — versuch es noch einmal.'
      : 'Anmeldung hat nicht geklappt. Versuch es noch einmal.';
    render();
  }
}

function confirmVersion() {
  const v = versionOf(state.plan);
  state.seenVersion = v;
  if (!DEMO) {
    localStorage.setItem(`vt.seen.${state.plan.id}`, String(v));
    fireAndForget(api.markPlanRead(state.user.uid, state.plan.id, v));
    fireAndForget(api.confirmReceipt(state.user.uid, state.plan.id, v));
  }
  render();
}

async function sendNote() {
  const body = state.note.trim();
  if (!body || !state.plan) return;
  if (DEMO) {
    state.note = '';
    state.noteStatus = 'sent';
    render();
    return;
  }
  try {
    await api.sendNote(state.user.uid, state.plan.id, versionOf(state.plan), body);
    state.note = '';
    state.noteStatus = 'sent';
  } catch {
    state.noteStatus = 'error';
  }
  render();
}

/* ── Ereignisse (Delegation) ── */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  if (act === 'signin') signIn();
  else if (act === 'tab') { state.tab = btn.dataset.tab; render(); }
  else if (act === 'open-sheet') { state.sheetOpen = true; render(); }
  else if (act === 'close-sheet') closeSheet();
  else if (act === 'toggle-ex') toggleExercise(String(btn.dataset.ex));
  else if (act === 'toggle-set') toggleSet(String(btn.dataset.ex), Number(btn.dataset.idx));
  else if (act === 'confirm-version') confirmVersion();
  else if (act === 'send-note') sendNote();
  else if (act === 'retry') loadPlanAndCompletions();
  else if (act === 'signout') {
    if (confirm('Wirklich abmelden? Du kannst dich jederzeit wieder anmelden.')) {
      closeSheet();
      if (DEMO) { state.user = null; state.plan = null; render(); }
      else api.signOutClient().catch(() => {});
    }
  }
});

document.addEventListener('input', (e) => {
  if (e.target.matches('[data-input="note"]')) {
    state.note = e.target.value;
    if (state.noteStatus === 'error') state.noteStatus = null;
    const send = qs('[data-act="send-note"]');
    if (send) send.disabled = !state.note.trim();
  }
});

function closeSheet() {
  const dlg = qs('#sheet');
  if (dlg?.open) dlg.close(); // 'close'-Event zieht den Zustand nach
  else { state.sheetOpen = false; render(); }
}

// Dialog per Esc/Backdrop geschlossen → Zustand nachziehen (close bubblt nicht, Capture nötig)
document.addEventListener('close', (e) => {
  if (e.target.id === 'sheet') {
    state.sheetOpen = false;
    render();
  }
}, true);

window.addEventListener('online', () => { state.offline = false; render(); });
window.addEventListener('offline', () => { state.offline = true; render(); });

/* ── Start ── */
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

if (DEMO) {
  state.user = demoUser;
  state.authReady = true;
  loadPlanAndCompletions();
} else {
  api.onAuth(async (user) => {
    state.authReady = true;
    state.user = user;
    if (user) await loadPlanAndCompletions();
    else { state.plan = null; state.completions = []; state.session = null; render(); }
  });
}
