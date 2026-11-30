import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { pwa } from '../../infrastructure/pwa';
import { IconChevronLeft } from '../components/Icons';

export function SettingsPage({ cloud, onLogout }: { cloud: boolean; onLogout: () => void }) {
  const canInstall = useSyncExternalStore(pwa.subscribe, pwa.canInstall);
  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <div className="topbar">
        <Link to="/plan" className="round-btn" aria-label="Volver"><IconChevronLeft s={22} /></Link>
      </div>
      <div className="title-row"><h1 className="serif" style={{ fontSize: 36 }}>Ajustes</h1></div>
      <main className="stack">
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="label-caps">Dónde están tus datos</span>
          {cloud ? (
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>
              Se guardan en tu cuenta de Firebase, en un espacio que solo se abre con tu correo y tu contraseña.
              También se guarda una copia en este aparato para que la app funcione sin internet.
            </p>
          ) : (
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Modo de pruebas: los datos solo están en este navegador.</p>
          )}
        </section>
        {canInstall && <button className="btn outline" onClick={() => void pwa.install()}>Instalar la app en este aparato</button>}
        {cloud && <button className="btn outline" onClick={onLogout}>Cerrar sesión</button>}
      </main>
    </div>
  );
}
