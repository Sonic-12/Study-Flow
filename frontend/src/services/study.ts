import type { Card, Material, Note, Question } from '../types';
import { uid } from '../utils/dates';

const STOP = new Set('the and for with that this these those from into than then which what when where how can may will not also such their they them have has had does did but are was were been being its our your you more most other some any each all one two use used using about over under between within without would could should there here very much many only both after before while because during'.split(' '));
const norm = (w: string) => w.replace(/(ing|ed|es|s)$/, '');
export const words = (s: string) => (s.toLowerCase().match(/[a-z][a-z-]{3,}/g) ?? []).filter(w => !STOP.has(w));
export const sentences = (t: string) => t.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(s => s.length >= 40 && s.length <= 320);

export function chunkText(t: string, size = 700): string[] {
  const out: string[] = []; let cur = '';
  for (const p of t.split(/\n{2,}/)) { if (cur && (cur + p).length > size) { out.push(cur); cur = ''; } cur += (cur ? ' ' : '') + p; }
  if (cur) out.push(cur);
  return out;
}
const freq = (t: string) => { const m = new Map<string, number>(); words(t).forEach(w => m.set(w, (m.get(w) ?? 0) + 1)); return m; };
export function concepts(t: string, n = 12): string[] {
  return [...freq(t)].filter(([w, c]) => c >= 2 && w.length >= 5).sort((a, b) => b[1] - a[1]).slice(0, n).map(([w]) => w);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildNotes(chunks: string[]): Note[] {
  const all = freq(chunks.join(' '));
  const groups: string[] = [];
  const per = Math.max(1, Math.ceil(chunks.length / 8));
  for (let i = 0; i < chunks.length; i += per) groups.push(chunks.slice(i, i + per).join(' '));
  return groups.map((g, i) => {
    const ss = sentences(g);
    const score = (s: string) => words(s).reduce((a, w) => a + (all.get(w) ?? 0), 0) / Math.sqrt(words(s).length + 1);
    const top = [...ss].sort((a, b) => score(b) - score(a)).slice(0, 4);
    const points = ss.filter(s => top.includes(s));
    const kw = concepts(g, 1)[0] ?? concepts(chunks.join(' '), 1)[0] ?? 'Overview';
    return { title: `Section ${i + 1}: ${cap(kw)}`, points };
  }).filter(n => n.points.length);
}

export async function prepareMaterial(name: string, text: string, subjectId: string | null): Promise<Material> {
  const chunks = chunkText(text);
  return { id: uid(), name, subjectId, text, chunks, addedAt: new Date().toISOString(), notes: buildNotes(chunks), concepts: concepts(text) };
}

export function makeFlashcards(m: Material): Card[] {
  const cards: Card[] = []; const seen = new Set<string>();
  const add = (q: string, a: string) => { if (!seen.has(q) && cards.length < 15) { seen.add(q); cards.push({ id: uid(), materialId: m.id, q, a, status: 'new' }); } };
  for (const s of sentences(m.text)) {
    const d = s.match(/^([A-Z][\w\s-]{2,50}?)\s+(is|are|refers to|means|is defined as)\s+(.{15,})/);
    if (d) add(d[2] === 'is' || d[2] === 'are' ? `What ${d[2]} ${d[1]}?` : `Define ${d[1]}.`, s);
  }
  for (const c of m.concepts) {
    const s = sentences(m.text).find(x => new RegExp(`\\b${c}\\b`, 'i').test(x));
    if (s) add(`Fill in the blank: ${s.replace(new RegExp(`\\b${c}\\b`, 'gi'), '______')}`, c);
  }
  return cards;
}

export function makeQuiz(m: Material, n = 8): Question[] {
  const pool = concepts(m.text, 24);
  if (pool.length < 4) throw new Error('Not enough repeated concepts in this material to build a quiz. Try a longer document.');
  const used = new Set<string>(); const qs: Question[] = [];
  const ss = sentences(m.text);
  for (const c of pool) {
    if (qs.length >= n) break;
    const s = ss.find(x => !used.has(x) && new RegExp(`\\b${c}\\b`, 'i').test(x));
    if (!s) continue;
    used.add(s);
    const wrong = pool.filter(p => p.slice(0, 5) !== c.slice(0, 5)).sort(() => Math.random() - 0.5).slice(0, 3);
    const options = [...wrong, c].sort(() => Math.random() - 0.5);
    qs.push({ id: uid(), concept: c, question: s.replace(new RegExp(`\\b${c}\\b`, 'gi'), '______'), options, answer: c, source: m.name });
  }
  if (!qs.length) throw new Error('No usable sentences found to build questions.');
  return qs;
}

export interface Reply { found: boolean; text: string; sources: { name: string; chunk: number }[] }
export function ask(question: string, previous: string | null, mats: Material[]): Reply {
  let qw = [...new Set(words(question))];
  if (qw.length < 2 && previous) qw = [...new Set([...words(previous), ...qw])];
  if (!qw.length) return { found: false, text: 'Ask a more specific question using terms from your material.', sources: [] };
  const hits: { s: string; score: number; name: string; chunk: number }[] = [];
  mats.forEach(m => m.chunks.forEach((c, ci) => sentences(c).forEach(s => {
    const low = s.toLowerCase();
    const score = qw.filter(w => low.includes(norm(w).slice(0, Math.max(4, norm(w).length - 1)))).length;
    if (score) hits.push({ s, score, name: m.name, chunk: ci + 1 });
  })));
  hits.sort((a, b) => b.score - a.score);
  const need = Math.max(1, Math.ceil(qw.length * 0.5));
  const top = hits.filter(h => h.score >= need).slice(0, 3);
  if (!top.length) return { found: false, text: 'This is not covered in the uploaded material, so I cannot answer it from your documents.', sources: [] };
  return { found: true, text: top.map(h => h.s).join(' '), sources: top.map(h => ({ name: h.name, chunk: h.chunk })) };
}
