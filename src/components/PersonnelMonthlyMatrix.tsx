import React, { useState, useMemo } from 'react';
import {
  Calendar,
  ChevronRight,
  ChevronLeft,
  Search,
  Filter,
  ArrowLeftRight,
  Sun,
  Moon,
  Sunset,
  Coffee,
  Clock,
  Zap,
  Plane,
  Award,
  Sparkles,
  Info,
  Building2,
  Users,
  Plus,
  Edit2,
  Trash2,
  CalendarDays,
  Check,
  X,
  Phone,
  Wrench,
  ClipboardList,
  UserCheck,
  Eye,
  AlertTriangle,
  Star,
  CheckCircle2,
  SlidersHorizontal,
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
  getTodayJalali,
  toPersianDigits,
  getDaysInJalaliMonth,
} from '../utils/jalali';
import { getGroupShiftForDate } from '../utils/rosterCalculator';
import { RosterOverrideModal } from './RosterOverrideModal';
import { IranMobileInput, validateIranMobile } from './IranMobileInput';
import { DailyDutyAttendanceModal } from './DailyDutyAttendanceModal';

interface PersonnelMonthlyMatrixProps {
  workshops: Workshop[];
  staffList: WorkshopStaffMember[];
  workshopOverrides: WorkshopDayOverride[];
  rosterConfig: GroupRosterConfig;
  currentYear: number;
  currentMonth: number;
  onChangeYear?: (year: number) => void;
  onChangeMonth?: (month: number) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToToday: () => void;
  onSaveOverride: (override: WorkshopDayOverride, linkedOverride?: WorkshopDayOverride) => void;
  onDeleteOverride: (overrideId: string, linkedOverrideId?: string) => void;
  onOpenIndividualReport: (staff: WorkshopStaffMember) => void;
  onSaveStaff?: (staff: WorkshopStaffMember) => void;
  onDeleteStaff?: (staffId: string) => void;
}

