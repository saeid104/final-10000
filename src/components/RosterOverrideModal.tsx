import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Calendar,
  User,
  ArrowLeftRight,
  Sun,
  Moon,
  Coffee,
  Clock,
  Check,
  Trash2,
  AlertCircle,
  AlertTriangle,
  Users,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CalendarDays,
  CalendarRange,
  Wrench,
  Search,
  CheckCircle2,
} from 'lucide-react';
import {
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
  GroupRosterConfig,
  GroupShiftKind,
} from '../types';
import {
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
  toPersianDigits,
  getDaysInJalaliMonth,
} from '../utils/jalali';
import { getGroupShiftForDate } from '../utils/rosterCalculator';
import { useModalBackButton } from '../utils/backButtonManager';

interface RosterOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  staff: WorkshopStaffMember | null;
  workshops: Workshop[];
  allStaff: WorkshopStaffMember[];
  rosterConfig: GroupRosterConfig;
  year: number;
  month: number;
  day: number;
  initialOverrideType?: 'swap' | 'leave' | 'overtime' | 'repair';
  existingOverride?: WorkshopDayOverride;
  workshopOverrides?: WorkshopDayOverride[];
  onSaveOverride: (override: WorkshopDayOverride, linkedOverride?: WorkshopDayOverride) => void;
  onDeleteOverride: (overrideId: string, linkedOverrideId?: string) => void;
}

