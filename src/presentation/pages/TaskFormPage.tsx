import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { addTask, deleteTask, setChecklist, updateTask, type TaskPartInput } from '../../application/planning';
import { newId } from '../../application/data';
import { longDate, prettyDuration, todayISO } from '../../domain/dates';
import type { CheckItem, Priority } from '../../domain/entities';
import { IconCheck, IconClose } from '../components/Icons';

const DURATIONS = [10, 15, 30, 60];
const PRIORITIES: { key: Priority; label: string }[] = [
  { key: 'alta', label: 'Alta' },
  { key: 'media', label: 'Media' },
  { key: 'baja', label: 'Baja' },
];

/** "17:00" + 240 → "21:00" (da la vuelta a medianoche). */
function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Minutos de una hora a otra; si la de fin es antes, se entiende que acaba al día siguiente. */
function minutesBetween(start: string, end: string): number {
  const [h1, m1] = start.split(':').map(Number);
  const [h2, m2] = end.split(':').map(Number);
  const diff = h2 * 60 + m2 - (h1 * 60 + m1);
  return diff > 0 ? diff : diff + 1440;
}

export function TaskFormPage() {
  const { data, run } = useStore();
  const navigate = useNavigate();
  const { id } = useParams();
  const [params] = useSearchParams();
  const editing = id ? data.tasks.find((t) => t.id === id) : undefined;

  const [isEvent, setIsEvent] = useState(editing ? !!editing.event : params.get('tipo') === 'evento');
  const [title, setTitle] = useState(editing?.title ?? '');
  const [noDate, setNoDate] = useState(editing ? editing.date === null : params.get('sinfecha') === '1');
  const [date, setDate] = useState(editing?.date ?? params.get('dia') ?? todayISO());
  const [noTime, setNoTime] = useState(editing ? editing.time === null : false);
  const [time, setTime] = useState(editing?.time ?? '09:00');
  const [duration, setDuration] = useState<number | null>(editing ? editing.duration : null);
  // Eventos: hora de fin (la duración se calcula sola).
  const [end, setEnd] = useState(() => addMinutes(editing?.time ?? '09:00', editing?.duration ? editing.duration : 60));
  const [otherDuration, setOtherDuration] = useState(editing?.duration != null && !DURATIONS.includes(editing.duration));
  const [priority, setPriority] = useState<Priority>(editing?.priority ?? 'media');
  const [parts, setParts] = useState<TaskPartInput[]>([]);
  // Tarea nueva: la lista se guarda al pulsar Guardar. Tarea ya creada: cada cambio se guarda al momento.
  const [draftList, setDraftList] = useState<CheckItem[]>([]);
  const list = editing ? editing.checklist ?? [] : draftList;
  const changeList = (next: CheckItem[]) => (editing ? run(setChecklist(editing.id, next)) : setDraftList(next));

  if (id && !editing) {
    return <div className="page"><p className="muted">Esta tarea ya no existe.</p><button className="btn" onClick={() => navigate('/plan')}>Volver</button></div>;
  }

  const back = (day: string | null) => navigate(!day || day === todayISO() ? '/plan' : `/plan?dia=${day}`);
  const finalDate = noDate && !isEvent ? null : date;

  const save = () => {
    const t = finalDate === null || noTime ? null : time;
    const clean = list.filter((c) => c.text.trim()); // si es evento, la lista se guarda pero no se enseña
    const dur = isEvent ? (t ? minutesBetween(t, end) : null) : duration;
    if (editing) {
      run(updateTask(editing.id, { title: title.trim(), date: finalDate, time: t, duration: dur, priority, checklist: clean, event: isEvent }));
    } else {
      run(addTask({ title, date: finalDate, time: t, duration: dur, priority, parts: isEvent ? [] : parts, checklist: isEvent ? [] : clean, event: isEvent }));
    }
    back(finalDate);
  };

  const remove = () => {
    if (!editing) return;
    if (!window.confirm(`¿Borrar «${editing.title}»?`)) return;
    run(deleteTask(editing.id));
    back(editing.date);
  };

  const setPart = (i: number, patch: Partial<TaskPartInput>) => setParts((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <div className="topbar">
        <h2 className="sheet-title" style={{ flex: 1 }}>{isEvent ? (editing ? 'Evento' : 'Nuevo evento') : (editing ? 'Tarea' : 'Nueva tarea')}</h2>
        <button className="round-btn" aria-label="Cerrar sin guardar" onClick={() => back(editing ? editing.date : finalDate)}><IconClose /></button>
      </div>

      <div className="stack" style={{ gap: 16 }}>
        <div className="seg" role="group" aria-label="Tarea o evento" style={{ alignSelf: 'flex-start' }}>
          <button type="button" className={!isEvent ? 'on' : ''} aria-pressed={!isEvent} onClick={() => setIsEvent(false)}>Tarea</button>
          <button type="button" className={isEvent ? 'on' : ''} aria-pressed={isEvent} onClick={() => setIsEvent(true)}>Evento</button>
        </div>
        {isEvent && <p className="hint" style={{ margin: '-6px 0 0', fontSize: 13 }}>Algo con hora que no hay que marcar como hecho, como una clase o una cita.</p>}
        <input className="input" placeholder={isEvent ? '¿Qué tienes?' : '¿Qué vas a hacer?'} aria-label="Nombre" value={title} autoFocus={!editing} onChange={(e) => setTitle(e.target.value)} />

        <div className="group">
          {!isEvent && <div className="row">
            <span>Sin día todavía</span>
            <button type="button" role="switch" aria-checked={noDate} aria-label="Sin día todavía" className={`switch ${noDate ? 'on' : ''}`} onClick={() => setNoDate(!noDate)}><span /></button>
          </div>}
          {finalDate !== null && <label className="row"><span>Día</span><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Día" /></label>}
          {finalDate !== null && !noTime && !isEvent && <label className="row"><span>Hora</span><input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} aria-label="Hora" /></label>}
          {isEvent && !noTime && (
            <>
              <label className="row"><span>Empieza</span><input type="time" value={time} aria-label="Hora de inicio"
                onChange={(e) => { if (!e.target.value) return; setEnd(addMinutes(e.target.value, minutesBetween(time, end))); setTime(e.target.value); }} /></label>
              <label className="row"><span>Termina</span><input type="time" value={end} aria-label="Hora de fin" onChange={(e) => e.target.value && setEnd(e.target.value)} /></label>
            </>
          )}
          {!isEvent && <div className="col">
            <span>Duración</span>
            <div className="chips">
              {DURATIONS.map((m) => (
                <button key={m} type="button" className={`chip ${!otherDuration && duration === m ? 'on' : ''}`} aria-pressed={!otherDuration && duration === m}
                  onClick={() => { setOtherDuration(false); setDuration(duration === m && !otherDuration ? null : m); }}>{prettyDuration(m)}</button>
              ))}
              <button type="button" className={`chip ${otherDuration ? 'on' : ''}`} aria-pressed={otherDuration}
                onClick={() => { setOtherDuration(!otherDuration); if (otherDuration) setDuration(null); }}>Otra</button>
            </div>
            {otherDuration && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                <input type="number" min={1} inputMode="numeric" className="input small" style={{ width: 110, textAlign: 'center' }} aria-label="Minutos"
                  value={duration ?? ''} onChange={(e) => setDuration(e.target.value ? Math.max(1, Number(e.target.value)) : null)} /> minutos
              </label>
            )}
          </div>}
          {!isEvent && <div className="col">
            <span>Prioridad</span>
            <div className="chips">
              {PRIORITIES.map((p) => (
                <button key={p.key} type="button" className={`chip p ${p.key} ${priority === p.key ? 'on' : ''}`} aria-pressed={priority === p.key} onClick={() => setPriority(p.key)}>{p.label}</button>
              ))}
            </div>
          </div>}
          {finalDate !== null && (
            <div className="row">
              <span>Sin hora por ahora</span>
              <button type="button" role="switch" aria-checked={noTime} aria-label="Sin hora por ahora" className={`switch ${noTime ? 'on' : ''}`} onClick={() => setNoTime(!noTime)}><span /></button>
            </div>
          )}
        </div>

        {!isEvent && <Checklist items={list} onChange={changeList} />}

        {editing?.group && (
          <p className="hint" style={{ fontSize: 14 }}>
            Es la parte {editing.group.index} de {editing.group.total} de «{editing.group.name}». Las demás partes se cambian por separado.
          </p>
        )}

        {!editing && !isEvent && finalDate !== null && (
          <div className="section">
            <span className="pill grey">Más partes ({parts.length})</span>
            <p className="hint">Para tareas que se hacen en dos momentos, como poner una lavadora y tenderla.</p>
            {parts.map((p, i) => (
              <div key={i} className="part">
                <div className="part-head">
                  <input className="input small" placeholder={`Parte ${i + 2}`} aria-label={`Nombre de la parte ${i + 2}`} autoFocus value={p.title} onChange={(e) => setPart(i, { title: e.target.value })} />
                  <button type="button" className="mini" aria-label={`Quitar la parte ${i + 2}`} onClick={() => setParts((ps) => ps.filter((_, j) => j !== i))}><IconClose s={14} /></button>
                </div>
                <div className="part-row">
                  <label>Día<input type="date" value={p.date ?? ''} onChange={(e) => e.target.value && setPart(i, { date: e.target.value })} /></label>
                  <label>Hora<input type="time" value={p.time ?? ''} onChange={(e) => setPart(i, { time: e.target.value || null })} /></label>
                  <label>Duración
                    <select value={p.duration ?? ''} onChange={(e) => setPart(i, { duration: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">—</option>
                      {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{prettyDuration(m)}</option>)}
                    </select>
                  </label>
                </div>
              </div>
            ))}
            <button type="button" className="empty" onClick={() => setParts((ps) => [...ps, { title: '', date, time: null, duration: null }])}>
              <span>Añadir otra parte con su hora</span><span className="plus">+</span>
            </button>
          </div>
        )}

        <button className="btn" disabled={!title.trim()} onClick={save}>Guardar</button>
        {editing && <button className="btn ghost" onClick={remove}>{isEvent ? 'Borrar evento' : 'Borrar tarea'}</button>}
        {!editing && <p className="hint" style={{ textAlign: 'center' }}>{finalDate === null ? 'Sin día todavía' : `${longDate(date)}${noTime ? ' · sin hora' : ''}`}</p>}
      </div>
    </div>
  );
}

/** Lista opcional con casillas: subtareas, compra, cosas que llevar… */
function Checklist({ items, onChange }: { items: CheckItem[]; onChange: (next: CheckItem[]) => void }) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const add = () => {
    const item = { id: newId(), text: '', done: false };
    setFocusId(item.id);
    onChange([...items, item]);
  };
  const patch = (id: string, p: Partial<CheckItem>) => onChange(items.map((c) => (c.id === id ? { ...c, ...p } : c)));

  if (!items.length) {
    return <button type="button" className="empty" onClick={add}><span>Añadir lista</span><span className="plus">+</span></button>;
  }
  const done = items.filter((c) => c.done && c.text.trim()).length;
  const total = items.filter((c) => c.text.trim()).length;
  return (
    <section className="section" aria-label="Lista">
      <span className="pill grey">Lista · {done} de {total}</span>
      <div className="checklist">
        {items.map((c) => (
          <div key={c.id} className={`check-row ${c.done ? 'done' : ''}`}>
            <button type="button" className={`check ${c.done ? 'on' : ''}`} aria-pressed={c.done} aria-label={c.done ? `Desmarcar «${c.text}»` : `Marcar «${c.text}»`}
              onClick={() => patch(c.id, { done: !c.done })}>{c.done && <IconCheck />}</button>
            <input className="plain-line" value={c.text} placeholder="Escribe…" aria-label="Elemento de la lista" autoFocus={c.id === focusId}
              onChange={(e) => patch(c.id, { text: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
            <button type="button" className="mini" aria-label={`Quitar «${c.text}»`} onClick={() => onChange(items.filter((x) => x.id !== c.id))}><IconClose s={14} /></button>
          </div>
        ))}
        <button type="button" className="add-line" onClick={add}>+ Añadir otra</button>
      </div>
    </section>
  );
}
