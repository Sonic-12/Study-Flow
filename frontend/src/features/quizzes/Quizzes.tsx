import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import type { Ctx } from '../../hooks/useWorkspace';
import type { Question } from '../../types';
import { Alert, Empty, Head, Pill } from '../../components/ui';
import { makeQuiz } from '../../services/study';
import { weakConcepts } from '../../services/intelligence';
import { today, uid } from '../../utils/dates';

export default function Quizzes({ ctx, go }: { ctx: Ctx; go: (s: string) => void }) {
  const { ws, update } = ctx;
  const [id, setId] = useState(''); const [qs, setQs] = useState<Question[]>([]); const [pick, setPick] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false); const [err, setErr] = useState('');
  const m = ws.materials.find(x => x.id === id) ?? ws.materials[0];
  const weak = weakConcepts(ws.attempts);
  const start = () => { try { setQs(makeQuiz(m)); setPick({}); setDone(false); setErr(''); } catch (e) { setErr(e instanceof Error ? e.message : 'Quiz failed.'); } };
  const submit = () => {
    if (Object.keys(pick).length < qs.length) return setErr('Answer every question before submitting.');
    setErr(''); setDone(true);
    update(w => ({ ...w, attempts: [...w.attempts, { id: uid(), materialId: m.id, subjectId: m.subjectId, title: m.name, date: today(), answers: qs.map(x => ({ concept: x.concept, question: x.question, correct: pick[x.id] === x.answer })) }], activity: [...w.activity, { id: uid(), date: today(), label: `Completed quiz on ${m.name}` }] }));
  };
  const score = qs.filter(x => pick[x.id] === x.answer).length;
  return (
    <div>
      <Head title="Smart Quizzes" sub="Fill-in-the-term questions generated from your material. Results are saved to your workspace." />
      {!m ? <><Empty icon={<ClipboardCheck />} title="No material to quiz on" hint="Upload a PDF or PPTX first." /><button className="btn-primary mt-4" onClick={() => go('materials')}>Go to My Materials</button></> :
        <div className="mb-6 flex flex-wrap items-end gap-3"><div><label className="label" htmlFor="qm">Material</label><select id="qm" className="input" value={m.id} onChange={e => { setId(e.target.value); setQs([]); }}>{ws.materials.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div><button className="btn-primary" onClick={start}>Generate quiz</button></div>}
      {err && <div className="mb-4"><Alert kind="error">{err}</Alert></div>}
      {qs.length > 0 && <div className="mb-6 space-y-4">{qs.map((x, i) => <fieldset key={x.id} className="card"><legend className="sr-only">Question {i + 1}</legend><p className="mb-3 font-medium">{i + 1}. {x.question}</p>
        <div className="grid gap-2 sm:grid-cols-2">{x.options.map(o => { const sel = pick[x.id] === o; const right = done && o === x.answer; const wrong = done && sel && o !== x.answer;
          return <label key={o} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${right ? 'border-mint bg-mint/10' : wrong ? 'border-rose bg-rose/10' : sel ? 'border-flow bg-flow/5' : 'border-line'}`}><input type="radio" name={x.id} disabled={done} checked={sel} onChange={() => setPick(p => ({ ...p, [x.id]: o }))} />{o}</label>; })}</div></fieldset>)}
        {done ? <Alert kind="info">Score: {score} of {qs.length}. {qs.filter(x => pick[x.id] !== x.answer).length ? `Missed concepts: ${[...new Set(qs.filter(x => pick[x.id] !== x.answer).map(x => x.concept))].join(', ')}.` : 'No mistakes.'}</Alert> : <button className="btn-primary" onClick={submit}>Submit answers</button>}</div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card"><h2 className="mb-2 font-semibold">Weak concepts</h2>{weak.length ? <ul className="space-y-1 text-sm">{weak.map(w => <li key={w.concept} className="flex justify-between"><span>{w.concept}</span><Pill tone="rose">{w.wrong} wrong of {w.total}</Pill></li>)}</ul> : <p className="text-sm text-slate-500">None yet. A concept shows up after repeated wrong answers.</p>}</div>
        <div className="card"><h2 className="mb-2 font-semibold">Attempt history</h2>{ws.attempts.length ? <ul className="space-y-1 text-sm">{[...ws.attempts].reverse().slice(0, 8).map(a => <li key={a.id} className="flex justify-between"><span className="truncate pr-2">{a.title}</span><span className="text-slate-500">{a.answers.filter(x => x.correct).length}/{a.answers.length} on {a.date}</span></li>)}</ul> : <p className="text-sm text-slate-500">No attempts yet.</p>}</div>
      </div>
    </div>
  );
}
