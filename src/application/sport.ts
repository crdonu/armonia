// Casos de uso de Deporte: la rutina, las sesiones y lo que se apunta en cada ejercicio.
import type { AppData, Exercise, ExerciseLog, RoutineDay, Session, SportData, ZoneState } from '../domain/entities';
import { todayISO } from '../domain/dates';
import { newId } from './data';

const withSport = (d: AppData, f: (s: SportData) => SportData): AppData => ({ ...d, sport: f(d.sport) });
const mapDay = (s: SportData, dayId: string, f: (day: RoutineDay) => RoutineDay): SportData => ({
  ...s,
  days: s.days.map((day) => (day.id === dayId ? f(day) : day)),
});

// ---------- Rutina ----------

export function addDay() {
  return (d: AppData) => withSport(d, (s) => ({ ...s, days: [...s.days, { id: newId(), name: `Día ${s.days.length + 1}`, exercises: [] }] }));
}

export function renameDay(dayId: string, name: string) {
  return (d: AppData) => withSport(d, (s) => mapDay(s, dayId, (day) => ({ ...day, name })));
}

export function deleteDay(dayId: string) {
  return (d: AppData) => withSport(d, (s) => ({ ...s, days: s.days.filter((day) => day.id !== dayId) }));
}

export function emptyExercise(): Exercise {
  return { id: newId(), name: '', muscle: '', sets: 3, reps: '10–12', rest: '1:30', photoUrl: '', videoUrl: '', note: '', mode: 'total' };
}

/** Añade o reemplaza un ejercicio del día. */
export function saveExercise(dayId: string, ex: Exercise) {
  return (d: AppData) => withSport(d, (s) => mapDay(s, dayId, (day) => {
    const exists = day.exercises.some((e) => e.id === ex.id);
    return { ...day, exercises: exists ? day.exercises.map((e) => (e.id === ex.id ? ex : e)) : [...day.exercises, ex] };
  }));
}

export function updateExerciseField(dayId: string, exId: string, patch: Partial<Exercise>) {
  return (d: AppData) => withSport(d, (s) => mapDay(s, dayId, (day) => ({
    ...day,
    exercises: day.exercises.map((e) => (e.id === exId ? { ...e, ...patch } : e)),
  })));
}

export function deleteExercise(dayId: string, exId: string) {
  return (d: AppData) => withSport(d, (s) => mapDay(s, dayId, (day) => ({ ...day, exercises: day.exercises.filter((e) => e.id !== exId) })));
}

export function moveExercise(dayId: string, exId: string, delta: -1 | 1) {
  return (d: AppData) => withSport(d, (s) => mapDay(s, dayId, (day) => {
    const list = [...day.exercises];
    const i = list.findIndex((e) => e.id === exId);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return day;
    [list[i], list[j]] = [list[j], list[i]];
    return { ...day, exercises: list };
  }));
}

export function setZones(zones: string[]) {
  return (d: AppData) => withSport(d, (s) => ({ ...s, zones }));
}

export function setGoals(weeklyGoal: number, sessionMinutes: number) {
  return (d: AppData) => withSport(d, (s) => ({ ...s, weeklyGoal, sessionMinutes }));
}

// ---------- Sesiones ----------

export function activeSession(s: SportData): Session | null {
  return s.sessions.find((x) => x.end === null) ?? null;
}

/** El día que toca: el siguiente al de la última sesión. */
export function suggestedDayId(s: SportData): string | null {
  if (!s.days.length) return null;
  const active = activeSession(s);
  if (active && s.days.some((d) => d.id === active.dayId)) return active.dayId;
  const last = [...s.sessions].filter((x) => x.end).sort((a, b) => b.start.localeCompare(a.start))[0];
  if (!last) return s.days[0].id;
  const i = s.days.findIndex((d) => d.id === last.dayId);
  return s.days[(i + 1) % s.days.length].id;
}

export function startSession(dayId: string) {
  return (d: AppData) => withSport(d, (s) => {
    if (activeSession(s)) return s;
    const day = s.days.find((x) => x.id === dayId);
    if (!day) return s;
    const session: Session = { id: newId(), date: todayISO(), dayId, dayName: day.name, start: new Date().toISOString(), end: null, logs: [], general: null };
    return { ...s, sessions: [...s.sessions, session] };
  });
}

/** Termina la sesión en marcha. Si no se apuntó nada, se descarta. */
export function finishSession() {
  return (d: AppData) => withSport(d, (s) => {
    const a = activeSession(s);
    if (!a) return s;
    if (!a.logs.length && !a.general && !a.notes?.trim()) return { ...s, sessions: s.sessions.filter((x) => x.id !== a.id) };
    return { ...s, sessions: s.sessions.map((x) => (x.id === a.id ? { ...x, end: new Date().toISOString() } : x)) };
  });
}

