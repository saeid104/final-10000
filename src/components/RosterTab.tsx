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
  Clock,
  ArrowRightLeft,
  Info,
  Sparkles,
  UserCheck,
  Palmtree,
  Plus,
  Trash2,
  FileText,
  Filter,
  Check,
  X,
  Layers,
} from 'lucide-react';
import {
  GroupRosterConfig,
  GroupShiftKind,
  ShiftGroup,
  DetailedGroupOverride,
} from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  toPersianDigits,
} from '../utils/jalali';
import {
  getGroupShiftForDate,
  getShiftKindMeta,
  PRESET_PATTERNS,
} from '../utils/rosterCalculator';
import { RosterConfigModal } from './RosterConfigModal';
import { SupervisorPlanningCalendar } from './SupervisorPlanningCalendar';

interface RosterTabProps {
  config: GroupRosterConfig;
  onUpdateConfig: (newConfig: GroupRosterConfig) => void;
  myGroupId?: string;
  onSetMyGroupId: (groupId: string) => void;
  profiles?: any[];
  dayOverrides?: any[];
  onSaveOverride?: (override: any) => void;
  onDeleteOverride?: (id: string) => void;
}

export const RosterTab: React.FC<RosterTabProps> = ({
  config,
  onUpdateConfig,
  myGroupId = 'group-a',
  onSetMyGroupId,
  profiles = [],
  dayOverrides = [],
  onSaveOverride = () => {},
  onDeleteOverride = () => {},
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);
  const [activeSubTab, setActiveSubTab] = useState<'matrix' | 'supervisor'>('matrix');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  // Normal User Action Modal state
  const [isUserActionModalOpen, setIsUserActionModalOpen] = useState(false);
  const [actionGroupId, setActionGroupId] = useState<string>(myGroupId);
  const [actionMemberName, setActionMemberName] = useState<string>('');
  const [actionDay, setActionDay] = useState<number>(today.day);
  const [actionType, setActionType] = useState<'leave' | 'swap' | 'overtime' | 'shift_change'>('leave');
  const [leaveType, setLeaveType] = useState<'annual' | 'sick' | 'hourly' | 'unpaid'>('annual');
  const [hourlyHours, setHourlyHours] = useState<number>(2);
  const [swapTargetMember, setSwapTargetMember] = useState<string>('');
  const [swapShiftKind, setSwapShiftKind] = useState<GroupShiftKind>('DAY_12H');
  const [overtimeHours, setOvertimeHours] = useState<number>(4);
  const [overtimeShiftKind, setOvertimeShiftKind] = useState<GroupShiftKind>('DAY_12H');
  const [manualShiftKind, setManualShiftKind] = useState<GroupShiftKind>('DAY_12H');
  const [actionNote, setActionNote] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Filter for request history table
  const [historyFilter, setHistoryFilter] = useState<'all' | 'leave' | 'swap' | 'overtime'>('all');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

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

  // Helper to open action modal for a specific day and group
  const handleOpenActionForCell = (groupId: string, day: number) => {
    const grp = config.groups.find((g) => g.id === groupId) || myGroup;
    setActionGroupId(groupId);
    setActionMemberName(grp.members[0] || 'همکار');
    setActionDay(day);
    setIsUserActionModalOpen(true);
  };

  // Save detailed override for normal user
  const handleSaveUserAction = (e: React.FormEvent) => {
    e.preventDefault();
    const key = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(actionDay).padStart(2, '0')}_${actionGroupId}`;
    const overrideId = `act-${Date.now()}`;

    let resultingKind: GroupShiftKind = 'OFF';
    if (actionType === 'leave') {
      resultingKind = 'OFF';
    } else if (actionType === 'swap') {
      resultingKind = swapShiftKind;
    } else if (actionType === 'overtime') {
      resultingKind = overtimeShiftKind;
    } else if (actionType === 'shift_change') {
      resultingKind = manualShiftKind;
    }

    const newDetailed: DetailedGroupOverride = {
      id: overrideId,
      groupId: actionGroupId,
      member: actionMemberName || undefined,
      jalaliYear: currentYear,
      jalaliMonth: currentMonth,
      jalaliDay: actionDay,
      type: actionType,
      shiftKind: resultingKind,
      leaveType: actionType === 'leave' ? leaveType : undefined,
      hourlyLeaveHours: actionType === 'leave' && leaveType === 'hourly' ? hourlyHours : undefined,
      swapPerson: actionType === 'swap' ? swapTargetMember : undefined,
      overtimeHours: actionType === 'overtime' ? overtimeHours : undefined,
      notes: actionNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const newOverrides = { ...(config.overrides || {}), [key]: resultingKind };
    const newDetailedMap = { ...(config.detailedOverrides || {}), [key]: newDetailed };

    onUpdateConfig({
      ...config,
      overrides: newOverrides,
      detailedOverrides: newDetailedMap,
    });

    setIsUserActionModalOpen(false);
    setActionNote('');
    showToast('درخواست و تغییر شیفت با موفقیت ثبت و اعمال شد ✨');
  };

  // Delete a detailed override (revert to pattern)
  const handleDeleteDetailedOverride = (key: string) => {
    const newOverrides = { ...(config.overrides || {}) };
    delete newOverrides[key];
    const newDetailedMap = { ...(config.detailedOverrides || {}) };
    delete newDetailedMap[key];

    onUpdateConfig({
      ...config,
      overrides: newOverrides,
      detailedOverrides: newDetailedMap,
    });
    showToast('تغییر موردنظر حذف شد و روز به الگوی اصلی شیفت بازگشت 🔄');
  };

  // List of all detailed overrides for the current month
  const currentMonthDetailedOverrides = Object.entries(config.detailedOverrides || {})
    .filter(([key, val]) => {
      if (!val) return false;
      const parts = key.split('_')[0].split('-');
      const y = Number(parts[0]);
      const m = Number(parts[1]);
      return y === currentYear && m === currentMonth;
    })
    .map(([key, val]) => ({ key, ...(val as DetailedGroupOverride) }))
    .filter((item) => {
      if (historyFilter === 'all') return true;
      return item.type === historyFilter;
    })
    .sort((a, b) => a.jalaliDay - b.jalaliDay);

  return (
    <div className="space-y-4 pb-24 text-right animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 rounded-2xl shadow-xl border border-slate-700 dark:border-slate-200 text-xs font-black flex items-center gap-2 animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Primary Role Selection Tabs: Normal User vs Supervisor */}
      <div className="bg-white dark:bg-slate-900 border-2 border-blue-200 dark:border-blue-900 rounded-3xl p-2 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('matrix')}
            className={`p-3.5 rounded-2xl font-black text-xs sm:text-sm transition-all flex items-center gap-3 cursor-pointer text-right ${
              activeSubTab === 'matrix'
                ? 'bg-blue-900 text-white shadow-md ring-2 ring-blue-500/50'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                activeSubTab === 'matrix'
                  ? 'bg-white/20 text-white'
                  : 'bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300'
              }`}
            >
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="block font-black text-sm">👤 ورود به عنوان کاربر عادی</span>
              <span
                className={`block text-[11px] font-normal mt-0.5 leading-tight ${
                  activeSubTab === 'matrix'
                    ? 'text-blue-100'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                ثبت مرخصی، جابجایی و اضافه‌کار برای خود و مشاهده ماتریس شیفت‌ها
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('supervisor')}
            className={`p-3.5 rounded-2xl font-black text-xs sm:text-sm transition-all flex items-center gap-3 cursor-pointer text-right ${
              activeSubTab === 'supervisor'
                ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400/80'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                activeSubTab === 'supervisor'
                  ? 'bg-black/20 text-slate-950'
                  : 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300'
              }`}
            >
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="block font-black text-sm">🛡️ ورود به عنوان مسئول / سرپرست شیفت</span>
              <span
                className={`block text-[11px] font-normal mt-0.5 leading-tight ${
                  activeSubTab === 'supervisor'
                    ? 'text-slate-900 font-bold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                مدیریت پرسنل تفکیک‌شده هر کارگاه، ثبت دستورات، کسر نیرو و گزارش رسمی
              </span>
            </div>
          </button>
        </div>
      </div>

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
                تعیین الگوی شیفت جداگانه برای هر گروه، ثبت مرخصی، جابجایی و اضافه‌کار
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <button
              onClick={() => {
                setActionGroupId(myGroupId);
                const g = config.groups.find((grp) => grp.id === myGroupId) || myGroup;
                setActionMemberName(g.members[0] || 'همکار');
                setActionDay(today.day);
                setIsUserActionModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ ثبت مرخصی / جابجایی / اضافه‌کار</span>
            </button>

            <button
              onClick={() => setIsConfigModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/10 transition-colors cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-sky-300" />
              <span>⚙️ تعیین و تنظیم الگوی شیفت</span>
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
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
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
              className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'matrix'
                  ? 'bg-sky-500 text-slate-950 font-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              جدول ماتریسی کل ماه
            </button>
            <button
              onClick={() => setActiveSubTab('supervisor')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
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

      {/* View 1: SUPERVISOR DASHBOARD & PLANNING CALENDAR */}
      {activeSubTab === 'supervisor' && (
        <div className="space-y-4">
          <SupervisorPlanningCalendar
            profiles={profiles}
            dayOverrides={dayOverrides}
            onSaveOverride={onSaveOverride}
            onDeleteOverride={onDeleteOverride}
            rosterConfig={config}
          />
        </div>
      )}

      {/* View 2: MATRIX SCHEDULE TABLE & NORMAL USER ACTIONS */}
      {activeSubTab === 'matrix' && (
        <div className="space-y-4">
          {/* Month Navigation & Shift Legend Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleNextMonth}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  title="ماه بعد"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white px-2">
                  {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                </h3>
                <button
                  onClick={handlePrevMonth}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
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

            {/* Shift Types Legend */}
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
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                جهت ثبت مرخصی، جابجایی، اضافه‌کار یا تغییر شیفت، روی خانه مربوطه کلیک کنید:
              </span>
              <button
                onClick={() => setIsConfigModalOpen(true)}
                className="text-blue-600 dark:text-sky-400 hover:underline text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>تنظیم الگوی هر گروه</span>
              </button>
            </div>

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

                          const cellKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}_${group.id}`;
                          const detailedOverride = config.detailedOverrides?.[cellKey];

                          return (
                            <td
                              key={day}
                              className={`p-1 ${
                                isToday ? 'bg-blue-50 dark:bg-blue-950/50' : ''
                              }`}
                            >
                              <button
                                onClick={() => handleOpenActionForCell(group.id, day)}
                                className={`relative w-7 h-7 mx-auto rounded-lg flex items-center justify-center font-black text-[11px] transition cursor-pointer hover:scale-110 ${meta.badgeBg} ${meta.badgeText} ${meta.borderColor} border`}
                                title={`${group.name} - ${detailedOverride ? (detailedOverride.type === 'leave' ? 'مرخصی' : detailedOverride.type === 'swap' ? 'جابجایی' : 'اضافه‌کار') : meta.label} (${toPersianDigits(day)} ${MONTH_NAMES_FA[currentMonth - 1]})`}
                              >
                                <span>{meta.shortLabel}</span>
                                {detailedOverride && (
                                  <span
                                    className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border border-white dark:border-slate-900"
                                    style={{
                                      backgroundColor:
                                        detailedOverride.type === 'leave'
                                          ? '#ec4899'
                                          : detailedOverride.type === 'overtime'
                                          ? '#8b5cf6'
                                          : '#eab308',
                                    }}
                                  />
                                )}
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

          {/* 3. NORMAL USER REGISTERED ACTIONS & REQUESTS LIST */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    لیست درخواست‌ها و رویدادهای ثبت‌شده (مرخصی‌ها، جابجایی‌ها و اضافه‌کار)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    رویدادهای ثبت‌شده در ماه {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                  </p>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  onClick={() => setHistoryFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    historyFilter === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  همه ({toPersianDigits(currentMonthDetailedOverrides.length)})
                </button>
                <button
                  onClick={() => setHistoryFilter('leave')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    historyFilter === 'leave'
                      ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  🏖️ مرخصی
                </button>
                <button
                  onClick={() => setHistoryFilter('swap')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    historyFilter === 'swap'
                      ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  🔄 جابجایی
                </button>
                <button
                  onClick={() => setHistoryFilter('overtime')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    historyFilter === 'overtime'
                      ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  ⏱️ اضافه‌کار
                </button>
              </div>
            </div>

            {currentMonthDetailedOverrides.length === 0 ? (
              <div className="py-8 text-center bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs text-slate-500">
                  هیچ مرخصی، جابجایی یا اضافه‌کاری برای این ماه ثبت نشده است.
                </p>
                <button
                  onClick={() => {
                    setActionGroupId(myGroupId);
                    setActionDay(today.day);
                    setIsUserActionModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-blue-900 text-white rounded-xl text-xs font-bold hover:bg-blue-800 transition cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ثبت اولین مورد برای خودم</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentMonthDetailedOverrides.map((item) => {
                  const grp = config.groups.find((g) => g.id === item.groupId);
                  const isLeave = item.type === 'leave';
                  const isSwap = item.type === 'swap';
                  const isOvertime = item.type === 'overtime';

                  return (
                    <div
                      key={item.key}
                      className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                              isLeave
                                ? 'bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300'
                                : isSwap
                                ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                                : 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300'
                            }`}
                          >
                            {isLeave
                              ? '🏖️ مرخصی'
                              : isSwap
                              ? '🔄 جابجایی'
                              : '⏱️ اضافه‌کار'}
                          </span>

                          <span className="font-mono text-xs font-black text-slate-800 dark:text-slate-200">
                            {toPersianDigits(item.jalaliDay)} {MONTH_NAMES_FA[currentMonth - 1]}
                          </span>

                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            {item.member || grp?.name || 'پرسنل'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          {isLeave && (
                            <>
                              نوع مرخصی:{' '}
                              <strong>
                                {item.leaveType === 'sick'
                                  ? 'استعلاجی'
                                  : item.leaveType === 'hourly'
                                  ? `ساعتی (${toPersianDigits(item.hourlyLeaveHours || 2)} ساعت)`
                                  : item.leaveType === 'unpaid'
                                  ? 'بدون حقوق'
                                  : 'استحقاقی روزانه'}
                              </strong>
                            </>
                          )}
                          {isSwap && (
                            <>
                              جابجایی با: <strong>{item.swapPerson || 'همکار'}</strong> (شیفت نهایی: {item.shiftKind === 'DAY_12H' ? 'روزکار' : item.shiftKind === 'NIGHT_12H' ? 'شب‌کار' : 'استراحت'})
                            </>
                          )}
                          {isOvertime && (
                            <>
                              اضافه‌کار: <strong>{toPersianDigits(item.overtimeHours || 4)} ساعت</strong> ({item.shiftKind === 'DAY_12H' ? 'روزکار' : 'شب‌کار'})
                            </>
                          )}
                        </p>

                        {item.notes && (
                          <p className="text-[11px] text-slate-500 italic">
                            توضیحات: {item.notes}
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => handleDeleteDetailedOverride(item.key)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition cursor-pointer shrink-0"
                        title="حذف و بازگشت به الگوی شیفت"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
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
            showToast('الگوی نوبت‌کاری با موفقیت ذخیره و در تقویم اعمال شد ✨');
          }}
        />
      )}

      {/* NORMAL USER ACTION MODAL (Leave / Swap / Overtime / Shift Change) */}
      {isUserActionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 text-right max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 flex items-center justify-center font-black">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    ثبت مرخصی، جابجایی یا اضافه‌کار کاربر عادی
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    تعیین رویدادهای شخصی و گروهی در تقویم نوبت‌کاری
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsUserActionModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUserAction} className="space-y-4">
              {/* Select Group & Member */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    گروه کاری:
                  </label>
                  <select
                    value={actionGroupId}
                    onChange={(e) => {
                      setActionGroupId(e.target.value);
                      const g = config.groups.find((grp) => grp.id === e.target.value);
                      if (g && g.members[0]) setActionMemberName(g.members[0]);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {config.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    نام پرسنل / خودم:
                  </label>
                  <input
                    type="text"
                    value={actionMemberName}
                    onChange={(e) => setActionMemberName(e.target.value)}
                    placeholder="نام پرسنل یا خودم"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              {/* Select Day */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  تاریخ روز شیفت:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={actionDay}
                    onChange={(e) => setActionDay(Number(e.target.value))}
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        روز {toPersianDigits(d)}
                      </option>
                    ))}
                  </select>

                  <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center text-slate-700 dark:text-slate-300">
                    {MONTH_NAMES_FA[currentMonth - 1]}
                  </div>

                  <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center text-slate-700 dark:text-slate-300">
                    سال {toPersianDigits(currentYear)}
                  </div>
                </div>
              </div>

              {/* Action Type Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  نوع اقدام:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setActionType('leave')}
                    className={`p-2.5 rounded-xl border text-center font-bold text-xs transition cursor-pointer ${
                      actionType === 'leave'
                        ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    🏖️ مرخصی
                  </button>

                  <button
                    type="button"
                    onClick={() => setActionType('swap')}
                    className={`p-2.5 rounded-xl border text-center font-bold text-xs transition cursor-pointer ${
                      actionType === 'swap'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    🔄 جابجایی
                  </button>

                  <button
                    type="button"
                    onClick={() => setActionType('overtime')}
                    className={`p-2.5 rounded-xl border text-center font-bold text-xs transition cursor-pointer ${
                      actionType === 'overtime'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    ⏱️ اضافه‌کار
                  </button>

                  <button
                    type="button"
                    onClick={() => setActionType('shift_change')}
                    className={`p-2.5 rounded-xl border text-center font-bold text-xs transition cursor-pointer ${
                      actionType === 'shift_change'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    ☀️/🌙 تغییر شیفت
                  </button>
                </div>
              </div>

              {/* LEAVE SUB-OPTIONS */}
              {actionType === 'leave' && (
                <div className="p-3.5 bg-pink-50/50 dark:bg-pink-950/20 border border-pink-200 dark:border-pink-900 rounded-2xl space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-pink-900 dark:text-pink-300">
                      نوع مرخصی:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                      {[
                        { id: 'annual', label: 'استحقاقی' },
                        { id: 'sick', label: 'استعلاجی' },
                        { id: 'hourly', label: 'ساعتی' },
                        { id: 'unpaid', label: 'بدون حقوق' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setLeaveType(item.id as any)}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                            leaveType === item.id
                              ? 'bg-pink-600 text-white shadow-xs'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {leaveType === 'hourly' && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-pink-900 dark:text-pink-300">
                        تعداد ساعات مرخصی ساعتی:
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={hourlyHours}
                        onChange={(e) => setHourlyHours(Number(e.target.value))}
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* SWAP SUB-OPTIONS */}
              {actionType === 'swap' && (
                <div className="p-3.5 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-2xl space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-amber-900 dark:text-amber-300">
                      نام همکار جایگزین / طرف جابجایی:
                    </label>
                    <input
                      type="text"
                      value={swapTargetMember}
                      onChange={(e) => setSwapTargetMember(e.target.value)}
                      placeholder="مثلاً مهندس رضایی یا همکار گروه B"
                      className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-amber-900 dark:text-amber-300">
                      شیفت نهایی این روز:
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setSwapShiftKind('DAY_12H')}
                        className={`p-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          swapShiftKind === 'DAY_12H'
                            ? 'bg-amber-500 text-slate-950 font-black'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200'
                        }`}
                      >
                        ☀️ روزکار
                      </button>
                      <button
                        type="button"
                        onClick={() => setSwapShiftKind('NIGHT_12H')}
                        className={`p-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          swapShiftKind === 'NIGHT_12H'
                            ? 'bg-indigo-600 text-white font-black'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200'
                        }`}
                      >
                        🌙 شب‌کار
                      </button>
                      <button
                        type="button"
                        onClick={() => setSwapShiftKind('OFF')}
                        className={`p-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          swapShiftKind === 'OFF'
                            ? 'bg-slate-700 text-white font-black'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200'
                        }`}
                      >
                        ☕ استراحت
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* OVERTIME SUB-OPTIONS */}
              {actionType === 'overtime' && (
                <div className="p-3.5 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900 rounded-2xl space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-purple-900 dark:text-purple-300">
                        شیفت اضافه‌کاری:
                      </label>
                      <select
                        value={overtimeShiftKind}
                        onChange={(e) => setOvertimeShiftKind(e.target.value as any)}
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        <option value="DAY_12H">☀️ روزکار (۱۲ ساعت)</option>
                        <option value="NIGHT_12H">🌙 شب‌کار (۱۲ ساعت)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-purple-900 dark:text-purple-300">
                        ساعت کارکرد اضافی:
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={overtimeHours}
                        onChange={(e) => setOvertimeHours(Number(e.target.value))}
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* DIRECT SHIFT CHANGE SUB-OPTIONS */}
              {actionType === 'shift_change' && (
                <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-2xl space-y-2">
                  <label className="text-xs font-bold text-blue-900 dark:text-blue-300">
                    وضعیت نوبت کاری جدید:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setManualShiftKind('DAY_12H')}
                      className={`p-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        manualShiftKind === 'DAY_12H'
                          ? 'bg-amber-500 text-slate-950 font-black'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200'
                      }`}
                    >
                      ☀️ روزکار
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualShiftKind('NIGHT_12H')}
                      className={`p-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        manualShiftKind === 'NIGHT_12H'
                          ? 'bg-indigo-600 text-white font-black'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200'
                      }`}
                    >
                      🌙 شب‌کار
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualShiftKind('OFF')}
                      className={`p-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        manualShiftKind === 'OFF'
                          ? 'bg-slate-700 text-white font-black'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200'
                      }`}
                    >
                      ☕ استراحت
                    </button>
                  </div>
                </div>
              )}

              {/* Optional Note */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  توضیحات و دلیل درخواست (اختیاری):
                </label>
                <input
                  type="text"
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder="مثال: هماهنگ‌شده با سرشیفت یا دلیل شخصی"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUserActionModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer transition"
                >
                  ثبت و اعمال در تقویم
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
