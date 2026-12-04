import { useState } from 'react';
import { useStore } from '../state/AppStore';
import { euros, monthOf, totals } from '../../application/budget';
import { averageSpent, envelopeStats, monthBars, type MonthBar } from '../../application/budgetStats';
import { MONTH_NAMES, todayISO } from '../../domain/dates';
import { BudgetTabs } from '../components/BudgetTabs';

const short = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1].slice(0, 3);
const long = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1];

/** Análisis del presupuesto: media trimestral, mes a mes y sobre por sobre. */
export function BudgetStatsPage() {
  const { data } = useStore();
  const current = todayISO().slice(0, 7);
  const avg = averageSpent(data, current);
  const now = totals(monthOf(data, current));
  const bars = monthBars(data, current);
  const stats = envelopeStats(data, current);

  return (
    <div className="page">
      <BudgetTabs />
      <div className="title-row"><h1 className="serif">Análisis</h1></div>

      <main className="stack">
        <section className="stat lav" aria-label="Gasto medio al mes">
          <span className="label-caps" style={{ color: 'var(--accent-ink)' }}>Gasto medio al mes</span>
          {avg ? (
            <>
              <span className="big" style={{ color: 'var(--accent-deep)' }}>{euros(avg.average)}</span>
              <span style={{ fontSize: 15, color: 'var(--accent-deep)' }}>
                {avg.months === 3 ? 'Últimos 3 meses' : `Solo hay ${avg.months} ${avg.months === 1 ? 'mes' : 'meses'} con datos de los últimos 3`}
                {' · '}este mes llevas {euros(now.spent)}
              </span>
            </>
          ) : (
            <span style={{ fontSize: 15, color: 'var(--accent-deep)' }}>Cuando termine tu primer mes con sobres, aquí verás la media. Este mes llevas {euros(now.spent)}.</span>
          )}
        </section>

        <section className="section" aria-label="Mes a mes">
          <span className="pill green">Mes a mes</span>
          {bars.length ? <MonthChart bars={bars} current={current} /> : <p className="muted" style={{ margin: '0 4px', fontSize: 15 }}>Aún no hay meses con sobres.</p>}
        </section>

        <section className="section" aria-label="Sobre por sobre">
          <span className="pill yellow">Sobre por sobre · últimos 3 meses</span>
          {stats.length === 0 && <p className="muted" style={{ margin: '0 4px', fontSize: 15 }}>Cuando termine tu primer mes con sobres, aquí verás la media de cada uno.</p>}
          {stats.map((s) => {
            const diff = Math.round((s.average - s.planned) * 100) / 100;
            const verdict = Math.abs(diff) < 1 ? '✓ justo' : diff > 0 ? `${euros(diff)} de más de media` : `te sobran ${euros(-diff)} de media`;
            return (
              <div key={s.name} className="row-card stat-env">
                <span className="body">
                  <span className="t">{s.emoji && <span className="env-emoji" aria-hidden="true">{s.emoji}</span>}{s.name}</span>
                  <span className="meta">Media {euros(s.average)} · asignado {euros(s.planned)}</span>
                  <span className={`verdict ${diff > 0 && Math.abs(diff) >= 1 ? 'over' : 'ok'}`}>
                    {verdict}{s.overMonths > 0 ? ` · te pasaste ${s.overMonths} de ${s.months} ${s.months === 1 ? 'mes' : 'meses'}` : ''}
                  </span>
                </span>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}

/** Barras: lo gastado cada mes. Raya oscura: lo presupuestado. Misma escala para las dos. */
function MonthChart({ bars, current }: { bars: MonthBar[]; current: string }) {
  const [picked, setPicked] = useState<string>(current);
  const max = Math.max(1, ...bars.map((b) => Math.max(b.spent, b.planned)));
  const sel = bars.find((b) => b.month === picked) ?? bars[bars.length - 1];
  const over = sel.spent > sel.planned;
  return (
    <div className="card month-chart">
      <div className="mc-legend">
        <span><i className="sw bar" />Gastado</span>
        <span><i className="sw line" />Presupuesto</span>
        <span><i className="sw over" />Te pasaste</span>
      </div>
      <div className="mc-plot" role="group" aria-label="Gasto por mes">
        {bars.map((b) => (
          <button key={b.month} className={`mc-col ${b.month === sel.month ? 'on' : ''}`} onClick={() => setPicked(b.month)}
            aria-label={`${long(b.month)}: gastado ${euros(b.spent)} de ${euros(b.planned)}`} aria-pressed={b.month === sel.month}>
            <span className="mc-area">
              <span className={`mc-bar ${b.spent > b.planned ? 'over' : ''}`} style={{ height: `${(b.spent / max) * 100}%` }} />
              {b.planned > 0 && <span className="mc-line" style={{ bottom: `${(b.planned / max) * 100}%` }} />}
            </span>
            <span className="mc-label">{short(b.month)}</span>
          </button>
        ))}
      </div>
      <p className="mc-detail">
        <b style={{ textTransform: 'capitalize' }}>{long(sel.month)}</b>
        {sel.hasData ? <> · gastado {euros(sel.spent)} de {euros(sel.planned)}{over ? ` · te pasaste ${euros(Math.round((sel.spent - sel.planned) * 100) / 100)}` : ''}</> : ' · sin sobres'}
      </p>
    </div>
  );
}
