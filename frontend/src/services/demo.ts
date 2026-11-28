import type { Workspace, Answer } from '../types';
import { addDays, uid } from '../utils/dates';

const subjects = [
  { id: 'd1', name: 'Data Structures', target: 75 },
  { id: 'd2', name: 'Database Systems', target: 75 },
  { id: 'd3', name: 'Operating Systems', target: 80 },
  { id: 'd4', name: 'Engineering Mathematics', target: 75 },
];
const rate = [0.9, 0.8, 0.62, 0.72];

export function demoData(): Workspace {
  const records: Workspace['records'] = [];
  subjects.forEach((s, si) => {
    for (let d = 1; d <= 36; d++) {
      const date = addDays(-d);
      const wd = new Date(date + 'T00:00:00').getDay();
      if (wd === 0 || wd === 6 || (d + si) % 3 !== 0) continue;
      records.push({ id: uid(), subjectId: s.id, date, slot: 1, status: ((d * 7 + si * 5) % 10) / 10 < rate[si] ? 'attended' : 'missed' });
    }
  });
  const ans = (concept: string, correct: boolean): Answer => ({ concept, question: `Demo question on ${concept}`, correct });
  const attempts = [
    { subjectId: 'd3', title: 'Operating Systems: demo quiz', date: addDays(-9), answers: [ans('Deadlock', false), ans('Paging', true), ans('Scheduling', true), ans('Deadlock', false), ans('Semaphore', false)] },
    { subjectId: 'd3', title: 'Operating Systems: demo quiz', date: addDays(-4), answers: [ans('Deadlock', false), ans('Paging', true), ans('Scheduling', true), ans('Semaphore', true), ans('Thrashing', false)] },
    { subjectId: 'd2', title: 'Database Systems: demo quiz', date: addDays(-6), answers: [ans('Normalization', true), ans('Indexing', false), ans('Transaction', true), ans('Normalization', true)] },
    { subjectId: 'd1', title: 'Data Structures: demo quiz', date: addDays(-2), answers: [ans('Hashing', true), ans('Heap', true), ans('Graph', true), ans('Hashing', false)] },
  ].map(a => ({ ...a, id: uid(), materialId: null }));
  const t = (title: string, kind: 'assignment' | 'exam' | 'study' | 'revision', due: number, priority: 'low' | 'medium' | 'high', subjectId: string, done = false) =>
    ({ id: uid(), title, kind, due: addDays(due), priority, done, subjectId });
  return {
    subjects, records, materials: [], cards: [], attempts,
    tasks: [
      t('OS midterm', 'exam', 6, 'high', 'd3'), t('DBMS lab record', 'assignment', 2, 'medium', 'd2'),
      t('Graph traversal worksheet', 'assignment', -1, 'medium', 'd1'), t('Revise deadlock chapter', 'revision', 3, 'high', 'd3'),
      t('Maths unit test', 'exam', 15, 'medium', 'd4'), t('Indexing practice set', 'study', 1, 'low', 'd2', true),
    ],
    activity: [
      { id: uid(), date: addDays(-1), label: 'Reviewed OS notes' }, { id: uid(), date: addDays(-2), label: 'Completed Data Structures quiz' },
      { id: uid(), date: addDays(-4), label: 'Completed Operating Systems quiz' }, { id: uid(), date: addDays(-6), label: 'Completed Database Systems quiz' },
    ],
  };
}
