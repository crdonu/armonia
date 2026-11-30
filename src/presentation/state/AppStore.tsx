/* eslint-disable react-refresh/only-export-components */
// Estado de la aplicación en React. Aplica casos de uso y guarda con el repositorio inyectado.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { AppData } from '../../domain/entities';
import type { DataRepository } from '../../application/ports';
import { emptyData, normalize } from '../../application/data';

interface Store {
  data: AppData;
  /** Aplica un caso de uso: (datos) => datos nuevos. Guarda sin recargar. */
  run: (useCase: (d: AppData) => AppData) => void;
}

const StoreContext = createContext<Store | null>(null);

export function AppStoreProvider({ repository, children }: { repository: DataRepository; children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [failed, setFailed] = useState(false);
  const loaded = useRef(false);
  const skipSave = useRef(false);

  useEffect(() => {
    let alive = true;
    repository.load().then(
      (d) => {
        if (!alive) return;
        setData(d ? normalize(d) : emptyData());
        loaded.current = true;
      },
      () => alive && setFailed(true),
    );
    return () => { alive = false; };
  }, [repository]);

  // Cambios hechos en otro aparato.
  const ready = data !== null;
  useEffect(() => {
    if (!ready || !repository.subscribe) return;
    return repository.subscribe((remote) => {
      skipSave.current = true;
      setData(normalize(remote));
    });
  }, [repository, ready]);

  useEffect(() => {
    if (!data || !loaded.current) return;
    if (skipSave.current) { skipSave.current = false; return; }
    void repository.save(data);
  }, [data, repository]);

  const run = useCallback((apply: (d: AppData) => AppData) => {
    setData((d) => (d ? apply(d) : d));
  }, []);

  if (failed) return <div className="loading">No se han podido cargar los datos. Revisa la conexión y vuelve a abrir la app.</div>;
  if (!data) return <div className="loading">Cargando…</div>;
  return <StoreContext.Provider value={{ data, run }}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore fuera de AppStoreProvider');
  return s;
}
