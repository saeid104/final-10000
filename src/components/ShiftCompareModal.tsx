import React, { useState } from 'react';
import {
  Users2,
  Calendar,
  Sparkles,
  Heart,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronRight,
  ChevronLeft,
  Sun,
  Moon,
  Coffee,
  Check,
  Plus,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  jalaliToGregorian,
  toPersianDigits,
} from '../utils/jalali';
import { resolveShiftForDate } from '../utils/patternEngine';
import { getHolidayForDay } from '../utils/holidays';

interface ShiftCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ShiftProfile[];
  dayOverrides: DayOverride[];
}

export const ShiftCompareModal: React.FC<ShiftCompareModalProps> = ({
  isOpen,
  onClose,
  profiles,
  dayOverrides,
}) => {
  if (!isOpen) return null;

  const today = getTodayJalali();
  const [selectedYear, setSelectedYear] = useState<number>(today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);

  // Allow selecting multiple profile IDs (minimum 2 by default)
  const [selectedProfileIds, setSelectedProfileIds] = useState<string[]>(() => {
    if (profiles.length >= 2) {
      return [profiles[0].id, profiles[1].id];
    }
    return profiles.map((p) => p.id);
  });

  const toggleProfile = (id: string) => {
    if (selectedProfileIds.includes(id)) {
      if (selectedProfileIds.length > 1) {
        setSelectedProfileIds(selectedProfileIds.filter((pId) => pId !== id));
      }
    } else {
      setSelectedProfileIds([...selectedProfileIds, id]);
    }
  };

  const selectedProfiles = profiles.filter((p) =>
    selectedProfileIds.includes(p.id)
  );

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);
  const firstDayGregorian = jalaliToGregorian(selectedYear, selectedMonth, 1);
  const startingDayOfWeek = (firstDayGregorian.getDay() + 1) % 7;

  // Comparison stats
  let allOffDaysCount = 0;
  let allWorkDaysCount = 0;
  const goldenOffDays: number[] = [];

  const comparisonDays = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const holiday = getHolidayForDay(selectedMonth, day);

    const shiftResults = selectedProfiles.map((p) => {
      const resolved = resolveShiftForDate(
        p,
        { year: selectedYear, month: selectedMonth, day },
        dayOverrides
      );
      return {
        profile: p,
        resolved,
      };
    });

    const isAllOff =
      shiftResults.length > 0 && shiftResults.every((s) => s.resolved.isOff);
    const isAllWork =
      shiftResults.length > 0 && shiftResults.every((s) => !s.resolved.isOff);

    if (isAllOff) {
      allOffDaysCount++;
      goldenOffDays.push(day);
    } else if (isAllWork) {
      allWorkDaysCount++;
    }

    return {
      day,
      holiday,
      shiftResults,
      isAllOff,
      isAllWork,
    };
  });

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[95vh] overflow-y-auto text-right">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 flex items-center justify-center">
              <Users2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                تطبیق و مقایسه شیفت‌ها (همسر و همکاران)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                انتخاب چند شیفت همزمان و یافتن روزهای استراحت مشترک برای مسافرت و دورهمی
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Multi-Profile Selector Bar & Month Navigation */}
        <div className="space-y-3 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              انتخاب افراد و شیفت‌ها جهت تطبیق (کلیک برای انتخاب/عدم انتخاب):
            </span>

            {/* Month Switcher */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                onClick={handleNextMonth}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                title="ماه بعد"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-xs font-black text-slate-800 dark:text-slate-200 px-1">
                {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
              </span>
              <button
                onClick={handlePrevMonth}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                title="ماه قبل"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Profile Chips */}
          <div className="flex items-center gap-2 flex-wrap">
            {profiles.map((p) => {
              const isSelected = selectedProfileIds.includes(p.id);
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => toggleProfile(p.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-purple-600 text-white shadow-sm border border-purple-500'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:border-purple-400'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>
                    {p.personName || p.name} ({p.name})
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Golden Match Banner */}
        <div className="bg-emerald-600 dark:bg-emerald-700 text-white p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 text-white flex items-center justify-center font-black">
              <Sparkles className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-black flex items-center gap-2">
                <span>روزهای استراحت مشترک طلایی:</span>
                <span className="bg-white text-emerald-900 px-2.5 py-0.5 rounded-xl text-sm font-black">
                  {toPersianDigits(allOffDaysCount)} روز در این ماه
                </span>
              </h4>
              <p className="text-xs text-white/90 mt-1">
                {goldenOffDays.length > 0
                  ? `روزهای استراحت همزمان: ${goldenOffDays.map((d) => toPersianDigits(d)).join('، ')} ${MONTH_NAMES_FA[selectedMonth - 1]}`
                  : 'در این ماه روز استراحت مشترکی برای همه افراد انتخاب‌شده یافت نشد.'}
              </p>
            </div>
          </div>

          <div className="text-xs font-bold bg-black/20 px-3 py-1.5 rounded-xl text-emerald-100 self-start sm:self-auto">
            {toPersianDigits(selectedProfiles.length)} شیفت در حال مقایسه
          </div>
        </div>

        {/* Calendar Comparison Matrix */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1">
            {WEEKDAY_NAMES_FA.map((dName, idx) => (
              <div key={idx} className={idx === 6 ? 'text-rose-500' : ''}>
                {dName.slice(0, 2)}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: startingDayOfWeek }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="min-h-[72px] rounded-xl bg-slate-100/40 dark:bg-slate-800/20"
              />
            ))}

            {comparisonDays.map(({ day, holiday, shiftResults, isAllOff }) => {
              const isFriday = (startingDayOfWeek + day - 1) % 7 === 6;

              return (
                <div
                  key={day}
                  className={`min-h-[72px] p-1.5 rounded-xl border flex flex-col justify-between transition ${
                    isAllOff
                      ? 'bg-emerald-500 dark:bg-emerald-600 border-emerald-600 text-white shadow-md ring-2 ring-emerald-400/50'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                  } ${holiday && !isAllOff ? 'ring-1 ring-rose-400' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-black ${
                        isAllOff
                          ? 'text-white text-sm drop-shadow-sm'
                          : isFriday || holiday
                          ? 'text-rose-500'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {toPersianDigits(day)}
                    </span>
                    {isAllOff && (
                      <span className="text-[9px] font-black bg-white text-emerald-800 px-1 py-0.2 rounded-md shadow-xs">
                        تعطیل مشترک
                      </span>
                    )}
                  </div>

                  {/* Badges for each person */}
                  <div className="space-y-0.5 mt-1">
                    {shiftResults.map(({ profile, resolved }) => (
                      <div
                        key={profile.id}
                        style={{
                          backgroundColor: isAllOff
                            ? 'rgba(0,0,0,0.25)'
                            : resolved.displayColor || '#64748b',
                        }}
                        className="text-[8px] font-black text-white px-1 py-0.5 rounded truncate leading-tight text-center shadow-2xs"
                        title={`${profile.personName || profile.name}: ${resolved.displayTitle}`}
                      >
                        <span className="opacity-90">{profile.personName?.slice(0, 4)}: </span>
                        <span>{resolved.displayTitle?.slice(0, 6)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span>خانه سبز پررنگ: استراحت همزمان همه افراد</span>
            </span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs cursor-pointer transition"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
