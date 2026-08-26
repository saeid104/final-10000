import React, { useState } from 'react';
import {
  Users,
  Settings2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Coffee,
  CheckCircle2,
  Download,
  Share2,
  Clock,
  ArrowRightLeft,
  Info,
  Sparkles,
  Printer,
  UserCheck,
  ShieldAlert,
  FileSpreadsheet,
  PhoneCall,
  UserX,
  TrendingUp,
} from 'lucide-react';
import { GroupRosterConfig, GroupShiftKind, ShiftGroup, Shift } from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  toPersianDigits,
  formatJalaliReadable,
} from '../utils/jalali';
import {
  getGroupShiftForDate,
  getShiftKindMeta,
  calculateMonthStatsForGroup,
  generatePersonalShiftsFromGroup,
  PRESET_PATTERNS,
} from '../utils/rosterCalculator';
import { RosterConfigModal } from './RosterConfigModal';

interface RosterTabProps {
  config: GroupRosterConfig;
  onUpdateConfig: (newConfig: GroupRosterConfig) => void;
  onImportShiftsToPersonal: (
    newShifts: Omit<Shift, 'id' | 'createdAt' | 'updatedAt'>[],
    groupName: string
  ) => void;
  myGroupId?: string;
  onSetMyGroupId: (groupId: string) => void;
}

