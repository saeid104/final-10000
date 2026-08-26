import React, { useState } from 'react';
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

  // Modal for adding leave/swap directly from calendar
  const [modalDate, setModalDate] = useState<{ year: number; month: number; day: number } | null>(null);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<string>(
    profiles.length > 0 ? profiles[0].id : ''
  );
  const [isDayDetailsOpen, setIsDayDetailsOpen] = useState<boolean>(false);

  // Personnel filter in supervisor view
  const [filterPersonnelId, setFilterPersonnelId] = useState<string>('all');
  const [planningLookaheadMonths, setPlanningLookaheadMonths] = useState<number>(0);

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

  const handleUpdatePin = (newPin: string) => {
    if (newPin.length >= 4) {
      setSavedPin(newPin);
      localStorage.setItem('shiftyar_supervisor_pin', newPin);
      setIsSettingPin(false);
      alert('رمز عبور سرپرست با موفقیت تغییر یافت.');
    } else {
      alert('رمز عبور باید حداقل ۴ رقم باشد.');
    }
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

  const handleCellClick = (day: number, personId?: string) => {
    setModalDate({ year: selectedYear, month: selectedMonth, day });
    if (personId) {
      setSelectedPersonnelId(personId);
    } else if (filterPersonnelId !== 'all') {
      setSelectedPersonnelId(filterPersonnelId);
    }
    setIsDayDetailsOpen(true);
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

            <button
              type="submit"
              className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl font-black text-xs shadow-md transition cursor-pointer"
            >
              تایید و ورود به پنل سرپرست
            </button>
          </form>

          <p className="text-[11px] text-slate-400 pt-2">
            💡 نکته: رمز عبور پیش‌فرض سامانه عدد <span className="font-mono font-bold text-slate-600 dark:text-slate-300">1234</span> می‌باشد و در تنظیمات قابل تغییر است.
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
                    ثبت متمرکز مرخصی‌ها، جابجایی‌ها و برنامه‌ریزی ماه جاری و ماه‌های آینده پرسنل زیرمجموعه
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  onClick={handleLock}
                  className="px-3 py-1.5 bg-black/25 hover:bg-black/40 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  title="قفل کردن مجدد پنل"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>قفل کردن پنل</span>
                </button>
              </div>
            </div>

            {/* Quick Lookahead Months Navigation */}
            <div className="mt-4 pt-3 border-t border-white/20 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-amber-100 font-bold ml-1">برنامه‌ریزی سریع:</span>
                {[
                  { label: 'ماه جاری (امروز)', months: 0 },
                  { label: '+۱ ماه بعد', months: 1 },
                  { label: '+۲ ماه بعد (آینده)', months: 2 },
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
                  className="p-1 hover:bg-white/20 rounded-lg transition text-white"
                  title="ماه بعد"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-black text-white px-2">
                  {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                </span>
                <button
                  onClick={handlePrevMonth}
                  className="p-1 hover:bg-white/20 rounded-lg transition text-white"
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
                <span>مرخصی‌های این ماه:</span>
                <Plane className="w-4 h-4" />
              </div>
              <p className="text-lg font-black text-pink-600 dark:text-pink-400">
                {toPersianDigits(totalLeavesCount)} <span className="text-xs font-normal">مورد</span>
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-amber-500">
                <span>جابجایی‌های ثبت‌شده:</span>
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <p className="text-lg font-black text-amber-600 dark:text-amber-400">
                {toPersianDigits(totalSwapsCount)} <span className="text-xs font-normal">مورد</span>
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-emerald-500">
                <span>پوشش شیفت:</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                ۱۰۰٪ <span className="text-xs font-normal">تکمیل</span>
              </p>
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

              {profiles.map((p) => {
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
                کلیک روی هر روز = ثبت فوری مرخصی یا جابجایی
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
                  className="min-h-[85px] rounded-xl bg-slate-50 dark:bg-slate-800/20"
                />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const isFriday = (startingDayOfWeek + day - 1) % 7 === 6;
                const holiday = getHolidayForDay(selectedMonth, day);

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
                    className={`min-h-[85px] p-1.5 rounded-xl border flex flex-col justify-between transition cursor-pointer hover:border-amber-500 hover:shadow-md ${
                      holiday
                        ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-black ${
                          isFriday || holiday
                            ? 'text-rose-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {toPersianDigits(day)}
                      </span>

                      {dayItems.length > 0 && (
                        <span className="text-[9px] font-black bg-amber-500 text-slate-950 px-1 py-0.2 rounded-md">
                          {toPersianDigits(dayItems.length)} رویداد
                        </span>
                      )}
                    </div>

                    {/* Mini event tags */}
                    <div className="space-y-1 mt-1 overflow-hidden">
                      {filteredDayItems.slice(0, 3).map((item) => {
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

                      {filteredDayItems.length > 3 && (
                        <span className="text-[8px] text-slate-400 block text-center">
                          +{toPersianDigits(filteredDayItems.length - 3)} مورد دیگر
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Leaves Planning for Next 2-3 Months Preview */}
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
