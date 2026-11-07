import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Printer,
  Copy,
  Calendar,
  User,
  Sun,
  Moon,
  Coffee,
  Clock,
  ArrowLeftRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Award,
  Wrench,
  Sunset,
  Plus,
  Edit3,
  Filter,
  Sparkles,
  AlertCircle,
  Calculator,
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
  getDaysInJalaliMonth,
  toPersianDigits,
  getTodayJalali,
  SUPPORTED_JALALI_YEARS,
} from '../utils/jalali';
import { getGroupShiftForDate } from '../utils/rosterCalculator';
import { useModalBackButton } from '../utils/backButtonManager';
import { RosterOverrideModal } from './RosterOverrideModal';
import { SalaryEstimatorModal } from './SalaryEstimatorModal';
import { computeTimeSpanHours } from '../utils/patternEngine';

interface PersonnelIndividualReportProps {
  isOpen: boolean;
  onClose: () => void;
  staff: WorkshopStaffMember | null;
  workshops: Workshop[];
  allStaff?: WorkshopStaffMember[];
  workshopOverrides: WorkshopDayOverride[];
  rosterConfig: GroupRosterConfig;
  initialYear?: number;
  initialMonth?: number;
  year?: number;
  month?: number;
  onSelectStaff?: (staff: WorkshopStaffMember) => void;
  onSaveOverride?: (override: WorkshopDayOverride, linkedOverride?: WorkshopDayOverride) => void;
  onDeleteOverride?: (overrideId: string, linkedOverrideId?: string) => void;
}

