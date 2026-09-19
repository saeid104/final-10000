// Utility to manage Android Hardware Back Button, iOS swipe back, and PWA navigation
// Ensures pressing Back closes active modals, returns to the main calendar from other tabs,
// and protects against accidental exit with double-back exit confirmation.

import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { isNativePlatform, exitNativeApp } from './nativeMobile';

type BackHandler = () => boolean | void;

const handlerStack: { id: string; handler: BackHandler }[] = [];
let lastBackPressTime = 0;
let isGlobalInitialized = false;
let programmaticBackCount = 0;

/**
 * Register a back-button handler (e.g. for a modal or drawer).
 * Pushes a history state so popstate will be triggered when user hits back.
 */
export function pushBackHandler(handler: BackHandler, handlerId?: string): () => void {
  const id = handlerId || `handler_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  handlerStack.push({ id, handler });

  try {
    window.history.pushState({ shiftyar_modal: true, modalId: id }, '', '');
  } catch {
    // Ignore history errors in restricted iframes
  }

  return () => {
    const idx = handlerStack.findIndex((item) => item.id === id);
    if (idx !== -1) {
      handlerStack.splice(idx, 1);
    }
  };
}

/**
 * React Hook for standard modal back button support.
 * Automatically handles pushState, popstate interception, and clean exit.
 */
export function useModalBackButton(isOpen: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    let isClosedByPopState = false;
    const modalId = `modal_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const unregister = pushBackHandler(() => {
      isClosedByPopState = true;
      onCloseRef.current();
      return true;
    }, modalId);

    return () => {
      unregister();
      // If modal was closed via UI click (not by hardware back button),
      // we need to safely sync history state without triggering tab step-back
      if (!isClosedByPopState) {
        try {
          if (typeof window !== 'undefined' && window.history?.state?.modalId === modalId) {
            programmaticBackCount++;
            window.history.back();
          }
        } catch {
          programmaticBackCount = Math.max(0, programmaticBackCount - 1);
        }
      }
    };
  }, [isOpen]);
}

/**
 * Global initialization for Android Hardware Back Button, browser back, & Double-Tap-to-Exit.
 * If modals are open, it closes the top modal.
 * If in another tab/sub-view, it steps back one step through history (does NOT jump to calendar).
 * When at root, a double-tap within 2.2 seconds allows exit.
 */
export function initGlobalBackButtonManager(
  onGoBackStep: () => boolean,
  showExitToast: (message: string) => void
) {
  if (isGlobalInitialized) return;
  isGlobalInitialized = true;

  try {
    // Replace initial state with root marker
    window.history.replaceState({ shiftyar_root: true }, '', '');
    // Push one buffer entry so the first back press is caught inside the app
    window.history.pushState({ shiftyar_guard: true }, '', '');
  } catch {
    // restricted iframe fallback
  }

  // Common back-press logic shared across web popstate and Capacitor native backButton
  const handleBackEvent = () => {
    // 0. If programmatic popstate, ignore
    if (programmaticBackCount > 0) {
      programmaticBackCount--;
      return;
    }

    // 1. If any modal is in the stack, close the top modal first
    if (handlerStack.length > 0) {
      const top = handlerStack.pop();
      if (top) {
        try {
          top.handler();
        } catch (e) {
          console.error('Error executing modal back handler:', e);
        }
        return;
      }
    }

    // 2. Go back one step in navigation/tab history (step-by-step back)
    const steppedBack = onGoBackStep();
    if (steppedBack) {
      try {
        window.history.pushState({ shiftyar_guard: true }, '', '');
      } catch {}
      return;
    }

    // 3. User is at root history with no open modals:
    const now = Date.now();
    if (now - lastBackPressTime < 2200) {
      // User tapped back twice within 2.2 seconds -> allow exit
      if (isNativePlatform()) {
        exitNativeApp();
      }
      return;
    }

    lastBackPressTime = now;
    showExitToast('برای خروج از برنامه، مجدداً دکمه بازگشت را بزنید');

    try {
      window.history.pushState({ shiftyar_guard: true }, '', '');
    } catch {}
  };

  // Listen to browser popstate (Web / PWA / Fallback)
  window.addEventListener('popstate', handleBackEvent);

  // Listen to native Android hardware back button via Capacitor plugin
  try {
    if (isNativePlatform()) {
      CapApp.addListener('backButton', () => {
        handleBackEvent();
      });
    }
  } catch (e) {
    console.log('Capacitor backButton listener init:', e);
  }
}
