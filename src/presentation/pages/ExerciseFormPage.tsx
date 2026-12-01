import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../state/AppStore';
import { deleteExercise, saveExercise } from '../../application/sport';
import type { Exercise } from '../../domain/entities';
import { IconClose } from '../components/Icons';

export function ExerciseFormPage() {
  const { dayId = '', exId = '' } = useParams();
  const { data } = useStore();
  const ex = data.sport.days.find((d) => d.id === dayId)?.exercises.find((e) => e.id === exId);
  if (!ex) return <div className="page"><p className="muted">Este ejercicio ya no está en la rutina.</p><Link to="/deporte/rutina" className="btn">Volver</Link></div>;
  return <ExerciseForm key={ex.id} dayId={dayId} initial={ex} />;
}

function ExerciseForm({ dayId, initial }: { dayId: string; initial: Exercise }) {
  const { run } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isNew = params.get('nuevo') === '1';
  const [ex, setEx] = useState<Exercise>(initial);
  const set = (p: Partial<Exercise>) => setEx((e) => ({ ...e, ...p }));

  const close = () => {
    // Un ejercicio nuevo que se cierra sin nombre no se queda en la rutina.
    if (isNew && !initial.name) run(deleteExercise(dayId, ex.id));
    navigate('/deporte/rutina');
  };

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <div className="topbar">
        <h2 className="sheet-title" style={{ flex: 1 }}>{isNew ? 'Nuevo ejercicio' : 'Ejercicio'}</h2>
        <button className="round-btn" aria-label="Cerrar sin guardar" onClick={close}><IconClose /></button>
      </div>
      <div className="stack" style={{ gap: 16 }}>
        <input className="input" placeholder="Nombre del ejercicio" aria-label="Nombre del ejercicio" value={ex.name} autoFocus={isNew} onChange={(e) => set({ name: e.target.value })} />
        <div className="group">
          <label className="row"><span>Músculo</span><input type="text" className="plain" placeholder="Opcional" value={ex.muscle} onChange={(e) => set({ muscle: e.target.value })} /></label>
          <label className="row"><span>Series</span>
            <input type="number" min={1} max={20} inputMode="numeric" style={{ width: 60 }} value={ex.sets} onChange={(e) => set({ sets: Math.max(1, Number(e.target.value) || 1) })} />
          </label>
          <label className="row"><span>Repeticiones</span><input type="text" className="plain" placeholder="10–12" value={ex.reps} onChange={(e) => set({ reps: e.target.value })} /></label>
          <label className="row"><span>Peso de partida</span><input type="text" inputMode="decimal" className="plain" placeholder="kg" value={ex.startKg ?? ''} onChange={(e) => set({ startKg: e.target.value })} /></label>
          <label className="row"><span>Descanso</span><input type="text" className="plain" placeholder="1:30" value={ex.rest} onChange={(e) => set({ rest: e.target.value })} /></label>
          <div className="row">
            <span>Peso</span>
            <div className="seg" role="group" aria-label="Cómo se cuenta el peso">
              <button className={ex.mode === 'mano' ? 'on' : ''} aria-pressed={ex.mode === 'mano'} onClick={() => set({ mode: 'mano' })}>Por mano</button>
              <button className={ex.mode === 'total' ? 'on' : ''} aria-pressed={ex.mode === 'total'} onClick={() => set({ mode: 'total' })}>Total</button>
            </div>
          </div>
        </div>
        <div className="group">
          <label className="row"><span>Foto</span><input type="url" placeholder="Enlace de Drive" value={ex.photoUrl} onChange={(e) => set({ photoUrl: e.target.value })} /></label>
          <label className="row"><span>Vídeo</span><input type="url" placeholder="Enlace" value={ex.videoUrl} onChange={(e) => set({ videoUrl: e.target.value })} /></label>
        </div>
        <p className="hint" style={{ fontSize: 13, marginTop: -8 }}>Para la foto: en Drive, «Compartir», que pueda verla cualquiera con el enlace, y «Copiar enlace».</p>
        <textarea className="input" placeholder="Nota de técnica (opcional)" aria-label="Nota de técnica" value={ex.note} onChange={(e) => set({ note: e.target.value })} />
        <button className="btn" disabled={!ex.name.trim()} onClick={() => { run(saveExercise(dayId, { ...ex, name: ex.name.trim() })); navigate('/deporte/rutina'); }}>Guardar</button>
      </div>
    </div>
  );
}
