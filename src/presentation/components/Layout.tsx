import { useEffect, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { IconCalendar, IconDumbbell, IconWallet } from './Icons';

/** Pantallas con la barra de pestañas flotante abajo. Los formularios no la llevan. */
const WITH_NAV = ['/plan', '/deporte', '/deporte/progreso', '/dinero', '/dinero/analisis'];

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const showNav = WITH_NAV.includes(pathname);
  // Cada pantalla nueva empieza arriba del todo.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      {children}
      {showNav && (
        <nav className="nav" aria-label="Pestañas">
          <NavLink to="/plan" aria-label="Planificación" className={({ isActive }) => (isActive ? 'active' : '')}><IconCalendar /></NavLink>
          <NavLink to="/deporte" aria-label="Deporte" className={() => (pathname.startsWith('/deporte') ? 'active' : '')}><IconDumbbell /></NavLink>
          <NavLink to="/dinero" aria-label="Presupuesto" className={() => (pathname.startsWith('/dinero') ? 'active' : '')}><IconWallet /></NavLink>
        </nav>
      )}
    </>
  );
}
