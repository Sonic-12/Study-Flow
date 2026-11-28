import { useState, type ReactNode } from 'react';
import { BarChart3, CalendarCheck, ChevronsLeft, ChevronsRight, ClipboardCheck, FolderOpen, LayoutDashboard, ListTodo, LogOut, Settings, Sparkles } from 'lucide-react';
import type { Ctx } from '../hooks/useWorkspace';
import { Alert } from '../components/ui';

export const NAV = [
  ['overview', 'Overview', LayoutDashboard], ['studio', 'AI Learning Studio', Sparkles], ['materials', 'My Materials', FolderOpen], ['attendance', 'Attendance', CalendarCheck],
  ['quizzes', 'Smart Quizzes', ClipboardCheck], ['planner', 'Academic Planner', ListTodo], ['analytics', 'Progress Analytics', BarChart3], ['settings', 'Settings', Settings],
] as const;

export default function AppLayout({ ctx, view, go, children }: { ctx: Ctx; view: string; go: (s: string) => void; children: ReactNode }) {
  const [open, setOpen] = useState(() => window.innerWidth >= 768);
  return (
    <div className="flex min-h-screen">
      <aside className={`sticky top-0 flex h-screen shrink-0 flex-col bg-navy text-slate-300 transition-all ${open ? 'w-56' : 'w-14'}`}>
        <div className="flex items-center justify-between p-3"><span className={`flex items-center gap-2 font-display font-bold text-white ${open ? '' : 'hidden'}`}><span className="h-4 w-4 rounded-full border-4 border-flow" />Study Flow</span>
          <button aria-label="Toggle sidebar" className="rounded p-1 hover:bg-white/10" onClick={() => setOpen(o => !o)}>{open ? <ChevronsLeft className="h-4 w-4" /> : <ChevronsRight className="h-4 w-4" />}</button></div>
        <nav className="flex-1 space-y-1 px-2" aria-label="Dashboard">{NAV.map(([id, label, I]) => <button key={id} title={label} aria-current={view === id ? 'page' : undefined} onClick={() => go(id)}
          className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm ${view === id ? 'bg-flow text-white' : 'hover:bg-white/10'}`}><I className="h-4 w-4 shrink-0" />{open && label}</button>)}</nav>
        <button className="m-2 flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm hover:bg-white/10" onClick={ctx.exit}><LogOut className="h-4 w-4" />{open && 'Exit workspace'}</button>
      </aside>
      <div className="min-w-0 flex-1">
        {ctx.mode === 'demo' && <div className="flex flex-wrap items-center justify-between gap-2 bg-amber/15 px-5 py-2 text-sm"><b>DEMO DATA</b><span>Sample records for exploring. Not real student data.</span>
          <span className="flex gap-2"><button className="btn-ghost py-1" onClick={() => confirm('Restore the original demo data?') && ctx.resetDemo()}>Reset</button><button className="btn-primary py-1" onClick={() => { ctx.enter('personal'); go('overview'); }}>Switch to my workspace</button></span></div>}
        {ctx.storageError && <div className="p-4"><Alert kind="error">{ctx.storageError}</Alert></div>}
        <main className="mx-auto max-w-6xl p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
