import React from 'react'; void React;
import assert from 'node:assert/strict';
import { renderToString } from 'react-dom/server';
(globalThis as any).window = { innerWidth: 1280 };
import Landing from '../pages/Landing';
import AppLayout from '../layouts/AppLayout';
import Overview from '../features/dashboard/Overview';
import Settings from '../features/dashboard/Settings';
import Learning from '../features/learning/Learning';
import Materials from '../features/learning/Materials';
import Attendance from '../features/attendance/Attendance';
import Quizzes from '../features/quizzes/Quizzes';
import Planner from '../features/planner/Planner';
import Analytics from '../features/analytics/Analytics';
import { demoData } from '../services/demo';
import { emptyWs } from '../services/storage';
import { prepareMaterial } from '../services/study';
import { SAMPLE_NAME, SAMPLE_TEXT } from '../services/sample';
import type { Ctx } from '../hooks/useWorkspace';

const noop = () => {};
const mk = (mode: 'demo' | 'personal', ws: any): Ctx => ({ mode, ws, enter: noop, exit: noop, update: noop, replace: noop, resetDemo: noop, storageError: null });
const withMat = { ...demoData(), materials: [await prepareMaterial(SAMPLE_NAME, SAMPLE_TEXT, 'd3')] };
const cases: [string, any][] = [['demo', demoData()], ['personal-empty', emptyWs()], ['demo-with-material', withMat]];
assert.ok(renderToString(<Landing enter={noop} />).includes('Finally in Sync'));
let n = 0;
for (const [label, ws] of cases) {
  const ctx = mk(label.startsWith('demo') ? 'demo' : 'personal', ws);
  const views = { Overview: <Overview ctx={ctx} go={noop} />, Settings: <Settings ctx={ctx} />, Learning: <Learning ctx={ctx} go={noop} />, Materials: <Materials ctx={ctx} />, Attendance: <Attendance ctx={ctx} />, Quizzes: <Quizzes ctx={ctx} go={noop} />, Planner: <Planner ctx={ctx} />, Analytics: <Analytics ctx={ctx} /> };
  for (const [name, el] of Object.entries(views)) {
    const html = renderToString(<AppLayout ctx={ctx} view="overview" go={noop}>{el}</AppLayout>);
    assert.ok(html.length > 500, `${label}/${name} rendered empty`); n++;
    if (label === 'demo') assert.ok(html.includes('DEMO DATA'), 'demo banner missing');
    if (label === 'personal-empty') assert.ok(!html.includes('DEMO DATA'), 'demo banner leaked into personal workspace');
  }
}
console.log(`render tests passed (${n} views)`);
