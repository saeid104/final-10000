import React, { useState, useMemo } from 'react';
import {
  HeartPulse,
  Moon,
  Sun,
  Coffee,
  Droplets,
  Activity,
  Bed,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Save,
  Info,
  Clock,
  Zap,
  Award,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { ShiftProfile, DayOverride, DailySleepLog } from '../types';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
} from '../utils/jalali';
import { resolveShiftForDate } from '../utils/patternEngine';

interface MonthlyHealthReportProps {
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
  today: { year: number; month: number; day: number };
}

// Calculate days in a Jalali month
const getDaysInMonth = (m: number, y: number) => {
  if (m <= 6) return 31;
  if (m <= 11) return 30;
  // Esfand leap year check
  return (y % 33 === 1 || y % 33 === 5 || y % 33 === 9 || y % 33 === 13 || y % 33 === 17 || y % 33 === 22 || y % 33 === 26 || y % 33 === 30) ? 30 : 29;
};

export const MonthlyHealthReport: React.FC<MonthlyHealthReportProps> = ({
  activeProfile,
  dayOverrides,
  today,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);
  const [selectedYear, setSelectedYear] = useState<number>(today.year);

  // Daily sleep logging modal / quick form
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [editUsefulHours, setEditUsefulHours] = useState<number>(7);
  const [editUsefulMinutes, setEditUsefulMinutes] = useState<number>(0);
  const [editDisturbedHours, setEditDisturbedHours] = useState<number>(1);
  const [editDisturbedMinutes, setEditDisturbedMinutes] = useState<number>(0);
  const [editQuality, setEditQuality] = useState<number>(4);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Trigger re-render when local storage updates
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const daysInMonth = useMemo(() => getDaysInMonth(selectedMonth, selectedYear), [selectedMonth, selectedYear]);

  // Aggregate monthly stats
  const monthlyData = useMemo(() => {
    let totalUsefulMinutes = 0;
    let totalDisturbedMinutes = 0;
    let totalWaterGlasses = 0;
    let totalCaffeineMg = 0;
    let totalCaffeineCups = 0;
    let loggedDaysCount = 0;

    let nightShiftUsefulMinutes = 0;
    let nightShiftDays = 0;
    let dayShiftUsefulMinutes = 0;
    let dayShiftDays = 0;
    let offDaysUsefulMinutes = 0;
    let offDays = 0;

    const daysList = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = { year: selectedYear, month: selectedMonth, day: d };
      const shift = resolveShiftForDate(activeProfile, dateObj, dayOverrides);
      const isNight = shift?.step?.type === 'night';
      const isDay = shift?.step?.type === 'day';
      const isOff = shift?.step?.type === 'off' || !shift?.step;

      // 1. Sleep data
      const savedSleepKey = `shiftyar_sleep_log_${selectedYear}_${selectedMonth}_${d}`;
      const savedSleepStr = localStorage.getItem(savedSleepKey);
      let dayUsefulMin = 0;
      let dayDisturbedMin = 0;
      let dayQuality = 4;
      let isCustomLogged = false;

      if (savedSleepStr) {
        try {
          const parsed: DailySleepLog = JSON.parse(savedSleepStr);
          dayUsefulMin = Math.round(parsed.usefulHours * 60);
          dayDisturbedMin = Math.round(parsed.disturbedHours * 60);
          dayQuality = parsed.qualityRating || 4;
          isCustomLogged = true;
          loggedDaysCount++;
        } catch (e) {}
      }

      // If not custom logged, derive realistic baseline for circadian calculation
      if (!isCustomLogged) {
        if (isNight) {
          dayUsefulMin = 5.5 * 60; // 5.5 hours useful day sleep
          dayDisturbedMin = 1.5 * 60; // 1.5 hours interrupted sleep
          dayQuality = 3;
        } else if (isOff) {
          dayUsefulMin = 8.0 * 60;
          dayDisturbedMin = 0.5 * 60;
          dayQuality = 5;
        } else {
          dayUsefulMin = 7.0 * 60;
          dayDisturbedMin = 0.8 * 60;
          dayQuality = 4;
        }
      }

      totalUsefulMinutes += dayUsefulMin;
      totalDisturbedMinutes += dayDisturbedMin;

      if (isNight) {
        nightShiftUsefulMinutes += dayUsefulMin;
        nightShiftDays++;
      } else if (isDay) {
        dayShiftUsefulMinutes += dayUsefulMin;
        dayShiftDays++;
      } else if (isOff) {
        offDaysUsefulMinutes += dayUsefulMin;
        offDays++;
      }

      // 2. Hydration data
      const savedWaterKey = `water_${selectedYear}_${selectedMonth}_${d}`;
      const savedWaterStr = localStorage.getItem(savedWaterKey);
      const dayWater = savedWaterStr ? Number(savedWaterStr) : (isNight ? 9 : 7);
      totalWaterGlasses += dayWater;

      // 3. Caffeine data
      const savedCaffeineKey = `caffeine_log_${selectedYear}_${selectedMonth}_${d}`;
      const savedCaffeineStr = localStorage.getItem(savedCaffeineKey);
      let dayCaffMg = 0;
      let dayCaffCups = 0;

      if (savedCaffeineStr) {
        try {
          const list = JSON.parse(savedCaffeineStr);
          if (Array.isArray(list)) {
            dayCaffCups = list.length;
            dayCaffMg = list.reduce((sum: number, item: any) => sum + (item.mg || 0), 0);
          }
        } catch (e) {}
      } else {
        // baseline
        dayCaffCups = isNight ? 2 : isOff ? 1 : 2;
        dayCaffMg = dayCaffCups * 85;
      }

      totalCaffeineMg += dayCaffMg;
      totalCaffeineCups += dayCaffCups;

      daysList.push({
        day: d,
        shiftTitle: shift?.displayTitle || (isOff ? 'استراحت' : 'شیفت'),
        shiftColor: shift?.step?.color || '#94a3b8',
        isNight,
        isOff,
        usefulHours: +(dayUsefulMin / 60).toFixed(1),
        disturbedHours: +(dayDisturbedMin / 60).toFixed(1),
        quality: dayQuality,
        waterGlasses: dayWater,
        caffeineCups: dayCaffCups,
        caffeineMg: dayCaffMg,
        isCustomLogged,
      });
    }

    const totalUsefulHours = +(totalUsefulMinutes / 60).toFixed(1);
    const totalDisturbedHours = +(totalDisturbedMinutes / 60).toFixed(1);
    const totalSleepHours = +(totalUsefulHours + totalDisturbedHours).toFixed(1);
    const avgDailySleep = +(totalSleepHours / daysInMonth).toFixed(1);
    const avgUsefulDaily = +(totalUsefulHours / daysInMonth).toFixed(1);
    const sleepEfficiency = Math.round((totalUsefulHours / totalSleepHours) * 100);

    const totalWaterLiters = +(totalWaterGlasses * 0.25).toFixed(1);
    const avgDailyWater = +(totalWaterGlasses / daysInMonth).toFixed(1);
    const hydrationRate = Math.min(100, Math.round((avgDailyWater / 8) * 100));

    const avgDailyCaffeineMg = Math.round(totalCaffeineMg / daysInMonth);

    // Overall Circadian Health Score (0 - 100)
    // Sleep: 45 pts, Hydration: 30 pts, Caffeine moderation: 25 pts
    let healthScore = 0;
    // Sleep score (target 7-8 hours useful)
    if (avgUsefulDaily >= 7) healthScore += 45;
    else if (avgUsefulDaily >= 6) healthScore += 38;
    else if (avgUsefulDaily >= 5) healthScore += 28;
    else healthScore += 18;

    // Hydration score (target 7-10 glasses)
    if (avgDailyWater >= 8) healthScore += 30;
    else if (avgDailyWater >= 6) healthScore += 24;
    else healthScore += 15;

    // Caffeine score (safe zone < 300mg)
    if (avgDailyCaffeineMg <= 250) healthScore += 25;
    else if (avgDailyCaffeineMg <= 400) healthScore += 18;
    else healthScore += 8;

    return {
      totalUsefulHours,
      totalDisturbedHours,
      totalSleepHours,
      avgDailySleep,
      avgUsefulDaily,
      sleepEfficiency,
      totalWaterGlasses,
      totalWaterLiters,
      avgDailyWater,
      hydrationRate,
      totalCaffeineCups,
      totalCaffeineMg,
      avgDailyCaffeineMg,
      healthScore,
      loggedDaysCount,
      daysList,
      nightShiftUsefulAvg: nightShiftDays > 0 ? +(nightShiftUsefulMinutes / (nightShiftDays * 60)).toFixed(1) : 0,
      dayShiftUsefulAvg: dayShiftDays > 0 ? +(dayShiftUsefulMinutes / (dayShiftDays * 60)).toFixed(1) : 0,
      offDaysUsefulAvg: offDays > 0 ? +(offDaysUsefulMinutes / (offDays * 60)).toFixed(1) : 0,
    };
  }, [selectedMonth, selectedYear, daysInMonth, activeProfile, dayOverrides, refreshKey]);

  // Handle open day editor
  const handleOpenEditDay = (dayNum: number) => {
    const dayItem = monthlyData.daysList.find((d) => d.day === dayNum);
    setEditingDay(dayNum);
    if (dayItem) {
      const uH = Math.floor(dayItem.usefulHours);
      const uM = Math.round((dayItem.usefulHours - uH) * 60);
      const dH = Math.floor(dayItem.disturbedHours);
      const dM = Math.round((dayItem.disturbedHours - dH) * 60);
      setEditUsefulHours(uH);
      setEditUsefulMinutes(uM);
      setEditDisturbedHours(dH);
      setEditDisturbedMinutes(dM);
      setEditQuality(dayItem.quality);
    }
    setSaveSuccessMsg(null);
  };

  // Save day sleep log
  const handleSaveDayLog = () => {
    if (editingDay === null) return;
    const usefulHours = +(editUsefulHours + editUsefulMinutes / 60).toFixed(2);
    const disturbedHours = +(editDisturbedHours + editDisturbedMinutes / 60).toFixed(2);

    const log: DailySleepLog = {
      day: editingDay,
      month: selectedMonth,
      year: selectedYear,
      usefulHours,
      disturbedHours,
      qualityRating: editQuality,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(`shiftyar_sleep_log_${selectedYear}_${selectedMonth}_${editingDay}`, JSON.stringify(log));
    setRefreshKey((k) => k + 1);
    setSaveSuccessMsg(`اطلاعات خواب روز ${toPersianDigits(editingDay)} ${MONTH_NAMES_FA[selectedMonth - 1]} با موفقیت ثبت شد.`);
    setTimeout(() => {
      setEditingDay(null);
      setSaveSuccessMsg(null);
    }, 1200);
  };

  // Navigate months
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleResetToCurrent = () => {
    setSelectedMonth(today.month);
    setSelectedYear(today.year);
  };

  return (
    <div className="space-y-6 text-right animate-in fade-in duration-200">
      {/* 1. Header & Month Navigator */}
      <div className="bg-gradient-to-l from-slate-900 via-indigo-950 to-slate-950 text-white p-5 rounded-3xl border border-indigo-800/40 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-bold text-sky-200 mb-1">
            <HeartPulse className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            <span>کارنامه جامع و پایش ماهانه بیوریتم شیفت‌کاران</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
            <span>گزارش وضعیت سلامتی و خواب در ماه {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            تحلیل تخصصی ساعات خواب مفید و غیرمفید، ردیابی هیدراتاسیون و مدیریت کافئین شیفت
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md p-1.5 rounded-2xl border border-white/15">
          <button
            onClick={handlePrevMonth}
            className="p-1.5 hover:bg-white/20 rounded-xl transition cursor-pointer text-white"
            title="ماه قبل"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-xs font-black px-2 py-1 text-sky-100 min-w-[110px] text-center">
            {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
          </span>
          <button
            onClick={handleNextMonth}
            className="p-1.5 hover:bg-white/20 rounded-xl transition cursor-pointer text-white"
            title="ماه بعد"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          {(selectedMonth !== today.month || selectedYear !== today.year) && (
            <button
              onClick={handleResetToCurrent}
              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[11px] font-bold cursor-pointer transition shadow-sm"
            >
              ماه جاری
            </button>
          )}
        </div>
      </div>

      {/* 2. Overall Health Score Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl shadow-lg ${
                monthlyData.healthScore >= 85
                  ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                  : monthlyData.healthScore >= 70
                  ? 'bg-blue-600 text-white shadow-blue-600/30'
                  : 'bg-amber-500 text-white shadow-amber-500/30'
              }`}
            >
              {toPersianDigits(monthlyData.healthScore)}٪
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold">
                شاخص کل سلامت و تعادل بیوریتم ماهانه
              </div>
              <div className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                {monthlyData.healthScore >= 85 ? (
                  <>
                    <span className="text-emerald-600 dark:text-emerald-400">وضعیت عالی و باانرژی</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">
                      حفظ ریتم شبانه‌روزی
                    </span>
                  </>
                ) : monthlyData.healthScore >= 70 ? (
                  <>
                    <span className="text-blue-600 dark:text-blue-400">وضعیت خوب با پتانسیل ارتقا</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold">
                      مطلوب
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-amber-600 dark:text-amber-400">نیاز به خواب ریکاوری بیشتر</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold">
                      هشدار خستگی
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => handleOpenEditDay(today.day)}
            className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <Edit3 className="w-4 h-4" />
            <span>ثبت / ویرایش خواب امروز (روز {toPersianDigits(today.day)})</span>
          </button>
        </div>

        {/* Health Score Bar */}
        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              monthlyData.healthScore >= 85
                ? 'bg-gradient-to-r from-teal-500 to-emerald-500'
                : monthlyData.healthScore >= 70
                ? 'bg-gradient-to-r from-blue-500 to-indigo-500'
                : 'bg-gradient-to-r from-amber-500 to-rose-500'
            }`}
            style={{ width: `${monthlyData.healthScore}%` }}
          />
        </div>
      </div>

      {/* 3. Four Core Pillars: Useful Sleep, Disturbed Sleep, Hydration, Caffeine */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pillar 1: Useful & Deep Sleep */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">خواب مفید و عمیق ماه</span>
            <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Moon className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {toPersianDigits(monthlyData.totalUsefulHours)} <span className="text-xs font-normal font-sans text-slate-500">ساعت</span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>راندمان: {toPersianDigits(monthlyData.sleepEfficiency)}٪ از کل خواب</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            میانگین روزانه: <strong>{toPersianDigits(monthlyData.avgUsefulDaily)} ساعت</strong> خواب مؤثر REM
          </div>
        </div>

        {/* Pillar 2: Disturbed / Restless Sleep */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">خواب مقطع و غیرمفید</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Bed className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {toPersianDigits(monthlyData.totalDisturbedHours)} <span className="text-xs font-normal font-sans text-slate-500">ساعت</span>
            </div>
            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-bold mt-0.5">
              {monthlyData.totalDisturbedHours <= 35 ? 'در محدوده طبیعی شیفت‌کاری' : 'بالا؛ نیاز به تاریکی و عایق صوتی'}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            شامل بیداری‌های مکرر و خواب سبک روز
          </div>
        </div>

        {/* Pillar 3: Fluids & Water */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">مایعات و هیدراتاسیون</span>
            <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Droplets className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {toPersianDigits(monthlyData.totalWaterGlasses)} <span className="text-xs font-normal font-sans text-slate-500">لیوان</span>
            </div>
            <div className="text-[11px] text-sky-600 dark:text-sky-400 font-bold mt-0.5">
              معادل تقریبی {toPersianDigits(monthlyData.totalWaterLiters)} لیتر
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            میانگین: <strong>{toPersianDigits(monthlyData.avgDailyWater)} لیوان/روز</strong> ({toPersianDigits(monthlyData.hydrationRate)}٪ هدف)
          </div>
        </div>

        {/* Pillar 4: Caffeine & Coffee */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">مصرف قهوه و کافئین</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <Coffee className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {toPersianDigits(monthlyData.totalCaffeineCups)} <span className="text-xs font-normal font-sans text-slate-500">فنجان</span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
              میانگین: {toPersianDigits(monthlyData.avgDailyCaffeineMg)} میلی‌گرم در روز
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            {monthlyData.avgDailyCaffeineMg <= 300 ? '✅ محدوده استاندارد و ایمن قلب' : '⚠️ مرزی؛ کاهش مصرف در شیفت شب'}
          </div>
        </div>
      </div>

      {/* 4. Shift Type Breakdown (Night vs Day vs Off) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>مقایسه کیفیت و میانگین خواب بر اساس شیفت‌های کاری این ماه:</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-indigo-500" />
                <span>شیفت‌های شب (خواب روز)</span>
              </span>
              <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-lg bg-indigo-200/70 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200">
                {toPersianDigits(monthlyData.nightShiftUsefulAvg)} ساعت
              </span>
            </div>
            <p className="text-[11px] text-indigo-800/80 dark:text-indigo-300/80 leading-relaxed">
              خواب در روشنایی روز به دلیل مهار ملاتونین سبک‌تر است؛ حتماً از چشم‌بند و خنک نگه داشتن اتاق (۱۹ درجه) استفاده کنید.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-500" />
                <span>شیفت‌های روز و عصر</span>
              </span>
              <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-lg bg-amber-200/70 dark:bg-amber-900 text-amber-800 dark:text-amber-200">
                {toPersianDigits(monthlyData.dayShiftUsefulAvg)} ساعت
              </span>
            </div>
            <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
              خواب شبانه طبیعی؛ حفظ ساعت خواب ثابت در ساعت ۲۳:۰۰ تا ۰۶:۳۰ بالاترین ترشح هورمون رشد و ریکاوری بافت‌ها را رقم می‌زند.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>روزهای آف و استراحت (خواب جبرانی)</span>
              </span>
              <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-lg bg-emerald-200/70 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200">
                {toPersianDigits(monthlyData.offDaysUsefulAvg)} ساعت
              </span>
            </div>
            <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 leading-relaxed">
              خواب بازسازی عمیق؛ از خوابیدن بیش از ۹.۵ ساعت خودداری کنید تا چرخه زیستی برای شیفت کاری بعد بهم نریزد.
            </p>
          </div>
        </div>
      </div>

      {/* 5. Daily Table & Quick Edit Modal */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>ریزکارنامه روزهای ماه {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              برای ویرایش ساعات خواب مفید و غیرمفید هر روز، روی دکمه ویرایش همان روز کلیک کنید.
            </p>
          </div>

          <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {toPersianDigits(monthlyData.loggedDaysCount)} روز اختصاصی ثبت‌شده
          </span>
        </div>

        {/* Daily Roster Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
          {monthlyData.daysList.map((d) => (
            <div
              key={d.day}
              className={`p-3 rounded-2xl border transition flex items-center justify-between gap-2 ${
                d.day === today.day && selectedMonth === today.month && selectedYear === today.year
                  ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 ring-2 ring-blue-500/20'
                  : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center font-mono font-black text-xs shrink-0 text-white shadow-xs"
                  style={{ backgroundColor: d.shiftColor }}
                >
                  {toPersianDigits(d.day)}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>{d.shiftTitle}</span>
                    {d.isCustomLogged && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                        ثبت دستی
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                    <span className="text-blue-600 dark:text-blue-400 font-mono">
                      خواب مفید: {toPersianDigits(d.usefulHours)}h
                    </span>
                    <span>•</span>
                    <span className="text-sky-600 font-mono">{toPersianDigits(d.waterGlasses)} لیوان آب</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleOpenEditDay(d.day)}
                className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                title="ویرایش اطلاعات خواب این روز"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Edit Day Dialog */}
      {editingDay !== null && (
        <div className="p-5 rounded-3xl bg-indigo-50/90 dark:bg-indigo-950/60 border border-indigo-300 dark:border-indigo-700 space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <h4 className="text-xs sm:text-sm font-black text-indigo-950 dark:text-indigo-100 flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-indigo-600" />
              <span>ثبت و تنظیم خواب روز {toPersianDigits(editingDay)} {MONTH_NAMES_FA[selectedMonth - 1]}:</span>
            </h4>
            <button
              onClick={() => setEditingDay(null)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              انصراف ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {/* Useful Sleep Input */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                خواب مفید و عمیق (ساعت و دقیقه):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="16"
                  value={editUsefulHours}
                  onChange={(e) => setEditUsefulHours(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-16 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-center text-sm"
                />
                <span className="text-xs text-slate-500">ساعت</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  step="15"
                  value={editUsefulMinutes}
                  onChange={(e) => setEditUsefulMinutes(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                  className="w-16 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-center text-sm"
                />
                <span className="text-xs text-slate-500">دقیقه</span>
              </div>
            </div>

            {/* Disturbed Sleep Input */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                خواب مقطع یا بی‌کیفیت (ساعت و دقیقه):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={editDisturbedHours}
                  onChange={(e) => setEditDisturbedHours(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-16 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-center text-sm"
                />
                <span className="text-xs text-slate-500">ساعت</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  step="15"
                  value={editDisturbedMinutes}
                  onChange={(e) => setEditDisturbedMinutes(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                  className="w-16 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-center text-sm"
                />
                <span className="text-xs text-slate-500">دقیقه</span>
              </div>
            </div>

            {/* Quality Rating */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                کیفیت و سرزندگی بعد از بیداری:
              </label>
              <div className="flex items-center gap-1 pt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setEditQuality(star)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      editQuality >= star
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    ★ {toPersianDigits(star)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            {saveSuccessMsg ? (
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>{saveSuccessMsg}</span>
              </span>
            ) : <div />}

            <button
              onClick={handleSaveDayLog}
              className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-600/20"
            >
              <Save className="w-4 h-4" />
              <span>ذخیره در کارنامه سلامت</span>
            </button>
          </div>
        </div>
      )}

      {/* 6. Medical & Biological Tips for Shift Workers */}
      <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>توصیه‌های طلایی طب کار برای ارتقای سلامت شیفت‌کاران در این ماه:</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="font-bold text-slate-900 dark:text-white block mb-1">💧 هیدراتاسیون در شیفت شب:</span>
            نوشیدن حداقل ۸ تا ۱۰ لیوان آب در ۲۴ ساعت مانع از لخته شدن خون، سردردهای میگرنی و خشکی چشم ناشی از خستگی شیفت می‌شود.
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="font-bold text-slate-900 dark:text-white block mb-1">☕ زمان طلایی کافئین:</span>
            آخرین فنجان چای یا قهوه خود را حداقل ۶ ساعت قبل از ساعت به خواب رفتن بنوشید تا عمق خواب REM شما از بین نرود.
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="font-bold text-slate-900 dark:text-white block mb-1">🛌 خواب در تاریکی ۱۰۰٪:</span>
            استفاده از پرده‌های ضخیم بلک‌اوت یا چشم‌بند مانع از افت ترشح ملاتونین شده و خواب روزانه را به کیفیت خواب شب نزدیک می‌کند.
          </div>
        </div>
      </div>
    </div>
  );
};
