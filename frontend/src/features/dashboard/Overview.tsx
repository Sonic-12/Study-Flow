import { CalendarDays, Gauge, GraduationCap, Library, ListChecks, Sparkles } from 'lucide-react';
import type { Ctx } from '../../hooks/useWorkspace';
import { Empty, FlowRing, Head, Pill, ringColors } from '../../components/ui';
import { analyse } from '../../services/intelligence';
import { daysUntil } from '../../utils/dates';

export default function Overview({ ctx, go }: { ctx: Ctx; go: (s: string) => void }) {
  const { ws } = ctx; const ins = analyse(ws);
  const exams = ws.tasks.filter(t => t.kind === 'exam' && !t.done && daysUntil(t.due) >= 0).length;
  const pending = ws.tasks.filter(t => !t.done && t.kind !== 'exam').length;
  const stats: [typeof Library, string, string][] = [
    [Library, 'Subjects', String(ws.subjects.length)], [Gauge, 'Attendance (self-reported)', ins.overallAttendance === null ? 'No data' : `${ins.overallAttendance.toFixed(1)}%`],
    [GraduationCap, 'Quiz accuracy', ins.quizAvg === null ? 'No data' : `${ins.quizAvg.toFixed(0)}%`], [CalendarDays, 'Upcoming exams', String(exams)], [ListChecks, 'Pending tasks', String(pending)],
  ];
  const sev = { high: 'rose', medium: 'amber', low: 'slate' } as const;
  const empty = !ws.subjects.length && !ws.tasks.length && !ws.attempts.length;
  return (
    <div>
      <Head title="Overview" sub="Everything below is computed from this workspace's records." />
      {empty && <div className="mb-5"><Empty icon={<Sparkles />} title="Your workspace is empty" hint="Add a subject in Attendance, or upload a material, and this page will fill with real numbers." /><button className="btn-primary mt-3" onClick={() => go('attendance')}>Add your first subject</button></div>}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{stats.map(([I, l, v]) => <div key={l} className="card py-4"><I className="mb-2 h-5 w-5 text-flow" /><p className="font-display text-2xl font-bold">{v}</p><p className="text-xs text-slate-500">{l}</p></div>)}</div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card"><h2 className="mb-1 font-semibold">Flow Score</h2><p className="mb-3 text-xs text-slate-500">Weighted blend of the signals you have data for.</p>
          <div className="flex items-center gap-4"><FlowRing size={150} score={ins.flow} values={ins.parts.map(p => p.value)} />
            <ul className="space-y-1 text-xs">{ins.parts.map((p, i) => <li key={p.label} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: ringColors[i] }} />{p.label}: {p.value === null ? 'no data' : `${Math.round(p.value)}`}</li>)}</ul></div></div>
        <div className="card lg:col-span-2"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Recommendations</h2><Pill tone="slate">Rule-based, not AI-written</Pill></div>
          {ins.recs.length === 0 ? <p className="text-sm text-slate-500">Nothing needs attention, or there is not enough data yet.</p> :
            <ul className="space-y-3">{ins.recs.slice(0, 6).map(r => <li key={r.id} className="rounded-lg border border-line p-3"><div className="flex items-center gap-2"><Pill tone={sev[r.severity]}>{r.severity}</Pill><p className="font-semibold">{r.title}</p></div><p className="mt-1 text-sm">{r.detail}</p><p className="mt-1 text-xs text-slate-500">Evidence: {r.evidence}</p></li>)}</ul>}</div>
      </div>
      <div className="card mt-4"><h2 className="mb-2 font-semibold">Recent study activity</h2>{ws.activity.length ? <ul className="space-y-1 text-sm">{[...ws.activity].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map(a => <li key={a.id} className="flex justify-between"><span>{a.label}</span><span className="text-slate-500">{a.date}</span></li>)}</ul> : <p className="text-sm text-slate-500">No activity yet.</p>}</div>
    </div>
  );
}
