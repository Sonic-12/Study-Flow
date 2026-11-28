import { useState } from 'react';
import { useWorkspace } from './hooks/useWorkspace';
import Landing from './pages/Landing';
import AppLayout from './layouts/AppLayout';
import Overview from './features/dashboard/Overview';
import Settings from './features/dashboard/Settings';
import Learning from './features/learning/Learning';
import Materials from './features/learning/Materials';
import Attendance from './features/attendance/Attendance';
import Quizzes from './features/quizzes/Quizzes';
import Planner from './features/planner/Planner';
import Analytics from './features/analytics/Analytics';

export default function App() {
  const ctx = useWorkspace(); const [view, setView] = useState('overview');
  if (!ctx.mode) return <Landing enter={m => { ctx.enter(m); setView('overview'); }} />;
  const pages: Record<string, JSX.Element> = {
    overview: <Overview ctx={ctx} go={setView} />, studio: <Learning ctx={ctx} go={setView} />, materials: <Materials ctx={ctx} />, attendance: <Attendance ctx={ctx} />,
    quizzes: <Quizzes ctx={ctx} go={setView} />, planner: <Planner ctx={ctx} />, analytics: <Analytics ctx={ctx} />, settings: <Settings ctx={ctx} />,
  };
  return <AppLayout ctx={ctx} view={view} go={setView}>{pages[view]}</AppLayout>;
}
