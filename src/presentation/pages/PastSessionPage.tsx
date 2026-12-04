import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { deleteSession, saveGeneralTo, saveNotesTo, sessionMinutes, setSessionMinutes } from '../../application/sport';
import { longDate, prettyDuration } from '../../domain/dates';
import { ZoneRows } from '../components/ZoneRows';
import { DURATIONS } from '../components/TrainingCalendar';
import { IconCheck, IconChevronLeft, IconChevronRight } from '../components/Icons';
import { lastText } from './RoutinePage';

/** Un entreno ya terminado (o apuntado después): sus ejercicios, la duración y las molestias generales. */
export function PastSessionPage() {
  const { sessionId = '' } = useParams();
  const { data, run } = useStore();
  const navigate = useNavigate();
  const sport = data.sport;
  const session = sport.sessions.find((x) => x.id === sessionId);
  const [general, setGeneral] = useState(session?.general ?? { zones: {}, note: '' });
  const [editTime, setEditTime] = useState(false);
  const [notes, setNotes] = useState(session?.notes ?? '');

  if (!session) {
    return <div className="page"><p className="muted">Este entreno ya no existe.</p><Link to="/deporte/progreso" className="btn">Volver</Link></div>;
  }
  const back = () => navigate(`/deporte/progreso?dia=${session.date}`);
  const day = sport.days.find((d) => d.id === session.dayId);
  const exercises = day?.exercises ?? [];
  // Ejercicios apuntados que ya no están en la rutina: se enseñan igualmente.
  const orphanLogs = session.logs.filter((l) => !exercises.some((e) => e.id === l.exerciseId));
  const min = sessionMinutes(session) ?? 0;

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <div className="topbar">
        <button className="round-btn" aria-label="Volver a Progreso" onClick={back}><IconChevronLeft s={22} /></button>
      </div>
      <div className="title-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
        <span className="muted" style={{ fontSize: 14 }}>{longDate(session.date)}</span>
        <h1 className="serif" style={{ fontSize: 36 }}>{session.dayName}</h1>
      </div>

      <main className="stack">
        <div className="session">
          <div className="session-head">
            <span className="who"><b>DURACIÓN</b>{prettyDuration(min)}{session.manual ? ' · apuntado después' : ''}</span>
            {!editTime && <button className="pill-btn" style={{ background: 'var(--accent)' }} onClick={() => setEditTime(true)}>Cambiar</button>}
          </div>
          {editTime && (
            <div className="chips">
              {DURATIONS.map((m) => (
                <button key={m} className={`chip ${min === m ? 'on' : ''}`} onClick={() => { run(setSessionMinutes(session.id, m)); setEditTime(false); }}>{prettyDuration(m)}</button>
              ))}
              <input type="number" min={1} max={300} inputMode="numeric" className="input small" style={{ width: 90 }} aria-label="Otra duración en minutos"
                defaultValue={min} onBlur={(e) => { const v = Number(e.target.value); if (v > 0) run(setSessionMinutes(session.id, v)); setEditTime(false); }} />
            </div>
          )}
        </div>

        <section className="section" aria-label="Ejercicios">
          <span className="pill green">Ejercicios · {session.logs.length} de {exercises.length || session.logs.length} apuntados</span>
          {exercises.map((e, i) => {
            const mine = session.logs.find((l) => l.exerciseId === e.id);
            return (
              <Link key={e.id} to={`/deporte/entreno/${session.id}/${e.id}`} className="row-card">
                <span className={`num ${mine ? 'done' : ''}`} aria-hidden="true">{mine ? <IconCheck s={16} /> : i + 1}</span>
                <span className="body">
                  {mine?.substitute ? <span className="t"><s style={{ color: 'var(--faint)' }}>{e.name}</s> → {mine.substitute}</span> : <span className="t">{e.name || 'Sin nombre'}</span>}
                  <span className="meta">{[`${e.sets} × ${e.reps}`, e.muscle].filter(Boolean).join(' · ')}</span>
                </span>
                {mine && <span style={{ fontSize: 12, color: 'var(--p-baja)', textAlign: 'right', whiteSpace: 'pre-line' }}>{`hecho\n${lastText(mine)}`}</span>}
                <span style={{ color: 'var(--faint)', display: 'flex' }}><IconChevronRight /></span>
              </Link>
            );
          })}
          {orphanLogs.map((l) => (
            <div key={l.exerciseId} className="row-card">
              <span className="num done" aria-hidden="true"><IconCheck s={16} /></span>
              <span className="body"><span className="t">{l.name}</span><span className="meta">{lastText(l)} · ya no está en la rutina</span></span>
            </div>
          ))}
        </section>

        <section className="card" aria-label="Molestias generales" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="label-caps">Molestias generales</span>
          {sport.zones.length
            ? <ZoneRows zones={sport.zones} value={general.zones} onChange={(zones) => { const g = { ...general, zones }; setGeneral(g); run(saveGeneralTo(session.id, g.zones, g.note)); }} />
            : <p className="hint" style={{ fontSize: 13 }}>Aún no has elegido zonas.</p>}
          <input className="input small" placeholder="Nota sobre las molestias (opcional)" aria-label="Nota sobre las molestias" value={general.note}
            onChange={(e) => setGeneral({ ...general, note: e.target.value })} onBlur={() => run(saveGeneralTo(session.id, general.zones, general.note.trim()))} />
        </section>

        <section className="card" aria-label="Notas del entreno" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="label-caps">Notas del entreno</span>
          <textarea className="input" style={{ minHeight: 80 }} placeholder="Lo que quieras apuntar de ese día (opcional)" aria-label="Notas del entreno" value={notes}
            onChange={(e) => setNotes(e.target.value)} onBlur={() => run(saveNotesTo(session.id, notes.trim()))} />
        </section>

        <button className="btn" onClick={back}>Listo</button>
        <button className="chip-btn" style={{ alignSelf: 'center', color: 'var(--p-alta)' }}
          onClick={() => { if (window.confirm('¿Borrar este entreno? No se puede deshacer.')) { run(deleteSession(session.id)); navigate(`/deporte/progreso?dia=${session.date}`); } }}>
          Borrar este entreno
        </button>
      </main>
    </div>
  );
}
