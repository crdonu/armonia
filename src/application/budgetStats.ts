// Análisis del presupuesto: media de gasto, mes a mes y sobre por sobre.
import type { AppData } from '../domain/entities';
import { monthOf, shiftMonth, spentOf, totals } from './budget';

const round = (n: number) => Math.round(n * 100) / 100;
const hasData = (d: AppData, month: string) => monthOf(d, month).envelopes.length > 0;

/** Los 3 meses anteriores al actual (completos) que tienen sobres. */
export function lastQuarter(d: AppData, current: string): string[] {
  return [1, 2, 3].map((i) => shiftMonth(current, -i)).filter((m) => hasData(d, m));
}

/** Gasto medio al mes en los últimos 3 meses completos (null si no hay datos aún). */
export function averageSpent(d: AppData, current: string): { average: number; months: number } | null {
  const months = lastQuarter(d, current);
  if (!months.length) return null;
  const sum = months.reduce((s, m) => s + totals(monthOf(d, m)).spent, 0);
  return { average: round(sum / months.length), months: months.length };
}

export interface MonthBar {
  month: string; // AAAA-MM
  spent: number;
  planned: number;
  hasData: boolean;
}

/** Los últimos 6 meses hasta el actual; empieza en el primero que tiene sobres. */
export function monthBars(d: AppData, current: string, count = 6): MonthBar[] {
  const all = Array.from({ length: count }, (_, i) => shiftMonth(current, i - count + 1)).map((month) => {
    const t = totals(monthOf(d, month));
    return { month, spent: t.spent, planned: t.planned, hasData: hasData(d, month) };
  });
  const first = all.findIndex((b) => b.hasData);
  return first < 0 ? [] : all.slice(first);
}

export interface EnvelopeStat {
  name: string;
  emoji?: string;
  average: number; // gasto medio al mes
  planned: number; // lo que tiene asignado ahora
  months: number; // meses con datos
  overMonths: number; // meses en que se pasó
}

/** Cada sobre (por su nombre) en los últimos 3 meses completos. */
export function envelopeStats(d: AppData, current: string): EnvelopeStat[] {
  const months = lastQuarter(d, current);
  const byName = new Map<string, EnvelopeStat & { total: number }>();
  for (const m of months) {
    for (const e of monthOf(d, m).envelopes) {
      const key = e.name.trim().toLowerCase();
      const spent = spentOf(e);
      const s = byName.get(key) ?? { name: e.name, emoji: e.emoji, average: 0, planned: e.planned, months: 0, overMonths: 0, total: 0 };
      s.total += spent;
      s.months += 1;
      if (spent > e.planned) s.overMonths += 1;
      byName.set(key, s);
    }
  }
  // Lo asignado ahora: el del mes actual si existe ese sobre; si no, el del mes más reciente.
  const now = monthOf(d, current).envelopes;
  return [...byName.entries()].map(([key, s]) => {
    const live = now.find((e) => e.name.trim().toLowerCase() === key);
    const { total, ...rest } = s;
    return { ...rest, emoji: live?.emoji ?? s.emoji, planned: live?.planned ?? s.planned, average: round(total / s.months) };
  });
}
