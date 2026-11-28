import { useState } from 'react';
import { CalendarCheck, Plus, Trash2 } from 'lucide-react';
import type { Ctx } from '../../hooks/useWorkspace';
import { Alert, Empty, Head, SELF } from '../../components/ui';
import { bunkBudget, classesNeeded, stat } from '../../utils/attendance';
import { today, uid } from '../../utils/dates';

export default function Attendance({ ctx }: { ctx: Ctx }) {
  const { ws, update } = ctx;
  const [name, setName] = useState(''); const [target, setTarget] = useState(75);
  const [sub, setSub] = useState(''); const [date, setDate] = useState(today()); const [slot, setSlot] = useState(1);
  const [status, setStatus] = useState<'attended' | 'missed'>('attended');
  const [msg, setMsg] = useState<{ k: 'error' | 'ok'; t: string } | null>(null);
  const subId = sub || ws.subjects[0]?.id || '';

  const addSubject = () => {
    const n = name.trim();
    if (!n) return setMsg({ k: 'error', t: 'Enter a subject name.' });
    if (target < 1 || target > 100) return setMsg({ k: 'error', t: 'Target must be between 1 and 100.' });
    if (ws.subjects.some(s => s.name.toLowerCase() === n.toLowerCase())) return setMsg({ k: 'error', t: 'That subject already exists.' });
    update(w => ({ ...w, subjects: [...w.subjects, { id: uid(), name: n, target }] })); setName(''); setMsg({ k: 'ok', t: 'Subject added.' });
  };
  const addRecord = () => {
    if (!subId || !date) return setMsg({ k: 'error', t: 'Choose a subject and a date.' });
    if (date > today()) return setMsg({ k: 'error', t: 'You cannot record a class in the future.' });
    if (ws.records.some(r => r.subjectId === subId && r.date === date && r.slot === slot)) return setMsg({ k: 'error', t: 'A record for this subject, date and class number already exists. Edit it in the history.' });
    update(w => ({ ...w, records: [...w.records, { id: uid(), subjectId: subId, date, slot, status }], activity: [...w.activity, { id: uid(), date: today(), label: `Logged ${status} class` }] })); setMsg({ k: 'ok', t: 'Class recorded.' });
  };
  const history = [...ws.records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40);
  return (
    <div>
      <Head title="Self Attendance" sub="Records you enter yourself. Not official college attendance." right={SELF} />
      {msg && <div className="mb-4"><Alert kind={msg.k}>{msg.t}</Alert></div>}
      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <div className="card"><h2 className="mb-3 font-semibold">Add subject</h2>
          <div className="flex flex-wrap items-end gap-3"><div className="min-w-40 flex-1"><label className="label" htmlFor="sn">Name</label><input id="sn" className="input" value={name} onChange={e => setName(e.target.value)} maxLength={60} /></div>
            <div className="w-24"><label className="label" htmlFor="st">Target %</label><input id="st" type="number" min={1} max={100} className="input" value={target} onChange={e => setTarget(+e.target.value)} /></div>
            <button className="btn-primary" onClick={addSubject}><Plus className="h-4 w-4" />Add</button></div></div>
        <div className="card"><h2 className="mb-3 font-semibold">Record a class</h2>
          {ws.subjects.length === 0 ? <p className="text-sm text-slate-500">Add a subject first.</p> :
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-36 flex-1"><label className="label" htmlFor="rs">Subject</label><select id="rs" className="input" value={subId} onChange={e => setSub(e.target.value)}>{ws.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div><label className="label" htmlFor="rd">Date</label><input id="rd" type="date" max={today()} className="input" value={date} onChange={e => setDate(e.target.value)} /></div>
              <div className="w-20"><label className="label" htmlFor="rn">Class #</label><input id="rn" type="number" min={1} max={8} className="input" value={slot} onChange={e => setSlot(+e.target.value || 1)} /></div>
              <div><label className="label" htmlFor="rt">Status</label><select id="rt" className="input" value={status} onChange={e => setStatus(e.target.value as 'attended' | 'missed')}><option value="attended">Attended</option><option value="missed">Missed</option></select></div>
              <button className="btn-primary" onClick={addRecord}>Save</button></div>}</div>
      </div>
      {ws.subjects.length === 0 ? <Empty icon={<CalendarCheck />} title="No subjects yet" hint="Add your first subject to start tracking attendance." /> :
        <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{ws.subjects.map(s => {
          const st = stat(ws.records.filter(r => r.subjectId === s.id)); const need = st.pct === null ? null : classesNeeded(st.attended, st.total, s.target);
          const ok = st.pct !== null && st.pct >= s.target;
          return <div key={s.id} className="card"><div className="flex items-start justify-between"><h3 className="font-semibold">{s.name}</h3>
            <button className="btn-danger px-2 py-1" aria-label={`Delete ${s.name}`} onClick={() => confirm(`Delete ${s.name} and its records?`) && update(w => ({ ...w, subjects: w.subjects.filter(x => x.id !== s.id), records: w.records.filter(r => r.subjectId !== s.id), tasks: w.tasks.map(t => t.subjectId === s.id ? { ...t, subjectId: null } : t) }))}><Trash2 className="h-4 w-4" /></button></div>
            <p className={`mt-1 font-display text-3xl font-bold ${st.pct === null ? 'text-slate-400' : ok ? 'text-mint' : 'text-rose'}`}>{st.pct === null ? 'No classes' : `${st.pct.toFixed(1)}%`}</p>
            <div className="mt-2 h-2 rounded-full bg-paper"><div className={`h-2 rounded-full ${ok ? 'bg-mint' : 'bg-rose'}`} style={{ width: `${Math.min(100, st.pct ?? 0)}%` }} /></div>
            <p className="mt-2 text-sm text-slate-600">{st.attended} of {st.total} attended. Target <input aria-label="Target" type="number" min={1} max={100} className="w-14 rounded border border-line px-1" value={s.target} onChange={e => { const v = Math.min(100, Math.max(1, +e.target.value || 1)); update(w => ({ ...w, subjects: w.subjects.map(x => x.id === s.id ? { ...x, target: v } : x) })); }} />%</p>
            <p className="mt-2 rounded-lg bg-paper p-2 text-sm">{st.pct === null ? 'Record a class to see projections.' : ok ? `Bunk budget: you can miss ${bunkBudget(st.attended, st.total, s.target)} more class(es) and stay at ${s.target}%.` : need === null ? 'This target cannot be reached by attending alone.' : `Attend the next ${need} class(es) in a row to reach ${s.target}%.`}</p></div>;
        })}</div>}
      {history.length > 0 && <div className="card overflow-x-auto"><h2 className="mb-3 font-semibold">History (latest 40)</h2>
        <table className="w-full text-sm"><thead><tr className="text-left text-slate-500"><th className="py-1">Date</th><th>Subject</th><th>Class #</th><th>Status</th><th /></tr></thead><tbody>{history.map(r => <tr key={r.id} className="border-t border-line">
          <td className="py-2">{r.date}</td><td>{ws.subjects.find(s => s.id === r.subjectId)?.name}</td><td>{r.slot}</td>
          <td><button className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.status === 'attended' ? 'bg-mint/10 text-mint' : 'bg-rose/10 text-rose'}`} title="Click to flip status" onClick={() => update(w => ({ ...w, records: w.records.map(x => x.id === r.id ? { ...x, status: x.status === 'attended' ? 'missed' : 'attended' } : x) }))}>{r.status}</button></td>
          <td className="text-right"><button className="btn-danger px-2 py-1" aria-label="Delete record" onClick={() => update(w => ({ ...w, records: w.records.filter(x => x.id !== r.id) }))}><Trash2 className="h-4 w-4" /></button></td></tr>)}</tbody></table></div>}
    </div>
  );
}
