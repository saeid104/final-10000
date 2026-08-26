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
  Image as ImageIcon,
  Share2,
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
  findCoincidingOffDays,
} from '../utils/patternEngine';
import { PatternEditorModal } from './PatternEditorModal';
import { DayDetailsModal } from './DayDetailsModal';
import { ExportCalendarModal } from './ExportCalendarModal';
import { HealthAdvisor } from './HealthAdvisor';

interface GraphicCalendarTabProps {
  profiles: ShiftProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: ShiftProfile) => void;
  onDeleteProfile: (id: string) => void;
  dayOverrides: DayOverride[];
  onSaveOverride: (override: DayOverride) => void;
  onDeleteOverride: (id: string) => void;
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
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);

  // Modals state
  const [isPatternModalOpen, setIsPatternModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ShiftProfile | null>(null);
  const [selectedDayDetails, setSelectedDayDetails] = useState<number | null>(null);
  const [compareFriendId, setCompareFriendId] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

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

  // Find co-off days if comparing with a friend
  const compareProfile = profiles.find((p) => p.id === compareFriendId);
  const coOffDays = compareProfile
    ? findCoincidingOffDays(
        activeProfile,
        compareProfile,
        currentYear,
        currentMonth,
        dayOverrides
      )
    : [];

  // Currently selected day override for active profile
  const currentDayOverride = selectedDayDetails
    ? dayOverrides.find(
        (o) =>
          o.profileId === activeProfile.id &&
          o.jalaliYear === currentYear &&
          o.jalaliMonth === currentMonth &&
          o.jalaliDay === selectedDayDetails
      )
    : undefined;

  return (
    <div className="space-y-4 pb-20">
      {/* 1. Multi-Profile Selector & Management Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-3.5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span>پروفایل و الگوی فعال:</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => {
                setEditingProfile(activeProfile);
                setIsPatternModalOpen(true);
              }}
              className="px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>ویرایش این الگو</span>
            </button>

            <button
              onClick={() => {
                setEditingProfile(null);
                setIsPatternModalOpen(true);
              }}
              className="px-3 py-1 text-[11px] font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl shadow-xs transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ تعریف الگوی جدید برای دوست / شرکت</span>
            </button>
          </div>
        </div>

        {/* Profile Switcher Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {profiles.map((p) => {
            const isSelected = p.id === activeProfile.id;
            return (
              <button
                key={p.id}
                onClick={() => {
                  onSelectProfile(p.id);
                  if (compareFriendId === p.id) setCompareFriendId(null);
                }}
                className={`px-3 py-2 rounded-2xl text-right transition-all shrink-0 border ${
                  isSelected
                    ? 'bg-blue-900 text-white border-blue-900 shadow-md ring-2 ring-blue-900/30 dark:ring-sky-500/40'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>{p.name}</span>
                </div>
                <div
                  className={`text-[10px] mt-0.5 truncate max-w-[140px] ${
                    isSelected ? 'text-white/80' : 'text-slate-400'
                  }`}
                >
                  {p.personName} {p.companyName ? `• ${p.companyName}` : ''}
                </div>
              </button>
            );
          })}
        </div>

        {/* Co-Off Finder (همزمانی روزهای استراحت با دوستان) */}
        {profiles.length > 1 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>مقایسه روزهای آف مشترک با:</span>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={compareFriendId || ''}
                onChange={(e) => setCompareFriendId(e.target.value || null)}
                className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] font-bold"
              >
                <option value="">(انتخاب دوست برای مقایسه استراحت)</option>
                {profiles
                  .filter((p) => p.id !== activeProfile.id)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.personName} ({f.companyName || f.name})
                    </option>
                  ))}
              </select>

              {compareProfile && (
                <span className="px-2 py-1 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 font-bold rounded-xl text-[11px] border border-amber-200 dark:border-amber-800">
                  {toPersianDigits(coOffDays.length)} روز استراحت مشترک در این ماه
                </span>
              )}
            </div>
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
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors"
              title="ماه بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h2 className="text-base font-black text-slate-900 dark:text-white px-2">
              {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
            </h2>
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors"
              title="ماه قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Export Calendar Image Button */}
            <button
              id="export-calendar-poster-btn"
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 rounded-xl text-xs font-black shadow-sm transition-all active:scale-95 cursor-pointer"
              title="خروجی عکس تقویم برای ایتا، بله، واتساپ و تلگرام"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>خروجی عکس تقویم</span>
            </button>

            <button
              onClick={handleGoToToday}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              برو به امروز
            </button>
          </div>
        </div>

        {/* Psychology Color Legend Bar */}
        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800/80">
          <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center justify-between">
            <span>راهنمای روانشناسی رنگ‌ها و نشانه‌ها:</span>
            <span>کلیک روی هر روز برای ثبت مرخصی یا جابجایی</span>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto text-[11px] pb-1">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                روزکار (شادابی)
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-indigo-600" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                شب‌کار (آرامش)
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                عصرکار (غروب)
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-cyan-500" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                استراحت (آف)
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-pink-500" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                مرخصی
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                جابجایی شیفت
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-rose-500" />
              <span className="text-rose-600 dark:text-rose-400 font-bold">
                تعطیل رسمی
              </span>
            </div>
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 gap-1 text-center py-2 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500">
          {WEEKDAY_SHORT_FA.map((shortName, idx) => (
            <div
              key={idx}
              className={idx === 6 ? 'text-rose-500 font-bold' : ''}
            >
              {shortName}
            </div>
          ))}
        </div>

        {/* 31 Days Graphic Grid */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {/* Empty cells before month start */}
          {Array.from({ length: firstDayWeekdayIndex }).map((_, i) => (
            <div key={`empty-${i}`} className="h-16 sm:h-20" />
          ))}

          {/* Month Days */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const targetDate = { year: currentYear, month: currentMonth, day: dayNum };
            const weekdayIndex = (firstDayWeekdayIndex + i) % 7;
            const isFriday = weekdayIndex === 6;
            const isToday =
              currentYear === today.year &&
              currentMonth === today.month &&
              dayNum === today.day;

            const holiday = getHolidayForDay(currentMonth, dayNum);
            const isOfficialHoliday = Boolean(holiday) || isFriday;

            // Shift resolution
            const resolved = resolveShiftForDate(
              activeProfile,
              targetDate,
              dayOverrides
            );

            // Is Co-off day with compared friend
            const isCoOff = coOffDays.includes(dayNum);

            return (
              <button
                type="button"
                key={dayNum}
                onClick={() => setSelectedDayDetails(dayNum)}
                className={`group relative h-16 sm:h-20 p-1.5 rounded-2xl border text-right transition-all flex flex-col justify-between overflow-hidden ${
                  isToday
                    ? 'border-blue-900 ring-2 ring-blue-900/30 bg-blue-50/30 dark:bg-blue-950/20'
                    : isOfficialHoliday
                    ? 'border-rose-200 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-950/10'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400'
                } hover:shadow-md active:scale-95`}
              >
                {/* Top: Day number & Holiday badge */}
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`font-black text-xs sm:text-sm ${
                      isOfficialHoliday
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {toPersianDigits(dayNum)}
                  </span>

                  {isToday && (
                    <span className="w-2 h-2 rounded-full bg-blue-900 ring-2 ring-sky-300" />
                  )}

                  {holiday && !isToday && (
                    <span
                      className="w-2 h-2 rounded-full bg-rose-500"
                      title={holiday.title}
                    />
                  )}

                  {isCoOff && (
                    <span
                      className="text-[9px] px-1 bg-amber-400 text-amber-950 font-bold rounded-md"
                      title="استراحت همزمان با دوست"
                    >
                      آف مشترک
                    </span>
                  )}
                </div>

                {/* Middle: Shift status pill with custom psychology color */}
                <div
                  className="px-1.5 py-0.5 rounded-lg text-white font-bold text-[9px] sm:text-[10px] truncate shadow-xs w-full text-center"
                  style={{ backgroundColor: resolved.displayColor }}
                >
                  {resolved.displayTitle}
                </div>

                {/* Bottom: Micro badges (Note, Swap, Leave) */}
                <div className="flex items-center justify-between text-[8px] text-slate-400">
                  <span className="truncate">{resolved.displayTime}</span>
                  {resolved.hasNote && <span>📝</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Monthly Work Statistics Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <span>
              کارنامه و آمار نوبت‌کاری {MONTH_NAMES_FA[currentMonth - 1]} ({activeProfile.personName})
            </span>
          </h3>
          <span className="text-[11px] font-bold text-blue-900 dark:text-sky-400">
            مجموع ساعات موظف: {toPersianDigits(stats.totalHours)} ساعت
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
            <span className="text-[10px] text-emerald-800 dark:text-emerald-300 block mb-0.5">
              شیفت روزکار
            </span>
            <span className="text-base font-black text-emerald-900 dark:text-emerald-200">
              {toPersianDigits(stats.dayShiftsCount)} نوبت
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50">
            <span className="text-[10px] text-indigo-800 dark:text-indigo-300 block mb-0.5">
              شیفت شب‌کار
            </span>
            <span className="text-base font-black text-indigo-900 dark:text-indigo-200">
              {toPersianDigits(stats.nightShiftsCount)} نوبت
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-900/50">
            <span className="text-[10px] text-cyan-800 dark:text-cyan-300 block mb-0.5">
              استراحت (آف)
            </span>
            <span className="text-base font-black text-cyan-900 dark:text-cyan-200">
              {toPersianDigits(stats.totalOffDays)} روز
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900/50">
            <span className="text-[10px] text-pink-800 dark:text-pink-300 block mb-0.5">
              مرخصی ثبت‌شده
            </span>
            <span className="text-base font-black text-pink-900 dark:text-pink-200">
              {toPersianDigits(stats.totalLeaves)} روز
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-900/50">
            <span className="text-[10px] text-yellow-800 dark:text-yellow-300 block mb-0.5">
              جابجایی شیفت
            </span>
            <span className="text-base font-black text-yellow-900 dark:text-yellow-200">
              {toPersianDigits(stats.totalSwaps)} نوبت
            </span>
          </div>
        </div>
      </div>

      {/* Health & Circadian Sleep Advisor */}
      <HealthAdvisor
        activeProfile={activeProfile}
        dayOverrides={dayOverrides}
      />

      {/* 4. Iranian Public Holidays & Monthly Events Section (مناسبت‌ها و تعطیلات رسمی) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-rose-500" />
            <span>
              مناسبت‌ها و تعطیلات رسمی {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
            </span>
          </h3>
          <span className="text-[10px] text-slate-400">
            بر اساس تقویم رسمی کشور
          </span>
        </div>

        {monthEvents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {monthEvents.map((evt, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-2xl border flex items-center justify-between text-xs ${
                  evt.isHoliday
                    ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200 font-bold'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-xl flex items-center justify-center font-bold text-[11px] ${
                      evt.isHoliday
                        ? 'bg-rose-500 text-white shadow-xs'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {toPersianDigits(evt.day)}
                  </span>
                  <span>{evt.title}</span>
                </div>

                {evt.isHoliday && (
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-rose-500 text-white font-bold">
                    تعطیل
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-2">
            مناسبت خاصی برای این ماه ثبت نشده است.
          </p>
        )}
      </div>

      {/* Pattern Editor Modal */}
      <PatternEditorModal
        isOpen={isPatternModalOpen}
        onClose={() => setIsPatternModalOpen(false)}
        profile={editingProfile}
        onSaveProfile={onSaveProfile}
        onDeleteProfile={onDeleteProfile}
      />

      {/* Day Details Modal (Leave, Swap, Notes) */}
      {selectedDayDetails && (
        <DayDetailsModal
          isOpen={Boolean(selectedDayDetails)}
          onClose={() => setSelectedDayDetails(null)}
          year={currentYear}
          month={currentMonth}
          day={selectedDayDetails}
          activeProfile={activeProfile}
          allProfiles={profiles}
          currentOverride={currentDayOverride}
          onSaveOverride={onSaveOverride}
          onDeleteOverride={onDeleteOverride}
          onSelectProfile={(pId) => {
            onSelectProfile(pId);
            setSelectedDayDetails(selectedDayDetails);
          }}
        />
      )}
      {/* Export Calendar to Image / Messengers Modal */}
      <ExportCalendarModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        year={currentYear}
        month={currentMonth}
        activeProfile={activeProfile}
        dayOverrides={dayOverrides}
      />
    </div>
  );
};
