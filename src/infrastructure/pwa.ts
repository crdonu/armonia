// Instalación como aplicación (PWA): registra el service worker y guarda
// el aviso de instalación del navegador para ofrecerlo desde Ajustes.

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function setupPwa(): void {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') void reg.update().catch(() => {});
          });
        })
        .catch(() => { /* sin instalación offline */ });
    });
    reloadOnNewVersion();
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

/** Cuando llega una versión nueva: recarga al abrir, o al volver a la app si se estaba usando. */
function reloadOnNewVersion(): void {
  const hadVersion = Boolean(navigator.serviceWorker.controller);
  const start = Date.now();
  let pending = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadVersion) return;
    if (Date.now() - start < 10_000 || document.visibilityState === 'hidden') window.location.reload();
    else pending = true;
  });
  document.addEventListener('visibilitychange', () => {
    if (pending && document.visibilityState === 'visible') window.location.reload();
  });
}

export const pwa = {
  canInstall: () => deferred !== null,
  isInstalled: () => window.matchMedia('(display-mode: standalone)').matches,
  async install(): Promise<boolean> {
    if (!deferred) return false;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    notify();
    return outcome === 'accepted';
  },
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => { listeners.delete(l); };
  },
};
