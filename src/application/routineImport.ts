import type { AppData, Exercise, RoutineDay, WeightMode } from '../domain/entities';
import { emptyExercise } from './sport';
import { newId } from './data';

export interface ParsedExercise {
  name: string;
  sets: number;
  reps: string;
  startKg: string;
  mode: WeightMode;
}
export interface ParsedDay {
  name: string;
  exercises: ParsedExercise[];
}

const DAY_LINE = /^d[ií]a\b/i;
const SEPARATOR = /\s+[–—-]\s+/;

/**
 * Lee una rutina escrita como texto, por ejemplo:
 *
 *   Día A
 *   1. Zancadas – 3 × 10 – 4 kg por mano
 *   2. Plancha – 2 × 30 segundos – sin peso
 */
export function parseRoutine(text: string): ParsedDay[] {
  const days: ParsedDay[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (DAY_LINE.test(line) && !SEPARATOR.test(line)) {
      days.push({ name: line.replace(/[:.]$/, ''), exercises: [] });
      continue;
    }
    const clean = line.replace(/^\d+\s*[.)-]?\s*/, '');
    const [name, setsPart = '', weightPart = ''] = clean.split(SEPARATOR).map((p) => p.trim());
    if (!name) continue;
    if (!days.length) days.push({ name: 'Día 1', exercises: [] });

    let sets = 3;
    let reps = '';
    const m = setsPart.match(/^(\d+)\s*[×xX*]\s*(.+)$/);
    if (m) { sets = Number(m[1]); reps = m[2].trim(); } else { reps = setsPart; }

    const kg = weightPart.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
    const mode: WeightMode = /por\s+mano/i.test(weightPart) ? 'mano' : 'total';
    days[days.length - 1].exercises.push({ name, sets, reps, startKg: kg ? kg[1].replace('.', ',') : '', mode });
  }
  return days.filter((d) => d.exercises.length > 0);
}

/**
 * Añade los días leídos a la rutina. Si ya hay un día con el mismo nombre,
 * se sustituyen sus ejercicios (el historial de entrenos no se toca).
 */
export function importRoutine(parsed: ParsedDay[]) {
  return (d: AppData): AppData => {
    const days: RoutineDay[] = [...d.sport.days];
    for (const p of parsed) {
      const exercises: Exercise[] = p.exercises.map((e) => ({ ...emptyExercise(), id: newId(), ...e }));
      const i = days.findIndex((x) => x.name.trim().toLowerCase() === p.name.trim().toLowerCase());
      if (i >= 0) days[i] = { ...days[i], exercises };
      else days.push({ id: newId(), name: p.name, exercises });
    }
    return { ...d, sport: { ...d.sport, days } };
  };
}