export const RosterOverrideModal: React.FC<RosterOverrideModalProps> = ({
  isOpen,
  onClose,
  staff: initialStaff,
  workshops,
  allStaff,
  rosterConfig,
  year: initialYear,
  month: initialMonth,
  day: initialDay,
  initialOverrideType,
  existingOverride: initialExistingOverride,
  workshopOverrides = [],
  onSaveOverride,
  onDeleteOverride,
}) => {
  useModalBackButton(isOpen, onClose);

  // Selected staff state
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    initialStaff?.id || allStaff[0]?.id || ''
  );

  // Selected date state
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedDay, setSelectedDay] = useState<number>(initialDay);
  const [showCalendarGrid, setShowCalendarGrid] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState<boolean>(false);

  // Synchronize on props change
  useEffect(() => {
    if (initialStaff?.id) setSelectedStaffId(initialStaff.id);
  }, [initialStaff?.id]);

  useEffect(() => {
    setSelectedYear(initialYear);
    setSelectedMonth(initialMonth);
    setSelectedDay(initialDay);
  }, [initialYear, initialMonth, initialDay, isOpen]);

  const activeStaff = (allStaff || []).find((s) => s.id === selectedStaffId) || initialStaff || (allStaff && allStaff[0]) || null;
  const workshop = workshops?.find((w) => w.id === activeStaff?.workshopId);
  const group = rosterConfig?.groups?.find((g) => g.id === activeStaff?.groupId);

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);

  // Lookup override for currently active staff and selected date
  const currentOverride: WorkshopDayOverride | undefined = useMemo(() => {
    if (!isOpen) return undefined;
    return (
      workshopOverrides.find(
        (o) =>
          o.staffId === activeStaff?.id &&
          Number(o.jalaliYear) === Number(selectedYear) &&
          Number(o.jalaliMonth) === Number(selectedMonth) &&
          Number(o.jalaliDay) === Number(selectedDay)
      ) ||
      (activeStaff?.id === initialStaff?.id &&
      selectedDay === initialDay &&
      selectedMonth === initialMonth &&
      selectedYear === initialYear
        ? initialExistingOverride
        : undefined)
    );
  }, [
    isOpen,
    workshopOverrides,
    activeStaff?.id,
    selectedYear,
    selectedMonth,
    selectedDay,
    initialStaff?.id,
    initialDay,
    initialMonth,
    initialYear,
    initialExistingOverride,
  ]);

  // Scheduled shift for this staff on this day
  const targetDate = useMemo(
    () => ({ year: selectedYear, month: selectedMonth, day: selectedDay }),
    [selectedYear, selectedMonth, selectedDay]
  );
  const weekdayIndex = getWeekdayIndex(targetDate);
  const weekday = WEEKDAY_NAMES_FA[weekdayIndex];

  const defaultShift: GroupShiftKind = useMemo(() => {
    if (!isOpen || !group || !rosterConfig) return 'OFF';
    return getGroupShiftForDate(rosterConfig, group, targetDate);
  }, [isOpen, rosterConfig, group, targetDate]);

  // Type: 'swap' | 'leave' | 'overtime' | 'repair'
  const [overrideType, setOverrideType] = useState<'swap' | 'leave' | 'overtime' | 'repair'>(
    initialOverrideType || 'swap'
  );

  // Swap settings
  const [hasSwapSubstitute, setHasSwapSubstitute] = useState<boolean>(true);
  const [swapWithStaffId, setSwapWithStaffId] = useState<string>('');
  const [myNewShiftAfterSwap, setMyNewShiftAfterSwap] = useState<GroupShiftKind>('DAY_12H');
  const [substituteNewShift, setSubstituteNewShift] = useState<GroupShiftKind>('DAY_12H');

  // Leave settings
  const [leaveType, setLeaveType] = useState<'annual' | 'sick' | 'unpaid' | 'hourly'>('annual');
  const [hourlyLeaveHours, setHourlyLeaveHours] = useState<number>(2);
  const [hasLeaveSubstitute, setHasLeaveSubstitute] = useState<boolean>(false);
  const [leaveSubstituteStaffId, setLeaveSubstituteStaffId] = useState<string>('');
  const [isMultiDayLeave, setIsMultiDayLeave] = useState<boolean>(false);
  const [leaveEndDay, setLeaveEndDay] = useState<number>(initialDay);

  // Substitute search filter state
  const [substituteSearch, setSubstituteSearch] = useState<string>('');

  // Keep leaveEndDay in sync with selectedDay
  useEffect(() => {
    setLeaveEndDay((prev) => (prev < selectedDay ? selectedDay : prev));
  }, [selectedDay]);

  // Overtime settings
  const [overtimeHours, setOvertimeHours] = useState<number>(4);

  // Repair / Maintenance settings
  const [repairType, setRepairType] = useState<'preventive' | 'overhaul' | 'emergency' | 'on_call'>('overhaul');
  const [repairHours, setRepairHours] = useState<number>(8);
  const [repairShiftKind, setRepairShiftKind] = useState<GroupShiftKind>('DAY_12H');

  // Notes
  const [notes, setNotes] = useState<string>('');

  // When date or staff changes, re-populate from currentOverride or defaults
  useEffect(() => {
    if (!isOpen) return;
    if (currentOverride) {
      setOverrideType(currentOverride.type);
      if (currentOverride.type === 'swap') {
        setHasSwapSubstitute(!!currentOverride.swapWithStaffId);
        setSwapWithStaffId(currentOverride.swapWithStaffId || '');
        setMyNewShiftAfterSwap(
          currentOverride.swapShiftKind || (defaultShift === 'OFF' ? 'DAY_12H' : 'OFF')
        );
      } else if (currentOverride.type === 'leave') {
        setLeaveType(currentOverride.leaveType || 'annual');
        setHourlyLeaveHours(currentOverride.hourlyLeaveHours || 2);
        setHasLeaveSubstitute(!!currentOverride.substituteStaffId);
        setLeaveSubstituteStaffId(currentOverride.substituteStaffId || '');
      } else if (currentOverride.type === 'overtime') {
        setOvertimeHours(currentOverride.overtimeHours || (defaultShift === 'OFF' ? 12 : 4));
      } else if (currentOverride.type === 'repair') {
        setRepairType(currentOverride.repairType || 'overhaul');
        setRepairHours(currentOverride.repairHours || 8);
        setRepairShiftKind(currentOverride.repairShiftKind || 'DAY_12H');
      }
      setNotes(currentOverride.notes || '');
    } else {
      if (initialOverrideType) {
        setOverrideType(initialOverrideType);
      }
      setMyNewShiftAfterSwap(
        defaultShift === 'DAY_12H' || defaultShift === 'NIGHT_12H' ? 'OFF' : 'DAY_12H'
      );
      setSubstituteNewShift(defaultShift === 'OFF' ? 'DAY_12H' : defaultShift);
      setNotes('');
    }
  }, [isOpen, selectedDay, selectedMonth, selectedYear, selectedStaffId, currentOverride, defaultShift, initialOverrideType]);

  // Eligible substitute candidates enriched with shift status on target date
  const availableSubstitutesWithMeta = useMemo(() => {
    if (!isOpen) return [];
    return (allStaff || [])
      .filter((s) => s && s.id !== activeStaff?.id)
      .map((s) => {
        const grp = rosterConfig?.groups?.find((g) => g.id === s.groupId);
        const scheduled = grp ? getGroupShiftForDate(rosterConfig, grp, targetDate) : 'OFF';
        const existingOvr = (workshopOverrides || []).find(
          (o) =>
            o.staffId === s.id &&
            Number(o.jalaliYear) === Number(selectedYear) &&
            Number(o.jalaliMonth) === Number(selectedMonth) &&
            Number(o.jalaliDay) === Number(selectedDay)
        );
        const effectiveShift: GroupShiftKind = existingOvr
          ? existingOvr.type === 'swap' && existingOvr.swapShiftKind
            ? existingOvr.swapShiftKind
            : existingOvr.type === 'leave'
            ? 'OFF'
            : existingOvr.type === 'repair' && existingOvr.repairShiftKind
            ? existingOvr.repairShiftKind
            : scheduled
          : scheduled;
        const isOff = effectiveShift === 'OFF';
        return {
          ...s,
          scheduledShift: scheduled,
          effectiveShift,
          isOff,
        };
      })
      .sort((a, b) => {
        // Prioritize colleagues who are OFF/Resting on this day so they can substitute!
        if (a.isOff && !b.isOff) return -1;
        if (!a.isOff && b.isOff) return 1;
        return (a.name || '').localeCompare(b.name || '', 'fa');
      });
  }, [isOpen, allStaff, activeStaff?.id, rosterConfig, targetDate, workshopOverrides, selectedYear, selectedMonth, selectedDay]);

  const availableSubstitutes = availableSubstitutesWithMeta;

  // Filtered substitutes based on quick search query
  const filteredSubstitutes = useMemo(() => {
    if (!substituteSearch.trim()) return availableSubstitutes;
    const q = substituteSearch.trim().toLowerCase();
    return availableSubstitutes.filter(
      (s) =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.role && s.role.toLowerCase().includes(q))
    );
  }, [availableSubstitutes, substituteSearch]);

  // Evaluates shift conflict and fatigue risk for a substitute candidate
  const getCandidateConflict = (candidateId: string) => {
    if (!candidateId) return null;
    const candidate = availableSubstitutes.find((s) => s.id === candidateId);
    if (!candidate) return null;

    // Check if candidate already has an active swap on this day
    const candidateExistingOvr = (workshopOverrides || []).find(
      (o) =>
        o.staffId === candidateId &&
        Number(o.jalaliYear) === Number(selectedYear) &&
        Number(o.jalaliMonth) === Number(selectedMonth) &&
        Number(o.jalaliDay) === Number(selectedDay)
    );
    if (candidateExistingOvr?.type === 'swap' && candidateExistingOvr.swapWithStaffName) {
      return {
        severity: 'warning' as const,
        message: `توجه: ${candidate.name} در این روز دارای جابه‌جایی ثبت‌شده با «${candidateExistingOvr.swapWithStaffName}» است. با انتخاب این فرد، جابه‌جایی قبلی او به صورت خودکار لغو و تقویم همکار قبلی وی به شیفت رسمی بازخواهد گشت.`,
      };
    }

    if (candidate.isOff) {
      return {
        severity: 'safe' as const,
        message: `${candidate.name} طبق برنامه شیفت در این تاریخ در استراحت (OFF) است و فاقد تعارض کاری می‌باشد.`,
      };
    }

    const isNight =
      candidate.effectiveShift === 'NIGHT_12H' ||
      candidate.effectiveShift === 'NIGHT_8H';

    if (isNight) {
      return {
        severity: 'danger' as const,
        message: `هشدار خستگی مفرط و تعارض سنگین: ${candidate.name} در این روز شیفت شب‌کار دارد! تعیین همزمان این فرد ممکن است سبب بیش از ۱۲ ساعت کار پیوسته و نقض ایمنی شود.`,
      };
    }

    return {
      severity: 'warning' as const,
      message: `توجه به همپوشانی: ${candidate.name} در این روز دارای شیفت کاری فعال (${getShiftLabel(candidate.effectiveShift).split('(')[0].trim()}) است.`,
    };
  };

  // Substitute details
  const selectedSubstituteStaff = availableSubstitutes.find((s) => s.id === swapWithStaffId);

  // Substitute group and scheduled shift on target date
  const substituteGroup = useMemo(() => {
    if (!isOpen || !selectedSubstituteStaff?.groupId) return undefined;
    return rosterConfig?.groups?.find((g) => g.id === selectedSubstituteStaff?.groupId);
  }, [isOpen, rosterConfig?.groups, selectedSubstituteStaff?.groupId]);

  const substituteScheduledShift: GroupShiftKind = useMemo(() => {
    if (!isOpen || !substituteGroup || !rosterConfig) return 'OFF';
    return getGroupShiftForDate(rosterConfig, substituteGroup, targetDate);
  }, [isOpen, rosterConfig, substituteGroup, targetDate]);

  // When substitute changes, intelligently propose mutual swap
  const handleSelectSubstitute = (chosenId: string) => {
    setSwapWithStaffId(chosenId);
    if (!chosenId) return;
    const subStaff = availableSubstitutes.find((s) => s.id === chosenId);
    if (subStaff) {
      const subGrp = rosterConfig.groups.find((g) => g.id === subStaff.groupId);
      const subShift = subGrp ? getGroupShiftForDate(rosterConfig, subGrp, targetDate) : 'OFF';
      // My new shift = colleague's scheduled shift
      setMyNewShiftAfterSwap(subShift);
      // Colleague's new shift = my scheduled shift
      setSubstituteNewShift(defaultShift);
    }
  };

  // Helper label for shift kinds
  const getShiftLabel = (kind: GroupShiftKind) => {
    switch (kind) {
      case 'DAY_12H':
        return 'روزکار (۱۲ ساعت)';
      case 'NIGHT_12H':
        return 'شب‌کار (۱۲ ساعت)';
      case 'SHIFT_24H':
        return 'شیفت ۲۴ ساعته';
      case 'EVENING_8H':
        return 'عصرکار (۸ ساعت)';
      case 'OFF':
      default:
        return 'استراحت (OFF)';
    }
  };

  // Handlers for Day navigation
  const handlePrevDay = () => {
    if (selectedDay > 1) {
      setSelectedDay((prev) => prev - 1);
    } else if (selectedMonth > 1) {
      const prevM = selectedMonth - 1;
      setSelectedMonth(prevM);
      setSelectedDay(getDaysInJalaliMonth(selectedYear, prevM));
    }
  };

  const handleNextDay = () => {
    if (selectedDay < daysInMonth) {
      setSelectedDay((prev) => prev + 1);
    } else if (selectedMonth < 12) {
      setSelectedMonth((prev) => prev + 1);
      setSelectedDay(1);
    }
  };

  // Handler: Save
  const handleSave = () => {
    setValidationError(null);
    if (!activeStaff) {
      setValidationError('لطفاً ابتدا پرسنل مورد نظر را انتخاب نمایید.');
      return;
    }
    const overrideId = currentOverride
      ? currentOverride.id
      : `ov-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

    const isSameSwapPartner =
      currentOverride?.type === 'swap' &&
      currentOverride.swapWithStaffId === swapWithStaffId;

    const linkedId =
      isSameSwapPartner && currentOverride?.linkedOverrideId
        ? currentOverride.linkedOverrideId
        : `ov-linked-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

    if (overrideType === 'swap') {
      if (hasSwapSubstitute && !swapWithStaffId) {
        setValidationError('لطفاً همکار جانشین را برای جابه‌جایی نوبت انتخاب نمایید.');
        return;
      }

      const requesterOverride: WorkshopDayOverride = {
        id: overrideId,
        workshopId: activeStaff.workshopId,
        staffId: activeStaff.id,
        staffName: activeStaff.name,
        jalaliYear: selectedYear,
        jalaliMonth: selectedMonth,
        jalaliDay: selectedDay,
        type: 'swap',
        hasSubstitute: hasSwapSubstitute,
        swapWithStaffId: hasSwapSubstitute && selectedSubstituteStaff ? selectedSubstituteStaff.id : undefined,
        swapWithStaffName: hasSwapSubstitute && selectedSubstituteStaff ? selectedSubstituteStaff.name : undefined,
        swapShiftKind: myNewShiftAfterSwap,
        swapDirection: 'requester',
        notes,
        createdAt: new Date().toISOString(),
      };

      let linkedSubstituteOverride: WorkshopDayOverride | undefined = undefined;
      if (hasSwapSubstitute && selectedSubstituteStaff) {
        linkedSubstituteOverride = {
          id: linkedId,
          workshopId: selectedSubstituteStaff.workshopId,
          staffId: selectedSubstituteStaff.id,
          staffName: selectedSubstituteStaff.name,
          jalaliYear: selectedYear,
          jalaliMonth: selectedMonth,
          jalaliDay: selectedDay,
          type: 'swap',
          hasSubstitute: true,
          swapWithStaffId: activeStaff.id,
          swapWithStaffName: activeStaff.name,
          swapShiftKind: substituteNewShift,
          swapDirection: 'substitute',
          linkedOverrideId: overrideId,
          notes: `جابه‌جایی نوبت با ${activeStaff.name}`,
          createdAt: new Date().toISOString(),
        };
        requesterOverride.linkedOverrideId = linkedId;
      }

      onSaveOverride(requesterOverride, linkedSubstituteOverride);
    } else if (overrideType === 'leave') {
      const subStaff = hasLeaveSubstitute && leaveSubstituteStaffId
        ? allStaff.find((s) => s.id === leaveSubstituteStaffId)
        : undefined;

      const isRange = isMultiDayLeave && leaveType !== 'hourly' && leaveEndDay > selectedDay;
      const endDayToSave = isRange ? leaveEndDay : selectedDay;

      for (let d = selectedDay; d <= endDayToSave; d++) {
        const dayOverrideId = d === selectedDay ? overrideId : `ov-range-${Date.now()}-${d}-${Math.random().toString(36).slice(2, 6)}`;
        const dayLinkedId = `ov-sub-${Date.now()}-${d}-${Math.random().toString(36).slice(2, 6)}`;

        const leaveOverride: WorkshopDayOverride = {
          id: dayOverrideId,
          workshopId: activeStaff.workshopId,
          staffId: activeStaff.id,
          staffName: activeStaff.name,
          jalaliYear: selectedYear,
          jalaliMonth: selectedMonth,
          jalaliDay: d,
          type: 'leave',
          leaveType,
          hourlyLeaveHours: leaveType === 'hourly' ? hourlyLeaveHours : undefined,
          hasSubstitute: hasLeaveSubstitute,
          substituteStaffId: hasLeaveSubstitute ? leaveSubstituteStaffId : undefined,
          substituteStaffName: subStaff ? subStaff.name : undefined,
          notes: isRange
            ? `${notes ? notes + ' | ' : ''}بازه مرخصی ${toPersianDigits(selectedDay)} تا ${toPersianDigits(leaveEndDay)} ${MONTH_NAMES_FA[selectedMonth - 1]}`
            : notes,
          createdAt: new Date().toISOString(),
        };

        let linkedLeaveSubstituteOverride: WorkshopDayOverride | undefined = undefined;
        if (hasLeaveSubstitute && subStaff) {
          linkedLeaveSubstituteOverride = {
            id: dayLinkedId,
            workshopId: subStaff.workshopId,
            staffId: subStaff.id,
            staffName: subStaff.name,
            jalaliYear: selectedYear,
            jalaliMonth: selectedMonth,
            jalaliDay: d,
            type: 'swap',
            hasSubstitute: true,
            swapWithStaffId: activeStaff.id,
            swapWithStaffName: activeStaff.name,
            swapShiftKind: defaultShift === 'OFF' ? 'DAY_12H' : defaultShift,
            swapDirection: 'substitute',
            linkedOverrideId: dayOverrideId,
            notes: `جانشین مرخصی ${activeStaff.name}`,
            createdAt: new Date().toISOString(),
          };
          leaveOverride.linkedOverrideId = dayLinkedId;
        }

        onSaveOverride(leaveOverride, linkedLeaveSubstituteOverride);
      }
    } else if (overrideType === 'overtime') {
      const otOverride: WorkshopDayOverride = {
        id: overrideId,
        workshopId: activeStaff.workshopId,
        staffId: activeStaff.id,
        staffName: activeStaff.name,
        jalaliYear: selectedYear,
        jalaliMonth: selectedMonth,
        jalaliDay: selectedDay,
        type: 'overtime',
        overtimeHours,
        notes,
        createdAt: new Date().toISOString(),
      };
      onSaveOverride(otOverride);
    } else if (overrideType === 'repair') {
      const repOverride: WorkshopDayOverride = {
        id: overrideId,
        workshopId: activeStaff.workshopId,
        staffId: activeStaff.id,
        staffName: activeStaff.name,
        jalaliYear: selectedYear,
        jalaliMonth: selectedMonth,
        jalaliDay: selectedDay,
        type: 'repair',
        repairType,
        repairHours,
        repairShiftKind,
        notes,
        createdAt: new Date().toISOString(),
      };
      onSaveOverride(repOverride);
    }

    onClose();
  };

  const handleDelete = () => {
    if (!currentOverride) return;
    onDeleteOverride(currentOverride.id, currentOverride.linkedOverrideId);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl text-right my-auto max-h-[92vh] flex flex-col overflow-hidden">
        {/* Sticky Header - Always pinned at top */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-3">
            <span
              className={`p-2.5 rounded-2xl ${
                overrideType === 'repair'
                  ? 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300'
                  : overrideType === 'leave'
                  ? 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                  : overrideType === 'overtime'
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
              }`}
            >
              {overrideType === 'repair' ? (
                <Wrench className="w-5 h-5" />
              ) : (
                <ArrowLeftRight className="w-5 h-5" />
              )}
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {overrideType === 'repair'
                  ? 'ثبت و تنظیم نوبت تعمیرات و اورهال'
                  : overrideType === 'leave'
                  ? 'ثبت مرخصی پرسنل'
                  : overrideType === 'overtime'
                  ? 'ثبت اضافه‌کاری پرسنل'
                  : 'ثبت جابه‌جایی و تعویض نوبت'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeStaff?.name} ({activeStaff?.role}) • {workshop?.name || 'کارگاه'} • گروه{' '}
                {group?.name || 'سازمانی'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body - Contained within modal */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* Validation Error Banner */}
          {validationError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-2xl flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300 font-bold animate-in fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{validationError}</span>
              </div>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 1. Personnel Selector Row */}
        <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-1">
            <User className="w-4 h-4 text-purple-600 shrink-0" />
            <span className="font-bold text-slate-700 dark:text-slate-300 shrink-0">پرسنل مورد نظر:</span>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="flex-1 p-1.5 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
            >
              {allStaff.map((s) => {
                const ws = workshops.find((w) => w.id === s.workshopId);
                return (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role}) - {ws?.name?.split('(')[0] || 'کارگاه'}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* 2. Date Selection & Day Navigator (Visual Day Picker) */}
        <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevDay}
                className="p-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                title="روز قبل"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 font-black text-slate-900 dark:text-white">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>
                  {weekday}، {toPersianDigits(selectedDay)} {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleNextDay}
                className="p-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                title="روز بعد"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="p-1.5 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
              >
                {MONTH_NAMES_FA.map((mName, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {mName}
                  </option>
                ))}
              </select>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="p-1.5 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
              >
                {[1402, 1403, 1404, 1405, 1406, 1407, 1408].map((yr) => (
                  <option key={yr} value={yr}>
                    {toPersianDigits(yr)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowCalendarGrid(!showCalendarGrid)}
              className="px-2.5 py-1.5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-bold flex items-center gap-1 cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>{showCalendarGrid ? 'بستن تقویم روزها' : 'انتخاب از تقویم روزها'}</span>
            </button>
          </div>

          {/* Interactive Day Grid (1 to 30/31) */}
          {showCalendarGrid && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="text-[11px] font-bold text-slate-500 mb-1.5 flex items-center justify-between">
                <span>جهت انتخاب، روی روز مورد نظر کلیک کنید:</span>
                <span className="text-[10px] text-slate-400">نقاط بنفش = روزهای دارای تغییر</span>
              </div>
              <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5 max-h-40 overflow-y-auto p-1">
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const d = i + 1;
                  const isSelected = d === selectedDay;
                  const dDate = { year: selectedYear, month: selectedMonth, day: d };
                  const dWeekdayIdx = getWeekdayIndex(dDate);
                  const isFri = dWeekdayIdx === 6;

                  // Has override on this day for this staff?
                  const hasOv = workshopOverrides.some(
                    (o) =>
                      o.staffId === activeStaff?.id &&
                      Number(o.jalaliYear) === Number(selectedYear) &&
                      Number(o.jalaliMonth) === Number(selectedMonth) &&
                      Number(o.jalaliDay) === Number(d)
                  );

                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDay(d)}
                      className={`relative p-1.5 rounded-xl text-center font-bold text-xs transition cursor-pointer flex flex-col items-center justify-center ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-md ring-2 ring-blue-400'
                          : hasOv
                          ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-700'
                          : isFri
                          ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100'
                          : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750'
                      }`}
                    >
                      <span>{toPersianDigits(d)}</span>
                      <span
                        className={`text-[9px] ${
                          isSelected ? 'text-blue-100' : isFri ? 'text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        {WEEKDAY_NAMES_FA[dWeekdayIdx].slice(0, 1)}
                      </span>
                      {hasOv && !isSelected && (
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-purple-600" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Current Scheduled Shift Info */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 text-slate-500 font-bold">
              <span>شیفت طبق برنامه روتین:</span>
              {defaultShift === 'DAY_12H' ? (
                <span className="text-amber-600 dark:text-amber-400 font-black flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5" /> روزکار (۱۲س)
                </span>
              ) : defaultShift === 'NIGHT_12H' ? (
                <span className="text-sky-600 dark:text-sky-400 font-black flex items-center gap-1">
                  <Moon className="w-3.5 h-3.5" /> شب‌کار (۱۲س)
                </span>
              ) : (
                <span className="text-slate-600 dark:text-slate-400 font-black flex items-center gap-1">
                  <Coffee className="w-3.5 h-3.5" /> استراحت (OFF)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Existing Override Alert */}
        {currentOverride && (
          <div className="p-3 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/50 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
              <div className="text-purple-900 dark:text-purple-300 font-bold">
                تغییر قبلی ثبت شده:{' '}
                <span className="font-black">
                  {currentOverride.type === 'swap'
                    ? currentOverride.hasSubstitute
                      ? `جابه‌جایی متقابل با ${currentOverride.swapWithStaffName || 'همکار'}`
                      : 'تغییر شیفت انفرادی'
                    : currentOverride.type === 'leave'
                    ? `مرخصی (${
                        currentOverride.leaveType === 'annual'
                          ? 'استحقاقی'
                          : currentOverride.leaveType === 'sick'
                          ? 'استعلاجی'
                          : currentOverride.leaveType === 'hourly'
                          ? `${toPersianDigits(currentOverride.hourlyLeaveHours || 0)} ساعت ساعتی`
                          : 'بدون حقوق'
                      })`
                    : currentOverride.type === 'repair'
                    ? `عملیات تعمیرات و اورهال (${
                        currentOverride.repairType === 'overhaul'
                          ? 'اورهال کامل'
                          : currentOverride.repairType === 'emergency'
                          ? 'تعمیرات اضطراری'
                          : currentOverride.repairType === 'on_call'
                          ? 'کشیک تعمیرات'
                          : 'تعمیرات پیشگیرانه PM'
                      } - ${toPersianDigits(currentOverride.repairHours || 8)} ساعت)`
                    : `اضافه‌کاری (${toPersianDigits(currentOverride.overtimeHours || 0)} ساعت)`}
                </span>
              </div>
            </div>
            <button
              onClick={handleDelete}
              className="px-2 py-1 text-[11px] font-black text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/60 rounded-lg cursor-pointer"
            >
              حذف
            </button>
          </div>
        )}

        {/* 3. Action Mode Selector Tabs (Swap / Leave / Overtime / Repair) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setOverrideType('swap')}
            className={`py-2 px-2 text-xs font-black rounded-xl transition flex items-center justify-center gap-1 cursor-pointer ${
              overrideType === 'swap'
                ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>جابه‌جایی نوبت</span>
          </button>

          <button
            type="button"
            onClick={() => setOverrideType('leave')}
            className={`py-2 px-2 text-xs font-black rounded-xl transition flex items-center justify-center gap-1 cursor-pointer ${
              overrideType === 'leave'
                ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>مرخصی</span>
          </button>

          <button
            type="button"
            onClick={() => setOverrideType('overtime')}
            className={`py-2 px-2 text-xs font-black rounded-xl transition flex items-center justify-center gap-1 cursor-pointer ${
              overrideType === 'overtime'
                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>اضافه‌کاری</span>
          </button>

          <button
            type="button"
            onClick={() => setOverrideType('repair')}
            className={`py-2 px-2 text-xs font-black rounded-xl transition flex items-center justify-center gap-1 cursor-pointer ${
              overrideType === 'repair'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-sm ring-1 ring-teal-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-teal-600" />
            <span>تعمیرات و اورهال</span>
          </button>
        </div>

        {/* ======================================================= */}
        {/* OPTION 1: SWAP SETTINGS                                 */}
        {/* ======================================================= */}
        {overrideType === 'swap' && (
          <div className="space-y-3.5 p-3.5 rounded-2xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-800/40">
            {/* Substitute Toggle */}
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-purple-600" />
                <span>تعیین همکار جانشین جهت تعویض شیفت:</span>
              </label>
              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setHasSwapSubstitute(true)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                    hasSwapSubstitute
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  تعویض با همکار
                </button>
                <button
                  type="button"
                  onClick={() => setHasSwapSubstitute(false)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                    !hasSwapSubstitute
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  تغییر انفرادی
                </button>
              </div>
            </div>

            {/* If has substitute */}
            {hasSwapSubstitute ? (
              <div className="space-y-3 pt-2 border-t border-purple-200/60 dark:border-purple-800/40">
                {currentOverride?.type === 'swap' && currentOverride.swapWithStaffName && (
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      <strong>توجه:</strong> در حال حاضر برای {activeStaff?.name} جابه‌جایی با «{currentOverride.swapWithStaffName}» ثبت شده است. در صورت ثبت جابه‌جایی جدید با فرد دیگر، جابه‌جایی قبلی به طور خودکار لغو شده و تقویم همکار قبلی به شیفت رسمی خود بازمی‌گردد.
                    </span>
                  </div>
                )}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      انتخاب همکار جایگزین:
                    </label>
                    {substituteSearch && (
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold">
                        {toPersianDigits(filteredSubstitutes.length)} نفر یافته شد
                      </span>
                    )}
                  </div>

                  {/* Quick Search Bar */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="جستجوی سریع نام یا سمت همکار..."
                      value={substituteSearch}
                      onChange={(e) => setSubstituteSearch(e.target.value)}
                      className="w-full pr-8 pl-8 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-purple-400"
                    />
                    {substituteSearch && (
                      <button
                        type="button"
                        onClick={() => setSubstituteSearch('')}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <select
                    value={swapWithStaffId}
                    onChange={(e) => handleSelectSubstitute(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <option value="">-- انتخاب همکار --</option>
                    {filteredSubstitutes.map((s) => {
                      const ws = workshops.find((w) => w.id === s.workshopId);
                      const grp = rosterConfig.groups.find((g) => g.id === s.groupId);
                      const shiftName = s.isOff
                        ? '🟢 استراحت (آزاد جهت جابه‌جایی)'
                        : `⚪ مشغول: ${getShiftLabel(s.effectiveShift).split('(')[0].trim()}`;
                      return (
                        <option key={s.id} value={s.id}>
                          {shiftName} | {s.name} ({s.role}) - گروه {grp?.name || 'نامشخص'} - {ws?.name?.split('(')[0] || 'کارگاه'}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Candidate Shift Conflict & Fatigue Risk Alert */}
                {swapWithStaffId && (() => {
                  const conflict = getCandidateConflict(swapWithStaffId);
                  if (!conflict) return null;
                  return (
                    <div
                      className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                        conflict.severity === 'safe'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800'
                          : conflict.severity === 'danger'
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-800'
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800'
                      }`}
                    >
                      {conflict.severity === 'safe' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <span className="font-bold leading-relaxed">{conflict.message}</span>
                    </div>
                  );
                })()}

                {/* Mutual Swap Info Box */}
                {selectedSubstituteStaff && (
                  <div className="p-3 bg-purple-100/70 dark:bg-purple-950/60 rounded-xl border border-purple-300 dark:border-purple-700 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-black text-purple-950 dark:text-purple-200">
                      <span>شیفت پیش‌فرض {activeStaff?.name}: {getShiftLabel(defaultShift)}</span>
                      <span>شیفت پیش‌فرض {selectedSubstituteStaff.name}: {getShiftLabel(substituteScheduledShift)}</span>
                    </div>
                    <p className="text-[11px] text-purple-800 dark:text-purple-300 leading-relaxed font-bold">
                      💡 با ثبت این جابه‌جایی، تغییر به صورت همزمان و متقابل برای هر دو همکار ذخیره شده و در تقویم و کارنامه هر دو نفر اعمال می‌گردد.
                    </p>
                  </div>
                )}

                {/* Shift assignment grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      شیفت جدید {activeStaff?.name}:
                    </div>
                    <select
                      value={myNewShiftAfterSwap}
                      onChange={(e) => setMyNewShiftAfterSwap(e.target.value as GroupShiftKind)}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold"
                    >
                      <option value="OFF">استراحت (OFF)</option>
                      <option value="DAY_12H">روزکار (۱۲ ساعت)</option>
                      <option value="NIGHT_12H">شب‌کار (۱۲ ساعت)</option>
                      <option value="NORMAL_8H">روزکار عادی (۸ ساعت)</option>
                      <option value="EVENING_8H">عصرکار (۸ ساعت)</option>
                    </select>
                  </div>

                  <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      شیفت همکار ({selectedSubstituteStaff?.name || 'جانشین'}):
                    </div>
                    <select
                      value={substituteNewShift}
                      onChange={(e) => setSubstituteNewShift(e.target.value as GroupShiftKind)}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold"
                    >
                      <option value="DAY_12H">روزکار (۱۲ ساعت)</option>
                      <option value="NIGHT_12H">شب‌کار (۱۲ ساعت)</option>
                      <option value="OFF">استراحت (OFF)</option>
                      <option value="NORMAL_8H">روزکار عادی (۸ ساعت)</option>
                      <option value="EVENING_8H">عصرکار (۸ ساعت)</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="pt-2 border-t border-purple-200/60 dark:border-purple-800/40">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  شیفت مورد نظر برای {activeStaff?.name} در این روز:
                </label>
                <select
                  value={myNewShiftAfterSwap}
                  onChange={(e) => setMyNewShiftAfterSwap(e.target.value as GroupShiftKind)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="OFF">استراحت (OFF)</option>
                  <option value="DAY_12H">روزکار (۱۲ ساعت)</option>
                  <option value="NIGHT_12H">شب‌کار (۱۲ ساعت)</option>
                  <option value="NORMAL_8H">روزکار عادی (۸ ساعت)</option>
                  <option value="EVENING_8H">عصرکار (۸ ساعت)</option>
                </select>
              </div>
            )}
          </div>
        )}

        {/* ======================================================= */}
        {/* OPTION 2: LEAVE SETTINGS                                */}
        {/* ======================================================= */}
        {overrideType === 'leave' && (
          <div className="space-y-3.5 p-3.5 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40">
            {/* Leave Type Buttons */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                نوع مرخصی:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setLeaveType('annual')}
                  className={`p-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    leaveType === 'annual'
                      ? 'bg-amber-600 text-white border-amber-700 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  استحقاقی (روزانه)
                </button>
                <button
                  type="button"
                  onClick={() => setLeaveType('sick')}
                  className={`p-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    leaveType === 'sick'
                      ? 'bg-amber-600 text-white border-amber-700 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  استعلاجی
                </button>
                <button
                  type="button"
                  onClick={() => setLeaveType('hourly')}
                  className={`p-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    leaveType === 'hourly'
                      ? 'bg-amber-600 text-white border-amber-700 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  ساعتی
                </button>
                <button
                  type="button"
                  onClick={() => setLeaveType('unpaid')}
                  className={`p-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    leaveType === 'unpaid'
                      ? 'bg-amber-600 text-white border-amber-700 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  بدون حقوق
                </button>
              </div>
            </div>

            {/* Hourly Leave Input */}
            {leaveType === 'hourly' && (
              <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  تعداد ساعات مرخصی:
                </span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={hourlyLeaveHours}
                  onChange={(e) => setHourlyLeaveHours(Number(e.target.value))}
                  className="w-20 p-1 px-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-black text-center"
                />
                <span className="text-xs text-slate-500">ساعت</span>
              </div>
            )}

            {/* Multi-Day Leave Date Range Option (For Daily Leaves) */}
            {leaveType !== 'hourly' && (
              <div className="p-3 bg-white dark:bg-slate-800/90 rounded-2xl border border-amber-200 dark:border-amber-800/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-black text-slate-800 dark:text-slate-100">
                    <input
                      type="checkbox"
                      checked={isMultiDayLeave}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIsMultiDayLeave(checked);
                        if (checked && leaveEndDay < selectedDay) {
                          setLeaveEndDay(Math.min(selectedDay + 2, daysInMonth));
                        }
                      }}
                      className="w-4 h-4 text-amber-600 rounded-md border-slate-300 focus:ring-amber-500 cursor-pointer"
                    />
                    <CalendarRange className="w-4 h-4 text-amber-600" />
                    <span>ثبت مرخصی برای چند روز متوالی (بازه تاریخی)</span>
                  </label>

                  {isMultiDayLeave && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[11px] font-black border border-amber-300 dark:border-amber-800">
                      {toPersianDigits(Math.max(1, leaveEndDay - selectedDay + 1))} روز پیوسته
                    </span>
                  )}
                </div>

                {isMultiDayLeave && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center gap-2 flex-wrap text-xs">
                    <span className="text-slate-600 dark:text-slate-400 font-bold">از تاریخ:</span>
                    <span className="font-black text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-1 rounded-lg border border-amber-200 dark:border-amber-800">
                      {toPersianDigits(selectedDay)} {MONTH_NAMES_FA[selectedMonth - 1]}
                    </span>

                    <span className="text-slate-600 dark:text-slate-400 font-bold">تا تاریخ:</span>
                    <select
                      value={leaveEndDay}
                      onChange={(e) => setLeaveEndDay(Number(e.target.value))}
                      className="p-1 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-black text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      {Array.from({ length: daysInMonth - selectedDay + 1 }, (_, i) => selectedDay + i).map((d) => (
                        <option key={d} value={d}>
                          {toPersianDigits(d)} {MONTH_NAMES_FA[selectedMonth - 1]}
                        </option>
                      ))}
                    </select>

                    <span className="text-[11px] text-slate-500 font-medium">
                      (مرخصی به تفکیک برای همه {toPersianDigits(leaveEndDay - selectedDay + 1)} روز در جدول ذخیره خواهد شد)
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Leave Substitute Toggle */}
            <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-amber-600" />
                  <span>آیا برای این مرخصی جانشین تعیین شده است؟</span>
                </label>
                <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setHasLeaveSubstitute(true)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                      hasLeaveSubstitute
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    بله (با جانشین)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasLeaveSubstitute(false)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                      !hasLeaveSubstitute
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    خیر (بدون جانشین)
                  </button>
                </div>
              </div>

              {hasLeaveSubstitute && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      انتخاب همکار جانشین مرخصی:
                    </label>
                    {substituteSearch && (
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                        {toPersianDigits(filteredSubstitutes.length)} نفر یافته شد
                      </span>
                    )}
                  </div>

                  {/* Quick Search Bar */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="جستجوی سریع نام یا سمت همکار..."
                      value={substituteSearch}
                      onChange={(e) => setSubstituteSearch(e.target.value)}
                      className="w-full pr-8 pl-8 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-amber-400"
                    />
                    {substituteSearch && (
                      <button
                        type="button"
                        onClick={() => setSubstituteSearch('')}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <select
                    value={leaveSubstituteStaffId}
                    onChange={(e) => setLeaveSubstituteStaffId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <option value="">-- انتخاب همکار جانشین --</option>
                    {filteredSubstitutes.map((s) => {
                      const ws = workshops.find((w) => w.id === s.workshopId);
                      const grp = rosterConfig.groups.find((g) => g.id === s.groupId);
                      const shiftName = s.isOff
                        ? '🟢 استراحت (آماده جانشینی)'
                        : `⚪ مشغول: ${getShiftLabel(s.effectiveShift).split('(')[0].trim()}`;
                      return (
                        <option key={s.id} value={s.id}>
                          {shiftName} | {s.name} ({s.role}) - گروه {grp?.name || 'نامشخص'} - {ws?.name?.split('(')[0] || 'کارگاه'}
                        </option>
                      );
                    })}
                  </select>

                  {/* Candidate Conflict Alert */}
                  {leaveSubstituteStaffId && (() => {
                    const conflict = getCandidateConflict(leaveSubstituteStaffId);
                    if (!conflict) return null;
                    return (
                      <div
                        className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                          conflict.severity === 'safe'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800'
                            : conflict.severity === 'danger'
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-800'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800'
                        }`}
                      >
                        {conflict.severity === 'safe' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <span className="font-bold leading-relaxed">{conflict.message}</span>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================= */}
        {/* OPTION 3: OVERTIME                                      */}
        {/* ======================================================= */}
        {overrideType === 'overtime' && (
          <div className="space-y-3.5 p-3.5 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                مدت زمان اضافه‌کاری:
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[2, 4, 6, 8, 12].map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => setOvertimeHours(hours)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer border ${
                      overtimeHours === hours
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    {toPersianDigits(hours)} ساعت
                  </button>
                ))}
              </div>
            </div>

            <div className="p-2 bg-emerald-100/60 dark:bg-emerald-900/30 rounded-xl text-[11px] text-emerald-800 dark:text-emerald-300">
              اضافه‌کاری به‌صورت مستقیم به سابقه و کارنامه نوبت‌کاری این پرسنل اضافه شده و نیازی به جانشین ندارد.
            </div>
          </div>
        )}

        {/* ======================================================= */}
        {/* OPTION 4: REPAIR & MAINTENANCE                          */}
        {/* ======================================================= */}
        {overrideType === 'repair' && (
          <div className="space-y-3.5 p-3.5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/25 border border-teal-200 dark:border-teal-800/50 animate-in fade-in">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-teal-600" />
                <span>نوع عملیات تعمیرات و نگهداری برای این روز:</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {
                    id: 'overhaul',
                    title: 'اورهال و شات‌دان (Major Overhaul)',
                    desc: 'تعمیرات اساسی و نوسازی کلی خط تولید یا تجهیزات سنگین با توقف برنامه‌ریزی‌شده',
                    badge: 'شات‌دان کامل',
                  },
                  {
                    id: 'preventive',
                    title: 'تعمیرات دوره‌ای (PM)',
                    desc: 'سرویس‌های روتین، روغن‌کاری، کالیبراسیون و آچارکشی پیشگیرانه تجهیزات',
                    badge: 'سرویس دوره‌ای',
                  },
                  {
                    id: 'emergency',
                    title: 'تعمیرات اضطراری (EM)',
                    desc: 'رفع خرابی ناگهانی، توقف پیش‌بینی‌نشده، نشتی بحرانی یا نقص فنی غیرمنتظره',
                    badge: 'فوری و بحرانی',
                  },
                  {
                    id: 'on_call',
                    title: 'کشیک و آماده‌باش (On-Call)',
                    desc: 'حضور در محل یا آماده‌باش آنکال جهت پاسخگویی به فراخوان فوری خارج از نوبت',
                    badge: 'آماده‌باش',
                  },
                ].map((item) => {
                  const isSelected = repairType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRepairType(item.id as any)}
                      className={`p-3 rounded-2xl text-right transition cursor-pointer border flex flex-col justify-between gap-1.5 ${
                        isSelected
                          ? 'bg-teal-600 text-white border-teal-700 shadow-sm ring-2 ring-teal-400/50'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-teal-50/60 dark:hover:bg-teal-950/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-black ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                          {item.title}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-md font-bold shrink-0 ${
                            isSelected
                              ? 'bg-teal-700 text-teal-100'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <p className={`text-[11px] leading-relaxed ${isSelected ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'}`}>
                        {item.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shift hours & shift title selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-teal-100 dark:border-teal-900/40">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                  مدت زمان عملیات تعمیراتی:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[8, 12, 24].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setRepairHours(h)}
                      className={`p-2 rounded-xl text-xs font-bold transition cursor-pointer border text-center ${
                        repairHours === h
                          ? 'bg-teal-600 text-white border-teal-700 font-black shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {toPersianDigits(h)} ساعت
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                  عنوان شیفت در گزارش و کارنامه:
                </label>
                <select
                  value={repairShiftKind}
                  onChange={(e) => setRepairShiftKind(e.target.value as GroupShiftKind)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="DAY_12H">شیفت روزکار تعمیرات (۸ تا ۱۲ ساعته)</option>
                  <option value="NIGHT_12H">شیفت شب‌کار تعمیرات و نگهداری</option>
                  <option value="SHIFT_24H">شیفت ۲۴ساعته تعمیرات اضطراری</option>
                </select>
              </div>
            </div>

            <div className="p-2.5 bg-teal-100/60 dark:bg-teal-900/30 rounded-xl text-[11px] text-teal-900 dark:text-teal-200 leading-relaxed">
              این روز در ماتریس تقویم با نشان ویژه <strong>تعمیرات و اورهال</strong> و رنگ فیروزه‌ای متمایز نمایش داده شده و در ستون اختصاصی تعمیرات کارنامه محاسبه می‌گردد.
            </div>
          </div>
        )}

        {/* Notes Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            {overrideType === 'repair' ? 'شرح دستور کار / تجهیزات یا علت تعمیرات:' : 'توضیحات و علت (اختیاری):'}
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              overrideType === 'repair'
                ? 'مثلاً: اورهال خط نورد، تعویض پمپ روغن، دستور کار شماره ۱۲۴۰...'
                : 'مثلاً: هماهنگ شده با سرپرست، تعویض شیفت خط ۱...'
            }
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          />
        </div>

        </div>

        {/* Modal Actions - Sticky Footer */}
        <div className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50 dark:bg-slate-900 flex items-center justify-between z-10">
          {currentOverride ? (
            isConfirmingDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-600 font-black">مطمئنید؟</span>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-black hover:bg-rose-700 cursor-pointer"
                >
                  بله، حذف شود
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingDelete(false)}
                  className="px-2 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsConfirmingDelete(true)}
                className="px-3 py-2 rounded-xl text-xs font-black text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف تغییر</span>
              </button>
            )
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleSave}
              className={`px-5 py-2.5 rounded-xl text-white text-xs font-black shadow-md transition cursor-pointer flex items-center gap-1.5 ${
                overrideType === 'repair'
                  ? 'bg-teal-600 hover:bg-teal-700'
                  : overrideType === 'leave'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : overrideType === 'overtime'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-purple-600 hover:bg-purple-700'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>
                {overrideType === 'repair'
                  ? 'ثبت روز تعمیرات و اورهال'
                  : overrideType === 'leave'
                  ? 'ثبت مرخصی در تقویم'
                  : overrideType === 'overtime'
                  ? 'ثبت اضافه‌کاری در تقویم'
                  : 'ثبت جابه‌جایی نوبت'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
