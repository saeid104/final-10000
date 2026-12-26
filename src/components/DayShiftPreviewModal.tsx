import React from 'react';
import {
  X,
  Calendar,
  Users,
  Building2,
  Clock,
  Info,
  CheckCircle2,
  Sparkles,
  RotateCcw,
  ArrowRightLeft,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
} from '../utils/jalali';
import { getHolidayForDay, getEventForDay } from '../utils/holidays';
import { resolveShiftForDate, getPatternForDate, getPatternSummaryLabel } from '../utils/patternEngine';
import { useModalBackButton } from '../utils/backButtonManager';

interface DayShiftPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  month: number;
  day: number;
  activeProfile: ShiftProfile;
  allProfiles: ShiftProfile[];
  dayOverrides: DayOverride[];
  onSelectProfile?: (id: string) => void;
  onNavigateToRoster?: () => void;
  onNavigateToSwaps?: (
    profileId: string,
    day: number,
    month: number,
    year: number,
    action?: 'swap' | 'leave'
  ) => void;
  onDeleteOverride?: (id: string) => void;
}

export const DayShiftPreviewModal: React.FC<DayShiftPreviewModalProps> = ({
  isOpen,
  onClose,
  year,
  month,
  day,
  activeProfile,
  allProfiles,
  dayOverrides,
  onNavigateToRoster,
  onNavigateToSwaps,
  onDeleteOverride,
}) => {
  useModalBackButton(isOpen, onClose);

  if (!isOpen || !activeProfile) return null;

  const targetDate = {
    year: Number(year) || 1404,
    month: Math.max(1, Math.min(12, Number(month) || 1)),
    day: Math.max(1, Math.min(31, Number(day) || 1)),
  };
  const weekdayIdx = getWeekdayIndex(targetDate);
  const weekdayName = WEEKDAY_NAMES_FA[weekdayIdx] || 'روز';
  const holiday = getHolidayForDay(targetDate.month, targetDate.day, targetDate.year);
  const event = getEventForDay(targetDate.month, targetDate.day, targetDate.year);

  // Resolved shift for active profile
  const resolved = resolveShiftForDate(activeProfile, targetDate, dayOverrides);
  const patternSummary = getPatternSummaryLabel(getPatternForDate(activeProfile, targetDate).patternSteps);
  const hasOverride = !!resolved.override;

  // Other colleagues / shift pairs
  const otherProfiles = (allProfiles || []).filter((p) => p && p.id !== activeProfile.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] shadow-2xl overflow-hidden my-auto text-right animate-in zoom-in-95 flex flex-col text-slate-800 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Sticky & shrink-0 (Always Visible) */}
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/95 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center font-bold text-white shadow-xs shrink-0"
              style={{ backgroundColor: activeProfile.color || '#1e3a8a' }}
            >
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                {weekdayName} {toPersianDigits(targetDate.day)} {MONTH_NAMES_FA[targetDate.month - 1]} {toPersianDigits(targetDate.year)}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                استعلام نوبت‌کاری {activeProfile.personName || activeProfile.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
            title="بستن پنجره"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body - flex-1 min-h-0 so it scrolls smoothly inside without pushing header/footer out */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5 text-xs overscroll-contain">
          {/* Iranian Holiday / Event Notice */}
          {holiday ? (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2.5 text-rose-800 dark:text-rose-300">
              <span className="px-2 py-0.5 rounded-lg bg-rose-500 text-white font-bold text-[10px]">
                تعطیل رسمی
              </span>
              <span className="font-bold text-xs">{holiday.title}</span>
            </div>
          ) : event ? (
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="text-[10px] font-bold text-slate-500">مناسبت:</span>
              <span className="text-xs">{event.title}</span>
            </div>
          ) : null}

          {/* Section 1: Active Profile Shift Card */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-bold px-1">
              <span>نوبت‌کاری شما ({activeProfile.personName}):</span>
              {hasOverride && (
                <span className="bg-amber-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                  <span>تغییر یافته (ثبت‌شده)</span>
                </span>
              )}
            </div>

            <div
              className={`p-4 rounded-2xl border text-white shadow-sm space-y-2.5 relative overflow-hidden transition-all ${
                hasOverride ? 'ring-2 ring-amber-500 border-amber-400' : ''
              }`}
              style={{
                backgroundColor: hasOverride ? '#b45309' : resolved.displayColor,
                borderColor: hasOverride ? '#f59e0b' : resolved.displayColor,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black bg-black/25 backdrop-blur-xs px-2.5 py-1 rounded-xl">
                  {resolved.displayTitle}
                </span>
                <span className="text-xs font-mono font-bold">
                  {resolved.displayTime || (resolved.isOff ? 'استراحت / آف' : 'نوبت کاری')}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-white/90 pt-1.5 border-t border-white/20">
                <span className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{activeProfile.companyName || activeProfile.workshop || 'محل کار'}</span>
                </span>
                <span className="font-bold">
                  {resolved.isOff ? '☕ وضعیت: استراحت / آف' : '💼 وضعیت: شیفت کاری موظفی'}
                </span>
              </div>

              {/* Distinct override highlight banner */}
              {hasOverride && resolved.override && (
                <div className="text-[11px] bg-black/40 p-3 rounded-xl text-white font-medium space-y-2 border border-amber-300/50">
                  <div className="font-black text-amber-200 flex items-center justify-between gap-1.5 flex-wrap">
                    <span>
                      {resolved.override.type === 'leave' && '✈️ تغییر ثبت‌شده: مرخصی استحقاقی / استعلاجی'}
                      {resolved.override.type === 'swap' && `🔄 جابجایی ثبت‌شده با ${resolved.override.swapPerson || 'همکار'}`}
                      {resolved.override.type === 'overtime' && '⚡ اضافه کاری ثبت‌شده'}
                      {resolved.override.type === 'hourly_work' && '⏱️ کارکرد ساعتی'}
                      {resolved.override.type === 'note' && '📝 تغییر ثبت‌شده: یادداشت شیفت'}
                    </span>
                    {onDeleteOverride && (
                      <button
                        type="button"
                        onClick={() => {
                          if (resolved.override) {
                            onDeleteOverride(resolved.override.id);
                          }
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] flex items-center gap-1 transition cursor-pointer shadow-xs"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>لغو جابجایی و بازگشت به نوبت اصلی</span>
                      </button>
                    )}
                  </div>
                  {resolved.override.noteText && (
                    <p className="text-[10px] text-amber-100 opacity-90">
                      توضیحات: {resolved.override.noteText}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Other Pairs / Colleagues Shifts on this Day */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between px-1">
              <span className="font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5 text-xs">
                <Users className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                <span>نوبت‌کاری سایر زوج‌ها و همکاران در این روز:</span>
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                {toPersianDigits(otherProfiles.length)} همکار
              </span>
            </div>

            {otherProfiles.length === 0 ? (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 text-xs">
                همکار یا زوج کاری دیگری تعریف نشده است. از نوار بالای تقویم الگوها می‌توانید الگوهای همکاران خود را اضافه نمایید تا وضعیت شیفت همزمان آنان را در این بخش مشاهده کنید.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                {otherProfiles.map((colleague) => {
                  const colResolved = resolveShiftForDate(colleague, targetDate, dayOverrides);
                  const colHasOverride = !!colResolved.override;
                  const cName = colleague.personName || colleague.name || 'همکار';
                  const cInitial = cName.trim().charAt(0) || 'ه';

                  return (
                    <div
                      key={colleague.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                        colHasOverride
                          ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/80 ring-1 ring-amber-400/50'
                          : 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {/* Colleague Info */}
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-xs"
                          style={{ backgroundColor: colleague.color || '#3b82f6' }}
                        >
                          {cInitial}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-800 dark:text-slate-200 truncate text-xs flex items-center gap-1.5">
                            <span>{cName}</span>
                            {colHasOverride && (
                              <span className="bg-amber-500 text-white font-black text-[9px] px-1.5 py-0.5 rounded-md shrink-0">
                                {colResolved.override?.type === 'leave'
                                  ? 'مرخصی'
                                  : colResolved.override?.type === 'swap'
                                  ? 'جابجایی'
                                  : 'تغییر'}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            {colleague.workshop || colleague.companyName || 'همکار'}
                          </div>
                        </div>
                      </div>

                      {/* Shift Badge & Timing */}
                      <div className="text-left shrink-0 space-y-0.5">
                        <span
                          className="inline-block text-[10px] font-black px-2.5 py-1 rounded-xl text-white shadow-2xs"
                          style={{
                            backgroundColor: colResolved.displayColor,
                          }}
                        >
                          {colResolved.displayTitle}
                        </span>
                        {colResolved.displayTime && !colResolved.isOff && (
                          <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400">
                            {colResolved.displayTime}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 3: Action & Navigation Notice */}
          <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 flex items-start gap-2.5 text-xs text-blue-950 dark:text-blue-200">
            <Info className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-blue-900 dark:text-blue-200">
                استعلام و مدیریت نوبت‌کاری
              </p>
              <p className="leading-relaxed text-[11px] text-blue-900/80 dark:text-blue-300">
                وضعیت شیفت در این روز بر اساس الگوی فعال محاسبه شده است. برای ثبت یا تغییر هرگونه جابجایی، مرخصی و اضافه‌کار می‌توانید مستقیماً از دکمه زیر استفاده کنید.
              </p>
            </div>
          </div>
        </div>

        {/* Footer - Sticky & shrink-0 (Always Visible at bottom) */}
        <div className="shrink-0 p-3 sm:p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/95 sticky bottom-0 z-20 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {onNavigateToSwaps && (
              hasOverride ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateToSwaps(
                      activeProfile.id,
                      targetDate.day,
                      targetDate.month,
                      targetDate.year,
                      (resolved.override?.type as any) || 'swap'
                    );
                  }}
                  className="px-3 py-2 text-xs font-black text-amber-950 dark:text-amber-200 bg-amber-400 hover:bg-amber-500 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>مدیریت و ویرایش این تغییر</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateToSwaps(activeProfile.id, targetDate.day, targetDate.month, targetDate.year, 'swap');
                    }}
                    className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-black text-amber-950 dark:text-amber-200 bg-amber-400 hover:bg-amber-500 rounded-xl transition flex items-center gap-1 cursor-pointer shadow-xs active:scale-95"
                    title="تعویض دوطرفه شیفت با یک همکار"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>🔄 ثبت جابجایی</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateToSwaps(activeProfile.id, targetDate.day, targetDate.month, targetDate.year, 'leave');
                    }}
                    className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-black text-pink-900 dark:text-pink-200 bg-pink-100 dark:bg-pink-950/80 hover:bg-pink-200 dark:hover:bg-pink-900 rounded-xl transition flex items-center gap-1 cursor-pointer border border-pink-300 dark:border-pink-800 active:scale-95"
                    title="ثبت مرخصی روزانه یا ساعتی"
                  >
                    <span>✈️ مرخصی</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateToSwaps(activeProfile.id, targetDate.day, targetDate.month, targetDate.year, 'overtime');
                    }}
                    className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-black text-orange-900 dark:text-orange-200 bg-orange-100 dark:bg-orange-950/80 hover:bg-orange-200 dark:hover:bg-orange-900 rounded-xl transition flex items-center gap-1 cursor-pointer border border-orange-300 dark:border-orange-800 active:scale-95"
                    title="ثبت اضافه‌کاری شیفت"
                  >
                    <span>⚡ اضافه‌کار</span>
                  </button>
                </>
              )
            )}

            {onNavigateToRoster && (
              <button
                type="button"
                onClick={onNavigateToRoster}
                className="hidden sm:flex px-2.5 py-1.5 text-[11px] font-bold text-sky-900 dark:text-sky-200 bg-sky-100 dark:bg-sky-950/80 hover:bg-sky-200 dark:hover:bg-sky-900 rounded-xl transition items-center gap-1 cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>سایر کارگاه‌ها</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 sm:px-5 py-1.5 sm:py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer shrink-0 mr-auto"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
