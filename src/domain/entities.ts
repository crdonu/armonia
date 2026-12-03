// Entidades del dominio. Solo forma de los datos: ningún dato real vive en el código.

export type Priority = 'alta' | 'media' | 'baja';

/** Si la tarea es una parte de otra más grande (p. ej. poner y tender una lavadora). */
export interface TaskGroup {
  id: string;
  /** Nombre de la tarea principal. */
  name: string;
  index: number; // empieza en 1
  total: number;
}

export interface CheckItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  date: string | null; // AAAA-MM-DD, o null si aún no tiene día
  time: string | null; // HH:MM, o null si aún no tiene hora
  duration: number | null; // minutos
  priority: Priority;
  done: boolean;
  group: TaskGroup | null;
  checklist?: CheckItem[]; // lista opcional con casillas
  event?: boolean; // evento: ocupa su hora pero no se marca como hecho
}

export type ZoneState = 'bien' | 'molestia' | 'dolor';
export type WeightMode = 'total' | 'mano';

export interface Exercise {
  id: string;
  name: string;
  muscle: string;
  sets: number;
  reps: string; // texto libre, p. ej. "10–12"
  rest: string; // texto libre, p. ej. "1:30"
  photoUrl: string;
  videoUrl: string;
  note: string;
  mode: WeightMode;
  startKg?: string; // peso de partida, para rellenar la primera vez
}

export interface RoutineDay {
  id: string;
  name: string;
  exercises: Exercise[];
}

export interface SetEntry {
  kg: string;
  reps: string;
}

export interface ExerciseLog {
  exerciseId: string;
  name: string; // se guarda por si luego se cambia el nombre
  sets: SetEntry[];
  mode: WeightMode;
  zones: Record<string, ZoneState>;
  note: string;
}

export interface Session {
  id: string;
  date: string;
  dayId: string;
  dayName: string;
  start: string; // fecha y hora ISO
  end: string | null; // null = sesión en marcha
  logs: ExerciseLog[];
  general: { zones: Record<string, ZoneState>; note: string } | null;
  manual?: boolean; // apuntado después, sin cronómetro
}

export interface SportData {
  days: RoutineDay[];
  zones: string[];
  weeklyGoal: number;
  sessionMinutes: number;
  sessions: Session[];
}

export interface AppData {
  version: 1;
  tasks: Task[];
  sport: SportData;
}
