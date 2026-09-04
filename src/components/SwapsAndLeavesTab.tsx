import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Calendar,
  FileText,
  HeartHandshake,
  Users,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Edit2,
  Trash2,
  CalendarDays,
  Check,
  Search,
  Share2,
  Clock,
  Sparkles,
  Printer,
  FileDown,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getTodayJalali,
  getDaysInJalaliMonth,
  jalaliToGregorian,
} from '../utils/jalali';
import { getHolidayForDay } from '../utils/holidays';
import { DayDetailsModal } from './DayDetailsModal';
import { LeaveBalanceTracker } from './LeaveBalanceTracker';
import { SwapsReportModal } from './SwapsReportModal';
import { getPatternSummaryLabel, arePatternsEqual, resolveShiftForDate } from '../utils/patternEngine';

interface SwapsAndLeavesTabProps {
  profiles: ShiftProfile[];
  activeProfileId: string;
  dayOverrides: DayOverride[];
  initialTarget?: {
    profileId?: string;
    year?: number;
    month?: number;
    day?: number;
    action?: 'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'note';
  } | null;
  initialTargetDay?: number | null;
  onClearInitialTarget?: () => void;
  onSaveOverride: (override: DayOverride) => void;
  onSaveMultipleOverrides?: (overrides: DayOverride[]) => void;
  onDeleteOverride: (id: string | string[]) => void;
  onSelectProfile: (id: string) => void;
}

