import React, { useState } from 'react';
import {
  X,
  Calendar,
  ArrowRightLeft,
  Sun,
  Moon,
  Coffee,
  HeartHandshake,
  FileText,
  Trash2,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  Users,
  User,
  Layers,
  Building2,
  Search,
} from 'lucide-react';
import { ShiftProfile, DayOverride, ShiftPatternStep } from '../types';
import {
  formatJalaliReadable,
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
} from '../utils/jalali';
import { getHolidayForDay, getEventForDay } from '../utils/holidays';
import {
  resolveShiftForDate,
  arePatternsEqual,
  getPatternSummaryLabel,
} from '../utils/patternEngine';
import { useModalBackButton } from '../utils/backButtonManager';

interface DayDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  month: number;
  day: number;
  activeProfile: ShiftProfile;
  allProfiles: ShiftProfile[];
  currentOverride?: DayOverride;
  dayOverrides?: DayOverride[];
  onSaveOverride: (override: DayOverride) => void;
  onSaveMultipleOverrides?: (overrides: DayOverride[]) => void;
  onDeleteOverride: (overrideId: string) => void;
  onSelectProfile: (profileId: string) => void;
}

export const DayDetailsModal: React.FC<DayDetailsModalProps> = ({
  isOpen,
  onClose,
  year,
  month,
  day,
  activeProfile,
  allProfiles,
  currentOverride,
  dayOverrides,
  onSaveOverride,
  onSaveMultipleOverrides,
  onDeleteOverride,
  onSelectProfile,
}) => {
  // Mobile Back Button Support
  useModalBackButton(isOpen, onClose);

  const [activeAction, setActiveAction] = useState<
    'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'note'
  >(
    currentOverride
      ? (currentOverride.type as any)
      : 'view'
  );

  // Form states
  const [selectedTargetProfileId, setSelectedTargetProfileId] = useState<string>(activeProfile.id);
  const [leaveType, setLeaveType] = useState<DayOverride['leaveType']>(
    currentOverride?.leaveType || 'annual'
  );
  const [hourlyLeaveHours, setHourlyLeaveHours] = useState<number>(
    currentOverride?.hourlyLeaveHours || 2
  );
  const [overtimeHours, setOvertimeHours] = useState<number>(
    currentOverride?.overtimeHours || 4
  );
  const [neutralWorkHours, setNeutralWorkHours] = useState<number>(
    currentOverride?.neutralWorkHours || 2
  );
  const [hourlyWorkReason, setHourlyWorkReason] = useState<string>(
    currentOverride?.hourlyWorkReason || 'پاس ساعتی / ماموریت اداری'
  );
  const [swapPerson, setSwapPerson] = useState(
    currentOverride?.swapPerson || ''
  );
  const [selectedColleagueProfileId, setSelectedColleagueProfileId] = useState<string | null>(
    currentOverride?.swapPartnerProfileId || null
  );
  const [swapDirection, setSwapDirection] = useState<
    DayOverride['swapDirection']
  >(currentOverride?.swapDirection || 'give_and_take');
  const [swapStartTime, setSwapStartTime] = useState(
    currentOverride?.startTime || '07:00'
  );
  const [swapEndTime, setSwapEndTime] = useState(
    currentOverride?.endTime || '19:00'
  );
  const [noteText, setNoteText] = useState(currentOverride?.noteText || '');
  const [colleagueSearchFilter, setColleagueSearchFilter] = useState('');

  const [colleagueFilterCategory, setColleagueFilterCategory] = useState<'all' | 'same' | 'diff'>('all');

  if (!isOpen) return null;

  const targetDate = { year, month, day };
  const weekdayIdx = getWeekdayIndex(targetDate);
  const weekdayName = WEEKDAY_NAMES_FA[weekdayIdx];
  const holiday = getHolidayForDay(month, day, year);
  const event = getEventForDay(month, day, year);

  const targetProfile =
    allProfiles.find((p) => p.id === selectedTargetProfileId) || activeProfile;

  const resolved = resolveShiftForDate(
    targetProfile,
    targetDate,
    currentOverride ? [currentOverride] : []
  );

  const handleSaveLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'leave',
      leaveType,
      hourlyLeaveHours: leaveType === 'hourly' ? Number(hourlyLeaveHours) || 2 : undefined,
      noteText,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  const handleSaveOvertime = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'overtime',
      overtimeHours: Number(overtimeHours) || 4,
      startTime: swapStartTime,
      endTime: swapEndTime,
      noteText,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  const handleSaveHourlyWork = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'hourly_work',
      neutralWorkHours: Number(neutralWorkHours) || 2,
      hourlyWorkReason: hourlyWorkReason.trim() || 'پاس ساعتی / ماموریت',
      noteText,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  // Other colleagues split into same-pattern (preferred) and other patterns
  const targetPatternLabel = getPatternSummaryLabel(targetProfile.patternSteps);
  const samePatternColleagues = allProfiles.filter(
    (p) => p.id !== targetProfile.id && arePatternsEqual(p.patternSteps, targetProfile.patternSteps)
  );
  const differentPatternColleagues = allProfiles.filter(
    (p) => p.id !== targetProfile.id && !arePatternsEqual(p.patternSteps, targetProfile.patternSteps)
  );

  const [swapValidationError, setSwapValidationError] = useState<string | null>(null);

  const handleSaveSwap = (e: React.FormEvent) => {
    e.preventDefault();
    setSwapValidationError(null);

    const enteredName = swapPerson.trim();
    if (!enteredName) {
      alert('لطفاً نام همکار طرف جابجایی را انتخاب یا وارد فرمایید.');
      return;
    }

    // Match profile by selected ID or entered name
    const matchedProfile = allProfiles.find(
      (p) =>
        p.id !== targetProfile.id &&
        (p.id === selectedColleagueProfileId ||
          p.personName.trim().toLowerCase() === enteredName.toLowerCase() ||
          p.name.trim().toLowerCase() === enteredName.toLowerCase())
    );

    // Current shift of targetProfile on this day
    const myCurrentShift = resolveShiftForDate(
      targetProfile,
      targetDate,
      dayOverrides || (currentOverride ? [currentOverride] : [])
    );

    // Current scheduled shift of colleague on this day
    const colleagueShift = matchedProfile
      ? resolveShiftForDate(matchedProfile, targetDate, dayOverrides || [])
      : null;

    if (swapDirection === 'give_and_take') {
      // 1. Target Profile (me) takes colleague's shift
      const myTargetShiftTitle = colleagueShift
        ? colleagueShift.step.title
        : `${swapStartTime} تا ${swapEndTime}`;
      const myTargetShiftColor = colleagueShift?.step.color;

      const targetOverride: DayOverride = {
        id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
        profileId: targetProfile.id,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        type: 'swap',
        swapPerson: matchedProfile ? matchedProfile.personName : enteredName,
        swapPartnerProfileId: matchedProfile?.id,
        swapDirection: 'give_and_take',
        shiftTitle: myTargetShiftTitle,
        startTime: colleagueShift ? colleagueShift.step.startTime : swapStartTime,
        endTime: colleagueShift ? colleagueShift.step.endTime : swapEndTime,
        customColor: myTargetShiftColor,
        swapTargetShiftTitle: myTargetShiftTitle,
        swapOriginShiftTitle: myCurrentShift.step.title,
        noteText: noteText || `تبادل متقابل شیفت با ${matchedProfile?.personName || enteredName}`,
        createdAt: new Date().toISOString(),
      };

      // 2. Colleague takes targetProfile's shift
      if (matchedProfile) {
        const partnerOverride: DayOverride = {
          id: `override-${matchedProfile.id}-${year}-${month}-${day}`,
          profileId: matchedProfile.id,
          jalaliYear: year,
          jalaliMonth: month,
          jalaliDay: day,
          type: 'swap',
          swapPerson: targetProfile.personName,
          swapPartnerProfileId: targetProfile.id,
          swapDirection: 'give_and_take',
          shiftTitle: myCurrentShift.step.title,
          startTime: myCurrentShift.step.startTime,
          endTime: myCurrentShift.step.endTime,
          customColor: myCurrentShift.step.color,
          swapTargetShiftTitle: myCurrentShift.step.title,
          swapOriginShiftTitle: colleagueShift?.step.title,
          noteText: `تبادل متقابل شیفت با ${targetProfile.personName}`,
          createdAt: new Date().toISOString(),
        };

        if (onSaveMultipleOverrides) {
          onSaveMultipleOverrides([targetOverride, partnerOverride]);
        } else {
          onSaveOverride(targetOverride);
          onSaveOverride(partnerOverride);
        }
      } else {
        onSaveOverride(targetOverride);
      }
    } else if (swapDirection === 'take_shift') {
      // User is taking shift FOR colleague (colleague is OFF, user is Working / Overtime)
      const myTakenShiftTitle = colleagueShift
        ? colleagueShift.step.title
        : `${swapStartTime} تا ${swapEndTime}`;
      const myTakenColor = colleagueShift?.step.color || '#f59e0b'; // Amber/Orange

      // 1. My override: Working colleague's shift
      const targetOverride: DayOverride = {
        id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
        profileId: targetProfile.id,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        type: 'swap',
        swapPerson: matchedProfile ? matchedProfile.personName : enteredName,
        swapPartnerProfileId: matchedProfile?.id,
        swapDirection: 'take_shift',
        shiftTitle: myTakenShiftTitle,
        startTime: colleagueShift ? colleagueShift.step.startTime : swapStartTime,
        endTime: colleagueShift ? colleagueShift.step.endTime : swapEndTime,
        customColor: myTakenColor,
        swapTargetShiftTitle: myTakenShiftTitle,
        swapOriginShiftTitle: myCurrentShift.step.title,
        noteText: noteText || `شیفت اضافه بجای ${matchedProfile?.personName || enteredName}`,
        createdAt: new Date().toISOString(),
      };

      // 2. Colleague's override: Colleague is OFF (Relieved by user)
      if (matchedProfile) {
        const partnerOverride: DayOverride = {
          id: `override-${matchedProfile.id}-${year}-${month}-${day}`,
          profileId: matchedProfile.id,
          jalaliYear: year,
          jalaliMonth: month,
          jalaliDay: day,
          type: 'swap',
          swapPerson: targetProfile.personName,
          swapPartnerProfileId: targetProfile.id,
          swapDirection: 'give_shift',
          shiftTitle: `استراحت / آف (توسط ${targetProfile.personName})`,
          startTime: '',
          endTime: '',
          customColor: '#06b6d4', // Cyan / Off color
          swapTargetShiftTitle: 'استراحت / آف',
          swapOriginShiftTitle: colleagueShift?.step.title,
          noteText: `آف و استراحت (توسط ${targetProfile.personName} پر شده)`,
          createdAt: new Date().toISOString(),
        };

        if (onSaveMultipleOverrides) {
          onSaveMultipleOverrides([targetOverride, partnerOverride]);
        } else {
          onSaveOverride(targetOverride);
          onSaveOverride(partnerOverride);
        }
      } else {
        onSaveOverride(targetOverride);
      }
    } else {
      // User is giving shift TO colleague (User is OFF, colleague is Working)
      const targetOverride: DayOverride = {
        id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
        profileId: targetProfile.id,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        type: 'swap',
        swapPerson: matchedProfile ? matchedProfile.personName : enteredName,
        swapPartnerProfileId: matchedProfile?.id,
        swapDirection: 'give_shift',
        shiftTitle: `استراحت / آف (توسط ${matchedProfile?.personName || enteredName})`,
        startTime: '',
        endTime: '',
        customColor: '#06b6d4', // Cyan
        swapTargetShiftTitle: 'استراحت / آف',
        swapOriginShiftTitle: myCurrentShift.step.title,
        noteText: noteText || `آف با جابجایی (${matchedProfile?.personName || enteredName} بجای من آمد)`,
        createdAt: new Date().toISOString(),
      };

      if (matchedProfile) {
        const partnerOverride: DayOverride = {
          id: `override-${matchedProfile.id}-${year}-${month}-${day}`,
          profileId: matchedProfile.id,
          jalaliYear: year,
          jalaliMonth: month,
          jalaliDay: day,
          type: 'swap',
          swapPerson: targetProfile.personName,
          swapPartnerProfileId: targetProfile.id,
          swapDirection: 'take_shift',
          shiftTitle: myCurrentShift.step.title,
          startTime: myCurrentShift.step.startTime || swapStartTime,
          endTime: myCurrentShift.step.endTime || swapEndTime,
          customColor: myCurrentShift.step.color || '#f59e0b',
          swapTargetShiftTitle: myCurrentShift.step.title,
          swapOriginShiftTitle: colleagueShift?.step.title,
          noteText: `شیفت اضافه بجای ${targetProfile.personName}`,
          createdAt: new Date().toISOString(),
        };

        if (onSaveMultipleOverrides) {
          onSaveMultipleOverrides([targetOverride, partnerOverride]);
        } else {
          onSaveOverride(targetOverride);
          onSaveOverride(partnerOverride);
        }
      } else {
        onSaveOverride(targetOverride);
      }
    }

    onClose();
  };

  const handleSaveNoteOnly = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'note',
      noteText,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  const existingOverride =
    (dayOverrides || []).find(
      (o) =>
        o.profileId === targetProfile.id &&
        o.jalaliYear === year &&
        o.jalaliMonth === month &&
        o.jalaliDay === day
    ) || currentOverride;

  const handleClearOverride = () => {
    if (existingOverride) {
      onDeleteOverride(existingOverride.id);
      if (existingOverride.swapPartnerProfileId) {
        const partnerOverrideId = `override-${existingOverride.swapPartnerProfileId}-${year}-${month}-${day}`;
        onDeleteOverride(partnerOverrideId);
      }
    } else if (currentOverride) {
      onDeleteOverride(currentOverride.id);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col text-right animate-in fade-in zoom-in-95">
        {/* Header - Fixed */}
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-blue-900 text-white flex items-center justify-center font-bold shrink-0">
              <Calendar className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {weekdayName} {toPersianDigits(day)} {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                وضعیت شیفت {targetProfile.personName} ({targetProfile.name})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Smooth Scrollable Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
          {/* Personnel Switcher inside Modal */}
          {allProfiles.length > 1 && (
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                پرسنل هدف برای ثبت اطلاعات:
              </label>
              <select
                value={selectedTargetProfileId}
                onChange={(e) => {
                  setSelectedTargetProfileId(e.target.value);
                  onSelectProfile(e.target.value);
                }}
                className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-white"
              >
                {allProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.personName} - {p.name} ({p.companyName || 'شرکت'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Iranian Holiday / Commemoration Notice */}
          {holiday ? (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2.5 text-rose-800 dark:text-rose-300">
              <span className="px-2 py-0.5 rounded-lg bg-rose-500 text-white font-bold text-[10px]">
                تعطیل رسمی
              </span>
              <span className="font-bold text-xs">{holiday.title}</span>
            </div>
          ) : event ? (
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="text-[10px] font-bold text-slate-500">مناسبت:</span>
              <span className="text-xs">{event.title}</span>
            </div>
          ) : null}

          {/* Current Day Shift Status Summary Card */}
          <div
            className="p-4 rounded-2xl border text-white shadow-xs space-y-2 relative overflow-hidden"
            style={{
              backgroundColor: resolved.displayColor,
              borderColor: resolved.displayColor,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold bg-black/20 backdrop-blur-xs px-2.5 py-1 rounded-xl">
                {resolved.displayTitle}
              </span>
              <span className="text-xs font-mono font-bold">
                {resolved.displayTime}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/90 pt-1 border-t border-white/20">
              <span>کارگاه / شرکت: {targetProfile.companyName || 'مشخص نشده'}</span>
              <span>
                {resolved.isOff ? 'روز استراحت' : 'روز کاری'}
              </span>
            </div>

            {resolved.override && (
              <div className="text-[11px] bg-white/20 p-2 rounded-xl text-white font-medium">
                {resolved.override.type === 'leave' && '✈️ مرخصی برای این روز ثبت شده است.'}
                {resolved.override.type === 'swap' && `🔄 جابجایی شیفت با ${resolved.override.swapPerson || 'همکار'}`}
                {resolved.override.type === 'overtime' && `⚡ اضافه‌کاری (${resolved.override.overtimeHours || 0} ساعت)`}
                {resolved.override.noteText && (
                  <p className="mt-1 text-[10px] opacity-95">
                    یادداشت: {resolved.override.noteText}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Prominent deletion banner if an override exists for this date */}
          {existingOverride && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
              <div className="text-xs text-rose-900 dark:text-rose-200 space-y-0.5">
                <strong className="block font-black">
                  یک مورد تغییر/جابجایی برای روز {toPersianDigits(day)} {MONTH_NAMES_FA[month - 1]} ثبت شده است.
                </strong>
                <p className="text-[11px] text-rose-700 dark:text-rose-300">
                  برای حذف این تغییر و بازگشت نوبت به الگوی اولیه، روی دکمه زیر کلیک کنید:
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearOverride}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shrink-0 transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف تغییرات و بازگشت به الگو</span>
              </button>
            </div>
          )}

          {/* Action Tabs for this day */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white">
                ثبت مرخصی، جابجایی یا یادداشت کاری:
              </label>
              {existingOverride && (
                <button
                  type="button"
                  onClick={handleClearOverride}
                  className="text-rose-500 hover:text-rose-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف تغییرات</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setActiveAction('leave')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'leave'
                    ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>✈️</span>
                <span>مرخصی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('swap')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'swap'
                    ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>🔄</span>
                <span>جابجایی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('overtime')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'overtime'
                    ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>⚡</span>
                <span>اضافه کار</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('hourly_work')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'hourly_work'
                    ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
                title="ساعت کاری دلخواه طبق قانون اداره کار (نه مرخصی، نه اضافه کار)"
              >
                <span>💼</span>
                <span>پاس/موظف</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('note')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'note'
                    ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>📝</span>
                <span>یادداشت</span>
              </button>
            </div>

            {/* Sub-form: Leave (مرخصی) */}
            {activeAction === 'leave' && (
              <form
                onSubmit={handleSaveLeave}
                className="p-4 rounded-2xl bg-pink-50/60 dark:bg-pink-950/20 border border-pink-200 dark:border-pink-900/50 space-y-3 animate-in fade-in"
              >
                <div>
                  <span className="text-[11px] font-bold text-pink-900 dark:text-pink-300 block mb-1">
                    نوع مرخصی برای {targetProfile.personName}:
                  </span>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 rounded-xl font-bold"
                  >
                    <option value="annual">مرخصی استحقاقی (روزانه ۲۶ روزه)</option>
                    <option value="hourly">مرخصی ساعتی (کسر ساعتی)</option>
                    <option value="sick">مرخصی استعلاجی (پزشکی / بیمارستان)</option>
                    <option value="unpaid">مرخصی بدون حقوق</option>
                  </select>
                </div>

                {leaveType === 'hourly' && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-pink-900 dark:text-pink-300">
                        مدت زمان مرخصی ساعتی:
                      </span>
                      <span className="text-xs font-mono font-bold text-pink-600">
                        {toPersianDigits(hourlyLeaveHours)} ساعت
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[1, 2, 3, 4, 5, 6, 8].map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setHourlyLeaveHours(h)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                            hourlyLeaveHours === h
                              ? 'bg-pink-600 text-white'
                              : 'bg-pink-50 dark:bg-pink-950/50 text-pink-700 dark:text-pink-300 hover:bg-pink-100'
                          }`}
                        >
                          {toPersianDigits(h)} ساعت
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    توضیحات مرخصی (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="مثلاً: هماهنگ‌شده با سرپرست نوبت یا امور اداری"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 rounded-xl"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    ثبت مرخصی در تقویم
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Overtime (اضافه کاری) */}
            {activeAction === 'overtime' && (
              <form
                onSubmit={handleSaveOvertime}
                className="p-4 rounded-2xl bg-orange-50/60 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50 space-y-3 animate-in fade-in"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-orange-900 dark:text-orange-300">
                    میزان ساعت اضافه‌کاری آمده برای {targetProfile.personName}:
                  </span>
                  <span className="text-xs font-mono font-bold text-orange-600 dark:text-orange-400">
                    {toPersianDigits(overtimeHours)} ساعت
                  </span>
                </div>

                {/* Quick hour buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[1, 2, 3, 4, 6, 8, 12, 16].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setOvertimeHours(h)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                        overtimeHours === h
                          ? 'bg-orange-600 text-white'
                          : 'bg-orange-100 dark:bg-orange-900/40 text-orange-800 dark:text-orange-200 hover:bg-orange-200'
                      }`}
                    >
                      {toPersianDigits(h)} ساعت {h === 12 ? '(شیفت کامل)' : ''}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-1">از ساعت (اختیاری):</span>
                    <input
                      type="time"
                      value={swapStartTime}
                      onChange={(e) => setSwapStartTime(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-1">تا ساعت:</span>
                    <input
                      type="time"
                      value={swapEndTime}
                      onChange={(e) => setSwapEndTime(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    علت اضافه‌کاری یا واحد مربوطه (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="مثلاً: تعمیرات اضطراری پمپ، حضور در شیفت فوق‌العاده..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800 rounded-xl"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    ثبت اضافه‌کاری در تقویم و گزارش
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Hourly Work / Law Labor Pass (کارکرد ساعتی دلخواه قانون کار) */}
            {activeAction === 'hourly_work' && (
              <form
                onSubmit={handleSaveHourlyWork}
                className="p-4 rounded-2xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900/50 space-y-3 animate-in fade-in"
              >
                <div className="p-2.5 rounded-xl bg-sky-100/70 dark:bg-sky-900/40 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200 text-[11px] leading-relaxed">
                  <strong>💡 مطابق قانون اداره کار:</strong> این ساعات به عنوان کارکرد موظف و پاس رسمی در کارگاه ثبت می‌شود و <strong>نه جزو مرخصی استحقاقی</strong> کسر می‌گردد و <strong>نه اضافه کاری</strong> محاسبه می‌شود.
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-sky-900 dark:text-sky-300">
                    تعداد ساعت کارکرد ساعتی دلخواه:
                  </span>
                  <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400">
                    {toPersianDigits(neutralWorkHours)} ساعت
                  </span>
                </div>

                {/* Quick hour buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setNeutralWorkHours(h)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                        neutralWorkHours === h
                          ? 'bg-sky-600 text-white'
                          : 'bg-sky-100 dark:bg-sky-900/40 text-sky-800 dark:text-sky-200 hover:bg-sky-200'
                      }`}
                    >
                      {toPersianDigits(h)} ساعت
                    </button>
                  ))}
                </div>

                <div>
                  <span className="text-[11px] font-bold text-sky-900 dark:text-sky-300 block mb-1">
                    عنوان / دلیل کارکرد ساعتی:
                  </span>
                  <input
                    type="text"
                    value={hourlyWorkReason}
                    onChange={(e) => setHourlyWorkReason(e.target.value)}
                    placeholder="مثلاً: پاس اداری، ماموریت ساعتی بیرون شرکت، آموزش..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl font-bold"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    توضیحات تکمیلی (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="توضیحات..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    ثبت کارکرد ساعتی قانون کار
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Shift Swap (جابجایی شیفت) */}
            {activeAction === 'swap' && (
              <form
                onSubmit={handleSaveSwap}
                className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-3.5 animate-in fade-in"
              >
                {/* Notice if current day already has an active swap */}
                {currentOverride?.type === 'swap' && (
                  <div className="p-3 rounded-2xl bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-black text-amber-950 dark:text-amber-200 block">
                        جابجایی شیفت در این روز فعال است:
                      </span>
                      <span className="text-[11px] text-amber-800 dark:text-amber-300">
                        طرف جابجایی: <strong>{currentOverride.swapPerson || 'همکار'}</strong>
                        {currentOverride.swapDirection === 'give_and_take' ? ' (تبادل متقابل دوطرفه)' : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearOverride}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>لغو این جابجایی</span>
                    </button>
                  </div>
                )}

                <div>
                  <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 block mb-1">
                    نوع و جهت جابجایی شیفت:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSwapDirection('give_and_take')}
                      className={`p-2.5 rounded-xl border text-center font-bold text-xs transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        swapDirection === 'give_and_take'
                          ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-1 font-black">
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>تبادل متقابل دوطرفه</span>
                      </span>
                      <span className="text-[10px] opacity-85 leading-tight">
                        (من جای او و او جای من)
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSwapDirection('take_shift')}
                      className={`p-2.5 rounded-xl border text-center font-bold text-xs transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        swapDirection === 'take_shift'
                          ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-1 font-black">
                        <span>➡️ من بجای همکار</span>
                      </span>
                      <span className="text-[10px] opacity-85 leading-tight">
                        (اضافه کاری برای من)
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSwapDirection('give_shift')}
                      className={`p-2.5 rounded-xl border text-center font-bold text-xs transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        swapDirection === 'give_shift'
                          ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-1 font-black">
                        <span>⬅️ همکار بجای من</span>
                      </span>
                      <span className="text-[10px] opacity-85 leading-tight">
                        (من استراحت/آف می‌شوم)
                      </span>
                    </button>
                  </div>
                </div>

                {/* Pick from registered colleagues */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                      انتخاب همکار جهت جابجایی شیفت در تاریخ {toPersianDigits(day)} {MONTH_NAMES_FA[month - 1]}:
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold">
                      ({toPersianDigits(samePatternColleagues.length + differentPatternColleagues.length)} همکار)
                    </span>
                  </div>

                  {/* Colleague Search Input */}
                  {(samePatternColleagues.length + differentPatternColleagues.length) > 3 && (
                    <div className="relative">
                      <input
                        type="text"
                        value={colleagueSearchFilter}
                        onChange={(e) => setColleagueSearchFilter(e.target.value)}
                        placeholder="جستجوی نام همکار..."
                        className="w-full pl-3 pr-8 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                    </div>
                  )}

                  {/* Same-pattern colleagues */}
                  {samePatternColleagues.filter((c) =>
                    !colleagueSearchFilter.trim()
                      ? true
                      : (c.personName || '').toLowerCase().includes(colleagueSearchFilter.trim().toLowerCase())
                  ).length > 0 && (
                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-emerald-800 dark:text-emerald-300 font-bold">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span>همکاران با الگوی شیفت یکسان ({targetPatternLabel}):</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                          هم‌الگو
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 max-h-44 overflow-y-auto p-0.5">
                        {samePatternColleagues
                          .filter((c) =>
                            !colleagueSearchFilter.trim()
                              ? true
                              : (c.personName || '').toLowerCase().includes(colleagueSearchFilter.trim().toLowerCase())
                          )
                          .map((colleague) => {
                          const colShift = resolveShiftForDate(
                            colleague,
                            targetDate,
                            dayOverrides || []
                          );
                          const isSelected =
                            selectedColleagueProfileId === colleague.id ||
                            swapPerson === colleague.personName;
                          return (
                            <button
                              key={colleague.id}
                              type="button"
                              onClick={() => {
                                setSwapPerson(colleague.personName);
                                setSelectedColleagueProfileId(colleague.id);
                                setSwapValidationError(null);
                                if (colShift.step.startTime && colShift.step.endTime) {
                                  setSwapStartTime(colShift.step.startTime);
                                  setSwapEndTime(colShift.step.endTime);
                                }
                              }}
                              className={`p-2 rounded-xl text-right text-xs font-bold border transition flex items-center justify-between gap-2 cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm ring-2 ring-emerald-400'
                                  : 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-200 hover:bg-emerald-100/70'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: colleague.color }}
                                />
                                <span className="truncate">{colleague.personName}</span>
                              </div>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-md shrink-0 ${
                                  isSelected
                                    ? 'bg-white/20 text-white font-black'
                                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {colShift.displayTitle}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Different-pattern colleagues (now also selectable without restriction!) */}
                  {differentPatternColleagues.filter((c) =>
                    !colleagueSearchFilter.trim()
                      ? true
                      : (c.personName || '').toLowerCase().includes(colleagueSearchFilter.trim().toLowerCase())
                  ).length > 0 && (
                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300 font-bold">
                        <span className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-blue-500" />
                          <span>سایر همکاران (الگوهای متفاوت):</span>
                        </span>
                        <span className="text-[10px] text-slate-500">قابل انتخاب و جابجایی</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 max-h-44 overflow-y-auto p-0.5">
                        {differentPatternColleagues
                          .filter((c) =>
                            !colleagueSearchFilter.trim()
                              ? true
                              : (c.personName || '').toLowerCase().includes(colleagueSearchFilter.trim().toLowerCase())
                          )
                          .map((colleague) => {
                          const colShift = resolveShiftForDate(
                            colleague,
                            targetDate,
                            dayOverrides || []
                          );
                          const isSelected =
                            selectedColleagueProfileId === colleague.id ||
                            swapPerson === colleague.personName;
                          return (
                            <button
                              key={colleague.id}
                              type="button"
                              onClick={() => {
                                setSwapPerson(colleague.personName);
                                setSelectedColleagueProfileId(colleague.id);
                                setSwapValidationError(null);
                                if (colShift.step.startTime && colShift.step.endTime) {
                                  setSwapStartTime(colShift.step.startTime);
                                  setSwapEndTime(colShift.step.endTime);
                                }
                              }}
                              className={`p-2 rounded-xl text-right text-xs font-bold border transition flex items-center justify-between gap-2 cursor-pointer ${
                                isSelected
                                  ? 'bg-blue-600 text-white border-blue-700 shadow-sm ring-2 ring-blue-400'
                                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: colleague.color }}
                                />
                                <span className="truncate">{colleague.personName}</span>
                              </div>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-md shrink-0 ${
                                  isSelected
                                    ? 'bg-white/20 text-white font-black'
                                    : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {colShift.displayTitle}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Colleague Input Field */}
                <div>
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    نام همکار طرف جابجایی:
                  </span>
                  <input
                    type="text"
                    value={swapPerson}
                    onChange={(e) => {
                      setSwapPerson(e.target.value);
                      setSelectedColleagueProfileId(null);
                      setSwapValidationError(null);
                    }}
                    placeholder="انتخاب از دکمه‌های بالا یا تایپ نام همکار..."
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl font-bold text-xs"
                  />
                </div>

                {/* LIVE SWAP PREVIEW CARD */}
                {(() => {
                  const matchedProfile = allProfiles.find(
                    (p) =>
                      p.id !== targetProfile.id &&
                      (p.id === selectedColleagueProfileId ||
                        p.personName.trim().toLowerCase() === swapPerson.trim().toLowerCase() ||
                        p.name.trim().toLowerCase() === swapPerson.trim().toLowerCase())
                  );
                  const myCurrentShift = resolveShiftForDate(
                    targetProfile,
                    targetDate,
                    dayOverrides || (currentOverride ? [currentOverride] : [])
                  );
                  const colShift = matchedProfile
                    ? resolveShiftForDate(matchedProfile, targetDate, dayOverrides || [])
                    : null;

                  if (!matchedProfile || !colShift) return null;

                  return (
                    <div className="p-3.5 rounded-2xl bg-amber-100/90 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 space-y-2 text-xs animate-in fade-in">
                      <div className="flex items-center justify-between font-black text-amber-950 dark:text-amber-200">
                        <span className="flex items-center gap-1.5">
                          <ArrowRightLeft className="w-4 h-4 text-amber-600" />
                          <span>پیش‌نمایش تغییر شیفت‌ها در تقویم:</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-600 text-white font-black">
                          {swapDirection === 'give_and_take'
                            ? 'تبادل متقابل دوطرفه'
                            : swapDirection === 'take_shift'
                            ? 'من بجای همکار'
                            : 'همکار بجای من'}
                        </span>
                      </div>

                      {swapDirection === 'give_and_take' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                          {/* My Shift Box */}
                          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800">
                            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1 mb-1">
                              <User className="w-3.5 h-3.5 text-blue-600" />
                              <span>شما ({targetProfile.personName}):</span>
                            </div>
                            <div className="text-[10px] text-slate-400 line-through">
                              قبلی: {myCurrentShift.displayTitle}
                            </div>
                            <div className="mt-1 font-black text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                              <span>تبدیل به: {colShift.displayTitle}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              ساعت: {colShift.displayTime}
                            </div>
                          </div>

                          {/* Colleague Shift Box */}
                          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800">
                            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1 mb-1">
                              <Users className="w-3.5 h-3.5 text-amber-600" />
                              <span>همکار ({matchedProfile.personName}):</span>
                            </div>
                            <div className="text-[10px] text-slate-400 line-through">
                              قبلی: {colShift.displayTitle}
                            </div>
                            <div className="mt-1 font-black text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                              <span>تبدیل به: {myCurrentShift.displayTitle}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              ساعت: {myCurrentShift.displayTime}
                            </div>
                          </div>
                        </div>
                      ) : swapDirection === 'take_shift' ? (
                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-[11px] space-y-1">
                          <p className="text-slate-800 dark:text-slate-200">
                            شما در این تاریخ بجای <strong>{matchedProfile.personName}</strong> سر شیفت می‌روید (اضافه‌کاری).
                          </p>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-[11px] space-y-1">
                          <p className="text-slate-800 dark:text-slate-200">
                            <strong>{matchedProfile.personName}</strong> در این تاریخ بجای شما شیفت می‌دهد و شما استراحت خواهید کرد.
                          </p>
                        </div>
                      )}

                      <p className="text-[10px] text-amber-900 dark:text-amber-300 font-bold">
                        ⚡ با ثبت، تقویم کاری <strong>هر دو همکار</strong> به صورت خودکار و هماهنگ به‌روزرسانی می‌شود.
                      </p>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-1">ساعت شروع شیفت جابجا شده:</span>
                    <input
                      type="time"
                      value={swapStartTime}
                      onChange={(e) => setSwapStartTime(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-1">ساعت پایان شیفت:</span>
                    <input
                      type="time"
                      value={swapEndTime}
                      onChange={(e) => setSwapEndTime(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 block mb-1">توضیحات تکمیلی (اختیاری):</span>
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="مثلاً: هماهنگ شده با سرپرست شیفت..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl text-xs"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-black text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    <ArrowRightLeft className="w-4 h-4" />
                    <span>ثبت جابجایی شیفت در تقویم هر دو نفر</span>
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Note only */}
            {activeAction === 'note' && (
              <form
                onSubmit={handleSaveNoteOnly}
                className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 space-y-3 animate-in fade-in"
              >
                <div>
                  <span className="text-[11px] font-bold text-blue-900 dark:text-sky-300 block mb-1">
                    یادداشت کاری یا وظایف شیفت:
                  </span>
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={3}
                    placeholder="مثلاً: تحویل گزارش شیفت شب به مهندس ناظر، بازدید از مخازن..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-xl"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    ذخیره یادداشت روز
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
