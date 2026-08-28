// Utility to manage Android Hardware Back Button and Browser Navigation
// Ensures pressing Back closes modals or goes back one level, instead of quitting the application.

type BackHandler = () => boolean; // return true if handled (consumed)

const handlerStack: BackHandler[] = [];
let isInitialized = false;
let lastBackPressTime = 0;

/**
 * Register a back-button handler (e.g. for a modal or sub-screen).
 * When Android hardware back button is pressed, the most recently registered
 * handler will be executed first.
 */
export function pushBackHandler(handler: BackHandler): () => void {
  handlerStack.push(handler);

  // Push a state into browser history so that the back button triggers popstate
  const stateId = Date.now() + Math.random();
  try {
    window.history.pushState({ shiftyar_modal: true, id: stateId }, '', '');
  } catch {
    // Ignore pushState errors in restricted iframes
  }

  // Return unregister cleanup function
  return () => {
    const idx = handlerStack.lastIndexOf(handler);
    if (idx !== -1) {
      handlerStack.splice(idx, 1);
    }
  };
}

/**
 * Initialize global Android back button listener with exit guard.
 */
export function initBackButtonManager(
  onNavigateToHome: () => void,
  isAtHome: () => boolean,
  showExitToast: (msg: string) => void
) {
  if (isInitialized) return;
  isInitialized = true;

  try {
    // Set initial root state
    window.history.replaceState({ shiftyar_root: true }, '', '');
    // Push one initial state so that the first back button press stays within app
    window.history.pushState({ shiftyar_app: true }, '', '');
  } catch {
    // Fallback if history manipulation is limited
  }

  window.addEventListener('popstate', () => {
    // 1. If any modal/subview handler is registered, execute and consume it
    if (handlerStack.length > 0) {
      const topHandler = handlerStack.pop();
      if (topHandler) {
        try {
          const handled = topHandler();
          if (handled) return;
        } catch (e) {
          console.error('Error executing back handler:', e);
        }
      }
    }

    // 2. If we are in another tab (not home/graphic_calendar), navigate to home
    if (!isAtHome()) {
      onNavigateToHome();
      try {
        window.history.pushState({ shiftyar_app: true }, '', '');
      } catch {}
      return;
    }

    // 3. We are on home tab and no modals are open:
    // Handle double-tap back to exit
    const now = Date.now();
    if (now - lastBackPressTime < 2500) {
      // User tapped back twice in 2.5 seconds -> allow exit or closing
      return;
    }

    lastBackPressTime = now;
    showExitToast('برای خروج از برنامه، مجدداً دکمه بازگشت را بزنید');

    try {
      // Re-push state so next back press triggers exit
      window.history.pushState({ shiftyar_app: true }, '', '');
    } catch {}
  });
}