export const SwapsAndLeavesTab: React.FC<SwapsAndLeavesTabProps> = ({
  profiles,
  activeProfileId,
  dayOverrides,
  initialTarget,
  initialTargetDay,
  onClearInitialTarget,
  onSaveOverride,
  onSaveMultipleOverrides,
  onDeleteOverride,
  onSelectProfile,
}) => {
  const today = getTodayJalali();
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [filterType, setFilterType] = useState<'all' | 'leave' | 'swap' | 'overtime'>('all');
  const [isColleagueMenuOpen, setIsColleagueMenuOpen] = useState(false);
  const [colleagueSearch, setColleagueSearch] = useState('');
  const colleagueMenuRef = useRef<HTMLDivElement>(null);

  // Close colleague menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (colleagueMenuRef.current && !colleagueMenuRef.current.contains(event.target as Node)) {
        setIsColleagueMenuOpen(false);
      }
    };
    if (isColleagueMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isColleagueMenuOpen]);

  // Selected date for calendar view and adding
  const [selectedYear, setSelectedYear] = useState(today.year);
  const [selectedMonth, setSelectedMonth] = useState(today.month);
  const [selectedDay, setSelectedDay] = useState(today.day);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOverride, setEditingOverride] = useState<DayOverride | undefined>(undefined);
  const [modalInitialAction, setModalInitialAction] = useState<
    'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'note'
  >('swap');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0];

  // Auto open day details if initialTarget / initialTargetDay is passed
  React.useEffect(() => {
    const targetDay = initialTarget?.day || initialTargetDay;
    if (targetDay && targetDay >= 1 && targetDay <= 31) {
      const targetYear = initialTarget?.year || selectedYear;
      const targetMonth = initialTarget?.month || selectedMonth;
      const targetPId = initialTarget?.profileId || activeProfile.id;
      const targetAction = initialTarget?.action || 'swap';

      if (initialTarget?.year) setSelectedYear(initialTarget.year);
      if (initialTarget?.month) setSelectedMonth(initialTarget.month);
      setSelectedDay(targetDay);

      const existing = dayOverrides.find(
        (o) =>
          o.profileId === targetPId &&
          o.jalaliYear === targetYear &&
          o.jalaliMonth === targetMonth &&
          o.jalaliDay === targetDay
      );
      setEditingOverride(existing);
      setModalInitialAction(targetAction);
      setIsModalOpen(true);
      if (onClearInitialTarget) {
        onClearInitialTarget();
      }
    }
  }, [initialTarget, initialTargetDay, activeProfile.id]);

  // Month navigation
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

  // Filter overrides for current profile
  const profileOverrides = dayOverrides.filter(
    (o) => o.profileId === activeProfile.id
  );

  const filteredOverrides = profileOverrides.filter((o) => {
    if (filterType === 'all') return true;
    return o.type === filterType;
  });

  const handleOpenAddForDate = (dayNumber: number) => {
    setSelectedDay(dayNumber);
    // Find existing override for that day
    const existing = profileOverrides.find(
      (o) =>
        o.jalaliYear === selectedYear &&
        o.jalaliMonth === selectedMonth &&
        o.jalaliDay === dayNumber
    );
    setEditingOverride(existing);
    setIsModalOpen(true);
  };

  const handleEdit = (override: DayOverride) => {
    setSelectedYear(override.jalaliYear);
    setSelectedMonth(override.jalaliMonth);
    setSelectedDay(override.jalaliDay);
    setEditingOverride(override);
    setIsModalOpen(true);
  };

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);
  const firstDayGregorian = jalaliToGregorian(selectedYear, selectedMonth, 1);
  const startingDayOfWeek = (firstDayGregorian.getDay() + 1) % 7;

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-300 text-right">
      {/* 1. Sleek Dropdown Colleague Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm relative">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-900 text-white flex items-center justify-center font-bold shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 block">
                همکار فعال جهت مدیریت جابجایی و مرخصی:
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: activeProfile.color || '#1e3a8a' }}
                />
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  {activeProfile.personName || activeProfile.name}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 font-bold">
                  {getPatternSummaryLabel(activeProfile.patternSteps)}
                </span>
              </div>
            </div>
          </div>

          {/* Colleague Menu Button */}
          <div className="relative" ref={colleagueMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsColleagueMenuOpen(!isColleagueMenuOpen);
                setColleagueSearch('');
              }}
              className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl text-xs font-bold flex items-center gap-2 cursor-pointer transition border border-slate-200 dark:border-slate-700"
            >
              <span>تغییر همکار ({toPersianDigits(profiles.length)} نفر)</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${isColleagueMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {isColleagueMenuOpen && (
              <div className="absolute right-0 sm:right-0 left-auto top-full mt-2 w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2.5 z-50 space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between px-2 text-[11px] font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                  <span>انتخاب همکار ({toPersianDigits(profiles.length)} نفر ثبت‌شده):</span>
                </div>

                {/* Quick Search for Colleague */}
                {profiles.length > 3 && (
                  <div className="relative px-1">
                    <input
                      type="text"
                      value={colleagueSearch}
                      onChange={(e) => setColleagueSearch(e.target.value)}
                      placeholder="جستجوی سریع همکار..."
                      className="w-full pl-3 pr-8 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                      autoFocus
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-2.5" />
                  </div>
                )}

                <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
                  {profiles
                    .filter((p) => {
                      if (!colleagueSearch.trim()) return true;
                      const q = colleagueSearch.trim().toLowerCase();
                      return (
                        (p.personName || '').toLowerCase().includes(q) ||
                        (p.name || '').toLowerCase().includes(q)
                      );
                    })
                    .map((p) => {
                      const isSelected = p.id === activeProfile.id;
                      const pOverridesCount = dayOverrides.filter((o) => o.profileId === p.id).length;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onSelectProfile(p.id);
                            setIsColleagueMenuOpen(false);
                          }}
                          className={`w-full p-2.5 rounded-xl text-right flex items-center justify-between text-xs font-bold transition cursor-pointer ${
                            isSelected
                              ? 'bg-blue-900 text-white shadow-xs'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: p.color || '#3b82f6' }}
                            />
                            <div className="truncate">
                              <div className="truncate">{p.personName || p.name}</div>
                              <div className={`text-[9px] truncate ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                                {getPatternSummaryLabel(p.patternSteps)}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {pOverridesCount > 0 && (
                              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                                {toPersianDigits(pOverridesCount)}
                              </span>
                            )}
                            {isSelected && <Check className="w-4 h-4 text-white" />}
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Top Banner & Mode Switcher (Calendar Management & Swaps) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 text-amber-500" />
              <span>مدیریت تقویمی جابجایی، مرخصی و اضافه‌کاری</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              برای {activeProfile.personName}: روی هر روز از تقویم زیر کلیک کنید تا مرخصی یا تعویض نوبت آن روز ثبت شود.
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-blue-900 text-white shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>نمای تقویمی انتخاب روز</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-blue-900 text-white shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>لیست سوابق</span>
            </button>
          </div>
        </div>

        {/* Month Navigation & Action Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 flex-wrap gap-2">
          {/* Month Switcher */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={handleNextMonth}
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
              title="ماه بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs font-black text-slate-900 dark:text-white px-2">
              {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
            </span>
            <button
              onClick={handlePrevMonth}
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
              title="ماه قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-2xl transition border border-slate-200 dark:border-slate-700 cursor-pointer shadow-2xs active:scale-95"
              title="چاپ و دانلود فایل PDF گزارش رسمی"
            >
              <Printer className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span>چاپ گزارش کامل (PDF)</span>
            </button>

            <button
              onClick={() => handleOpenAddForDate(today.day)}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-black rounded-2xl shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ ثبت جابجایی یا مرخصی جدید</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. VIEW 1: INTERACTIVE CALENDAR FOR SELECTING ANY DAY */}
      {viewMode === 'calendar' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span>
                تقویم تعاملی {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)} — برای ثبت، روی هر روز کلیک کنید:
              </span>
            </h4>
            <span className="text-[11px] text-slate-400">
              {toPersianDigits(profileOverrides.filter((o) => o.jalaliMonth === selectedMonth && o.jalaliYear === selectedYear).length)} رویداد ثبت‌شده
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

          {/* Days Matrix */}
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: startingDayOfWeek }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="min-h-[75px] rounded-2xl bg-slate-50 dark:bg-slate-800/20"
              />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isFriday = (startingDayOfWeek + day - 1) % 7 === 6;
              const holiday = getHolidayForDay(selectedMonth, day, selectedYear);
              const isToday =
                day === today.day &&
                selectedMonth === today.month &&
                selectedYear === today.year;

              // Override for this day
              const dayOverride = profileOverrides.find(
                (o) =>
                  o.jalaliYear === selectedYear &&
                  o.jalaliMonth === selectedMonth &&
                  o.jalaliDay === day
              );

              // Calculate resolved shift for this specific day
              const resolvedShift = resolveShiftForDate(
                activeProfile,
                { year: selectedYear, month: selectedMonth, day },
                dayOverrides
              );

              const isOvertimeTake =
                dayOverride?.type === 'overtime' ||
                (dayOverride?.type === 'swap' && dayOverride?.swapDirection === 'take_shift');
              const isGiveShiftOff =
                dayOverride?.type === 'swap' && dayOverride?.swapDirection === 'give_shift';

              return (
                <div
                  key={day}
                  onClick={() => handleOpenAddForDate(day)}
                  className={`min-h-[92px] p-2 rounded-2xl border flex flex-col justify-between transition cursor-pointer hover:border-blue-500 hover:shadow-md relative group ${
                    dayOverride?.type === 'leave'
                      ? 'bg-pink-50/90 dark:bg-pink-950/40 border-pink-300 dark:border-pink-800 ring-1 ring-pink-400/50'
                      : isOvertimeTake
                      ? 'bg-amber-50/95 dark:bg-amber-950/50 border-amber-400 dark:border-amber-600 ring-2 ring-amber-400/70 shadow-xs'
                      : isGiveShiftOff
                      ? 'bg-sky-50/90 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700 ring-1 ring-sky-400/50'
                      : dayOverride?.type === 'swap'
                      ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 ring-2 ring-amber-400/60 shadow-xs'
                      : isToday
                      ? 'bg-blue-50/50 dark:bg-blue-950/30 border-blue-400 dark:border-blue-700 shadow-xs'
                      : holiday
                      ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-black ${
                        isToday
                          ? 'text-blue-900 dark:text-sky-400'
                          : isFriday || holiday
                          ? 'text-rose-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {toPersianDigits(day)}
                    </span>

                    <div className="flex items-center gap-1">
                      {isToday && (
                        <span className="text-[8px] bg-blue-900 text-white px-1 py-0.2 rounded-md font-bold">
                          امروز
                        </span>
                      )}
                      {dayOverride && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const isSwap = dayOverride.type === 'swap';
                            const isLeave = dayOverride.type === 'leave';
                            const title = isSwap ? 'لغو جابجایی' : isLeave ? 'لغو مرخصی' : 'حذف تغییر';
                            if (
                              window.confirm(
                                `آیا از ${title} روز ${toPersianDigits(day)} ${
                                  MONTH_NAMES_FA[selectedMonth - 1]
                                } اطمینان دارید؟`
                              )
                            ) {
                              const ids: string[] = [dayOverride.id];
                              if (dayOverride.swapPartnerProfileId) {
                                ids.push(`override-${dayOverride.swapPartnerProfileId}-${selectedYear}-${selectedMonth}-${day}`);
                              }
                              if (dayOverride.substituteProfileId) {
                                ids.push(`override-${dayOverride.substituteProfileId}-${selectedYear}-${selectedMonth}-${day}`);
                              }
                              onDeleteOverride(ids.length === 1 ? ids[0] : ids);
                            }
                          }}
                          className="opacity-80 group-hover:opacity-100 p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-100 dark:hover:bg-rose-950/80 rounded-md transition cursor-pointer"
                          title={dayOverride.type === 'swap' ? 'لغو این جابجایی' : dayOverride.type === 'leave' ? 'لغو این مرخصی' : 'حذف تغییر'}
                        >
                          <Trash2 className="w-3 h-3 text-rose-500" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Override tag or scheduled shift */}
                  {dayOverride ? (
                    <div className="space-y-1">
                      <div
                        className={`text-[9px] font-black px-1.5 py-0.5 rounded-lg leading-tight truncate text-center shadow-2xs ${
                          dayOverride.type === 'leave'
                            ? 'bg-pink-600 text-white'
                            : isOvertimeTake
                            ? 'bg-amber-500 text-slate-950 font-black'
                            : isGiveShiftOff
                            ? 'bg-sky-600 text-white font-bold'
                            : dayOverride.type === 'swap'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        {dayOverride.type === 'leave'
                          ? `✈️ مرخصی ${dayOverride.hasSubstitute ? '(با جانشین)' : '(بدون جانشین)'}`
                          : isOvertimeTake
                          ? `⚡ اضافه‌کار (بجای ${dayOverride.swapPerson || 'همکار'})`
                          : isGiveShiftOff
                          ? `🏖️ آف جابجایی (${dayOverride.swapPerson ? `بجای من: ${dayOverride.swapPerson}` : 'استراحت'})`
                          : dayOverride.type === 'swap'
                          ? `🔄 جابجایی: ${dayOverride.swapPerson || 'همکار'}`
                          : '📝 یادداشت'}
                      </div>

                      {/* Display current active shift under the swap */}
                      <div
                        className="text-[8px] font-bold px-1 py-0.5 rounded-md text-white truncate text-center shadow-2xs"
                        style={{ backgroundColor: resolvedShift.displayColor }}
                      >
                        {resolvedShift.displayTitle}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-0.5 text-center">
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-md text-white truncate block text-center shadow-2xs"
                        style={{ backgroundColor: resolvedShift.displayColor }}
                      >
                        {resolvedShift.displayTitle}
                      </span>
                      <span className="text-[8px] text-slate-400 dark:text-slate-500 block font-normal group-hover:text-blue-600">
                        کلیک برای جابجایی
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* VIEW 2: LIST VIEW OF OVERRIDES */
        <div className="space-y-3">
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              همه موارد ({toPersianDigits(profileOverrides.length)})
            </button>

            <button
              onClick={() => setFilterType('leave')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 cursor-pointer ${
                filterType === 'leave'
                  ? 'bg-pink-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              <span>✈️ مرخصی‌ها</span>
              <span>({toPersianDigits(profileOverrides.filter((o) => o.type === 'leave').length)})</span>
            </button>

            <button
              onClick={() => setFilterType('swap')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 cursor-pointer ${
                filterType === 'swap'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              <span>🔄 جابجایی با همکار</span>
              <span>({toPersianDigits(profileOverrides.filter((o) => o.type === 'swap').length)})</span>
            </button>

            <button
              onClick={() => setFilterType('overtime')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 cursor-pointer ${
                filterType === 'overtime'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              <span>⚡ اضافه‌کاری</span>
              <span>
                (
                {toPersianDigits(
                  profileOverrides.filter(
                    (o) => o.type === 'overtime' || (o.type === 'swap' && o.swapDirection === 'take_shift')
                  ).length
                )}
                )
              </span>
            </button>
          </div>

          {filteredOverrides.length > 0 ? (
            <div className="space-y-3">
              {filteredOverrides.map((item) => {
                const isOvertimeTake =
                  item.type === 'overtime' || (item.type === 'swap' && item.swapDirection === 'take_shift');
                const isGiveShiftOff = item.type === 'swap' && item.swapDirection === 'give_shift';

                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3 hover:border-blue-900 transition-all"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                          <span>
                            {toPersianDigits(item.jalaliDay)} {MONTH_NAMES_FA[item.jalaliMonth - 1]}{' '}
                            {toPersianDigits(item.jalaliYear)}
                          </span>
                        </span>

                        {item.type === 'leave' && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-bold text-[11px] border border-pink-200 dark:border-pink-800">
                            مرخصی {item.leaveType === 'sick' ? 'استعلاجی' : item.leaveType === 'unpaid' ? 'بدون حقوق' : 'استحقاقی'}
                          </span>
                        )}

                        {isOvertimeTake && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-black text-[11px] border border-amber-300 dark:border-amber-700">
                            ⚡ اضافه‌کار بجای {item.swapPerson || 'همکار'} ({toPersianDigits(item.overtimeHours || 12)} ساعت)
                          </span>
                        )}

                        {isGiveShiftOff && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 font-bold text-[11px] border border-sky-200 dark:border-sky-800">
                            🏖️ آف جابجایی (حضور همکار: {item.swapPerson || 'همکار'})
                          </span>
                        )}

                        {!isOvertimeTake && !isGiveShiftOff && item.type === 'swap' && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[11px] border border-amber-200 dark:border-amber-800">
                            🔄 جابجایی با {item.swapPerson || 'همکار'}
                          </span>
                        )}
                      </div>

                      {item.noteText && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {item.noteText}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleEdit(item)}
                        className="p-2 text-slate-400 hover:text-blue-900 dark:hover:text-sky-400 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="ویرایش"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => {
                          const isSwap = item.type === 'swap';
                          const isLeave = item.type === 'leave';
                          const title = isSwap ? 'لغو جابجایی' : isLeave ? 'لغو مرخصی' : 'حذف مورد';
                          if (
                            window.confirm(
                              `آیا از ${title} روز ${toPersianDigits(item.jalaliDay)} ${
                                MONTH_NAMES_FA[item.jalaliMonth - 1]
                              } اطمینان دارید؟`
                            )
                          ) {
                            const ids: string[] = [item.id];
                            if (item.swapPartnerProfileId) {
                              ids.push(`override-${item.swapPartnerProfileId}-${item.jalaliYear}-${item.jalaliMonth}-${item.jalaliDay}`);
                            }
                            if (item.substituteProfileId) {
                              ids.push(`override-${item.substituteProfileId}-${item.jalaliYear}-${item.jalaliMonth}-${item.jalaliDay}`);
                            }
                            onDeleteOverride(ids.length === 1 ? ids[0] : ids);
                          }
                        }}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                        title={item.type === 'swap' ? 'لغو این جابجایی' : item.type === 'leave' ? 'لغو این مرخصی' : 'حذف'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center text-slate-400 text-xs">
              موردی برای نمایش یافت نشد.
            </div>
          )}
        </div>
      )}

      {/* 4. Leave Balance Tracker (Iranian Labor Law) — Located below the management section */}
      <LeaveBalanceTracker
        activeProfile={activeProfile}
        dayOverrides={dayOverrides}
        currentYear={today.year}
        onSelectEvent={(override) => handleEdit(override)}
        onOpenFullReport={() => setIsReportModalOpen(true)}
      />

      {/* Official Full Report & PDF Modal */}
      {isReportModalOpen && (
        <SwapsReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          activeProfile={activeProfile}
          dayOverrides={dayOverrides}
          currentYear={selectedYear}
          currentMonth={selectedMonth}
        />
      )}

      {/* Modal for adding/editing override for the clicked date */}
      {isModalOpen && (
        <DayDetailsModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingOverride(undefined);
          }}
          year={selectedYear}
          month={selectedMonth}
          day={selectedDay}
          activeProfile={activeProfile}
          allProfiles={profiles}
          currentOverride={editingOverride}
          dayOverrides={dayOverrides}
          initialAction={modalInitialAction}
          onSaveOverride={(newOverride) => {
            onSaveOverride(newOverride);
            setIsModalOpen(false);
            setEditingOverride(undefined);
          }}
          onSaveMultipleOverrides={(newOverrides) => {
            if (onSaveMultipleOverrides) {
              onSaveMultipleOverrides(newOverrides);
            } else {
              newOverrides.forEach((o) => onSaveOverride(o));
            }
            setIsModalOpen(false);
            setEditingOverride(undefined);
          }}
          onDeleteOverride={(overrideId) => {
            onDeleteOverride(overrideId);
            setIsModalOpen(false);
            setEditingOverride(undefined);
          }}
          onSelectProfile={onSelectProfile}
        />
      )}
    </div>
  );
};
