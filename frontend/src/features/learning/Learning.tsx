import { useState } from 'react';
import { BookOpen, Send } from 'lucide-react';
import type { Ctx } from '../../hooks/useWorkspace';
import { Empty, Head, Pill } from '../../components/ui';
import { ask, makeFlashcards, type Reply } from '../../services/study';
import { today, uid } from '../../utils/dates';

type Tab = 'notes' | 'assistant' | 'cards';
export default function Learning({ ctx, go }: { ctx: Ctx; go: (s: string) => void }) {
  const { ws, update } = ctx;
  const [id, setId] = useState(''); const [tab, setTab] = useState<Tab>('notes');
  const [q, setQ] = useState(''); const [thread, setThread] = useState<{ q: string; r: Reply }[]>([]);
  const [flip, setFlip] = useState(false);
  const m = ws.materials.find(x => x.id === id) ?? ws.materials[0];
  if (!m) return <div><Head title="AI Learning Studio" /><Empty icon={<BookOpen />} title="Nothing to study yet" hint="Upload a PDF or PPTX in My Materials to unlock notes, the assistant and flashcards." /><button className="btn-primary mt-4" onClick={() => go('materials')}>Go to My Materials</button></div>;
  const cards = ws.cards.filter(c => c.materialId === m.id); const due = cards.filter(c => c.status !== 'known'); const cur = due[0];
  const send = () => { if (!q.trim()) return; setThread(t => [...t, { q, r: ask(q, t.at(-1)?.q ?? null, ws.materials) }]); setQ(''); };
  const gen = () => update(w => { const have = new Set(w.cards.filter(c => c.materialId === m.id).map(c => c.q)); const fresh = makeFlashcards(m).filter(c => !have.has(c.q)); return { ...w, cards: [...w.cards, ...fresh], activity: [...w.activity, { id: uid(), date: today(), label: `Generated flashcards for ${m.name}` }] }; });
  return (
    <div>
      <Head title="AI Learning Studio" sub="Generated from your uploaded text with rule-based processing. No language model is used." right={
        <select aria-label="Material" className="input w-auto max-w-xs" value={m.id} onChange={e => setId(e.target.value)}>{ws.materials.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>} />
      <div className="mb-4 flex gap-2" role="tablist">{(['notes', 'assistant', 'cards'] as Tab[]).map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'btn-primary' : 'btn-ghost'} onClick={() => setTab(t)}>{{ notes: 'Smart Notes', assistant: 'Study Assistant', cards: 'Flashcards' }[t]}</button>)}</div>
      {tab === 'notes' && <div className="space-y-4"><div className="card"><h2 className="mb-2 font-semibold">Key concepts</h2><div className="flex flex-wrap gap-2">{m.concepts.length ? m.concepts.map(c => <Pill key={c}>{c}</Pill>) : <p className="text-sm text-slate-500">No repeated concepts detected.</p>}</div></div>
        {m.notes.length ? m.notes.map(n => <div key={n.title} className="card"><h3 className="mb-2 font-semibold">{n.title}</h3><ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{n.points.map(p => <li key={p}>{p}</li>)}</ul></div>) : <Empty icon={<BookOpen />} title="No notes could be built" hint="The document has too few complete sentences." />}</div>}
      {tab === 'assistant' && <div><div className="mb-3 space-y-3">{thread.length === 0 && <p className="text-sm text-slate-500">Ask about anything in your materials. Answers are sentences quoted from them.</p>}
        {thread.map((t, i) => <div key={i} className="card"><p className="font-semibold">{t.q}</p><p className={`mt-2 text-sm ${t.r.found ? '' : 'text-amber'}`}>{t.r.text}</p>{t.r.sources.length > 0 && <p className="mt-2 text-xs text-slate-500">Sources: {t.r.sources.map(s => `${s.name} (chunk ${s.chunk})`).join('; ')}</p>}</div>)}</div>
        <div className="flex gap-2"><input aria-label="Question" className="input" value={q} placeholder="Ask a question" onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /><button className="btn-primary" onClick={send}><Send className="h-4 w-4" />Ask</button></div></div>}
      {tab === 'cards' && <div><div className="mb-3 flex items-center gap-3"><button className="btn-primary" onClick={gen}>Generate flashcards</button><span className="text-sm text-slate-500">{cards.length} cards, {cards.filter(c => c.status === 'known').length} known</span></div>
        {cards.length === 0 ? <Empty icon={<BookOpen />} title="No flashcards yet" hint="Generate cards from this material." /> : !cur ? <div className="card text-sm">All cards marked as known. <button className="btn-ghost ml-2" onClick={() => update(w => ({ ...w, cards: w.cards.map(c => c.materialId === m.id ? { ...c, status: 'new' } : c) }))}>Restart deck</button></div> :
          <div className="card max-w-xl"><p className="mb-1 text-xs text-slate-500">{due.length} left to review</p><p className="min-h-16 text-lg font-semibold">{flip ? cur.a : cur.q}</p>
            <div className="mt-4 flex flex-wrap gap-2"><button className="btn-ghost" onClick={() => setFlip(f => !f)}>{flip ? 'Show question' : 'Show answer'}</button>
              {(['learning', 'known'] as const).map(s => <button key={s} className={s === 'known' ? 'btn-primary' : 'btn-ghost'} onClick={() => { setFlip(false); update(w => ({ ...w, cards: w.cards.map(c => c.id === cur.id ? { ...c, status: s } : c) })); }}>{s === 'known' ? 'I know it' : 'Still learning'}</button>)}</div></div>}</div>}
    </div>
  );
}
