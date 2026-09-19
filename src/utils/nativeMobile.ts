import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { App as CapApp } from '@capacitor/app';

/**
 * Check if the application is running inside a Capacitor native Android/iOS shell
 */
export function isNativePlatform(): boolean {
  if (typeof window === 'undefined') return false;
  return !!(window as any).Capacitor?.isNativePlatform?.();
}

/**
 * Tactile / haptic vibration feedback for native feel on Android devices
 */
export async function triggerHaptic(type: 'light' | 'medium' | 'heavy' | 'selection' = 'light'): Promise<void> {
  try {
    if (isNativePlatform()) {
      if (type === 'selection') {
        await Haptics.selectionChanged();
      } else {
        const style =
          type === 'heavy'
            ? ImpactStyle.Heavy
            : type === 'medium'
            ? ImpactStyle.Medium
            : ImpactStyle.Light;
        await Haptics.impact({ style });
      }
      return;
    }

    // Web vibration fallback for Android mobile browsers (Chrome / Samsung Internet)
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      if (type === 'light' || type === 'selection') {
        navigator.vibrate(12);
      } else if (type === 'medium') {
        navigator.vibrate(25);
      } else {
        navigator.vibrate([30, 20, 30]);
      }
    }
  } catch {
    // Ignore environments where vibration is not supported or blocked
  }
}

/**
 * Set Android Status Bar colors to match the application theme
 */
export async function updateNativeStatusBar(isDark: boolean): Promise<void> {
  try {
    if (isNativePlatform()) {
      await StatusBar.setStyle({
        style: isDark ? Style.Dark : Style.Light,
      });
      await StatusBar.setBackgroundColor({
        color: isDark ? '#020617' : '#1e3a8a',
      });
    }
  } catch {
    // Graceful fallback if StatusBar plugin not available in web mode
  }
}

/**
 * Exit application on Android when double-tap back at root
 */
export async function exitNativeApp(): Promise<void> {
  try {
    if (isNativePlatform()) {
      await CapApp.exitApp();
    }
  } catch {
    // No-op in browser
  }
}
