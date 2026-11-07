import { useState, useEffect, useCallback, useRef } from 'react';
import { createAutoSafetyBackupBeforeUpdate } from './autoBackupManager';

export interface ServiceWorkerUpdateState {
  isUpdateAvailable: boolean;
  isUpdating: boolean;
  isChecking: boolean;
  lastChecked: Date | null;
  isDismissed: boolean;
  checkForUpdates: () => Promise<{ found: boolean; message: string }>;
  applyUpdate: () => Promise<void>;
  dismissUpdate: () => void;
  restoreDismissed: () => void;
  simulateUpdate: () => void;
}

export function useServiceWorkerUpdate(): ServiceWorkerUpdateState {
  const [isUpdateAvailable, setIsUpdateAvailable] = useState<boolean>(false);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const refreshingRef = useRef<boolean>(false);

  // Hook into service worker lifecycle
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    // Handle reload when new controller takes over
    const handleControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    // Get registration and attach listeners
    const setupRegistration = async () => {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (!registration) return;
        registrationRef.current = registration;

        // If a worker is already waiting in background
        if (registration.waiting) {
          waitingWorkerRef.current = registration.waiting;
          setIsUpdateAvailable(true);
        }

        // Detect new worker being installed
        const handleUpdateFound = () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener('statechange', () => {
            if (
              installingWorker.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              waitingWorkerRef.current = installingWorker;
              setIsUpdateAvailable(true);
              setIsDismissed(false);
            }
          });
        };

        registration.addEventListener('updatefound', handleUpdateFound);

        // Check if an update is available right now
        registration.update().catch(() => {});
      } catch (err) {
        console.warn('Service worker registration check error:', err);
      }
    };

    setupRegistration();

    // Check periodically on window focus and visibility change
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && registrationRef.current) {
        registrationRef.current.update().catch(() => {});
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    // Periodic check every 15 minutes
    const interval = setInterval(() => {
      if (registrationRef.current) {
        registrationRef.current.update().catch(() => {});
      }
    }, 15 * 60 * 1000);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      clearInterval(interval);
    };
  }, []);

  // Manual check for updates
  const checkForUpdates = useCallback(async (): Promise<{ found: boolean; message: string }> => {
    setIsChecking(true);
    setLastChecked(new Date());

    try {
      if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
        setIsChecking(false);
        return { found: false, message: 'سرویس‌ورکر در این مرورگر پشتیبانی نمی‌شود.' };
      }

      let registration = registrationRef.current;
      if (!registration) {
        registration = await navigator.serviceWorker.getRegistration();
        registrationRef.current = registration || null;
      }

      if (!registration) {
        setIsChecking(false);
        return { found: false, message: 'سرویس‌ورکر ثبت‌نشده است.' };
      }

      // Check if one is already waiting
      if (registration.waiting) {
        waitingWorkerRef.current = registration.waiting;
        setIsUpdateAvailable(true);
        setIsDismissed(false);
        setIsChecking(false);
        return { found: true, message: 'نسخه جدید برای اعمال آماده است!' };
      }

      // Trigger network check for /sw.js
      await registration.update();

      // Check if newly waiting
      if (registration.waiting) {
        waitingWorkerRef.current = registration.waiting;
        setIsUpdateAvailable(true);
        setIsDismissed(false);
        setIsChecking(false);
        return { found: true, message: 'نسخه جدید دریافت شد و آماده به‌روزرسانی است!' };
      }

      setIsChecking(false);
      return { found: false, message: 'برنامه شما کاملاً به‌روز است.' };
    } catch (err) {
      console.warn('Error checking updates:', err);
      setIsChecking(false);
      return { found: false, message: 'خطا در بررسی سرور. لطفاً اتصال اینترنت را چک کنید.' };
    }
  }, []);

  // Apply update and reload
  const applyUpdate = useCallback(async () => {
    setIsUpdating(true);

    try {
      // Create automated safety backup of all user data before applying update
      try {
        createAutoSafetyBackupBeforeUpdate('به‌روزرسانی و بارگذاری نسخه جدید');
      } catch (backupErr) {
        console.warn('Safety backup before update warning:', backupErr);
      }

      const waiting = waitingWorkerRef.current;
      if (waiting) {
        // Send skipWaiting message to the waiting worker
        waiting.postMessage({ action: 'skipWaiting' });
      } else if (registrationRef.current?.waiting) {
        registrationRef.current.waiting.postMessage({ action: 'skipWaiting' });
      }

      // Clear precache entries if possible to ensure fresh shell
      if ('caches' in window) {
        try {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.startsWith('shiftyar-cache'))
              .map((k) => caches.delete(k))
          );
        } catch (e) {
          console.warn('Cache clearing error:', e);
        }
      }

      // Fallback reload if controllerchange does not fire within 700ms
      setTimeout(() => {
        if (!refreshingRef.current) {
          refreshingRef.current = true;
          window.location.reload();
        }
      }, 700);
    } catch (err) {
      console.error('Failed to apply update:', err);
      // Hard reload fallback
      window.location.reload();
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    setIsDismissed(true);
  }, []);

  const restoreDismissed = useCallback(() => {
    setIsDismissed(false);
  }, []);

  // Simulation mode for testing UI directly
  const simulateUpdate = useCallback(() => {
    setIsUpdateAvailable(true);
    setIsDismissed(false);
  }, []);

  return {
    isUpdateAvailable,
    isUpdating,
    isChecking,
    lastChecked,
    isDismissed,
    checkForUpdates,
    applyUpdate,
    dismissUpdate,
    restoreDismissed,
    simulateUpdate,
  };
}
