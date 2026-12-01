import { useStore } from '../state/AppStore';
import { achievements, averageMinutes, lastWeeks, painWeekLabels, painWeeks, sessionsThisMonth, sessionsThisWeek, streak } from '../../application/progress';
import { MONTH_NAMES } from '../../domain/dates';
import { SportHeader } from '../components/SportHeader';
import { IconCalendar, IconStar } from '../components/Icons';
import { TrainingCalendar } from '../components/TrainingCalendar';

export function ProgressPage() {
  const { data } = useStore();
  const s = data.sport;
  const week = sessionsThisWeek(s);
  const goal = Math.max(1, s.weeklyGoal);
  const st = streak(s);
  const month = sessionsThisMonth(s);
  const avg = averageMinutes(s);
  const badges = achievements(s);
  const got = badges.filter((b) => b.got).length;
  const pain = painWeeks(s);
  const labels = painWeekLabels();

  return (
    <div className="page">
      <SportHeader />
      <main className="stack">
        <div className="stats">
          <section className="stat lav" aria-label="Esta semana">
            <span className="label-caps" style={{ color: 'var(--accent-ink)' }}>Esta semana</span>
            <span className="big" style={{ color: 'var(--accent-deep)' }}>{week} <small>de {goal}</small></span>
            <div className="dots" aria-hidden="true">
              {Array.from({ length: Math.max(goal, week) }, (_, i) => <span key={i} className={i < week ? '' : 'off'} />)}
            </div>
          </section>
          <section className="stat white" aria-label="Racha">
            <span className="label-caps">Racha</span>
            <span className="big">{st} <small>{st === 1 ? 'semana' : 'semanas'}</small></span>
            <div className="weeks" aria-hidden="true">{lastWeeks(s).map((on, i) => <span key={i} className={on ? 'on' : ''} />)}</div>
            <span className="muted" style={{ fontSize: 12 }}>seguidas cumpliendo</span>
          </section>
        </div>

        <div className="row-card">
          <span className="num" aria-hidden="true"><IconCalendar s={20} /></span>
          <span className="body">
            <span className="t">{month} {month === 1 ? 'sesión' : 'sesiones'} en {MONTH_NAMES[new Date().getMonth()]}</span>
            <span className="meta">{avg !== null ? `${avg} min de media · tu objetivo es ${s.sessionMinutes}` : `Tu objetivo es ${s.sessionMinutes} min por sesión`}</span>
          </span>
        </div>

        <section className="section" aria-label="Tus entrenamientos">
          <span className="pill green">Tus entrenamientos</span>
          <TrainingCalendar sport={s} />
        </section>

        <section className="section" aria-label="Logros">
          <span className="pill yellow">Logros ({got} de {badges.length})</span>
          <div className="badges">
            {badges.map((b) => (
              <div key={b.title} className={`badge ${b.got ? '' : 'off'}`}>
                <span className="star"><IconStar /></span>
                <b>{b.title}</b>
                <small>{b.detail}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="section" aria-label="Molestias de las últimas 8 semanas">
          <span className="pill peach">Molestias · 8 semanas</span>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pain.length === 0 && <p className="muted" style={{ margin: 0, fontSize: 14 }}>Cuando elijas tus zonas y apuntes cómo van, aquí verás cómo evolucionan.</p>}
            {pain.map((p) => (
              <div key={p.zone} className="pain-row">
                <span>{p.zone}</span>
                {p.weeks.map((w, i) => <span key={i} className={`c ${w ?? ''}`} title={w ?? 'sin datos'} />)}
              </div>
            ))}
            {pain.length > 0 && (
              <>
                <div className="pain-row labels"><span />{labels.map((l, i) => <span key={i}>{l}</span>)}</div>
                <div className="legend">
                  <span><i style={{ background: '#CDEBD8' }} />Bien</span>
                  <span><i style={{ background: '#F8DB9C' }} />Molestia</span>
                  <span><i style={{ background: '#F3A9A9' }} />Dolor</span>
                  <span><i style={{ background: 'var(--grey-soft)' }} />Sin apuntar</span>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
