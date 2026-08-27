import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar,
  Layers,
  Sparkles,
  Users,
  Settings,
  Clock,
  Sun,
  Moon,
  Coffee,
  HeartHandshake,
  FileText,
  HelpCircle,
  TrendingUp,
  AlertCircle,
  Building2,
  UserCheck,
  Edit2,
  Trash2,
  Tag,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  formatJalaliReadable,
} from '../utils/jalali';
import { getEventsForMonth, getHolidayForDay } from '../utils/holidays';
import {
  resolveShiftForDate,
  calculateProfileMonthStats,
  getPatternSummaryLabel,
} from '../utils/patternEngine';
import { PatternEditorModal } from './PatternEditorModal';
import { DayShiftPreviewModal } from './DayShiftPreviewModal';
import { HealthAdvisor } from './HealthAdvisor';
import { LeaveBalanceTracker } from './LeaveBalanceTracker';

interface GraphicCalendarTabProps {
  profiles: ShiftProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: ShiftProfile) => void;
  onDeleteProfile: (id: string) => void;
  dayOverrides: DayOverride[];
  onSaveOverride: (override: DayOverride) => void;
  onDeleteOverride: (id: string) => void;
  onNavigateToSwapsTab?: (targetProfileId?: string, targetDay?: number) => void;
}

export const GraphicCalendarTab: React.FC<GraphicCalendarTabProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onSaveProfile,
  onDeleteProfile,
  dayOverrides,
  onSaveOverride,
  onDeleteOverride,
  onNavigateToSwapsTab,
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);

  // Modals state
  const [isPatternModalOpen, setIsPatternModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ShiftProfile | null>(null);
  const [selectedDayDetails, setSelectedDayDetails] = useState<number | null>(null);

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

  // Calculate monthly stats for the active profile
  const stats = calculateProfileMonthStats(
    activeProfile,
    currentYear,
    currentMonth,
    dayOverrides
  );

  // Month holidays & events
  const monthEvents = getEventsForMonth(currentMonth);

  return (
    <div className="space-y-4 pb-20">
      {/* 1. Multi-Profile Selector & Management Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-3.5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span>پروفایل و الگوی شیفت فعال:</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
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
              <span>+ تعریف الگوی جدید برای خود / همکار</span>
            </button>
          </div>
        </div>

        {/* Profile Switcher Chips with distinct pattern badges */}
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

        {/* Psychology Color Legend Bar */}
        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-xs" />
              <span>روزکار</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-indigo-600 shadow-xs" />
              <span>شب‌کار</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-amber-500 shadow-xs" />
              <span>عصرکار</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-purple-600 shadow-xs" />
              <span>۲۴ ساعته</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-cyan-500 shadow-xs" />
              <span>استراحت (آف)</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-pink-500 shadow-xs" />
              <span>مرخصی</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-yellow-500 shadow-xs" />
              <span>جابجایی</span>
            </div>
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
            const holiday = getHolidayForDay(currentMonth, day);
            const isFriday = (firstDayWeekdayIndex + idx) % 7 === 6;
            const isToday =
              today.year === currentYear &&
              today.month === currentMonth &&
              today.day === day;

            return (
              <button
                key={`day-${day}`}
                onClick={() => setSelectedDayDetails(day)}
                className={`relative min-h-[82px] sm:min-h-[100px] p-2 sm:p-2.5 rounded-2xl text-right transition-all flex flex-col justify-between border cursor-pointer group hover:scale-[1.02] hover:shadow-md ${
                  isToday
                    ? 'ring-2 ring-blue-500 shadow-md'
                    : ''
                }`}
                style={{
                  backgroundColor: `${resolved.displayColor}18`, // 10% opacity background
                  borderColor: isToday ? '#3b82f6' : `${resolved.displayColor}55`,
                }}
              >
                {/* Day Header: Number + Badges */}
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs sm:text-sm font-black font-mono ${
                      isFriday || holiday
                        ? 'text-rose-600 dark:text-rose-400 font-black'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {toPersianDigits(day)}
                  </span>

                  {/* Holiday Dot */}
                  {holiday && (
                    <span
                      className="w-2 h-2 rounded-full bg-rose-500 shrink-0"
                      title={holiday.title}
                    />
                  )}
                </div>

                {/* Shift Pill / Content */}
                <div className="space-y-1 w-full my-auto">
                  <div
                    className="text-[10px] sm:text-[11px] font-black px-1.5 py-0.5 rounded-lg text-white truncate shadow-2xs"
                    style={{ backgroundColor: resolved.displayColor }}
                  >
                    {resolved.displayTitle}
                  </div>

                  {resolved.displayTime && !resolved.isOff && (
                    <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                      {resolved.displayTime}
                    </div>
                  )}

                  {resolved.override && (
                    <div className="text-[9px] font-bold text-amber-800 dark:text-amber-300 truncate bg-amber-100 dark:bg-amber-950/60 px-1 rounded-sm">
                      {resolved.override.type === 'leave' && '✈️ مرخصی'}
                      {resolved.override.type === 'swap' && '🔄 جابجایی'}
                      {resolved.override.type === 'note' && '📝 یادداشت'}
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

        {/* 4. Monthly Statistics Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
          <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 rounded-2xl">
            <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-bold block">
              روزهای کاری این ماه:
            </span>
            <span className="text-base sm:text-lg font-black text-emerald-900 dark:text-emerald-200 font-mono">
              {toPersianDigits(stats.totalWorkDays)} <span className="text-xs font-normal">روز</span>
            </span>
          </div>

          <div className="p-3 bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-100 dark:border-cyan-900/40 rounded-2xl">
            <span className="text-[11px] text-cyan-800 dark:text-cyan-300 font-bold block">
              روزهای استراحت (آف):
            </span>
            <span className="text-base sm:text-lg font-black text-cyan-900 dark:text-cyan-200 font-mono">
              {toPersianDigits(stats.totalOffDays)} <span className="text-xs font-normal">روز</span>
            </span>
          </div>

          <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 rounded-2xl">
            <span className="text-[11px] text-indigo-800 dark:text-indigo-300 font-bold block">
              نوبت‌های شب‌کاری:
            </span>
            <span className="text-base sm:text-lg font-black text-indigo-900 dark:text-indigo-200 font-mono">
              {toPersianDigits(stats.nightShiftsCount)} <span className="text-xs font-normal">نوبت</span>
            </span>
          </div>

          <div className="p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 rounded-2xl">
            <span className="text-[11px] text-blue-800 dark:text-sky-300 font-bold block">
              مجموع ساعت کار برآوردی:
            </span>
            <span className="text-base sm:text-lg font-black text-blue-900 dark:text-sky-200 font-mono">
              {toPersianDigits(stats.totalHours)} <span className="text-xs font-normal">ساعت</span>
            </span>
          </div>
        </div>
      </div>

      {/* 5. Smart Leave Balance Tracker */}
      <LeaveBalanceTracker
        activeProfile={activeProfile}
        dayOverrides={dayOverrides}
        currentYear={currentYear}
      />

      {/* 6. Health & Circadian Assistant */}
      <HealthAdvisor
        activeProfile={activeProfile}
        dayOverrides={dayOverrides}
      />

      {/* Modals */}
      {isPatternModalOpen && (
        <PatternEditorModal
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
          onNavigateToSwapsTab={(pId, targetDay) => {
            if (onNavigateToSwapsTab) {
              onNavigateToSwapsTab(pId, targetDay);
            }
          }}
          onSelectProfile={onSelectProfile}
        />
      )}
    </div>
  );
};
