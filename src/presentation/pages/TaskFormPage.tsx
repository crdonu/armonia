import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { addTask, deleteTask, updateTask, type TaskPartInput } from '../../application/planning';
import { longDate, prettyDuration, todayISO } from '../../domain/dates';
import type { Priority } from '../../domain/entities';
import { IconClose } from '../components/Icons';

const DURATIONS = [10, 15, 30, 60];
const PRIORITIES: { key: Priority; label: string }[] = [
  { key: 'alta', label: 'Alta' },
  { key: 'media', label: 'Media' },
  { key: 'baja', label: 'Baja' },
];

export function TaskFormPage() {
  const { data, run } = useStore();
  const navigate = useNavigate();
  const { id } = useParams();
  const [params] = useSearchParams();
  const editing = id ? data.tasks.find((t) => t.id === id) : undefined;

  const [title, setTitle] = useState(editing?.title ?? '');
  const [date, setDate] = useState(editing?.date ?? params.get('dia') ?? todayISO());
  const [noTime, setNoTime] = useState(editing ? editing.time === null : false);
  const [time, setTime] = useState(editing?.time ?? '09:00');
  const [duration, setDuration] = useState<number | null>(editing ? editing.duration : null);
  const [otherDuration, setOtherDuration] = useState(editing?.duration != null && !DURATIONS.includes(editing.duration));
  const [priority, setPriority] = useState<Priority>(editing?.priority ?? 'media');
  const [parts, setParts] = useState<TaskPartInput[]>([]);

  if (id && !editing) {
    return <div className="page"><p className="muted">Esta tarea ya no existe.</p><button className="btn" onClick={() => navigate('/plan')}>Volver</button></div>;
  }

  const back = (day: string) => navigate(day === todayISO() ? '/plan' : `/plan?dia=${day}`);

  const save = () => {
    const t = noTime ? null : time;
    if (editing) {
      run(updateTask(editing.id, { title: title.trim(), date, time: t, duration, priority }));
    } else {
      run(addTask({ title, date, time: t, duration, priority, parts }));
    }
    back(date);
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
        <h2 className="sheet-title" style={{ flex: 1 }}>{editing ? 'Tarea' : 'Nueva tarea'}</h2>
        <button className="round-btn" aria-label="Cerrar sin guardar" onClick={() => back(editing?.date ?? date)}><IconClose /></button>
      </div>

      <div className="stack" style={{ gap: 16 }}>
        <input className="input" placeholder="¿Qué vas a hacer?" aria-label="Nombre de la tarea" value={title} autoFocus={!editing} onChange={(e) => setTitle(e.target.value)} />

        <div className="group">
          <label className="row"><span>Día</span><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Día" /></label>
          {!noTime && <label className="row"><span>Hora</span><input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} aria-label="Hora" /></label>}
          <div className="col">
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
          </div>
          <div className="col">
            <span>Prioridad</span>
            <div className="chips">
              {PRIORITIES.map((p) => (
                <button key={p.key} type="button" className={`chip p ${p.key} ${priority === p.key ? 'on' : ''}`} aria-pressed={priority === p.key} onClick={() => setPriority(p.key)}>{p.label}</button>
              ))}
            </div>
          </div>
          <div className="row">
            <span>Sin hora por ahora</span>
            <button type="button" role="switch" aria-checked={noTime} aria-label="Sin hora por ahora" className={`switch ${noTime ? 'on' : ''}`} onClick={() => setNoTime(!noTime)}><span /></button>
          </div>
        </div>

        {editing?.group && (
          <p className="hint" style={{ fontSize: 14 }}>
            Es la parte {editing.group.index} de {editing.group.total} de «{editing.group.name}». Las demás partes se cambian por separado.
          </p>
        )}

        {!editing && (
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
                  <label>Día<input type="date" value={p.date} onChange={(e) => e.target.value && setPart(i, { date: e.target.value })} /></label>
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
        {editing && <button className="btn ghost" onClick={remove}>Borrar tarea</button>}
        {!editing && <p className="hint" style={{ textAlign: 'center' }}>{longDate(date)}{noTime ? ' · sin hora' : ''}</p>}
      </div>
    </div>
  );
}
