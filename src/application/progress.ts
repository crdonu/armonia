// Cálculos de Progreso: semana, racha, logros y molestias. Todo sale de las sesiones guardadas.
import type { SportData, ZoneState } from '../domain/entities';
import { addDays, monthKey, shortDate, todayISO, weekStart } from '../domain/dates';
import { historyOf, maxKg, sessionMinutes } from './sport';

/** Sesiones que cuentan: las terminadas. */
function done(s: SportData) {
  return s.sessions.filter((x) => x.end);
}

function countByWeek(s: SportData): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of done(s)) {
    const w = weekStart(x.date);
    m.set(w, (m.get(w) ?? 0) + 1);
  }
  return m;
}

export function sessionsThisWeek(s: SportData, today = todayISO()): number {
  return countByWeek(s).get(weekStart(today)) ?? 0;
}

/** Semanas seguidas cumpliendo el objetivo (cuenta la actual solo si ya se ha cumplido). */
export function streak(s: SportData, today = todayISO()): number {
  const byWeek = countByWeek(s);
  const goal = Math.max(1, s.weeklyGoal);
  let w = weekStart(today);
  if ((byWeek.get(w) ?? 0) < goal) w = addDays(w, -7);
  let n = 0;
  while ((byWeek.get(w) ?? 0) >= goal) {
    n++;
    w = addDays(w, -7);
  }
  return n;
}

/** Las últimas 8 semanas (de la más antigua a la actual): true si se cumplió el objetivo. */
export function lastWeeks(s: SportData, today = todayISO()): boolean[] {
  const byWeek = countByWeek(s);
  const goal = Math.max(1, s.weeklyGoal);
  const current = weekStart(today);
  return Array.from({ length: 8 }, (_, i) => (byWeek.get(addDays(current, -7 * (7 - i))) ?? 0) >= goal);
}

export function sessionsThisMonth(s: SportData, today = todayISO()): number {
  return done(s).filter((x) => monthKey(x.date) === monthKey(today)).length;
}

export function averageMinutes(s: SportData): number | null {
  const mins = done(s).map(sessionMinutes).filter((m): m is number => m !== null && m > 0);
  if (!mins.length) return null;
  return Math.round(mins.reduce((a, b) => a + b, 0) / mins.length);
}

export interface Achievement {
  title: string;
  detail: string;
  got: boolean;
}

export function achievements(s: SportData, today = todayISO()): Achievement[] {
  const byWeek = countByWeek(s);
  const goal = Math.max(1, s.weeklyGoal);
  const weeks = [...byWeek.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const firstFull = weeks.find(([, n]) => n >= goal);

  // racha más larga de la historia
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const [w, n] of weeks) {
    if (n >= goal) {
      run = prev && addDays(prev, 7) === w ? run + 1 : 1;
      prev = w;
      best = Math.max(best, run);
    } else {
      run = 0;
      prev = null;
    }
  }

  const byMonth = new Map<string, number>();
  for (const x of done(s)) byMonth.set(monthKey(x.date), (byMonth.get(monthKey(x.date)) ?? 0) + 1);
  const monthGot = [...byMonth.values()].some((n) => n >= 12);

  // ejercicios en los que este mes se ha levantado más que nunca antes
  const month = monthKey(today);
  const ids = new Set(s.sessions.flatMap((x) => x.logs.map((l) => l.exerciseId)));
  let up = 0;
  for (const id of ids) {
    const h = historyOf(s, id);
    const thisMonth = h.filter((e) => monthKey(e.date) === month).map((e) => maxKg(e.log));
    const before = h.filter((e) => monthKey(e.date) < month).map((e) => maxKg(e.log));
    if (thisMonth.length && before.length && Math.max(...thisMonth) > Math.max(...before)) up++;
  }

  return [
    { title: 'Primera semana completa', detail: firstFull ? `Conseguido el ${shortDate(firstFull[0])}` : 'Cumple tu objetivo una semana', got: !!firstFull },
    { title: '4 semanas seguidas', detail: best >= 4 ? 'Conseguido' : `Tu mejor racha: ${best}`, got: best >= 4 },
    { title: '12 sesiones en un mes', detail: monthGot ? 'Conseguido' : `Este mes llevas ${sessionsThisMonth(s, today)}`, got: monthGot },
    { title: 'Más peso en 3 ejercicios', detail: up >= 3 ? 'Este mes' : `Este mes: ${up} de 3`, got: up >= 3 },
  ];
}

const RANK: Record<ZoneState, number> = { bien: 0, molestia: 1, dolor: 2 };

/** Por cada zona, lo peor de cada una de las últimas 8 semanas (null si no se apuntó nada). */
export function painWeeks(s: SportData, today = todayISO()): { zone: string; weeks: (ZoneState | null)[] }[] {
  const current = weekStart(today);
  const starts = Array.from({ length: 8 }, (_, i) => addDays(current, -7 * (7 - i)));
  return s.zones.map((zone) => ({
    zone,
    weeks: starts.map((w) => {
      let worst: ZoneState | null = null;
      for (const x of s.sessions) {
        if (weekStart(x.date) !== w) continue;
        const states = [...x.logs.map((l) => l.zones[zone]), x.general?.zones[zone]].filter(Boolean) as ZoneState[];
        for (const st of states) if (!worst || RANK[st] > RANK[worst]) worst = st;
      }
      return worst;
    }),
  }));
}

export function painWeekLabels(today = todayISO()): string[] {
  const current = weekStart(today);
  return Array.from({ length: 8 }, (_, i) => (i === 7 ? 'hoy' : i % 2 === 0 ? shortDate(addDays(current, -7 * (7 - i))) : ''));
}
