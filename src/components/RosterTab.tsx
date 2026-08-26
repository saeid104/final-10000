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
    config.groups.find((g) => g.id === myGroupId) || config.groups[0];

  // Daily status for selected day
  const selectedDayInfo = (() => {
    const dayDate = { year: currentYear, month: currentMonth, day: selectedDay };
    const dayGroup = config.groups.find(
      (g) => getGroupShiftForDate(config, g, dayDate) === 'DAY_12H'
    );
    const nightGroup = config.groups.find(
      (g) => getGroupShiftForDate(config, g, dayDate) === 'NIGHT_12H'
    );
    const offGroups = config.groups.filter(
      (g) => getGroupShiftForDate(config, g, dayDate) === 'OFF'
    );
    const weekdayIdx = getWeekdayIndex(dayDate);

    return {
      date: dayDate,
      weekday: WEEKDAY_NAMES_FA[weekdayIdx],
      dayGroup,
      nightGroup,
      offGroups,
    };
  })();

  // Handle shift override for a day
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
    <div className="space-y-4 pb-24 text-right">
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
                  برنامه ماهانه نوبت‌کاری ۴ گروهی ۱۲ ساعته
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-bold border border-sky-400/30">
                  ۲۴/۷
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                جدول ماتریسی ۴ گروه (الف، ب، ج، د) با شیفت‌های ۱۲ ساعته روز، شب و استراحت
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={() => setIsConfigModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/10 transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5 text-sky-300" />
              <span>تنظیم الگو و اعضا</span>
            </button>

            <button
              onClick={() => setShowImportConfirm(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black rounded-xl shadow-md transition-all active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>انتقال به تقویم شخصی من</span>
            </button>
          </div>
        </div>

        {/* My Group Selector Chip */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-300 font-medium">گروه کاری من:</span>
            <div className="flex items-center gap-1.5">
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
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: grp.color }}
                  />
                  <span>{grp.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-sky-200">
            الگو: {PRESET_PATTERNS[config.patternId]?.name || '۲ روز / ۲ شب / ۴ استراحت'}
          </div>
        </div>
      </div>

      {/* Month Navigation & Filters Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Navigation buttons */}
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
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors"
          >
            امروز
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

      {/* Roster Monthly Matrix Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-900 dark:text-sky-400" />
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              جدول ماتریسی شیفت‌های ماه {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            برای مشاهده جزئیات یا تغییر شیفت روی هر خانه کلیک کنید
          </span>
        </div>

        {/* Scrollable Matrix */}
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse min-w-[760px]">
            {/* Table Header: Days of month */}
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                <th className="p-3 sticky right-0 z-20 bg-slate-50 dark:bg-slate-800 min-w-[140px] text-right font-bold border-l border-slate-200 dark:border-slate-700">
                  گروه و اعضا
                </th>
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dayNum = i + 1;
                  const dayDate = { year: currentYear, month: currentMonth, day: dayNum };
                  const weekdayIdx = getWeekdayIndex(dayDate);
                  const isFriday = weekdayIdx === 6;
                  const isToday =
                    currentYear === today.year &&
                    currentMonth === today.month &&
                    dayNum === today.day;
                  const isSelected = dayNum === selectedDay;

                  return (
                    <th
                      key={dayNum}
                      onClick={() => setSelectedDay(dayNum)}
                      className={`p-1.5 text-center min-w-[32px] cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-100 dark:bg-blue-950 text-blue-950 dark:text-sky-300 font-black'
                          : isToday
                          ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 font-bold'
                          : isFriday
                          ? 'text-rose-500 font-bold'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="text-[10px] text-slate-400">
                        {WEEKDAY_SHORT_FA[weekdayIdx]}
                      </div>
                      <div className="text-xs font-bold">
                        {toPersianDigits(dayNum)}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            {/* Table Body: 4 Groups */}
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {displayedGroups.map((group) => {
                const isMyGroup = group.id === myGroupId;

                return (
                  <tr
                    key={group.id}
                    className={`transition-colors ${
                      isMyGroup
                        ? 'bg-blue-50/30 dark:bg-blue-950/10'
                        : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    {/* Group info column */}
                    <td className="p-3 sticky right-0 z-10 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: group.color }}
                        />
                        <span className="font-bold text-slate-900 dark:text-white">
                          {group.name}
                        </span>
                        {isMyGroup && (
                          <span className="text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 font-bold px-1.5 py-0.5 rounded-md">
                            من
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 line-clamp-1">
                        {group.members.join('، ')}
                      </div>
                    </td>

                    {/* Day Cells */}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const dayNum = i + 1;
                      const dayDate = {
                        year: currentYear,
                        month: currentMonth,
                        day: dayNum,
                      };
                      const shiftKind = getGroupShiftForDate(
                        config,
                        group,
                        dayDate
                      );
                      const meta = getShiftKindMeta(shiftKind, config);
                      const isToday =
                        currentYear === today.year &&
                        currentMonth === today.month &&
                        dayNum === today.day;
                      const isSelected = dayNum === selectedDay;

                      return (
                        <td
                          key={dayNum}
                          onClick={() => {
                            setSelectedDay(dayNum);
                            setOverrideModal({
                              isOpen: true,
                              groupId: group.id,
                              day: dayNum,
                            });
                          }}
                          className={`p-1 text-center cursor-pointer transition-all border-l border-slate-50 dark:border-slate-800/50 ${
                            isSelected
                              ? 'ring-2 ring-blue-500/40 z-10'
                              : isToday
                              ? 'bg-sky-50/50 dark:bg-sky-950/20'
                              : ''
                          }`}
                          title={`${group.name} - روز ${dayNum}: ${meta.label}`}
                        >
                          <div
                            className={`w-full py-1.5 rounded-lg text-[10px] font-bold flex flex-col items-center justify-center transition-all ${
                              shiftKind === 'DAY_12H'
                                ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 shadow-xs'
                                : shiftKind === 'NIGHT_12H'
                                ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-900 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700 shadow-xs'
                                : 'bg-slate-100/70 dark:bg-slate-800/50 text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            <span>{meta.shortLabel}</span>
                          </div>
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

      {/* Selected Day Inspector Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-900 dark:text-sky-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              وضعیت شیفت‌های نوبت‌کاری در {selectedDayInfo.weekday} {toPersianDigits(selectedDay)} {MONTH_NAMES_FA[currentMonth - 1]}
            </h3>
          </div>
          <span className="text-xs text-sky-600 dark:text-sky-400 font-semibold bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 rounded-xl">
            پوشش ۲۴ ساعته
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {/* Day Shift Group */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>شیفت روزکار (۱۲ ساعته)</span>
              </span>
              <span className="text-[10px] text-amber-700 dark:text-amber-300 font-mono">
                {config.dayShiftStart} تا {config.dayShiftEnd}
              </span>
            </div>
            {selectedDayInfo.dayGroup ? (
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  {selectedDayInfo.dayGroup.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  اعضا: {selectedDayInfo.dayGroup.members.join('، ')}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">بدون شیفت روز</p>
            )}
          </div>

          {/* Night Shift Group */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1">
                <Moon className="w-3.5 h-3.5 text-indigo-500" />
                <span>شیفت شب‌کار (۱۲ ساعته)</span>
              </span>
              <span className="text-[10px] text-indigo-700 dark:text-indigo-300 font-mono">
                {config.nightShiftStart} تا {config.nightShiftEnd}
              </span>
            </div>
            {selectedDayInfo.nightGroup ? (
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  {selectedDayInfo.nightGroup.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  اعضا: {selectedDayInfo.nightGroup.members.join('، ')}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">بدون شیفت شب</p>
            )}
          </div>

          {/* Off Groups */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Coffee className="w-3.5 h-3.5 text-slate-400" />
                <span>در حال استراحت (Off)</span>
              </span>
              <span className="text-[10px] text-slate-400">۲ گروه</span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {selectedDayInfo.offGroups.map((g) => g.name).join(' و ')}
              </p>
              <p className="text-[11px] text-slate-400">
                استراحت و بازیابی شیفت
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Statistics & Hours Summary Per Group */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-900 dark:text-sky-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              کارنامه و آمار کارکرد ماهانه گروه‌ها در {MONTH_NAMES_FA[currentMonth - 1]}
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            مبنای هر شیفت: ۱۲ ساعت کار
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {config.groups.map((group) => {
            const stats = calculateMonthStatsForGroup(
              config,
              group,
              currentYear,
              currentMonth
            );
            const isMyGroup = group.id === myGroupId;

            return (
              <div
                key={group.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isMyGroup
                    ? 'border-blue-900 dark:border-sky-500 bg-blue-50/40 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: group.color }}
                    />
                    <span className="font-bold text-xs text-slate-900 dark:text-white">
                      {group.name}
                    </span>
                  </div>
                  {isMyGroup && (
                    <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 bg-sky-100 dark:bg-sky-950 px-2 py-0.5 rounded-md">
                      گروه من
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span className="text-[11px]">مجموع ساعت کاری:</span>
                    <span className="font-black text-slate-900 dark:text-white text-sm">
                      {toPersianDigits(stats.totalHours)} ساعت
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-200 dark:border-slate-700/60 text-center">
                    <div className="p-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300">
                      <span className="text-[10px] block text-slate-400">روز</span>
                      <span className="font-bold text-xs">
                        {toPersianDigits(stats.totalDayShifts)}
                      </span>
                    </div>

                    <div className="p-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300">
                      <span className="text-[10px] block text-slate-400">شب</span>
                      <span className="font-bold text-xs">
                        {toPersianDigits(stats.totalNightShifts)}
                      </span>
                    </div>

                    <div className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      <span className="text-[10px] block text-slate-400">آف</span>
                      <span className="font-bold text-xs">
                        {toPersianDigits(stats.totalOffDays)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shift Override Modal (Clicking a cell) */}
      {overrideModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-right animate-in zoom-in-95">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
              تغییر وضعیت یا جابجایی شیفت
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              تعیین شیفت روز {toPersianDigits(overrideModal.day)} {MONTH_NAMES_FA[currentMonth - 1]} برای{' '}
              {config.groups.find((g) => g.id === overrideModal.groupId)?.name}
            </p>

            <div className="space-y-2 mb-5">
              <button
                onClick={() =>
                  handleSetOverride(
                    overrideModal.groupId,
                    overrideModal.day,
                    'DAY_12H'
                  )
                }
                className="w-full flex items-center justify-between p-3 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs font-bold transition-all hover:scale-[1.01]"
              >
                <div className="flex items-center gap-2">
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>شیفت روزکار ۱۲ ساعته ({config.dayShiftStart} تا {config.dayShiftEnd})</span>
                </div>
              </button>

              <button
                onClick={() =>
                  handleSetOverride(
                    overrideModal.groupId,
                    overrideModal.day,
                    'NIGHT_12H'
                  )
                }
                className="w-full flex items-center justify-between p-3 rounded-xl border border-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 text-xs font-bold transition-all hover:scale-[1.01]"
              >
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 text-indigo-500" />
                  <span>شیفت شب‌کار ۱۲ ساعته ({config.nightShiftStart} تا {config.nightShiftEnd})</span>
                </div>
              </button>

              <button
                onClick={() =>
                  handleSetOverride(
                    overrideModal.groupId,
                    overrideModal.day,
                    'OFF'
                  )
                }
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all hover:scale-[1.01]"
              >
                <div className="flex items-center gap-2">
                  <Coffee className="w-4 h-4 text-slate-400" />
                  <span>استراحت / آف (Off)</span>
                </div>
              </button>
            </div>

            <button
              onClick={() =>
                setOverrideModal({ isOpen: false, groupId: '', day: 1 })
              }
              className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-xl"
            >
              انصراف و بستن
            </button>
          </div>
        </div>
      )}

      {/* Modal: Import to Personal Shifts Confirmation */}
      {showImportConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-md w-full shadow-2xl text-right animate-in zoom-in-95">
            <div className="w-10 h-10 rounded-2xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
              انتقال شیفت‌های گروه به تقویم شخصی
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              تمام شیفت‌های روزکار و شب‌کار ۱۲ ساعته مربوط به{' '}
              <strong className="text-blue-900 dark:text-sky-300">{myGroup.name}</strong> در ماه{' '}
              <strong className="text-slate-900 dark:text-white">
                {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
              </strong>{' '}
              به صورت خودکار ساخته شده و در لیست شیفت‌ها و تقویم اصلی شیفتیار ثبت خواهند شد.
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportConfirm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleExecuteImport}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl shadow-sm"
              >
                بله، به تقویم شخصی اضافه کن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Config Modal */}
      <RosterConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        config={config}
        onSave={onUpdateConfig}
      />
    </div>
  );
};
