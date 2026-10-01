import React from 'react';
import { RefreshCw, Sparkles, X, ArrowUpCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { ServiceWorkerUpdateState } from '../utils/useServiceWorkerUpdate';

interface AppUpdateNotificationProps {
  updateState: ServiceWorkerUpdateState;
}

export const AppUpdateNotification: React.FC<AppUpdateNotificationProps> = ({ updateState }) => {
  const {
    isUpdateAvailable,
    isUpdating,
    isDismissed,
    applyUpdate,
    dismissUpdate,
    restoreDismissed,
  } = updateState;

  if (!isUpdateAvailable) {
    return null;
  }

  // If user dismissed the full card, show a sleek mini floating button
  if (isDismissed) {
    return (
      <div className="fixed bottom-20 md:bottom-6 right-4 z-50 animate-bounce">
        <button
          onClick={restoreDismissed}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/30 hover:shadow-xl hover:from-emerald-500 hover:to-teal-500 transition-all cursor-pointer text-xs font-bold border border-emerald-400/40"
          title="نسخه جدید آماده نصب است"
        >
          <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>نسخه جدید آماده است</span>
          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
        </button>
      </div>
    );
  }

  // Full Floating Notification Card
  return (
    <div
      role="alert"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-3 right-3 md:left-auto md:right-6 md:w-[24rem] z-50 pointer-events-auto transition-all duration-300 animate-in fade-in slide-in-from-bottom-5"
    >
      <div className="relative overflow-hidden rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-emerald-500/80 dark:border-emerald-500/70 p-4 shadow-2xl shadow-emerald-950/20 text-right">
        {/* Subtle Top Accent Ribbon */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />

        {/* Close Button */}
        <button
          onClick={dismissUpdate}
          disabled={isUpdating}
          className="absolute top-3 left-3 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-40"
          title="بستن موقت (بعداً)"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Content */}
        <div className="flex items-start gap-3 pl-6">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20 shrink-0">
            <Sparkles className="w-5 h-5 text-amber-200" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-xs font-black text-slate-900 dark:text-white">
                نسخه جدید شیفت‌یار آماده است!
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold border border-emerald-200 dark:border-emerald-800">
                بروزرسانی
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              تغییرات و قابلیت‌های جدید بارگذاری شدند. با لمس دکمه زیر، برنامه در چند ثانیه به‌روزرسانی می‌شود (بدون پاک شدن هیچ‌یک از اطلاعات).
            </p>
          </div>
        </div>

        {/* Actions Area */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={dismissUpdate}
            disabled={isUpdating}
            className="px-3 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            بعداً یادآوری کن
          </button>

          <button
            type="button"
            onClick={applyUpdate}
            disabled={isUpdating}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] disabled:opacity-60 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/25 transition cursor-pointer"
          >
            {isUpdating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>در حال اعمال نسخه جدید...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 animate-spin-slow" />
                <span>🔄 به‌روزرسانی و بارگذاری مجدد</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
