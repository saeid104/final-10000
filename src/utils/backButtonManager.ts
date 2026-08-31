// Utility to manage Android Hardware Back Button, iOS swipe back, and PWA navigation
// Ensures pressing Back closes active modals, returns to the main calendar from other tabs,
// and protects against accidental exit with double-back exit confirmation.

import { useEffect, useRef } from 'react';

type BackHandler = () => boolean | void;

const handlerStack: { id: string; handler: BackHandler }[] = [];
let lastBackPressTime = 0;
let isGlobalInitialized = false;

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
      // we need to safely sync history state if the top state is still this modal
      if (!isClosedByPopState && window.history.state?.modalId === modalId) {
        try {
          window.history.back();
        } catch {}
      }
    };
  }, [isOpen]);
}

/**
 * Global initialization for Android Hardware Back Button & PWA Double-Tap-to-Exit.
 */
export function initGlobalBackButtonManager(
  getActiveTab: () => string,
  onNavigateToHome: () => void,
  showExitToast: (message: string) => void
) {
  if (isGlobalInitialized) return;
  isGlobalInitialized = true;

  try {
    // Replace initial state with root marker
    window.history.replaceState({ shiftyar_root: true }, '', '');
    // Push one buffer entry so the first back press is caught inside the app
    window.history.pushState({ shiftyar_guard: true, tab: 'graphic_calendar' }, '', '');
  } catch {
    // restricted iframe fallback
  }

  window.addEventListener('popstate', () => {
    // 1. If any modal is in the stack, close the top modal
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

    // 2. If user is in another tab (not home/graphic_calendar), return to home calendar
    const currentTab = getActiveTab();
    if (currentTab !== 'graphic_calendar') {
      onNavigateToHome();
      try {
        window.history.pushState({ shiftyar_guard: true, tab: 'graphic_calendar' }, '', '');
      } catch {}
      return;
    }

    // 3. User is on the home tab with no open modals:
    // Handle double-tap back to exit guard
    const now = Date.now();
    if (now - lastBackPressTime < 2200) {
      // User tapped back twice within 2.2 seconds -> allow exit or closing
      return;
    }

    lastBackPressTime = now;
    showExitToast('برای خروج از شیفت‌یار، مجدداً دکمه بازگشت را بزنید');

    try {
      // Re-push guard state to prevent exiting on the first press
      window.history.pushState({ shiftyar_guard: true, tab: 'graphic_calendar' }, '', '');
    } catch {}
  });
}
