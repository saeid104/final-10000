import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Users,
  Settings,
  Edit2,
  Trash2,
  CalendarCheck2,
  Sparkles,
  List,
  LayoutGrid,
  Check,
  Maximize2,
  X,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
} from '../utils/jalali';
import { getHolidayForDay, getEventForDay, getEventsForMonth } from '../utils/holidays';
import {
  resolveShiftForDate,
  getPatternSummaryLabel,
} from '../utils/patternEngine';
import { PatternEditorModal } from './PatternEditorModal';
import { DayShiftPreviewModal } from './DayShiftPreviewModal';

interface GraphicCalendarTabProps {
  profiles: ShiftProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: ShiftProfile) => void;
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
}

export const GraphicCalendarTab: React.FC<GraphicCalendarTabProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onSaveProfile,
  onDeleteProfile,
  dayOverrides,
  onNavigateToRosterTab,
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);
  const [profileViewFormat, setProfileViewFormat] = useState<'list' | 'chips'>('list');

  // Modals state
  const [isPatternModalOpen, setIsPatternModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ShiftProfile | null>(null);
  const [selectedDayDetails, setSelectedDayDetails] = useState<number | null>(null);
  const [isEventsFullscreenModalOpen, setIsEventsFullscreenModalOpen] = useState(false);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0];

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
  const firstDayWeekdayIndex = getWeekdayIndex({
    year: currentYear,
    month: currentMonth,
    day: 1,
  });

  return (
    <div className="space-y-4 pb-20">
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
              const patternSummary = getPatternSummaryLabel(p.patternSteps);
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
                          if (window.confirm(`آیا از حذف الگوی شیفت «${p.personName || p.name}» اطمینان دارید؟`)) {
                            onDeleteProfile(p.id);
                          }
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
              const patternSummary = getPatternSummaryLabel(p.patternSteps);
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
                          if (window.confirm(`آیا از حذف الگوی شیفت «${p.personName || p.name}» اطمینان دارید؟`)) {
                            onDeleteProfile(p.id);
                          }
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

      {/* 2. Main Graphic Calendar Container */}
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
        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-500 dark:text-slate-400">راهنمای نوبت‌کاری:</span>
            <span className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              <span>نوبت بر اساس الگو</span>
            </span>
            <span className="inline-flex items-center gap-1.5 bg-amber-100 dark:bg-amber-950/80 px-2.5 py-1 rounded-xl border border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-200 font-black shadow-2xs">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              <span>تغییر یافته (جابجایی / مرخصی)</span>
            </span>
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 hidden md:inline">
            🔒 حالت فقط استعلام و مشاهده (بدون امکان تغییر)
          </span>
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
                onClick={() => setSelectedDayDetails(day)}
                className={`relative min-h-[86px] sm:min-h-[106px] p-2 sm:p-2.5 rounded-2xl text-right transition-all flex flex-col justify-between border cursor-pointer group hover:scale-[1.02] hover:shadow-md ${
                  hasOverride
                    ? 'ring-2 ring-amber-500 dark:ring-amber-400 shadow-md border-amber-400 dark:border-amber-500 bg-amber-50/50 dark:bg-amber-950/30'
                    : isToday
                    ? 'ring-2 ring-blue-500 shadow-md'
                    : ''
                }`}
                style={{
                  backgroundColor: hasOverride
                    ? undefined
                    : `${resolved.displayColor}18`, // 10% opacity background
                  borderColor: hasOverride
                    ? '#f59e0b'
                    : isToday
                    ? '#3b82f6'
                    : isRedDay
                    ? '#f87171'
                    : `${resolved.displayColor}55`,
                }}
              >
                {/* Day Header: Number + Badges */}
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs sm:text-sm font-black font-mono ${
                      isRedDay
                        ? 'text-rose-600 dark:text-rose-400 font-black'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {toPersianDigits(day)}
                  </span>

                  {/* Holiday / Event Indicator */}
                  {holiday ? (
                    <span
                      className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-black bg-rose-600 text-white shadow-2xs truncate max-w-[65px]"
                      title={holiday.title}
                    >
                      {holiday.title}
                    </span>
                  ) : event ? (
                    <span
                      className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 truncate max-w-[65px]"
                      title={event.title}
                    >
                      {event.title}
                    </span>
                  ) : null}
                </div>

                {/* Shift Pill / Content */}
                <div className="space-y-1 w-full my-auto">
                  <div
                    className={`text-[10px] sm:text-[11px] font-black px-1.5 py-0.5 rounded-lg text-white truncate shadow-2xs ${
                      hasOverride ? 'bg-amber-600' : ''
                    }`}
                    style={{
                      backgroundColor: hasOverride ? '#d97706' : resolved.displayColor,
                    }}
                  >
                    {resolved.displayTitle}
                  </div>

                  {resolved.displayTime && !resolved.isOff && (
                    <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                      {resolved.displayTime}
                    </div>
                  )}

                  {resolved.override && (
                    <div className="text-[9px] font-black text-white px-1.5 py-0.5 rounded-md truncate bg-amber-500 dark:bg-amber-600 shadow-2xs flex items-center justify-center gap-1">
                      {resolved.override.type === 'leave' && '✈️ مرخصی'}
                      {resolved.override.type === 'swap' && '🔄 جابجایی'}
                      {resolved.override.type === 'note' && '📝 تغییر نوبت'}
                    </div>
                  )}
                </div>

                {/* Today Indicator */}
                {isToday && (
                  <span className="text-[8px] sm:text-[9px] font-bold text-blue-800 dark:text-sky-400 block text-center bg-blue-100 dark:bg-blue-950/80 rounded-md py-0.5 mt-0.5">
                    امروز
                  </span>
                )}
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

                <button
                  type="button"
                  onClick={() => setIsEventsFullscreenModalOpen(true)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-blue-800 dark:hover:text-sky-400 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                  title="مشاهده تمام‌صفحه مناسبت‌ها"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>نمایش تمام‌صفحه</span>
                </button>
              </div>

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

      {/* Fullscreen Month Events Modal */}
      {isEventsFullscreenModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in"
          onClick={() => setIsEventsFullscreenModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col text-slate-800 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500 text-white flex items-center justify-center font-bold shadow-xs">
                  <CalendarCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    تمام مناسبت‌ها و تعطیلات رسمی {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    نمایش کامل روزها و تعطیلات تقویم رسمی
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEventsFullscreenModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-3 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {getEventsForMonth(currentMonth, currentYear).map((ev, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-2xl flex items-center justify-between gap-3 border ${
                      ev.isHoliday
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-200 dark:border-rose-900/80 font-black'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`text-xs font-mono font-black px-2.5 py-1 rounded-xl shrink-0 ${
                          ev.isHoliday
                            ? 'bg-rose-600 text-white shadow-2xs'
                            : 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-600'
                        }`}
                      >
                        {toPersianDigits(ev.day)} {MONTH_NAMES_FA[currentMonth - 1]}
                      </span>
                      <span className="text-xs sm:text-sm leading-relaxed">{ev.title}</span>
                    </div>

                    {ev.isHoliday && (
                      <span className="text-[11px] bg-rose-600 text-white px-2.5 py-0.5 rounded-lg font-black shrink-0 shadow-2xs">
                        تعطیل رسمی
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsEventsFullscreenModalOpen(false)}
                className="px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs rounded-xl hover:opacity-90 transition cursor-pointer"
              >
                بستن پنجره
              </button>
            </div>
          </div>
        </div>
      )}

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
            onSaveProfile(savedProfile);
            setIsPatternModalOpen(false);
            setEditingProfile(null);
          }}
        />
      )}

      {selectedDayDetails && (
        <DayShiftPreviewModal
          isOpen={!!selectedDayDetails}
          onClose={() => setSelectedDayDetails(null)}
          year={currentYear}
          month={currentMonth}
          day={selectedDayDetails}
          activeProfile={activeProfile}
          allProfiles={profiles}
          dayOverrides={dayOverrides}
          onNavigateToRoster={() => {
            setSelectedDayDetails(null);
            if (onNavigateToRosterTab) onNavigateToRosterTab();
          }}
        />
      )}
    </div>
  );
};
