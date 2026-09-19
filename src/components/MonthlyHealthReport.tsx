import React, { useState, useMemo, useEffect } from 'react';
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
  X,
  RotateCcw,
  Copy,
  Brain,
  Smile,
  Flame,
  Check,
  Filter,
  Eye,
  Utensils,
  Gauge,
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import { ShiftProfile, DayOverride, DailySleepLog } from '../types';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
  jalaliToGregorian,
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
  return (y % 33 === 1 || y % 33 === 5 || y % 33 === 9 || y % 33 === 13 || y % 33 === 17 || y % 33 === 22 || y % 33 === 26 || y % 33 === 30) ? 30 : 29;
};

// Calculate Biorhythm cycles (Physical: 23d, Emotional: 28d, Intellectual: 33d)
function calculateBiorhythm(birthJalaliYear: number, birthJalaliMonth: number, birthJalaliDay: number, targetJalaliYear: number, targetJalaliMonth: number, targetJalaliDay: number) {
  try {
    const birthGreg = jalaliToGregorian(birthJalaliYear, birthJalaliMonth, birthJalaliDay);
    const targetGreg = jalaliToGregorian(targetJalaliYear, targetJalaliMonth, targetJalaliDay);
    const diffMs = targetGreg.getTime() - birthGreg.getTime();
    const daysLived = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

    const physical = Math.round(Math.sin((2 * Math.PI * daysLived) / 23) * 100);
    const emotional = Math.round(Math.sin((2 * Math.PI * daysLived) / 28) * 100);
    const intellectual = Math.round(Math.sin((2 * Math.PI * daysLived) / 33) * 100);

    return { daysLived, physical, emotional, intellectual };
  } catch (e) {
    return { daysLived: 10000, physical: 50, emotional: 50, intellectual: 50 };
  }
}

