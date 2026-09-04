import React from 'react';
import {
  X,
  Calendar,
  Layers,
  Sparkles,
  HeartHandshake,
  ArrowRightLeft,
  Building2,
  Clock,
  Info,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
} from '../utils/jalali';
import { getHolidayForDay, getEventForDay } from '../utils/holidays';
import {
  resolveShiftForDate,
  getPatternSummaryLabel,
  arePatternsEqual,
} from '../utils/patternEngine';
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
  onNavigateToSwapsTab: (
    targetProfileId?: string,
    targetDay?: number,
    targetMonth?: number,
    targetYear?: number,
    targetAction?: 'swap' | 'leave'
  ) => void;
  onSelectProfile: (id: string) => void;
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
  onNavigateToSwapsTab,
  onSelectProfile,
}) => {
  useModalBackButton(isOpen, onClose);

  if (!isOpen) return null;

  const targetDate = { year, month, day };
  const weekdayIdx = getWeekdayIndex(targetDate);
  const weekdayName = WEEKDAY_NAMES_FA[weekdayIdx];
  const holiday = getHolidayForDay(month, day, year);
  const event = getEventForDay(month, day, year);

  const resolved = resolveShiftForDate(
    activeProfile,
    targetDate,
    dayOverrides
  );

  const patternSummary = getPatternSummaryLabel(activeProfile.patternSteps);

  // Find colleagues who have the same shift pattern structure
  const matchingPatternProfiles = allProfiles.filter((p) =>
    arePatternsEqual(p.patternSteps, activeProfile.patternSteps)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-4 text-right animate-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white shadow-xs"
              style={{ backgroundColor: activeProfile.color || '#1e3a8a' }}
            >
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                {weekdayName} {toPersianDigits(day)} {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                برنامه نوبت‌کاری {activeProfile.personName} ({activeProfile.companyName || activeProfile.name})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
          {/* Iranian Holiday / Commemoration Notice */}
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

          {/* Current Day Shift Visual Card */}
          <div
            className="p-4 rounded-2xl border text-white shadow-sm space-y-2.5 relative overflow-hidden"
            style={{
              backgroundColor: resolved.displayColor,
              borderColor: resolved.displayColor,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black bg-black/25 backdrop-blur-xs px-2.5 py-1 rounded-xl">
                {resolved.displayTitle}
              </span>
              <span className="text-xs font-mono font-bold">
                {resolved.displayTime || (resolved.isOff ? 'استراحت' : 'نوبت کاری')}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/90 pt-1.5 border-t border-white/20">
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" />
                <span>{activeProfile.companyName || 'محل کار مشخص نشده'}</span>
              </span>
              <span className="font-bold">
                {resolved.isOff ? '☕ وضعیت: استراحت / آف' : '💼 وضعیت: شیفت کاری موظفی'}
              </span>
            </div>

            {resolved.override && (
              <div className="text-[11px] bg-black/25 p-2.5 rounded-xl text-white font-medium space-y-1">
                <div className="font-bold flex items-center gap-1">
                  {resolved.override.type === 'leave' && '✈️ تغییر ثبت‌شده: مرخصی'}
                  {resolved.override.type === 'swap' && `🔄 تغییر ثبت‌شده: جابجایی شیفت با ${resolved.override.swapPerson || 'همکار'}`}
                  {resolved.override.type === 'note' && '📝 یادداشت ثبت‌شده برای این روز'}
                </div>
                {resolved.override.noteText && (
                  <p className="text-[10px] opacity-90">
                    توضیحات: {resolved.override.noteText}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Profile & Pattern Information */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 dark:text-slate-400 font-bold">الگوی کاری منتسب:</span>
              <span className="font-black text-slate-800 dark:text-slate-200">
                {patternSummary}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 dark:text-slate-400 font-bold">گروه هم‌الگو / همکاران قابل جابجایی:</span>
              <span className="font-bold text-blue-900 dark:text-sky-400">
                {toPersianDigits(matchingPatternProfiles.length)} نفر با این الگو
              </span>
            </div>
          </div>

          {/* Read-Only Notice and Action Link to Dedicated Swap Tab */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-3">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-amber-950 dark:text-amber-200">
                  جهت اعمال تغییرات شیفت، ثبت مرخصی یا جابجایی:
                </p>
                <p className="text-[11px] text-amber-900/80 dark:text-amber-300 leading-relaxed">
                  طبق ضوابط سامانه، تقویم اصلی نوبت‌دهی در وضعیت مشاهده و بازبینی قرار دارد. هرگونه تغییر در نوبت، ثبت مرخصی، اضافه‌کار یا تعویض شیفت باید از طریق <strong>بخش اختصاصی جابجایی و مرخصی‌ها</strong> ثبت شود و نتایج بلافاصله در همین تقویم اعمال خواهد شد.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToSwapsTab(activeProfile.id, day, month, year, 'swap');
                }}
                className="w-full py-2.5 px-3 bg-blue-900 hover:bg-blue-800 text-white rounded-xl font-black text-xs transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
              >
                <ArrowRightLeft className="w-4 h-4 text-sky-300" />
                <span>انتقال به جابجایی این روز</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToSwapsTab(activeProfile.id, day, month, year, 'leave');
                }}
                className="w-full py-2.5 px-3 bg-pink-700 hover:bg-pink-600 text-white rounded-xl font-black text-xs transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
              >
                <span>✈️</span>
                <span>ثبت مرخصی برای این روز</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
