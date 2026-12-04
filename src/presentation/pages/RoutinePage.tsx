import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { activeSession, finishSession, formatKg, historyOf, maxKg, saveGeneral, saveNotes, startSession, suggestedDayId } from '../../application/sport';
import type { ExerciseLog, ZoneState } from '../../domain/entities';
import { SportHeader } from '../components/SportHeader';
import { ZoneRows } from '../components/ZoneRows';
import { IconCheck, IconChevronRight } from '../components/Icons';

export function lastText(log: ExerciseLog): string {
  const kg = maxKg(log);
  const set = log.sets.find((s) => (parseFloat(s.kg.replace(',', '.')) || 0) === kg) ?? log.sets[0];
  if (!set) return '';
  return kg ? `${formatKg(kg)} × ${set.reps || '–'}` : `${set.reps || '–'} rep.`;
}

/** 754 s → "12:34"; con horas → "1:02:34". */
function clock(totalSec: number) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function RoutinePage() {
  const { data, run } = useStore();
  const sport = data.sport;
  const [params, setParams] = useSearchParams();
  const active = activeSession(sport);
  const suggested = suggestedDayId(sport);
  const dayId = params.get('dia') && sport.days.some((d) => d.id === params.get('dia')) ? params.get('dia')! : suggested;
  const day = sport.days.find((d) => d.id === dayId);
  const now = useNow(1000);
  const [general, setGeneral] = useState<{ zones: Record<string, ZoneState>; note: string } | null>(null);
  const [notes, setNotes] = useState<string | null>(null);

  if (!day) {
    return (
      <div className="page">
        <SportHeader />
        <main className="stack">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span style={{ fontFamily: 'var(--serif)', fontSize: 26 }}>Aún no tienes rutina</span>
            <span className="muted" style={{ fontSize: 15 }}>Prepara tus días (Día 1, Día 2…) con sus ejercicios. Solo hay que hacerlo una vez.</span>
            <Link to="/deporte/rutina" className="btn">Preparar mi rutina</Link>
          </div>
        </main>
      </div>
    );
  }

  const elapsedSec = active ? Math.max(0, Math.floor((now - Date.parse(active.start)) / 1000)) : 0;
  const doneIds = new Set(active?.logs.map((l) => l.exerciseId) ?? []);
  const doneCount = day.exercises.filter((e) => doneIds.has(e.id)).length;
  const startTime = active ? new Date(active.start).toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' }) : '';

  return (
    <div className="page">
      <SportHeader />
      <main className="stack">
        <div className="today-row">
          <div className="who">
            <span className="muted" style={{ fontSize: 13 }}>{day.id === suggested ? 'Hoy toca' : 'Has elegido'}</span>
            <span>{day.name}</span>
          </div>
          {sport.days.length > 1 && (
            <div className="day-chips" role="group" aria-label="Cambiar de día">
              {sport.days.map((d) => (
                <button key={d.id} className={`chip ${d.id === day.id ? 'on' : ''}`} aria-pressed={d.id === day.id}
                  onClick={() => setParams(d.id === suggested ? {} : { dia: d.id }, { replace: true })}>{d.name}</button>
              ))}
            </div>
          )}
        </div>

        {active ? (
          <div className="session">
            <div className="session-head">
              <span className="who"><b>CRONÓMETRO</b>desde las {startTime}</span>
              <button className="pill-btn" onClick={() => { if (window.confirm('¿Terminar la sesión de hoy?')) run(finishSession()); }}>Terminar</button>
            </div>
            <div className="stopwatch" role="timer" aria-label="Tiempo de entreno">{clock(elapsedSec)}</div>
          </div>
        ) : (
          <div className="session">
            <div className="session-head">
              <span className="who"><b>CRONÓMETRO</b>Púlsalo al llegar y verás el tiempo correr</span>
              <button className="pill-btn" style={{ background: 'var(--accent)' }} onClick={() => run(startSession(day.id))}>Empezar</button>
            </div>
          </div>
        )}

        <section className="section" aria-label="Ejercicios de hoy">
          <span className="pill green">Ejercicios de hoy · {doneCount} de {day.exercises.length} hechos</span>
          {day.exercises.length === 0 && (
            <Link to="/deporte/rutina" className="empty"><span>Este día no tiene ejercicios todavía</span><span className="plus">+</span></Link>
          )}
          {day.exercises.map((e, i) => {
            const isDone = doneIds.has(e.id);
            const prev = historyOf(sport, e.id, active?.id)[0];
            const mine = active?.logs.find((l) => l.exerciseId === e.id);
            const right = isDone && mine ? `hecho\n${lastText(mine)}` : prev ? `última\n${lastText(prev.log)}` : '';
            return (
              <Link key={e.id} to={`/deporte/ejercicio/${day.id}/${e.id}`} className="row-card">
                <span className={`num ${isDone ? 'done' : ''}`} aria-hidden="true">{isDone ? <IconCheck s={16} /> : i + 1}</span>
                <span className="body">
                  {mine?.substitute ? (
                    <>
                      <span className="t" style={{ color: 'var(--faint)' }}><s>{e.name}</s></span>
                      <span className="meta" style={{ color: 'var(--ink)' }}>→ hoy: <b style={{ fontWeight: 600 }}>{mine.substitute}</b></span>
                    </>
                  ) : (
                    <>
                      <span className="t" style={isDone ? { color: 'var(--faint)' } : undefined}>{e.name || 'Sin nombre'}</span>
                      <span className="meta">{[`${e.sets} × ${e.reps}`, e.muscle].filter(Boolean).join(' · ')}</span>
                    </>
                  )}
                </span>
                {right && <span style={{ fontSize: 12, color: isDone ? 'var(--p-baja)' : 'var(--faint)', textAlign: 'right', whiteSpace: 'pre-line' }}>{right}</span>}
                <span style={{ color: 'var(--faint)', display: 'flex' }}><IconChevronRight /></span>
              </Link>
            );
          })}
        </section>

        <button className="empty" onClick={() => setGeneral(active?.general ?? { zones: {}, note: '' })}>
          <span>{active?.general ? 'Molestias generales apuntadas · cambiar' : 'Molestias generales de la sesión'}</span>
          <span className="plus">+</span>
        </button>

        <button className="empty" onClick={() => setNotes(active?.notes ?? '')}>
          <span>{active?.notes?.trim() ? 'Notas del entreno apuntadas · cambiar' : 'Notas del entreno'}</span>
          <span className="plus">+</span>
        </button>
      </main>

      {notes !== null && (
        <div className="scrim" onClick={() => setNotes(null)}>
          <section className="dialog" role="dialog" aria-modal="true" aria-label="Notas del entreno" onClick={(e) => e.stopPropagation()}>
            <h2 className="sheet-title" style={{ fontSize: 26 }}>Notas del entreno</h2>
            <p className="hint" style={{ fontSize: 13 }}>Lo que quieras apuntar de hoy: había mucha gente, he ido con prisa…</p>
            <textarea className="input" style={{ minHeight: 110 }} aria-label="Notas del entreno" value={notes} autoFocus onChange={(e) => setNotes(e.target.value)} />
            <button className="btn" onClick={() => { run(saveNotes(day.id, notes.trim())); setNotes(null); }}>Guardar</button>
          </section>
        </div>
      )}

      {general && (
        <div className="scrim" onClick={() => setGeneral(null)}>
          <section className="dialog" role="dialog" aria-modal="true" aria-label="Molestias generales" onClick={(e) => e.stopPropagation()}>
            <h2 className="sheet-title" style={{ fontSize: 26 }}>Molestias generales</h2>
            <p className="hint" style={{ fontSize: 13 }}>Para lo que no es de un ejercicio concreto.</p>
            {sport.zones.length ? (
              <ZoneRows zones={sport.zones} value={general.zones} onChange={(zones) => setGeneral({ ...general, zones })} />
            ) : (
              <p className="muted" style={{ fontSize: 14, margin: 0 }}>Aún no has elegido zonas. Puedes añadirlas en la ruedecita de arriba.</p>
            )}
            <textarea className="input" placeholder="Nota sobre las molestias (opcional)" aria-label="Nota sobre las molestias" value={general.note} onChange={(e) => setGeneral({ ...general, note: e.target.value })} />
            <button className="btn" onClick={() => { run(saveGeneral(day.id, general.zones, general.note.trim())); setGeneral(null); }}>Guardar</button>
          </section>
        </div>
      )}
    </div>
  );
}
