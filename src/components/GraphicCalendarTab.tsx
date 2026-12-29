import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Users,
  Settings,
  Edit2,
  Copy,
  Trash2,
  CalendarCheck2,
  Sparkles,
  List,
  LayoutGrid,
  Check,
  X,
  Sun,
  Moon,
  Sunset,
  Coffee,
  ArrowRightLeft,
  Clock,
  Zap,
  Calendar,
  HeartHandshake,
  Eye,
  Calculator,
  Plane,
  Briefcase,
  Shield,
  Timer,
  BellRing,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  nextJalaliDate,
} from '../utils/jalali';
import { getHolidayForDay, getEventForDay, getEventsForMonth } from '../utils/holidays';
import { getCalendarYearUpdate } from '../utils/calendarUpdates';
import {
  resolveShiftForDate,
  getPatternForDate,
  getPatternSummaryLabel,
  calculateProfileMonthStats,
} from '../utils/patternEngine';
import { PatternEditorModal } from './PatternEditorModal';
import { DayShiftPreviewModal } from './DayShiftPreviewModal';
import { getShiftSymbol } from '../utils/shiftSymbol';

interface GraphicCalendarTabProps {
  profiles: ShiftProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: ShiftProfile) => boolean;
  onDeleteProfile: (id: string) => void;
  dayOverrides: DayOverride[];
  onSaveOverride?: (override: DayOverride) => void;
  onDeleteOverride?: (id: string) => void;
  onNavigateToRosterTab?: () => void;
  onNavigateToSwapsTab?: (
    targetProfileId?: string,
    targetDay?: number,
    targetMonth?: number,
    targetYear?: number,
    targetAction?: 'swap' | 'leave'
  ) => void;
  currentYear?: number;
  currentMonth?: number;
  onMonthChange?: (year: number, month: number) => void;
  onOpenSalaryEstimator?: () => void;
  onOpenAlarmConfig: () => void;
  alarmEnabled: boolean;
  alarmAvailable: boolean;
  alarmDataLoaded: boolean;
  alarmScheduleStatus: string | null;
}

// Helper to get clean pill label (with clear readable text alongside the short letter code)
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
  if (title.includes('۲۴') || title.includes('24') || title.includes('شبانه‌روزی') || title.includes('شبانه روزی')) return '۲۴س';
  if (title.includes('عصر')) return 'عصرکار';
  if (title.includes('شب')) return 'شب‌کار';
  if (title.includes('روز')) return 'روزکار';
  return title;
};

const getShiftIcon = (
  shift: ReturnType<typeof resolveShiftForDate>,
  sizeClass = 'w-7 h-7',
  isHeroLarge = false,
) => {
  switch (getShiftSymbol(shift)) {
    case 'leave': return <CalendarCheck2 className={`${sizeClass} text-white`} />;
    case 'overtime': return <span className="inline-flex items-center text-white"><Clock className={sizeClass} /><span className="font-black">+</span></span>;
    case 'mission': return <Briefcase className={`${sizeClass} text-white`} />;
    case 'off': return <Coffee className={`${sizeClass} text-white`} />;
    case '24h': return isHeroLarge
      ? <div className="flex flex-col items-center leading-none"><Clock className="w-5 h-5 text-white" /><span className="text-[10px] font-black text-amber-300">۲۴س</span></div>
      : <Clock className={`${sizeClass} text-white`} />;
    case 'evening': return <Sunset className={`${sizeClass} text-white`} />;
    case 'night': return <Moon className={`${sizeClass} text-white`} />;
    case 'duty': return <Shield className={`${sizeClass} text-white`} />;
    case 'hourly': return <Timer className={`${sizeClass} text-white`} />;
    case 'day': return <Sun className={`${sizeClass} text-white`} />;
    default: return <Sparkles className={`${sizeClass} text-white`} />;
  }
};