export const MonthlyHealthReport: React.FC<MonthlyHealthReportProps> = ({
  activeProfile,
  dayOverrides,
  today,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);
  const [selectedYear, setSelectedYear] = useState<number>(today.year);

  // Daily sleep logging modal states
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [editUsefulHours, setEditUsefulHours] = useState<number>(7);
  const [editUsefulMinutes, setEditUsefulMinutes] = useState<number>(0);
  const [editDisturbedHours, setEditDisturbedHours] = useState<number>(1);
  const [editDisturbedMinutes, setEditDisturbedMinutes] = useState<number>(0);
  const [editQuality, setEditQuality] = useState<number>(4);
  const [editWaterGlasses, setEditWaterGlasses] = useState<number>(8);
  const [editCaffeineCups, setEditCaffeineCups] = useState<number>(2);
  const [editNotes, setEditNotes] = useState<string>('');
  const [editFatigueScore, setEditFatigueScore] = useState<number>(75);
  const [editHadPowerNap, setEditHadPowerNap] = useState<boolean>(false);
  const [editNapMinutes, setEditNapMinutes] = useState<number>(20);
  const [editLightProtocol, setEditLightProtocol] = useState<boolean>(true);
  const [editHealthyNutrition, setEditHealthyNutrition] = useState<boolean>(true);
  const [showBiorhythmGuide, setShowBiorhythmGuide] = useState<boolean>(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [copyToast, setCopyToast] = useState<boolean>(false);

  // Daily filter state
  const [dailyFilter, setDailyFilter] = useState<'all' | 'night' | 'day' | 'off' | 'logged'>('all');

  // Biorhythm birth settings
  const [birthYear, setBirthYear] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_user_birth_year');
      return saved ? parseInt(saved) || 1370 : 1370;
    } catch {
      return 1370;
    }
  });
  const [birthMonth, setBirthMonth] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_user_birth_month');
      return saved ? parseInt(saved) || 1 : 1;
    } catch {
      return 1;
    }
  });
  const [birthDay, setBirthDay] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_user_birth_day');
      return saved ? parseInt(saved) || 1 : 1;
    } catch {
      return 1;
    }
  });
  const [biorhythmDay, setBiorhythmDay] = useState<number>(today.day);

  const daysInBirthMonth = useMemo(
    () => getDaysInMonth(birthMonth, birthYear),
    [birthMonth, birthYear]
  );

  useEffect(() => {
    if (birthDay > daysInBirthMonth) {
      setBirthDay(daysInBirthMonth);
    }
  }, [daysInBirthMonth, birthDay]);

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

    let caffeineSafeDays = 0;
    let caffeineHighDays = 0;

    // Shift safety, alertness, nap & protocol metrics
    let totalFatigueScore = 0;
    let alertSafeDays = 0; // Days with alertness score >= 70
    let alertRiskDays = 0; // Days with alertness score < 50
    let totalNapsCount = 0;
    let totalNapMinutes = 0;
    let lightProtocolDays = 0;
    let healthyNutritionDays = 0;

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
      let dayNotes = '';
      let dayFatigue = isNight ? 68 : isOff ? 92 : 82;
      let dayHadNap = isNight ? true : false;
      let dayNapMinutes = isNight ? 20 : 0;
      let dayLightProtocol = isNight ? true : false;
      let dayHealthyNutrition = true;

      if (savedSleepStr) {
        try {
          const parsed: DailySleepLog = JSON.parse(savedSleepStr);
          dayUsefulMin = Math.round(parsed.usefulHours * 60);
          dayDisturbedMin = Math.round(parsed.disturbedHours * 60);
          dayQuality = parsed.qualityRating || 4;
          dayNotes = parsed.notes || '';
          if (typeof parsed.fatigueScore === 'number') dayFatigue = parsed.fatigueScore;
          if (typeof parsed.hadPowerNap === 'boolean') dayHadNap = parsed.hadPowerNap;
          if (typeof parsed.napMinutes === 'number') dayNapMinutes = parsed.napMinutes;
          if (typeof parsed.lightProtocolFollowed === 'boolean') dayLightProtocol = parsed.lightProtocolFollowed;
          if (typeof parsed.healthyNutrition === 'boolean') dayHealthyNutrition = parsed.healthyNutrition;
          isCustomLogged = true;
          loggedDaysCount++;
        } catch (e) {}
      }

      // Check external local storage keys as fallback
      const savedFatigue = localStorage.getItem(`shiftyar_fatigue_${selectedYear}_${selectedMonth}_${d}`);
      if (savedFatigue) {
        try {
          const parsedF = JSON.parse(savedFatigue);
          if (typeof parsedF.score === 'number') dayFatigue = parsedF.score;
        } catch (e) {}
      }
      const savedNap = localStorage.getItem(`shiftyar_nap_${selectedYear}_${selectedMonth}_${d}`);
      if (savedNap) {
        try {
          const parsedN = JSON.parse(savedNap);
          if (typeof parsedN.taken === 'boolean') {
            dayHadNap = parsedN.taken;
            dayNapMinutes = parsedN.minutes || 20;
          }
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

      if (dayCaffMg <= 300) {
        caffeineSafeDays++;
      } else {
        caffeineHighDays++;
      }

      // 4. Aggregate Fatigue & Safety Protocols
      totalFatigueScore += dayFatigue;
      if (dayFatigue >= 70) alertSafeDays++;
      else if (dayFatigue < 50) alertRiskDays++;

      if (dayHadNap) {
        totalNapsCount++;
        totalNapMinutes += dayNapMinutes;
      }
      if (dayLightProtocol) lightProtocolDays++;
      if (dayHealthyNutrition) healthyNutritionDays++;

      daysList.push({
        day: d,
        shiftTitle: shift?.displayTitle || (isOff ? 'استراحت' : 'شیفت'),
        shiftColor: shift?.step?.color || '#94a3b8',
        isNight,
        isDay,
        isOff,
        usefulHours: +(dayUsefulMin / 60).toFixed(1),
        disturbedHours: +(dayDisturbedMin / 60).toFixed(1),
        quality: dayQuality,
        notes: dayNotes,
        waterGlasses: dayWater,
        caffeineCups: dayCaffCups,
        caffeineMg: dayCaffMg,
        isCustomLogged,
        fatigueScore: dayFatigue,
        hadPowerNap: dayHadNap,
        napMinutes: dayNapMinutes,
        lightProtocol: dayLightProtocol,
        healthyNutrition: dayHealthyNutrition,
      });
    }

    const totalUsefulHours = +(totalUsefulMinutes / 60).toFixed(1);
    const totalDisturbedHours = +(totalDisturbedMinutes / 60).toFixed(1);
    const totalSleepHours = +(totalUsefulHours + totalDisturbedHours).toFixed(1);
    const avgDailySleep = +(totalSleepHours / daysInMonth).toFixed(1);
    const avgUsefulDaily = +(totalUsefulHours / daysInMonth).toFixed(1);
    const sleepEfficiency = totalSleepHours > 0 ? Math.round((totalUsefulHours / totalSleepHours) * 100) : 0;

    const totalWaterLiters = +(totalWaterGlasses * 0.25).toFixed(1);
    const avgDailyWater = +(totalWaterGlasses / daysInMonth).toFixed(1);
    const hydrationRate = Math.min(100, Math.round((avgDailyWater / 8) * 100));

    const avgDailyCaffeineMg = Math.round(totalCaffeineMg / daysInMonth);

    const avgFatigueScore = Math.round(totalFatigueScore / daysInMonth);
    const lightProtocolRate = nightShiftDays > 0 ? Math.min(100, Math.round((lightProtocolDays / nightShiftDays) * 100)) : 100;
    const healthyNutritionRate = Math.min(100, Math.round((healthyNutritionDays / daysInMonth) * 100));

    // Comprehensive 360 Health & Circadian Score (0 - 100)
    // Sleep (35 pts), Hydration (20 pts), Caffeine (15 pts), Alertness (20 pts), Protocols (10 pts)
    let healthScore = 0;
    if (avgUsefulDaily >= 7) healthScore += 35;
    else if (avgUsefulDaily >= 6) healthScore += 28;
    else if (avgUsefulDaily >= 5) healthScore += 20;
    else healthScore += 12;

    if (avgDailyWater >= 8) healthScore += 20;
    else if (avgDailyWater >= 6) healthScore += 15;
    else healthScore += 10;

    if (avgDailyCaffeineMg <= 250) healthScore += 15;
    else if (avgDailyCaffeineMg <= 400) healthScore += 10;
    else healthScore += 5;

    if (avgFatigueScore >= 75) healthScore += 20;
    else if (avgFatigueScore >= 60) healthScore += 14;
    else healthScore += 7;

    if (lightProtocolRate >= 70 && healthyNutritionRate >= 70) healthScore += 10;
    else if (lightProtocolRate >= 50) healthScore += 6;
    else healthScore += 3;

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
      caffeineSafeDays,
      caffeineHighDays,
      nightShiftDays,
      dayShiftDays,
      offDays,
      avgFatigueScore,
      alertSafeDays,
      alertRiskDays,
      totalNapsCount,
      totalNapMinutes,
      lightProtocolDays,
      lightProtocolRate,
      healthyNutritionDays,
      healthyNutritionRate,
    };
  }, [selectedMonth, selectedYear, daysInMonth, activeProfile, dayOverrides, refreshKey]);

  // Open day editor modal
  const handleOpenEditDay = (dayNum: number, targetMonth = selectedMonth, targetYear = selectedYear) => {
    if (targetMonth !== selectedMonth || targetYear !== selectedYear) {
      setSelectedMonth(targetMonth);
      setSelectedYear(targetYear);
    }

    const savedSleepKey = `shiftyar_sleep_log_${targetYear}_${targetMonth}_${dayNum}`;
    const savedSleepStr = localStorage.getItem(savedSleepKey);
    const savedWaterKey = `water_${targetYear}_${targetMonth}_${dayNum}`;
    const savedWaterStr = localStorage.getItem(savedWaterKey);
    const savedCaffKey = `caffeine_log_${targetYear}_${targetMonth}_${dayNum}`;
    const savedCaffStr = localStorage.getItem(savedCaffKey);

    let uH = 7;
    let uM = 0;
    let dH = 1;
    let dM = 0;
    let qual = 4;
    let notes = '';
    let fatScore = 75;
    let hadNap = false;
    let napMinutes = 20;
    let lightProtocol = true;
    let healthyNutrition = true;

    if (savedSleepStr) {
      try {
        const parsed: DailySleepLog = JSON.parse(savedSleepStr);
        uH = Math.floor(parsed.usefulHours);
        uM = Math.round((parsed.usefulHours - uH) * 60);
        dH = Math.floor(parsed.disturbedHours);
        dM = Math.round((parsed.disturbedHours - dH) * 60);
        qual = parsed.qualityRating || 4;
        notes = parsed.notes || '';
        if (typeof parsed.fatigueScore === 'number') fatScore = parsed.fatigueScore;
        if (typeof parsed.hadPowerNap === 'boolean') hadNap = parsed.hadPowerNap;
        if (typeof parsed.napMinutes === 'number') napMinutes = parsed.napMinutes;
        if (typeof parsed.lightProtocolFollowed === 'boolean') lightProtocol = parsed.lightProtocolFollowed;
        if (typeof parsed.healthyNutrition === 'boolean') healthyNutrition = parsed.healthyNutrition;
      } catch (e) {}
    } else {
      const shift = resolveShiftForDate(activeProfile, { year: targetYear, month: targetMonth, day: dayNum }, dayOverrides);
      if (shift?.step?.type === 'night') {
        uH = 5;
        uM = 30;
        dH = 1;
        dM = 30;
        qual = 3;
        fatScore = 65;
        hadNap = true;
      } else if (shift?.step?.type === 'off' || !shift?.step) {
        uH = 8;
        uM = 0;
        dH = 0;
        dM = 30;
        qual = 5;
        fatScore = 90;
      }
    }

    // Check localStorage fallbacks
    const savedFatigue = localStorage.getItem(`shiftyar_fatigue_${targetYear}_${targetMonth}_${dayNum}`);
    if (savedFatigue) {
      try {
        const f = JSON.parse(savedFatigue);
        if (typeof f.score === 'number') fatScore = f.score;
      } catch (e) {}
    }
    const savedNap = localStorage.getItem(`shiftyar_nap_${targetYear}_${targetMonth}_${dayNum}`);
    if (savedNap) {
      try {
        const n = JSON.parse(savedNap);
        if (typeof n.taken === 'boolean') {
          hadNap = n.taken;
          napMinutes = n.minutes || 20;
        }
      } catch (e) {}
    }

    setEditingDay(dayNum);
    setEditUsefulHours(uH);
    setEditUsefulMinutes(uM);
    setEditDisturbedHours(dH);
    setEditDisturbedMinutes(dM);
    setEditQuality(qual);
    setEditWaterGlasses(savedWaterStr ? Number(savedWaterStr) : 8);
    setEditNotes(notes);
    setEditFatigueScore(fatScore);
    setEditHadPowerNap(hadNap);
    setEditNapMinutes(napMinutes);
    setEditLightProtocol(lightProtocol);
    setEditHealthyNutrition(healthyNutrition);

    let caffCount = 2;
    if (savedCaffStr) {
      try {
        const arr = JSON.parse(savedCaffStr);
        if (Array.isArray(arr)) caffCount = arr.length;
      } catch (e) {}
    }
    setEditCaffeineCups(caffCount);
  };

  // Quick helper to directly open today
  const handleOpenEditToday = () => {
    setSelectedMonth(today.month);
    setSelectedYear(today.year);
    handleOpenEditDay(today.day, today.month, today.year);
  };

  // Save day sleep & health log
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
      notes: editNotes.trim(),
      updatedAt: new Date().toISOString(),
      fatigueScore: editFatigueScore,
      hadPowerNap: editHadPowerNap,
      napMinutes: editNapMinutes,
      lightProtocolFollowed: editLightProtocol,
      healthyNutrition: editHealthyNutrition,
    };

    localStorage.setItem(`shiftyar_sleep_log_${selectedYear}_${selectedMonth}_${editingDay}`, JSON.stringify(log));
    localStorage.setItem(`water_${selectedYear}_${selectedMonth}_${editingDay}`, String(editWaterGlasses));
    localStorage.setItem(
      `shiftyar_fatigue_${selectedYear}_${selectedMonth}_${editingDay}`,
      JSON.stringify({ score: editFatigueScore, timestamp: Date.now() })
    );
    localStorage.setItem(
      `shiftyar_nap_${selectedYear}_${selectedMonth}_${editingDay}`,
      JSON.stringify({ taken: editHadPowerNap, minutes: editNapMinutes, timestamp: Date.now() })
    );

    // Save caffeine cups baseline
    const caffLogs = Array.from({ length: editCaffeineCups }).map((_, i) => ({
      id: `caff_${Date.now()}_${i}`,
      name: 'چای یا قهوه روزانه',
      mg: 80,
      time: '12:00',
    }));
    localStorage.setItem(`caffeine_log_${selectedYear}_${selectedMonth}_${editingDay}`, JSON.stringify(caffLogs));

    setRefreshKey((k) => k + 1);
    setSaveToast(`اطلاعات روز ${toPersianDigits(editingDay)} ${MONTH_NAMES_FA[selectedMonth - 1]} با موفقیت ذخیره شد.`);
    setTimeout(() => {
      setSaveToast(null);
      setEditingDay(null);
    }, 1200);
  };

  // Reset custom log for day
  const handleResetDayLog = () => {
    if (editingDay === null) return;
    localStorage.removeItem(`shiftyar_sleep_log_${selectedYear}_${selectedMonth}_${editingDay}`);
    setRefreshKey((k) => k + 1);
    setSaveToast(`اطلاعات به وضعیت پیش‌فرض شیفت بازگشت.`);
    setTimeout(() => {
      setSaveToast(null);
      setEditingDay(null);
    }, 1000);
  };

  // Copy monthly summary text
  const handleCopySummary = () => {
    const text = `📊 کارنامه جامع سلامت و ریتم بیولوژیک شیفت‌کاران - ماه ${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}
▫️ نمره جامع سلامت ۳۶۰ درجه: ${toPersianDigits(monthlyData.healthScore)} از ۱۰۰
▫️ میانگین خواب مفید روزانه: ${toPersianDigits(monthlyData.avgUsefulDaily)} ساعت (راندمان: ${toPersianDigits(monthlyData.sleepEfficiency)}٪)
▫️ کل خواب مفید و ترمیمی: ${toPersianDigits(monthlyData.totalUsefulHours)} ساعت | خواب مقطع: ${toPersianDigits(monthlyData.totalDisturbedHours)} ساعت
▫️ شاخص هوشیاری و انرژی شیفت: ${toPersianDigits(monthlyData.avgFatigueScore)}٪ (${toPersianDigits(monthlyData.alertSafeDays)} روز ایمن)
▫️ چرت استراتژیک ناسا: ${toPersianDigits(monthlyData.totalNapsCount)} نوبت (${toPersianDigits(monthlyData.totalNapMinutes)} دقیقه کل)
▫️ رعایت پروتکل عینک و تاریکی اتاق: ${toPersianDigits(monthlyData.lightProtocolRate)}٪
▫️ رعایت تغذیه سبک شیفت شب: ${toPersianDigits(monthlyData.healthyNutritionRate)}٪
▫️ هیدراتاسیون: ${toPersianDigits(monthlyData.totalWaterGlasses)} لیوان آب (${toPersianDigits(monthlyData.totalWaterLiters)} لیتر)
▫️ مصرف کافئین: میانگین ${toPersianDigits(monthlyData.avgDailyCaffeineMg)} میلی‌گرم در روز (${toPersianDigits(monthlyData.caffeineSafeDays)} روز ایمن)
ثبت و تحلیل‌شده با دستیار هوشمند شیفت‌یار`;

    navigator.clipboard.writeText(text);
    setCopyToast(true);
    setTimeout(() => setCopyToast(false), 2500);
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

  // Biorhythm calculations for selected day
  const biorhythm = useMemo(() => {
    return calculateBiorhythm(birthYear, birthMonth, birthDay, selectedYear, selectedMonth, biorhythmDay);
  }, [birthYear, birthMonth, birthDay, selectedYear, selectedMonth, biorhythmDay]);

  const biorhythmShift = useMemo(() => {
    return resolveShiftForDate(activeProfile, { year: selectedYear, month: selectedMonth, day: biorhythmDay }, dayOverrides);
  }, [activeProfile, selectedYear, selectedMonth, biorhythmDay, dayOverrides]);

  // Filtered daily list
  const filteredDays = useMemo(() => {
    return monthlyData.daysList.filter((d) => {
      if (dailyFilter === 'night') return d.isNight;
      if (dailyFilter === 'day') return d.isDay;
      if (dailyFilter === 'off') return d.isOff;
      if (dailyFilter === 'logged') return d.isCustomLogged;
      return true;
    });
  }, [monthlyData.daysList, dailyFilter]);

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
            تحلیل تخصصی خواب، ردیابی هیدراتاسیون، مصرف کافئین و محاسبه علمی چرخه‌های بیوریتم زیستی
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md p-1.5 rounded-2xl border border-white/15 flex-wrap">
          <button
            onClick={handlePrevMonth}
            className="p-1.5 hover:bg-white/20 rounded-xl transition cursor-pointer text-white"
            title="ماه قبل"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-xs font-black px-2 py-1 text-sky-100 min-w-[110px] text-center font-mono">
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
              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[11px] font-bold cursor-pointer transition shadow-xs"
            >
              بازگشت به ماه جاری
            </button>
          )}
          <button
            onClick={handleCopySummary}
            className="p-1.5 hover:bg-white/20 rounded-xl transition cursor-pointer text-sky-200 flex items-center gap-1 text-xs"
            title="کپی خلاصه گزارش ماهانه"
          >
            {copyToast ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. Overall Circadian Health Score & Quick Action Button */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-mono font-black text-xl border border-indigo-200 dark:border-indigo-800 shadow-xs">
              {toPersianDigits(monthlyData.healthScore)}
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">شاخص سلامت و پایداری بیوریتم ماهانه</div>
              <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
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

          {/* Prominent Action Button: Click opens the popup immediately */}
          <button
            type="button"
            onClick={handleOpenEditToday}
            className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-indigo-600/30 active:scale-95 ring-2 ring-indigo-500/40"
          >
            <Edit3 className="w-4 h-4 animate-bounce" />
            <span>ثبت / ویرایش خواب امروز (روز {toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]})</span>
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

      {/* 3. Eight Core Pillars: Sleep, Disturbed Sleep, Water, Caffeine, Alertness, Nap, Light, Nutrition */}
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

        {/* Pillar 5: Fatigue & Alertness Score (تست هوشیاری و ایمنی شیفت) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">میانگین شاخص هوشیاری شیفت</span>
            <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Gauge className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {toPersianDigits(monthlyData.avgFatigueScore)}٪
            </div>
            <div className="text-[11px] text-purple-600 dark:text-purple-400 font-bold mt-0.5">
              {monthlyData.avgFatigueScore >= 75 ? 'ایمنی شغلی عالی و هوشیار' : 'خستگی انباشته؛ نیاز به ریکاوری'}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            <strong>{toPersianDigits(monthlyData.alertSafeDays)} روز</strong> ایمن (بالای ۷۰٪) | <strong className="text-rose-600">{toPersianDigits(monthlyData.alertRiskDays)} روز</strong> هشدار خواب‌آلودگی
          </div>
        </div>

        {/* Pillar 6: NASA Power Nap Compliance (چرت استراتژیک) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">چرت استراتژیک ناسا</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {toPersianDigits(monthlyData.totalNapsCount)} <span className="text-xs font-normal font-sans text-slate-500">نوبت</span>
            </div>
            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-bold mt-0.5">
              مجموع {toPersianDigits(monthlyData.totalNapMinutes)} دقیقه چرت بازدارنده میکروخواب
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            کمک به افزایش ۳۴٪ راندمان و هوشیاری در ساعات اوج خواب‌آلودگی (۲ الی ۵ صبح)
          </div>
        </div>

        {/* Pillar 7: Light Protocol & Melatonin Protection (عینک دودی و اتاق تاریک) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">پروتکل نور و محافظت ملاتونین</span>
            <div className="w-8 h-8 rounded-xl bg-teal-100 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {toPersianDigits(monthlyData.lightProtocolRate)}٪
            </div>
            <div className="text-[11px] text-teal-600 dark:text-teal-400 font-bold mt-0.5">
              {monthlyData.lightProtocolDays} روز رعایت عینک دودی در مسیر بازگشت
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            جلوگیری از فریب مغز توسط نور صبحگاهی و تسهیل ترشح هورمون خواب روزانه
          </div>
        </div>

        {/* Pillar 8: Healthy Night Shift Nutrition (تغذیه سبک و بدون رفلاکس) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">تغذیه سالم شیفت شب</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {toPersianDigits(monthlyData.healthyNutritionRate)}٪
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
              پرهیز از کربوهیدرات سنگین و تند در نیمه‌شب
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            پیشگیری از رفلاکس معده، افت شدید قند خون و احساس رخوت در ساعات پایانی شیفت
          </div>
        </div>
      </div>

      {/* 3.5. Visual Charts (نمودارهای دایره‌ای تحلیل وضعیت ماهانه خواب و کافئین) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600" />
              <span>نمودارهای مقایسه‌ای وضعیت خواب، بیداری و کافئین در این ماه</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تحلیل بصری برای ارزیابی سریع و با یک نگاه از وضعیت سلامتی در شیفت‌های کاری
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-xl">
            {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Chart 1: Sleep Quality Breakdown (خواب مفید در برابر خواب نامنظم/مقطع) */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 flex flex-col items-center">
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5 self-start">
              <Moon className="w-4 h-4 text-blue-500" />
              <span>نسبت خواب مفید به خواب مقطع / غیرمفید</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 self-start mb-4">
              نشان‌دهنده بازدهی واقعی خواب در شب‌ها و روزهای استراحت شیفتی
            </p>

            {/* Circular Donut Diagram */}
            {monthlyData.totalSleepHours > 0 ? (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6 w-full my-2">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                    {/* Background circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      className="stroke-slate-200 dark:stroke-slate-700"
                      strokeWidth="16"
                      fill="transparent"
                    />
                    {/* Disturbed sleep segment */}
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      className="stroke-amber-400 dark:stroke-amber-500"
                      strokeWidth="16"
                      strokeDasharray={`${2 * Math.PI * 38}`}
                      strokeDashoffset="0"
                      fill="transparent"
                    />
                    {/* Useful sleep segment */}
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      className="stroke-blue-600 dark:stroke-blue-500"
                      strokeWidth="16"
                      strokeDasharray={`${2 * Math.PI * 38}`}
                      strokeDashoffset={`${(2 * Math.PI * 38) * (1 - (monthlyData.totalUsefulHours / monthlyData.totalSleepHours))}`}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                      {toPersianDigits(monthlyData.sleepEfficiency)}٪
                    </span>
                    <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">راندمان خواب</span>
                  </div>
                </div>

                {/* Legend & Details */}
                <div className="space-y-3 w-full sm:w-auto text-xs">
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded-full bg-blue-600 shrink-0" />
                      <span className="text-slate-700 dark:text-slate-300 font-bold">خواب عمیق و مفید:</span>
                    </div>
                    <span className="font-mono font-black text-blue-600 dark:text-blue-400">
                      {toPersianDigits(monthlyData.totalUsefulHours)} ساعت ({toPersianDigits(monthlyData.sleepEfficiency)}٪)
                    </span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="text-slate-700 dark:text-slate-300 font-bold">خواب مقطع و سبک:</span>
                    </div>
                    <span className="font-mono font-black text-amber-600 dark:text-amber-400">
                      {toPersianDigits(monthlyData.totalDisturbedHours)} ساعت ({toPersianDigits(100 - monthlyData.sleepEfficiency)}٪)
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 text-[11px] text-slate-600 dark:text-slate-400">
                    مجموع ساعات خواب در ماه: <strong className="font-mono text-slate-800 dark:text-slate-200">{toPersianDigits(monthlyData.totalSleepHours)} ساعت</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 py-6">هنوز داده خوابی در این ماه ثبت نشده است</div>
            )}
          </div>

          {/* Chart 2: Caffeine Intake Status (روزهای ایمن در برابر مصرف بیش از حد) */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 flex flex-col items-center">
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5 self-start">
              <Coffee className="w-4 h-4 text-amber-600" />
              <span>ارزیابی مصرف کافئین در طول ماه (روزهای ایمن vs پرمصرف)</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 self-start mb-4">
              بررسی حفظ محدوده مجاز روزانه (زیر ۳۰۰ میلی‌گرم) برای محافظت از قلب و خواب
            </p>

            {/* Circular Donut Diagram for Caffeine */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 w-full my-2">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                  {/* Background circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    className="stroke-slate-200 dark:stroke-slate-700"
                    strokeWidth="16"
                    fill="transparent"
                  />
                  {/* High caffeine days (Red/Rose) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    className="stroke-rose-500"
                    strokeWidth="16"
                    strokeDasharray={`${2 * Math.PI * 38}`}
                    strokeDashoffset="0"
                    fill="transparent"
                  />
                  {/* Safe caffeine days (Emerald) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    className="stroke-emerald-500"
                    strokeWidth="16"
                    strokeDasharray={`${2 * Math.PI * 38}`}
                    strokeDashoffset={`${(2 * Math.PI * 38) * (1 - (monthlyData.caffeineSafeDays / daysInMonth))}`}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                    {toPersianDigits(Math.round((monthlyData.caffeineSafeDays / daysInMonth) * 100))}٪
                  </span>
                  <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">روزهای ایمن</span>
                </div>
              </div>

              {/* Legend & Details */}
              <div className="space-y-3 w-full sm:w-auto text-xs">
                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-300 font-bold">مصرف در محدوده ایمن:</span>
                  </div>
                  <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                    {toPersianDigits(monthlyData.caffeineSafeDays)} روز ({toPersianDigits(Math.round((monthlyData.caffeineSafeDays / daysInMonth) * 100))}٪)
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-300 font-bold">مصرف بالا و مرزی:</span>
                  </div>
                  <span className="font-mono font-black text-rose-600 dark:text-rose-400">
                    {toPersianDigits(monthlyData.caffeineHighDays)} روز ({toPersianDigits(Math.round((monthlyData.caffeineHighDays / daysInMonth) * 100))}٪)
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 text-[11px] text-slate-600 dark:text-slate-400">
                  میانگین روزانه کافئین: <strong className="font-mono text-slate-800 dark:text-slate-200">{toPersianDigits(monthlyData.avgDailyCaffeineMg)} میلی‌گرم</strong> (حداکثر مجاز: ۴۰۰mg)
                </div>
              </div>
            </div>
          </div>

          {/* Chart 3: Fatigue & Alertness Safety (تست هوشیاری و ایمنی شیفت) */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 flex flex-col items-center">
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5 self-start">
              <Gauge className="w-4 h-4 text-purple-600" />
              <span>ارزیابی سطح هوشیاری و پیشگیری از خستگی مفرط</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 self-start mb-4">
              تحلیل نمرات تست هوشیاری و تفکیک روزهای ایمن در برابر روزهای افت شدید انرژی
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 w-full my-2">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    className="stroke-slate-200 dark:stroke-slate-700"
                    strokeWidth="16"
                    fill="transparent"
                  />
                  {/* Risk Alert Days (Rose) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    className="stroke-rose-500"
                    strokeWidth="16"
                    strokeDasharray={`${2 * Math.PI * 38}`}
                    strokeDashoffset="0"
                    fill="transparent"
                  />
                  {/* Safe Alert Days (Purple) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    className="stroke-purple-600 dark:stroke-purple-500"
                    strokeWidth="16"
                    strokeDasharray={`${2 * Math.PI * 38}`}
                    strokeDashoffset={`${(2 * Math.PI * 38) * (1 - (monthlyData.alertSafeDays / (monthlyData.alertSafeDays + (monthlyData.alertRiskDays || 1))))}`}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-black font-mono text-purple-600 dark:text-purple-400">
                    {toPersianDigits(monthlyData.avgFatigueScore)}٪
                  </span>
                  <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">میانگین هوشیاری</span>
                </div>
              </div>

              {/* Legend & Details */}
              <div className="space-y-3 w-full sm:w-auto text-xs">
                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full bg-purple-600 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-300 font-bold">روزهای با هوشیاری ایمن (بالای ۷۰٪):</span>
                  </div>
                  <span className="font-mono font-black text-purple-600 dark:text-purple-400">
                    {toPersianDigits(monthlyData.alertSafeDays)} روز
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-300 font-bold">روزهای خواب‌آلودگی پرخطر:</span>
                  </div>
                  <span className="font-mono font-black text-rose-600 dark:text-rose-400">
                    {toPersianDigits(monthlyData.alertRiskDays)} روز
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 text-[11px] text-slate-600 dark:text-slate-400">
                  وضعیت کلی: <strong className="font-bold text-slate-800 dark:text-slate-200">{monthlyData.avgFatigueScore >= 70 ? '✅ آمادگی و تمرکز مطلوب شغلی' : '⚠️ نیاز به استراحت و چرت کوتاه'}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Chart 4: Recovery Protocols Adherence (چرت استراتژیک، عینک دودی، تغذیه) */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 flex flex-col items-center">
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5 self-start">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>پایبندی به پروتکل‌های طلایی سلامت شیفت‌کاری</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 self-start mb-4">
              میزان رعایت چرت استراتژیک ناسا، عینک دودی ضد نور صبحگاهی و تغذیه سالم
            </p>

            <div className="w-full space-y-3.5 py-1">
              {/* Protocol 1: Power Nap */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>چرت استراتژیک قبل و بین شیفت ({toPersianDigits(monthlyData.totalNapsCount)} نوبت ثبت‌شده)</span>
                  </span>
                  <span className="font-mono font-black text-amber-600 dark:text-amber-400">
                    {toPersianDigits(monthlyData.totalNapMinutes)} دقیقه کل
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-amber-500 h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, Math.round((monthlyData.totalNapsCount / (monthlyData.nightShiftDays || 1)) * 100))}%` }}
                  />
                </div>
              </div>

              {/* Protocol 2: Light & Sunglasses */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-teal-500" />
                    <span>پروتکل عینک دودی و اتاق تاریک در شیفت شب</span>
                  </span>
                  <span className="font-mono font-black text-teal-600 dark:text-teal-400">
                    {toPersianDigits(monthlyData.lightProtocolRate)}٪
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-teal-500 h-full rounded-full transition-all"
                    style={{ width: `${monthlyData.lightProtocolRate}%` }}
                  />
                </div>
              </div>

              {/* Protocol 3: Healthy Nutrition */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-emerald-500" />
                    <span>تغذیه سبک و پرهیز از رفلاکس معده</span>
                  </span>
                  <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                    {toPersianDigits(monthlyData.healthyNutritionRate)}٪
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all"
                    style={{ width: `${monthlyData.healthyNutritionRate}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Shift Health Comparison Insights (مقایسه خواب در شیفت شب در برابر روز و استراحت) */}
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40">
          <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200 font-black text-xs mb-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>مقایسه کیفیت خواب بر اساس نوع شیفت کاری شما:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900/30">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">شیفت شب ({toPersianDigits(monthlyData.nightShiftDays)} روز):</span>
              <strong className="text-sm font-mono text-indigo-600 dark:text-indigo-400">
                میانگین {toPersianDigits(monthlyData.nightShiftUsefulAvg)} ساعت
              </strong>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {monthlyData.nightShiftUsefulAvg < 5.5 ? '⚠️ نیاز به تاریکی کامل و چرت قبل شیفت' : 'خوب'}
              </span>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900/30">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">شیفت روز/عصر ({toPersianDigits(monthlyData.dayShiftDays)} روز):</span>
              <strong className="text-sm font-mono text-blue-600 dark:text-blue-400">
                میانگین {toPersianDigits(monthlyData.dayShiftUsefulAvg)} ساعت
              </strong>
              <span className="text-[10px] text-slate-400 block mt-0.5">ثبات ریتم شبانه‌روزی</span>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900/30">
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">روزهای استراحت ({toPersianDigits(monthlyData.offDays)} روز):</span>
              <strong className="text-sm font-mono text-emerald-600 dark:text-emerald-400">
                میانگین {toPersianDigits(monthlyData.offDaysUsefulAvg)} ساعت
              </strong>
              <span className="text-[10px] text-slate-400 block mt-0.5">جبران بدهی خواب</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Interactive Biorhythm Section (تحلیل تخصصی چرخه‌های بیوریتم زیستی) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600 animate-spin" />
              <span>تحلیل علمی چرخه‌های بیوریتم (Biorhythm Analysis)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              محاسبه چرخه فیزیکی (۲۳ روزه)، احساسی (۲۸ روزه) و ذهنی (۳۳ روزه) برای افزایش ایمنی و کارایی در شیفت
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Birth Date Selectors: Day, Month, Year */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 flex-wrap">
              <span className="text-[11px] font-bold text-indigo-900 dark:text-indigo-300 px-1">
                🎂 تاریخ تولد شما:
              </span>

              {/* Day */}
              <select
                value={birthDay}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setBirthDay(d);
                  try {
                    localStorage.setItem('shiftyar_user_birth_day', String(d));
                  } catch {}
                }}
                className="px-2 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold font-mono"
              >
                {Array.from({ length: daysInBirthMonth }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {toPersianDigits(i + 1)}
                  </option>
                ))}
              </select>

              {/* Month (All 12 Months) */}
              <select
                value={birthMonth}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  setBirthMonth(m);
                  try {
                    localStorage.setItem('shiftyar_user_birth_month', String(m));
                  } catch {}
                }}
                className="px-2 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                {MONTH_NAMES_FA.map((mName, i) => (
                  <option key={i + 1} value={i + 1}>
                    {mName}
                  </option>
                ))}
              </select>

              {/* Year (1300 to 1450) */}
              <select
                value={birthYear}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  setBirthYear(y);
                  try {
                    localStorage.setItem('shiftyar_user_birth_year', String(y));
                  } catch {}
                }}
                className="px-2 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold font-mono"
              >
                {Array.from({ length: 151 }).map((_, i) => {
                  const y = 1300 + i;
                  return (
                    <option key={y} value={y}>
                      {toPersianDigits(y)}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Target Day for Biorhythm */}
            <div className="flex items-center gap-1.5 text-xs bg-indigo-50 dark:bg-indigo-950/50 p-1.5 rounded-2xl border border-indigo-200 dark:border-indigo-900">
              <span className="text-indigo-900 dark:text-indigo-300 font-bold px-1">روز بررسی:</span>
              <select
                value={biorhythmDay}
                onChange={(e) => setBiorhythmDay(Number(e.target.value))}
                className="px-2 py-1 rounded-xl bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 font-bold text-xs"
              >
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dNum = i + 1;
                  const shift = resolveShiftForDate(activeProfile, { year: selectedYear, month: selectedMonth, day: dNum }, dayOverrides);
                  return (
                    <option key={dNum} value={dNum}>
                      روز {toPersianDigits(dNum)} {MONTH_NAMES_FA[selectedMonth - 1]} {shift ? `(${shift.displayTitle})` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>

        {/* Days lived & birthdate summary */}
        <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
          <span>
            تاریخ تولد ثبت‌شده: <strong>{toPersianDigits(birthDay)} {MONTH_NAMES_FA[birthMonth - 1]} {toPersianDigits(birthYear)}</strong>
          </span>
          <span className="text-indigo-600 dark:text-indigo-400 font-bold">
            🌱 تعداد روزهای سپری‌شده از تولد: {toPersianDigits(biorhythm.daysLived.toLocaleString('fa-IR'))} روز
          </span>
        </div>

        {/* Scientific Biorhythm Explanation Toggle */}
        <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/60 dark:bg-indigo-950/30 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowBiorhythmGuide(!showBiorhythmGuide)}
            className="w-full flex items-center justify-between p-3.5 text-right transition cursor-pointer hover:bg-indigo-100/60 dark:hover:bg-indigo-900/40"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span className="text-xs sm:text-sm font-black text-indigo-950 dark:text-indigo-200">
                💡 چرخه‌های سه‌گانه بیوریتم (فیزیکی، احساسی، فکری) چیستند و در شیفت‌کاری چه نقشی دارند؟
              </span>
            </div>
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
              {showBiorhythmGuide ? 'بستن راهنما ▲' : 'مشاهده توضیحات علمی ▼'}
            </span>
          </button>

          {showBiorhythmGuide && (
            <div className="p-4 pt-2 border-t border-indigo-100 dark:border-indigo-900/40 text-xs text-slate-700 dark:text-slate-300 space-y-3 leading-relaxed animate-in fade-in duration-200">
              <p className="text-slate-600 dark:text-slate-300 text-[11px]">
                نظریه بیوریتم (Biorhythms) بر پایه نوسانات دوره‌ای و سینوسی زیستی انسان از بدو تولد بنا شده است. شناخت این سه فاز به شما کمک می‌کند در شیفت‌های حساس، پیشگیری از خطای انسانی و برنامه‌ریزی استراحت را با دقت علمی انجام دهید:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {/* 1. Physical */}
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-900/50 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-black text-rose-700 dark:text-rose-400 text-xs">
                    <Flame className="w-4 h-4 text-rose-500" />
                    <span>چرخه فیزیکی (۲۳ روزه)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    تنظیم‌کننده توان عضلانی، استقامت بدنی، سرعت واکنش، هماهنگی عصبی-عضلانی و مقاومت سیستم ایمنی بدن. در فاز اوج (+)، شیفت‌های بدنی و سرپایی سنگین آسان‌تر است. در فاز ریکاوری (-)، خطر آسیب مفصلی و کوفتگی افزایش می‌یابد.
                  </p>
                </div>

                {/* 2. Emotional */}
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-blue-200 dark:border-blue-900/50 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-black text-blue-700 dark:text-blue-400 text-xs">
                    <Smile className="w-4 h-4 text-blue-500" />
                    <span>چرخه احساسی (۲۸ روزه)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    تنظیم‌کننده خلق‌وخو، سیستم عصبی خودکار، صبر و آستانه تحمل استرس، روابط کاری با همکاران و بیماران/ارباب‌رجوع. در فاز مثبت، آرامش در بحران بالا است؛ در فاز منفی، تحریک‌پذیری و نوسانات خلقی بیشتر گزارش می‌شود.
                  </p>
                </div>

                {/* 3. Intellectual */}
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-900/50 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-black text-emerald-700 dark:text-emerald-400 text-xs">
                    <Brain className="w-4 h-4 text-emerald-500" />
                    <span>چرخه فکری / ذهنی (۳۳ روزه)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    بیانگر تمرکز، سرعت یادگیری، هوشیاری تحلیلی، حافظه کاری و تصمیم‌گیری دقیق. در فاز اوج، محاسبات دارویی و مدیریت ریسک عالی است؛ در فاز پایین، استفاده مضاعف از چک‌لیست و بررسی دوطرفه پیشنهاد می‌شود.
                  </p>
                </div>
              </div>

              {/* Critical Days Info */}
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>نکته مهم ارگونومی طب کار (روزهای بحرانی):</strong> روزهایی که نمودار هر چرخه از خط صفر عبور می‌کند (گذار از مثبت به منفی یا برعکس)، «روز بحرانی» نام دارد. طبق آمار ارگونومی، بیشترین حوادث شغلی و لغزش‌ها در روزهای بحرانی فیزیکی یا فکری رخ می‌دهد؛ در این روزها تمرکز مضاعف و استراحت کافی داشته باشید.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 3 Biorhythm Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* 1. Physical Cycle */}
          <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-600" />
                <span>چرخه فیزیکی (۲۳ روزه)</span>
              </span>
              <span className="font-mono text-sm font-black text-rose-700 dark:text-rose-400">
                {biorhythm.physical >= 0 ? `+${toPersianDigits(biorhythm.physical)}٪` : `${toPersianDigits(biorhythm.physical)}٪`}
              </span>
            </div>
            <div className="w-full bg-rose-200 dark:bg-rose-900/60 rounded-full h-2 overflow-hidden">
              <div
                className="bg-rose-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.max(5, (biorhythm.physical + 100) / 2)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300">
              {biorhythm.physical >= 20 ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">💪 اوج توان عضلانی، استقامت فیزیکی و سرعت واکنش بالا</span>
              ) : biorhythm.physical >= -20 ? (
                <span className="text-amber-700 dark:text-amber-400 font-bold">⚠️ مرحله گذر بحرانی: احتیاط در کارهای سنگین و جابه‌جایی بار</span>
              ) : (
                <span className="text-rose-700 dark:text-rose-400 font-bold">🛌 فاز ریکاوری بدنی: نیاز به استراحت و خواب ترمیم بافت‌ها</span>
              )}
            </div>
          </div>

          {/* 2. Emotional Cycle */}
          <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                <Smile className="w-4 h-4 text-blue-600" />
                <span>چرخه احساسی / روانی (۲۸ روزه)</span>
              </span>
              <span className="font-mono text-sm font-black text-blue-700 dark:text-blue-400">
                {biorhythm.emotional >= 0 ? `+${toPersianDigits(biorhythm.emotional)}٪` : `${toPersianDigits(biorhythm.emotional)}٪`}
              </span>
            </div>
            <div className="w-full bg-blue-200 dark:bg-blue-900/60 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.max(5, (biorhythm.emotional + 100) / 2)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300">
              {biorhythm.emotional >= 20 ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">😊 خلق‌وخوی عالی، انگیزه کاری بالا و تعامل مثبت با همکاران</span>
              ) : biorhythm.emotional >= -20 ? (
                <span className="text-amber-700 dark:text-amber-400 font-bold">⚠️ حساسیت عصبی: اجتناب از تنش و استرس در پایان شیفت</span>
              ) : (
                <span className="text-blue-700 dark:text-blue-400 font-bold">🧘 نیاز به آرامش: اختصاص وقت به خانواده و تفریح آرام</span>
              )}
            </div>
          </div>

          {/* 3. Intellectual Cycle */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Brain className="w-4 h-4 text-emerald-600" />
                <span>چرخه فکری و تمرکز (۳۳ روزه)</span>
              </span>
              <span className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-400">
                {biorhythm.intellectual >= 0 ? `+${toPersianDigits(biorhythm.intellectual)}٪` : `${toPersianDigits(biorhythm.intellectual)}٪`}
              </span>
            </div>
            <div className="w-full bg-emerald-200 dark:bg-emerald-900/60 rounded-full h-2 overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.max(5, (biorhythm.intellectual + 100) / 2)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300">
              {biorhythm.intellectual >= 20 ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">🎯 تمرکز ذهنی حداکثری، دقت محاسباتی و تصمیم‌گیری سریع</span>
              ) : biorhythm.intellectual >= -20 ? (
                <span className="text-amber-700 dark:text-amber-400 font-bold">⚠️ افت نسبی تمرکز: بازبینی دوباره فرم‌ها و دستورالعمل‌های شیفت</span>
              ) : (
                <span className="text-indigo-700 dark:text-indigo-400 font-bold">💡 انجام کارهای روتین؛ پرهیز از تصمیم‌گیری‌های شتاب‌زده</span>
              )}
            </div>
          </div>
        </div>

        {/* Circadian Sync Insight for Selected Day */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
          <Info className="w-5 h-5 text-indigo-600 shrink-0" />
          <div className="text-xs text-slate-700 dark:text-slate-300">
            <strong>تطابق شیفت با بیوریتم در روز {toPersianDigits(biorhythmDay)} {MONTH_NAMES_FA[selectedMonth - 1]}: </strong>
            {biorhythmShift?.step?.type === 'night' ? (
              <span>این روز دارای شیفت شب است. با توجه به بیوریتم شما، توصیه می‌شود حتماً ۹۰ دقیقه قبل از شروع شیفت چرت بزنید و پس از پایان کار با عینک آفتابی به منزل بروید.</span>
            ) : biorhythmShift?.step?.type === 'off' || !biorhythmShift?.step ? (
              <span>این روز استراحت است. زمان طلایی برای بازگرداندن انرژی فیزیکی و جبران کمبود خواب با خواب باکیفیت و استراحت کامل.</span>
            ) : (
              <span>این روز شیفت روزانه است. مصرف منظم آب و صبحانه غنی از پروتئین ریتم هوشیاری شما را تا پایان ساعت کاری پایدار نگه می‌دارد.</span>
            )}
          </div>
        </div>
      </div>

      {/* 5. Daily Table & Filterable Cards */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>ریزکارنامه روزهای ماه {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              برای ثبت یا تغییر ساعات خواب، آب و کافئین، کافیست روی کارت هر روز کلیک کنید.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter buttons */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
              <button
                onClick={() => setDailyFilter('all')}
                className={`px-2 py-1 rounded-lg font-bold transition cursor-pointer ${dailyFilter === 'all' ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs' : 'text-slate-500'}`}
              >
                همه ({toPersianDigits(monthlyData.daysList.length)})
              </button>
              <button
                onClick={() => setDailyFilter('night')}
                className={`px-2 py-1 rounded-lg font-bold transition cursor-pointer ${dailyFilter === 'night' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs' : 'text-slate-500'}`}
              >
                شیفت شب
              </button>
              <button
                onClick={() => setDailyFilter('day')}
                className={`px-2 py-1 rounded-lg font-bold transition cursor-pointer ${dailyFilter === 'day' ? 'bg-white dark:bg-slate-900 text-amber-600 shadow-xs' : 'text-slate-500'}`}
              >
                شیفت روز
              </button>
              <button
                onClick={() => setDailyFilter('off')}
                className={`px-2 py-1 rounded-lg font-bold transition cursor-pointer ${dailyFilter === 'off' ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-xs' : 'text-slate-500'}`}
              >
                استراحت
              </button>
              <button
                onClick={() => setDailyFilter('logged')}
                className={`px-2 py-1 rounded-lg font-bold transition cursor-pointer ${dailyFilter === 'logged' ? 'bg-white dark:bg-slate-900 text-teal-600 shadow-xs' : 'text-slate-500'}`}
              >
                ثبت اختصاصی ({toPersianDigits(monthlyData.loggedDaysCount)})
              </button>
            </div>
          </div>
        </div>

        {/* Daily Roster Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pr-1">
          {filteredDays.map((d) => (
            <div
              key={d.day}
              onClick={() => handleOpenEditDay(d.day)}
              className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2 cursor-pointer hover:shadow-md hover:border-indigo-400 dark:hover:border-indigo-600 active:scale-[0.98] ${
                d.day === today.day && selectedMonth === today.month && selectedYear === today.year
                  ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 ring-2 ring-blue-500/30'
                  : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-mono font-black text-xs shrink-0 text-white shadow-xs"
                  style={{ backgroundColor: d.shiftColor }}
                >
                  {toPersianDigits(d.day)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                    <span className="truncate">{d.shiftTitle}</span>
                    {d.isCustomLogged ? (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                        ثبت دستی
                      </span>
                    ) : (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                        تخمین شیفت
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                    <span className="text-blue-600 dark:text-blue-400 font-mono font-bold">
                      خواب مفید: {toPersianDigits(d.usefulHours)}h
                    </span>
                    <span>•</span>
                    <span className="text-sky-600 font-mono">{toPersianDigits(d.waterGlasses)} لیوان آب</span>
                  </div>
                  {/* Comprehensive Badges from other tabs */}
                  <div className="flex items-center gap-1.5 flex-wrap mt-1 text-[10px]">
                    <span className={`px-1.5 py-0.5 rounded-md font-mono font-bold ${
                      d.fatigueScore >= 70
                        ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                        : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                    }`}>
                      🧠 {toPersianDigits(d.fatigueScore)}٪ هوشیاری
                    </span>
                    {d.hadPowerNap && (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold">
                        ⚡ چرت {toPersianDigits(d.napMinutes)}m
                      </span>
                    )}
                    {d.lightProtocolFollowed && (
                      <span className="px-1.5 py-0.5 rounded-md bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-bold" title="رعایت عینک دودی و اتاق تاریک">
                        🕶️ عینک
                      </span>
                    )}
                    {d.healthyNutrition && (
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold" title="تغذیه سبک شیفت">
                        🥗 تغذیه
                      </span>
                    )}
                  </div>
                  {d.notes && (
                    <div className="text-[10px] text-slate-400 truncate mt-0.5 max-w-[170px]">
                      📝 {d.notes}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition">
                <Edit3 className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. Centered Modal for Editing Day Sleep & Health Log */}
      {editingDay !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-right space-y-4 p-5 sm:p-6 my-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-mono font-black text-base border border-indigo-200 dark:border-indigo-800">
                  {toPersianDigits(editingDay)}
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    ثبت و ویرایش کارنامه خواب و سلامت
                  </h4>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    روز {toPersianDigits(editingDay)} {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingDay(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Sleep Quality Stars */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                کیفیت و سرزندگی پس از بیداری:
              </label>
              <div className="flex items-center justify-between gap-1 pt-1">
                {[
                  { star: 5, label: 'عالی و سرحال' },
                  { star: 4, label: 'خوب' },
                  { star: 3, label: 'متوسط' },
                  { star: 2, label: 'کسل' },
                  { star: 1, label: 'بی‌خوابی' },
                ].map((item) => (
                  <button
                    key={item.star}
                    type="button"
                    onClick={() => setEditQuality(item.star)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex flex-col items-center gap-0.5 ${
                      editQuality === item.star
                        ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20 ring-2 ring-amber-400'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>★ {toPersianDigits(item.star)}</span>
                    <span className="text-[10px] font-normal">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Useful Sleep Inputs & Presets */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  خواب مفید و عمیق (ساعت و دقیقه):
                </label>
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 font-mono">
                  {toPersianDigits(editUsefulHours)} ساعت و {toPersianDigits(editUsefulMinutes)} دقیقه
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="16"
                  value={editUsefulHours}
                  onChange={(e) => setEditUsefulHours(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-20 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold text-center text-sm"
                />
                <span className="text-xs text-slate-500">ساعت</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  step="15"
                  value={editUsefulMinutes}
                  onChange={(e) => setEditUsefulMinutes(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                  className="w-20 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold text-center text-sm"
                />
                <span className="text-xs text-slate-500">دقیقه</span>
              </div>

              {/* Useful Sleep Quick Presets */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { label: '۴.۵ ساعت (۳ چرخه)', h: 4, m: 30 },
                  { label: '۶ ساعت (۴ چرخه)', h: 6, m: 0 },
                  { label: '۷.۵ ساعت (۵ چرخه)', h: 7, m: 30 },
                  { label: '۹ ساعت (۶ چرخه)', h: 9, m: 0 },
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setEditUsefulHours(preset.h);
                      setEditUsefulMinutes(preset.m);
                    }}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Disturbed Sleep Inputs */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  خواب مقطع یا بی‌کیفیت (ساعت و دقیقه):
                </label>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 font-mono">
                  {toPersianDigits(editDisturbedHours)} ساعت و {toPersianDigits(editDisturbedMinutes)} دقیقه
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={editDisturbedHours}
                  onChange={(e) => setEditDisturbedHours(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-20 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold text-center text-sm"
                />
                <span className="text-xs text-slate-500">ساعت</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  step="15"
                  value={editDisturbedMinutes}
                  onChange={(e) => setEditDisturbedMinutes(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                  className="w-20 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold text-center text-sm"
                />
                <span className="text-xs text-slate-500">دقیقه</span>
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { label: 'بدون بیداری (۰)', h: 0, m: 0 },
                  { label: '۳۰ دقیقه', h: 0, m: 30 },
                  { label: '۱ ساعت', h: 1, m: 0 },
                  { label: '۱.۵ ساعت', h: 1, m: 30 },
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setEditDisturbedHours(preset.h);
                      setEditDisturbedMinutes(preset.m);
                    }}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Hydration & Caffeine for that day */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-sky-500" />
                  <span>آب مصرفی این روز:</span>
                </label>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setEditWaterGlasses(Math.max(0, editWaterGlasses - 1))}
                    className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-sm text-sky-600">
                    {toPersianDigits(editWaterGlasses)} لیوان
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditWaterGlasses(editWaterGlasses + 1)}
                    className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Coffee className="w-3.5 h-3.5 text-amber-600" />
                  <span>چای یا قهوه:</span>
                </label>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setEditCaffeineCups(Math.max(0, editCaffeineCups - 1))}
                    className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-sm text-amber-700 dark:text-amber-400">
                    {toPersianDigits(editCaffeineCups)} فنجان
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditCaffeineCups(editCaffeineCups + 1)}
                    className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Alertness & Fatigue Level */}
            <div className="bg-purple-50/60 dark:bg-purple-950/40 p-3.5 rounded-2xl border border-purple-200 dark:border-purple-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-purple-950 dark:text-purple-200 flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-purple-600" />
                  <span>شاخص هوشیاری و انرژی در این شیفت:</span>
                </label>
                <span className="font-mono font-black text-sm text-purple-600 dark:text-purple-400">
                  {toPersianDigits(editFatigueScore)}٪
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { score: 95, label: 'عالی و هوشیار' },
                  { score: 75, label: 'مطلوب و پایدار' },
                  { score: 55, label: 'افت انرژی' },
                  { score: 35, label: 'خواب‌آلوده' },
                ].map((btn) => (
                  <button
                    key={btn.score}
                    type="button"
                    onClick={() => setEditFatigueScore(btn.score)}
                    className={`py-1.5 px-1 rounded-xl text-center text-xs font-bold transition cursor-pointer flex flex-col items-center gap-0.5 ${
                      Math.abs(editFatigueScore - btn.score) <= 10
                        ? 'bg-purple-600 text-white shadow-xs ring-2 ring-purple-400'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-purple-50'
                    }`}
                  >
                    <span>{toPersianDigits(btn.score)}٪</span>
                    <span className="text-[9px] font-normal leading-tight">{btn.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* NASA Power Nap */}
            <div className="bg-amber-50/60 dark:bg-amber-950/40 p-3.5 rounded-2xl border border-amber-200 dark:border-amber-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-600" />
                  <span>چرت استراتژیک ناسا (Power Nap):</span>
                </label>
                <button
                  type="button"
                  onClick={() => setEditHadPowerNap(!editHadPowerNap)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                    editHadPowerNap
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {editHadPowerNap ? '✅ چرت زدم' : '❌ نزدم'}
                </button>
              </div>

              {editHadPowerNap && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-slate-600 dark:text-slate-300">مدت زمان چرت:</span>
                  <div className="flex items-center gap-1.5">
                    {[15, 20, 26, 45].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setEditNapMinutes(m)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                          editNapMinutes === m
                            ? 'bg-amber-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {toPersianDigits(m)} دقیقه
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Shift Protocols Compliance */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                پروتکل‌های محافظتی شیفت کاری در این روز:
              </label>
              
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editLightProtocol}
                  onChange={(e) => setEditLightProtocol(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  🕶️ استفاده از عینک آفتابی در بازگشت صبح و اتاق خواب تاریک
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editHealthyNutrition}
                  onChange={(e) => setEditHealthyNutrition(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  🥗 تغذیه سبک و پرهیز از فست‌فود و غذای سنگین نیمه‌شب
                </span>
              </label>
            </div>

            {/* Note Input */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                یادداشت یا احساس بعد از شیفت:
              </label>
              <input
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="مثلاً: شیفت شب سنگین بود، بعد از ظهر ۱ ساعت چرت زدم..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>

            {/* Success Toast / Feedback */}
            {saveToast && (
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{saveToast}</span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleResetDayLog}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer flex items-center gap-1"
                title="حذف ثبت دستی و بازگشت به مقدار پیش‌فرض شیفت"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>بازنشانی به پیش‌فرض</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDay(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleSaveDayLog}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-600/20 active:scale-95"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره در کارنامه سلامت</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Medical & Biological Tips for Shift Workers */}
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
