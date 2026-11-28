import { useState } from 'react';
import { BookOpen, Check, RotateCcw, Sparkles } from 'lucide-react';
import type { Card } from '../../types';
import { Empty } from '../../components/ui';

type Filter = 'all' | 'new' | 'learning' | 'known';
const THEMES = ['from-indigo-500 to-violet-600', 'from-teal-500 to-emerald-600', 'from-[#E0A21A] to-[#EA580C]', 'from-[#E5566E] to-[#DB2777]', 'from-sky-500 to-indigo-600', 'from-fuchsia-500 to-purple-600'];
const kind = (q: string) => q.startsWith('Fill in the blank') ? 'Fill the blank' : q.startsWith('Define') ? 'Definition' : 'Concept';
const clean = (q: string) => q.replace(/^Fill in the blank:\s*/, '');

export default function Flashcards({ cards, onGenerate, onStatus, onReset }: { cards: Card[]; onGenerate: () => void; onStatus: (id: string, s: Card['status']) => void; onReset: () => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const known = cards.filter(c => c.status === 'known').length;
  const pct = cards.length ? Math.round((known / cards.length) * 100) : 0;
  const shown = cards.map((c, i) => ({ c, i })).filter(({ c }) => filter === 'all' || c.status === filter);
  const toggle = (id: string) => setOpen(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allOpen = shown.length > 0 && shown.every(({ c }) => open.has(c.id));
  const counts: Record<Filter, number> = { all: cards.length, new: cards.filter(c => c.status === 'new').length, learning: cards.filter(c => c.status === 'learning').length, known };
  return (
    <div>
      <div className="mb-5 overflow-hidden rounded-2xl bg-gradient-to-r from-navy via-indigo-900 to-flow p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="font-display text-xl font-bold">Your flashcard deck</p><p className="text-sm text-indigo-100">{cards.length} cards, {known} known, {cards.length - known} to review</p></div>
          <div className="flex flex-wrap gap-2">
            <button className="btn bg-white text-flow hover:bg-indigo-50" onClick={onGenerate}><Sparkles className="h-4 w-4" />Generate flashcards</button>
            {cards.length > 0 && <button className="btn border border-white/30 text-white hover:bg-white/10" onClick={onReset}><RotateCcw className="h-4 w-4" />Restart deck</button>}
          </div>
        </div>
        {cards.length > 0 && <div className="mt-4" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Cards known"><div className="h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-mint transition-all duration-500" style={{ width: `${pct}%` }} /></div><p className="mt-1 text-xs text-indigo-100">{pct}% mastered</p></div>}
      </div>
      {cards.length === 0 ? <Empty icon={<BookOpen />} title="No flashcards yet" hint="Press Generate flashcards to build the whole deck from this material." /> : <>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(['all', 'new', 'learning', 'known'] as Filter[]).map(f => <button key={f} className={`${filter === f ? 'btn-primary' : 'btn-ghost'} !px-3 !py-1.5 capitalize`} onClick={() => setFilter(f)}>{f} <span className="opacity-70">{counts[f]}</span></button>)}
          <button className="btn-ghost ml-auto !px-3 !py-1.5" onClick={() => setOpen(allOpen ? new Set() : new Set(shown.map(({ c }) => c.id)))}>{allOpen ? 'Show all questions' : 'Show all answers'}</button>
        </div>
        {shown.length === 0 ? <p className="card text-sm text-slate-500">No cards in this filter.</p> :
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map(({ c, i }, n) => {
              const flipped = open.has(c.id); const theme = THEMES[i % THEMES.length];
              return (
                <div key={c.id} className="fc-scene fc-enter h-64" style={{ animationDelay: `${Math.min(n, 12) * 40}ms` }}>
                  <div className={`fc-inner ${flipped ? 'fc-flipped' : ''}`}>
                    <div role="button" tabIndex={flipped ? -1 : 0} aria-label={`Card ${i + 1} question. Press to show answer`} onClick={() => toggle(c.id)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle(c.id))}
                      className={`fc-face flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${theme} p-5 text-white shadow-lg transition-shadow hover:shadow-xl ${c.status === 'known' ? 'opacity-80' : ''}`}>
                      <div className="flex items-center justify-between"><span className="font-display text-3xl font-bold opacity-40">{String(i + 1).padStart(2, '0')}</span><span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">{kind(c.q)}</span></div>
                      <p className="line-clamp-5 font-display text-base font-semibold leading-snug">{clean(c.q)}</p>
                      <div className="flex items-center justify-between text-xs text-white/80"><span>Tap to reveal answer</span>{c.status !== 'new' && <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 font-semibold">{c.status === 'known' && <Check className="h-3 w-3" />}{c.status === 'known' ? 'Known' : 'Learning'}</span>}</div>
                    </div>
                    <div className={`fc-face fc-back flex flex-col overflow-hidden rounded-2xl border-2 bg-white p-5 shadow-lg ${c.status === 'known' ? 'border-mint' : c.status === 'learning' ? 'border-amber' : 'border-line'}`} aria-hidden={!flipped}>
                      <div className="mb-2 flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Answer</span><button tabIndex={flipped ? 0 : -1} className="text-xs font-semibold text-flow hover:underline" onClick={() => toggle(c.id)}>Show question</button></div>
                      <p className="flex-1 overflow-y-auto text-sm leading-relaxed text-ink">{c.a}</p>
                      <div className="mt-3 flex gap-2">
                        <button tabIndex={flipped ? 0 : -1} className={`${c.status === 'learning' ? 'btn bg-amber/15 text-amber' : 'btn-ghost'} flex-1 !py-1.5`} onClick={() => onStatus(c.id, 'learning')}>Still learning</button>
                        <button tabIndex={flipped ? 0 : -1} className={`${c.status === 'known' ? 'btn bg-mint text-white' : 'btn-primary'} flex-1 !py-1.5`} onClick={() => onStatus(c.id, 'known')}>I know it</button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>}
      </>}
    </div>
  );
}
