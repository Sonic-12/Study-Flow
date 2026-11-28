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

/* ---------- Passages (handles PDFs whose text has no clean sentence breaks) ---------- */
export function passages(t: string, min = 20, max = 260): string[] {
  const out: string[] = [];
  for (const line of t.split(/\n+/)) for (const part of line.split(/(?<=[.!?])\s+/)) {
    let x = part.trim();
    while (x.length > max) {
      let cut = x.lastIndexOf(' ', max);
      const cl = Math.max(x.lastIndexOf('; ', max), x.lastIndexOf(', ', max));
      if (cl > max * 0.5) cut = cl + 1;
      if (cut < max * 0.4) cut = max;
      out.push(x.slice(0, cut).trim()); x = x.slice(cut).trim();
    }
    if (x.length >= min) out.push(x);
  }
  return out;
}
export function rebuildMaterial(m: Material, text: string): Material {
  const chunks = chunkText(text);
  return { ...m, text, chunks, notes: buildNotes(chunks), concepts: concepts(text) };
}

/* ---------- Smart Notes: a richer, rule-based study guide ---------- */
export interface Guide {
  overview: string[]; terms: { term: string; line: string }[]; definitions: { term: string; text: string }[];
  sections: { title: string; keywords: string[]; points: string[] }[]; facts: string[]; examples: string[]; questions: string[];
  stats: { words: number; minutes: number; sections: number };
}
export function studyGuide(m: Material): Guide {
  const ps = [...new Set(passages(m.text, 25))];
  const all = freq(m.text);
  const sc = (s: string) => { const w = words(s); return w.reduce((a, x) => a + (all.get(x) ?? 0), 0) / Math.sqrt(w.length + 1); };
  const pool = ps.filter(p => p.length >= 30 && p.length <= 240 && /[a-z]{3}/i.test(p));
  const top = (list: string[], n: number) => { const t = new Set([...list].sort((a, b) => sc(b) - sc(a)).slice(0, n)); return list.filter(x => t.has(x)); };
  const overview = top(pool, 5);
  const used = new Set(overview);
  const taken = new Set<string>();
  const terms = concepts(m.text, 14).map(c => {
    const re = new RegExp(`\\b${c}`, 'i');
    const cands = pool.filter(p => re.test(p)).sort((a, b) => sc(b) - sc(a));
    const best = cands.find(p => !taken.has(p)) ?? cands[0]; if (best) taken.add(best);
    return best ? { term: cap(c), line: best } : null;
  }).filter((x): x is { term: string; line: string } => !!x);
  const BAD = /^(this|that|it|they|these|those|there|which|what|we|you|he|she|who|if|when)\b/i;
  const DEF = /^([A-Za-z][\w\s/()-]{1,50}?)\s+(is|are|means|refers to|is defined as|stands for|is called)\s+(.{12,})$/i;
  const COLON = /^([A-Z][\w\s/()-]{1,40}):\s+(.{12,})$/;
  const defs: Guide['definitions'] = []; const seenT = new Set<string>();
  for (const p of ps) {
    const d = p.match(DEF); const c = p.match(COLON);
    const term = d && !BAD.test(d[1]) && d[1].trim().split(/\s+/).length <= 6 ? d[1].trim() : c ? c[1].trim() : null;
    const text = term ? (d && term === d[1].trim() ? d[3] : c![2]) : null;
    if (term && text && !seenT.has(term.toLowerCase()) && defs.length < 10) { seenT.add(term.toLowerCase()); defs.push({ term: cap(term), text }); }
  }
  const size = Math.max(6, Math.ceil(ps.length / 8)); const sections: Guide['sections'] = [];
  for (let i = 0; i < ps.length; i += size) {
    const g = ps.slice(i, i + size); const good = g.filter(x => x.length >= 25 && /[a-z]{3}/i.test(x));
    if (!good.length) continue;
    const kw = concepts(g.join(' '), 4); const fallback = [...freq(g.join(' '))].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w);
    const keywords = (kw.length ? kw : fallback).map(cap);
    sections.push({ title: `Part ${sections.length + 1}: ${keywords[0] ?? 'Overview'}`, keywords, points: top(good, 6) });
  }
  const facts = top(pool.filter(p => /\d/.test(p) && !used.has(p)), 8);
  const examples = top(pool.filter(p => /e\.g\.|for example|example|such as|[={}*+]|\w\(\)|\bprint\b|\bdef\b|\bimport\b/i.test(p) && !used.has(p)), 8);
  const t = terms.map(x => x.term);
  const questions = [
    ...t.slice(0, 4).map(x => `What is ${x}, and why does it matter?`),
    ...t.slice(4, 6).map(x => `Explain ${x} in your own words.`),
    ...(t.length >= 2 ? [`How does ${t[0]} relate to ${t[1]}?`] : []),
  ];
  const wc = m.text.split(/\s+/).filter(Boolean).length;
  return { overview, terms, definitions: defs, sections, facts, examples, questions, stats: { words: wc, minutes: Math.max(1, Math.ceil(wc / 200)), sections: sections.length } };
}

