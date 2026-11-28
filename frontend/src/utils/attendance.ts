import type { ClassRecord } from '../types';
export interface Stat { attended: number; total: number; pct: number | null }
export const stat = (recs: ClassRecord[]): Stat => {
  const attended = recs.filter(r => r.status === 'attended').length;
  const total = recs.length;
  return { attended, total, pct: total ? (attended / total) * 100 : null };
};
/** Consecutive classes to attend to reach target (0 if already met, null if impossible). */
export function classesNeeded(attended: number, total: number, target: number): number | null {
  if (total === 0 || attended * 100 >= target * total) return 0;
  if (target >= 100) return null;
  return Math.ceil((target * total - 100 * attended) / (100 - target));
}
/** Classes that can be missed while staying at or above target. */
export function bunkBudget(attended: number, total: number, target: number): number {
  if (target <= 0 || total === 0) return 0;
  return Math.max(0, Math.floor((100 * attended - target * total) / target));
}
