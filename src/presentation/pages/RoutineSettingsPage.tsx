import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { addDay, deleteDay, deleteExercise, emptyExercise, moveExercise, renameDay, saveExercise, setGoals, setZones } from '../../application/sport';
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconClose, IconUp } from '../components/Icons';
import { importRoutine, parseRoutine, type ParsedDay } from '../../application/routineImport';

/** Número con botones − y + (más fácil que escribir en el móvil). */
function Stepper({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <span className="stepper">
      <button type="button" aria-label={`Menos ${label}`} disabled={value <= min} onClick={() => set(value - step)}>−</button>
      <b aria-live="polite">{value}</b>
      <button type="button" aria-label={`Más ${label}`} disabled={value >= max} onClick={() => set(value + step)}>+</button>
    </span>
  );
}

/** Pegar una rutina escrita (Día 1, ejercicios numerados…) y añadirla de una vez. */
function PasteRoutine({ existing, onImport }: { existing: string[]; onImport: (days: ParsedDay[]) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [done, setDone] = useState('');
  const parsed = parseRoutine(text);
  const replaced = parsed.filter((p) => existing.some((n) => n.trim().toLowerCase() === p.name.trim().toLowerCase())).map((p) => p.name);

  if (!open) {
    return (
      <>
        {done && <p className="hint" role="status" style={{ margin: 0 }}>{done}</p>}
        <button className="empty" onClick={() => { setOpen(true); setDone(''); }}><span>Pegar una rutina escrita</span><span className="plus">+</span></button>
      </>
    );
  }
  const count = parsed.reduce((n, d) => n + d.exercises.length, 0);
  return (
    <section className="card" aria-label="Pegar una rutina escrita" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span style={{ fontFamily: 'var(--serif)', fontSize: 22 }}>Pegar una rutina</span>
      <p className="hint" style={{ margin: 0, fontSize: 13 }}>Una línea con el día («Día 1») y debajo un ejercicio por línea: nombre – series × repeticiones – peso.</p>
      <textarea className="input" style={{ minHeight: 160 }} aria-label="Texto de la rutina" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
      {parsed.map((d) => (
        <div key={d.name} className="sd-log">
          <b>{d.name}</b>
          {d.exercises.map((e, i) => (
            <span key={i}>{e.name} · {e.sets} × {e.reps || '—'}{e.startKg ? ` · ${e.startKg} kg${e.mode === 'mano' ? ' por mano' : ''}` : ''}</span>
          ))}
        </div>
      ))}
      {replaced.length > 0 && <p className="hint" style={{ margin: 0, fontSize: 13 }}>Ya tienes {replaced.join(', ')}: sus ejercicios se cambiarán por estos. Tus entrenos guardados no se tocan.</p>}
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn" style={{ flex: 1 }} disabled={!count} onClick={() => {
          onImport(parsed);
          setDone(`Añadidos ${parsed.length} ${parsed.length === 1 ? 'día' : 'días'} con ${count} ejercicios.`);
          setText(''); setOpen(false);
        }}>{count ? `Añadir ${count} ejercicios` : 'Añadir'}</button>
        <button className="chip-btn" onClick={() => { setText(''); setOpen(false); }}>Cancelar</button>
      </div>
    </section>
  );
}

