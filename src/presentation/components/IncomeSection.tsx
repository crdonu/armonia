import { useState } from 'react';
import { useStore } from '../state/AppStore';
import { addIncome, deleteIncome, euros, incomesOf, incomeTotals, parseEuros, updateIncome } from '../../application/budget';
import type { BudgetMonth, Income } from '../../domain/entities';

/** Ingresos del mes: los pone ella, con el nombre que quiera, y se comparan con lo que suman los sobres. */
export function IncomeSection({ month, data }: { month: string; data: BudgetMonth }) {
  const { run } = useStore();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const incomes = incomesOf(data);
  const { needed, income, missing } = incomeTotals(data);

  return (
    <section className="section" aria-label="Ingresos">
      <span className="pill yellow">Ingresos ({incomes.length})</span>

      {(incomes.length > 0 || needed > 0) && (
        <div className="sum-card yellow">
          <div className="sum-line"><span>Lo que suman tus sobres</span><b>{euros(needed)}</b></div>
          <div className="sum-line"><span>Ingresos apuntados</span><b>{euros(income)}</b></div>
          <div className="bar"><div style={{ width: `${needed ? Math.min(100, (income / needed) * 100) : income ? 100 : 0}%`, background: missing <= 0 ? 'var(--p-baja)' : undefined }} /></div>
          <div className={`sum-total ${missing > 0 ? 'neg' : 'pos'}`}>
            <span>{missing > 0 ? 'Faltan para cubrir los sobres' : missing === 0 ? '✓ Cubierto' : '✓ Cubierto · sobran'}</span>
            {missing !== 0 && <b>{euros(Math.abs(missing))}</b>}
          </div>
        </div>
      )}

      {incomes.map((x) => (editing === x.id
        ? <IncomeForm key={x.id} initial={x} onCancel={() => setEditing(null)}
            onSave={(name, amount, note) => { run(updateIncome(month, x.id, { name: name.trim(), amount, note: note.trim() })); setEditing(null); }}
            onDelete={() => { if (window.confirm(`¿Borrar el ingreso «${x.name}»?`)) { run(deleteIncome(month, x.id)); setEditing(null); } }} />
        : (
          <button key={x.id} className="row-card income-row" onClick={() => setEditing(x.id)} aria-label={`${x.name}, ${euros(x.amount)}. Tocar para cambiar`}>
            <span className="body">
              <span className="t">{x.name}</span>
              {x.note && <span className="meta">{x.note}</span>}
            </span>
            <b>{euros(x.amount)}</b>
          </button>
        )))}

      {adding
        ? <IncomeForm onCancel={() => setAdding(false)} onSave={(name, amount, note) => { run(addIncome(month, name, amount, note)); setAdding(false); }} />
        : <button className="empty" onClick={() => setAdding(true)}><span>Añadir ingreso</span><span className="plus">+</span></button>}
    </section>
  );
}

function IncomeForm({ initial, onSave, onCancel, onDelete }: {
  initial?: Income;
  onSave: (name: string, amount: number, note: string) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount).replace('.', ',') : '');
  const value = parseEuros(amount);
  const ok = name.trim() && value !== null;
  return (
    <form className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); if (ok) onSave(name, value!, note); }}>
      <input className="input" placeholder="Nombre del ingreso" aria-label="Nombre del ingreso" value={name} autoFocus={!initial} onChange={(ev) => setName(ev.target.value)} />
      <input className="input small" placeholder="Nota para ti (opcional)" aria-label="Nota del ingreso" value={note} onChange={(ev) => setNote(ev.target.value)} />
      <label className="money-field">
        <input className="input" inputMode="decimal" placeholder="0" aria-label="Cantidad del ingreso" value={amount} onChange={(ev) => setAmount(ev.target.value.replace(/[^\d.,]/g, ''))} />
        <span>€</span>
      </label>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="chip-btn" type="submit" style={{ background: 'var(--accent)', color: '#fff' }} disabled={!ok}>{initial ? 'Guardar' : 'Añadir'}</button>
        <button className="chip-btn" type="button" onClick={onCancel}>Cancelar</button>
        {onDelete && <button className="chip-btn" type="button" style={{ marginLeft: 'auto', background: 'transparent', color: 'var(--p-alta)' }} onClick={onDelete}>Borrar</button>}
      </div>
    </form>
  );
}
