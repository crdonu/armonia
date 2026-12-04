import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { activeSession, formatKg, historyOf, maxKg, saveLog, saveLogTo, substituteHistory, updateExerciseField } from '../../application/sport';
import { shortDate } from '../../domain/dates';
import type { Exercise, Session, SetEntry, SportData, WeightMode, ZoneState } from '../../domain/entities';
import { ZoneRows } from '../components/ZoneRows';
import { IconChevronLeft, IconClose, IconImage, IconPencil, IconPlay, IconPlus } from '../components/Icons';
import { imageUrl, isHttpUrl } from '../media';

/** Lo anterior a esta sesión, de lo más reciente a lo más antiguo. */
function previous(sport: SportData, ex: Exercise, target: Session | null) {
  return historyOf(sport, ex.id, target?.id).filter((h) => !target || h.date <= target.date);
}

/** Lo ya apuntado en esta sesión; si no, lo de la última vez; si no, el peso de partida. */
function initialSets(sport: SportData, ex: Exercise, target: Session | null): { sets: SetEntry[]; mode: WeightMode; zones: Record<string, ZoneState>; note: string } {
  const mine = target?.logs.find((l) => l.exerciseId === ex.id);
  if (mine) return { sets: mine.sets, mode: mine.mode, zones: mine.zones, note: mine.note };
  const last = previous(sport, ex, target)[0]?.log;
  const n = Math.max(1, ex.sets);
  const sets = Array.from({ length: n }, (_, i) => last?.sets[i] ?? last?.sets[last.sets.length - 1] ?? { kg: ex.startKg ?? '', reps: ex.reps.match(/^\d+/)?.[0] ?? '' });
  return { sets: sets.map((s) => ({ ...s })), mode: last?.mode ?? ex.mode, zones: {}, note: '' };
}

/** /deporte/ejercicio/:dayId/:exId (hoy) o /deporte/entreno/:sessionId/:exId (un entreno ya hecho). */
export function ExercisePage() {
  const { dayId: dayParam = '', exId = '', sessionId } = useParams();
  const { data } = useStore();
  const past = sessionId ? data.sport.sessions.find((x) => x.id === sessionId) ?? null : null;
  const dayId = past ? past.dayId : dayParam;
  const day = data.sport.days.find((d) => d.id === dayId);
  const ex = day?.exercises.find((e) => e.id === exId);
  if (!day || !ex || (sessionId && !past)) {
    return <div className="page"><p className="muted">Este ejercicio ya no está en la rutina.</p><Link to="/deporte" className="btn">Volver</Link></div>;
  }
  return <ExerciseScreen key={ex.id} dayId={day.id} dayName={day.name} index={day.exercises.indexOf(ex)} total={day.exercises.length} ex={ex} past={past} />;
}

