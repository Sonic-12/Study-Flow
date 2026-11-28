import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { BookOpen, Send } from 'lucide-react';
import type { Ctx } from '../../hooks/useWorkspace';
import { Empty, Head, Pill } from '../../components/ui';
import { ask, makeFlashcards, studyGuide, type Reply } from '../../services/study';
import type { Material } from '../../types';
import Flashcards from './Flashcards';
import { today, uid } from '../../utils/dates';

const DocumentView = lazy(() => import('./DocumentView'));
type Tab = 'notes' | 'assistant' | 'cards' | 'doc';
export default function Learning({ ctx, go }: { ctx: Ctx; go: (s: string) => void }) {
  const { ws, update } = ctx;
  const [id, setId] = useState(''); const [tab, setTab] = useState<Tab>('notes');
  const [q, setQ] = useState(''); const [thread, setThread] = useState<{ q: string; r: Reply }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const m = ws.materials.find(x => x.id === id) ?? ws.materials[0];
  const guide = useMemo(() => (m ? studyGuide(m) : null), [m?.text]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m || !guide) return <div><Head title="AI Learning Studio" /><Empty icon={<BookOpen />} title="Nothing to study yet" hint="Upload a PDF or PPTX in My Materials to unlock notes, the assistant and flashcards." /><button className="btn-primary mt-4" onClick={() => go('materials')}>Go to My Materials</button></div>;
  const cards = ws.cards.filter(c => c.materialId === m.id);
  const patch = (f: (x: Material) => Material) => update(w => ({ ...w, materials: w.materials.map(x => x.id === m.id ? f(x) : x) }));
  const send = (text = q) => { if (!text.trim()) return; setThread(t => [...t, { q: text, r: ask(text, t.at(-1)?.q ?? null, ws.materials, m.id) }]); setQ(''); setTimeout(() => end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50); };
  const askFrom = (text: string) => { setTab('assistant'); send(text); };
  const gen = () => update(w => { const have = new Set(w.cards.filter(c => c.materialId === m.id).map(c => c.q)); const fresh = makeFlashcards(m).filter(c => !have.has(c.q)); return { ...w, cards: [...w.cards, ...fresh], activity: [...w.activity, { id: uid(), date: today(), label: `Generated flashcards for ${m.name}` }] }; });
  return (
    <div>
      <Head title="AI Learning Studio" sub="Generated from your uploaded text with rule-based processing. No language model is used." right={
        <select aria-label="Material" className="input w-auto max-w-xs" value={m.id} onChange={e => setId(e.target.value)}>{ws.materials.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>} />
      <div className="mb-4 flex gap-2" role="tablist">{(['notes', 'assistant', 'cards', 'doc'] as Tab[]).map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'btn-primary' : 'btn-ghost'} onClick={() => setTab(t)}>{{ notes: 'Smart Notes', assistant: 'Study Assistant', cards: 'Flashcards', doc: 'Document' }[t]}</button>)}</div>
      {tab === 'notes' && <Notes m={m} guide={guide} askFrom={askFrom} />}
      {tab === 'assistant' && <div><div className="mb-3 space-y-3">{thread.length === 0 && <div className="card"><p className="text-sm text-slate-600">Ask about anything in your materials. Answers are sentences quoted from them.</p>
          <div className="mt-3 flex flex-wrap gap-2">{['Give me a summary', ...m.concepts.slice(0, 4).map(c => `What is ${c}?`)].map(x => <button key={x} className="btn-ghost !px-3 !py-1.5" onClick={() => send(x)}>{x}</button>)}</div></div>}
        {thread.map((t, i) => <div key={i} className="card"><p className="font-semibold">{t.q}</p><p className={`mt-2 whitespace-pre-line text-sm ${t.r.found ? '' : 'text-amber'}`}>{t.r.text}</p>{t.r.sources.length > 0 && <p className="mt-2 text-xs text-slate-500">Sources: {t.r.sources.map(s => `${s.name} (chunk ${s.chunk})`).join('; ')}</p>}
          {i === thread.length - 1 && t.r.suggestions && t.r.suggestions.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{t.r.suggestions.map(x => <button key={x} className="btn-ghost !px-3 !py-1 text-xs" onClick={() => send(x)}>{x}</button>)}</div>}</div>)}<div ref={end} /></div>
        <div className="flex gap-2"><input aria-label="Question" className="input" value={q} placeholder="Ask a question" onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /><button className="btn-primary" onClick={() => send()}><Send className="h-4 w-4" />Ask</button></div></div>}
      {tab === 'cards' && <Flashcards cards={cards} onGenerate={gen} onStatus={(id, st) => update(w => ({ ...w, cards: w.cards.map(c => c.id === id ? { ...c, status: st } : c) }))} onReset={() => update(w => ({ ...w, cards: w.cards.map(c => c.materialId === m.id ? { ...c, status: 'new' } : c) }))} />}
      {tab === 'doc' && <Suspense fallback={<p className="text-sm text-slate-500">Loading document tools...</p>}><DocumentView m={m} patch={patch} /></Suspense>}
    </div>
  );
}

