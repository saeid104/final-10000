import React, { useState, useEffect } from 'react';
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
  Users,
  Sparkles,
  Info,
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
  existingOverride?: WorkshopDayOverride;
  onSaveOverride: (override: WorkshopDayOverride, linkedOverride?: WorkshopDayOverride) => void;
  onDeleteOverride: (overrideId: string, linkedOverrideId?: string) => void;
}

export const RosterOverrideModal: React.FC<RosterOverrideModalProps> = ({
  isOpen,
  onClose,
  staff,
  workshops,
  allStaff,
  rosterConfig,
  year,
  month,
  day,
  existingOverride,
  onSaveOverride,
  onDeleteOverride,
}) => {
  if (!isOpen || !staff) return null;

  // Selected date state
  const [selectedDay, setSelectedDay] = useState(day);
  useEffect(() => {
    setSelectedDay(day);
  }, [day, isOpen]);

  const workshop = workshops.find((w) => w.id === staff.workshopId);
  const group = rosterConfig.groups.find((g) => g.id === staff.groupId);

  // Scheduled shift for this staff on this day
  const targetDate = { year, month, day: selectedDay };
  const weekday = WEEKDAY_NAMES_FA[getWeekdayIndex(targetDate)];

  const defaultShift: GroupShiftKind = useMemoShift(rosterConfig, group, targetDate);

  // Type: 'swap' | 'leave' | 'overtime'
  const [overrideType, setOverrideType] = useState<'swap' | 'leave' | 'overtime'>(
    existingOverride ? existingOverride.type : 'swap'
  );

  // Swap settings
  const [hasSwapSubstitute, setHasSwapSubstitute] = useState<boolean>(
    existingOverride?.type === 'swap' ? !!existingOverride.swapWithStaffId : true
  );
  const [swapWithStaffId, setSwapWithStaffId] = useState<string>(
    existingOverride?.swapWithStaffId || ''
  );
  const [myNewShiftAfterSwap, setMyNewShiftAfterSwap] = useState<GroupShiftKind>(
    existingOverride?.swapShiftKind || (defaultShift === 'DAY_12H' || defaultShift === 'NIGHT_12H' ? 'OFF' : 'DAY_12H')
  );
  const [substituteNewShift, setSubstituteNewShift] = useState<GroupShiftKind>(
    defaultShift === 'OFF' ? 'DAY_12H' : defaultShift
  );

  // Leave settings
  const [leaveType, setLeaveType] = useState<'annual' | 'sick' | 'unpaid' | 'hourly'>(
    existingOverride?.leaveType || 'annual'
  );
  const [hourlyLeaveHours, setHourlyLeaveHours] = useState<number>(
    existingOverride?.hourlyLeaveHours || 2
  );
  const [hasLeaveSubstitute, setHasLeaveSubstitute] = useState<boolean>(
    existingOverride?.type === 'leave' ? !!existingOverride.substituteStaffId : false
  );
  const [leaveSubstituteStaffId, setLeaveSubstituteStaffId] = useState<string>(
    existingOverride?.substituteStaffId || ''
  );

  // Overtime settings
  const [overtimeHours, setOvertimeHours] = useState<number>(
    existingOverride?.overtimeHours || (defaultShift === 'OFF' ? 12 : 4)
  );

  // Notes
  const [notes, setNotes] = useState<string>(existingOverride?.notes || '');

  // Eligible substitute candidates (other staff members, preferably from same workshop or all)
  const availableSubstitutes = allStaff.filter((s) => s.id !== staff.id);

  // Substitute details
  const selectedSubstituteStaff = availableSubstitutes.find((s) => s.id === swapWithStaffId);
  const substituteGroup = selectedSubstituteStaff
    ? rosterConfig.groups.find((g) => g.id === selectedSubstituteStaff.groupId)
    : null;
  const substituteScheduledShift: GroupShiftKind = selectedSubstituteStaff && substituteGroup
    ? getGroupShiftForDate(rosterConfig, substituteGroup, targetDate)
    : 'OFF';

  // Handler: Save
  const handleSave = () => {
    const overrideId = existingOverride ? existingOverride.id : `ov-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const linkedId = existingOverride?.linkedOverrideId || `ov-linked-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

    if (overrideType === 'swap') {
      if (hasSwapSubstitute) {
        if (!swapWithStaffId) {
          alert('لطفاً همکار جانشین را انتخاب نمایید.');
          return;
        }

        const subObj = availableSubstitutes.find((s) => s.id === swapWithStaffId);
        if (!subObj) return;

        // 1. Override for Requester (current staff)
        const requesterOverride: WorkshopDayOverride = {
          id: overrideId,
          workshopId: staff.workshopId,
          staffId: staff.id,
          staffName: staff.name,
          jalaliYear: year,
          jalaliMonth: month,
          jalaliDay: selectedDay,
          type: 'swap',
          hasSubstitute: true,
          swapWithStaffId: subObj.id,
          swapWithStaffName: subObj.name,
          swapShiftKind: myNewShiftAfterSwap,
          swapDirection: 'requester',
          linkedOverrideId: linkedId,
          notes,
          createdAt: new Date().toISOString(),
        };

        // 2. Linked Override for Substitute (co-worker)
        const substituteOverride: WorkshopDayOverride = {
          id: linkedId,
          workshopId: subObj.workshopId,
          staffId: subObj.id,
          staffName: subObj.name,
          jalaliYear: year,
          jalaliMonth: month,
          jalaliDay: selectedDay,
          type: 'swap',
          hasSubstitute: true,
          swapWithStaffId: staff.id,
          swapWithStaffName: staff.name,
          swapShiftKind: substituteNewShift,
          swapDirection: 'substitute',
          linkedOverrideId: overrideId,
          notes: `جابه‌جایی به جای ${staff.name}`,
          createdAt: new Date().toISOString(),
        };

        onSaveOverride(requesterOverride, substituteOverride);
      } else {
        // Swap without substitute (Individual shift change)
        const individualOverride: WorkshopDayOverride = {
          id: overrideId,
          workshopId: staff.workshopId,
          staffId: staff.id,
          staffName: staff.name,
          jalaliYear: year,
          jalaliMonth: month,
          jalaliDay: selectedDay,
          type: 'swap',
          hasSubstitute: false,
          swapShiftKind: myNewShiftAfterSwap,
          notes,
          createdAt: new Date().toISOString(),
        };
        onSaveOverride(individualOverride);
      }
    } else if (overrideType === 'leave') {
      const leaveOverride: WorkshopDayOverride = {
        id: overrideId,
        workshopId: staff.workshopId,
        staffId: staff.id,
        staffName: staff.name,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: selectedDay,
        type: 'leave',
        leaveType,
        hourlyLeaveHours: leaveType === 'hourly' ? hourlyLeaveHours : undefined,
        hasSubstitute: hasLeaveSubstitute,
        substituteStaffId: hasLeaveSubstitute ? leaveSubstituteStaffId : undefined,
        substituteStaffName: hasLeaveSubstitute
          ? availableSubstitutes.find((s) => s.id === leaveSubstituteStaffId)?.name
          : undefined,
        notes,
        createdAt: new Date().toISOString(),
      };

      let linkedLeaveSubstituteOverride: WorkshopDayOverride | undefined = undefined;
      if (hasLeaveSubstitute && leaveSubstituteStaffId) {
        const subObj = availableSubstitutes.find((s) => s.id === leaveSubstituteStaffId);
        if (subObj) {
          linkedLeaveSubstituteOverride = {
            id: linkedId,
            workshopId: subObj.workshopId,
            staffId: subObj.id,
            staffName: subObj.name,
            jalaliYear: year,
            jalaliMonth: month,
            jalaliDay: selectedDay,
            type: 'swap',
            hasSubstitute: true,
            swapWithStaffId: staff.id,
            swapWithStaffName: staff.name,
            swapShiftKind: defaultShift === 'OFF' ? 'DAY_12H' : defaultShift,
            swapDirection: 'substitute',
            linkedOverrideId: overrideId,
            notes: `جانشین مرخصی ${staff.name}`,
            createdAt: new Date().toISOString(),
          };
        }
      }

      onSaveOverride(leaveOverride, linkedLeaveSubstituteOverride);
    } else if (overrideType === 'overtime') {
      const otOverride: WorkshopDayOverride = {
        id: overrideId,
        workshopId: staff.workshopId,
        staffId: staff.id,
        staffName: staff.name,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: selectedDay,
        type: 'overtime',
        overtimeHours,
        notes,
        createdAt: new Date().toISOString(),
      };
      onSaveOverride(otOverride);
    }

    onClose();
  };

  const handleDelete = () => {
    if (!existingOverride) return;
    if (confirm('آیا از حذف این تغییر و بازگشت پرسنل به نوبت‌کاری عادی اطمینان دارید؟')) {
      onDeleteOverride(existingOverride.id, existingOverride.linkedOverrideId);
      onClose();
    }
  };

  const daysInMonth = getDaysInJalaliMonth(year, month);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/65 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right my-6">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
              <ArrowLeftRight className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                ثبت تغییر نوبت، مرخصی و اضافه‌کار
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {staff.name} ({staff.role}) • {workshop?.name || 'کارگاه'} • گروه {group?.name || 'سازمانی'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Date Selector & Current Scheduled Shift Info */}
        <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span className="font-bold text-slate-700 dark:text-slate-300">تاریخ:</span>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              className="p-1 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-black text-slate-900 dark:text-white"
            >
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const d = i + 1;
                return (
                  <option key={d} value={d}>
                    {toPersianDigits(d)} {MONTH_NAMES_FA[month - 1]}
                  </option>
                );
              })}
            </select>
            <span className="text-slate-500 font-bold">({weekday})</span>
          </div>

          {/* Current Scheduled Shift */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-slate-500">شیفت طبق برنامه:</span>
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

        {/* Existing Override Alert */}
        {existingOverride && (
          <div className="p-3 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/50 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
              <div className="text-purple-900 dark:text-purple-300 font-bold">
                برای این روز تغییر ثبت شده است:{' '}
                <span className="font-black">
                  {existingOverride.type === 'swap'
                    ? existingOverride.hasSubstitute
                      ? `جابه‌جایی متقابل با ${existingOverride.swapWithStaffName || 'همکار'}`
                      : 'تغییر شیفت انفرادی'
                    : existingOverride.type === 'leave'
                    ? `مرخصی (${existingOverride.leaveType === 'annual' ? 'استحقاقی' : existingOverride.leaveType === 'sick' ? 'استعلاجی' : existingOverride.leaveType === 'hourly' ? `${toPersianDigits(existingOverride.hourlyLeaveHours || 0)} ساعت ساعتی` : 'بدون حقوق'})`
                    : `اضافه‌کاری (${toPersianDigits(existingOverride.overtimeHours || 0)} ساعت)`}
                </span>
              </div>
            </div>
            <button
              onClick={handleDelete}
              className="text-rose-600 hover:text-rose-700 font-bold hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف تغییر</span>
            </button>
          </div>
        )}

        {/* Action Type Tabs */}
        <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-800/70 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setOverrideType('swap')}
            className={`py-2 px-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
              overrideType === 'swap'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>جابه‌جایی نوبت</span>
          </button>
          <button
            type="button"
            onClick={() => setOverrideType('leave')}
            className={`py-2 px-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
              overrideType === 'leave'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span>مرخصی</span>
          </button>
          <button
            type="button"
            onClick={() => setOverrideType('overtime')}
            className={`py-2 px-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
              overrideType === 'overtime'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>اضافه‌کاری</span>
          </button>
        </div>

        {/* ======================================================= */}
        {/* OPTION 1: SWAP SHIFT                                    */}
        {/* ======================================================= */}
        {overrideType === 'swap' && (
          <div className="space-y-3.5 p-3.5 rounded-2xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-800/40">
            {/* Substitute Toggle */}
            <div className="flex items-center justify-between border-b border-purple-200/60 dark:border-purple-800/40 pb-2.5">
              <label className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-purple-600" />
                <span>تعیین جانشین برای جابه‌جایی:</span>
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
                  با تعیین جانشین (متقابل)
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
                  بدون جانشین (انفرادی)
                </button>
              </div>
            </div>

            {hasSwapSubstitute ? (
              /* Mutual swap with colleague */
              <div className="space-y-3">
                {/* Select Colleague */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    همکار جانشین طرف جابه‌جایی:
                  </label>
                  <select
                    value={swapWithStaffId}
                    onChange={(e) => setSwapWithStaffId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <option value="">-- لطفاً همکار را انتخاب کنید --</option>
                    {availableSubstitutes.map((s) => {
                      const wsName = workshops.find((w) => w.id === s.workshopId)?.name || '';
                      const grpName = rosterConfig.groups.find((g) => g.id === s.groupId)?.name || '';
                      return (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.role}) - گروه {grpName} ({wsName})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {selectedSubstituteStaff && (
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400 font-bold">
                        وضعیت فعلی {selectedSubstituteStaff.name} در این تاریخ:
                      </span>
                      <span className="font-black text-purple-700 dark:text-purple-300">
                        {substituteScheduledShift === 'DAY_12H'
                          ? '☀️ روزکار (۱۲س)'
                          : substituteScheduledShift === 'NIGHT_12H'
                          ? '🌙 شب‌کار (۱۲س)'
                          : '🏖️ استراحت (OFF)'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          شیفت جدید {staff.name}:
                        </label>
                        <select
                          value={myNewShiftAfterSwap}
                          onChange={(e) => setMyNewShiftAfterSwap(e.target.value as GroupShiftKind)}
                          className="w-full p-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-750 text-xs font-bold"
                        >
                          <option value="OFF">🏖️ استراحت (OFF)</option>
                          <option value="DAY_12H">☀️ روزکار (۱۲س)</option>
                          <option value="NIGHT_12H">🌙 شب‌کار (۱۲س)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          شیفت جدید {selectedSubstituteStaff.name}:
                        </label>
                        <select
                          value={substituteNewShift}
                          onChange={(e) => setSubstituteNewShift(e.target.value as GroupShiftKind)}
                          className="w-full p-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-750 text-xs font-bold"
                        >
                          <option value="DAY_12H">☀️ روزکار (۱۲س)</option>
                          <option value="NIGHT_12H">🌙 شب‌کار (۱۲س)</option>
                          <option value="OFF">🏖️ استراحت (OFF)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-[11px] text-purple-800 dark:text-purple-300 bg-purple-100/60 dark:bg-purple-900/30 p-2 rounded-xl">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>
                    این جابه‌جایی در تقویم هر دو طرف با <strong>رنگ بنفش اختصاصی</strong> و ذکر نام متقابل ثبت خواهد شد.
                  </span>
                </div>
              </div>
            ) : (
              /* Individual shift swap without substitute */
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    شیفت جدید {staff.name} در این تاریخ:
                  </label>
                  <select
                    value={myNewShiftAfterSwap}
                    onChange={(e) => setMyNewShiftAfterSwap(e.target.value as GroupShiftKind)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <option value="OFF">🏖️ استراحت (OFF)</option>
                    <option value="DAY_12H">☀️ روزکار (۱۲س)</option>
                    <option value="NIGHT_12H">🌙 شب‌کار (۱۲س)</option>
                  </select>
                </div>
                <p className="text-[11px] text-slate-500">
                  تغییر شیفت انفرادی بدون انتساب به سایر همکاران با رنگ بنفش در تقویم ثبت می‌گردد.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ======================================================= */}
        {/* OPTION 2: LEAVE                                         */}
        {/* ======================================================= */}
        {overrideType === 'leave' && (
          <div className="space-y-3.5 p-3.5 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40">
            {/* Leave Type */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'annual', label: 'استحقاقی روزانه' },
                { id: 'sick', label: 'استعلاجی' },
                { id: 'hourly', label: 'مرخصی ساعتی' },
                { id: 'unpaid', label: 'بدون حقوق' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLeaveType(item.id as any)}
                  className={`p-2 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
                    leaveType === item.id
                      ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* If Hourly Leave */}
            {leaveType === 'hourly' && (
              <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-amber-200 dark:border-amber-800">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  تعداد ساعت مرخصی ساعتی:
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
                    بله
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
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    انتخاب همکار جانشین مرخصی:
                  </label>
                  <select
                    value={leaveSubstituteStaffId}
                    onChange={(e) => setLeaveSubstituteStaffId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <option value="">-- انتخاب همکار جانشین --</option>
                    {availableSubstitutes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role})
                      </option>
                    ))}
                  </select>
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

        {/* Notes Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            توضیحات و علت (اختیاری):
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثلاً: هماهنگ شده با سرپرست، تعویض شیفت خط ۱..."
            className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          />
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3">
          {existingOverride ? (
            <button
              type="button"
              onClick={handleDelete}
              className="px-3 py-2 rounded-xl text-xs font-black text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" />
              <span>حذف تغییر</span>
            </button>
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
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md transition cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>ثبت تغییر در تقویم</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper hook/calculator for scheduled shift
function useMemoShift(
  config: GroupRosterConfig,
  group: any,
  date: { year: number; month: number; day: number }
): GroupShiftKind {
  if (!group) return 'OFF';
  return getGroupShiftForDate(config, group, date);
}