export const GraphicCalendarTab: React.FC<GraphicCalendarTabProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onSaveProfile,
  onDeleteProfile,
  dayOverrides,
  onDeleteOverride,
  onNavigateToRosterTab,
  onNavigateToSwapsTab,
  currentYear: propYear,
  currentMonth: propMonth,
  onMonthChange,
  onOpenSalaryEstimator,
  onOpenAlarmConfig,
  alarmEnabled,
  alarmAvailable,
  alarmDataLoaded,
  alarmScheduleStatus,
}) => {
  const today = getTodayJalali();
  const [localYear, setLocalYear] = useState(today.year);
  const [localMonth, setLocalMonth] = useState(today.month);

  const currentYear = propYear !== undefined ? propYear : localYear;
  const currentMonth = propMonth !== undefined ? propMonth : localMonth;

  const setYearAndMonth = (y: number, m: number) => {
    if (onMonthChange) {
      onMonthChange(y, m);
    } else {
      setLocalYear(y);
      setLocalMonth(m);
    }
  };

  const [profileViewFormat, setProfileViewFormat] = useState<'list' | 'chips'>('list');

  // Modals state
  const [isPatternModalOpen, setIsPatternModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ShiftProfile | null>(null);
  const copyProfile = (profile: ShiftProfile) => {
    const name = window.prompt('نام فرد جدید را وارد کنید:', '');
    if (name === null) return;
    if (!name.trim()) {
      window.alert('نام فرد جدید را وارد کنید.');
      return;
    }
    const pattern = getPatternForDate(profile, today);
    onSaveProfile({
      ...profile,
      id: `profile-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      personName: name.trim(),
      name: `شیفت ${name.trim()}`,
      isSelf: false,
      patternHistory: undefined,
      startYear: pattern.startYear,
      startMonth: pattern.startMonth,
      startDay: pattern.startDay,
      patternSteps: pattern.patternSteps.map(step => ({ ...step })),
      updatedAt: new Date().toISOString(),
    });
  };
  const confirmProfileDeletion = (profile: ShiftProfile) => {
    const owned = dayOverrides.filter(item => item.profileId === profile.id).length;
    const linked = dayOverrides.filter(item => item.profileId !== profile.id &&
      (item.swapPartnerProfileId === profile.id || item.substituteProfileId === profile.id || item.substituteForProfileId === profile.id)).length;
    if (owned || linked) {
      window.alert(`برای «${profile.personName || profile.name}» ${toPersianDigits(owned)} تغییر روز و ${toPersianDigits(linked)} ارتباط با افراد دیگر ثبت شده است. ابتدا تغییرات و ارتباط‌های مربوط را بررسی و حذف کنید؛ سپس دوباره برای حذف فرد اقدام کنید.`);
      return;
    }
    if (window.confirm(`فرد «${profile.personName || profile.name}» و سابقه الگوهای او حذف می‌شود. در صورت انتخاب بودن این فرد، فرد دیگری فعال می‌شود و بیدارباش‌ها بر اساس فرد فعال تنظیم می‌شوند. ادامه می‌دهید؟`)) onDeleteProfile(profile.id);
  };
  const [selectedDayDetails, setSelectedDayDetails] = useState<{
    day: number;
    month: number;
    year: number;
  } | null>(null);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0];

  // Month navigation
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setYearAndMonth(currentYear - 1, 12);
    } else {
      setYearAndMonth(currentYear, currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setYearAndMonth(currentYear + 1, 1);
    } else {
      setYearAndMonth(currentYear, currentMonth + 1);
    }
  };

  const handleGoToToday = () => {
    setYearAndMonth(today.year, today.month);
  };

  const daysInMonth = getDaysInJalaliMonth(currentYear, currentMonth);
  const firstDayWeekdayIndex = getWeekdayIndex({
    year: currentYear,
    month: currentMonth,
    day: 1,
  });

  // Today and Tomorrow shift calculations for tired user hero banner
  const todayShift = useMemo(() => {
    return resolveShiftForDate(activeProfile, { year: today.year, month: today.month, day: today.day }, dayOverrides);
  }, [activeProfile, today, dayOverrides]);

  const tomorrowShift = useMemo(() => {
    return resolveShiftForDate(activeProfile, nextJalaliDate(today), dayOverrides);
  }, [activeProfile, today, dayOverrides]);

  // Monthly breakdown stats for current selected month - unified calculation engine
  const monthStats = useMemo(() => {
    if (!activeProfile) {
      return {
        dayCount: 0,
        nightCount: 0,
        eveningCount: 0,
        count24h: 0,
        offCount: 0,
        leaveCount: 0,
        hourlyLeavesCount: 0,
        hourlyLeaveHours: 0,
        overtimeCount: 0,
        missionCount: 0,
        totalHours: 0,
        totalWorkDays: 0,
      };
    }

    const stats = calculateProfileMonthStats(activeProfile, currentYear, currentMonth, dayOverrides);
    return {
      dayCount: stats.dayShiftsCount,
      nightCount: stats.nightShiftsCount,
      eveningCount: stats.eveningShiftsCount,
      count24h: stats.twentyFourHoursCount,
      offCount: stats.totalOffDays,
      leaveCount: stats.totalLeaves,
      hourlyLeavesCount: stats.hourlyLeavesCount,
      hourlyLeaveHours: stats.hourlyLeaveHours,
      overtimeCount: stats.overtimeDaysCount || (stats.totalOvertimeHours > 0 ? 1 : 0),
      missionCount: stats.missionDaysCount,
      totalHours: stats.totalHours,
      totalWorkDays: stats.totalWorkDays,
    };
  }, [activeProfile, currentYear, currentMonth, dayOverrides]);

  return (
    <div className="space-y-4 pb-20">
      {/* 2. Fatigue-Friendly Hero Banner: Today's Shift & Next Shift at a Glance */}
      <div className="bg-gradient-to-l from-slate-900 via-slate-800 to-blue-950 text-white border border-slate-700/60 rounded-3xl p-4 sm:p-5 shadow-md relative overflow-hidden">
        {/* Subtle decorative glows */}
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Today Shift status */}
          <div className="flex items-center gap-3.5">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg text-white font-black text-xl border border-white/20"
              style={{ backgroundColor: todayShift.displayColor || '#4f46e5' }}
              title={`شیفت امروز: ${todayShift.displayTitle}`}
            >
              {getShiftIcon(todayShift, 'w-7 h-7', true)}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-300">
                  امروز ({toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]}):
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-black shadow-xs flex items-center gap-1.5"
                  style={{
                    backgroundColor: todayShift.displayColor,
                    color: '#ffffff',
                  }}
                >
                  {getShiftIcon(todayShift, 'w-3.5 h-3.5', false)}
                  <span>{todayShift.displayTitle}</span>
                </span>
                {todayShift.override && (
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded-md font-bold">
                    {todayShift.override.type === 'leave'
                      ? 'مرخصی ثبت‌شده'
                      : todayShift.override.type === 'swap'
                      ? 'جابجایی شیفت'
                      : todayShift.override.type === 'overtime'
                      ? 'اضافه‌کاری'
                      : todayShift.override.type === 'mission'
                      ? 'مأموریت'
                      : 'تغییر دستی'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-300 flex-wrap">
                {todayShift.displayTime ? (
                  <span className="flex items-center gap-1 font-mono font-bold text-slate-200">
                    <Clock className="w-3.5 h-3.5 text-sky-400" />
                    <span>ساعت: {todayShift.displayTime}</span>
                  </span>
                ) : todayShift.isOff ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Coffee className="w-3.5 h-3.5" />
                    <span>استراحت کامل / بدون شیفت کاری موظفی</span>
                  </span>
                ) : todayShift.isLeave ? <span>مرخصی</span> : <span>ساعت شیفت مشخص نشده است</span>}
                <span className="text-slate-400 text-[11px]">
                  • نوبت فعال: {activeProfile.personName}
                </span>
              </div>
              <button type="button" onClick={onOpenAlarmConfig} className="mt-2 flex max-w-full items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-3 py-2 text-right text-xs font-bold text-slate-100">
                <BellRing className="h-4 w-4 shrink-0 text-sky-300" />
                <span>{!alarmAvailable ? 'بیدارباش خودکار در نسخه اندروید' : !alarmDataLoaded ? 'در حال بررسی بیدارباش' : !alarmEnabled ? 'بیدارباش خودکار: خاموش' : alarmScheduleStatus ? 'بیدارباش نیاز به بررسی دارد' : 'تنظیم بیدارباش خودکار: روشن'}</span>
                <span className="text-sky-300">تنظیمات</span>
              </button>
              {alarmAvailable && alarmDataLoaded && alarmEnabled && alarmScheduleStatus && <p role="status" className="mt-1 text-xs text-amber-200">{alarmScheduleStatus}</p>}

              {/* Tomorrow quick preview */}
              <div className="text-xs text-slate-300 pt-1 flex items-center gap-2 flex-wrap">
                <span className="text-slate-300 font-bold">نوبت فردا:</span>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black shadow-xs"
                  style={{
                    backgroundColor: tomorrowShift.displayColor || '#475569',
                    color: '#ffffff',
                  }}
                >
                  {getShiftIcon(tomorrowShift, 'w-3.5 h-3.5', false)}
                  <span>{tomorrowShift.displayTitle}</span>
                </span>
                {tomorrowShift.displayTime ? (
                  <span className="font-mono text-[11px] text-slate-300 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-sky-400" />
                    <span>ساعت: {tomorrowShift.displayTime}</span>
                  </span>
                ) : tomorrowShift.isOff ? (
                  <span className="text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                    <Coffee className="w-3 h-3 text-emerald-400" />
                    <span>استراحت کامل</span>
                  </span>
                ) : tomorrowShift.isLeave ? <span>مرخصی</span> : <span>ساعت شیفت مشخص نشده است</span>}
              </div>
            </div>
          </div>

          {/* Quick fatigue-friendly actions */}
          <div className="flex items-center gap-2 flex-wrap border-t md:border-t-0 border-slate-700/60 pt-3 md:pt-0">
            <button
              type="button"
              onClick={() =>
                setSelectedDayDetails({
                  day: today.day,
                  month: today.month,
                  year: today.year,
                })
              }
              className="px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white transition cursor-pointer border border-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs"
              title="مشاهده مشخصات شیفت امروز و سایر همکاران"
            >
              <Eye className="w-4 h-4 text-sky-400" />
              <span>مشاهده شیفت امروز</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Multi-Profile Selector & Management Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-3.5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span>افراد و الگوهای شیفت ({toPersianDigits(profiles.length)} نفر):</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {/* View Mode Toggle: List vs Chips */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setProfileViewFormat('list')}
                className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                  profileViewFormat === 'list'
                    ? 'bg-white dark:bg-slate-700 text-blue-900 dark:text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                title="نمایش افراد به صورت لیستی"
              >
                <List className="w-3.5 h-3.5" />
                <span className="text-[10px] hidden sm:inline">لیستی</span>
              </button>
              <button
                type="button"
                onClick={() => setProfileViewFormat('chips')}
                className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                  profileViewFormat === 'chips'
                    ? 'bg-white dark:bg-slate-700 text-blue-900 dark:text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                title="نمایش افراد به صورت کارتی افقی"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="text-[10px] hidden sm:inline">افقی</span>
              </button>
            </div>

            <button
              onClick={() => {
                setEditingProfile(activeProfile);
                setIsPatternModalOpen(true);
              }}
              className="px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>ویرایش الگوی {activeProfile?.personName || 'فعلی'}</span>
            </button>

            <button
              onClick={() => {
                setEditingProfile(null);
                setIsPatternModalOpen(true);
              }}
              className="px-3 py-1 text-[11px] font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ تعریف فرد / الگوی جدید</span>
            </button>
          </div>
        </div>

        {/* 1. List View for Individuals in Pattern Calendar */}
        {profileViewFormat === 'list' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
            {profiles.map((p) => {
              const isSelected = p.id === activeProfile.id;
              const patternSummary = getPatternSummaryLabel(getPatternForDate(p, today).patternSteps);
              const pOverridesCount = dayOverrides.filter((o) => o.profileId === p.id).length;
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectProfile(p.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-blue-900 text-white border-blue-900 shadow-md ring-2 ring-blue-900/30 dark:ring-sky-500/40'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs border border-white/40"
                      style={{ backgroundColor: p.color || '#3b82f6' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-xs truncate">
                          {p.personName || p.name}
                        </span>
                        {p.isSelf && (
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-sky-300'
                          }`}>
                            خودم
                          </span>
                        )}
                      </div>
                      <div className={`text-[10px] truncate mt-0.5 ${
                        isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                      }`}>
                        {patternSummary}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={(event) => { event.stopPropagation(); copyProfile(p); }} className="p-1.5 rounded-lg hover:bg-white/20 transition" title="کپی الگو برای فرد جدید" aria-label={`کپی الگوی ${p.personName || p.name}`}><Copy className="w-3.5 h-3.5" /></button>
                    {pOverridesCount > 0 && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-lg font-bold font-mono ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200'
                      }`} title="تعداد جابجایی یا مرخصی">
                        {toPersianDigits(pOverridesCount)} تغییر
                      </span>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProfile(p);
                        setIsPatternModalOpen(true);
                      }}
                      className={`p-1.5 rounded-lg hover:bg-white/20 transition cursor-pointer ${
                        isSelected ? 'text-white' : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                      title="ویرایش این الگو"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {profiles.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmProfileDeletion(p);
                        }}
                        className={`p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-300 transition cursor-pointer ${
                          isSelected ? 'text-rose-200' : 'text-slate-400 hover:text-rose-500'
                        }`}
                        title="حذف این الگو"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Horizontal Chips view */
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {profiles.map((p) => {
              const isSelected = p.id === activeProfile.id;
              const patternSummary = getPatternSummaryLabel(getPatternForDate(p, today).patternSteps);
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl transition-all shrink-0 border ${
                    isSelected
                      ? 'bg-blue-900 text-white border-blue-900 shadow-md ring-2 ring-blue-900/30 dark:ring-sky-500/40'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <button
                    onClick={() => onSelectProfile(p.id)}
                    className="text-right cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                        style={{ backgroundColor: p.color }}
                      />
                      <span>{p.personName || p.name}</span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded-md font-bold truncate max-w-[130px] ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {patternSummary}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-0.5 mr-1 border-r border-slate-200 dark:border-slate-700/60 pr-1">
                    <button type="button" onClick={(event) => { event.stopPropagation(); copyProfile(p); }} className="p-1 rounded-lg hover:bg-white/20 transition" title="کپی الگو برای فرد جدید" aria-label={`کپی الگوی ${p.personName || p.name}`}><Copy className="w-3 h-3" /></button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProfile(p);
                        setIsPatternModalOpen(true);
                      }}
                      className={`p-1 rounded-lg hover:bg-white/20 transition cursor-pointer ${
                        isSelected ? 'text-white' : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                      title="ویرایش این الگو"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>

                    {profiles.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmProfileDeletion(p);
                        }}
                        className={`p-1 rounded-lg hover:bg-rose-500/20 text-rose-300 transition cursor-pointer ${
                          isSelected ? 'text-rose-200' : 'text-slate-400 hover:text-rose-500'
                        }`}
                        title="حذف این الگو"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Main Graphic Calendar Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
        {/* Navigation Top */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleNextMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="ماه بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h2 className="text-base font-black text-slate-900 dark:text-white px-2">
              {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
            </h2>
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="ماه قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGoToToday}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              برو به امروز ({toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]})
            </button>
          </div>
        </div>

        {/* Monthly Breakdown Stats for Tired Worker */}
        <div className="flex items-center gap-2 flex-wrap bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs">
          <span className="font-bold text-slate-600 dark:text-slate-300 text-[11px] px-1">
            خلاصه شیفت‌های {MONTH_NAMES_FA[currentMonth - 1]}:
          </span>
          {monthStats.dayCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-black text-[11px] border border-emerald-200 dark:border-emerald-800/60 shadow-2xs">
              <Sun className="w-3 h-3 text-emerald-600" />
              <span>{toPersianDigits(monthStats.dayCount)} روزکار</span>
            </span>
          )}
          {monthStats.nightCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-black text-[11px] border border-blue-200 dark:border-blue-800/60 shadow-2xs">
              <Moon className="w-3 h-3 text-blue-600" />
              <span>{toPersianDigits(monthStats.nightCount)} شب‌کار</span>
            </span>
          )}
          {monthStats.eveningCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-black text-[11px] border border-amber-200 dark:border-amber-800/60 shadow-2xs">
              <Sunset className="w-3 h-3 text-amber-600" />
              <span>{toPersianDigits(monthStats.eveningCount)} عصرکار</span>
            </span>
          )}
          {monthStats.count24h > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200 font-black text-[11px] border border-purple-200 dark:border-purple-800/60 shadow-2xs">
              <Clock className="w-3 h-3 text-purple-600" />
              <span>{toPersianDigits(monthStats.count24h)} نوبت ۲۴س</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 font-black text-[11px] border border-cyan-200 dark:border-cyan-800/60 shadow-2xs">
            <Coffee className="w-3 h-3 text-cyan-600" />
            <span>{toPersianDigits(monthStats.offCount)} روز استراحت</span>
          </span>
          {monthStats.leaveCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-pink-50 dark:bg-pink-950/60 text-pink-800 dark:text-pink-300 font-black text-[11px] border border-pink-200 dark:border-pink-800/60 shadow-2xs">
              <Plane className="w-3 h-3 text-pink-600" />
              <span>{toPersianDigits(monthStats.leaveCount)} مرخصی</span>
            </span>
          )}
          {monthStats.overtimeCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 font-black text-[11px] border border-orange-200 dark:border-orange-800/60 shadow-2xs">
              <Zap className="w-3 h-3 text-orange-600" />
              <span>{toPersianDigits(monthStats.overtimeCount)} اضافه‌کار</span>
            </span>
          )}
          {monthStats.missionCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-black text-[11px] border border-rose-200 dark:border-rose-800/60 shadow-2xs">
              <Briefcase className="w-3 h-3 text-rose-700" />
              <span>{toPersianDigits(monthStats.missionCount)} روز مأموریت</span>
            </span>
          )}
          {monthStats.hourlyLeavesCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-pink-50 dark:bg-pink-950/60 text-pink-800 dark:text-pink-300 font-black text-[11px] border border-pink-200 dark:border-pink-800/60 shadow-2xs">
              <Plane className="w-3 h-3 text-pink-600" />
              <span>{toPersianDigits(monthStats.hourlyLeavesCount)} مرخصی ساعتی ({toPersianDigits(monthStats.hourlyLeaveHours)}س)</span>
            </span>
          )}
          {monthStats.totalHours > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 font-black text-[11px] border border-indigo-200 dark:border-indigo-800/60 shadow-2xs">
              <Clock className="w-3 h-3 text-indigo-600" />
              <span>{toPersianDigits(monthStats.totalHours)} ساعت کارکرد</span>
            </span>
          )}
          {onOpenSalaryEstimator && (
            <button
              type="button"
              onClick={onOpenSalaryEstimator}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-black text-[11px] border border-emerald-300 dark:border-emerald-700 shadow-2xs cursor-pointer transition mr-auto"
              title="محاسبه حقوق و مزایای نوبت‌کاری با استخراج از تقویم"
            >
              <Calculator className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>برآورد حقوق ماه</span>
            </button>
          )}
        </div>

        {/* Calendar Weekday Names */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-black text-slate-400 py-1">
          {WEEKDAY_SHORT_FA.map((w, idx) => (
            <div
              key={idx}
              className={`p-1.5 rounded-xl ${
                idx === 6 ? 'text-rose-500 font-black' : ''
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Calendar Guide / Legend */}
        <div className="space-y-2 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-[11px]">
          {/* Row 1: Short Symbols Guide */}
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

          {/* Row 2: Status distinction */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[10px]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium">
                <span className="w-2 h-2 rounded-full bg-blue-600" />
                <span>رنگ اختصاصی هر نوبت طبق الگو</span>
              </span>
              <span className="inline-flex items-center gap-1.5 bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded-lg border border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-200 font-black shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span>کادر طلایی = تغییرات (جابجایی / مرخصی)</span>
              </span>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 hidden md:inline">
              💡 روی هر روز کلیک کنید تا مشخصات کامل نمایش داده شود
            </span>
          </div>
        </div>

        {/* 3. Monthly Days Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2.5">
          {/* Empty cells before start of month */}
          {Array.from({ length: firstDayWeekdayIndex }).map((_, idx) => (
            <div
              key={`empty-${idx}`}
              className="min-h-[78px] sm:min-h-[96px] rounded-2xl bg-slate-50/40 dark:bg-slate-800/20 border border-dashed border-slate-200 dark:border-slate-800/40"
            />
          ))}

          {/* Days */}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const targetDate = {
              year: currentYear,
              month: currentMonth,
              day,
            };
            const resolved = resolveShiftForDate(
              activeProfile,
              targetDate,
              dayOverrides
            );
            const holiday = getHolidayForDay(currentMonth, day, currentYear);
            const event = getEventForDay(currentMonth, day, currentYear);
            const isFriday = (firstDayWeekdayIndex + idx) % 7 === 6;
            const isRedDay = isFriday || !!holiday;
            const isToday =
              today.year === currentYear &&
              today.month === currentMonth &&
              today.day === day;
            const hasOverride = !!resolved.override;

            return (
              <button
                key={`day-${day}`}
                onClick={() =>
                  setSelectedDayDetails({
                    day,
                    month: currentMonth,
                    year: currentYear,
                  })
                }
                className={`relative min-h-[86px] sm:min-h-[106px] p-1.5 sm:p-2.5 rounded-2xl text-right transition-all flex flex-col justify-between border cursor-pointer group hover:scale-[1.02] hover:shadow-md ${
                  hasOverride
                    ? 'ring-2 ring-amber-500/90 dark:ring-amber-400/90 shadow-md border-amber-400 dark:border-amber-500'
                    : isToday
                    ? 'ring-2 ring-blue-500 shadow-md'
                    : ''
                }`}
                style={{
                  backgroundColor: `${resolved.displayColor}18`, // Opacity matching real resulting shift
                  borderColor: hasOverride
                    ? '#f59e0b'
                    : isToday
                    ? '#3b82f6'
                    : isRedDay
                    ? '#f87171'
                    : `${resolved.displayColor}55`,
                }}
              >
                {/* Day Header: Number + Today indicator + Holiday */}
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-xs sm:text-sm font-black font-mono ${
                        isRedDay
                          ? 'text-rose-600 dark:text-rose-400 font-black'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {toPersianDigits(day)}
                    </span>
                    {isToday && (
                      <span className="text-[8px] font-bold text-blue-800 dark:text-sky-300 bg-blue-100 dark:bg-blue-950/80 px-1 py-0.2 rounded">
                        امروز
                      </span>
                    )}
                  </div>

                  {/* Holiday / Event Indicator */}
                  {holiday ? (
                    <span
                      className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-black bg-rose-600 text-white shadow-2xs truncate max-w-[55px] sm:max-w-[70px]"
                      title={holiday.title}
                    >
                      {holiday.title}
                    </span>
                  ) : event ? (
                    <span
                      className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 truncate max-w-[55px] sm:max-w-[70px]"
                      title={event.title}
                    >
                      {event.title}
                    </span>
                  ) : null}
                </div>

                {/* Shift Pill / Content (شامل دایره حرف اختصاری و عنوان نوبت) */}
                <div className="space-y-1 w-full my-auto">
                  <div
                    className="text-[10px] sm:text-[11px] font-black px-1.5 py-0.5 rounded-lg text-white truncate shadow-2xs flex items-center justify-center gap-1 text-center"
                    style={{
                      backgroundColor: resolved.displayColor,
                    }}
                    title={`${resolved.codeDescription}: ${resolved.displayTitle}`}
                  >
                    <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-white/25 flex items-center justify-center text-[9px] sm:text-[10px] font-black shrink-0">
                      {resolved.shortCode}
                    </span>
                    <span className="truncate">{getCalendarPillTitle(resolved)}</span>
                  </div>

                  {resolved.displayTime && !resolved.isOff && (
                    <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                      {resolved.displayTime}
                    </div>
                  )}

                  {resolved.override && (
                    <div className="text-[8.5px] sm:text-[9px] font-black text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/80 px-1 py-0.5 rounded-md truncate border border-amber-300 dark:border-amber-700 shadow-2xs flex items-center justify-center gap-0.5">
                      {resolved.override.type === 'leave' && (
                        <span>🗓️ مرخصی {resolved.override.leaveType === 'hourly' ? '(ساعتی)' : ''}</span>
                      )}
                      {resolved.override.type === 'swap' && (
                        <span>
                          {resolved.isOff
                            ? `🏖️ آف (${resolved.override.swapPerson || 'همکار'})`
                            : `🔄 با ${resolved.override.swapPerson || 'همکار'}`}
                        </span>
                      )}
                      {resolved.override.type === 'overtime' && (
                        <span>🕒+ اضافه‌کار {resolved.override.overtimeHours ? `(${toPersianDigits(resolved.override.overtimeHours)}س)` : ''}</span>
                      )}
                      {resolved.override.type === 'hourly_work' && <span>⏱️ ساعتی</span>}
                      {resolved.override.type === 'mission' && <span>🏢 مأموریت</span>}
                      {resolved.override.type === 'note' && <span>📝 تغییر نوبت</span>}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* 4. Month Occasions & Holidays List (بزرگ‌تر، استاندارد موبایل و بدون اسکرول اجباری) */}
        {(() => {
          const monthEvents = getEventsForMonth(currentMonth, currentYear);
          if (monthEvents.length === 0) return null;
          const holidayCount = monthEvents.filter((e) => e.isHoliday).length;

          return (
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-black text-slate-800 dark:text-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-sky-400 flex items-center justify-center">
                    <CalendarCheck2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs sm:text-sm font-black">
                      مناسبت‌ها و تعطیلات {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                    </span>
                    <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 block sm:inline sm:mr-2">
                      ({toPersianDigits(monthEvents.length)} مناسبت، {toPersianDigits(holidayCount)} روز تعطیل رسمی)
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {getCalendarYearUpdate(currentYear)
                  ? `مناسبت‌های قمری از آخرین داده دریافت‌شده نمایش داده می‌شوند؛ تاریخ بررسی: ${getCalendarYearUpdate(currentYear)?.reviewedAt}. تعطیلی‌های اعلام‌شده بعدی را نیز بررسی کنید.`
                  : 'برای این سال هنوز اطلاعات قمری بررسی‌شده دریافت نشده است؛ مناسبت‌ها و تعطیلی‌ها را با تقویم رسمی بررسی کنید.'}
              </p>

              {/* Grid Layout - No cramped max-h-28 box, standard readable layout for mobile and desktop */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                {monthEvents.map((ev, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-2xl flex items-center justify-between gap-2.5 border transition-all ${
                      ev.isHoliday
                        ? 'bg-rose-50/90 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 shadow-2xs'
                        : 'bg-slate-50/90 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className={`text-[11px] font-mono font-black px-2 py-1 rounded-xl shrink-0 text-center ${
                          ev.isHoliday
                            ? 'bg-rose-600 text-white'
                            : 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600'
                        }`}
                      >
                        {toPersianDigits(ev.day)} {MONTH_NAMES_FA[currentMonth - 1]}
                      </span>
                      <span className="text-xs font-semibold leading-relaxed truncate" title={ev.title}>
                        {ev.title}
                      </span>
                    </div>

                    {ev.isHoliday && (
                      <span className="text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-lg font-black shrink-0 shadow-2xs">
                        تعطیل
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Modals */}
      {isPatternModalOpen && (
        <PatternEditorModal
          key={editingProfile ? editingProfile.id : 'new-profile'}
          isOpen={isPatternModalOpen}
          onClose={() => {
            setIsPatternModalOpen(false);
            setEditingProfile(null);
          }}
          initialProfile={editingProfile}
          onSave={(savedProfile) => {
            if (!onSaveProfile(savedProfile)) return false;
            setIsPatternModalOpen(false);
            setEditingProfile(null);
            return true;
          }}
        />
      )}

      {selectedDayDetails && (
        <DayShiftPreviewModal
          isOpen={!!selectedDayDetails}
          onClose={() => setSelectedDayDetails(null)}
          year={selectedDayDetails.year}
          month={selectedDayDetails.month}
          day={selectedDayDetails.day}
          activeProfile={activeProfile}
          allProfiles={profiles}
          dayOverrides={dayOverrides}
          onNavigateToRoster={() => {
            setSelectedDayDetails(null);
            if (onNavigateToRosterTab) onNavigateToRosterTab();
          }}
          onNavigateToSwaps={onNavigateToSwapsTab}
          onDeleteOverride={onDeleteOverride}
        />
      )}
    </div>
  );
};
