import { useState } from 'react';
import type { ExerciseLog, Session, SportData } from '../../domain/entities';
import { MONTH_NAMES, WEEK_LETTERS, fromISO, longDate, monthGrid, prettyDuration, todayISO } from '../../domain/dates';
import { sessionMinutes } from '../../application/sport';
import { IconChevronLeft, IconChevronRight } from './Icons';

const ZONE_TEXT = { bien: 'Bien', molestia: 'Molestia', dolor: 'Dolor' } as const;

/** Calendario del mes con los días entrenados marcados; al tocar uno se ve lo que se hizo. */
export function TrainingCalendar({ sport }: { sport: SportData }) {
  const finished = sport.sessions.filter((x) => x.end);
  const byDate = new Map<string, Session[]>();
  for (const x of finished) byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]);

  const today = todayISO();
  const t = fromISO(today);
  const [ym, setYm] = useState({ y: t.getFullYear(), m: t.getMonth() });
  const [picked, setPicked] = useState<string | null>(() => {
    const last = [...finished].sort((a, b) => b.start.localeCompare(a.start))[0];
    return last && last.date.slice(0, 7) === today.slice(0, 7) ? last.date : null;
  });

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
              <button key={iso} className={cls} disabled={!trained} aria-pressed={iso === picked}
                aria-label={`${longDate(iso)}${trained ? ', entrenaste' : ''}`} onClick={() => setPicked(iso)}>
                <span>{fromISO(iso).getDate()}</span>
              </button>
            );
          })}
        </div>
        {byDate.size === 0 && <p className="muted" style={{ margin: 0, fontSize: 14 }}>Cuando termines un entreno, ese día saldrá marcado aquí.</p>}
        {byDate.size > 0 && !picked && <p className="muted" style={{ margin: 0, fontSize: 14 }}>Toca un día marcado para ver lo que hiciste.</p>}
      </div>

      {daySessions.map((x) => <SessionDetail key={x.id} session={x} />)}
    </>
  );
}

function SessionDetail({ session: x }: { session: Session }) {
  const min = sessionMinutes(x);
  const hour = (iso: string) => new Date(iso).toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' });
  const general = x.general ? Object.entries(x.general.zones) : [];
  return (
    <section className="card session-detail" aria-label={`Entreno del ${longDate(x.date)}`}>
      <div className="sd-head">
        <span className="sd-title">{longDate(x.date)} · {x.dayName}</span>
        <span className="sd-time">⏱ {min !== null ? prettyDuration(min) : '—'}{x.end ? ` · de ${hour(x.start)} a ${hour(x.end)}` : ''}</span>
      </div>
      {x.logs.length === 0 && <p className="muted" style={{ margin: 0, fontSize: 14 }}>No apuntaste ejercicios.</p>}
      {x.logs.map((l) => <LogRow key={l.exerciseId} log={l} />)}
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
      <b>{l.name}</b>
      {sets.length > 0 && (
        <span>{sets.map((s) => `${s.kg ? `${s.kg} kg` : '—'} × ${s.reps || '—'}`).join(' · ')}{l.mode === 'mano' ? ' (por mano)' : ''}</span>
      )}
      {zones.length > 0 && <span className="muted">{zones.map(([z, s]) => `${z}: ${ZONE_TEXT[s]}`).join(' · ')}</span>}
      {l.note && <span className="muted">{l.note}</span>}
    </div>
  );
}
