// v2-Datenzugang. Plan, Abschlüsse, Login: die schlanke Schicht der Plan-App (app/js/data.js,
// gleiche Verträge, keine neuen Collections). Logbuch/Suche/Vorwerte: die schweren Module aus
// src/lib laden erst bei Bedarf (dynamischer Import → eigener Chunk, Heute startet schnell).
import * as plan from '../../app/js/data.js';
import { mergeIntoSession } from './logic.js';
import { demoUser, demoPlan, demoCompletions } from '../../app/js/demo.js';

const PROD_TARGET = /(^|\.)web\.app$/.test(location.hostname) || /(^|\.)firebaseapp\.com$/.test(location.hostname);
export const DEMO = !PROD_TARGET || new URLSearchParams(location.search).has('demo');

export const onAuth = (fn) => {
  if (DEMO) { fn(demoUser); return () => {}; }
  return plan.onAuth(fn);
};
export const signIn = plan.signInGoogle;
export const signOut = plan.signOutClient;

export async function loadToday(uid) {
  if (DEMO) return { plan: demoPlan, completions: demoCompletions };
  const p = await plan.loadPlan(uid);
  const completions = p ? await plan.loadCompletions(uid, p.id) : [];
  return { plan: p, completions };
}

export const saveDay = (...args) => (DEMO ? Promise.resolve() : plan.saveDay(...args));

// ── Schlanke Lesepfade (nur firebase/firestore, kein Katalog-Chunk) ──
import { db } from '../../app/js/firebase.js';
import { collection, doc, getDoc, getDocs, query, orderBy, limit } from 'firebase/firestore';

let recent = { uid: null, promise: null };
const recentSessions = (uid) => {
  if (recent.uid !== uid) {
    recent = {
      uid,
      promise: getDocs(query(collection(db, 'fitness', uid, 'sessions'), orderBy('date', 'desc'), limit(40)))
        .then((snap) => snap.docs.map((d) => d.data())),
    };
  }
  return recent.promise;
};
const setsOfEx = (ex) => (Array.isArray(ex?.setsArray) && ex.setsArray.length ? ex.setsArray : Array.isArray(ex?.sets) ? ex.sets : []);

// Vorwerte: Sätze vom letzten Mal je Übung. Fehler/Demo/Offline-ohne-Cache → leer.
export async function lastSetsFor(uid, exerciseId) {
  if (DEMO || !exerciseId) return [];
  try {
    for (const s of await recentSessions(uid)) {
      const ex = (s.exercises ?? []).find((e) => String(e.exercise_id ?? e.id ?? '') === String(exerciseId));
      const sets = setsOfEx(ex).filter((x) => x && (x.reps !== '' && x.reps != null || x.weight !== '' && x.weight != null));
      if (sets.length) return sets;
    }
  } catch { /* ohne Historie weiter */ }
  return [];
}

export async function recentExercises(uid) {
  if (DEMO) return [];
  try {
    const seen = new Set();
    const out = [];
    for (const s of await recentSessions(uid)) {
      for (const ex of s.exercises ?? []) {
        const id = ex.exercise_id ?? ex.id ?? null;
        const key = id ?? ex.name;
        if (ex.name && !seen.has(key)) { seen.add(key); out.push({ id, name: ex.name, primaryMuscles: ex.primaryMuscles ?? [] }); }
        if (out.length >= 8) return out;
      }
    }
    return out;
  } catch { return []; }
}

export async function loadDaySession(uid, date) {
  if (DEMO) return null;
  const snap = await getDoc(doc(db, 'fitness', uid, 'sessions', date));
  const data = snap.exists() ? snap.data() : null;
  return data?.exercises?.length ? data : null;
}

// ── Schwere Pfade (Logbuch-Schreiben, Katalog-Suche) — erst bei Bedarf geladen ──
// sessions.js zieht den Katalog-Chunk (~3,5 MB) statisch mit. Darum: nur Speichern und Suche.
let sessionsMod = null;
export const warmLog = () => (sessionsMod ??= import('../lib/db/firestore/sessions.js'));
let kbMod = null;
const loadKb = () => (kbMod ??= import('../lib/db/firestore/kb.js'));

// Egal ob Plan oder frei: dieselben Übungen im selben Format in dieselbe Tages-Session
// (kanonisches Dokument `date`, wie der Session-Tab sie liest) — mit dem Vorhandenen zusammengeführt.
export async function saveIntoDaySession(date, drafts, meta) {
  if (DEMO) return { ok: true, demo: true };
  const sessions = await warmLog();
  const existing = await sessions.getSession(date, null);
  recent = { uid: null, promise: null }; // nächste Vorwert-Abfrage sieht den neuen Stand
  return sessions.saveSession(date, mergeIntoSession(existing, drafts, meta), null);
}

export async function searchCatalog(queryText) {
  if (DEMO) return [];
  const kb = await loadKb();
  const res = await kb.searchExercises(queryText, 12);
  return res?.results ?? [];
}