function ExerciseScreen({ dayId, dayName, index, total, ex, past }: { dayId: string; dayName: string; index: number; total: number; ex: Exercise; past: Session | null }) {
  const { data, run } = useStore();
  const navigate = useNavigate();
  const sport = data.sport;
  const target = past ?? activeSession(sport);
  const init = initialSets(sport, ex, target);
  const [sets, setSets] = useState<SetEntry[]>(init.sets);
  const mine = target?.logs.find((l) => l.exerciseId === ex.id);
  // "Hoy hago otro": nombre del ejercicio que se hace en su lugar (null = el de la rutina).
  const [sub, setSub] = useState<string | null>(mine?.substitute ?? null);
  const [subName, setSubName] = useState(mine?.substitute ?? '');
  const [subMode, setSubMode] = useState<WeightMode>(mine?.substitute ? mine.mode : ex.mode);
  const mode: WeightMode = sub !== null ? subMode : ex.mode;
  const perHand = mode === 'mano';
  const [zones, setZones] = useState<Record<string, ZoneState>>(init.zones);
  const [note, setNote] = useState(init.note);
  const [editingTech, setEditingTech] = useState(false);
  const [tech, setTech] = useState(ex.note);
  const [allHistory, setAllHistory] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const history = sub
    ? substituteHistory(sport, sub, target?.id).filter((h) => !target || h.date <= target.date)
    : sub === null ? previous(sport, ex, target) : [];
  const prefilled = !mine && history.length > 0 && sub === null;

  /** Fija el ejercicio sustituto y, si ya se hizo otras veces, rellena con lo de la última. */
  const pickSub = () => {
    const name = subName.trim();
    if (!name) return;
    setSub(name);
    const last = substituteHistory(sport, name, target?.id)[0]?.log;
    if (last) { setSets(last.sets.map((s) => ({ ...s }))); setSubMode(last.mode); }
  };
  const cancelSub = () => { setSub(null); setSubName(''); setSets(init.sets); };
  const back = () => navigate(past ? `/deporte/entreno/${past.id}` : `/deporte?dia=${dayId}`);

  const setField = (i: number, patch: Partial<SetEntry>) => setSets((ss) => ss.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const save = () => {
    const log = { exerciseId: ex.id, name: ex.name, sets, mode, zones, note: note.trim(), ...(sub ? { substitute: sub } : {}) };
    run(past ? saveLogTo(past.id, log) : saveLog(dayId, log));
    back();
  };

  const photo = ex.photoUrl.trim() && !photoFailed ? imageUrl(ex.photoUrl) : '';

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <div className="topbar">
        <button className="round-btn" aria-label="Volver a la lista" onClick={back}><IconChevronLeft s={22} /></button>
        <span className="grow" />
        <span className="label-caps" style={{ color: 'var(--muted)' }}>{dayName} · {index + 1} de {total}</span>
      </div>

      <main className="stack" style={{ gap: 18 }}>
        {sub === null ? (
          <div className="ex-head" style={{ padding: '0 4px', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h1 className="serif">{ex.name || 'Sin nombre'}</h1>
            <span className="muted" style={{ fontSize: 14 }}>{[`${ex.sets} × ${ex.reps}`, ex.muscle, ex.rest && `descanso ${ex.rest}`].filter(Boolean).join(' · ')}</span>
            <button className="chip-btn" style={{ alignSelf: 'flex-start', marginTop: 6 }} onClick={() => setSub('')}>Hoy hago otro</button>
          </div>
        ) : (
          <div className="ex-head" style={{ padding: '0 4px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="muted" style={{ fontSize: 14 }}>En vez de <s>{ex.name}</s>, solo {past ? 'ese día' : 'hoy'}. Tu rutina no cambia.</span>
            {sub ? (
              <h1 className="serif">{sub}</h1>
            ) : (
              <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); pickSub(); }}>
                <input className="input" style={{ flex: 1 }} placeholder="¿Qué ejercicio haces?" aria-label="Ejercicio que haces en su lugar" value={subName} autoFocus onChange={(e) => setSubName(e.target.value)} />
                <button className="chip-btn" type="submit" style={{ background: 'var(--accent)', color: '#fff', alignSelf: 'center' }} disabled={!subName.trim()}>Usar</button>
              </form>
            )}
            {sub && (
              <div className="seg" role="group" aria-label="Cómo se cuenta el peso" style={{ alignSelf: 'flex-start' }}>
                <button className={subMode === 'mano' ? 'on' : ''} aria-pressed={subMode === 'mano'} onClick={() => setSubMode('mano')}>Por mano</button>
                <button className={subMode === 'total' ? 'on' : ''} aria-pressed={subMode === 'total'} onClick={() => setSubMode('total')}>Total</button>
              </div>
            )}
            <button className="chip-btn" style={{ alignSelf: 'flex-start' }} onClick={cancelSub}>Volver a {ex.name}</button>
          </div>
        )}

        {sub === null && <div className="media">
          <div className={`photo ${photo ? 'has' : ''}`}>
            {photo ? <img src={photo} alt={`Músculo que trabaja ${ex.name}`} onError={() => setPhotoFailed(true)} referrerPolicy="no-referrer" />
              : <><IconImage />{ex.photoUrl ? 'No se puede mostrar la foto' : 'Sin foto'}</>}
          </div>
          <div className="side">
            {isHttpUrl(ex.videoUrl) && (
              <a className="video-link" href={ex.videoUrl.trim()} target="_blank" rel="noreferrer"><span><IconPlay /></span>Ver la técnica</a>
            )}
            {editingTech ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <textarea className="input" style={{ minHeight: 70, fontSize: 13 }} aria-label="Nota de técnica" value={tech} autoFocus onChange={(e) => setTech(e.target.value)} />
                <button className="small-btn" style={{ background: 'var(--accent-soft)', color: 'var(--accent-ink)', alignSelf: 'flex-end' }}
                  onClick={() => { run(updateExerciseField(dayId, ex.id, { note: tech.trim() })); setEditingTech(false); }}>Guardar nota</button>
              </div>
            ) : (
              <button className="tech-note" onClick={() => setEditingTech(true)} aria-label="Editar la nota de técnica">
                <span style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <span style={{ flex: 1 }}>{ex.note || 'Toca para apuntar cómo se hace bien.'}</span><IconPencil />
                </span>
              </button>
            )}
          </div>
        </div>}

        {sub !== '' && <section className="card" aria-label="Series de hoy" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="label-caps" style={{ flex: 1 }}>{past ? `El ${shortDate(past.date)}` : 'Hoy'}</span>
          </div>
          <div className={`sets-grid ${perHand ? 'hand' : ''}`}>
            <span /><span className="h">{perHand ? 'kg en cada mano' : 'kg'}</span>
            {perHand && <span className="h">total</span>}
            <span className="h">repeticiones</span>
            {sets.map((s, i) => (
              <SetRow key={i} n={i + 1} set={s} perHand={perHand} onChange={(p) => setField(i, p)} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="small-btn" style={{ background: 'var(--field)' }} onClick={() => setSets((ss) => [...ss, { ...(ss[ss.length - 1] ?? { kg: '', reps: '' }) }])}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><IconPlus s={14} />Serie</span>
            </button>
            {sets.length > 1 && (
              <button className="small-btn" style={{ background: 'var(--field)' }} onClick={() => setSets((ss) => ss.slice(0, -1))}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><IconClose s={12} />Quitar la última</span>
              </button>
            )}
          </div>
          {prefilled && <p className="hint">Rellenado con lo de la última vez. Cambia solo lo que varíe.</p>}
        </section>}

        <section className="card" aria-label="Cómo van las zonas" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="label-caps">¿Cómo van?</span>
          {sport.zones.length
            ? <ZoneRows zones={sport.zones} value={zones} onChange={setZones} />
            : <p className="hint" style={{ fontSize: 13 }}>Aún no has elegido zonas. Puedes añadirlas al preparar la rutina.</p>}
        </section>

        <section className="card" aria-label="Notas" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="label-caps">Notas</span>
          <textarea className="input" style={{ minHeight: 70 }} placeholder="Lo que quieras apuntar de este ejercicio hoy (opcional)" aria-label="Notas del ejercicio" value={note} onChange={(e) => setNote(e.target.value)} />
        </section>

        {history.length > 0 && (
          <section aria-label="Las últimas veces" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 4px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <span className="label-caps">Las últimas veces</span>
              {history.length > 3 && (
                <button onClick={() => setAllHistory(!allHistory)} style={{ border: 'none', background: 'none', color: 'var(--accent-ink)', fontSize: 13, padding: 0 }}>
                  {allHistory ? 'Ver menos' : 'Ver todo'}
                </button>
              )}
            </div>
            {(allHistory ? history : history.slice(0, 3)).map(({ date, log }, i) => (
              <div key={i} className="hist">
                <span>{shortDate(date)}</span>
                <span>{maxKg(log) ? formatKg(maxKg(log)) : '–'}{log.mode === 'mano' && maxKg(log) ? ` cada mano (${formatKg(maxKg(log) * 2)})` : ''}</span>
                <span>{log.sets.map((s) => s.reps || '–').join(' · ')}</span>
              </div>
            ))}
          </section>
        )}

        <button className="btn" disabled={sub === ''} onClick={save}>Guardar</button>
      </main>
    </div>
  );
}

function SetRow({ n, set, perHand, onChange }: { n: number; set: SetEntry; perHand: boolean; onChange: (p: Partial<SetEntry>) => void }) {
  const kg = parseFloat(set.kg.replace(',', '.')) || 0;
  return (
    <>
      <span className="s">Serie {n}</span>
      <input inputMode="decimal" aria-label={perHand ? `Peso en cada mano, serie ${n}` : `Peso serie ${n}`} value={set.kg} onChange={(e) => onChange({ kg: e.target.value.replace(/[^\d.,]/g, '') })} />
      {perHand && <span className="tot" aria-label={`Total serie ${n}`}>{kg ? formatKg(kg * 2) : '–'}</span>}
      <input inputMode="numeric" aria-label={`Repeticiones serie ${n}`} value={set.reps} onChange={(e) => onChange({ reps: e.target.value.replace(/\D/g, '') })} />
    </>
  );
}
