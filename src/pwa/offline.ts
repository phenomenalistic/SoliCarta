import { useCallback, useEffect, useRef, useState } from 'react';

export type OfflineState = 'ready-offline' | 'ready-online' | 'caching' | 'unavailable';

export async function verifyCacheReady(): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const names = await caches.keys();
    const appCaches = names.filter((n) => n.startsWith('solicarta-'));
    if (appCaches.length === 0) return false;

    for (const name of appCaches) {
      const cache = await caches.open(name);
      const keys = await cache.keys();
      const paths = keys.map((req) => new URL(req.url).pathname);
      const hasShell = paths.includes('/') || paths.includes('/index.html');
      const hasAssets = paths.some((p) => p.startsWith('/assets/'));
      if (hasShell && (hasAssets || paths.length >= 2)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function usePwaStatus() {
  const [offlineState, setOfflineState] = useState<OfflineState>('unavailable');
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const regRef = useRef<ServiceWorkerRegistration | null>(null);
  const userRequestedReloadRef = useRef(false);

  const evaluateStatus = useCallback(async (installing = false) => {
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    const cached = await verifyCacheReady();
    if (cached) {
      setOfflineState(online ? 'ready-online' : 'ready-offline');
      return;
    }
    if (installing) {
      setOfflineState('caching');
      return;
    }
    setOfflineState('unavailable');
  }, []);

  useEffect(() => {
    void evaluateStatus(false);

    const onNetwork = () => {
      void evaluateStatus(false);
      if (navigator.onLine) {
        void regRef.current?.update().catch(() => {});
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void regRef.current?.update().catch(() => {});
        void evaluateStatus(false);
      }
    };

    window.addEventListener('online', onNetwork);
    window.addEventListener('offline', onNetwork);
    document.addEventListener('visibilitychange', onVisible);

    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
      return () => {
        window.removeEventListener('online', onNetwork);
        window.removeEventListener('offline', onNetwork);
        document.removeEventListener('visibilitychange', onVisible);
      };
    }

    const onControllerChange = () => {
      if (userRequestedReloadRef.current) {
        window.location.reload();
        return;
      }
      void evaluateStatus(false);
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    let active = true;
    const registerSw = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
        if (!active) return;
        regRef.current = reg;

        if (reg.waiting && navigator.serviceWorker.controller) {
          setUpdateAvailable(true);
        }
        if (reg.installing) {
          void evaluateStatus(true);
        }

        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          void evaluateStatus(true);
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                setUpdateAvailable(true);
              } else {
                void evaluateStatus(false);
              }
            }
          });
        });

        await evaluateStatus(Boolean(reg.installing));
      } catch {
        if (active) setOfflineState('unavailable');
      }
    };

    void registerSw();

    return () => {
      active = false;
      window.removeEventListener('online', onNetwork);
      window.removeEventListener('offline', onNetwork);
      document.removeEventListener('visibilitychange', onVisible);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, [evaluateStatus]);

  const applyUpdate = useCallback(() => {
    const waiting = regRef.current?.waiting;
    if (!waiting) return;
    userRequestedReloadRef.current = true;
    waiting.postMessage({ type: 'SKIP_WAITING' });
  }, []);

  return { offlineState, updateAvailable, applyUpdate };
}
