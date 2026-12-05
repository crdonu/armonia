import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { addEnvelope, copyEnvelopes, euros, incomeTotals, monthOf, parseEuros, shiftMonth, spentOf, totals } from '../../application/budget';
import { newId } from '../../application/data';
import { MONTH_NAMES, todayISO } from '../../domain/dates';
import type { Envelope } from '../../domain/entities';
import { IconChevronLeft, IconChevronRight } from '../components/Icons';
import { EmojiPicker } from '../components/EmojiPicker';
import { IncomeSection } from '../components/IncomeSection';
import { BudgetTabs } from '../components/BudgetTabs';

export const monthName = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1];

/** Presupuesto del mes: un sobre por cosa, con lo previsto y lo gastado. */
export function BudgetPage() {
  const { data, run } = useStore();
  const [params, setParams] = useSearchParams();
  const current = todayISO().slice(0, 7);
  const month = /^\d{4}-\d{2}$/.test(params.get('mes') ?? '') ? params.get('mes')! : current;
  const setMonth = (m: string) => setParams(m === current ? {} : { mes: m }, { replace: true });
  const m = monthOf(data, month);
  const prev = shiftMonth(month, -1);
  const prevEnvelopes = monthOf(data, prev).envelopes;
  const t = totals(m);
  const { income } = incomeTotals(m);
  const balance = Math.round((income - t.spent) * 100) / 100;
  const [adding, setAdding] = useState(false);

  return (
    <div className="page">
      <BudgetTabs />
      <div className="title-row" style={{ alignItems: 'center' }}>
        <h1 className="serif" style={{ textTransform: 'capitalize' }}>{monthName(month)} <small className="year">{month.slice(0, 4)}</small></h1>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="round-btn" aria-label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))}><IconChevronLeft /></button>
          <button className="round-btn" aria-label="Mes siguiente" onClick={() => setMonth(shiftMonth(month, 1))}><IconChevronRight s={20} /></button>
        </div>
      </div>
      {month !== current && <button className="chip-btn" style={{ margin: '8px 4px 0' }} onClick={() => setMonth(current)}>Volver a este mes</button>}

      <main className="stack">
        <section className="section" aria-label="Sobres">
          <span className="pill green">Sobres ({m.envelopes.length})</span>
          {m.envelopes.length > 0 && (
            <div className="sum-card lilac" aria-label="Presupuesto de los sobres">
              <div className="sum-line"><span>Presupuesto</span><b>{euros(t.planned)}</b></div>
              <div className="sum-line"><span>Gastado</span><b>− {euros(t.spent)}</b></div>
              <div className="bar"><div style={{ width: `${t.planned ? Math.min(100, (t.spent / t.planned) * 100) : 0}%`, background: t.left < 0 ? 'var(--p-alta)' : undefined }} /></div>
              <div className={`sum-total ${t.left < 0 ? 'neg' : ''}`}>
                <span>{t.left >= 0 ? 'Queda por gastar' : 'Te has pasado del presupuesto'}</span>
                <b>{euros(Math.abs(t.left))}</b>
              </div>
            </div>
          )}
          {m.envelopes.length === 0 && (
            <p className="muted" style={{ margin: '0 4px', fontSize: 15 }}>
              Crea un sobre para cada cosa en la que vas a gastar este mes (comida, casa, ocio…) con el dinero que le das.
            </p>
          )}
          {m.envelopes.map((e) => <EnvelopeCard key={e.id} month={month} envelope={e} />)}
          {m.envelopes.length === 0 && prevEnvelopes.length > 0 && (
            <button className="btn outline" onClick={() => run(copyEnvelopes(prev, month))}>
              Copiar {monthOf(data, prev).incomes?.length ? 'sobres e ingresos' : 'los sobres'} de {monthName(prev)}
            </button>
          )}
          {adding
            ? <NewEnvelope onCancel={() => setAdding(false)} onSave={(name, planned, extra) => { run(addEnvelope(month, newId(), name, planned, extra)); setAdding(false); }} />
            : <button className="empty" onClick={() => setAdding(true)}><span>Añadir sobre</span><span className="plus">+</span></button>}
        </section>

        <IncomeSection month={month} data={m} />

        {(m.envelopes.length > 0 || income > 0) && (
          <section className="section" aria-label="Balance del mes">
            <span className="pill lilac">Balance del mes</span>
            <div className="sum-card lilac">
              <div className="sum-line"><span>Ingresos</span><b>{euros(income)}</b></div>
              <div className="sum-line"><span>Gastos</span><b>− {euros(t.spent)}</b></div>
              <div className={`sum-total big ${balance < 0 ? 'neg' : 'pos'}`}>
                <span>{balance >= 0 ? 'Te quedan' : 'Te faltan'}</span>
                <b>{euros(Math.abs(balance))}</b>
              </div>
              {balance < 0 && <span className="sum-warn">Has gastado más de lo que has ingresado.</span>}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function EnvelopeCard({ month, envelope: e }: { month: string; envelope: Envelope }) {
  const spent = spentOf(e);
  const left = Math.round((e.planned - spent) * 100) / 100;
  const over = left < 0;
  return (
    <Link to={`/dinero/sobre/${month}/${e.id}`} className="row-card envelope">
      <span className="body">
        <span className="env-top">
          <span className="t">{e.emoji && <span className="env-emoji" aria-hidden="true">{e.emoji}</span>}{e.name}</span>
          <span className={`env-left ${over ? 'over' : ''}`}>{over ? `${euros(-left)} de más` : `quedan ${euros(left)}`}</span>
        </span>
        <span className="bar"><span style={{ width: `${e.planned ? Math.min(100, (spent / e.planned) * 100) : spent ? 100 : 0}%` }} className={over ? 'over' : ''} /></span>
        <span className="meta">{euros(spent)} de {euros(e.planned)}</span>
      </span>
      <span style={{ color: 'var(--faint)', display: 'flex' }}><IconChevronRight /></span>
    </Link>
  );
}

function NewEnvelope({ onSave, onCancel }: { onSave: (name: string, planned: number, extra: { emoji: string; note: string }) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [emoji, setEmoji] = useState('');
  const [note, setNote] = useState('');
  const planned = parseEuros(amount);
  const ok = name.trim() && planned !== null;
  return (
    <form className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); if (ok) onSave(name, planned!, { emoji, note }); }}>
      <input className="input" placeholder="Nombre del sobre (p. ej. Comida)" aria-label="Nombre del sobre" value={name} autoFocus onChange={(ev) => setName(ev.target.value)} />
      <input className="input small" placeholder="Nota para ti (p. ej. en qué cuenta está)" aria-label="Nota del sobre" value={note} onChange={(ev) => setNote(ev.target.value)} />
      <label className="money-field">
        <input className="input" inputMode="decimal" placeholder="0" aria-label="Dinero para este mes" value={amount} onChange={(ev) => setAmount(ev.target.value.replace(/[^\d.,]/g, ''))} />
        <span>€ este mes</span>
      </label>
      <span className="label-caps">Icono (opcional)</span>
      <EmojiPicker value={emoji} onChange={setEmoji} />
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="chip-btn" type="submit" style={{ background: 'var(--accent)', color: '#fff' }} disabled={!ok}>Crear sobre</button>
        <button className="chip-btn" type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
