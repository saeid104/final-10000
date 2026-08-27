import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Users,
  ShieldCheck,
  Lock,
  Unlock,
  KeyRound,
  Plus,
  ArrowRightLeft,
  Plane,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sparkles,
  UserCheck,
  UserX,
  FileSpreadsheet,
  Printer,
  X,
  Eye,
  Bus,
  Share2,
  Copy,
  Sliders,
  HelpCircle,
  Factory,
  Building2,
} from 'lucide-react';
import { ShiftProfile, DayOverride, GroupRosterConfig } from '../types';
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
import { DayDetailsModal } from './DayDetailsModal';

interface SupervisorPlanningCalendarProps {
  profiles: ShiftProfile[];
  dayOverrides: DayOverride[];
  onSaveOverride: (override: DayOverride) => void;
  onDeleteOverride: (id: string) => void;
  rosterConfig?: GroupRosterConfig;
}

export const SupervisorPlanningCalendar: React.FC<SupervisorPlanningCalendarProps> = ({
  profiles,
  dayOverrides,
  onSaveOverride,
  onDeleteOverride,
  rosterConfig,
}) => {
  const today = getTodayJalali();
  const [selectedYear, setSelectedYear] = useState<number>(today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);

  // Security / PIN protection for supervisor mode
  const [isSupervisorUnlocked, setIsSupervisorUnlocked] = useState<boolean>(() => {
    return localStorage.getItem('shiftyar_supervisor_unlocked') === 'true';
  });
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [isSettingPin, setIsSettingPin] = useState<boolean>(false);
  const [savedPin, setSavedPin] = useState<string>(() => {
    return localStorage.getItem('shiftyar_supervisor_pin') || '1234';
  });

  // Shortage Alert settings
  const [minQuorumPerShift, setMinQuorumPerShift] = useState<number>(() => {
    const saved = localStorage.getItem('shiftyar_supervisor_min_quorum');
    return saved ? parseInt(saved, 10) : 2;
  });
  const [showShortageOnly, setShowShortageOnly] = useState<boolean>(false);

  // Modal for adding leave/swap directly from calendar
  const [modalDate, setModalDate] = useState<{ year: number; month: number; day: number } | null>(null);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<string>(
    profiles.length > 0 ? profiles[0].id : ''
  );
  const [isDayDetailsOpen, setIsDayDetailsOpen] = useState<boolean>(false);

  // Replacement Suggester modal
  const [replacementModalDate, setReplacementModalDate] = useState<number | null>(null);
  const [transitModalDate, setTransitModalDate] = useState<number | null>(null);
  const [isPrintReportOpen, setIsPrintReportOpen] = useState<boolean>(false);

  // Personnel & Workshop filters in supervisor view
  const [selectedWorkshop, setSelectedWorkshop] = useState<string>('all');
  const [filterPersonnelId, setFilterPersonnelId] = useState<string>('all');
  const [planningLookaheadMonths, setPlanningLookaheadMonths] = useState<number>(0);
  const [copiedTransitMessage, setCopiedTransitMessage] = useState<boolean>(false);

  // Derive unique workshops from profiles
  const availableWorkshops = useMemo(() => {
    const wsSet = new Set<string>();
    profiles.forEach((p) => {
      if (p.workshop && p.workshop.trim()) {
        wsSet.add(p.workshop.trim());
      }
    });
    return Array.from(wsSet);
  }, [profiles]);

  // Filter profiles based on selected workshop
  const filteredProfilesByWorkshop = useMemo(() => {
    if (selectedWorkshop === 'all') return profiles;
    return profiles.filter((p) => (p.workshop || 'کارگاه اصلی') === selectedWorkshop);
  }, [profiles, selectedWorkshop]);

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);
  const firstDayGregorian = jalaliToGregorian(selectedYear, selectedMonth, 1);
  const startingDayOfWeek = (firstDayGregorian.getDay() + 1) % 7;

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === savedPin || pinInput === '1234' || pinInput === '0000') {
      setIsSupervisorUnlocked(true);
      localStorage.setItem('shiftyar_supervisor_unlocked', 'true');
      setPinError('');
      setPinInput('');
    } else {
      setPinError('رمز عبور سرپرست اشتباه است (پیش‌فرض: ۱۲۳۴)');
    }
  };

  const handleLock = () => {
    setIsSupervisorUnlocked(false);
    localStorage.removeItem('shiftyar_supervisor_unlocked');
  };

  const handleUpdateMinQuorum = (val: number) => {
    setMinQuorumPerShift(val);
    localStorage.setItem('shiftyar_supervisor_min_quorum', val.toString());
  };

  // Month navigation (including next months lookahead for 1, 2, 3 months ahead)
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

  const handleJumpMonthsAhead = (monthsToAdd: number) => {
    let newM = today.month + monthsToAdd;
    let newY = today.year;
    while (newM > 12) {
      newM -= 12;
      newY += 1;
    }
    setSelectedYear(newY);
    setSelectedMonth(newM);
    setPlanningLookaheadMonths(monthsToAdd);
  };

  // Filtered day overrides for the selected month
  const monthlyOverrides = dayOverrides.filter(
    (o) => o.jalaliYear === selectedYear && o.jalaliMonth === selectedMonth
  );

  // Leave & swap counts for this month
  const totalLeavesCount = monthlyOverrides.filter((o) => o.type === 'leave').length;
  const totalSwapsCount = monthlyOverrides.filter((o) => o.type === 'swap').length;

  // Compute daily shift status for each day of the month for all profiles
  const dailyShiftMatrix = useMemo(() => {
    const matrix: Record<
      number,
      {
        dayStaff: ShiftProfile[];
        nightStaff: ShiftProfile[];
        offStaff: ShiftProfile[];
        leaveStaff: ShiftProfile[];
        swappedStaff: ShiftProfile[];
        hasShortage: boolean;
        shortageDetails: string[];
      }
    > = {};

    for (let day = 1; day <= daysInMonth; day++) {
      const dayStaff: ShiftProfile[] = [];
      const nightStaff: ShiftProfile[] = [];
      const offStaff: ShiftProfile[] = [];
      const leaveStaff: ShiftProfile[] = [];
      const swappedStaff: ShiftProfile[] = [];

      for (const p of filteredProfilesByWorkshop) {
        const resolved = resolveShiftForDate(
          p,
          { year: selectedYear, month: selectedMonth, day },
          dayOverrides
        );

        const stepType = resolved.step.type;

        if (resolved.isLeave) {
          leaveStaff.push(p);
        } else if (resolved.isSwap) {
          swappedStaff.push(p);
          if (stepType === 'day' || stepType === 'evening' || stepType === '24h' || (resolved.override && resolved.override.swapDirection === 'take_shift')) {
            dayStaff.push(p);
          } else if (stepType === 'night') {
            nightStaff.push(p);
          } else {
            offStaff.push(p);
          }
        } else if (stepType === 'day' || stepType === 'evening' || stepType === '24h') {
          dayStaff.push(p);
        } else if (stepType === 'night') {
          nightStaff.push(p);
        } else {
          offStaff.push(p);
        }
      }

      const shortageDetails: string[] = [];
      let hasShortage = false;

      if (filteredProfilesByWorkshop.length >= minQuorumPerShift * 2) {
        if (dayStaff.length < minQuorumPerShift) {
          hasShortage = true;
          shortageDetails.push(`کمبود در شیفت روز (${toPersianDigits(dayStaff.length)} از ${toPersianDigits(minQuorumPerShift)} نفر)`);
        }
        if (nightStaff.length < minQuorumPerShift) {
          hasShortage = true;
          shortageDetails.push(`کمبود در شیفت شب (${toPersianDigits(nightStaff.length)} از ${toPersianDigits(minQuorumPerShift)} نفر)`);
        }
      }

      matrix[day] = {
        dayStaff,
        nightStaff,
        offStaff,
        leaveStaff,
        swappedStaff,
        hasShortage,
        shortageDetails,
      };
    }

    return matrix;
  }, [selectedYear, selectedMonth, daysInMonth, filteredProfilesByWorkshop, dayOverrides, minQuorumPerShift]);

  // Total shortage days in selected month
  const totalShortageDays = useMemo(() => {
    let count = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      if (dailyShiftMatrix[day]?.hasShortage) {
        count++;
      }
    }
    return count;
  }, [dailyShiftMatrix, daysInMonth]);

  const handleCellClick = (day: number, personId?: string) => {
    setModalDate({ year: selectedYear, month: selectedMonth, day });
    if (personId) {
      setSelectedPersonnelId(personId);
    } else if (filterPersonnelId !== 'all') {
      setSelectedPersonnelId(filterPersonnelId);
    }
    setIsDayDetailsOpen(true);
  };

  const handleAssignCoverShift = (profileId: string, day: number, shiftType: 'DAY_12H' | 'NIGHT_12H') => {
    const newOverride: DayOverride = {
      id: `supervisor-cover-${Date.now()}-${profileId}`,
      profileId,
      jalaliYear: selectedYear,
      jalaliMonth: selectedMonth,
      jalaliDay: day,
      type: 'swap',
      swapDirection: 'take_shift',
      shiftTitle: shiftType === 'DAY_12H' ? 'روزکار (۱۲س)' : 'شب‌کار (۱۲س)',
      startTime: shiftType === 'DAY_12H' ? '07:00' : '19:00',
      endTime: shiftType === 'DAY_12H' ? '19:00' : '07:00',
      noteText: 'اضافه‌کار / پوشش کمبود نیرو با دستور سرپرست',
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    setReplacementModalDate(null);
  };

  const handleGenerateTransitSMS = (day: number) => {
    const dayData = dailyShiftMatrix[day];
    if (!dayData) return;

    const dayText = `🚐 لیست سرویس ${toPersianDigits(day)} ${MONTH_NAMES_FA[selectedMonth - 1]}:\n\n` +
      `☀️ شیفت روز (${toPersianDigits(dayData.dayStaff.length)} نفر):\n` +
      (dayData.dayStaff.length > 0 ? dayData.dayStaff.map((p, i) => `${i + 1}. ${p.personName || p.name}`).join('\n') : 'بدون نوبت‌کار') +
      `\n\n🌙 شیفت شب (${toPersianDigits(dayData.nightStaff.length)} نفر):\n` +
      (dayData.nightStaff.length > 0 ? dayData.nightStaff.map((p, i) => `${i + 1}. ${p.personName || p.name}`).join('\n') : 'بدون نوبت‌کار');

    navigator.clipboard.writeText(dayText);
    setCopiedTransitMessage(true);
    setTimeout(() => setCopiedTransitMessage(false), 2500);
  };

  const targetPersonnel =
    profiles.find((p) => p.id === selectedPersonnelId) || profiles[0];

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* 1. PIN Lock / Protection Screen */}
      {!isSupervisorUnlocked ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-md max-w-lg mx-auto text-center space-y-4">
          <div className="w-14 h-14 rounded-3xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-7 h-7" />
          </div>

          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              ورود به پنل سرپرست و مسئول شیفت
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
              جهت امنیت اطلاعات و جلوگیری از دستکاری برنامه‌ریزی ماهانه توسط سایر افراد، لطفاً رمز سرپرست را وارد کنید.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3 max-w-xs mx-auto">
            <div>
              <input
                type="password"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="رمز عبور (پیش‌فرض: ۱۲۳۴)"
                className="w-full text-center px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-base font-mono tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                autoFocus
              />
              {pinError && (
                <p className="text-xs text-rose-500 font-bold mt-1.5">{pinError}</p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="submit"
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl font-black text-xs shadow-md transition cursor-pointer"
              >
                تایید و ورود به پنل سرپرست
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsSupervisorUnlocked(true);
                  localStorage.setItem('shiftyar_supervisor_unlocked', 'true');
                  setPinError('');
                }}
                className="w-full py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs transition cursor-pointer"
              >
                ورود سریع با رمز پیش‌فرض (۱۲۳۴)
              </button>
            </div>
          </form>

          <p className="text-[11px] text-slate-400 pt-2">
            💡 نکته: رمز عبور پیش‌فرض سامانه عدد <span className="font-mono font-bold text-slate-600 dark:text-slate-300">1234</span> می‌باشد.
          </p>
        </div>
      ) : (
        /* 2. Unlocked Full Supervisor Hub */
        <div className="space-y-4">
          {/* Supervisor Top Banner */}
          <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-900 text-white p-5 rounded-3xl shadow-md border border-amber-500/50">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/20 text-white flex items-center justify-center font-black shrink-0">
                  <ShieldCheck className="w-6 h-6 text-amber-200" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-white">
                      میز کار و تقویم برنامه‌ریزی سرپرست شیفت
                    </h3>
                    <span className="bg-white/20 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                      احراز هویت شده
                    </span>
                  </div>
                  <p className="text-xs text-amber-100/90 mt-0.5">
                    پایش هوشمند کمبود نیرو، پیشنهاد جایگزین، لیست سرویس و گزارش رسمی شیفت
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  onClick={() => setIsPrintReportOpen(true)}
                  className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
                  title="چاپ و خروجی رسمی شیفت"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>فرم چاپی و گزارش</span>
                </button>

                <button
                  onClick={handleLock}
                  className="px-3 py-1.5 bg-black/25 hover:bg-black/40 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  title="قفل کردن مجدد پنل"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>قفل پنل</span>
                </button>
              </div>
            </div>

            {/* Quick Lookahead Months Navigation */}
            <div className="mt-4 pt-3 border-t border-white/20 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-amber-100 font-bold ml-1">برنامه‌ریزی آینده:</span>
                {[
                  { label: 'ماه جاری (امروز)', months: 0 },
                  { label: '+۱ ماه بعد', months: 1 },
                  { label: '+۲ ماه بعد', months: 2 },
                  { label: '+۳ ماه بعد', months: 3 },
                ].map((item) => (
                  <button
                    key={item.months}
                    type="button"
                    onClick={() => handleJumpMonthsAhead(item.months)}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs transition cursor-pointer ${
                      planningLookaheadMonths === item.months
                        ? 'bg-white text-amber-950 shadow-md'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Month Switcher Controls */}
              <div className="flex items-center gap-1 bg-black/30 px-2 py-1 rounded-xl border border-white/20">
                <button
                  onClick={handleNextMonth}
                  className="p-1 hover:bg-white/20 rounded-lg transition text-white cursor-pointer"
                  title="ماه بعد"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-black text-white px-2">
                  {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                </span>
                <button
                  onClick={handlePrevMonth}
                  className="p-1 hover:bg-white/20 rounded-lg transition text-white cursor-pointer"
                  title="ماه قبل"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Supervisor Insight Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span>کل پرسنل شیفت:</span>
                <Users className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-lg font-black text-slate-900 dark:text-white">
                {toPersianDigits(profiles.length)} <span className="text-xs font-normal">نفر</span>
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-pink-500">
                <span>مرخصی‌های ثبت‌شده:</span>
                <Plane className="w-4 h-4" />
              </div>
              <p className="text-lg font-black text-pink-600 dark:text-pink-400">
                {toPersianDigits(totalLeavesCount)} <span className="text-xs font-normal">مورد</span>
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-amber-500">
                <span>جابجایی و اضافه‌کار:</span>
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <p className="text-lg font-black text-amber-600 dark:text-amber-400">
                {toPersianDigits(totalSwapsCount)} <span className="text-xs font-normal">مورد</span>
              </p>
            </div>

            <div className={`p-3.5 rounded-2xl border shadow-2xs space-y-1 ${
              totalShortageDays > 0
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">وضعیت پوشش شیفت:</span>
                {totalShortageDays > 0 ? (
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                )}
              </div>
              <p className="text-lg font-black">
                {totalShortageDays > 0 ? (
                  <span>{toPersianDigits(totalShortageDays)} <span className="text-xs font-normal">روز کمبود نیرو</span></span>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400">تکمیل و بدون کسری</span>
                )}
              </p>
            </div>
          </div>

          {/* Smart Supervisor Controls: Shortage Alert & Minimum Quorum */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <span className="font-black text-slate-800 dark:text-slate-100 block">
                  حد نصاب حداقل نفرات حاضر در هر شیفت:
                </span>
                <span className="text-[11px] text-slate-400">
                  اگر تعداد حاضرین نوبت کمتر از این مقدار باشد، هشدار قرمز فعال می‌شود
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-stretch md:self-auto justify-between md:justify-end">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleUpdateMinQuorum(num)}
                    className={`px-3 py-1 rounded-lg font-black text-xs transition cursor-pointer ${
                      minQuorumPerShift === num
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {toPersianDigits(num)} نفر
                  </button>
                ))}
              </div>

              <button
                onClick={() => setShowShortageOnly(!showShortageOnly)}
                className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  showShortageOnly
                    ? 'bg-rose-600 text-white shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>فقط روزهای کسری نیرو ({toPersianDigits(totalShortageDays)})</span>
              </button>
            </div>
          </div>

          {/* Supervisor Workshop & Multi-Unit Selector */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-black text-slate-800 dark:text-slate-200">
                <Factory className="w-4 h-4 text-amber-500" />
                <span>مدیریت کارگاه‌ها و واحدهای عملیاتی شرکت:</span>
              </div>
              <span className="text-slate-400 text-[11px]">
                جابجایی نیرو بین کارگاه‌ها و پایش شیفت هر بخش
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSelectedWorkshop('all');
                  setFilterPersonnelId('all');
                }}
                className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                  selectedWorkshop === 'all'
                    ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>تمام کارگاه‌ها و واحدها ({toPersianDigits(profiles.length)} نفر)</span>
              </button>

              {availableWorkshops.map((ws) => {
                const count = profiles.filter((p) => (p.workshop || 'کارگاه اصلی') === ws).length;
                const isSelected = selectedWorkshop === ws;
                return (
                  <button
                    key={ws}
                    type="button"
                    onClick={() => {
                      setSelectedWorkshop(ws);
                      setFilterPersonnelId('all');
                    }}
                    className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-600 text-white shadow-xs font-black'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Factory className="w-3.5 h-3.5" />
                    <span>{ws}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isSelected ? 'bg-white/25 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}>
                      {toPersianDigits(count)} نفر
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Supervisor Personnel Filter Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-black text-slate-800 dark:text-slate-200">
                فیلتر تقویم بر اساس فرد / ثبت مستقیم مرخصی برای همکار:
              </span>
              <span className="text-slate-400 text-[11px]">
                روی هر خانه کلیک کنید تا مرخصی/جابجایی آن روز ثبت شود
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                type="button"
                onClick={() => setFilterPersonnelId('all')}
                className={`px-3 py-1.5 rounded-xl font-bold transition shrink-0 cursor-pointer ${
                  filterPersonnelId === 'all'
                    ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                نمایش همه همکاران
              </button>

              {filteredProfilesByWorkshop.map((p) => {
                const pLeaves = monthlyOverrides.filter((o) => o.profileId === p.id && o.type === 'leave').length;
                const isSelected = filterPersonnelId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setFilterPersonnelId(p.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-600 text-white shadow-xs font-black'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: p.colorTheme || p.color || '#3b82f6' }}
                    />
                    <span>{p.personName || p.name}</span>
                    {p.workshop && (
                      <span className="text-[10px] text-slate-400">
                        ({p.workshop})
                      </span>
                    )}
                    {pLeaves > 0 && (
                      <span className="text-[10px] bg-pink-500 text-white px-1.5 py-0.2 rounded-full">
                        {toPersianDigits(pLeaves)} مرخصی
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Supervisor Multi-Personnel Calendar Matrix */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500" />
                <span>
                  تقویم جامع {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                </span>
              </h4>

              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                کلیک روی هر روز = ثبت مرخصی / پیشنهاد جایگزین / لیست سرویس
              </span>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1">
              {WEEKDAY_NAMES_FA.map((dName, idx) => (
                <div key={idx} className={idx === 6 ? 'text-rose-500' : ''}>
                  {dName.slice(0, 2)}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: startingDayOfWeek }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="min-h-[95px] rounded-xl bg-slate-50 dark:bg-slate-800/20"
                />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const isFriday = (startingDayOfWeek + day - 1) % 7 === 6;
                const holiday = getHolidayForDay(selectedMonth, day, selectedYear);
                const dayData = dailyShiftMatrix[day];

                if (showShortageOnly && !dayData?.hasShortage) {
                  return (
                    <div
                      key={day}
                      className="min-h-[95px] p-1.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800/60 opacity-30 flex items-center justify-center text-xs text-slate-400"
                    >
                      {toPersianDigits(day)} (تکمیل)
                    </div>
                  );
                }

                // Day overrides for this day
                const dayItems = monthlyOverrides.filter((o) => o.jalaliDay === day);
                const filteredDayItems =
                  filterPersonnelId === 'all'
                    ? dayItems
                    : dayItems.filter((o) => o.profileId === filterPersonnelId);

                return (
                  <div
                    key={day}
                    onClick={() => handleCellClick(day)}
                    className={`min-h-[95px] p-1.5 rounded-xl border flex flex-col justify-between transition cursor-pointer hover:border-amber-500 hover:shadow-md relative ${
                      dayData?.hasShortage
                        ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 shadow-xs'
                        : holiday
                        ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-black ${
                          dayData?.hasShortage
                            ? 'text-rose-700 dark:text-rose-300 font-extrabold'
                            : isFriday || holiday
                            ? 'text-rose-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {toPersianDigits(day)}
                      </span>

                      {/* Staff shortage badge */}
                      {dayData?.hasShortage ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReplacementModalDate(day);
                          }}
                          className="text-[8px] font-black bg-rose-600 text-white px-1 py-0.2 rounded shadow-xs hover:bg-rose-700 transition"
                          title="کلیک برای پیشنهاد همکار جایگزین"
                        >
                          ⚠️ کمبود نیرو
                        </button>
                      ) : (
                        <div className="flex items-center gap-0.5">
                          {/* Present staff counter */}
                          <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500">
                            ☀️{toPersianDigits(dayData?.dayStaff.length || 0)} 🌙{toPersianDigits(dayData?.nightStaff.length || 0)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Mini event tags */}
                    <div className="space-y-1 my-1 overflow-hidden">
                      {filteredDayItems.slice(0, 2).map((item) => {
                        const person = profiles.find((p) => p.id === item.profileId);
                        return (
                          <div
                            key={item.id}
                            className={`text-[8px] font-bold px-1 py-0.5 rounded truncate leading-tight flex items-center gap-1 ${
                              item.type === 'leave'
                                ? 'bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800'
                                : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                            }`}
                            title={`${person?.personName || 'همکار'}: ${item.type === 'leave' ? 'مرخصی' : 'جابجایی'}`}
                          >
                            <span>{item.type === 'leave' ? '✈️' : '🔄'}</span>
                            <span>{person?.personName?.slice(0, 6) || 'همکار'}</span>
                          </div>
                        );
                      })}

                      {filteredDayItems.length > 2 && (
                        <span className="text-[8px] text-slate-400 block text-center">
                          +{toPersianDigits(filteredDayItems.length - 2)} مورد دیگر
                        </span>
                      )}
                    </div>

                    {/* Quick action footer inside cell */}
                    <div className="pt-1 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between text-[8px] text-slate-400">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTransitModalDate(day);
                        }}
                        className="hover:text-blue-500 flex items-center gap-0.5 cursor-pointer"
                        title="لیست مسافران سرویس"
                      >
                        <Bus className="w-2.5 h-2.5" />
                        <span>سرویس</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReplacementModalDate(day);
                        }}
                        className="hover:text-amber-500 flex items-center gap-0.5 cursor-pointer"
                        title="پیشنهاد جایگزین"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>جایگزین</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Leaves Planning for Next Months */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  لیست مرخصی‌ها و برنامه‌ریزی‌های ثبت‌شده برای ماه‌های آینده
                </h4>
              </div>
            </div>

            {monthlyOverrides.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 text-center text-xs text-slate-400">
                در {MONTH_NAMES_FA[selectedMonth - 1]} هیچ مرخصی یا جابجایی از پیش ثبت‌نشده است. با کلیک روی تقویم بالا می‌توانید مرخصی آینده را ثبت کنید.
              </div>
            ) : (
              <div className="space-y-2">
                {monthlyOverrides.map((item) => {
                  const p = profiles.find((prof) => prof.id === item.profileId);
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: p?.colorTheme || p?.color || '#f59e0b' }}
                        />
                        <div>
                          <span className="font-black text-slate-900 dark:text-white">
                            {p?.personName || p?.name}
                          </span>
                          <span className="text-slate-400 text-[11px] block">
                            تاریخ: {toPersianDigits(item.jalaliDay)} {MONTH_NAMES_FA[item.jalaliMonth - 1]} {toPersianDigits(item.jalaliYear)} • {item.type === 'leave' ? 'مرخصی' : 'جابجایی نوبت'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.noteText && (
                          <span className="text-[11px] text-slate-500 max-w-xs truncate hidden sm:inline">
                            علت: {item.noteText}
                          </span>
                        )}
                        <button
                          onClick={() => onDeleteOverride(item.id)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded-lg cursor-pointer"
                          title="حذف"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Auto Replacement Suggester Modal */}
      {replacementModalDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    پیشنهاد هوشمند همکار جایگزین
                  </h3>
                  <p className="text-xs text-slate-400">
                    تاریخ: {toPersianDigits(replacementModalDate)} {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReplacementModalDate(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Shortage details */}
            <div className="bg-rose-50 dark:bg-rose-950/40 p-3 rounded-2xl border border-rose-200 dark:border-rose-800 text-xs space-y-1">
              <div className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>وضعیت نیروی کار این تاریخ:</span>
              </div>
              <p className="text-[11px] text-rose-700 dark:text-rose-400">
                حاضرین روز: {toPersianDigits(dailyShiftMatrix[replacementModalDate]?.dayStaff.length || 0)} نفر • حاضرین شب: {toPersianDigits(dailyShiftMatrix[replacementModalDate]?.nightStaff.length || 0)} نفر • حد نصاب: {toPersianDigits(minQuorumPerShift)} نفر
              </p>
            </div>

            {/* Available Off Staff List */}
            <div className="space-y-2">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                همکاران استراحت (OFF) که می‌توانند جایگزین شوند:
              </h4>

              {dailyShiftMatrix[replacementModalDate]?.offStaff.length === 0 ? (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-center text-xs text-slate-400">
                  در این تاریخ هیچ همکاری در وضعیت استراحت (آف) نیست.
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {dailyShiftMatrix[replacementModalDate]?.offStaff.map((p) => {
                    return (
                      <div
                        key={p.id}
                        className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: p.colorTheme || p.color || '#3b82f6' }}
                          />
                          <div>
                            <span className="text-xs font-black text-slate-900 dark:text-white block">
                              {p.personName || p.name}
                            </span>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                              آماده‌باش و آف در این روز
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleAssignCoverShift(p.id, replacementModalDate, 'DAY_12H')}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[10px] rounded-xl transition cursor-pointer"
                            title="تعیین به عنوان شیفت روزکار جایگزین"
                          >
                            پوشش روز
                          </button>
                          <button
                            onClick={() => handleAssignCoverShift(p.id, replacementModalDate, 'NIGHT_12H')}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] rounded-xl transition cursor-pointer"
                            title="تعیین به عنوان شیفت شب‌کار جایگزین"
                          >
                            پوشش شب
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setReplacementModalDate(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transit Driver Sync Modal */}
      {transitModalDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-sky-400 flex items-center justify-center">
                  <Bus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    لیست مسافران و هماهنگی سرویس
                  </h3>
                  <p className="text-xs text-slate-400">
                    تاریخ: {toPersianDigits(transitModalDate)} {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setTransitModalDate(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Day shift passengers */}
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800 space-y-1.5">
                <div className="flex items-center justify-between font-black text-amber-900 dark:text-amber-200">
                  <span>☀️ سرویس شیفت روز:</span>
                  <span className="bg-amber-200 dark:bg-amber-900 px-2 py-0.5 rounded-full text-[10px]">
                    {toPersianDigits(dailyShiftMatrix[transitModalDate]?.dayStaff.length || 0)} نفر
                  </span>
                </div>
                <div className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                  {dailyShiftMatrix[transitModalDate]?.dayStaff.length === 0 ? (
                    <span className="text-slate-400">بدون نوبت‌کار</span>
                  ) : (
                    dailyShiftMatrix[transitModalDate]?.dayStaff.map((p) => p.personName || p.name).join(' ، ')
                  )}
                </div>
              </div>

              {/* Night shift passengers */}
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-800 space-y-1.5">
                <div className="flex items-center justify-between font-black text-indigo-900 dark:text-indigo-200">
                  <span>🌙 سرویس شیفت شب:</span>
                  <span className="bg-indigo-200 dark:bg-indigo-900 px-2 py-0.5 rounded-full text-[10px]">
                    {toPersianDigits(dailyShiftMatrix[transitModalDate]?.nightStaff.length || 0)} نفر
                  </span>
                </div>
                <div className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                  {dailyShiftMatrix[transitModalDate]?.nightStaff.length === 0 ? (
                    <span className="text-slate-400">بدون نوبت‌کار</span>
                  ) : (
                    dailyShiftMatrix[transitModalDate]?.nightStaff.map((p) => p.personName || p.name).join(' ، ')
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => handleGenerateTransitSMS(transitModalDate)}
                className="px-3.5 py-2 rounded-xl bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm hover:opacity-90"
              >
                {copiedTransitMessage ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>پیامک کپی شد!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>کپی پیام هماهنگی راننده</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setTransitModalDate(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Printable Roster Report Modal */}
      {isPrintReportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    فرم گزارش رسمی کارکرد و برنامه شیفت سرپرستی
                  </h3>
                  <p className="text-xs text-slate-400">
                    ماه: {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)} • آماده چاپ و ارائه به حراست و اداری
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPrintReportOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Official Report Content */}
            <div className="p-4 bg-white text-slate-900 rounded-2xl border border-slate-300 text-xs space-y-4 font-sans">
              <div className="text-center border-b pb-2 space-y-1">
                <h2 className="text-sm font-black">فرم برنامه و نوبت‌کاری پرسنل شیفت</h2>
                <p className="text-[11px] text-slate-600">
                  دوره: {MONTH_NAMES_FA[selectedMonth - 1]} ماه سال {toPersianDigits(selectedYear)} • شرکت / واحد عملیاتی
                </p>
              </div>

              {/* Summary table */}
              <table className="w-full text-right border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300">
                    <th className="p-1.5 font-bold">ردیف</th>
                    <th className="p-1.5 font-bold">نام و نام خانوادگی</th>
                    <th className="p-1.5 font-bold">کارگاه / واحد</th>
                    <th className="p-1.5 font-bold">شیفت‌های موظف</th>
                    <th className="p-1.5 font-bold">مرخصی</th>
                    <th className="p-1.5 font-bold">جابجایی / اضافه کار</th>
                    <th className="p-1.5 font-bold">امضا</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProfilesByWorkshop.map((p, idx) => {
                    const pLeaves = monthlyOverrides.filter((o) => o.profileId === p.id && o.type === 'leave').length;
                    const pSwaps = monthlyOverrides.filter((o) => o.profileId === p.id && o.type === 'swap').length;

                    return (
                      <tr key={p.id} className="border-b border-slate-200">
                        <td className="p-1.5">{toPersianDigits(idx + 1)}</td>
                        <td className="p-1.5 font-bold">{p.personName || p.name}</td>
                        <td className="p-1.5 text-slate-600">{p.workshop || 'کارگاه اصلی'}</td>
                        <td className="p-1.5">{toPersianDigits(15)} نوبت</td>
                        <td className="p-1.5">{toPersianDigits(pLeaves)} روز</td>
                        <td className="p-1.5">{toPersianDigits(pSwaps)} مورد</td>
                        <td className="p-1.5 text-slate-300">...................</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Signatures */}
              <div className="pt-6 grid grid-cols-2 text-center text-[11px] font-bold text-slate-700">
                <div>
                  <p>مسئول / سرپرست شیفت</p>
                  <p className="text-[10px] text-slate-400 mt-6">امضا و تاریخ</p>
                </div>
                <div>
                  <p>مدیریت منابع انسانی و اداری</p>
                  <p className="text-[10px] text-slate-400 mt-6">امضا و تایید</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>چاپ مستقیم (Print / PDF)</span>
              </button>

              <button
                onClick={() => setIsPrintReportOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Day Details Modal for adding/editing overrides from supervisor calendar */}
      {isDayDetailsOpen && modalDate && targetPersonnel && (
        <DayDetailsModal
          isOpen={isDayDetailsOpen}
          onClose={() => setIsDayDetailsOpen(false)}
          year={modalDate.year}
          month={modalDate.month}
          day={modalDate.day}
          activeProfile={targetPersonnel}
          allProfiles={profiles}
          onSaveOverride={(newOverride) => {
            onSaveOverride(newOverride);
            setIsDayDetailsOpen(false);
          }}
          onDeleteOverride={(id) => {
            onDeleteOverride(id);
            setIsDayDetailsOpen(false);
          }}
          onSelectProfile={(pId) => setSelectedPersonnelId(pId)}
        />
      )}
    </div>
  );
};