/* ---------- Study Assistant ---------- */
export interface Reply { found: boolean; text: string; sources: { name: string; chunk: number }[]; suggestions?: string[] }
const QSTOP = new Set('hi hello hey hii helo yo what whats whos who is are was were the an of in on to for and or about explain explained define definition meaning mean means tell me us please give describe how why when where which does do did can could would should you your my it its this that these those with from by as at be am we so no up if any some there here more'.split(' '));
const tokens = (s: string) => s.toLowerCase().match(/[a-z0-9][a-z0-9+#-]*/g) ?? [];
const qtok = (s: string) => tokens(s).filter(w => !QSTOP.has(w) && !STOP.has(w) && w.length >= 2 && !/^\d$/.test(w));
const stemOf = (w: string) => {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
};
const cp = (a: string, b: string) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
const same = (a: string, b: string) => a === b || cp(a, b) >= Math.max(6, Math.min(a.length, b.length) - 2);
interface P { s: string; stems: string[]; name: string; chunk: number }
const buildP = (mats: Material[]): P[] => mats.flatMap(m => m.chunks.flatMap((c, ci) => passages(c, 20).map(s => ({ s, stems: tokens(s).map(stemOf), name: m.name, chunk: ci + 1 }))));

function expand(term: string, text: string): string | null {
  if (term.length < 2 || term.length > 8 || !/^[a-z]+$/i.test(term)) return null;
  const mt = text.match(new RegExp(`((?:[A-Za-z]+[ -]){1,7}[A-Za-z]+)\\s*\\(\\s*${term}\\s*\\)`, 'i'));
  if (!mt) return null;
  const ws = mt[1].split(/[ -]+/).slice(-term.length);
  return ws.map(w => w[0].toLowerCase()).join('') === term.toLowerCase() ? ws.join(' ') : null;
}
function search(ps: P[], qw: string[], defIntent: boolean) {
  const qs = qw.map(stemOf); const N = ps.length || 1;
  const hit = (p: P, w: string) => p.stems.some(t => same(t, w));
  const idf = qs.map(w => Math.log(1 + N / (1 + ps.filter(p => hit(p, w)).length)));
  const need = qw.length === 1 ? 1 : Math.ceil(qw.length * 0.5);
  const phrase = qw.length > 1 ? qw.join(' ') : '';
  const out: { p: P; score: number }[] = [];
  for (const p of ps) {
    let score = 0, n = 0; qs.forEach((w, i) => { if (hit(p, w)) { score += idf[i]; n++; } });
    if (n < need) continue;
    const low = p.s.toLowerCase();
    if (phrase && low.includes(phrase)) score += score * 0.5;
    if (defIntent && new RegExp(`(^|\\b)${qw[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b[^.]{0,40}\\b(is|are|means|refers to|stands for|defined as)\\b|^${qw[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[:\\-–]`, 'i').test(p.s)) score += idf.reduce((a, b) => a + b, 0);
    out.push({ p, score });
  }
  out.sort((a, b) => b.score - a.score);
  const best = out[0]?.score ?? 0; const seen = new Set<string>();
  return out.filter(h => h.score >= best * 0.45 && !seen.has(h.p.s) && seen.add(h.p.s)).slice(0, 3).map(h => h.p);
}
export function ask(question: string, previous: string | null, mats: Material[], focusId?: string): Reply {
  const focus = mats.find(m => m.id === focusId) ?? mats[0];
  const ideas = focus ? concepts(focus.text, 6).map(c => `What is ${c}?`) : [];
  const q = question.trim();
  if (!mats.length) return { found: false, text: 'There is no study material yet. Upload a PDF or PPTX in My Materials first.', sources: [] };
  let qw = [...new Set(qtok(q))];
  if (/^(hi+|hello+|hey+|helo|yo|good (morning|afternoon|evening)|thanks?|thank you)\b[\s!.?]*$/i.test(q) || (!qw.length && /^(hi|hello|hey)\b/i.test(q)))
    return { found: true, text: `Hi! I answer from your uploaded material${focus ? ` (currently “${focus.name}”)` : ''}. Ask me what something is, or try “summary”.`, sources: [], suggestions: ['Give me a summary', ...ideas.slice(0, 3)] };
  if (/\b(summar(y|ise|ize)|overview|key points|main points|gist)\b/i.test(q) && focus) {
    const g = studyGuide(focus);
    if (g.overview.length) return { found: true, text: g.overview.join('\n'), sources: [{ name: focus.name, chunk: 1 }], suggestions: ideas.slice(0, 3) };
  }
  if (qw.length < 2 && previous && (q.split(/\s+/).length <= 2 || /^(and|what about|how about|why|how)\b/i.test(q))) qw = [...new Set([...qtok(previous), ...qw])];
  if (!qw.length) return { found: false, text: 'Ask a more specific question using terms from your material, for example “What is …?”.', sources: [], suggestions: ideas.slice(0, 4) };
  const defIntent = /^\s*(what|who)\b|\bdefine\b|\bmeaning\b|\bmean(s)?\b/i.test(q);
  const scopes: Material[][] = focus ? [[focus], mats.filter(m => m !== focus)] : [mats];
  for (const sc of scopes) {
    if (!sc.length) continue;
    const top = search(buildP(sc), qw, defIntent);
    if (!top.length) continue;
    const exp = qw.length === 1 ? sc.map(m => expand(qw[0], m.text)).find(Boolean) : null;
    return { found: true, text: (exp ? `${qw[0].toUpperCase()} stands for ${exp}.\n` : '') + top.map(h => h.s).join('\n'), sources: top.map(h => ({ name: h.name, chunk: h.chunk })), suggestions: ideas.filter(i => !i.toLowerCase().includes(qw[0])).slice(0, 3) };
  }
  const named = mats.find(m => qw.some(w => tokens(m.name.replace(/\.[a-z0-9]+$/i, '')).some(t => same(stemOf(t), stemOf(w)))));
  if (named) {
    const g = studyGuide(named);
    if (g.overview.length) return { found: true, text: `“${qw.join(' ')}” matches the material “${named.name}”. Here is an overview of it:\n${g.overview.join('\n')}`, sources: [{ name: named.name, chunk: 1 }], suggestions: concepts(named.text, 4).map(c => `What is ${c}?`) };
  }
  return { found: false, text: 'This is not covered in the uploaded material, so I cannot answer it from your documents.', sources: [], suggestions: ideas.slice(0, 4) };
}
