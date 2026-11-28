import { ArrowRight, BookOpenCheck, CalendarCheck, ClipboardCheck, Layers, LineChart, NotebookPen, Upload, Activity, Lightbulb } from 'lucide-react';
import type { Mode } from '../types';
import { FlowRing, ringColors } from '../components/ui';

const features = [
  [NotebookPen, 'Smart Notes', 'Upload a PDF or PPTX and get sectioned notes with key concepts pulled from the real text.'],
  [BookOpenCheck, 'Study Assistant', 'Ask questions and get answers quoted from your material, with the source. If it is not there, it says so.'],
  [Layers, 'Flashcards', 'Cards built from definitions and key terms in your files, with review tracking.'],
  [ClipboardCheck, 'Adaptive Quizzes', 'Multiple-choice questions from your content. Wrong answers feed your weak-topic list.'],
  [CalendarCheck, 'Self Attendance', 'Log classes, set your own target, and see exactly how many to attend or skip.'],
  [LineChart, 'Academic Intelligence', 'Rules over your attendance, quizzes and deadlines produce recommendations with the evidence shown.'],
] as const;

export default function Landing({ enter }: { enter: (m: Mode) => void }) {
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b border-line bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3" aria-label="Main">
          <a href="#top" className="flex items-center gap-2 font-display text-lg font-bold"><span className="h-5 w-5 rounded-full border-4 border-flow" />Study Flow</a>
          <div className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"><a href="#features">Features</a><a href="#how">How It Works</a><a href="#about">About</a></div>
          <div className="flex gap-2"><button className="btn-ghost" onClick={() => enter('personal')}>My Workspace</button><button className="btn-primary" onClick={() => enter('personal')}>Get Started</button></div>
        </nav>
      </header>
      <main id="top">
        <section className="bg-navy text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
            <div>
              <h1 className="text-4xl font-bold leading-tight md:text-6xl">Your Academic Life. Finally in Sync.</h1>
              <p className="mt-5 max-w-md text-lg text-slate-300">One intelligent companion for your learning, attendance and academic progress.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button className="btn-primary px-5 py-3" onClick={() => enter('personal')}>Get Started <ArrowRight className="h-4 w-4" /></button>
                <button className="btn border border-white/30 px-5 py-3 text-white hover:bg-white/10" onClick={() => enter('demo')}>Explore Demo</button>
              </div>
              <p className="mt-4 text-sm text-slate-400">No account needed. Your data stays in this browser.</p>
            </div>
            <div className="rounded-2xl bg-white p-6 text-ink">
              <div className="flex items-center gap-6"><FlowRing size={170} score={78} values={[88, 70, 80, 60]} />
                <ul className="space-y-2 text-sm">{['Attendance vs targets', 'Quiz accuracy', 'Task completion', 'Consistency'].map((l, i) => <li key={l} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: ringColors[i] }} />{l}</li>)}</ul></div>
              <p className="mt-4 border-t border-line pt-3 text-xs text-slate-500">Illustrative preview of the Flow Score. Your own score is computed from your records.</p>
            </div>
          </div>
        </section>
        <section id="features" className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-bold">Everything a semester asks of you, connected</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(([I, t, d]) => <div key={t} className="card"><I className="mb-3 h-6 w-6 text-flow" /><h3 className="text-lg font-semibold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>)}</div>
        </section>
        <section id="how" className="bg-paper py-20"><div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-bold">How it works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">{[[Upload, 'Upload your learning material', 'Add PDFs or PPTX slides. Text is extracted on your device.'], [Activity, 'Track your academic activities', 'Log classes, quizzes, assignments and exams.'], [Lightbulb, 'Receive personalized recommendations', 'The Intelligence Engine shows what to do next and why.']].map(([I, t, d], i) => { const Icon = I as typeof Upload; return <li key={i} className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-flow text-white"><Icon className="h-5 w-5" /></span><div><h3 className="font-semibold">{t as string}</h3><p className="text-sm text-slate-600">{d as string}</p></div></li>; })}</ol>
        </div></section>
        <section id="about" className="mx-auto max-w-3xl px-5 py-20 text-center">
          <h2 className="text-3xl font-bold">Built to explain, not just to count</h2>
          <p className="mt-4 text-slate-600">Study Flow does not use a language model. Notes, quizzes and recommendations come from transparent rules over your own text and records, and every recommendation shows its evidence. Attendance is self-reported and is not official college data.</p>
          <button className="btn-primary mt-8 px-6 py-3" onClick={() => enter('personal')}>Start your workspace</button>
        </section>
      </main>
      <footer className="border-t border-line py-8 text-center text-sm text-slate-500">Study Flow. Local-first student companion. Data is stored only in your browser.</footer>
    </div>
  );
}