export function RoutineSettingsPage() {
  const { data, run } = useStore();
  const navigate = useNavigate();
  const s = data.sport;
  const [zone, setZone] = useState('');

  const newExercise = (dayId: string) => {
    const ex = emptyExercise();
    run(saveExercise(dayId, ex));
    navigate(`/deporte/rutina/${dayId}/${ex.id}?nuevo=1`);
  };

  const addZone = () => {
    const z = zone.trim();
    if (!z || s.zones.some((x) => x.toLowerCase() === z.toLowerCase())) return;
    run(setZones([...s.zones, z]));
    setZone('');
  };

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <div className="topbar">
        <Link to="/deporte" className="round-btn" aria-label="Volver"><IconChevronLeft s={22} /></Link>
      </div>
      <div className="title-row"><h1 className="serif" style={{ fontSize: 36 }}>Mi rutina</h1></div>

      <main className="stack">
        {s.days.map((day) => (
          <section key={day.id} className="card" aria-label={day.name} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input className="input small" style={{ flex: 1, fontFamily: 'var(--serif)', fontSize: 22, background: 'transparent', padding: 0 }}
                aria-label="Nombre del día" value={day.name} onChange={(e) => run(renameDay(day.id, e.target.value))} />
              <button className="mini" aria-label={`Borrar ${day.name}`}
                onClick={() => { if (window.confirm(`¿Borrar «${day.name}» y sus ejercicios? Lo que ya apuntaste se queda en el historial.`)) run(deleteDay(day.id)); }}>
                <IconClose s={14} />
              </button>
            </div>
            {day.exercises.map((e, i) => (
              <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Link to={`/deporte/rutina/${day.id}/${e.id}`} className="row-card" style={{ minHeight: 56, boxShadow: 'none', background: 'var(--field)', padding: '8px 12px' }}>
                  <span className="body">
                    <span className="t" style={{ fontSize: 15 }}>{i + 1}. {e.name || 'Sin nombre'}</span>
                    <span className="meta">{[`${e.sets} × ${e.reps}`, e.muscle].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span style={{ color: 'var(--faint)', display: 'flex' }}><IconChevronRight /></span>
                </Link>
                <div className="list-actions">
                  <button className="mini" aria-label="Subir" disabled={i === 0} onClick={() => run(moveExercise(day.id, e.id, -1))}><IconUp /></button>
                  <button className="mini" aria-label="Bajar" disabled={i === day.exercises.length - 1} onClick={() => run(moveExercise(day.id, e.id, 1))}><IconChevronDown s={16} /></button>
                  <button className="mini" aria-label={`Quitar ${e.name || 'ejercicio'}`}
                    onClick={() => { if (window.confirm(`¿Quitar «${e.name || 'este ejercicio'}» de ${day.name}?`)) run(deleteExercise(day.id, e.id)); }}><IconClose s={14} /></button>
                </div>
              </div>
            ))}
            <button className="empty" onClick={() => newExercise(day.id)}><span>Añadir ejercicio</span><span className="plus">+</span></button>
          </section>
        ))}

        <button className="empty" onClick={() => run(addDay())}><span>Añadir un día</span><span className="plus">+</span></button>

        <PasteRoutine existing={s.days.map((d) => d.name)} onImport={(days) => run(importRoutine(days))} />

        <section className="section" aria-label="Zonas">
          <span className="pill peach">Zonas que vigilas</span>
          <p className="hint" style={{ fontSize: 13 }}>Las partes del cuerpo de las que quieres apuntar cómo van (Bien, Molestia o Dolor).</p>
          <div className="chips">
            {s.zones.map((z) => (
              <span key={z} className="zone-tag">{z}
                <button aria-label={`Quitar ${z}`} onClick={() => run(setZones(s.zones.filter((x) => x !== z)))}><IconClose s={12} /></button>
              </span>
            ))}
          </div>
          <form className="add-row" onSubmit={(e) => { e.preventDefault(); addZone(); }}>
            <input className="input small" placeholder="Nueva zona" aria-label="Nueva zona" value={zone} onChange={(e) => setZone(e.target.value)} />
            <button className="chip-btn" type="submit" disabled={!zone.trim()}>Añadir</button>
          </form>
        </section>

        <section className="section" aria-label="Objetivos">
          <span className="pill green">Objetivos</span>
          <div className="group">
            <div className="row"><span>Sesiones por semana</span>
              <Stepper label="sesiones por semana" value={s.weeklyGoal} min={1} max={7} step={1} onChange={(v) => run(setGoals(v, s.sessionMinutes))} />
            </div>
            <div className="row"><span>Minutos por sesión</span>
              <Stepper label="minutos por sesión" value={s.sessionMinutes} min={15} max={180} step={5} onChange={(v) => run(setGoals(s.weeklyGoal, v))} />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
