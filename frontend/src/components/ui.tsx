import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export const Empty = ({ icon, title, hint }: { icon: ReactNode; title: string; hint: string }) => (
  <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white px-6 py-10 text-center">
    <div className="mb-3 text-flow">{icon}</div><p className="font-display text-base font-semibold">{title}</p><p className="mt-1 max-w-sm text-sm text-slate-500">{hint}</p>
  </div>
);
export const Spinner = ({ text }: { text: string }) => <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />{text}</p>;
export const Alert = ({ kind, children }: { kind: 'error' | 'ok' | 'info'; children: ReactNode }) => (
  <p role="alert" className={`rounded-lg px-3 py-2 text-sm ${kind === 'error' ? 'bg-rose/10 text-rose' : kind === 'ok' ? 'bg-mint/10 text-mint' : 'bg-flow/10 text-flow'}`}>{children}</p>
);
export const Head = ({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">{title}</h1>{sub && <p className="text-sm text-slate-500">{sub}</p>}</div>{right}</div>
);
export const Pill = ({ children, tone = 'flow' }: { children: ReactNode; tone?: 'flow' | 'rose' | 'amber' | 'mint' | 'slate' }) => {
  const c = { flow: 'bg-flow/10 text-flow', rose: 'bg-rose/10 text-rose', amber: 'bg-amber/10 text-amber', mint: 'bg-mint/10 text-mint', slate: 'bg-slate-100 text-slate-600' }[tone];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c}`}>{children}</span>;
};
export const SELF = <Pill tone="amber">SELF-REPORTED</Pill>;

const COLORS = ['#5B5BF0', '#12A594', '#D98E04', '#8B93B8'];
export function FlowRing({ values, score, size = 200 }: { values: (number | null)[]; score: number | null; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={`Flow score ${score ?? 'not available'}`}>
      {values.map((v, i) => {
        const r = 88 - i * 17, len = 2 * Math.PI * r;
        return <g key={i} transform="rotate(-90 100 100)"><circle cx="100" cy="100" r={r} fill="none" stroke="#E3E6F0" strokeWidth="9" />
          {v !== null && <circle className="ring-arc" style={{ ['--len' as string]: len }} cx="100" cy="100" r={r} fill="none" stroke={COLORS[i]} strokeWidth="9" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - Math.min(100, v) / 100)} />}</g>;
      })}
      <text x="100" y="108" textAnchor="middle" className="fill-ink font-display" fontSize="34" fontWeight="700">{score ?? '--'}</text>
    </svg>
  );
}
export const ringColors = COLORS;
