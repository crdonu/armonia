// Raíz de composición: aquí se eligen las implementaciones concretas de los puertos.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-serif-display/400.css';
import type { AuthService, DataRepository } from './application/ports';
import { App } from './presentation/App';
import { FIREBASE_CONFIG, LOCAL_MODE, STORAGE_KEY } from './config';
import { setupPwa } from './infrastructure/pwa';
import './presentation/styles.css';

setupPwa();

async function compose(): Promise<{ auth: AuthService; repository: DataRepository; cloud: boolean }> {
  if (LOCAL_MODE) {
    const [{ LocalStorageRepository }, { NoAuth }] = await Promise.all([
      import('./infrastructure/LocalStorageRepository'),
      import('./infrastructure/NoAuth'),
    ]);
    return { auth: new NoAuth(), repository: new LocalStorageRepository(STORAGE_KEY), cloud: false };
  }
  const [{ createFirebase }, { FirebaseAuth }, { FirestoreRepository }] = await Promise.all([
    import('./infrastructure/firebase/createFirebase'),
    import('./infrastructure/firebase/FirebaseAuth'),
    import('./infrastructure/firebase/FirestoreRepository'),
  ]);
  const { auth, db } = createFirebase(FIREBASE_CONFIG);
  return { auth: new FirebaseAuth(auth), repository: new FirestoreRepository(db, auth), cloud: true };
}

compose().then(({ auth, repository, cloud }) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App auth={auth} repository={repository} cloud={cloud} />
    </StrictMode>,
  );
});
