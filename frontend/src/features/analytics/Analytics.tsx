import { BarChart3 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Ctx } from '../../hooks/useWorkspace';
import { Empty, Head, SELF } from '../../components/ui';
import { analyse } from '../../services/intelligence';
import { stat } from '../../utils/attendance';

export default function Analytics({ ctx }: { ctx: Ctx }) {
  const { ws } = ctx; const ins = analyse(ws);
  const att = ws.subjects.map(s => { const st = stat(ws.records.filter(r => r.subjectId === s.id)); return { name: s.name, attendance: st.pct === null ? 0 : +st.pct.toFixed(1), target: s.target }; });
  const trend = [...ws.attempts].sort((a, b) => a.date.localeCompare(b.date)).map((a, i) => ({ n: `${i + 1}`, date: a.date, score: Math.round((a.answers.filter(x => x.correct).length / Math.max(1, a.answers.length)) * 100) }));
  const hasData = att.length || trend.length;
  return (
    <div>
      <Head title="Progress Analytics" sub="Calculated live from the selected workspace." />
      {!hasData ? <Empty icon={<BarChart3 />} title="No data to chart" hint="Add subjects and class records, or complete a quiz." /> :
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card"><h2 className="mb-3 flex items-center gap-2 font-semibold">Attendance vs target {SELF}</h2>{att.length ? <div className="h-64"><ResponsiveContainer><BarChart data={att}><CartesianGrid strokeDasharray="3 3" stroke="#E3E6F0" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} /><Tooltip /><Bar dataKey="attendance" fill="#5B5BF0" radius={[4, 4, 0, 0]} /><Bar dataKey="target" fill="#C9CCE0" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <p className="text-sm text-slate-500">No subjects.</p>}</div>
          <div className="card"><h2 className="mb-3 font-semibold">Quiz score trend (%)</h2>{trend.length ? <div className="h-64"><ResponsiveContainer><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="#E3E6F0" /><XAxis dataKey="n" label={{ value: 'Attempt', position: 'insideBottom', offset: -2 }} /><YAxis domain={[0, 100]} /><Tooltip /><Line type="monotone" dataKey="score" stroke="#12A594" strokeWidth={2} /></LineChart></ResponsiveContainer></div> : <p className="text-sm text-slate-500">No quiz attempts yet.</p>}</div>
          <div className="card lg:col-span-2"><h2 className="mb-3 font-semibold">Weak concepts (wrong answers)</h2>{ins.weak.length ? <div className="h-56"><ResponsiveContainer><BarChart data={ins.weak} layout="vertical"><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="concept" width={110} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="wrong" fill="#D6455D" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div> : <p className="text-sm text-slate-500">No repeated mistakes found.</p>}</div>
        </div>}
    </div>
  );
}