export const PersonnelMonthlyMatrix: React.FC<PersonnelMonthlyMatrixProps> = ({
  workshops,
  staffList,
  workshopOverrides,
  rosterConfig,
  currentYear,
  currentMonth,
  onChangeYear,
  onChangeMonth,
  onPrevMonth,
  onNextMonth,
  onGoToToday,
  onSaveOverride,
  onDeleteOverride,
  onOpenIndividualReport,
  onSaveStaff,
  onDeleteStaff,
}) => {
  const today = getTodayJalali();
  const daysInMonth = getDaysInJalaliMonth(currentYear, currentMonth);

  // Daily Duty Attendance Modal State
  const [isDailyDutyModalOpen, setIsDailyDutyModalOpen] = useState<boolean>(false);

  // Worker Identity & Personal Filter (My Shift)
  const [myStaffId, setMyStaffId] = useState<string>(() => {
    return localStorage.getItem('shiftyar_my_workshop_staff_id') || '';
  });
  const [showOnlyMyRow, setShowOnlyMyRow] = useState<boolean>(false);

  // Minimum required shift capacity (Supervisor Quorum Warning)
  const [minQuorum, setMinQuorum] = useState<number>(() => {
    const saved = localStorage.getItem('shiftyar_workshop_min_quorum');
    return saved ? Math.max(1, Number(saved)) : 2;
  });

  const handleSetMyStaff = (id: string) => {
    setMyStaffId(id);
    localStorage.setItem('shiftyar_my_workshop_staff_id', id);
  };

  const handleSetMinQuorum = (val: number) => {
    const clamped = Math.max(1, Math.min(20, val));
    setMinQuorum(clamped);
    localStorage.setItem('shiftyar_workshop_min_quorum', String(clamped));
  };

  // Filters
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected day column (for day-focused view)
  const [activeSelectedDay, setActiveSelectedDay] = useState<number>(
    today.year === currentYear && today.month === currentMonth ? today.day : 1
  );

  // Cell Click / Override Modal State
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState<boolean>(false);
  const [modalStaff, setModalStaff] = useState<WorkshopStaffMember | null>(null);
  const [modalDay, setModalDay] = useState<number>(activeSelectedDay);
  const [modalExistingOverride, setModalExistingOverride] = useState<WorkshopDayOverride | undefined>(undefined);
  const [modalInitialType, setModalInitialType] = useState<'swap' | 'leave' | 'overtime' | 'repair'>('swap');

  // Staff Edit / Create Modal State
  const [isStaffModalOpen, setIsStaffModalOpen] = useState<boolean>(false);
  const [editingStaff, setEditingStaff] = useState<WorkshopStaffMember | null>(null);
  const [staffName, setStaffName] = useState<string>('');
  const [staffRole, setStaffRole] = useState<string>('اپراتور');
  const [staffPhone, setStaffPhone] = useState<string>('');
  const [staffWorkshopId, setStaffWorkshopId] = useState<string>('');
  const [staffGroupId, setStaffGroupId] = useState<string>('');

  // Delete Confirm Dialog State
  const [deleteConfirmStaff, setDeleteConfirmStaff] = useState<WorkshopStaffMember | null>(null);

  // Active Staff object for the current logged-in shift worker
  const myStaff = useMemo(() => {
    return staffList.find((s) => s.id === myStaffId) || null;
  }, [staffList, myStaffId]);

  // Tomorrow Jalali Date
  const tomorrow = useMemo(() => {
    const daysInCurrentMonth = getDaysInJalaliMonth(today.year, today.month);
    if (today.day < daysInCurrentMonth) {
      return { year: today.year, month: today.month, day: today.day + 1 };
    } else if (today.month < 12) {
      return { year: today.year, month: today.month + 1, day: 1 };
    } else {
      return { year: today.year + 1, month: 1, day: 1 };
    }
  }, [today]);

  // Shift status today for the worker
  const myShiftToday = useMemo(() => {
    if (!myStaff) return null;
    const grp = rosterConfig.groups.find((g) => g.id === myStaff.groupId);
    const scheduled = grp ? getGroupShiftForDate(rosterConfig, grp, today) : 'OFF';
    const override = workshopOverrides.find(
      (o) =>
        o.staffId === myStaff.id &&
        Number(o.jalaliYear) === Number(today.year) &&
        Number(o.jalaliMonth) === Number(today.month) &&
        Number(o.jalaliDay) === Number(today.day)
    );
    let eff = scheduled;
    let label = 'شیفت عادی سازمانی';
    if (override) {
      if (override.type === 'swap') {
        eff = override.swapShiftKind || 'OFF';
        label = override.hasSubstitute ? `جابه‌جایی نوبت با ${override.swapWithStaffName || 'همکار'}` : 'جابه‌جایی نوبت انفرادی';
      } else if (override.type === 'leave') {
        eff = 'OFF';
        label = `مرخصی (${override.leaveType === 'sick' ? 'استعلاجی' : 'استحقاقی'})`;
      } else if (override.type === 'repair') {
        eff = override.repairShiftKind || 'DAY_12H';
        label = 'شیفت تعمیرات و اورهال';
      } else if (override.type === 'overtime') {
        label = `اضافه‌کاری (${toPersianDigits(override.overtimeHours || 0)} ساعت)`;
      }
    }
    return { effectiveShift: eff, label, scheduled, override };
  }, [myStaff, rosterConfig, today, workshopOverrides]);

  // Shift status tomorrow for the worker
  const myShiftTomorrow = useMemo(() => {
    if (!myStaff) return null;
    const grp = rosterConfig.groups.find((g) => g.id === myStaff.groupId);
    const scheduled = grp ? getGroupShiftForDate(rosterConfig, grp, tomorrow) : 'OFF';
    const override = workshopOverrides.find(
      (o) =>
        o.staffId === myStaff.id &&
        Number(o.jalaliYear) === Number(tomorrow.year) &&
        Number(o.jalaliMonth) === Number(tomorrow.month) &&
        Number(o.jalaliDay) === Number(tomorrow.day)
    );
    let eff = scheduled;
    let label = 'شیفت عادی سازمانی';
    if (override) {
      if (override.type === 'swap') {
        eff = override.swapShiftKind || 'OFF';
        label = override.hasSubstitute ? `جابه‌جایی نوبت با ${override.swapWithStaffName || 'همکار'}` : 'جابه‌جایی نوبت انفرادی';
      } else if (override.type === 'leave') {
        eff = 'OFF';
        label = `مرخصی (${override.leaveType === 'sick' ? 'استعلاجی' : 'استحقاقی'})`;
      } else if (override.type === 'repair') {
        eff = override.repairShiftKind || 'DAY_12H';
        label = 'تعمیرات و اورهال';
      } else if (override.type === 'overtime') {
        label = `اضافه‌کاری (${toPersianDigits(override.overtimeHours || 0)} ساعت)`;
      }
    }
    return { effectiveShift: eff, label, scheduled, override };
  }, [myStaff, rosterConfig, tomorrow, workshopOverrides]);

  // Daily Coverage & Quorum map for the month
  const dailyCoverage = useMemo(() => {
    const coverageMap: {
      [day: number]: {
        totalWorking: number;
        dayShift: number;
        nightShift: number;
        repair: number;
        overtime: number;
        leave: number;
      };
    } = {};

    for (let d = 1; d <= daysInMonth; d++) {
      const dDate = { year: currentYear, month: currentMonth, day: d };
      let totalWorking = 0;
      let dayShift = 0;
      let nightShift = 0;
      let repair = 0;
      let overtime = 0;
      let leave = 0;

      staffList.forEach((staff) => {
        if (selectedWorkshopId !== 'all' && staff.workshopId !== selectedWorkshopId) return;
        const grp = rosterConfig.groups.find((g) => g.id === staff.groupId);
        const scheduled = grp ? getGroupShiftForDate(rosterConfig, grp, dDate) : 'OFF';

        const override = workshopOverrides.find(
          (o) =>
            o.staffId === staff.id &&
            Number(o.jalaliYear) === Number(currentYear) &&
            Number(o.jalaliMonth) === Number(currentMonth) &&
            Number(o.jalaliDay) === Number(d)
        );

        let eff = scheduled;
        if (override) {
          if (override.type === 'repair') {
            repair++;
            eff = override.repairShiftKind || 'DAY_12H';
          } else if (override.type === 'swap') {
            eff = override.swapShiftKind || 'OFF';
          } else if (override.type === 'leave') {
            leave++;
            eff = 'OFF';
          } else if (override.type === 'overtime') {
            overtime++;
          }
        }

        if (eff === 'DAY_12H') dayShift++;
        if (eff === 'NIGHT_12H') nightShift++;
        if (eff !== 'OFF') totalWorking++;
      });

      coverageMap[d] = { totalWorking, dayShift, nightShift, repair, overtime, leave };
    }

    return coverageMap;
  }, [daysInMonth, currentYear, currentMonth, staffList, selectedWorkshopId, rosterConfig, workshopOverrides]);

  // Filtered Staff List (incorporates showOnlyMyRow)
  const filteredStaff = useMemo(() => {
    return staffList.filter((staff) => {
      if (showOnlyMyRow && myStaffId) {
        return staff.id === myStaffId;
      }
      if (selectedWorkshopId !== 'all' && staff.workshopId !== selectedWorkshopId) return false;
      if (selectedGroupId !== 'all' && staff.groupId !== selectedGroupId) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = staff.name.toLowerCase().includes(q);
        const matchRole = staff.role.toLowerCase().includes(q);
        if (!matchName && !matchRole) return false;
      }
      return true;
    });
  }, [staffList, selectedWorkshopId, selectedGroupId, searchQuery, showOnlyMyRow, myStaffId]);

  // Handle cell click
  const handleCellClick = (staff: WorkshopStaffMember, day: number) => {
    setActiveSelectedDay(day);
    const override = workshopOverrides.find(
      (o) =>
        o.staffId === staff.id &&
        Number(o.jalaliYear) === Number(currentYear) &&
        Number(o.jalaliMonth) === Number(currentMonth) &&
        Number(o.jalaliDay) === Number(day)
    );

    setModalStaff(staff);
    setModalDay(day);
    setModalExistingOverride(override);
    setModalInitialType(override?.type || 'swap');
    setIsOverrideModalOpen(true);
  };

  // Open override modal from top button or column
  const handleOpenGlobalOverrideModal = (
    targetDay?: number,
    initialType: 'swap' | 'leave' | 'overtime' | 'repair' = 'swap',
    targetStaff?: WorkshopStaffMember
  ) => {
    const dayToUse = targetDay !== undefined ? targetDay : activeSelectedDay;
    const staffToUse = targetStaff || filteredStaff[0] || staffList[0] || null;
    const override = staffToUse
      ? workshopOverrides.find(
          (o) =>
            o.staffId === staffToUse.id &&
            Number(o.jalaliYear) === Number(currentYear) &&
            Number(o.jalaliMonth) === Number(currentMonth) &&
            Number(o.jalaliDay) === Number(dayToUse)
        )
      : undefined;

    setModalStaff(staffToUse);
    setModalDay(dayToUse);
    setModalExistingOverride(override);
    setModalInitialType(override?.type || initialType);
    setIsOverrideModalOpen(true);
  };

  // Staff CRUD Handlers
  const handleOpenEditStaff = (staff: WorkshopStaffMember, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingStaff(staff);
    setStaffName(staff.name);
    setStaffRole(staff.role);
    setStaffPhone(staff.phone || '');
    setStaffWorkshopId(staff.workshopId || workshops[0]?.id || '');
    setStaffGroupId(staff.groupId || rosterConfig.groups[0]?.id || '');
    setIsStaffModalOpen(true);
  };

  const handleOpenNewStaff = () => {
    setEditingStaff(null);
    setStaffName('');
    setStaffRole('اپراتور');
    setStaffPhone('');
    setStaffWorkshopId(selectedWorkshopId !== 'all' ? selectedWorkshopId : workshops[0]?.id || '');
    setStaffGroupId(selectedGroupId !== 'all' ? selectedGroupId : rosterConfig.groups[0]?.id || '');
    setIsStaffModalOpen(true);
  };

  const handleSaveStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;

    if (staffPhone.trim()) {
      const phoneCheck = validateIranMobile(staffPhone);
      if (!phoneCheck.isValid) {
        alert(phoneCheck.message);
        return;
      }
    }

    if (onSaveStaff) {
      const updated: WorkshopStaffMember = {
        id: editingStaff ? editingStaff.id : `st-${Date.now()}`,
        workshopId: staffWorkshopId || workshops[0]?.id || 'ws-1',
        name: staffName.trim(),
        role: staffRole.trim() || 'پرسنل',
        groupId: staffGroupId || rosterConfig.groups[0]?.id || 'group-a',
        phone: staffPhone.trim() || undefined,
      };
      onSaveStaff(updated);
    }
    setIsStaffModalOpen(false);
  };

  const handleDeleteStaffConfirm = () => {
    if (deleteConfirmStaff && onDeleteStaff) {
      onDeleteStaff(deleteConfirmStaff.id);
      setDeleteConfirmStaff(null);
    }
  };

  // Stats for the month
  const monthStats = useMemo(() => {
    let totalOverridesCount = 0;
    let swapCount = 0;
    let leaveCount = 0;
    let otHours = 0;

    workshopOverrides.forEach((o) => {
      if (Number(o.jalaliYear) === Number(currentYear) && Number(o.jalaliMonth) === Number(currentMonth)) {
        totalOverridesCount++;
        if (o.type === 'swap') swapCount++;
        if (o.type === 'leave') leaveCount++;
        if (o.type === 'overtime') otHours += Number(o.overtimeHours || 0);
      }
    });

    return { totalOverridesCount, swapCount, leaveCount, otHours };
  }, [workshopOverrides, currentYear, currentMonth]);

  const activeDateWeekday = WEEKDAY_NAMES_FA[
    getWeekdayIndex({ year: currentYear, month: currentMonth, day: activeSelectedDay })
  ];

  return (
    <div className="space-y-4">
      {/* 1. Header Toolbar & Month Navigation */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          {/* Month Navigator */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={onPrevMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
              title="ماه قبل"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-850 px-3 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
              <Calendar className="w-4 h-4 text-purple-600 shrink-0" />
              <select
                value={currentMonth}
                onChange={(e) => onChangeMonth?.(Number(e.target.value))}
                className="bg-transparent font-black text-slate-900 dark:text-white text-sm cursor-pointer outline-none hover:text-purple-600"
                title="انتخاب ماه"
              >
                {MONTH_NAMES_FA.map((mName, idx) => (
                  <option key={idx + 1} value={idx + 1} className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 font-bold">
                    {mName}
                  </option>
                ))}
              </select>

              <select
                value={currentYear}
                onChange={(e) => onChangeYear?.(Number(e.target.value))}
                className="bg-transparent font-black text-slate-900 dark:text-white text-sm cursor-pointer outline-none hover:text-purple-600"
                title="انتخاب سال"
              >
                {[1402, 1403, 1404, 1405, 1406, 1407, 1408].map((yr) => (
                  <option key={yr} value={yr} className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 font-bold">
                    {toPersianDigits(yr)}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onNextMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
              title="ماه بعد"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              onClick={onGoToToday}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              امروز
            </button>
          </div>

          {/* Action Buttons: Register Override & Add Staff & Daily Duty */}
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <button
              onClick={() => setIsDailyDutyModalOpen(true)}
              className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              title="مشاهده و چاپ لوحه نگهبانی و شیفت روزانه کارگاه‌ها"
            >
              <ClipboardList className="w-4 h-4" />
              <span>لوحه نگهبانی روزانه</span>
            </button>

            <button
              onClick={() => handleOpenGlobalOverrideModal(activeSelectedDay, 'repair')}
              className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              title="ثبت روز تعمیرات و نگهداری یا اورهال"
            >
              <Wrench className="w-4 h-4" />
              <span>+ ثبت تعمیرات و اورهال</span>
            </button>

            <button
              onClick={() => handleOpenGlobalOverrideModal(activeSelectedDay, 'swap')}
              className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>+ ثبت مرخصی / جابه‌جایی</span>
            </button>

            {onSaveStaff && (
              <button
                onClick={handleOpenNewStaff}
                className="px-3 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-300 dark:border-slate-700"
              >
                <Plus className="w-4 h-4 text-blue-600" />
                <span>+ پرسنل جدید</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Interactive Day Selector Ribbon (Days 1 to 30/31) */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span className="flex items-center gap-1">
              <CalendarDays className="w-3.5 h-3.5 text-purple-600" />
              <span>نوار انتخاب سریع روز ماه (جهت تمرکز و ثبت تغییر روی روز مشخص):</span>
            </span>
            <span className="text-purple-600 dark:text-purple-400">
              روز انتخابی: {activeDateWeekday}، {toPersianDigits(activeSelectedDay)} {MONTH_NAMES_FA[currentMonth - 1]}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const d = idx + 1;
              const isSelected = d === activeSelectedDay;
              const dDate = { year: currentYear, month: currentMonth, day: d };
              const dWeekdayIdx = getWeekdayIndex(dDate);
              const isFriday = dWeekdayIdx === 6;
              const isToday =
                today.year === currentYear && today.month === currentMonth && today.day === d;

              const dayOverrides = workshopOverrides.filter(
                (o) =>
                  Number(o.jalaliYear) === Number(currentYear) &&
                  Number(o.jalaliMonth) === Number(currentMonth) &&
                  Number(o.jalaliDay) === Number(d)
              );
              const hasRepairDay = dayOverrides.some((o) => o.type === 'repair');
              const hasOtherOverride = dayOverrides.some((o) => o.type !== 'repair');
              const cov = dailyCoverage[d];
              const isUnderstaffed = (cov?.totalWorking ?? 0) < minQuorum;

              return (
                <button
                  key={d}
                  onClick={() => setActiveSelectedDay(d)}
                  className={`relative shrink-0 flex flex-col items-center justify-center min-w-[42px] py-1.5 px-2 rounded-xl transition cursor-pointer text-xs ${
                    isSelected
                      ? 'bg-purple-600 text-white font-black shadow-md ring-2 ring-purple-400'
                      : isUnderstaffed
                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700 font-bold'
                      : hasRepairDay
                      ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-200 border border-teal-300 dark:border-teal-700 font-bold'
                      : isToday
                      ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-blue-300 font-bold border border-blue-300 dark:border-blue-700'
                      : isFriday
                      ? 'bg-rose-50/60 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 font-bold'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750 font-bold border border-slate-200 dark:border-slate-700'
                  }`}
                  title={`روز ${toPersianDigits(d)} (${WEEKDAY_NAMES_FA[dWeekdayIdx]})${hasRepairDay ? ' - تعمیرات' : ''}${isUnderstaffed ? ` (⚠️ کسری نفرات: ${toPersianDigits(cov?.totalWorking || 0)} حاضر)` : ''}`}
                >
                  <span className="text-[13px] leading-tight">{toPersianDigits(d)}</span>
                  <span
                    className={`text-[9px] ${
                      isSelected
                        ? 'text-purple-200'
                        : isUnderstaffed
                        ? 'text-rose-600 dark:text-rose-300 font-black'
                        : hasRepairDay
                        ? 'text-teal-600 dark:text-teal-300 font-black'
                        : isFriday
                        ? 'text-rose-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {WEEKDAY_NAMES_FA[dWeekdayIdx].slice(0, 1)}
                  </span>
                  {isUnderstaffed && !isSelected ? (
                    <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1 right-1 ring-1 ring-white animate-pulse" title="کسری نفرات شیفت" />
                  ) : hasOtherOverride && !isSelected ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500 absolute top-1 right-1" />
                  ) : null}
                  {hasRepairDay && !isSelected && (
                    <span className="w-2 h-2 rounded-full bg-teal-500 absolute top-1 left-1 ring-1 ring-white" title="تعمیرات" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Action Bar for Selected Day */}
          <div className="bg-purple-50/70 dark:bg-purple-950/30 p-2.5 rounded-2xl border border-purple-200/80 dark:border-purple-800/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-purple-900 dark:text-purple-200 font-bold">
              <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
              <span>
                روز <strong className="font-black underline">{toPersianDigits(activeSelectedDay)} {MONTH_NAMES_FA[currentMonth - 1]}</strong> انتخاب شده است:
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => handleOpenGlobalOverrideModal(activeSelectedDay, 'repair')}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black text-xs transition cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>تعیین تعمیرات و اورهال برای روز {toPersianDigits(activeSelectedDay)}</span>
              </button>

              <button
                onClick={() => handleOpenGlobalOverrideModal(activeSelectedDay, 'swap')}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black text-xs transition cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>ثبت مرخصی / جابه‌جایی روز {toPersianDigits(activeSelectedDay)}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          {/* Workshop Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">فیلتر کارگاه:</label>
            <select
              value={selectedWorkshopId}
              onChange={(e) => setSelectedWorkshopId(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
            >
              <option value="all">🏢 تمام کارگاه‌ها ({workshops.length})</option>
              {workshops.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          {/* Group Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">فیلتر گروه کاری:</label>
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
            >
              <option value="all">👥 تمام گروه‌های کاری</option>
              {rosterConfig.groups
                .filter(
                  (g) =>
                    selectedWorkshopId === 'all' ||
                    !g.workshopId ||
                    g.workshopId === selectedWorkshopId
                )
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    گروه {g.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Search Query */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">جستجوی پرسنل:</label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="نام پرسنل یا سمت..."
                className="w-full p-2 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5" />
            </div>
          </div>
        </div>

        {/* 4. Legend & Supervisor Quorum Regulator Bar */}
        <div className="flex items-center justify-between gap-3 flex-wrap pt-2 text-[11px] font-bold text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-400">راهنما:</span>
            <span className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
              <Sun className="w-3 h-3" /> روزکار
            </span>
            <span className="flex items-center gap-1 bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-400 px-2 py-0.5 rounded-lg border border-sky-200 dark:border-sky-800">
              <Moon className="w-3 h-3" /> شب‌کار
            </span>
            <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <Coffee className="w-3 h-3" /> استراحت (OFF)
            </span>
            <span className="flex items-center gap-1 bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 px-2.5 py-0.5 rounded-lg border border-teal-300 dark:border-teal-700 font-black shadow-2xs">
              <Wrench className="w-3 h-3 text-teal-600" /> تعمیرات
            </span>
            <span className="flex items-center gap-1 bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 px-2.5 py-0.5 rounded-lg border border-purple-300 dark:border-purple-700 shadow-2xs font-black">
              <ArrowLeftRight className="w-3 h-3 text-purple-600" /> جابه‌جایی
            </span>
            <span className="flex items-center gap-1 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 rounded-lg border border-amber-300 dark:border-amber-700 font-black">
              <Coffee className="w-3 h-3 text-amber-600" /> مرخصی
            </span>
          </div>

          {/* Quorum Regulator for Supervisor */}
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">حدنصاب حداقل شیفت:</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleSetMinQuorum(minQuorum - 1)}
                className="w-5 h-5 flex items-center justify-center rounded bg-white dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-black text-xs cursor-pointer"
                title="کاهش حدنصاب"
              >
                -
              </button>
              <span className="text-xs font-black text-purple-700 dark:text-purple-300 min-w-[28px] text-center">
                {toPersianDigits(minQuorum)} نفر
              </span>
              <button
                type="button"
                onClick={() => handleSetMinQuorum(minQuorum + 1)}
                className="w-5 h-5 flex items-center justify-center rounded bg-white dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-black text-xs cursor-pointer"
                title="افزایش حدنصاب"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 1.5. Worker Identity & Personal Shift Status Card (For the tired shift worker) */}
      <div className="bg-gradient-to-r from-purple-50 via-indigo-50/50 to-blue-50/40 dark:from-purple-950/30 dark:via-slate-900 dark:to-blue-950/20 rounded-3xl p-4 sm:p-5 border border-purple-200/80 dark:border-purple-800/50 shadow-sm space-y-3">
        {myStaff ? (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-purple-200/60 dark:border-purple-800/40 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-black shadow-sm">
                  <Star className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">هویت شما در کارگاه:</span>
                    <strong className="text-sm font-black text-slate-900 dark:text-white">
                      {myStaff.name} ({myStaff.role})
                    </strong>
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-300 text-[10px] font-black">
                      گروه {rosterConfig.groups.find((g) => g.id === myStaff.groupId)?.name || 'سازمانی'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    کارگاه: {workshops.find((w) => w.id === myStaff.workshopId)?.name || 'عمومی'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowOnlyMyRow(!showOnlyMyRow)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    showOnlyMyRow
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                  title="محدود کردن جدول فقط به ردیف شیفت شما برای خستگی کمتر و تمرکز بالا"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showOnlyMyRow ? 'نمایش همه پرسنل' : 'فقط نمایش سطر من'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetMyStaff('')}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/60 transition cursor-pointer"
                  title="تغییر هویت کاربری"
                >
                  تغییر پرسنل
                </button>
              </div>
            </div>

            {/* Glance Shift Cards: Today & Tomorrow */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Today's Shift */}
              <div className="bg-white dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-750 shadow-2xs space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500">
                    شیفت امروز ({toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]}):
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold">وضعیت فعلی</span>
                </div>
                <div className="flex items-center gap-2">
                  {myShiftToday?.override?.type === 'overtime' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-orange-500 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Zap className="w-4 h-4 text-amber-200 animate-pulse" />
                      <span>اضافه‌کاری ({toPersianDigits(myShiftToday.override.overtimeHours || 0)} ساعت)</span>
                    </span>
                  ) : myShiftToday?.override?.type === 'leave' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-pink-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Plane className="w-4 h-4" />
                      <span>مرخصی ({myShiftToday.override.leaveType === 'sick' ? 'استعلاجی' : 'استحقاقی'})</span>
                    </span>
                  ) : myShiftToday?.override?.type === 'repair' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-purple-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Wrench className="w-4 h-4" />
                      <span>تعمیرات و اورهال</span>
                    </span>
                  ) : myShiftToday?.effectiveShift === 'DAY_12H' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Sun className="w-4 h-4" />
                      <span>روزکار ۱۲ ساعته (۰۷:۰۰ الی ۱۹:۰۰)</span>
                    </span>
                  ) : myShiftToday?.effectiveShift === 'NIGHT_12H' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Moon className="w-4 h-4" />
                      <span>شب‌کار ۱۲ ساعته (۱۹:۰۰ الی ۰۷:۰۰)</span>
                    </span>
                  ) : (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Coffee className="w-4 h-4" />
                      <span>استراحت کامل (OFF)</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold">
                  {myShiftToday?.label}
                </p>
              </div>

              {/* Tomorrow's Shift */}
              <div className="bg-white dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-750 shadow-2xs space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500">
                    شیفت فردا ({toPersianDigits(tomorrow.day)} {MONTH_NAMES_FA[tomorrow.month - 1]}):
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold">پیش‌بینی نوبت</span>
                </div>
                <div className="flex items-center gap-2">
                  {myShiftTomorrow?.override?.type === 'overtime' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-orange-500 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Zap className="w-4 h-4 text-amber-200 animate-pulse" />
                      <span>اضافه‌کاری ({toPersianDigits(myShiftTomorrow.override.overtimeHours || 0)} ساعت)</span>
                    </span>
                  ) : myShiftTomorrow?.override?.type === 'leave' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-pink-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Plane className="w-4 h-4" />
                      <span>مرخصی ({myShiftTomorrow.override.leaveType === 'sick' ? 'استعلاجی' : 'استحقاقی'})</span>
                    </span>
                  ) : myShiftTomorrow?.override?.type === 'repair' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-purple-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Wrench className="w-4 h-4" />
                      <span>تعمیرات و اورهال</span>
                    </span>
                  ) : myShiftTomorrow?.effectiveShift === 'DAY_12H' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Sun className="w-4 h-4" />
                      <span>روزکار ۱۲ ساعته (۰۷:۰۰ الی ۱۹:۰۰)</span>
                    </span>
                  ) : myShiftTomorrow?.effectiveShift === 'NIGHT_12H' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Moon className="w-4 h-4" />
                      <span>شب‌کار ۱۲ ساعته (۱۹:۰۰ الی ۰۷:۰۰)</span>
                    </span>
                  ) : (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xs">
                      <Coffee className="w-4 h-4" />
                      <span>استراحت کامل (OFF)</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold">
                  {myShiftTomorrow?.label}
                </p>
              </div>
            </div>

            {/* Quick Actions for My Shift */}
            <div className="flex items-center gap-2 flex-wrap pt-1">
              <button
                type="button"
                onClick={() => handleCellClick(myStaff, activeSelectedDay)}
                className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-xs flex items-center gap-1.5 cursor-pointer transition"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>ثبت جابه‌جایی نوبت من (روز {toPersianDigits(activeSelectedDay)})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleCellClick(myStaff, activeSelectedDay);
                  setModalInitialType('leave');
                }}
                className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-xs flex items-center gap-1.5 cursor-pointer transition"
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>درخواست مرخصی برای روز {toPersianDigits(activeSelectedDay)}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenIndividualReport(myStaff)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-black shadow-xs flex items-center gap-1.5 cursor-pointer transition"
              >
                <Award className="w-3.5 h-3.5 text-purple-600" />
                <span>کارنامه عملکرد ماهانه من</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <UserCheck className="w-5 h-5 text-purple-600 shrink-0" />
              <div>
                <strong className="block font-black text-slate-900 dark:text-white">
                  شما در این کارگاه چه کسی هستید؟
                </strong>
                <span className="text-[11px] text-slate-500">
                  برای دسترسی سریع به وضعیت شیفت امروز، فردا، درخواست جابه‌جایی و فیلتر تک‌کلیکی سطر خود، نامتان را انتخاب کنید:
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={myStaffId}
                onChange={(e) => handleSetMyStaff(e.target.value)}
                className="p-2 rounded-xl border border-purple-300 dark:border-purple-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 shadow-2xs"
              >
                <option value="">-- انتخاب نام شما در لیست پرسنل --</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 5. Full Month Matrix Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                {/* Fixed Column: Personnel Info */}
                <th className="sticky right-0 z-20 bg-slate-100 dark:bg-slate-800 p-3 min-w-[210px] border-l border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-black">
                  پرسنل و نوبت‌کاری ({toPersianDigits(filteredStaff.length)} نفر)
                </th>

                {/* Days Columns */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const d = i + 1;
                  const targetDate = { year: currentYear, month: currentMonth, day: d };
                  const weekdayIndex = getWeekdayIndex(targetDate);
                  const isFriday = weekdayIndex === 6;
                  const isToday =
                    today.year === currentYear && today.month === currentMonth && today.day === d;
                  const isSelectedDay = d === activeSelectedDay;

                  return (
                    <th
                      key={d}
                      onClick={() => setActiveSelectedDay(d)}
                      className={`p-2 text-center min-w-[48px] max-w-[56px] border-l border-slate-200 dark:border-slate-700/60 cursor-pointer transition ${
                        isSelectedDay
                          ? 'bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 ring-2 ring-inset ring-purple-500 font-black'
                          : isToday
                          ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-sky-300 font-black'
                          : isFriday
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400'
                          : 'hover:bg-slate-200/60 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      <div className="font-black text-[13px]">{toPersianDigits(d)}</div>
                      <div className="text-[10px] font-bold opacity-75">
                        {WEEKDAY_NAMES_FA[weekdayIndex]?.slice(0, 1)}
                      </div>
                    </th>
                  );
                })}

                {/* Performance Summary Columns */}
                <th className="p-2 text-center min-w-[60px] bg-amber-50/50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 font-bold border-l border-slate-200 dark:border-slate-700">
                  روزکار
                </th>
                <th className="p-2 text-center min-w-[60px] bg-sky-50/50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 font-bold border-l border-slate-200 dark:border-slate-700">
                  شب‌کار
                </th>
                <th
                  onClick={() => handleOpenGlobalOverrideModal(activeSelectedDay, 'repair')}
                  className="p-2 text-center min-w-[60px] bg-teal-50/50 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300 font-bold border-l border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-teal-100 dark:hover:bg-teal-900/50 transition select-none"
                  title="کلیک جهت تنظیم نوبت تعمیرات برای روز انتخابی"
                >
                  <div className="flex items-center justify-center gap-1">
                    <Wrench className="w-3 h-3 text-teal-600" />
                    <span>تعمیرات</span>
                  </div>
                </th>
                <th className="p-2 text-center min-w-[60px] bg-purple-50/50 dark:bg-purple-950/30 text-purple-800 dark:text-purple-300 font-bold border-l border-slate-200 dark:border-slate-700">
                  تغییر
                </th>
                <th className="p-2 text-center min-w-[60px] bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold border-l border-slate-200 dark:border-slate-700">
                  اضافه‌کار
                </th>
                <th className="p-2 text-center min-w-[60px] bg-slate-100 dark:bg-slate-800 font-bold">
                  کارنامه
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={daysInMonth + 7} className="p-8 text-center text-slate-500 font-bold">
                    هیچ پرسنلی با فیلترهای انتخابی یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((staff) => {
                  const workshop = workshops.find((w) => w.id === staff.workshopId);
                  const group = rosterConfig.groups.find((g) => g.id === staff.groupId);

                  let dayShiftsCount = 0;
                  let nightShiftsCount = 0;
                  let repairShiftsCount = 0;
                  let swapActionsCount = 0;
                  let overtimeHoursTotal = 0;

                  const isMyRow = staff.id === myStaffId;

                  return (
                    <tr
                      key={staff.id}
                      className={`transition group ${
                        isMyRow
                          ? 'bg-purple-50/80 dark:bg-purple-950/40 ring-2 ring-inset ring-purple-500 font-black'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-850/60'
                      }`}
                    >
                          {/* Sticky Staff Info with Edit & Delete Controls */}
                          <td
                            className={`sticky right-0 z-10 p-2.5 border-l border-slate-200 dark:border-slate-700 transition ${
                              isMyRow
                                ? 'bg-purple-100/90 dark:bg-purple-950/90 text-purple-900 dark:text-purple-100'
                                : 'bg-white dark:bg-slate-900 group-hover:bg-slate-50/95 dark:group-hover:bg-slate-850/95'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="truncate flex-1">
                                <div className="font-black text-slate-900 dark:text-white text-xs flex items-center gap-1.5 truncate">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: group?.color || '#3b82f6' }}
                                  />
                                  <span className="truncate">{staff.name}</span>
                                  {isMyRow && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-purple-600 text-white text-[9px] font-black shrink-0">
                                      ⭐ نوبت من
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {staff.role} • گروه {group?.name || 'سازمانی'}
                                </div>
                              </div>

                              {/* Staff Action Buttons (Identity, Edit & Delete) */}
                              <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition">
                                <button
                                  type="button"
                                  onClick={() => handleSetMyStaff(isMyRow ? '' : staff.id)}
                                  className={`p-1 rounded-md transition cursor-pointer ${
                                    isMyRow
                                      ? 'text-purple-600 bg-purple-200 dark:bg-purple-900'
                                      : 'text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950'
                                  }`}
                                  title={isMyRow ? 'لغو انتخاب به عنوان هویت من' : 'انتخاب به عنوان هویت من'}
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenGlobalOverrideModal(activeSelectedDay, 'swap', staff);
                                  }}
                                  className="p-1 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                                  title="ثبت مرخصی، جابه‌جایی یا تعمیرات برای این پرسنل"
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5" />
                                </button>

                                {onSaveStaff && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleOpenEditStaff(staff, e)}
                                    className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    title="ویرایش پرسنل"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {onDeleteStaff && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeleteConfirmStaff(staff);
                                    }}
                                    className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    title="حذف پرسنل"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>

                      {/* Daily Cells */}
                      {Array.from({ length: daysInMonth }).map((_, i) => {
                        const d = i + 1;
                        const targetDate = { year: currentYear, month: currentMonth, day: d };
                        const isFriday = getWeekdayIndex(targetDate) === 6;
                        const isToday =
                          today.year === currentYear && today.month === currentMonth && today.day === d;
                        const isSelectedDay = d === activeSelectedDay;

                        // 1. Regular scheduled shift
                        const scheduledShift: GroupShiftKind = group
                          ? getGroupShiftForDate(rosterConfig, group, targetDate)
                          : 'OFF';

                        // 2. Check for override
                        const override = workshopOverrides.find(
                          (o) =>
                            o.staffId === staff.id &&
                            Number(o.jalaliYear) === Number(currentYear) &&
                            Number(o.jalaliMonth) === Number(currentMonth) &&
                            Number(o.jalaliDay) === Number(d)
                        );

                        // Calculate final effective shift
                        let effectiveShift = scheduledShift;
                        let cellContent = null;

                        if (override) {
                          if (override.type === 'repair') {
                            repairShiftsCount++;
                            effectiveShift = override.repairShiftKind || 'DAY_12H';
                            const repairLabel =
                              override.repairType === 'overhaul'
                                ? 'اورهال'
                                : override.repairType === 'emergency'
                                ? 'اضطراری'
                                : override.repairType === 'on_call'
                                ? 'آماده‌باش'
                                : 'تعمیرات';

                            cellContent = (
                              <div
                                className="w-full py-1 px-0.5 rounded-md bg-teal-100 text-teal-900 dark:bg-teal-950/80 dark:text-teal-200 border border-teal-300 dark:border-teal-700 text-[10px] font-black leading-tight text-center shadow-2xs"
                                title={`تعمیرات و اورهال: ${override.notes || repairLabel} (${toPersianDigits(override.repairHours || 8)} ساعت)`}
                              >
                                <div className="flex items-center justify-center gap-0.5">
                                  <Wrench className="w-2.5 h-2.5 text-teal-700 dark:text-teal-300" />
                                  <span className="truncate">{repairLabel}</span>
                                </div>
                                <div className="text-[8px] text-teal-700 dark:text-teal-300 truncate opacity-90">
                                  {toPersianDigits(override.repairHours || 8)}س
                                </div>
                              </div>
                            );
                          } else if (override.type === 'swap') {
                            swapActionsCount++;
                            effectiveShift = override.swapShiftKind || 'OFF';
                            if (effectiveShift === 'DAY_12H') {
                              dayShiftsCount++;
                            } else if (effectiveShift === 'NIGHT_12H') {
                              nightShiftsCount++;
                            }

                            const isRequester =
                              override.swapDirection === 'requester' ||
                              (!override.swapDirection && override.hasSubstitute);
                            const label = override.hasSubstitute
                              ? isRequester
                                ? `با ${override.swapWithStaffName || 'همکار'}`
                                : `جای ${override.swapWithStaffName || 'همکار'}`
                              : 'انفرادی';

                            cellContent = (
                              <div
                                className="w-full py-1 px-0.5 rounded-md bg-purple-100 text-purple-900 dark:bg-purple-950/80 dark:text-purple-200 border border-purple-300 dark:border-purple-700 text-[10px] font-black leading-tight text-center shadow-2xs"
                                title={`جابه‌جایی نوبت: ${override.notes || label}`}
                              >
                                <div className="flex items-center justify-center gap-0.5">
                                  <ArrowLeftRight className="w-2.5 h-2.5 text-purple-700 dark:text-purple-300" />
                                  <span className="truncate">
                                    {effectiveShift === 'DAY_12H'
                                      ? 'روز'
                                      : effectiveShift === 'NIGHT_12H'
                                      ? 'شب'
                                      : 'استراحت'}
                                  </span>
                                </div>
                                <div className="text-[8px] text-purple-700 dark:text-purple-300 truncate opacity-90">
                                  {label}
                                </div>
                              </div>
                            );
                          } else if (override.type === 'leave') {
                            effectiveShift = 'OFF';
                            const leaveLabel =
                              override.leaveType === 'sick'
                                ? 'استعلاجی'
                                : override.leaveType === 'hourly'
                                ? `${toPersianDigits(override.hourlyLeaveHours || 0)}ساعتی`
                                : 'مرخصی';

                            cellContent = (
                              <div
                                className="w-full py-1 px-0.5 rounded-md bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-black leading-tight text-center"
                                title={`مرخصی: ${override.notes || leaveLabel}`}
                              >
                                <div className="flex items-center justify-center gap-0.5">
                                  <Coffee className="w-2.5 h-2.5 text-amber-700" />
                                  <span className="truncate">{leaveLabel}</span>
                                </div>
                              </div>
                            );
                          } else if (override.type === 'overtime') {
                            overtimeHoursTotal += Number(override.overtimeHours || 0);
                            if (scheduledShift === 'DAY_12H') {
                              dayShiftsCount++;
                            } else if (scheduledShift === 'NIGHT_12H') {
                              nightShiftsCount++;
                            }
                            cellContent = (
                              <div
                                className="w-full py-1 px-0.5 rounded-md bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 text-[10px] font-black leading-tight text-center"
                                title={`اضافه‌کاری: ${toPersianDigits(override.overtimeHours || 0)} ساعت`}
                              >
                                <div className="flex items-center justify-center gap-0.5">
                                  <Clock className="w-2.5 h-2.5 text-emerald-700" />
                                  <span>{toPersianDigits(override.overtimeHours || 0)}س</span>
                                </div>
                              </div>
                            );
                          }
                        } else {
                          // Regular Routine Shift
                          if (scheduledShift === 'DAY_12H') {
                            dayShiftsCount++;
                            cellContent = (
                              <span className="inline-block py-1 px-1.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-black text-[11px]">
                                روز
                              </span>
                            );
                          } else if (scheduledShift === 'NIGHT_12H') {
                            nightShiftsCount++;
                            cellContent = (
                              <span className="inline-block py-1 px-1.5 rounded-md bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 font-black text-[11px]">
                                شب
                              </span>
                            );
                          } else if (scheduledShift === 'EVENING_8H') {
                            cellContent = (
                              <span className="inline-block py-1 px-1.5 rounded-md bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 font-black text-[11px]">
                                عصر
                              </span>
                            );
                          } else if (scheduledShift === 'SHIFT_24H') {
                            cellContent = (
                              <span className="inline-block py-1 px-1.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 font-black text-[11px]">
                                ۲۴س
                              </span>
                            );
                          } else {
                            cellContent = (
                              <span className="text-slate-300 dark:text-slate-600 text-[11px] font-bold">
                                -
                              </span>
                            );
                          }
                        }

                        return (
                          <td
                            key={d}
                            onClick={() => handleCellClick(staff, d)}
                            className={`p-1 text-center border-l border-slate-200 dark:border-slate-700/50 cursor-pointer transition select-none hover:ring-2 hover:ring-purple-500/50 ${
                              isSelectedDay
                                ? 'bg-purple-50/70 dark:bg-purple-950/40 ring-1 ring-inset ring-purple-400'
                                : isToday
                                ? 'bg-blue-50/50 dark:bg-blue-950/30'
                                : isFriday
                                ? 'bg-rose-50/30 dark:bg-rose-950/20'
                                : ''
                            }`}
                          >
                            {cellContent}
                          </td>
                        );
                      })}

                      {/* Performance Counters */}
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-amber-700 dark:text-amber-400 bg-amber-50/20 dark:bg-amber-950/10">
                        {toPersianDigits(dayShiftsCount)}
                      </td>
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-sky-700 dark:text-sky-400 bg-sky-50/20 dark:bg-sky-950/10">
                        {toPersianDigits(nightShiftsCount)}
                      </td>
                      <td
                        onClick={() => handleOpenGlobalOverrideModal(activeSelectedDay, 'repair', staff)}
                        className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-teal-700 dark:text-teal-400 bg-teal-50/20 dark:bg-teal-950/10 hover:bg-teal-100 dark:hover:bg-teal-900/40 cursor-pointer transition select-none"
                        title={`کلیک جهت ثبت نوبت تعمیرات برای ${staff.name} در روز ${toPersianDigits(activeSelectedDay)}`}
                      >
                        {toPersianDigits(repairShiftsCount)}
                      </td>
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-purple-700 dark:text-purple-400 bg-purple-50/20 dark:bg-purple-950/10">
                        {toPersianDigits(swapActionsCount)}
                      </td>
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50/20 dark:bg-emerald-950/10">
                        {toPersianDigits(overtimeHoursTotal)}س
                      </td>

                      {/* Open Individual Report */}
                      <td className="p-2 text-center">
                        <button
                          onClick={() => onOpenIndividualReport(staff)}
                          className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950 text-slate-700 dark:text-slate-300 hover:text-purple-600 font-bold text-[11px] transition cursor-pointer"
                        >
                          کارنامه
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Table Footer: Shift Quorum & Coverage summary per day */}
            <tfoot className="bg-slate-100/90 dark:bg-slate-850/90 border-t-2 border-slate-300 dark:border-slate-700 font-bold text-xs">
              <tr>
                <td className="sticky right-0 z-20 bg-slate-100 dark:bg-slate-850 p-2.5 border-l border-slate-200 dark:border-slate-700 font-black text-slate-800 dark:text-slate-200">
                  <div className="flex items-center justify-between">
                    <span>مجموع شیفت / حدنصاب:</span>
                    <span className="text-[10px] text-slate-500 font-normal">
                      (کف: {toPersianDigits(minQuorum)})
                    </span>
                  </div>
                </td>
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const d = i + 1;
                  const cov = dailyCoverage[d];
                  const total = cov?.totalWorking || 0;
                  const isUnder = total < minQuorum;

                  return (
                    <td
                      key={d}
                      onClick={() => {
                        setActiveSelectedDay(d);
                        setIsDailyDutyModalOpen(true);
                      }}
                      className={`p-1 text-center border-l border-slate-200 dark:border-slate-700 font-black text-[11px] cursor-pointer transition select-none ${
                        isUnder
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-200'
                          : 'text-emerald-700 dark:text-emerald-400 hover:bg-slate-200/60'
                      }`}
                      title={`روز ${toPersianDigits(d)}: ${toPersianDigits(total)} نفر در شیفت (${toPersianDigits(cov?.dayShift || 0)} روزکار، ${toPersianDigits(cov?.nightShift || 0)} شب‌کار)${isUnder ? ' - ⚠️ کسری حدنصاب' : ''} (کلیک جهت مشاهده لوحه حضور)`}
                    >
                      <div className="flex flex-col items-center justify-center">
                        <span>{toPersianDigits(total)}</span>
                        {isUnder && (
                          <span className="text-[9px] text-rose-600 dark:text-rose-400 font-black flex items-center gap-0.5">
                            <AlertTriangle className="w-2.5 h-2.5 inline" />
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
                <td colSpan={6} className="p-2 text-center text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                  گزارش تراز نوبت‌کاری
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Override Modal */}
      {isOverrideModalOpen && (
        <RosterOverrideModal
          isOpen={isOverrideModalOpen}
          onClose={() => setIsOverrideModalOpen(false)}
          staff={modalStaff}
          workshops={workshops}
          allStaff={staffList}
          rosterConfig={rosterConfig}
          year={currentYear}
          month={currentMonth}
          day={modalDay}
          initialOverrideType={modalInitialType}
          existingOverride={modalExistingOverride}
          workshopOverrides={workshopOverrides}
          onSaveOverride={onSaveOverride}
          onDeleteOverride={onDeleteOverride}
        />
      )}

      {/* Daily Duty Attendance Modal */}
      {isDailyDutyModalOpen && (
        <DailyDutyAttendanceModal
          isOpen={isDailyDutyModalOpen}
          onClose={() => setIsDailyDutyModalOpen(false)}
          workshops={workshops}
          staffList={staffList}
          workshopOverrides={workshopOverrides}
          rosterConfig={rosterConfig}
          initialDate={{ year: currentYear, month: currentMonth, day: activeSelectedDay }}
        />
      )}

      {/* Staff Edit / Create Modal */}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>{editingStaff ? 'ویرایش مشخصات پرسنل' : 'تعریف پرسنل جدید'}</span>
              </h3>
              <button
                onClick={() => setIsStaffModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStaffSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام و نام خانوادگی پرسنل: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="مثلاً: احمدی، رضایی..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    سمت یا نقش:
                  </label>
                  <input
                    type="text"
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value)}
                    placeholder="مثلاً: اپراتور، سرشیفت..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <IranMobileInput
                  value={staffPhone}
                  onChange={setStaffPhone}
                  label="تلفن تماس:"
                  placeholder="مثال: 09121234567"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  کارگاه / ایستگاه محل خدمت:
                </label>
                <select
                  value={staffWorkshopId}
                  onChange={(e) => setStaffWorkshopId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                >
                  {workshops.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  گروه کاری منتسب:
                </label>
                <select
                  value={staffGroupId}
                  onChange={(e) => setStaffGroupId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                >
                  {rosterConfig.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      گروه {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsStaffModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black cursor-pointer shadow-sm"
                >
                  ذخیره پرسنل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Staff Confirmation Dialog */}
      {deleteConfirmStaff && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-sm border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <h3 className="text-sm font-black text-rose-600 flex items-center gap-2">
              <Trash2 className="w-4 h-4" />
              <span>حذف پرسنل</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              آیا از حذف پرسنل «<strong>{deleteConfirmStaff.name}</strong>» از لیست نوبت‌کاری اطمینان دارید؟
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteConfirmStaff(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleDeleteStaffConfirm}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer shadow-sm"
              >
                بله، حذف شود
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
