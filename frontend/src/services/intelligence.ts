import type { Workspace } from '../types';
import { stat, classesNeeded } from '../utils/attendance';
import { daysUntil, today } from '../utils/dates';

export interface Rec { id: string; severity: 'high' | 'medium' | 'low'; title: string; detail: string; evidence: string }
export interface Weak { concept: string; wrong: number; total: number }
export interface Insight {
  flow: number | null; parts: { label: string; value: number | null; weight: number }[];
  recs: Rec[]; weak: Weak[]; overallAttendance: number | null; quizAvg: number | null;
}
const acc = (a: Workspace['attempts']) => { const all = a.flatMap(x => x.answers); return all.length ? (all.filter(x => x.correct).length / all.length) * 100 : null; };

export function weakConcepts(attempts: Workspace['attempts']): Weak[] {
  const m = new Map<string, Weak>();
  attempts.flatMap(a => a.answers).forEach(x => { const k = x.concept.toLowerCase(); const w = m.get(k) ?? { concept: x.concept, wrong: 0, total: 0 }; w.total++; if (!x.correct) w.wrong++; m.set(k, w); });
  return [...m.values()].filter(w => w.wrong >= 2 || (w.total >= 2 && w.wrong / w.total >= 0.5)).sort((a, b) => b.wrong - a.wrong);
}

export function analyse(ws: Workspace): Insight {
  const recs: Rec[] = [];
  const subs = ws.subjects.map(s => ({ s, ...stat(ws.records.filter(r => r.subjectId === s.id)) }));
  const withData = subs.filter(x => x.pct !== null);
  const aPart = withData.length ? withData.reduce((a, x) => a + Math.min(100, (x.pct! / x.s.target) * 100), 0) / withData.length : null;
  const att = ws.records.length ? (ws.records.filter(r => r.status === 'attended').length / ws.records.length) * 100 : null;
  const recent = [...ws.attempts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const qPart = acc(recent);
  const due = ws.tasks.filter(t => t.done || daysUntil(t.due) < 0);
  const tPart = due.length ? (due.filter(t => t.done).length / due.length) * 100 : null;
  const days = new Set(ws.activity.filter(a => daysUntil(a.date) >= -6).map(a => a.date)).size;
  const cPart = ws.activity.length ? Math.min(1, days / 5) * 100 : null;
  const parts = [{ label: 'Attendance vs targets', value: aPart, weight: 40 }, { label: 'Recent quiz accuracy', value: qPart, weight: 30 }, { label: 'Task completion', value: tPart, weight: 20 }, { label: 'Study consistency', value: cPart, weight: 10 }];
  const live = parts.filter(p => p.value !== null);
  const flow = live.length ? Math.round(live.reduce((a, p) => a + p.value! * p.weight, 0) / live.reduce((a, p) => a + p.weight, 0)) : null;

  subs.forEach(({ s, attended, total, pct }) => {
    if (pct === null || pct >= s.target) return;
    const n = classesNeeded(attended, total, s.target);
    recs.push({ id: 'att' + s.id, severity: s.target - pct > 10 ? 'high' : 'medium', title: `${s.name} attendance is below target`,
      detail: n === null ? 'The target cannot be reached with future classes alone.' : `Attend the next ${n} classes in a row to reach ${s.target}%.`,
      evidence: `${attended} of ${total} classes attended (${pct.toFixed(1)}%), target ${s.target}%. Self-reported.` });
  });
  weakConcepts(ws.attempts).slice(0, 4).forEach(w => recs.push({ id: 'wk' + w.concept, severity: w.wrong >= 3 ? 'high' : 'medium', title: `Revise "${w.concept}"`,
    detail: 'You keep missing this topic. Re-read the notes and retake a quiz on it.', evidence: `${w.wrong} wrong out of ${w.total} answers across your attempts.` }));
  ws.tasks.filter(t => !t.done).forEach(t => {
    const d = daysUntil(t.due); const sub = ws.subjects.find(s => s.id === t.subjectId);
    if (d < 0) recs.push({ id: 'od' + t.id, severity: 'high', title: `Overdue: ${t.title}`, detail: 'Finish it or move the due date.', evidence: `Due ${t.due}, ${-d} day(s) ago.` });
    else if (t.kind === 'exam' && d <= 14) {
      const at = ws.attempts.filter(a => a.subjectId === t.subjectId); const ww = weakConcepts(at).map(w => w.concept);
      recs.push({ id: 'ex' + t.id, severity: d <= 7 ? 'high' : 'medium', title: `${t.title} in ${d} day(s)`,
        detail: at.length ? (ww.length ? `Prioritise: ${ww.join(', ')}.` : 'No repeated weak topics found in your quizzes so far.') : `No quiz attempts for ${sub?.name ?? 'this subject'} yet. Generate a quiz from its material to find gaps.`,
        evidence: at.length ? `Subject quiz accuracy ${acc(at)!.toFixed(0)}% over ${at.length} attempt(s).` : 'No quiz records.' });
    } else if (d <= 3) recs.push({ id: 'dl' + t.id, severity: d <= 1 ? 'high' : 'low', title: `${t.title} due ${d === 0 ? 'today' : `in ${d} day(s)`}`, detail: 'Plan time for it before the deadline.', evidence: `Due ${t.due}, priority ${t.priority}.` });
  });
  if (ws.activity.length && daysUntil([...ws.activity].sort((a, b) => b.date.localeCompare(a.date))[0].date) < -5)
    recs.push({ id: 'idle', severity: 'low', title: 'No study activity for 6+ days', detail: 'A short session today restarts your streak.', evidence: `Last activity on ${[...ws.activity].sort((a, b) => b.date.localeCompare(a.date))[0].date}.` });
  const order = { high: 0, medium: 1, low: 2 };
  recs.sort((a, b) => order[a.severity] - order[b.severity]);
  return { flow, parts, recs, weak: weakConcepts(ws.attempts), overallAttendance: att, quizAvg: acc(ws.attempts) };
}
export { today };