export const PersonnelIndividualReport: React.FC<PersonnelIndividualReportProps> = ({
  isOpen,
  onClose,
  staff,
  workshops,
  allStaff = [],
  workshopOverrides,
  rosterConfig,
  initialYear,
  initialMonth,
  year: propYear,
  month: propMonth,
  onSelectStaff,
  onSaveOverride,
  onDeleteOverride,
}) => {
  useModalBackButton(isOpen, onClose);

  if (!isOpen || !staff) return null;

  const today = getTodayJalali();
  const effectiveInitYear = initialYear ?? propYear ?? today.year ?? 1404;
  const effectiveInitMonth = initialMonth ?? propMonth ?? today.month ?? 1;

  const [year, setYear] = useState<number>(effectiveInitYear);
  const [month, setMonth] = useState<number>(effectiveInitMonth);
  const [copiedToast, setCopiedToast] = useState(false);
  const [filterChangesOnly, setFilterChangesOnly] = useState(false);

  // Sub-modal for registering/editing overrides
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
  const [modalTargetDay, setModalTargetDay] = useState<number>(1);
  const [modalInitialType, setModalInitialType] = useState<'swap' | 'leave' | 'overtime' | 'repair'>('swap');
  const [modalExistingOverride, setModalExistingOverride] = useState<WorkshopDayOverride | undefined>(undefined);

  useEffect(() => {
    if (initialYear !== undefined) setYear(initialYear);
    else if (propYear !== undefined) setYear(propYear);
  }, [initialYear, propYear]);

  useEffect(() => {
    if (initialMonth !== undefined) setMonth(initialMonth);
    else if (propMonth !== undefined) setMonth(propMonth);
  }, [initialMonth, propMonth]);

  const workshop = workshops.find((w) => w.id === staff.workshopId);
  const rawGroup =
    rosterConfig.groups.find((g) => g.id === staff.groupId) ||
    rosterConfig.groups.find((g) => g.workshopId === staff.workshopId) ||
    rosterConfig.groups[0];

  const group = useMemo(() => {
    if (!rawGroup) return undefined;
    return {
      ...rawGroup,
      patternId: rawGroup.patternId || workshop?.defaultPatternId || '2D_2N_4OFF',
    };
  }, [rawGroup, workshop?.defaultPatternId]);

  const daysInMonth = getDaysInJalaliMonth(year, month);

  // All overrides registered for this staff member in this specific month
  const staffMonthOverrides = useMemo(() => {
    return workshopOverrides
      .filter(
        (o) =>
          o.staffId === staff.id &&
          Number(o.jalaliYear) === Number(year) &&
          Number(o.jalaliMonth) === Number(month)
      )
      .sort((a, b) => Number(a.jalaliDay) - Number(b.jalaliDay));
  }, [workshopOverrides, staff.id, year, month]);

  // Open override modal handler
  const handleOpenOverrideForDay = (
    dayNum: number,
    initialType: 'swap' | 'leave' | 'overtime' | 'repair' = 'swap'
  ) => {
    const existing = workshopOverrides.find(
      (o) =>
        o.staffId === staff.id &&
        Number(o.jalaliYear) === Number(year) &&
        Number(o.jalaliMonth) === Number(month) &&
        Number(o.jalaliDay) === Number(dayNum)
    );
    setModalTargetDay(dayNum);
    setModalExistingOverride(existing);
    setModalInitialType(existing?.type || initialType);
    setIsOverrideModalOpen(true);
  };
  const dailyRecords = useMemo(() => {
    const list = [];
    let dayCount = 0;
    let eveningCount = 0;
    let nightCount = 0;
    let shift24Count = 0;
    let offCount = 0;
    let repairCount = 0;
    let repairHoursTotal = 0;
    let totalOtHours = 0;
    let totalLeaveDays = 0;
    let totalHourlyLeave = 0;
    let swapCount = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const targetDate = { year, month, day: d };
      const weekdayIndex = getWeekdayIndex(targetDate);
      const isFriday = weekdayIndex === 6;

      const scheduledShift: GroupShiftKind = group
        ? getGroupShiftForDate(rosterConfig, group, targetDate)
        : 'OFF';

      const override = workshopOverrides.find(
        (o) =>
          o.staffId === staff.id &&
          Number(o.jalaliYear) === Number(year) &&
          Number(o.jalaliMonth) === Number(month) &&
          Number(o.jalaliDay) === Number(d)
      );

      let effectiveShift: GroupShiftKind = scheduledShift;
      let statusText = 'طبق برنامه';
      let statusColor = 'text-slate-600';
      let otHours = 0;

      if (override) {
        if (override.type === 'repair') {
          repairCount++;
          effectiveShift = override.repairShiftKind || 'DAY_12H';
          const rHours = Number(override.repairHours || 8);
          repairHoursTotal += rHours;
          const repairName =
            override.repairType === 'overhaul'
              ? 'اورهال کامل'
              : override.repairType === 'emergency'
              ? 'تعمیرات اضطراری'
              : override.repairType === 'on_call'
              ? 'کشیک تعمیرات'
              : 'تعمیرات دوره‌ای PM';
          statusText = `تعمیرات: ${repairName} (${toPersianDigits(rHours)}س)`;
          statusColor = 'text-teal-600 dark:text-teal-400 font-black';
        } else if (override.type === 'swap') {
          swapCount++;
          effectiveShift = override.swapShiftKind || 'OFF';
          const partner = override.swapWithStaffName || 'همکار';
          statusText = override.hasSubstitute
            ? override.swapDirection === 'substitute'
              ? `جانشین ${partner}`
              : `جابه‌جا با ${partner}`
            : 'تغییر انفرادی';
          statusColor = 'text-purple-600 font-black';
        } else if (override.type === 'leave') {
          if (override.leaveType === 'hourly') {
            totalHourlyLeave += Number(override.hourlyLeaveHours || 0);
            statusText = `مرخصی ساعتی (${override.hourlyLeaveHours}س)`;
            effectiveShift = scheduledShift;
          } else {
            effectiveShift = 'OFF';
            totalLeaveDays++;
            statusText =
              override.leaveType === 'sick'
                ? 'مرخصی استعلاجی'
                : 'مرخصی استحقاقی';
          }
          if (override.substituteStaffName) {
            statusText += ` (جانشین: ${override.substituteStaffName})`;
          }
          statusColor = 'text-amber-600 font-black';
        } else if (override.type === 'overtime') {
          otHours = Number(override.overtimeHours || 0);
          totalOtHours += otHours;
          statusText = `اضافه‌کار (${override.overtimeHours}س)`;
          statusColor = 'text-emerald-600 font-black';
        }
      }

      if (effectiveShift === 'DAY_12H') dayCount++;
      else if (effectiveShift === 'EVENING_8H') eveningCount++;
      else if (effectiveShift === 'NIGHT_12H') nightCount++;
      else if (effectiveShift === 'SHIFT_24H') shift24Count++;
      else offCount++;

      list.push({
        day: d,
        weekday: WEEKDAY_NAMES_FA[weekdayIndex],
        isFriday,
        scheduledShift,
        effectiveShift,
        override,
        statusText,
        statusColor,
        otHours,
      });
    }

    const dayShiftDuration =
      rosterConfig?.dayShiftStart && rosterConfig?.dayShiftEnd
        ? computeTimeSpanHours(rosterConfig.dayShiftStart, rosterConfig.dayShiftEnd, 12)
        : 12;
    const nightShiftDuration =
      rosterConfig?.nightShiftStart && rosterConfig?.nightShiftEnd
        ? computeTimeSpanHours(rosterConfig.nightShiftStart, rosterConfig.nightShiftEnd, 12)
        : 12;

    const totalWorkHours =
      Math.round(
        (dayCount * dayShiftDuration +
          eveningCount * 8 +
          nightCount * nightShiftDuration +
          shift24Count * 24 +
          totalOtHours +
          repairHoursTotal -
          totalHourlyLeave) *
          100
      ) / 100;

    return {
      list,
      dayCount,
      eveningCount,
      nightCount,
      shift24Count,
      offCount,
      repairCount,
      repairHoursTotal,
      totalOtHours,
      totalLeaveDays,
      totalHourlyLeave,
      swapCount,
      totalWorkHours,
    };
  }, [staff, group, year, month, daysInMonth, workshopOverrides, rosterConfig]);

  // Handle Print
  const handlePrint = () => {
    window.print();
  };

  // Handle Copy summary text
  const handleCopySummary = () => {
    const text = `📋 کارنامه نوبت‌کاری ماهانه:
👤 پرسنل: ${staff.name} (${staff.role})
🏢 کارگاه: ${workshop?.name || '-'} | گروه: ${group?.name || '-'}
📅 ماه: ${MONTH_NAMES_FA[month - 1]} ${year}
-----------------------------
☀️ روزکار: ${toPersianDigits(dailyRecords.dayCount)} نوبت
🌇 عصرکار: ${toPersianDigits(dailyRecords.eveningCount)} نوبت
🌙 شب‌کار: ${toPersianDigits(dailyRecords.nightCount)} نوبت
${dailyRecords.shift24Count > 0 ? `⏰ شیفت ۲۴ ساعته: ${toPersianDigits(dailyRecords.shift24Count)} نوبت\n` : ''}🛠️ تعمیرات و اورهال: ${toPersianDigits(dailyRecords.repairCount)} نوبت (${toPersianDigits(dailyRecords.repairHoursTotal)} ساعت)
🏖️ استراحت: ${toPersianDigits(dailyRecords.offCount)} روز
⚡ اضافه‌کاری: ${toPersianDigits(dailyRecords.totalOtHours)} ساعت
☕ مرخصی‌ها: ${toPersianDigits(dailyRecords.totalLeaveDays)} روز ${dailyRecords.totalHourlyLeave > 0 ? `و ${toPersianDigits(dailyRecords.totalHourlyLeave)} ساعت` : ''}
🔄 جابه‌جایی نوبت: ${toPersianDigits(dailyRecords.swapCount)} مورد
⏱️ مجموع کارکرد: ${toPersianDigits(dailyRecords.totalWorkHours)} ساعت`;

    navigator.clipboard.writeText(text);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right my-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] overflow-y-auto print:max-h-none print:shadow-none print:border-none print:m-0 print:p-2">
        {/* Header Bar */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4 print:border-b-2 print:border-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 print:hidden">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white print:text-black">
                کارنامه و گزارش انفرادی نوبت‌کاری
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 print:text-slate-600">
                مشاهده عملکرد ماهانه، روزهای کارکرد، اضافه‌کار، مرخصی و جابه‌جایی
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              onClick={() => setIsSalaryModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              title="محاسبه فیش حقوقی، حق‌شیفت و اضافه‌کار این ماه پرسنل"
            >
              <Calculator className="w-4 h-4" />
              <span>فیش برآوردی</span>
            </button>

            <button
              onClick={handleCopySummary}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition flex items-center gap-1 cursor-pointer"
            >
              {copiedToast ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copiedToast ? 'کپی شد!' : 'کپی خلاصه'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ کارنامه (A4)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Staff Switcher & Month Navigation (Non-print) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-850 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 print:hidden text-xs">
          {/* Change Staff Member */}
          {onSelectStaff && (
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-600 dark:text-slate-400">تغییر پرسنل:</span>
              <select
                value={staff.id}
                onChange={(e) => {
                  const target = allStaff.find((s) => s.id === e.target.value);
                  if (target) onSelectStaff(target);
                }}
                className="p-1.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
              >
                {allStaff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Month & Year Stepper & Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => {
                if (month === 12) {
                  setMonth(1);
                  setYear((y) => y + 1);
                } else setMonth((m) => m + 1);
              }}
              className="p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 transition"
              title="ماه بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="px-2 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-xs text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {MONTH_NAMES_FA.map((name, i) => (
                <option key={i + 1} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>

            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="px-2 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold font-mono text-xs text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {SUPPORTED_JALALI_YEARS.map((y) => (
                <option key={y} value={y}>
                  سال {toPersianDigits(y)}
                </option>
              ))}
            </select>

            <button
              onClick={() => {
                if (month === 1) {
                  setMonth(12);
                  setYear((y) => y - 1);
                } else setMonth((m) => m - 1);
              }}
              className="p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 transition"
              title="ماه قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Profile Card Summary Header */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-400 block mb-0.5">نام و نام خانوادگی:</span>
            <span className="font-black text-slate-900 dark:text-white text-sm">{staff.name}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">سمت سازمانی:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">{staff.role}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">کارگاه و واحد:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">{workshop?.name || '-'}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">گروه کاری و دوره:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              گروه {group?.name || '-'} • {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}
            </span>
          </div>
        </div>

        {/* KPI Highlight Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-center text-xs">
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <span className="text-[11px] text-amber-700 dark:text-amber-400 block font-bold">روزکار (۱۲س)</span>
            <span className="text-lg font-black text-amber-800 dark:text-amber-300">
              {toPersianDigits(dailyRecords.dayCount)}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800">
            <span className="text-[11px] text-orange-700 dark:text-orange-400 block font-bold">عصرکار (۸س)</span>
            <span className="text-lg font-black text-orange-800 dark:text-orange-300">
              {toPersianDigits(dailyRecords.eveningCount)}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800">
            <span className="text-[11px] text-sky-700 dark:text-sky-400 block font-bold">شب‌کار (۱۲س)</span>
            <span className="text-lg font-black text-sky-800 dark:text-sky-300">
              {toPersianDigits(dailyRecords.nightCount)}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800">
            <span className="text-[11px] text-teal-700 dark:text-teal-400 block font-bold">تعمیرات/اورهال</span>
            <span className="text-lg font-black text-teal-800 dark:text-teal-300">
              {toPersianDigits(dailyRecords.repairCount)}{' '}
              <span className="text-[10px] font-normal">({toPersianDigits(dailyRecords.repairHoursTotal)}س)</span>
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] text-slate-600 dark:text-slate-400 block font-bold">استراحت (OFF)</span>
            <span className="text-lg font-black text-slate-800 dark:text-slate-200">
              {toPersianDigits(dailyRecords.offCount)}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800">
            <span className="text-[11px] text-purple-700 dark:text-purple-400 block font-bold">جابه‌جایی نوبت</span>
            <span className="text-lg font-black text-purple-800 dark:text-purple-300">
              {toPersianDigits(dailyRecords.swapCount)}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
            <span className="text-[11px] text-rose-700 dark:text-rose-400 block font-bold">مرخصی‌ها</span>
            <span className="text-lg font-black text-rose-800 dark:text-rose-300">
              {toPersianDigits(dailyRecords.totalLeaveDays)} روز
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 block font-bold">ساعت کارکرد</span>
            <span className="text-lg font-black text-emerald-800 dark:text-emerald-300">
              {toPersianDigits(dailyRecords.totalWorkHours)}س
            </span>
          </div>
        </div>

        {/* SECTION: INDIVIDUAL CHANGES AND OVERRIDES REPORT */}
        <div className="bg-slate-50 dark:bg-slate-850/80 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                <ArrowLeftRight className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>گزارش تغییرات، مرخصی‌ها و تعمیرات انفرادی</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-black bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300">
                    {toPersianDigits(staffMonthOverrides.length)} مورد در این ماه
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  با کلیک بر روی هر مورد، مستقیماً به منوی ثبت و ویرایش تغییرات همان روز هدایت می‌شوید
                </p>
              </div>
            </div>

            <button
              onClick={() => handleOpenOverrideForDay(today.day || 1, 'swap')}
              className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت تغییر / مرخصی جدید</span>
            </button>
          </div>

          {staffMonthOverrides.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/40 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                در این ماه ({MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}) هیچ جابه‌جایی نوبت، مرخصی، اضافه‌کاری یا تعمیراتی برای {staff.name} ثبت نشده است.
              </p>
              <button
                onClick={() => handleOpenOverrideForDay(1, 'swap')}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950 text-slate-700 dark:text-slate-300 hover:text-purple-600 font-bold text-xs transition cursor-pointer"
              >
                + ثبت مرخصی، تعمیرات یا تعویض نوبت
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {staffMonthOverrides.map((ov) => {
                const dayNum = Number(ov.jalaliDay);
                const weekday = WEEKDAY_NAMES_FA[getWeekdayIndex({ year, month, day: dayNum })];
                const isRepair = ov.type === 'repair';
                const isLeave = ov.type === 'leave';
                const isOvertime = ov.type === 'overtime';
                const isSwap = ov.type === 'swap';

                const cardBadge = isRepair
                  ? { bg: 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300', label: 'تعمیرات و اورهال', icon: Wrench }
                  : isLeave
                  ? { bg: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300', label: ov.leaveType === 'sick' ? 'مرخصی استعلاجی' : ov.leaveType === 'hourly' ? `مرخصی ساعتی (${ov.hourlyLeaveHours}س)` : 'مرخصی استحقاقی', icon: Coffee }
                  : isOvertime
                  ? { bg: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300', label: `اضافه‌کار (${ov.overtimeHours || 0}س)`, icon: Clock }
                  : { bg: 'bg-purple-50 dark:bg-purple-950/60 border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-300', label: 'جابه‌جایی نوبت', icon: ArrowLeftRight };

                const IconComponent = cardBadge.icon;

                return (
                  <div
                    key={ov.id}
                    onClick={() => handleOpenOverrideForDay(dayNum, ov.type)}
                    className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-600 hover:shadow-md transition cursor-pointer space-y-2 group select-none"
                    title="کلیک برای باز کردن منوی ثبت و ویرایش این تغییر"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-black text-xs text-slate-800 dark:text-slate-200">
                          {toPersianDigits(dayNum)} {MONTH_NAMES_FA[month - 1]}
                        </span>
                        <span className="text-[11px] text-slate-500">{weekday}</span>
                      </div>

                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black border flex items-center gap-1 ${cardBadge.bg}`}>
                        <IconComponent className="w-3 h-3 shrink-0" />
                        <span>{cardBadge.label}</span>
                      </span>
                    </div>

                    {/* Details content */}
                    <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {isSwap && (
                        <div>
                          <span className="text-slate-400">جابه‌جایی با: </span>
                          <span className="font-bold text-purple-700 dark:text-purple-300">
                            {ov.swapWithStaffName || 'همکار دیگر'}
                          </span>
                        </div>
                      )}
                      {isRepair && (
                        <div>
                          <span className="text-slate-400">نوع عملیات: </span>
                          <span className="font-bold text-teal-700 dark:text-teal-300">
                            {ov.repairType === 'overhaul'
                              ? 'اورهال اساسی و شات‌دان'
                              : ov.repairType === 'emergency'
                              ? 'تعمیرات اضطراری'
                              : 'تعمیرات دوره‌ای و پیشگیرانه (PM)'}
                          </span>
                          <span className="text-[11px] text-slate-500 mr-1.5">
                            ({toPersianDigits(ov.repairHours || 8)} ساعت)
                          </span>
                        </div>
                      )}
                      {isOvertime && (
                        <div>
                          <span className="text-slate-400">میزان اضافه: </span>
                          <span className="font-bold text-emerald-700 dark:text-emerald-300">
                            {toPersianDigits(ov.overtimeHours || 0)} ساعت
                          </span>
                        </div>
                      )}
                      {isLeave && (
                        <div>
                          <span className="text-slate-400">نوع مرخصی: </span>
                          <span className="font-bold text-amber-700 dark:text-amber-300">
                            {cardBadge.label}
                          </span>
                        </div>
                      )}
                      {ov.notes && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          توضیحات: {ov.notes}
                        </p>
                      )}
                    </div>

                    {/* Action button */}
                    <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      <span className="text-purple-600 dark:text-purple-400 font-black group-hover:underline flex items-center gap-1">
                        <Edit3 className="w-3 h-3" />
                        <span>ویرایش در منوی ثبت تغییرات</span>
                      </span>
                      <ChevronLeft className="w-3.5 h-3.5 text-purple-500 group-hover:-translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Day-by-Day Table Filter Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-1 print:hidden">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-400">فیلتر جدول روزانه:</span>
            <div className="inline-flex rounded-xl p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setFilterChangesOnly(false)}
                className={`px-3 py-1 rounded-lg text-xs font-black transition cursor-pointer ${
                  !filterChangesOnly
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                تمام روزهای ماه ({toPersianDigits(daysInMonth)})
              </button>
              <button
                onClick={() => setFilterChangesOnly(true)}
                className={`px-3 py-1 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1 ${
                  filterChangesOnly
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <ArrowLeftRight className="w-3 h-3" />
                <span>فقط روزهای دارای تغییر ({toPersianDigits(staffMonthOverrides.length)})</span>
              </button>
            </div>
          </div>
          <span className="text-[11px] text-slate-400">
            💡 با کلیک روی هر سطر جدول می‌توانید تغییرات یا مرخصی آن روز را مستقیماً ثبت یا ویرایش کنید.
          </span>
        </div>

        {/* Day-by-Day Table */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-black text-slate-700 dark:text-slate-300">
                <th className="p-2.5 w-14 text-center">روز</th>
                <th className="p-2.5 w-24">روز هفته</th>
                <th className="p-2.5 w-28">نوبت برنامه‌ریزی</th>
                <th className="p-2.5 w-28">نوبت اجرایی نهایی</th>
                <th className="p-2.5">وضعیت و توضیحات (مرخصی / جابه‌جایی / تعمیرات)</th>
                <th className="p-2.5 w-20 text-center">ساعت اضافه</th>
                <th className="p-2.5 w-24 text-center print:hidden">عملیات تغییر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {dailyRecords.list
                .filter((item) => (filterChangesOnly ? item.override !== undefined : true))
                .map((item) => (
                <tr
                  key={item.day}
                  className={`hover:bg-slate-50/70 dark:hover:bg-slate-850/50 group ${
                    item.override
                      ? 'bg-purple-50/30 dark:bg-purple-950/20'
                      : item.isFriday
                      ? 'bg-rose-50/20 dark:bg-rose-950/10'
                      : ''
                  }`}
                >
                  <td className="p-2 text-center font-black text-slate-900 dark:text-white">
                    {toPersianDigits(item.day)}
                  </td>
                  <td className="p-2 text-slate-600 dark:text-slate-400">
                    {item.weekday} {item.isFriday && <span className="text-rose-600 font-bold">(جمعه)</span>}
                  </td>
                  <td className="p-2">
                    {item.scheduledShift === 'DAY_12H' ? (
                      <span className="text-amber-600 font-bold flex items-center gap-1">
                        <Sun className="w-3.5 h-3.5" /> روزکار (۱۲س)
                      </span>
                    ) : item.scheduledShift === 'EVENING_8H' ? (
                      <span className="text-orange-600 font-bold flex items-center gap-1">
                        <Sunset className="w-3.5 h-3.5" /> عصرکار (۸س)
                      </span>
                    ) : item.scheduledShift === 'NIGHT_12H' ? (
                      <span className="text-sky-600 font-bold flex items-center gap-1">
                        <Moon className="w-3.5 h-3.5" /> شب‌کار (۱۲س)
                      </span>
                    ) : item.scheduledShift === 'SHIFT_24H' ? (
                      <span className="text-purple-600 font-bold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> ۲۴ ساعته
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-1">
                        <Coffee className="w-3.5 h-3.5" /> استراحت
                      </span>
                    )}
                  </td>
                  <td className="p-2 font-bold">
                    {item.effectiveShift === 'DAY_12H' ? (
                      <span className="text-amber-700 dark:text-amber-300 font-black flex items-center gap-1">
                        <Sun className="w-3.5 h-3.5 text-amber-600" /> روزکار
                      </span>
                    ) : item.effectiveShift === 'EVENING_8H' ? (
                      <span className="text-orange-700 dark:text-orange-300 font-black flex items-center gap-1">
                        <Sunset className="w-3.5 h-3.5 text-orange-600" /> عصرکار
                      </span>
                    ) : item.effectiveShift === 'NIGHT_12H' ? (
                      <span className="text-sky-700 dark:text-sky-300 font-black flex items-center gap-1">
                        <Moon className="w-3.5 h-3.5 text-sky-600" /> شب‌کار
                      </span>
                    ) : item.effectiveShift === 'SHIFT_24H' ? (
                      <span className="text-purple-700 dark:text-purple-300 font-black flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-purple-600" /> ۲۴ ساعته
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-1">
                        <Coffee className="w-3.5 h-3.5" /> استراحت
                      </span>
                    )}
                  </td>
                  <td
                    onClick={() => handleOpenOverrideForDay(item.day, item.override?.type)}
                    className="p-2 cursor-pointer"
                    title="کلیک برای ثبت یا تغییر وضعیت این روز در منوی تغییرات"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={item.statusColor}>{item.statusText}</span>
                      {item.override?.notes && (
                        <span className="text-slate-400 text-[11px]">({item.override.notes})</span>
                      )}
                    </div>
                  </td>
                  <td className="p-2 text-center font-black text-emerald-700 dark:text-emerald-400">
                    {item.otHours > 0 ? `${toPersianDigits(item.otHours)} ساعت` : '-'}
                  </td>

                  {/* Quick Action Button to open override modal */}
                  <td className="p-2 text-center print:hidden">
                    {item.override ? (
                      <button
                        type="button"
                        onClick={() => handleOpenOverrideForDay(item.day, item.override?.type)}
                        className="px-2 py-1 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-black text-[11px] hover:bg-purple-200 transition cursor-pointer flex items-center justify-center gap-1 w-full"
                        title="ویرایش در منوی ثبت تغییرات"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>ویرایش</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenOverrideForDay(item.day, 'swap')}
                        className="opacity-0 group-hover:opacity-100 hover:opacity-100 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-purple-300 text-[11px] font-bold text-slate-500 hover:text-purple-600 transition cursor-pointer flex items-center justify-center gap-1 w-full"
                        title="ثبت مرخصی، جابه‌جایی یا تعمیرات"
                      >
                        <Plus className="w-3 h-3" />
                        <span>ثبت</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Official Signature Area for Print */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-4 text-center text-xs">
          <div className="space-y-6">
            <span className="font-bold text-slate-700 dark:text-slate-300 block">امضای پرسنل:</span>
            <div className="h-10 border-b border-dashed border-slate-300 dark:border-slate-700" />
          </div>
          <div className="space-y-6">
            <span className="font-bold text-slate-700 dark:text-slate-300 block">تایید سرپرست شیفت و کارگاه:</span>
            <div className="h-10 border-b border-dashed border-slate-300 dark:border-slate-700" />
          </div>
          <div className="space-y-6">
            <span className="font-bold text-slate-700 dark:text-slate-300 block">امور اداری و منابع انسانی:</span>
            <div className="h-10 border-b border-dashed border-slate-300 dark:border-slate-700" />
          </div>
        </div>
      </div>

      {/* Sub-modal: Roster Override Modal directly accessible from individual report */}
      {isOverrideModalOpen && onSaveOverride && onDeleteOverride && (
        <RosterOverrideModal
          isOpen={isOverrideModalOpen}
          onClose={() => setIsOverrideModalOpen(false)}
          staff={staff}
          workshops={workshops}
          allStaff={allStaff}
          rosterConfig={rosterConfig}
          year={year}
          month={month}
          day={modalTargetDay}
          initialOverrideType={modalInitialType}
          existingOverride={modalExistingOverride}
          workshopOverrides={workshopOverrides}
          onSaveOverride={onSaveOverride}
          onDeleteOverride={onDeleteOverride}
        />
      )}

      {/* Salary & Shift Allowance Estimator Sub-modal */}
      <SalaryEstimatorModal
        isOpen={isSalaryModalOpen}
        onClose={() => setIsSalaryModalOpen(false)}
        initialOvertimeHours={dailyRecords.totalOtHours}
        initialMonth={month}
        initialYear={year}
      />
    </div>
  );
};
