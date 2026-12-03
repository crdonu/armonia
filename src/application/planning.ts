// Casos de uso de Planificación. Cada función recibe los datos y devuelve los datos nuevos.
import type { AppData, CheckItem, Priority, Task } from '../domain/entities';
import { minutesOf } from '../domain/dates';
import { newId } from './data';

export interface TaskPartInput {
  title: string;
  date: string | null; // null = sin día todavía
  time: string | null;
  duration: number | null;
}

export interface NewTaskInput extends TaskPartInput {
  priority: Priority;
  /** Partes extra, cada una con su día y hora. */
  parts: TaskPartInput[];
  /** Lista con casillas (solo en la tarea principal). */
  checklist?: CheckItem[];
  /** Evento en vez de tarea: no se marca como hecho. */
  event?: boolean;
}

export function addTask(input: NewTaskInput) {
  return (d: AppData): AppData => {
    const all = [input as TaskPartInput, ...input.parts].filter((p) => p.title.trim());
    const total = all.length;
    const groupId = newId();
    const name = input.title.trim();
    const tasks: Task[] = all.map((p, i) => ({
      id: newId(),
      title: p.title.trim(),
      date: p.date,
      time: p.time,
      duration: p.duration,
      priority: input.priority,
      done: false,
      group: total > 1 ? { id: groupId, name, index: i + 1, total } : null,
      ...(i === 0 && input.checklist?.length ? { checklist: input.checklist } : {}),
      ...(input.event ? { event: true } : {}),
    }));
    return { ...d, tasks: [...d.tasks, ...tasks] };
  };
}

export function updateTask(id: string, patch: Partial<Omit<Task, 'id' | 'group'>>) {
  return (d: AppData): AppData => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
}

export function toggleDone(id: string) {
  return (d: AppData): AppData => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) });
}

/** Borra una tarea. Si era parte de un grupo, renumera las partes que quedan. */
export function deleteTask(id: string) {
  return (d: AppData): AppData => {
    const gone = d.tasks.find((t) => t.id === id);
    let tasks = d.tasks.filter((t) => t.id !== id);
    if (gone?.group) {
      const gid = gone.group.id;
      const rest = tasks.filter((t) => t.group?.id === gid).sort((a, b) => a.group!.index - b.group!.index);
      const total = rest.length;
      const renum = new Map(rest.map((t, i) => [t.id, i + 1]));
      tasks = tasks.map((t) => {
        if (t.group?.id !== gid) return t;
        return { ...t, group: total > 1 ? { ...t.group, index: renum.get(t.id)!, total } : null };
      });
    }
    return { ...d, tasks };
  };
}

export type Moment = 'sinHora' | 'manana' | 'tarde' | 'noche';

/** Mañana hasta las 14:00, tarde hasta las 21:00, noche el resto. */
export function momentOf(t: Task): Moment {
  if (!t.time) return 'sinHora';
  const m = minutesOf(t.time);
  if (m >= 5 * 60 && m < 14 * 60) return 'manana';
  if (m >= 14 * 60 && m < 21 * 60) return 'tarde';
  return 'noche';
}

export function tasksOfDay(d: AppData, date: string): Record<Moment, Task[]> {
  const out: Record<Moment, Task[]> = { sinHora: [], manana: [], tarde: [], noche: [] };
  const sorted = d.tasks
    .filter((t) => t.date === date)
    .sort((a, b) => {
      if (!a.time || !b.time) return (a.time ? 1 : 0) - (b.time ? 1 : 0);
      // la noche de madrugada (00:00–04:59) va al final
      const ma = (minutesOf(a.time) + 19 * 60) % (24 * 60);
      const mb = (minutesOf(b.time) + 19 * 60) % (24 * 60);
      return ma - mb;
    });
  for (const t of sorted) out[momentOf(t)].push(t);
  return out;
}

/** Tareas sin hacer de días anteriores a hoy. Se quedan en su día; solo se avisan. */
export function overdueTasks(d: AppData, today: string): (Task & { date: string })[] {
  return d.tasks.filter((t): t is Task & { date: string } => !t.event && !t.done && t.date !== null && t.date < today).sort((a, b) => a.date.localeCompare(b.date));
}

export function datesWithTasks(d: AppData): Set<string> {
  return new Set(d.tasks.flatMap((t) => (t.date ? [t.date] : [])));
}

/** Tareas que aún no tienen día: primero las pendientes, por prioridad. */
export function undatedTasks(d: AppData): Task[] {
  const rank = { alta: 0, media: 1, baja: 2 } as const;
  return d.tasks
    .filter((t) => t.date === null && !t.event)
    .sort((a, b) => Number(a.done) - Number(b.done) || rank[a.priority] - rank[b.priority]);
}

// ---------- Lista con casillas dentro de una tarea ----------

export function setChecklist(id: string, checklist: CheckItem[]) {
  return (d: AppData): AppData => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, checklist } : t)) });
}

export function checklistProgress(t: Task): { done: number; total: number } | null {
  const items = (t.checklist ?? []).filter((c) => c.text.trim());
  return items.length ? { done: items.filter((c) => c.done).length, total: items.length } : null;
}