const Block = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="card"><h2 className="mb-3 font-semibold">{title}</h2>{children}</div>;
function Notes({ m, guide: g, askFrom }: { m: Material; guide: ReturnType<typeof studyGuide>; askFrom: (q: string) => void }) {
  const marks = (m.highlights ?? []).filter(h => h.text);
  if (!g.overview.length && !g.sections.length) return <Empty icon={<BookOpen />} title="No notes could be built" hint="The document has too few readable sentences. Open the Document tab to edit the study text." />;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">{[['Words', g.stats.words.toLocaleString()], ['Read time', `${g.stats.minutes} min`], ['Sections', g.stats.sections], ['Your marks', marks.length]].map(([k, v]) => <div key={k} className="card !p-4"><p className="text-xs font-semibold text-slate-500">{k}</p><p className="font-display text-2xl font-bold">{v}</p></div>)}</div>
      {g.overview.length > 0 && <Block title="Quick summary"><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">{g.overview.map(x => <li key={x}>{x}</li>)}</ul></Block>}
      {g.terms.length > 0 && <Block title="Key concepts"><div className="grid gap-3 sm:grid-cols-2">{g.terms.map(t => <div key={t.term} className="rounded-lg border border-line p-3"><Pill>{t.term}</Pill><p className="mt-2 text-sm text-slate-700">{t.line}</p></div>)}</div></Block>}
      {g.definitions.length > 0 && <Block title="Definitions"><dl className="space-y-2 text-sm">{g.definitions.map(d => <div key={d.term}><dt className="inline font-semibold">{d.term}</dt><dd className="inline text-slate-700"> — {d.text}</dd></div>)}</dl></Block>}
      {marks.length > 0 && <Block title="Your underlines and highlights"><ul className="space-y-2 text-sm">{marks.map(h => <li key={h.group} className="flex gap-2"><span className={`mt-1 h-3 w-3 shrink-0 rounded-sm ${h.kind === 'highlight' ? 'bg-yellow-300' : 'border-b-2 border-rose'}`} /><span><span className="text-xs text-slate-500">Page {h.page}: </span>{h.text}</span></li>)}</ul></Block>}
      {g.sections.map(n => <div key={n.title} className="card"><h3 className="mb-2 font-semibold">{n.title}</h3>{n.keywords.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{n.keywords.map(k => <Pill key={k} tone="slate">{k}</Pill>)}</div>}<ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{n.points.map(p => <li key={p}>{p}</li>)}</ul></div>)}
      {g.facts.length > 0 && <Block title="Facts and numbers"><ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{g.facts.map(x => <li key={x}>{x}</li>)}</ul></Block>}
      {g.examples.length > 0 && <Block title="Examples and code"><ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{g.examples.map(x => <li key={x}>{x}</li>)}</ul></Block>}
      {g.questions.length > 0 && <Block title="Test yourself"><p className="mb-2 text-xs text-slate-500">Click a question to ask the Study Assistant.</p><div className="flex flex-wrap gap-2">{g.questions.map(x => <button key={x} className="btn-ghost !px-3 !py-1.5 text-left" onClick={() => askFrom(x)}>{x}</button>)}</div></Block>}
    </div>
  );
}
