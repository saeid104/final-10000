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
} from '../utils/jalali';
import { getGroupShiftForDate } from '../utils/rosterCalculator';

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
}) => {
  if (!isOpen || !staff) return null;

  const today = getTodayJalali();
  const effectiveInitYear = initialYear ?? propYear ?? today.year ?? 1404;
  const effectiveInitMonth = initialMonth ?? propMonth ?? today.month ?? 1;

  const [year, setYear] = useState<number>(effectiveInitYear);
  const [month, setMonth] = useState<number>(effectiveInitMonth);
  const [copiedToast, setCopiedToast] = useState(false);

  useEffect(() => {
    if (initialYear !== undefined) setYear(initialYear);
    else if (propYear !== undefined) setYear(propYear);
  }, [initialYear, propYear]);

  useEffect(() => {
    if (initialMonth !== undefined) setMonth(initialMonth);
    else if (propMonth !== undefined) setMonth(propMonth);
  }, [initialMonth, propMonth]);

  const workshop = workshops.find((w) => w.id === staff.workshopId);
  const group =
    rosterConfig.groups.find((g) => g.id === staff.groupId) ||
    rosterConfig.groups.find((g) => g.workshopId === staff.workshopId) ||
    rosterConfig.groups[0];

  const daysInMonth = getDaysInJalaliMonth(year, month);

  // Month shift breakdown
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
          effectiveShift = 'OFF';
          if (override.leaveType === 'hourly') {
            totalHourlyLeave += Number(override.hourlyLeaveHours || 0);
            statusText = `مرخصی ساعتی (${override.hourlyLeaveHours}س)`;
          } else {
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

    const totalWorkHours =
      dayCount * 12 +
      eveningCount * 8 +
      nightCount * 12 +
      shift24Count * 24 +
      totalOtHours +
      repairHoursTotal;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/65 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 text-right my-6 max-h-[92vh] overflow-y-auto print:max-h-none print:shadow-none print:border-none print:m-0 print:p-2">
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

          {/* Month Stepper */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (month === 1) {
                  setMonth(12);
                  setYear((y) => y - 1);
                } else setMonth((m) => m - 1);
              }}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="font-black text-slate-900 dark:text-white px-2">
              {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}
            </span>
            <button
              onClick={() => {
                if (month === 12) {
                  setMonth(1);
                  setYear((y) => y + 1);
                } else setMonth((m) => m + 1);
              }}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 cursor-pointer"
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

        {/* Day-by-Day Table */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-black text-slate-700 dark:text-slate-300">
                <th className="p-2.5 w-14 text-center">روز</th>
                <th className="p-2.5 w-24">روز هفته</th>
                <th className="p-2.5 w-32">نوبت برنامه‌ریزی</th>
                <th className="p-2.5 w-32">نوبت اجرایی نهایی</th>
                <th className="p-2.5">وضعیت و توضیحات (مرخصی / جابه‌جایی / اضافه)</th>
                <th className="p-2.5 w-24 text-center">ساعت اضافه‌کار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {dailyRecords.list.map((item) => (
                <tr
                  key={item.day}
                  className={`hover:bg-slate-50/70 dark:hover:bg-slate-850/50 ${
                    item.isFriday ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''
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
                  <td className="p-2">
                    <span className={item.statusColor}>{item.statusText}</span>
                    {item.override?.notes && (
                      <span className="text-slate-400 text-[11px] mr-2">({item.override.notes})</span>
                    )}
                  </td>
                  <td className="p-2 text-center font-black text-emerald-700 dark:text-emerald-400">
                    {item.otHours > 0 ? `${toPersianDigits(item.otHours)} ساعت` : '-'}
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
    </div>
  );
};
