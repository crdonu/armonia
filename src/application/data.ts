// Datos iniciales (vacíos), identificadores y comprobación de los datos guardados.
import type { AppData } from '../domain/entities';

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** La app empieza vacía: todo lo personal se escribe dentro de la app, nunca en el código. */
export function emptyData(): AppData {
  return {
    version: 1,
    tasks: [],
    sport: { days: [], zones: [], weeklyGoal: 3, sessionMinutes: 60, sessions: [] },
    budget: { months: {} },
  };
}

export function isAppData(x: unknown): x is AppData {
  if (!x || typeof x !== 'object') return false;
  const d = x as Partial<AppData>;
  return Array.isArray(d.tasks) && !!d.sport && typeof d.sport === 'object' && Array.isArray(d.sport.days) && Array.isArray(d.sport.sessions);
}

/** Completa campos que falten en datos guardados con versiones anteriores. */
export function normalize(d: AppData): AppData {
  const base = emptyData();
  return { ...base, ...d, sport: { ...base.sport, ...d.sport }, budget: { ...base.budget, ...d.budget } };
}
