import { NavLink } from 'react-router-dom';

/** Pestañas del presupuesto, como Rutina / Progreso en Deporte. */
export function BudgetTabs() {
  return (
    <div className="tabs" role="tablist" aria-label="Apartados del presupuesto" style={{ paddingTop: 4 }}>
      <NavLink to="/dinero" end role="tab" className={({ isActive }) => (isActive ? 'active' : '')}>Sobres</NavLink>
      <NavLink to="/dinero/analisis" role="tab" className={({ isActive }) => (isActive ? 'active' : '')}>Análisis</NavLink>
    </div>
  );
}
