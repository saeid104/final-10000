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

  const [profile1Id, setProfile1Id] = useState<string>(profiles[0]?.id || '');
  const [profile2Id, setProfile2Id] = useState<string>(
    profiles[1]?.id || profiles[0]?.id || ''
  );

  const profile1 = profiles.find((p) => p.id === profile1Id) || profiles[0];
  const profile2 = profiles.find((p) => p.id === profile2Id) || profiles[1] || profiles[0];

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);
  const firstDayGregorian = jalaliToGregorian(selectedYear, selectedMonth, 1);
  const startingDayOfWeek = (firstDayGregorian.getDay() + 1) % 7;

  // Comparison logic for the month
  let bothOffDaysCount = 0;
  let bothWorkDaysCount = 0;
  let oppositeShiftsCount = 0; // one day, one night
  const goldenOffDays: number[] = [];

  const comparisonDays = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const shift1 = profile1
      ? resolveShiftForDate(profile1, { year: selectedYear, month: selectedMonth, day }, dayOverrides)
      : null;
    const shift2 = profile2
      ? resolveShiftForDate(profile2, { year: selectedYear, month: selectedMonth, day }, dayOverrides)
      : null;
    const holiday = getHolidayForDay(selectedMonth, day);

    const p1Off = shift1?.isOff;
    const p2Off = shift2?.isOff;

    let matchStatus: 'both_off' | 'both_work' | 'opposite' | 'mixed' = 'mixed';
    if (p1Off && p2Off) {
      matchStatus = 'both_off';
      bothOffDaysCount++;
      goldenOffDays.push(day);
    } else if (!p1Off && !p2Off) {
      matchStatus = 'both_work';
      bothWorkDaysCount++;
      if (
        (shift1?.step.type === 'day' && shift2?.step.type === 'night') ||
        (shift1?.step.type === 'night' && shift2?.step.type === 'day')
      ) {
        oppositeShiftsCount++;
      }
    } else {
      matchStatus = 'mixed';
    }

    return {
      day,
      shift1,
      shift2,
      holiday,
      matchStatus,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 flex items-center justify-center">
              <Users2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                تطبیق و مقایسه دو شیفت باهم
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                یافتن روزهای تعطیل مشترک با همسر، دوست یا همکار برای مسافرت و مهمانی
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

        {/* Profile Selectors and Month Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              نفر اول:
            </label>
            <select
              value={profile1Id}
              onChange={(e) => setProfile1Id(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.personName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              نفر دوم (همسر / همکار):
            </label>
            <select
              value={profile2Id}
              onChange={(e) => setProfile2Id(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.personName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              ماه مقایسه:
            </label>
            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1.5">
              <button
                onClick={handlePrevMonth}
                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
                title="ماه قبل"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
              </span>
              <button
                onClick={handleNextMonth}
                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
                title="ماه بعد"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Golden Match Banner */}
        <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent dark:from-emerald-950/40 dark:to-slate-900 border border-emerald-300 dark:border-emerald-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-black">
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>روزهای طلایی (هر دو نفر استراحت):</span>
                <span className="text-emerald-600 dark:text-emerald-400 text-base">
                  {toPersianDigits(bothOffDaysCount)} روز در این ماه
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {goldenOffDays.length > 0
                  ? `روزهای: ${goldenOffDays.map((d) => toPersianDigits(d)).join('، ')} ${MONTH_NAMES_FA[selectedMonth - 1]}`
                  : 'در این ماه روز استراحت مشترک همزمانی وجود ندارد.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto text-xs font-bold text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <span>شیفت‌های متضاد روز/شب: {toPersianDigits(oppositeShiftsCount)} روز</span>
          </div>
        </div>

        {/* Dual Calendar Grid */}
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
              <div key={`empty-${i}`} className="min-h-[64px] rounded-xl bg-slate-100/40 dark:bg-slate-800/20"></div>
            ))}

            {comparisonDays.map(({ day, shift1, shift2, holiday, matchStatus }) => {
              const isFriday = (startingDayOfWeek + day - 1) % 7 === 6;
              const isGolden = matchStatus === 'both_off';

              return (
                <div
                  key={day}
                  className={`min-h-[64px] p-1 rounded-xl border flex flex-col justify-between transition ${
                    isGolden
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                  } ${holiday ? 'ring-1 ring-rose-400' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-black ${
                        isGolden
                          ? 'text-emerald-700 dark:text-emerald-300 font-extrabold'
                          : isFriday || holiday
                          ? 'text-rose-500'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {toPersianDigits(day)}
                    </span>
                    {isGolden && <Sparkles className="w-3 h-3 text-emerald-500" />}
                  </div>

                  {/* Dual Pills */}
                  <div className="space-y-0.5 mt-0.5">
                    {/* Person 1 pill */}
                    <div
                      style={{ backgroundColor: shift1?.displayColor || '#64748b' }}
                      className="text-[8px] font-black text-white px-1 py-0.5 rounded truncate leading-tight text-center"
                      title={`${profile1.personName}: ${shift1?.displayTitle}`}
                    >
                      {shift1?.displayTitle?.slice(0, 7) || 'آف'}
                    </div>

                    {/* Person 2 pill */}
                    <div
                      style={{ backgroundColor: shift2?.displayColor || '#94a3b8' }}
                      className="text-[8px] font-black text-white px-1 py-0.5 rounded truncate leading-tight text-center"
                      title={`${profile2.personName}: ${shift2?.displayTitle}`}
                    >
                      {shift2?.displayTitle?.slice(0, 7) || 'آف'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>کادر سبز: تعطیل مشترک</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: profile1.color }}></span>
              <span>{profile1.personName}</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: profile2.color }}></span>
              <span>{profile2.personName}</span>
            </span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