export const RosterTab: React.FC<RosterTabProps> = ({
  config,
  onUpdateConfig,
  onImportShiftsToPersonal,
  myGroupId = 'group-a',
  onSetMyGroupId,
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);
  const [selectedDay, setSelectedDay] = useState(today.day);
  const [activeSubTab, setActiveSubTab] = useState<'matrix' | 'supervisor'>('matrix');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [overrideModal, setOverrideModal] = useState<{
    isOpen: boolean;
    groupId: string;
    day: number;
  }>({ isOpen: false, groupId: '', day: 1 });
  const [showImportConfirm, setShowImportConfirm] = useState(false);

  // Month navigation
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentYear((y) => y - 1);
      setCurrentMonth(12);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentYear((y) => y + 1);
      setCurrentMonth(1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleGoToToday = () => {
    setCurrentYear(today.year);
    setCurrentMonth(today.month);
    setSelectedDay(today.day);
  };

  const daysInMonth = getDaysInJalaliMonth(currentYear, currentMonth);

  // Filtered groups
  const displayedGroups =
    selectedGroupFilter === 'all'
      ? config.groups
      : config.groups.filter((g) => g.id === selectedGroupFilter);

  // Active myGroup
  const myGroup =
    config.groups.find((g) => g.id === myGroupId) || config.groups[0] || {
      id: 'default',
      name: 'گروه من',
      color: '#0284c7',
      members: ['همکار ۱'],
      patternOffset: 0,
    };

  // Daily status for selected day
  const selectedDayInfo = (() => {
    const dayDate = { year: currentYear, month: currentMonth, day: selectedDay };
    const dayGroups = config.groups.filter(
      (g) => getGroupShiftForDate(config, g, dayDate) === 'DAY_12H'
    );
    const nightGroups = config.groups.filter(
      (g) => getGroupShiftForDate(config, g, dayDate) === 'NIGHT_12H'
    );
    const offGroups = config.groups.filter(
      (g) => getGroupShiftForDate(config, g, dayDate) === 'OFF'
    );
    const weekdayIdx = getWeekdayIndex(dayDate);

    return {
      date: dayDate,
      weekday: WEEKDAY_NAMES_FA[weekdayIdx],
      dayGroups,
      nightGroups,
      offGroups,
    };
  })();

  // Handle shift override for a day (e.g. Leave, Swap)
  const handleSetOverride = (
    groupId: string,
    day: number,
    newKind: GroupShiftKind
  ) => {
    const key = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}_${groupId}`;
    const newOverrides = { ...config.overrides, [key]: newKind };
    onUpdateConfig({ ...config, overrides: newOverrides });
    setOverrideModal({ isOpen: false, groupId: '', day: 1 });
  };

  // Import to personal shifts
  const handleExecuteImport = () => {
    const targetGroup =
      config.groups.find((g) => g.id === myGroupId) || config.groups[0];
    const generated = generatePersonalShiftsFromGroup(
      config,
      targetGroup,
      currentYear,
      currentMonth
    );
    onImportShiftsToPersonal(generated, targetGroup.name);
    setShowImportConfirm(false);
  };

  return (
    <div className="space-y-4 pb-24 text-right animate-in fade-in duration-200">
      {/* Top Header & Overview Banner */}
      <div className="bg-gradient-to-l from-blue-950 via-slate-900 to-blue-900 text-white rounded-3xl p-5 shadow-md border border-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-800/80 border border-blue-600/50 flex items-center justify-center text-sky-300">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white">
                  برنامه هوشمند نوبت‌کاری گروهی و پرسنلی
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-bold border border-sky-400/30">
                  {toPersianDigits(config.groups.length)} گروه
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                مدیریت نامحدود گروه‌ها و پرسنل، ساعات نوبت‌ها، و داشبورد ویژه سرپرست شیفت
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <button
              onClick={() => setIsConfigModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/10 transition-colors cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-sky-300" />
              <span>پیکربندی گروه‌ها و ساعات</span>
            </button>

            <button
              onClick={() => setShowImportConfirm(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>انتقال به تقویم من</span>
            </button>
          </div>
        </div>

        {/* My Group Selector Chip */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-300 font-medium">گروه کاری من:</span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {config.groups.map((grp) => (
                <button
                  key={grp.id}
                  onClick={() => onSetMyGroupId(grp.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    myGroupId === grp.id
                      ? 'bg-white text-blue-950 shadow-sm ring-2 ring-sky-400'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: grp.color }}
                  />
                  <span>{grp.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sub-view switcher */}
          <div className="flex items-center gap-1 bg-black/30 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setActiveSubTab('matrix')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                activeSubTab === 'matrix'
                  ? 'bg-sky-500 text-slate-950 font-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              جدول ماتریسی کل ماه
            </button>
            <button
              onClick={() => setActiveSubTab('supervisor')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                activeSubTab === 'supervisor'
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>داشبورد سرپرست شیفت</span>
            </button>
          </div>
        </div>
      </div>

      {/* View 1: SUPERVISOR DASHBOARD */}
      {activeSubTab === 'supervisor' && (
        <div className="space-y-4">
          {/* Daily Shift Inspector for Supervisor */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    وضعیت شیفت و پرسنل حاضر در {selectedDayInfo.weekday} {toPersianDigits(selectedDay)} {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                  </h3>
                  <p className="text-xs text-slate-400">
                    گزارش فوری برای سرپرست: مشاهده افراد حاضر در روزکار، شب‌کار و پرسنل آف
                  </p>
                </div>
              </div>

              {/* Day selector slider */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 max-w-full">
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const d = idx + 1;
                  const isSel = d === selectedDay;
                  return (
                    <button
                      key={d}
                      onClick={() => setSelectedDay(d)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition shrink-0 ${
                        isSel
                          ? 'bg-blue-900 text-white font-black shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {toPersianDigits(d)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3 Status Columns (Day, Night, Off) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Day Shift Personnel */}
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-amber-600" />
                    <span>شیفت روزکار ({config.dayShiftStart} الی {config.dayShiftEnd})</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 text-[10px] font-bold">
                    حاضر در کارگاه
                  </span>
                </div>

                {selectedDayInfo.dayGroups.length > 0 ? (
                  <div className="space-y-2">
                    {selectedDayInfo.dayGroups.map((grp) => (
                      <div key={grp.id} className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-amber-200 dark:border-amber-800/80 shadow-2xs space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-black">
                          <span className="flex items-center gap-1.5" style={{ color: grp.color }}>
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: grp.color }} />
                            <span>{grp.name}</span>
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {toPersianDigits(grp.members.length)} نفر
                          </span>
                        </div>

                        <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-700/60">
                          {grp.members.map((m, mIdx) => (
                            <div key={mIdx} className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200">
                              <span className="font-bold">• {m}</span>
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">حاضر در شیفت</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-4">گروهی در این نوبت ثبت نشده است.</p>
                )}
              </div>

              {/* Night Shift Personnel */}
              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                    <Moon className="w-4 h-4 text-indigo-600" />
                    <span>شیفت شب‌کار ({config.nightShiftStart} الی {config.nightShiftEnd})</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-200 dark:bg-indigo-900 text-indigo-900 dark:text-indigo-200 text-[10px] font-bold">
                    نوبت شب
                  </span>
                </div>

                {selectedDayInfo.nightGroups.length > 0 ? (
                  <div className="space-y-2">
                    {selectedDayInfo.nightGroups.map((grp) => (
                      <div key={grp.id} className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-indigo-200 dark:border-indigo-800/80 shadow-2xs space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-black">
                          <span className="flex items-center gap-1.5" style={{ color: grp.color }}>
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: grp.color }} />
                            <span>{grp.name}</span>
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {toPersianDigits(grp.members.length)} نفر
                          </span>
                        </div>

                        <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-700/60">
                          {grp.members.map((m, mIdx) => (
                            <div key={mIdx} className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200">
                              <span className="font-bold">• {m}</span>
                              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">آماده شیفت شب</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-4">گروهی در این نوبت ثبت نشده است.</p>
                )}
              </div>

              {/* Off Groups */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-300 flex items-center gap-1.5">
                    <Coffee className="w-4 h-4 text-cyan-600" />
                    <span>گروه‌های در حال استراحت (آف)</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                    تعطیل
                  </span>
                </div>

                <div className="space-y-2">
                  {selectedDayInfo.offGroups.map((grp) => (
                    <div key={grp.id} className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1.5" style={{ color: grp.color }}>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: grp.color }} />
                          <span>{grp.name}</span>
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {toPersianDigits(grp.members.length)} نفر
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {grp.members.join('، ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Monthly Supervisor Attendance Summary */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-900 dark:text-sky-400" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  گزارش تجمعی کارکرد و شیفت‌های ماه {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                </h3>
              </div>

              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>چاپ / PDF گزارش ماهیانه</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
                    <th className="p-3 font-black">نام گروه</th>
                    <th className="p-3 font-black">تعداد اعضا</th>
                    <th className="p-3 font-black text-amber-600">روزهای روزکار</th>
                    <th className="p-3 font-black text-indigo-600">روزهای شب‌کار</th>
                    <th className="p-3 font-black text-cyan-600">روزهای استراحت (آف)</th>
                    <th className="p-3 font-black text-blue-600">مجموع ساعت کار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {config.groups.map((grp) => {
                    const stats = calculateMonthStatsForGroup(
                      config,
                      grp,
                      currentYear,
                      currentMonth
                    );
                    return (
                      <tr key={grp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-3 font-bold flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: grp.color }} />
                          <span>{grp.name}</span>
                        </td>
                        <td className="p-3 font-mono">{toPersianDigits(grp.members.length)} نفر</td>
                        <td className="p-3 font-mono text-amber-600 font-bold">{toPersianDigits(stats.totalDayShifts)} روز</td>
                        <td className="p-3 font-mono text-indigo-600 font-bold">{toPersianDigits(stats.totalNightShifts)} شب</td>
                        <td className="p-3 font-mono text-cyan-600 font-bold">{toPersianDigits(stats.totalOffDays)} روز</td>
                        <td className="p-3 font-mono text-blue-600 font-black">{toPersianDigits(stats.totalHours)} ساعت</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View 2: MATRIX SCHEDULE TABLE */}
      {activeSubTab === 'matrix' && (
        <div className="space-y-4">
          {/* Month Navigation & Filters Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleNextMonth}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors"
                  title="ماه بعد"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white px-2">
                  {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                </h3>
                <button
                  onClick={handlePrevMonth}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors"
                  title="ماه قبل"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={handleGoToToday}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                امروز ({toPersianDigits(today.day)})
              </button>
            </div>

            {/* Legend / Shift Types Indicator */}
            <div className="flex items-center flex-wrap gap-2 text-[11px]">
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-800">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>روزکار ({config.dayShiftStart}-{config.dayShiftEnd})</span>
              </div>

              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 font-bold border border-indigo-300 dark:border-indigo-800">
                <Moon className="w-3.5 h-3.5 text-indigo-500" />
                <span>شب‌کار ({config.nightShiftStart}-{config.nightShiftEnd})</span>
              </div>

              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold border border-slate-200 dark:border-slate-700">
                <Coffee className="w-3.5 h-3.5 text-slate-400" />
                <span>استراحت (Off)</span>
              </div>
            </div>
          </div>

          {/* Matrix Schedule Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm overflow-hidden space-y-3">
            <div className="overflow-x-auto pb-2">
              <table className="w-full text-center border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs">
                    <th className="p-2 text-right font-black text-slate-900 dark:text-white sticky right-0 bg-white dark:bg-slate-900 z-10 w-28">
                      گروه نوبت‌کاری
                    </th>
                    {Array.from({ length: daysInMonth }).map((_, idx) => {
                      const day = idx + 1;
                      const isToday =
                        today.year === currentYear &&
                        today.month === currentMonth &&
                        today.day === day;
                      const weekdayIdx = getWeekdayIndex({
                        year: currentYear,
                        month: currentMonth,
                        day,
                      });
                      const isFriday = weekdayIdx === 6;

                      return (
                        <th
                          key={day}
                          className={`p-1.5 font-bold min-w-[32px] ${
                            isToday
                              ? 'bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 rounded-t-lg'
                              : isFriday
                              ? 'text-rose-500'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <div className="text-[10px] font-normal">
                            {WEEKDAY_SHORT_FA[weekdayIdx]}
                          </div>
                          <div className="font-mono text-xs font-black">
                            {toPersianDigits(day)}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {displayedGroups.map((group) => {
                    const isMyGrp = group.id === myGroupId;
                    return (
                      <tr
                        key={group.id}
                        className={isMyGrp ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''}
                      >
                        <td className="p-2 text-right font-black sticky right-0 bg-white dark:bg-slate-900 z-10">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: group.color }}
                            />
                            <span className="truncate">{group.name}</span>
                          </div>
                        </td>

                        {Array.from({ length: daysInMonth }).map((_, idx) => {
                          const day = idx + 1;
                          const targetDate = {
                            year: currentYear,
                            month: currentMonth,
                            day,
                          };
                          const kind = getGroupShiftForDate(config, group, targetDate);
                          const meta = getShiftKindMeta(kind, config);
                          const isToday =
                            today.year === currentYear &&
                            today.month === currentMonth &&
                            today.day === day;

                          return (
                            <td
                              key={day}
                              className={`p-1 ${
                                isToday ? 'bg-blue-50 dark:bg-blue-950/50' : ''
                              }`}
                            >
                              <button
                                onClick={() =>
                                  setOverrideModal({
                                    isOpen: true,
                                    groupId: group.id,
                                    day,
                                  })
                                }
                                className={`w-7 h-7 mx-auto rounded-lg flex items-center justify-center font-black text-[11px] transition cursor-pointer hover:scale-110 ${meta.badgeBg} ${meta.badgeText} ${meta.borderColor} border`}
                                title={`${group.name} - ${meta.label} (${toPersianDigits(day)} ${MONTH_NAMES_FA[currentMonth - 1]})`}
                              >
                                {meta.shortLabel}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Roster Config Modal */}
      {isConfigModalOpen && (
        <RosterConfigModal
          isOpen={isConfigModalOpen}
          onClose={() => setIsConfigModalOpen(false)}
          config={config}
          onSave={(newCfg) => {
            onUpdateConfig(newCfg);
            setIsConfigModalOpen(false);
          }}
        />
      )}

      {/* Override / Shift Change Modal for Single Cell */}
      {overrideModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                تغییر وضعیت شیفت روز {toPersianDigits(overrideModal.day)} {MONTH_NAMES_FA[currentMonth - 1]}
              </h3>
              <button
                onClick={() => setOverrideModal({ isOpen: false, groupId: '', day: 1 })}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              می‌توانید برای این روز خاص، وضعیت نوبت گروه را تغییر دهید:
            </p>

            <div className="grid grid-cols-3 gap-2 text-xs font-bold">
              <button
                onClick={() => handleSetOverride(overrideModal.groupId, overrideModal.day, 'DAY_12H')}
                className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 flex items-center justify-center gap-1.5"
              >
                <Sun className="w-4 h-4 text-amber-500" />
                <span>روزکار</span>
              </button>

              <button
                onClick={() => handleSetOverride(overrideModal.groupId, overrideModal.day, 'NIGHT_12H')}
                className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-300 flex items-center justify-center gap-1.5"
              >
                <Moon className="w-4 h-4 text-indigo-500" />
                <span>شب‌کار</span>
              </button>

              <button
                onClick={() => handleSetOverride(overrideModal.groupId, overrideModal.day, 'OFF')}
                className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 flex items-center justify-center gap-1.5"
              >
                <Coffee className="w-4 h-4 text-slate-500" />
                <span>استراحت</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import to Personal Confirm Modal */}
      {showImportConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-blue-900 dark:text-sky-400">
              <Sparkles className="w-6 h-6" />
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                انتقال شیفت‌های «{myGroup.name}» به تقویم شخصی
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              با تایید شما، تمام شیفت‌های ماه {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)} مربوط به <strong>{myGroup.name}</strong> به‌طور خودکار در تقویم شخصی و آلارم‌های شما قرار خواهد گرفت.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setShowImportConfirm(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold"
              >
                انصراف
              </button>
              <button
                onClick={handleExecuteImport}
                className="px-5 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-800"
              >
                تایید و انتقال به تقویم من
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