/** Guarda lo apuntado en un ejercicio. Si no había sesión en marcha, la empieza. */
export function saveLog(dayId: string, log: ExerciseLog) {
  return (d: AppData) => {
    const started = activeSession(d.sport) ? d : startSession(dayId)(d);
    return withSport(started, (s) => {
      const a = activeSession(s)!;
      const logs = a.logs.some((l) => l.exerciseId === log.exerciseId)
        ? a.logs.map((l) => (l.exerciseId === log.exerciseId ? log : l))
        : [...a.logs, log];
      return { ...s, sessions: s.sessions.map((x) => (x.id === a.id ? { ...x, logs } : x)) };
    });
  };
}

export function saveGeneral(dayId: string, zones: Record<string, ZoneState>, note: string) {
  return (d: AppData) => {
    const started = activeSession(d.sport) ? d : startSession(dayId)(d);
    return withSport(started, (s) => {
      const a = activeSession(s)!;
      return { ...s, sessions: s.sessions.map((x) => (x.id === a.id ? { ...x, general: { zones, note } } : x)) };
    });
  };
}

// ---------- Entrenos apuntados después ----------

/** Crea un entreno ya terminado en un día pasado (por si se olvidó apuntarlo). */
export function addPastSession(id: string, date: string, dayId: string, minutes: number) {
  return (d: AppData) => withSport(d, (s) => {
    const day = s.days.find((x) => x.id === dayId);
    if (!day) return s;
    const start = new Date(`${date}T12:00:00`);
    const end = new Date(start.getTime() + Math.max(1, minutes) * 60000);
    const session: Session = { id, date, dayId, dayName: day.name, start: start.toISOString(), end: end.toISOString(), logs: [], general: null, manual: true };
    return { ...s, sessions: [...s.sessions, session] };
  });
}

const mapSession = (s: SportData, id: string, f: (x: Session) => Session): SportData => ({
  ...s,
  sessions: s.sessions.map((x) => (x.id === id ? f(x) : x)),
});

export function saveLogTo(sessionId: string, log: ExerciseLog) {
  return (d: AppData) => withSport(d, (s) => mapSession(s, sessionId, (x) => ({
    ...x,
    logs: x.logs.some((l) => l.exerciseId === log.exerciseId) ? x.logs.map((l) => (l.exerciseId === log.exerciseId ? log : l)) : [...x.logs, log],
  })));
}

export function saveGeneralTo(sessionId: string, zones: Record<string, ZoneState>, note: string) {
  return (d: AppData) => withSport(d, (s) => mapSession(s, sessionId, (x) => ({ ...x, general: { zones, note } })));
}

export function setSessionMinutes(sessionId: string, minutes: number) {
  return (d: AppData) => withSport(d, (s) => mapSession(s, sessionId, (x) => ({ ...x, end: new Date(Date.parse(x.start) + Math.max(1, minutes) * 60000).toISOString() })));
}

export function deleteSession(sessionId: string) {
  return (d: AppData) => withSport(d, (s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== sessionId) }));
}

/** Lo apuntado en un ejercicio en las sesiones anteriores, de la más reciente a la más antigua. */
export function historyOf(s: SportData, exerciseId: string, excludeSessionId?: string): { date: string; log: ExerciseLog }[] {
  return [...s.sessions]
    .filter((x) => x.id !== excludeSessionId)
    .sort((a, b) => b.start.localeCompare(a.start))
    .flatMap((x) => x.logs.filter((l) => l.exerciseId === exerciseId && !l.substitute).map((log) => ({ date: x.date, log })));
}

export function maxKg(log: ExerciseLog): number {
  return Math.max(0, ...log.sets.map((st) => parseFloat(st.kg.replace(',', '.')) || 0));
}

export function formatKg(n: number): string {
  return `${String(n).replace('.', ',')} kg`;
}

export function sessionMinutes(x: Session): number | null {
  if (!x.end) return null;
  return Math.round((Date.parse(x.end) - Date.parse(x.start)) / 60000);
}

/** Lo apuntado otras veces con un ejercicio hecho "en lugar de" otro, buscando por su nombre. */
export function substituteHistory(s: SportData, name: string, excludeSessionId?: string): { date: string; log: ExerciseLog }[] {
  const key = name.trim().toLowerCase();
  if (!key) return [];
  return [...s.sessions]
    .filter((x) => x.id !== excludeSessionId)
    .sort((a, b) => b.start.localeCompare(a.start))
    .flatMap((x) => x.logs.filter((l) => l.substitute?.trim().toLowerCase() === key).map((log) => ({ date: x.date, log })));
}

/** Notas generales del entreno de hoy. Si no había sesión en marcha, la empieza. */
export function saveNotes(dayId: string, notes: string) {
  return (d: AppData) => {
    const started = activeSession(d.sport) ? d : startSession(dayId)(d);
    return withSport(started, (s) => {
      const a = activeSession(s)!;
      return { ...s, sessions: s.sessions.map((x) => (x.id === a.id ? { ...x, notes } : x)) };
    });
  };
}

export function saveNotesTo(sessionId: string, notes: string) {
  return (d: AppData) => withSport(d, (s) => mapSession(s, sessionId, (x) => ({ ...x, notes })));
}
