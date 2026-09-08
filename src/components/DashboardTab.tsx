import React from 'react';
import {
  CalendarDays,
  Plus,
  Clock,
  Sparkles,
  CalendarCheck2,
  Layers,
  ArrowLeft,
  Coffee,
  Users,
  ChevronLeft,
  Plane,
  HeartHandshake,
  Calculator,
} from 'lucide-react';
import { Shift } from '../types';
import {
  toPersianDigits,
  getTodayJalali,
  formatJalaliReadable,
  formatJalali,
} from '../utils/jalali';
import { ShiftCard } from './ShiftCard';

interface DashboardTabProps {
  shifts: Shift[];
  onAddNew: () => void;
  onEdit: (shift: Shift) => void;
  onDelete: (id: string) => void;
  onNavigateToCalendar: () => void;
  onNavigateToShifts: () => void;
  onNavigateToSwaps?: () => void;
  onNavigateToRoster?: () => void;
  onOpenSalaryEstimator?: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  shifts,
  onAddNew,
  onEdit,
  onDelete,
  onNavigateToCalendar,
  onNavigateToShifts,
  onNavigateToSwaps,
  onNavigateToRoster,
  onOpenSalaryEstimator,
}) => {
  const todayJalali = getTodayJalali();
  const todayStr = formatJalali(todayJalali, false);

  // Today's shifts
  const todayShifts = shifts.filter((s) => {
    const sFormatted = formatJalali(
      { year: s.jalaliYear, month: s.jalaliMonth, day: s.jalaliDay },
      false
    );
    return sFormatted === todayStr;
  });

  // Shifts this week
  const thisWeekShifts = shifts.filter((s) => {
    return s.jalaliYear === todayJalali.year && s.jalaliMonth === todayJalali.month;
  });

  return (
    <div className="space-y-6 pb-20">
      {/* Header Greeting Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs text-sky-200 font-medium border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>دستیار هوشمند نوبت‌کاری شیفتیار</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            امروز {formatJalaliReadable(todayJalali)}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md">
            برنامه نوبت‌کاری، الگوهای چرخشی، محاسبات مرخصی قانون کار و ماتریس ۴ گروهی.
          </p>
        </div>

        {/* Decorative background shapes */}
        <div className="absolute -left-12 -bottom-12 w-48 h-48 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />
        <div className="absolute right-1/4 -top-12 w-36 h-36 rounded-full bg-sky-500/10 blur-xl pointer-events-none" />
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div
          onClick={onNavigateToCalendar}
          className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-blue-300 dark:hover:border-blue-700 transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-sky-300">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-xl font-black text-blue-900 dark:text-sky-400 font-mono">
              {toPersianDigits(todayShifts.length)}
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            شیفت‌های امروز
          </p>
          <p className="text-[11px] text-slate-400">نوبت کاری فعال</p>
        </div>

        <div
          onClick={onNavigateToCalendar}
          className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-sky-300 dark:hover:border-sky-700 transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
            <span className="text-xl font-black text-sky-600 dark:text-sky-400 font-mono">
              {toPersianDigits(thisWeekShifts.length)}
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            شیفت‌های این ماه
          </p>
          <p className="text-[11px] text-slate-400">کل شیفت‌های ماه جاری</p>
        </div>

        <div
          onClick={onNavigateToSwaps}
          className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-400 dark:hover:border-emerald-600 transition-all group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <Plane className="w-4 h-4" />
            </div>
            <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300">
              قانون کار
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            مانده مرخصی سالانه
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">محاسبه مانده و جابجایی 🡨</p>
        </div>
      </div>

      {/* Roster Feature Card */}
      {onNavigateToRoster && (
        <div
          onClick={onNavigateToRoster}
          className="bg-gradient-to-r from-blue-900/10 via-sky-500/10 to-indigo-900/10 dark:from-blue-950/40 dark:to-indigo-950/40 border border-sky-200 dark:border-sky-900/60 rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:border-sky-400 dark:hover:border-sky-600 transition-all shadow-xs group"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-900 text-sky-300 flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  برنامه نوبت‌کاری ۴ گروهی ۱۲ ساعته (Roster)
                </h3>
                <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950 px-2 py-0.5 rounded-full">
                  سازمانی
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                ماتریس ماهانه ۲ روزکار، ۲ شب‌کار، ۴ استراحت برای ۴ گروه ۳ نفره
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs font-bold text-blue-900 dark:text-sky-400 shrink-0">
            <span className="hidden sm:inline">مشاهده جدول</span>
            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          </div>
        </div>
      )}

      {/* Salary & Shift Estimator Feature Card */}
      {onOpenSalaryEstimator && (
        <div
          onClick={onOpenSalaryEstimator}
          className="bg-gradient-to-r from-emerald-900/10 via-teal-500/10 to-cyan-900/10 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:border-emerald-400 dark:hover:border-emerald-600 transition-all shadow-xs group"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
              <Calculator className="w-6 h-6 text-emerald-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  ماشین‌حساب فیش حقوقی و فوق‌العاده نوبت‌کاری
                </h3>
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                  قانون کار
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                برآورد حق شیفت (۱۰٪ تا ۲۲.۵٪)، اضافه‌کاری با ضریب ۱.۴ و دریافتی خالص ماهانه
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
            <span className="hidden sm:inline">محاسبه فیش حقوقی</span>
            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          </div>
        </div>
      )}

      {/* Section: Today's Shifts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              شیفت کاری امروز
            </h2>
          </div>

          {todayShifts.length > 0 && (
            <button
              onClick={onNavigateToCalendar}
              className="text-xs font-bold text-blue-900 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>مشاهده تقویم</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {todayShifts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 text-center border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <Coffee className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                امروز شیفت ثبت‌شده‌ای ندارید (استراحت / آف)
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                از تب تقویم الگوها می‌توانید الگوی چرخشی شیفت خود را تنظیم کنید.
              </p>
            </div>
            <button
              onClick={onNavigateToCalendar}
              className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-2xl text-xs font-bold transition-all shadow-md cursor-pointer"
            >
              مشاهده تقویم و الگوها
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {todayShifts.map((shift) => (
              <ShiftCard
                key={shift.id}
                shift={shift}
                onEdit={() => onEdit(shift)}
                onDelete={() => onDelete(shift.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Action Button for Custom Single Shift */}
      <div className="pt-2">
        <button
          onClick={onAddNew}
          className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-900 to-indigo-900 hover:from-blue-950 hover:to-indigo-950 text-white rounded-2xl font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.005]"
        >
          <Plus className="w-5 h-5" />
          <span>ثبت شیفت دستی جدید برای تاریخ خاص</span>
        </button>
      </div>
    </div>
  );
};
