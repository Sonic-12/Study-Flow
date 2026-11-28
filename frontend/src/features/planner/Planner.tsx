import { useState } from 'react';
import { ListTodo, Pencil, Trash2 } from 'lucide-react';
import type { Ctx } from '../../hooks/useWorkspace';
import type { Task } from '../../types';
import { Alert, Empty, Head, Pill } from '../../components/ui';
import { daysUntil, today, uid } from '../../utils/dates';

const blank = { title: '', kind: 'assignment' as Task['kind'], due: today(), priority: 'medium' as Task['priority'], subjectId: '' };
export default function Planner({ ctx }: { ctx: Ctx }) {
  const { ws, update } = ctx;
  const [f, setF] = useState(blank); const [edit, setEdit] = useState<string | null>(null); const [err, setErr] = useState('');
  const save = () => {
    if (!f.title.trim()) return setErr('Enter a title.');
    if (!f.due) return setErr('Choose a due date.');
    setErr(''); const sid = f.subjectId || null;
    if (edit) update(w => ({ ...w, tasks: w.tasks.map(t => t.id === edit ? { ...t, ...f, title: f.title.trim(), subjectId: sid } : t) }));
    else update(w => ({ ...w, tasks: [...w.tasks, { id: uid(), ...f, title: f.title.trim(), subjectId: sid, done: false }] }));
    setF(blank); setEdit(null);
  };
  const open = ws.tasks.filter(t => !t.done).sort((a, b) => a.due.localeCompare(b.due)); const done = ws.tasks.filter(t => t.done);
  const soon = open.filter(t => daysUntil(t.due) <= 2);
  const tone = (p: Task['priority']) => (p === 'high' ? 'rose' : p === 'medium' ? 'amber' : 'slate');
  return (
    <div>
      <Head title="Academic Planner" sub="Assignments, exams, study tasks and revision." />
      {soon.length > 0 && <div className="mb-4"><Alert kind="error">Reminder: {soon.map(t => `${t.title} (${daysUntil(t.due) < 0 ? 'overdue' : daysUntil(t.due) === 0 ? 'today' : `in ${daysUntil(t.due)}d`})`).join(', ')}</Alert></div>}
      <div className="card mb-6"><div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1"><label className="label" htmlFor="pt">Title</label><input id="pt" className="input" maxLength={80} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></div>
        <div><label className="label" htmlFor="pk">Type</label><select id="pk" className="input" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as Task['kind'] })}>{['assignment', 'exam', 'study', 'revision'].map(k => <option key={k}>{k}</option>)}</select></div>
        <div><label className="label" htmlFor="pd">Due</label><input id="pd" type="date" className="input" value={f.due} onChange={e => setF({ ...f, due: e.target.value })} /></div>
        <div><label className="label" htmlFor="pp">Priority</label><select id="pp" className="input" value={f.priority} onChange={e => setF({ ...f, priority: e.target.value as Task['priority'] })}>{['low', 'medium', 'high'].map(k => <option key={k}>{k}</option>)}</select></div>
        <div><label className="label" htmlFor="ps">Subject</label><select id="ps" className="input" value={f.subjectId} onChange={e => setF({ ...f, subjectId: e.target.value })}><option value="">None</option>{ws.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <button className="btn-primary" onClick={save}>{edit ? 'Save changes' : 'Add task'}</button>{edit && <button className="btn-ghost" onClick={() => { setEdit(null); setF(blank); }}>Cancel</button>}</div>
        {err && <div className="mt-3"><Alert kind="error">{err}</Alert></div>}</div>
      {ws.tasks.length === 0 ? <Empty icon={<ListTodo />} title="Nothing planned" hint="Add an assignment or an exam date so the Intelligence Engine can warn you in time." /> :
        <div className="space-y-2">{[...open, ...done].map(t => { const d = daysUntil(t.due); return <div key={t.id} className={`card flex flex-wrap items-center gap-3 py-3 ${t.done ? 'opacity-60' : ''}`}>
          <input type="checkbox" aria-label={`Mark ${t.title} done`} checked={t.done} onChange={() => update(w => ({ ...w, tasks: w.tasks.map(x => x.id === t.id ? { ...x, done: !x.done } : x) }))} />
          <div className="min-w-0 flex-1"><p className={`font-medium ${t.done ? 'line-through' : ''}`}>{t.title}</p><p className="text-xs text-slate-500">{t.kind}, {ws.subjects.find(s => s.id === t.subjectId)?.name ?? 'no subject'}, due {t.due}</p></div>
          {!t.done && <Pill tone={d < 0 ? 'rose' : d <= 2 ? 'amber' : 'slate'}>{d < 0 ? `${-d}d overdue` : d === 0 ? 'today' : `${d}d left`}</Pill>}<Pill tone={tone(t.priority)}>{t.priority}</Pill>
          <button className="btn-ghost px-2 py-1" aria-label="Edit" onClick={() => { setEdit(t.id); setF({ title: t.title, kind: t.kind, due: t.due, priority: t.priority, subjectId: t.subjectId ?? '' }); }}><Pencil className="h-4 w-4" /></button>
          <button className="btn-danger px-2 py-1" aria-label="Delete" onClick={() => update(w => ({ ...w, tasks: w.tasks.filter(x => x.id !== t.id) }))}><Trash2 className="h-4 w-4" /></button></div>; })}</div>}
    </div>
  );
}
