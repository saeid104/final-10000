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
  List,
  LayoutGrid,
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
import { getPatternForDate, getPatternSummaryLabel, arePatternsEqual, resolveShiftForDate } from '../utils/patternEngine';
import { resolveSwapPersonName, resolveSubstituteName } from '../utils/profileNameResolver';
import { findRelatedOverrideIds } from '../utils/overrideIntegrity';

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
  currentYear?: number;
  currentMonth?: number;
  onMonthChange?: (year: number, month: number) => void;
}

// Helper to get clean pill label (displaying clear recognizable shift names matching pattern calendar)
const getCalendarPillTitle = (resolved: ReturnType<typeof resolveShiftForDate>): string => {
  if (resolved.isLeave) {
    return 'مرخصی';
  }
  if (resolved.isOff) {
    return 'استراحت';
  }
  const title = (resolved.displayTitle || '').trim();
  if (title === 'استراحت' || title === 'استراحت / آف' || title === 'آف') {
    return 'استراحت';
  }
  if (title.includes('عصر')) return 'عصرکار';
  if (title.includes('شب')) return 'شب‌کار';
  if (title.includes('روز')) return 'روزکار';
  if (title.includes('۲۴') || title.includes('24')) return '۲۴س';
  return title;
};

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
  currentYear: propYear,
  currentMonth: propMonth,
  onMonthChange,
}) => {
  const today = getTodayJalali();
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [filterType, setFilterType] = useState<'all' | 'leave' | 'swap' | 'overtime' | 'mission' | 'hourly_work'>('all');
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
  const [localYear, setLocalYear] = useState(today.year);
  const [localMonth, setLocalMonth] = useState(today.month);
  const [selectedDay, setSelectedDay] = useState(today.day);

  const selectedYear = propYear !== undefined ? propYear : localYear;
  const selectedMonth = propMonth !== undefined ? propMonth : localMonth;

  const setSelectedYearAndMonth = (y: number, m: number) => {
    if (onMonthChange) {
      onMonthChange(y, m);
    } else {
      setLocalYear(y);
      setLocalMonth(m);
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOverride, setEditingOverride] = useState<DayOverride | undefined>(undefined);
  const [modalInitialAction, setModalInitialAction] = useState<
    'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'mission' | 'note'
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

      if (initialTarget?.year || initialTarget?.month) {
        setSelectedYearAndMonth(
          initialTarget?.year || selectedYear,
          initialTarget?.month || selectedMonth
        );
      }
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
      setSelectedYearAndMonth(selectedYear - 1, 12);
    } else {
      setSelectedYearAndMonth(selectedYear, selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedYearAndMonth(selectedYear + 1, 1);
    } else {
      setSelectedYearAndMonth(selectedYear, selectedMonth + 1);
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
    setSelectedYearAndMonth(override.jalaliYear, override.jalaliMonth);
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
                  {getPatternSummaryLabel(getPatternForDate(activeProfile, today).patternSteps)}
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
                                {getPatternSummaryLabel(getPatternForDate(p, today).patternSteps)}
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

      {/* 2. Top Banner (Calendar Management & Swaps) */}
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

          {/* View Mode Toggle: Interactive Calendar vs Event List */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-white dark:bg-slate-700 text-blue-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="مشاهده به صورت تقویم ماهانه"
            >
              <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>تقویم ماهانه</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-blue-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="مشاهده لیست کامل جابجایی‌ها و مرخصی‌ها با فیلترها"
            >
              <List className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>لیست رویدادها ({toPersianDigits(profileOverrides.length)})</span>
            </button>
          </div>
        </div>

        {/* Month Navigation & Action Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 flex-wrap gap-2">
          {/* Month Switcher + Today button */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <button
                onClick={handleNextMonth}
                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition cursor-pointer"
                title="ماه بعد"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-xs font-black text-slate-900 dark:text-white px-2">
                {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
              </span>
              <button
                onClick={handlePrevMonth}
                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition cursor-pointer"
                title="ماه قبل"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedYearAndMonth(today.year, today.month);
                setSelectedDay(today.day);
              }}
              className="px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer border border-slate-200 dark:border-slate-700"
              title="بازگشت سریع به امروز"
            >
              برو به امروز ({toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]})
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-2xl border border-slate-200 dark:border-slate-700 transition cursor-pointer"
              title="مشاهده گزارش رسمی، مأموریت‌ها و خروجی PDF"
            >
              <FileText className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              <span>گزارش رسمی و احکام</span>
            </button>
            <button
              onClick={() => handleOpenAddForDate(selectedDay || today.day)}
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

          {/* Calendar Guide / Legend (علائم اختصاری نوبت‌ها مشابه تقویم الگو) */}
          <div className="space-y-2 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-[11px]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-slate-600 dark:text-slate-300 ml-1">علائم اختصاری نوبت‌ها:</span>
              <span className="inline-flex items-center gap-1 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 px-2 py-0.5 rounded-lg font-black" title="شیفت روزکار">
                <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black">ر</span>
                <span>روزکار</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-blue-100 dark:bg-blue-950/80 text-blue-950 dark:text-blue-200 px-2 py-0.5 rounded-lg font-black" title="شیفت شب‌کار">
                <span className="w-4 h-4 rounded-full bg-blue-900 text-white flex items-center justify-center text-[10px] font-black">ش</span>
                <span>شب‌کار</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 px-2 py-0.5 rounded-lg font-black" title="شیفت عصرکار">
                <span className="w-4 h-4 rounded-full bg-amber-600 text-white flex items-center justify-center text-[10px] font-black">ع</span>
                <span>عصرکار</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-cyan-100 dark:bg-cyan-950/80 text-cyan-900 dark:text-cyan-200 px-2 py-0.5 rounded-lg font-black" title="استراحت و آف">
                <span className="w-4 h-4 rounded-full bg-cyan-600 text-white flex items-center justify-center text-[10px] font-black">ا</span>
                <span>استراحت</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-purple-100 dark:bg-purple-950/80 text-purple-900 dark:text-purple-200 px-2 py-0.5 rounded-lg font-black" title="شیفت ۲۴ ساعته">
                <span className="px-1.5 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[9px] font-black font-mono">۲۴</span>
                <span>۲۴ ساعته</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-pink-100 dark:bg-pink-950/80 text-pink-900 dark:text-pink-200 px-2 py-0.5 rounded-lg font-black" title="مرخصی">
                <span className="w-4 h-4 rounded-full bg-pink-600 text-white flex items-center justify-center text-[10px] font-black">م</span>
                <span>مرخصی</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-yellow-100 dark:bg-yellow-950/80 text-yellow-900 dark:text-yellow-200 px-2 py-0.5 rounded-lg font-black" title="جابجایی شیفت">
                <span className="w-4 h-4 rounded-full bg-yellow-600 text-white flex items-center justify-center text-[10px] font-black">ج</span>
                <span>جابجایی</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-orange-100 dark:bg-orange-950/80 text-orange-900 dark:text-orange-200 px-2 py-0.5 rounded-lg font-black" title="اضافه‌کاری">
                <span className="px-1 h-4 rounded-full bg-orange-600 text-white flex items-center justify-center text-[9px] font-black">اض</span>
                <span>اضافه‌کاری</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-rose-100 dark:bg-rose-950/80 text-rose-950 dark:text-rose-200 px-2 py-0.5 rounded-lg font-black" title="مأموریت اداری و کاری">
                <span className="px-1 h-4 rounded-full bg-rose-800 text-white flex items-center justify-center text-[9px] font-black">ما</span>
                <span>مأموریت</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-sky-100 dark:bg-sky-950/80 text-sky-900 dark:text-sky-200 px-2 py-0.5 rounded-lg font-black" title="پاس ساعتی و کارکرد موظف">
                <span className="w-4 h-4 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px] font-black">س</span>
                <span>پاس ساعتی</span>
              </span>
            </div>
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
                      : dayOverride?.type === 'mission'
                      ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 ring-1 ring-rose-400/50'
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
                              const relatedIds = findRelatedOverrideIds(dayOverride.id, dayOverrides);
                              onDeleteOverride(relatedIds.length === 1 ? relatedIds[0] : relatedIds);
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

                  {/* Override tag or scheduled shift with clear shorthand letter symbols */}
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
                            ? 'bg-amber-500 text-slate-950 font-black'
                            : dayOverride.type === 'mission'
                            ? 'bg-rose-800 text-white'
                            : dayOverride.type === 'hourly_work'
                            ? 'bg-sky-600 text-white'
                            : 'bg-blue-900 text-white'
                        }`}
                      >
                        {dayOverride.type === 'leave'
                          ? `✈️ مرخصی ${dayOverride.hasSubstitute ? `(جانشین: ${resolveSubstituteName(dayOverride, profiles)})` : '(بدون جانشین)'}`
                          : isOvertimeTake
                          ? `⚡ اضافه‌کار (بجای ${resolveSwapPersonName(dayOverride, profiles)})`
                          : isGiveShiftOff
                          ? `🏖️ آف جابجایی (بجای من: ${resolveSwapPersonName(dayOverride, profiles)})`
                          : dayOverride.type === 'swap'
                          ? `🔄 جابجایی: ${resolveSwapPersonName(dayOverride, profiles)}`
                          : dayOverride.type === 'mission'
                          ? `🏢 مأموریت کاری`
                          : dayOverride.type === 'hourly_work'
                          ? `⏱️ پاس ساعتی (${toPersianDigits(dayOverride.neutralWorkHours || 0)}س)`
                          : '📝 یادداشت'}
                      </div>

                      {/* Display current active shift under the swap with shortCode letter circle */}
                      <div
                        className="text-[8.5px] sm:text-[9px] font-black px-1.5 py-0.5 rounded-lg text-white truncate text-center shadow-2xs flex items-center justify-center gap-1"
                        style={{ backgroundColor: resolvedShift.displayColor }}
                        title={`${resolvedShift.codeDescription}: ${resolvedShift.displayTitle}`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white/30 flex items-center justify-center text-[9px] font-black shrink-0">
                          {resolvedShift.shortCode}
                        </span>
                        <span className="truncate">
                          {getCalendarPillTitle(resolvedShift)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-0.5 text-center">
                      <div
                        className="text-[9px] sm:text-[10px] font-black px-1.5 py-1 rounded-xl text-white truncate shadow-2xs flex items-center justify-center gap-1 transition group-hover:scale-102"
                        style={{ backgroundColor: resolvedShift.displayColor }}
                        title={`${resolvedShift.codeDescription}: ${resolvedShift.displayTitle}`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white/25 flex items-center justify-center text-[10px] font-black shrink-0">
                          {resolvedShift.shortCode}
                        </span>
                        <span className="truncate">
                          {getCalendarPillTitle(resolvedShift)}
                        </span>
                      </div>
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
              onClick={() => setFilterType('mission')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 cursor-pointer ${
                filterType === 'mission'
                  ? 'bg-rose-800 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              <span>🏢 مأموریت</span>
              <span>({toPersianDigits(profileOverrides.filter((o) => o.type === 'mission').length)})</span>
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

            <button
              onClick={() => setFilterType('hourly_work')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 cursor-pointer ${
                filterType === 'hourly_work'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              <span>⏱️ پاس ساعتی</span>
              <span>({toPersianDigits(profileOverrides.filter((o) => o.type === 'hourly_work').length)})</span>
            </button>
          </div>

          {filteredOverrides.length > 0 ? (
            <div className="space-y-3">
              {filteredOverrides.map((item) => {
                const isOvertimeTake =
                  item.type === 'overtime' || (item.type === 'swap' && item.swapDirection === 'take_shift');
                const isGiveShiftOff = item.type === 'swap' && item.swapDirection === 'give_shift';

                const itemResolved = resolveShiftForDate(
                  activeProfile,
                  { year: item.jalaliYear, month: item.jalaliMonth, day: item.jalaliDay },
                  dayOverrides
                );

                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3 hover:border-blue-900 transition-all"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="w-5 h-5 rounded-full text-white text-[10px] font-black flex items-center justify-center shrink-0 shadow-2xs" style={{ backgroundColor: itemResolved.displayColor }} title={`${itemResolved.codeDescription}: ${itemResolved.displayTitle}`}>
                          {itemResolved.shortCode}
                        </span>

                        <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                          <span>
                            {toPersianDigits(item.jalaliDay)} {MONTH_NAMES_FA[item.jalaliMonth - 1]}{' '}
                            {toPersianDigits(item.jalaliYear)}
                          </span>
                        </span>

                        {item.type === 'leave' && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-bold text-[11px] border border-pink-200 dark:border-pink-800">
                            مرخصی {item.leaveType === 'sick' ? 'استعلاجی' : item.leaveType === 'hourly' ? `ساعتی (${toPersianDigits(item.hourlyLeaveHours || 0)} ساعت)` : item.leaveType === 'unpaid' ? 'بدون حقوق' : 'استحقاقی'}
                            {item.hasSubstitute && ` (جانشین: ${resolveSubstituteName(item, profiles)}${item.substituteOvertimeCalculated ? ' - اضافه‌کار جانشینی' : ''})`}
                          </span>
                        )}

                        {item.type === 'mission' && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-bold text-[11px] border border-rose-200 dark:border-rose-800">
                            🏢 مأموریت کاری {item.missionType === 'hourly' ? `(ساعتی: ${toPersianDigits(item.missionHours || 0)} س)` : '(روزانه تمام‌وقت)'}
                            {item.missionDestination ? ` - مقصد: ${item.missionDestination}` : ''}
                          </span>
                        )}

                        {item.type === 'hourly_work' && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-bold text-[11px] border border-sky-200 dark:border-sky-800">
                            ⏱️ پاس ساعتی / کارکرد موظف ({toPersianDigits(item.neutralWorkHours || 0)} ساعت - بدون کسر مرخصی)
                          </span>
                        )}

                        {isOvertimeTake && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-black text-[11px] border border-amber-300 dark:border-amber-700">
                            ⚡ اضافه‌کار بجای {resolveSwapPersonName(item, profiles)} ({toPersianDigits(item.overtimeHours || 12)} ساعت)
                          </span>
                        )}

                        {isGiveShiftOff && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 font-bold text-[11px] border border-sky-200 dark:border-sky-800">
                            🏖️ آف جابجایی (حضور همکار: {resolveSwapPersonName(item, profiles)})
                          </span>
                        )}

                        {!isOvertimeTake && !isGiveShiftOff && item.type === 'swap' && (
                          <span className="px-2.5 py-0.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[11px] border border-amber-200 dark:border-amber-800">
                            🔄 جابجایی با {resolveSwapPersonName(item, profiles)}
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
                            const relatedIds = findRelatedOverrideIds(item.id, dayOverrides);
                            onDeleteOverride(relatedIds.length === 1 ? relatedIds[0] : relatedIds);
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
        allProfiles={profiles}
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
          allProfiles={profiles}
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
