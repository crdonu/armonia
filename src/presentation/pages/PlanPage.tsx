import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { datesWithTasks, overdueTasks, tasksOfDay, toggleDone, updateTask, type Moment } from '../../application/planning';
import { MONTH_SHORT, WEEK_LETTERS, dayName, dayNumber, fromISO, prettyDuration, prettyTime, shortDate, todayISO, weekDays } from '../../domain/dates';
import type { Task } from '../../domain/entities';
import { CalendarDialog } from '../components/CalendarDialog';
import { IconAlert, IconCheck, IconChevronDown, IconGear, IconPlus } from '../components/Icons';

const MOMENTS: { key: Moment; label: string; icon: string; empty: string }[] = [
  { key: 'sinHora', label: 'Sin hora todavía', icon: '◷', empty: '' },
  { key: 'manana', label: 'Mañana', icon: '☼', empty: '¿Algo para esta mañana?' },
  { key: 'tarde', label: 'Tarde', icon: '☀', empty: '¿Algo para esta tarde?' },
  { key: 'noche', label: 'Noche', icon: '☾', empty: '¿Algo para esta noche?' },
];

export function PlanPage() {
  const { data, run } = useStore();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const today = todayISO();
  const day = params.get('dia') ?? today;
  const setDay = (iso: string) => setParams(iso === today ? {} : { dia: iso }, { replace: true });
  const [calendar, setCalendar] = useState(false);
  const [closed, setClosed] = useState<Set<Moment>>(new Set());
  const [showOverdue, setShowOverdue] = useState(false);

  const groups = tasksOfDay(data, day);
  const marked = datesWithTasks(data);
  const overdue = day === today ? overdueTasks(data, today) : [];
  const d = fromISO(day);

  const toggleSection = (m: Moment) => setClosed((s) => {
    const n = new Set(s);
    if (n.has(m)) n.delete(m); else n.add(m);
    return n;
  });

  return (
    <div className="page">
      <div className="topbar">
        {day !== today && <button className="chip-btn" onClick={() => setDay(today)}>Hoy</button>}
        <span className="grow" />
        <Link to="/ajustes" className="round-btn" aria-label="Ajustes"><IconGear /></Link>
        <Link to={`/plan/nueva?dia=${day}`} className="round-btn" aria-label="Nueva tarea"><IconPlus /></Link>
      </div>

      <div className="title-row">
        <h1 className="serif">{dayName(day)}</h1>
        <button className="month-link" onClick={() => setCalendar(true)} aria-label="Abrir el calendario del mes">
          {MONTH_SHORT[d.getMonth()]} {d.getFullYear()} <IconChevronDown s={16} />
        </button>
      </div>

      <div className="week" role="group" aria-label="Semana">
        {weekDays(day).map((iso, i) => (
          <button key={iso} className={[iso === day ? 'on' : '', iso === today ? 'today' : ''].join(' ')} aria-pressed={iso === day} onClick={() => setDay(iso)}
            aria-label={`${dayName(iso)} ${dayNumber(iso)}`}>
            <span className="l">{WEEK_LETTERS[i].toLowerCase()}</span>
            <span className="n">{dayNumber(iso)}</span>
            {marked.has(iso) && iso !== day && <i className="dot" />}
          </button>
        ))}
      </div>

      <main className="stack">
        {overdue.length > 0 && (
          <div className="notice">
            <button className="notice-head" onClick={() => setShowOverdue((v) => !v)} aria-expanded={showOverdue}>
              <IconAlert />
              <span style={{ flex: 1 }}>{overdue.length === 1 ? 'Tienes 1 tarea sin hacer de días anteriores' : `Tienes ${overdue.length} tareas sin hacer de días anteriores`}</span>
              <IconChevronDown s={16} />
            </button>
            {showOverdue && overdue.map((t) => (
              <div key={t.id} className="notice-item">
                <button className="check" aria-label={`Marcar «${t.title}» como hecha`} onClick={() => run(toggleDone(t.id))} />
                <span className="body">{t.title}<small>{shortDate(t.date)}{t.time ? ` · ${prettyTime(t.time)}` : ''}</small></span>
                <button className="small-btn" onClick={() => run(updateTask(t.id, { date: today }))}>Pasar a hoy</button>
              </div>
            ))}
          </div>
        )}

        {MOMENTS.map((m) => {
          const list = groups[m.key];
          if (m.key === 'sinHora' && !list.length) return null;
          const isClosed = closed.has(m.key);
          return (
            <section key={m.key} className="section" aria-label={m.label}>
              <button className={`pill ${m.key} ${isClosed ? 'closed' : ''}`} onClick={() => toggleSection(m.key)} aria-expanded={!isClosed}>
                <span aria-hidden="true" style={{ fontSize: 15 }}>{m.icon}</span>{m.label} ({list.length})<IconChevronDown />
              </button>
              {!isClosed && (list.length === 0
                ? <Link to={`/plan/nueva?dia=${day}`} className="empty"><span>{m.empty}</span><span className="plus">+</span></Link>
                : list.map((t) => <TaskCard key={t.id} task={t} onOpen={() => navigate(`/plan/tarea/${t.id}`)} onToggle={() => run(toggleDone(t.id))} />))}
            </section>
          );
        })}
      </main>

      {calendar && (
        <CalendarDialog selected={day} marked={marked} onClose={() => setCalendar(false)} onPick={(iso) => { setDay(iso); setCalendar(false); }} />
      )}
    </div>
  );
}

function TaskCard({ task: t, onOpen, onToggle }: { task: Task; onOpen: () => void; onToggle: () => void }) {
  const meta: string[] = [];
  if (t.time) meta.push(prettyTime(t.time));
  else meta.push('Toca para ponerle hora');
  if (t.duration) meta.push(prettyDuration(t.duration));
  if (t.group) meta.push(t.group.index === 1 ? `1 de ${t.group.total}` : `${t.group.index} de ${t.group.total} · ${t.group.name}`);
  return (
    <div className="row-card">
      <button onClick={onOpen} style={{ all: 'unset', flex: 1, minWidth: 0, cursor: 'pointer' }} aria-label={`Abrir «${t.title}»`}>
        <span className="body">
          <span className={`t ${t.done ? 'done' : ''}`}>{t.title}</span>
          <span className="meta"><span className={`prio ${t.priority}`}>{t.priority}</span>{meta.join(' · ')}</span>
        </span>
      </button>
      <button className={`check ${t.done ? 'on' : ''}`} onClick={onToggle} aria-label={t.done ? 'Marcar como no hecha' : 'Marcar como hecha'} aria-pressed={t.done}>
        {t.done && <IconCheck />}
      </button>
    </div>
  );
}
