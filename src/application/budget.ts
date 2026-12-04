// Casos de uso del Presupuesto: sobres por mes y los gastos de cada sobre.
import type { AppData, BudgetMonth, Envelope, Expense, Income } from '../domain/entities';
import { newId } from './data';

const EMPTY: BudgetMonth = { envelopes: [] };

export function monthOf(d: AppData, month: string): BudgetMonth {
  return d.budget.months[month] ?? EMPTY;
}

const withMonth = (d: AppData, month: string, f: (m: BudgetMonth) => BudgetMonth): AppData => ({
  ...d,
  budget: { ...d.budget, months: { ...d.budget.months, [month]: f(monthOf(d, month)) } },
});

const withEnvelope = (d: AppData, month: string, id: string, f: (e: Envelope) => Envelope): AppData =>
  withMonth(d, month, (m) => ({ ...m, envelopes: m.envelopes.map((e) => (e.id === id ? f(e) : e)) }));

/** "2026-12" → "2026-11" */
export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ---------- Sobres ----------

export function addEnvelope(month: string, id: string, name: string, planned: number, extra: Pick<Envelope, 'emoji' | 'note'> = {}) {
  return (d: AppData) => withMonth(d, month, (m) => ({ ...m, envelopes: [...m.envelopes, { id, name: name.trim(), planned, ...clean(extra), expenses: [] }] }));
}

export function updateEnvelope(month: string, id: string, patch: Partial<Pick<Envelope, 'name' | 'planned' | 'emoji' | 'note'>>) {
  return (d: AppData) => withEnvelope(d, month, id, (e) => ({ ...e, ...patch }));
}

export function deleteEnvelope(month: string, id: string) {
  return (d: AppData) => withMonth(d, month, (m) => ({ ...m, envelopes: m.envelopes.filter((e) => e.id !== id) }));
}

export function moveEnvelope(month: string, id: string, dir: -1 | 1) {
  return (d: AppData) => withMonth(d, month, (m) => {
    const list = [...m.envelopes];
    const i = list.findIndex((e) => e.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return m;
    [list[i], list[j]] = [list[j], list[i]];
    return { ...m, envelopes: list };
  });
}

/** Copia los sobres de otro mes (nombre y cantidad prevista), sin sus gastos. */
export function copyEnvelopes(from: string, to: string) {
  return (d: AppData) => withMonth(d, to, (m) => ({
    ...m,
    incomes: [...incomesOf(m), ...incomesOf(monthOf(d, from)).map((x) => ({ ...x, id: newId() }))],
    envelopes: [...m.envelopes, ...monthOf(d, from).envelopes.map((e) => ({ id: newId(), name: e.name, planned: e.planned, ...clean({ emoji: e.emoji, note: e.note }), expenses: [] }))],
  }));
}

// ---------- Gastos ----------

export function addExpense(month: string, envelopeId: string, expense: Omit<Expense, 'id'>) {
  return (d: AppData) => withEnvelope(d, month, envelopeId, (e) => ({ ...e, expenses: [...e.expenses, { id: newId(), ...expense }] }));
}

export function deleteExpense(month: string, envelopeId: string, expenseId: string) {
  return (d: AppData) => withEnvelope(d, month, envelopeId, (e) => ({ ...e, expenses: e.expenses.filter((x) => x.id !== expenseId) }));
}

// ---------- Cuentas ----------

export const spentOf = (e: Envelope) => round(e.expenses.reduce((s, x) => s + x.amount, 0));

export function totals(m: BudgetMonth) {
  const planned = round(m.envelopes.reduce((s, e) => s + e.planned, 0));
  const spent = round(m.envelopes.reduce((s, e) => s + spentOf(e), 0));
  return { planned, spent, left: round(planned - spent) };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** "12,5" o "12.50" → 12.5; vacío o no válido → null. */
export function parseEuros(text: string): number | null {
  const n = parseFloat(text.replace(/\s|€/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? round(n) : null;
}

const fmt = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
/** 12.5 → "12,5 €" */
export function euros(n: number): string {
  return `${fmt.format(n)} €`;
}

/** Quita el emoji o la nota si están vacíos. */
function clean(extra: Pick<Envelope, 'emoji' | 'note'>): Pick<Envelope, 'emoji' | 'note'> {
  const out: Pick<Envelope, 'emoji' | 'note'> = {};
  if (extra.emoji?.trim()) out.emoji = extra.emoji.trim();
  if (extra.note?.trim()) out.note = extra.note.trim();
  return out;
}

// ---------- Ingresos ----------

export const incomesOf = (m: BudgetMonth): Income[] => m.incomes ?? [];

export function addIncome(month: string, name: string, amount: number, note = '') {
  return (d: AppData) => withMonth(d, month, (m) => ({
    ...m,
    incomes: [...incomesOf(m), { id: newId(), name: name.trim(), amount, ...(note.trim() ? { note: note.trim() } : {}) }],
  }));
}

export function updateIncome(month: string, id: string, patch: Partial<Pick<Income, 'name' | 'amount' | 'note'>>) {
  return (d: AppData) => withMonth(d, month, (m) => ({ ...m, incomes: incomesOf(m).map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
}

export function deleteIncome(month: string, id: string) {
  return (d: AppData) => withMonth(d, month, (m) => ({ ...m, incomes: incomesOf(m).filter((x) => x.id !== id) }));
}

/** Lo que suman los ingresos frente a lo que suman los sobres. */
export function incomeTotals(m: BudgetMonth) {
  const needed = totals(m).planned;
  const income = round(incomesOf(m).reduce((s, x) => s + x.amount, 0));
  return { needed, income, missing: round(needed - income) };
}
