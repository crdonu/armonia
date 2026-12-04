import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { addExpense, deleteEnvelope, deleteExpense, euros, monthOf, moveEnvelope, parseEuros, spentOf, updateEnvelope } from '../../application/budget';
import { shortDate, todayISO } from '../../domain/dates';
import { IconChevronLeft, IconClose, IconUp, IconChevronDown } from '../components/Icons';
import { monthName } from './BudgetPage';
import { EmojiPicker } from '../components/EmojiPicker';

/** Un sobre: cuánto queda, los gastos apuntados y apuntar uno nuevo. */
export function EnvelopePage() {
  const { month = '', id = '' } = useParams();
  const { data, run } = useStore();
  const navigate = useNavigate();
  const list = monthOf(data, month).envelopes;
  const index = list.findIndex((e) => e.id === id);
  const e = list[index];

  const today = todayISO();
  const defaultDay = today.startsWith(month) ? today : `${month}-01`;
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [day, setDay] = useState(defaultDay);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(e?.name ?? '');
  const [planned, setPlanned] = useState(e ? String(e.planned).replace('.', ',') : '');
  const [emoji, setEmoji] = useState(e?.emoji ?? '');
  const [envNote, setEnvNote] = useState(e?.note ?? '');

  const back = () => navigate(month === today.slice(0, 7) ? '/dinero' : `/dinero?mes=${month}`);
  if (!e) {
    return <div className="page"><p className="muted">Este sobre ya no existe.</p><Link to="/dinero" className="btn">Volver</Link></div>;
  }

  const spent = spentOf(e);
  const left = Math.round((e.planned - spent) * 100) / 100;
  const over = left < 0;
  const value = parseEuros(amount);
  const expenses = [...e.expenses].sort((a, b) => b.date.localeCompare(a.date));

  const add = () => {
    if (value === null || value === 0) return;
    run(addExpense(month, e.id, { amount: value, note: note.trim(), date: day }));
    setAmount(''); setNote('');
  };

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <div className="topbar">
        <button className="round-btn" aria-label="Volver a los sobres" onClick={back}><IconChevronLeft s={22} /></button>
        <span className="grow" />
        <span className="label-caps" style={{ color: 'var(--muted)', textTransform: 'uppercase' }}>{monthName(month)} {month.slice(0, 4)}</span>
      </div>
      <div className="title-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
        <h1 className="serif" style={{ fontSize: 36 }}>{e.emoji && <span className="env-emoji big" aria-hidden="true">{e.emoji}</span>}{e.name}</h1>
        {e.note && <span className="env-note">{e.note}</span>}
      </div>

      <main className="stack">
        <section className="stat lav" aria-label="Cómo va el sobre">
          <span className="label-caps" style={{ color: 'var(--accent-ink)' }}>{over ? 'Te has pasado' : 'Te quedan'}</span>
          <span className="big" style={{ color: over ? 'var(--p-alta)' : 'var(--accent-deep)' }}>{euros(Math.abs(left))}</span>
          <div className="bar"><div style={{ width: `${e.planned ? Math.min(100, (spent / e.planned) * 100) : spent ? 100 : 0}%`, background: over ? 'var(--p-alta)' : undefined }} /></div>
          <span style={{ fontSize: 14, color: 'var(--accent-deep)' }}>Gastado {euros(spent)} de {euros(e.planned)}</span>
        </section>

        <form className="card" aria-label="Apuntar un gasto" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); add(); }}>
          <span className="label-caps">Apuntar un gasto</span>
          <label className="money-field">
            <input className="input" inputMode="decimal" placeholder="0" aria-label="Cantidad" value={amount} onChange={(ev) => setAmount(ev.target.value.replace(/[^\d.,]/g, ''))} />
            <span>€</span>
          </label>
          <input className="input small" placeholder="¿En qué? (opcional)" aria-label="Concepto" value={note} onChange={(ev) => setNote(ev.target.value)} />
          <label className="row-inline"><span>Día</span>
            <input type="date" className="input small" style={{ width: 'auto' }} aria-label="Día del gasto" value={day} min={`${month}-01`} max={`${month}-31`} onChange={(ev) => ev.target.value && setDay(ev.target.value)} />
          </label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="chip-btn" type="submit" style={{ background: 'var(--accent)', color: '#fff' }} disabled={!value}>Apuntar</button>
            {e.expenses.length === 0 && e.planned > 0 && (
              <button className="chip-btn" type="button" onClick={() => run(addExpense(month, e.id, { amount: e.planned, note: 'Pagado entero', date: day }))}>
                Pagado entero ({euros(e.planned)})
              </button>
            )}
          </div>
        </form>

        <section className="section" aria-label="Gastos">
          <span className="pill grey">Gastos ({e.expenses.length})</span>
          {expenses.length === 0 && <p className="muted" style={{ margin: '0 4px', fontSize: 14 }}>Aún no has apuntado gastos en este sobre.</p>}
          {expenses.length > 0 && (
            <div className="checklist">
              {expenses.map((x) => (
                <div key={x.id} className="check-row expense-row">
                  <span className="ex-date">{shortDate(x.date)}</span>
                  <span className="ex-note">{x.note || '—'}</span>
                  <b>{euros(x.amount)}</b>
                  <button type="button" className="mini" aria-label={`Borrar el gasto de ${euros(x.amount)}`}
                    onClick={() => { if (window.confirm(`¿Borrar el gasto de ${euros(x.amount)}${x.note ? ` (${x.note})` : ''}?`)) run(deleteExpense(month, e.id, x.id)); }}>
                    <IconClose s={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {editing ? (
          <section className="card" aria-label="Cambiar el sobre" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input className="input" aria-label="Nombre del sobre" value={name} onChange={(ev) => setName(ev.target.value)} />
            <input className="input small" placeholder="Nota para ti (p. ej. en qué cuenta está)" aria-label="Nota del sobre" value={envNote} onChange={(ev) => setEnvNote(ev.target.value)} />
            <label className="money-field">
              <input className="input" inputMode="decimal" aria-label="Dinero para este mes" value={planned} onChange={(ev) => setPlanned(ev.target.value.replace(/[^\d.,]/g, ''))} />
              <span>€ este mes</span>
            </label>
            <span className="label-caps">Icono</span>
            <EmojiPicker value={emoji} onChange={setEmoji} />
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="chip-btn" style={{ background: 'var(--accent)', color: '#fff' }} disabled={!name.trim() || parseEuros(planned) === null}
                onClick={() => { run(updateEnvelope(month, e.id, { name: name.trim(), planned: parseEuros(planned)!, emoji: emoji.trim(), note: envNote.trim() })); setEditing(false); }}>Guardar</button>
              <button className="chip-btn" onClick={() => { setName(e.name); setPlanned(String(e.planned).replace('.', ',')); setEmoji(e.emoji ?? ''); setEnvNote(e.note ?? ''); setEditing(false); }}>Cancelar</button>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="muted" style={{ fontSize: 14, flex: 1 }}>Orden en la lista</span>
              <button className="mini" aria-label="Subir" disabled={index === 0} onClick={() => run(moveEnvelope(month, e.id, -1))}><IconUp /></button>
              <button className="mini" aria-label="Bajar" disabled={index === list.length - 1} onClick={() => run(moveEnvelope(month, e.id, 1))}><IconChevronDown s={16} /></button>
            </div>
            <button className="btn ghost" onClick={() => {
              if (window.confirm(`¿Borrar el sobre «${e.name}» de ${monthName(month)}${e.expenses.length ? ` y sus ${e.expenses.length} gastos` : ''}? No se puede deshacer.`)) { run(deleteEnvelope(month, e.id)); back(); }
            }}>Borrar sobre</button>
          </section>
        ) : (
          <button className="chip-btn" style={{ alignSelf: 'flex-start', background: 'var(--accent)', color: '#fff' }} onClick={() => setEditing(true)}>Editar</button>
        )}
      </main>
    </div>
  );
}
