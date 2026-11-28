import type { Mode, Workspace } from '../types';
import { demoData } from './demo';
export const emptyWs = (): Workspace => ({ subjects: [], records: [], materials: [], cards: [], attempts: [], tasks: [], activity: [] });
const key = (m: Mode) => `studyflow:${m}`;
export function load(m: Mode): Workspace {
  try { const r = localStorage.getItem(key(m)); if (r) return { ...emptyWs(), ...JSON.parse(r) }; } catch { /* corrupted data falls through to default */ }
  return m === 'demo' ? demoData() : emptyWs();
}
export function save(m: Mode, w: Workspace): string | null {
  try { localStorage.setItem(key(m), JSON.stringify(w)); return null; }
  catch { return 'Browser storage is full or blocked. Export a backup and delete large materials.'; }
}
export const getMode = (): Mode | null => { const m = localStorage.getItem('studyflow:mode'); return m === 'demo' || m === 'personal' ? m : null; };
export const setModeKey = (m: Mode | null) => (m ? localStorage.setItem('studyflow:mode', m) : localStorage.removeItem('studyflow:mode'));
export function exportJson(w: Workspace, m: Mode) {
  const blob = new Blob([JSON.stringify({ app: 'study-flow', mode: m, exportedAt: new Date().toISOString(), data: w }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `study-flow-${m}-backup.json`; a.click(); URL.revokeObjectURL(a.href);
}
export function parseImport(text: string): Workspace {
  let raw: any; try { raw = JSON.parse(text); } catch { throw new Error('File is not valid JSON.'); }
  const d = raw?.app === 'study-flow' ? raw.data : null;
  const w = emptyWs();
  if (!d) throw new Error('This is not a Study Flow backup file.');
  for (const k of Object.keys(w) as (keyof Workspace)[]) { if (!Array.isArray(d[k])) throw new Error(`Backup is missing "${k}".`); (w as any)[k] = d[k]; }
  return w;
}
