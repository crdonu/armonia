import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { ExerciseLog, Session, SportData } from '../../domain/entities';
import { MONTH_NAMES, WEEK_LETTERS, fromISO, longDate, monthGrid, prettyDuration, todayISO } from '../../domain/dates';
import { addPastSession, sessionMinutes } from '../../application/sport';
import { newId } from '../../application/data';
import { useStore } from '../state/AppStore';
import { IconChevronLeft, IconChevronRight } from './Icons';

export const ZONE_TEXT = { bien: 'Bien', molestia: 'Molestia', dolor: 'Dolor' } as const;
export const DURATIONS = [45, 60, 75];

/** Calendario del mes con los días entrenados marcados; al tocar uno se ve lo que se hizo. */
export function TrainingCalendar({ sport }: { sport: SportData }) {
  const [params, setParams] = useSearchParams();
  const finished = sport.sessions.filter((x) => x.end);
  const byDate = new Map<string, Session[]>();
  for (const x of finished) byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]);

  const today = todayISO();
  const lastDate = [...finished].sort((a, b) => b.start.localeCompare(a.start))[0]?.date;
  const fromUrl = params.get('dia');
  const picked = fromUrl && fromUrl <= today ? fromUrl : (lastDate && lastDate.slice(0, 7) === today.slice(0, 7) ? lastDate : null);
  const shown = fromISO(picked ?? today);
  const [ym, setYm] = useState({ y: shown.getFullYear(), m: shown.getMonth() });

  const pick = (iso: string) => setParams({ dia: iso }, { replace: true });
  const shift = (n: number) => setYm(({ y, m }) => {
    const d = new Date(y, m + n, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const daySessions = picked ? (byDate.get(picked) ?? []).sort((a, b) => a.start.localeCompare(b.start)) : [];

  return (
    <>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="cal-head">
          <span>{MONTH_NAMES[ym.m]} {ym.y}</span>
          <button className="icon-btn" aria-label="Mes anterior" onClick={() => shift(-1)}><IconChevronLeft /></button>
          <button className="icon-btn" aria-label="Mes siguiente" onClick={() => shift(1)}><IconChevronRight s={20} /></button>
        </div>
        <div className="cal-grid">
          {WEEK_LETTERS.map((w) => <span key={w} className="wd">{w}</span>)}
          {monthGrid(ym.y, ym.m).map((iso, i) => {
            if (!iso) return <span key={`b${i}`} />;
            const trained = byDate.has(iso);
            const cls = [trained ? 'trained' : '', iso === picked ? 'on' : '', iso === today ? 'today' : ''].join(' ');
            return (
              <button key={iso} className={cls} disabled={iso > today} aria-pressed={iso === picked}
                aria-label={`${longDate(iso)}${trained ? ', entrenaste' : ''}`} onClick={() => pick(iso)}>
                <span>{fromISO(iso).getDate()}</span>
              </button>
            );
          })}
        </div>
        {!picked && <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          {byDate.size ? 'Toca un día marcado para ver lo que hiciste, o un día sin marcar para apuntar un entreno que se te olvidó.' : 'Cuando termines un entreno, ese día saldrá marcado aquí.'}
        </p>}
      </div>

      {daySessions.map((x) => <SessionDetail key={x.id} session={x} />)}
      {picked && sport.days.length > 0 && <AddPast key={picked} date={picked} sport={sport} hasSessions={daySessions.length > 0} />}
    </>
  );
}

/** Apuntar un entreno que se olvidó: qué día de rutina y cuánto duró. */
function AddPast({ date, sport, hasSessions }: { date: string; sport: SportData; hasSessions: boolean }) {
  const { run } = useStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dayId, setDayId] = useState(sport.days[0].id);
  const [minutes, setMinutes] = useState(60);
  const [other, setOther] = useState(false);

  if (!open) {
    return (
      <button className="empty" onClick={() => setOpen(true)}>
        <span>{hasSessions ? 'Apuntar otro entreno este día' : 'Apuntar un entreno este día'}</span><span className="plus">+</span>
      </button>
    );
  }
  return (
    <section className="card past-form" aria-label="Apuntar un entreno">
      <span className="sd-title">{longDate(date)}</span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="label-caps">¿Qué día de rutina hiciste?</span>
        <div className="chips">
          {sport.days.map((d) => (
            <button key={d.id} className={`chip ${d.id === dayId ? 'on' : ''}`} aria-pressed={d.id === dayId} onClick={() => setDayId(d.id)}>{d.name}</button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="label-caps">¿Cuánto duró, más o menos?</span>
        <div className="chips">
          {DURATIONS.map((m) => (
            <button key={m} className={`chip ${!other && minutes === m ? 'on' : ''}`} aria-pressed={!other && minutes === m} onClick={() => { setOther(false); setMinutes(m); }}>{prettyDuration(m)}</button>
          ))}
          <button className={`chip ${other ? 'on' : ''}`} aria-pressed={other} onClick={() => setOther(true)}>Otra</button>
        </div>
        {other && (
          <label className="row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="number" min={1} max={300} inputMode="numeric" className="input small" style={{ width: 90 }} aria-label="Minutos"
              value={minutes} onChange={(e) => setMinutes(Math.max(1, Number(e.target.value) || 1))} />
            <span>minutos</span>
          </label>
        )}
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="chip-btn" style={{ background: 'var(--accent)', color: '#fff' }} onClick={() => {
          const id = newId();
          run(addPastSession(id, date, dayId, minutes));
          navigate(`/deporte/entreno/${id}`);
        }}>Seguir</button>
        <button className="chip-btn" onClick={() => setOpen(false)}>Cancelar</button>
      </div>
    </section>
  );
}

function SessionDetail({ session: x }: { session: Session }) {
  const min = sessionMinutes(x);
  const hour = (iso: string) => new Date(iso).toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' });
  const general = x.general ? Object.entries(x.general.zones) : [];
  return (
    <section className="card session-detail" aria-label={`Entreno del ${longDate(x.date)}`}>
      <div className="sd-head">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span className="sd-title" style={{ flex: 1 }}>{longDate(x.date)} · {x.dayName}</span>
          <Link to={`/deporte/entreno/${x.id}`} className="small-btn" style={{ background: 'var(--accent-soft)', color: 'var(--accent-ink)' }}>Editar</Link>
        </div>
        <span className="sd-time">⏱ {min !== null ? prettyDuration(min) : '—'}{x.manual ? ' · apuntado después' : x.end ? ` · de ${hour(x.start)} a ${hour(x.end)}` : ''}</span>
      </div>
      {x.logs.length === 0 && <p className="muted" style={{ margin: 0, fontSize: 14 }}>No apuntaste ejercicios.</p>}
      {x.logs.map((l) => <LogRow key={l.exerciseId} log={l} />)}
      {x.notes?.trim() && (
        <div className="sd-log">
          <b>Notas del entreno</b>
          <span style={{ whiteSpace: 'pre-line' }}>{x.notes}</span>
        </div>
      )}
      {(general.length > 0 || x.general?.note) && (
        <div className="sd-log">
          <b>Molestias generales</b>
          {general.length > 0 && <span>{general.map(([z, s]) => `${z}: ${ZONE_TEXT[s]}`).join(' · ')}</span>}
          {x.general?.note && <span className="muted">{x.general.note}</span>}
        </div>
      )}
    </section>
  );
}

function LogRow({ log: l }: { log: ExerciseLog }) {
  const sets = l.sets.filter((s) => s.kg || s.reps);
  const zones = Object.entries(l.zones);
  return (
    <div className="sd-log">
      <b>{l.substitute ? <>{l.substitute} <span className="muted" style={{ fontWeight: 400 }}>(en vez de {l.name})</span></> : l.name}</b>
      {sets.length > 0 && (
        <span>{sets.map((s) => `${s.kg ? `${s.kg} kg` : '—'} × ${s.reps || '—'}`).join(' · ')}{l.mode === 'mano' ? ' (en cada mano)' : ''}</span>
      )}
      {zones.length > 0 && <span className="muted">{zones.map(([z, s]) => `${z}: ${ZONE_TEXT[s]}`).join(' · ')}</span>}
      {l.note && <span className="muted">{l.note}</span>}
    </div>
  );
}
