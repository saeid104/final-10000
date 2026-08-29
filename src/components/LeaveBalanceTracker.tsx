import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Zap,
  Repeat,
  Calendar,
  FileText,
  Printer,
  Check,
  Save,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import { toPersianDigits, MONTH_NAMES_FA } from '../utils/jalali';

interface LeaveBalanceTrackerProps {
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
  currentYear: number;
}

export const LeaveBalanceTracker: React.FC<LeaveBalanceTrackerProps> = ({
  activeProfile,
  dayOverrides,
  currentYear,
}) => {
  // Load saved labor law entitlement values from localStorage
  const storageKey = `shiftyar_labor_law_quota_${activeProfile.id}`;

  const [annualEntitlementInput, setAnnualEntitlementInput] = useState<string>('26');
  const [carriedOverInput, setCarriedOverInput] = useState<string>('4');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.annualEntitlement !== undefined) {
          setAnnualEntitlementInput(String(parsed.annualEntitlement));
        }
        if (parsed.carriedOver !== undefined) {
          setCarriedOverInput(String(parsed.carriedOver));
        }
      } else {
        setAnnualEntitlementInput('26');
        setCarriedOverInput('4');
      }
    } catch {
      setAnnualEntitlementInput('26');
      setCarriedOverInput('4');
    }
  }, [activeProfile.id, storageKey]);

  const handleSaveQuota = () => {
    const annual = parseFloat(annualEntitlementInput) || 0;
    const carried = parseFloat(carriedOverInput) || 0;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ annualEntitlement: annual, carriedOver: carried })
      );
      setSaveSuccessMsg(true);
      setTimeout(() => setSaveSuccessMsg(false), 2500);
    } catch (e) {
      console.error('Failed to save quota', e);
    }
  };

  const totalAnnualEntitlement = parseFloat(annualEntitlementInput) || 0;
  const carriedOverFromLastYear = parseFloat(carriedOverInput) || 0;

  const [selectedMonthFilter, setSelectedMonthFilter] = useState<number | 'all'>('all');
  const [activeReportTab, setActiveReportTab] = useState<'all' | 'leaves' | 'overtime' | 'swaps'>('all');

  // Filter overrides for this profile and current year
  const profileYearOverrides = dayOverrides.filter(
    (o) => o.profileId === activeProfile.id && o.jalaliYear === currentYear
  );

  // Month-filtered list
  const filteredOverrides = profileYearOverrides.filter((o) =>
    selectedMonthFilter === 'all' ? true : o.jalaliMonth === selectedMonthFilter
  );

  // 1. Leaves calculation
  const annualLeaves = profileYearOverrides.filter(
    (o) => o.type === 'leave' && o.leaveType !== 'sick' && o.leaveType !== 'unpaid'
  );
  const hourlyLeaves = profileYearOverrides.filter(
    (o) => o.type === 'leave' && o.leaveType === 'hourly'
  );
  const sickLeaves = profileYearOverrides.filter(
    (o) => o.type === 'leave' && o.leaveType === 'sick'
  );

  const totalUsedDays = annualLeaves.filter((l) => l.leaveType !== 'hourly').length;
  const totalHourlyLeaveHours = hourlyLeaves.reduce(
    (acc, cur) => acc + (cur.hourlyLeaveHours || 2),
    0
  );
  // Standard 8 hours = 1 day leave conversion
  const hourlyLeaveToDays = +(totalHourlyLeaveHours / 8).toFixed(1);
  const effectiveUsedLeaveDays = totalUsedDays + hourlyLeaveToDays;

  const totalAvailable = totalAnnualEntitlement + carriedOverFromLastYear;
  const remainingLeaveDays = +(Math.max(0, totalAvailable - effectiveUsedLeaveDays)).toFixed(1);

  // 2. Overtime calculation
  const overtimeRecords = profileYearOverrides.filter((o) => o.type === 'overtime');
  const totalOvertimeHours = overtimeRecords.reduce(
    (acc, cur) => acc + (cur.overtimeHours || 0),
    0
  );

  // 3. Shifts swapped with colleagues
  const swapRecords = profileYearOverrides.filter((o) => o.type === 'swap');
  const takenSwaps = swapRecords.filter((s) => s.swapDirection === 'take_shift'); // من بجای همکار رفتم
  const givenSwaps = swapRecords.filter((s) => s.swapDirection === 'give_shift'); // همکار بجای من آمد

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-900 text-white flex items-center justify-center shadow-sm">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                گزارش جامع کارکرد، مرخصی و اضافه‌کاری
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300">
                سال {toPersianDigits(currentYear)}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              پرسنل: <span className="font-bold text-slate-700 dark:text-slate-300">{activeProfile.personName}</span> {activeProfile.companyName ? `(${activeProfile.companyName})` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Month Selector */}
          <select
            value={selectedMonthFilter}
            onChange={(e) =>
              setSelectedMonthFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <option value="all">📊 گزارش کل سال {toPersianDigits(currentYear)}</option>
            {MONTH_NAMES_FA.map((m, idx) => (
              <option key={idx + 1} value={idx + 1}>
                {m} {toPersianDigits(currentYear)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handlePrintReport}
            className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition"
            title="چاپ یا ذخیره گزارش به صورت PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>چاپ گزارش کل سال / ماه</span>
          </button>
        </div>
      </div>

      {/* 3 Summary Highlight Cards (Without Labor Law Hourly Work) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Remaining Leaves Card */}
        <div className="p-4 bg-pink-50/70 dark:bg-pink-950/30 rounded-2xl border border-pink-200 dark:border-pink-900/40 space-y-1 relative overflow-hidden">
          <div className="flex items-center justify-between text-pink-700 dark:text-pink-400">
            <span className="text-xs font-bold">مانده مرخصی استحقاقی:</span>
            <Briefcase className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-pink-700 dark:text-pink-300 font-mono">
            {toPersianDigits(remainingLeaveDays)}{' '}
            <span className="text-xs font-normal">روز</span>
          </div>
          <p className="text-[11px] text-pink-900/70 dark:text-pink-300/70">
            از کل {toPersianDigits(totalAvailable)} روز سهمیه (استفاده: {toPersianDigits(effectiveUsedLeaveDays)} روز)
          </p>
        </div>

        {/* Overtime Card */}
        <div className="p-4 bg-orange-50/70 dark:bg-orange-950/30 rounded-2xl border border-orange-200 dark:border-orange-900/40 space-y-1 relative overflow-hidden">
          <div className="flex items-center justify-between text-orange-700 dark:text-orange-400">
            <span className="text-xs font-bold">مجموع اضافه‌کاری:</span>
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-orange-700 dark:text-orange-300 font-mono">
            {toPersianDigits(totalOvertimeHours)}{' '}
            <span className="text-xs font-normal">ساعت</span>
          </div>
          <p className="text-[11px] text-orange-900/70 dark:text-orange-300/70">
            در {toPersianDigits(overtimeRecords.length)} روز ثبت‌شده اضافه کاری
          </p>
        </div>

        {/* Shift Swaps Card */}
        <div className="p-4 bg-amber-50/70 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-900/40 space-y-1 relative overflow-hidden">
          <div className="flex items-center justify-between text-amber-700 dark:text-amber-400">
            <span className="text-xs font-bold">جابجایی با همکاران:</span>
            <Repeat className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-amber-700 dark:text-amber-300 font-mono">
            {toPersianDigits(swapRecords.length)}{' '}
            <span className="text-xs font-normal">مورد</span>
          </div>
          <p className="text-[11px] text-amber-900/70 dark:text-amber-300/70">
            {toPersianDigits(takenSwaps.length)} رفتن بجای همکار / {toPersianDigits(givenSwaps.length)} پوشش شیفت من
          </p>
        </div>
      </div>

      {/* Detail Table & Breakdown */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          {/* Sub tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveReportTab('all')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeReportTab === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              همه رخدادها ({toPersianDigits(filteredOverrides.length)})
            </button>
            <button
              type="button"
              onClick={() => setActiveReportTab('leaves')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeReportTab === 'leaves'
                  ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              مرخصی‌ها ({toPersianDigits(filteredOverrides.filter((o) => o.type === 'leave').length)})
            </button>
            <button
              type="button"
              onClick={() => setActiveReportTab('overtime')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeReportTab === 'overtime'
                  ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              اضافه‌کاری‌ها ({toPersianDigits(filteredOverrides.filter((o) => o.type === 'overtime').length)})
            </button>
            <button
              type="button"
              onClick={() => setActiveReportTab('swaps')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeReportTab === 'swaps'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              جابجایی با اشخاص ({toPersianDigits(filteredOverrides.filter((o) => o.type === 'swap').length)})
            </button>
          </div>

          <span className="text-xs text-slate-500">
            نمایش: {selectedMonthFilter === 'all' ? `کل سال ${toPersianDigits(currentYear)}` : `ماه ${MONTH_NAMES_FA[(selectedMonthFilter as number) - 1]}`}
          </span>
        </div>

        {/* Table / List */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          {filteredOverrides.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs space-y-1">
              <Calendar className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
              <p>هیچ رخداد مرخصی، اضافه‌کاری یا جابجایی در این بازه ثبت نشده است.</p>
              <p className="text-[11px] text-slate-500">
                برای ثبت، روی روز مورد نظر در تقویم شیفت کلیک کنید.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3">تاریخ (شمسی)</th>
                    <th className="p-3">نوع رخداد</th>
                    <th className="p-3">میزان / زمان</th>
                    <th className="p-3">طرف جابجایی / توضیحات</th>
                    <th className="p-3">وضعیت قانون کار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {filteredOverrides
                    .filter((item) => {
                      if (activeReportTab === 'leaves') return item.type === 'leave';
                      if (activeReportTab === 'overtime') return item.type === 'overtime';
                      if (activeReportTab === 'swaps') return item.type === 'swap';
                      return true;
                    })
                    .sort((a, b) => (a.jalaliMonth * 31 + a.jalaliDay) - (b.jalaliMonth * 31 + b.jalaliDay))
                    .map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition"
                      >
                        {/* Date */}
                        <td className="p-3 font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {toPersianDigits(item.jalaliDay)} {MONTH_NAMES_FA[item.jalaliMonth - 1]} {toPersianDigits(item.jalaliYear)}
                        </td>

                        {/* Type */}
                        <td className="p-3 whitespace-nowrap">
                          {item.type === 'leave' && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-pink-100 dark:bg-pink-900/40 text-pink-700 dark:text-pink-300">
                              ✈️ مرخصی {item.leaveType === 'sick' ? 'استعلاجی' : item.leaveType === 'hourly' ? 'ساعتی' : 'استحقاقی'}
                            </span>
                          )}
                          {item.type === 'overtime' && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300">
                              ⚡ اضافه‌کاری آمده
                            </span>
                          )}
                          {item.type === 'swap' && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                              🔄 جابجایی شیفت
                            </span>
                          )}
                          {item.type === 'custom_shift' && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                              ⭐ شیفت سفارشی
                            </span>
                          )}
                        </td>

                        {/* Duration / Hours */}
                        <td className="p-3 font-mono font-bold whitespace-nowrap">
                          {item.type === 'overtime' && (
                            <span className="text-orange-600 dark:text-orange-400">
                              {toPersianDigits(item.overtimeHours || 0)} ساعت کار
                            </span>
                          )}
                          {item.type === 'leave' && item.leaveType === 'hourly' && (
                            <span className="text-pink-600 dark:text-pink-400">
                              {toPersianDigits(item.hourlyLeaveHours || 2)} ساعت کسر
                            </span>
                          )}
                          {item.type === 'leave' && item.leaveType !== 'hourly' && (
                            <span className="text-pink-600 dark:text-pink-400">
                              ۱ روز کامل
                            </span>
                          )}
                          {item.type === 'swap' && (
                            <span className="text-slate-600 dark:text-slate-400">
                              {item.startTime && item.endTime ? `${item.startTime} تا ${item.endTime}` : 'شیفت کامل'}
                            </span>
                          )}
                        </td>

                        {/* Target Person / Note */}
                        <td className="p-3">
                          {item.type === 'swap' ? (
                            <div className="space-y-0.5">
                              <span className="font-bold text-amber-700 dark:text-amber-300">
                                {item.swapDirection === 'take_shift' ? 'من بجای ' : 'همکار بجای من: '}
                                {item.swapPerson || 'همکار'}
                              </span>
                              {item.noteText && <p className="text-[10px] text-slate-500">{item.noteText}</p>}
                            </div>
                          ) : (
                            <span className="text-slate-600 dark:text-slate-400">
                              {item.noteText || '—'}
                            </span>
                          )}
                        </td>

                        {/* Labor Law Category */}
                        <td className="p-3 text-[11px] whitespace-nowrap">
                          {item.type === 'overtime' && (
                            <span className="text-orange-600 dark:text-orange-400 font-bold">
                              حق‌الزحمه اضافه‌کاری
                            </span>
                          )}
                          {item.type === 'leave' && item.leaveType !== 'sick' && (
                            <span className="text-pink-600 dark:text-pink-400 font-bold">
                              کسر از {toPersianDigits(totalAvailable)} روز سهمیه
                            </span>
                          )}
                          {item.type === 'leave' && item.leaveType === 'sick' && (
                            <span className="text-rose-600 dark:text-rose-400 font-bold">
                              مرخصی استعلاجی بیمه
                            </span>
                          )}
                          {item.type === 'swap' && (
                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                              جابجایی توافقی
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Adjustments & Legal Entitlements Info (Fully Editable and Saveable) */}
      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-3">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-blue-900 dark:text-sky-400" />
            <span>تنظیمات و تعاریف قانون کار سالانه ({activeProfile.personName}):</span>
          </div>
          <span className="text-[10px] text-slate-500 font-normal">
            ماده ۶۴ قانون کار (پیش‌فرض ۲۶ روز کاری در سال)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-bold">
              سهمیه سالانه مرخصی طبق قرارداد (روز):
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={annualEntitlementInput}
              onChange={(e) => setAnnualEntitlementInput(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-900 focus:outline-none"
              placeholder="مثلا 26"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-bold">
              ذخیره منتقل شده از سال قبل (روز):
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={carriedOverInput}
              onChange={(e) => setCarriedOverInput(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-900 focus:outline-none"
              placeholder="مثلا 4"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={handleSaveQuota}
            className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            <span>ذخیره تنظیمات سهمیه مرخصی</span>
          </button>

          {saveSuccessMsg && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>تنظیمات سهمیه با موفقیت ذخیره شد</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
