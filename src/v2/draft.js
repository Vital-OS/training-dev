// Entwurf lokal sichern (Handy gesperrt, App neu geladen, Funkloch) — nie Quelle der Wahrheit.
const key = (parts) => `vt2-draft:${parts.join(':')}`;
export function readDraft(parts) {
  try { const v = JSON.parse(localStorage.getItem(key(parts)) || 'null'); return Array.isArray(v?.exercises) ? v : null; } catch { return null; }
}
export function writeDraft(parts, value) {
  try { localStorage.setItem(key(parts), JSON.stringify(value)); } catch { /* voll/privat: egal */ }
}
export function clearDraft(parts) {
  try { localStorage.removeItem(key(parts)); } catch { /* egal */ }
}
export const UI_KEY = 'vt-ui';
export function rememberUi(v) { try { localStorage.setItem(UI_KEY, v); } catch { /* egal */ } }
