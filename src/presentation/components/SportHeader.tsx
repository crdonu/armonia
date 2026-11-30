import { Link, NavLink } from 'react-router-dom';
import { IconGear } from './Icons';

export function SportHeader() {
  return (
    <>
      <div className="topbar">
        <span className="grow" />
        <Link to="/deporte/rutina" className="round-btn" aria-label="Preparar la rutina"><IconGear /></Link>
      </div>
      <div className="title-row"><h1 className="serif">Deporte</h1></div>
      <div className="tabs" role="tablist" aria-label="Apartados de deporte">
        <NavLink to="/deporte" end role="tab" className={({ isActive }) => (isActive ? 'active' : '')}>Rutina</NavLink>
        <NavLink to="/deporte/progreso" role="tab" className={({ isActive }) => (isActive ? 'active' : '')}>Progreso</NavLink>
      </div>
    </>
  );
}
