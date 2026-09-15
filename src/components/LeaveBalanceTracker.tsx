import React, { useState, useEffect, useRef } from 'react';
import {
  Briefcase,
  Zap,
  Repeat,
  Calendar,
  FileText,
  Printer,
  FileDown,
  Save,
  CheckCircle2,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Settings,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
  getTodayJalali,
} from '../utils/jalali';
import { exportElementToPdf } from '../utils/pdfGenerator';
import { resolveSwapPersonName, resolveSubstituteName } from '../utils/profileNameResolver';

interface LeaveBalanceTrackerProps {
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
  currentYear: number;
  allProfiles?: ShiftProfile[];
  onSelectEvent?: (override: DayOverride) => void;
  onOpenFullReport?: () => void;
}

export const LeaveBalanceTracker: React.FC<LeaveBalanceTrackerProps> = ({
  activeProfile,
  dayOverrides,
  currentYear,
  allProfiles,
  onSelectEvent,
  onOpenFullReport,
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfSuccessMsg, setPdfSuccessMsg] = useState(false);

  // Load saved labor law entitlement values from localStorage
  const storageKey = `shiftyar_labor_law_quota_${activeProfile.id}`;

  const [annualEntitlementInput, setAnnualEntitlementInput] = useState<string>('26');
  const [carriedOverInput, setCarriedOverInput] = useState<string>('4');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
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
      setTimeout(() => {
        setSaveSuccessMsg(false);
        setIsSettingsOpen(false);
      }, 1800);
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

  // Export filtered report as real PDF
  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    setIsExportingPdf(true);
    try {
      const pName = (activeProfile.personName || activeProfile.name || 'پرسنل').replace(/[/\\?%*:|"<>]/g, '_');
      const scopeName =
        selectedMonthFilter === 'all'
          ? `کل_سال_${currentYear}`
          : `${MONTH_NAMES_FA[selectedMonthFilter - 1]}_${currentYear}`;
      const filename = `گزارش_کارکرد_${pName}_${scopeName}.pdf`;

      const result = await exportElementToPdf(reportRef.current, {
        filename,
        orientation: 'portrait',
        format: 'a4',
        scale: 2,
      });

      if (result.success) {
        setPdfSuccessMsg(true);
        setTimeout(() => setPdfSuccessMsg(false), 3000);
      } else {
        window.print();
      }
    } catch (e) {
      console.error('PDF export error:', e);
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3.5">
      {/* Compact Header */}
      <div className="flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0 shadow-2xs">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                گزارش کارکرد، مرخصی و اضافه‌کاری
              </h3>
              <span className="px-2 py-0.2 rounded-md text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300">
                سال {toPersianDigits(currentYear)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              پرسنل: <strong className="text-slate-700 dark:text-slate-300">{activeProfile.personName || activeProfile.name}</strong>
              {activeProfile.companyName && ` (${activeProfile.companyName})`}
            </p>
          </div>
        </div>

        {/* Header Action Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Month Selector */}
          <select
            value={selectedMonthFilter}
            onChange={(e) =>
              setSelectedMonthFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <option value="all">📊 کل سال {toPersianDigits(currentYear)}</option>
            {MONTH_NAMES_FA.map((m, idx) => (
              <option key={idx + 1} value={idx + 1}>
                {m} {toPersianDigits(currentYear)}
              </option>
            ))}
          </select>

          {/* Download PDF Button */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-2xs transition active:scale-95 disabled:opacity-50"
            title="دانلود مستقیم فایل PDF"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            <span>دانلود PDF</span>
          </button>

          {/* Open Full Official Report Dialog */}
          {onOpenFullReport && (
            <button
              type="button"
              onClick={onOpenFullReport}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition border border-slate-200 dark:border-slate-700"
              title="مشاهده و چاپ سند رسمی سربرگ‌دار"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>چاپ سند رسمی</span>
            </button>
          )}
        </div>
      </div>

      {pdfSuccessMsg && (
        <div className="p-2 rounded-xl bg-emerald-500 text-white text-xs font-bold text-center animate-in fade-in shadow-xs flex items-center justify-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>فایل PDF گزارش با موفقیت دانلود شد.</span>
        </div>
      )}

      {/* Printable / Capturable Container */}
      <div ref={reportRef} className="space-y-3.5 bg-white dark:bg-slate-900">
        {/* Compact 3 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
          {/* Remaining Leaves Card */}
          <div className="p-2.5 sm:p-3 bg-pink-50/60 dark:bg-pink-950/20 rounded-xl border border-pink-100 dark:border-pink-900/30 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-[11px] font-bold text-pink-700 dark:text-pink-300 flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>مانده مرخصی استحقاقی:</span>
                </div>
                <div className="text-lg sm:text-xl font-black text-pink-700 dark:text-pink-300 font-mono">
                  {toPersianDigits(remainingLeaveDays)}{' '}
                  <span className="text-[11px] font-normal">روز</span>
                </div>
              </div>
              <div className="w-8 h-8 rounded-lg bg-pink-100 dark:bg-pink-900/40 text-pink-600 dark:text-pink-300 flex items-center justify-center shrink-0">
                <Briefcase className="w-4 h-4" />
              </div>
            </div>

            {/* Visual Progress Bar */}
            <div className="space-y-1">
              <div className="w-full bg-pink-200/60 dark:bg-pink-900/40 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    remainingLeaveDays <= 3
                      ? 'bg-rose-600'
                      : remainingLeaveDays <= 10
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(0, (remainingLeaveDays / (totalAvailable || 1)) * 100))}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-pink-900/70 dark:text-pink-300/70">
                <span>مصرف‌شده: {toPersianDigits(effectiveUsedLeaveDays)} از {toPersianDigits(totalAvailable)} روز</span>
                {sickLeaves.length > 0 && (
                  <span className="text-purple-700 dark:text-purple-300 font-bold bg-purple-100/70 dark:bg-purple-950/50 px-1.5 py-0.2 rounded">
                    استعلاجی: {toPersianDigits(sickLeaves.length)} روز
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Overtime Card */}
          <div className="p-2.5 sm:p-3 bg-orange-50/60 dark:bg-orange-950/20 rounded-xl border border-orange-100 dark:border-orange-900/30 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="text-[11px] font-bold text-orange-700 dark:text-orange-300 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                <span>مجموع اضافه‌کاری:</span>
              </div>
              <div className="text-lg sm:text-xl font-black text-orange-700 dark:text-orange-300 font-mono">
                {toPersianDigits(totalOvertimeHours)}{' '}
                <span className="text-[11px] font-normal">ساعت</span>
              </div>
              <p className="text-[10px] text-orange-900/70 dark:text-orange-300/70">
                ثبت‌شده در {toPersianDigits(overtimeRecords.length)} روز
              </p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
          </div>

          {/* Swaps Card */}
          <div className="p-2.5 sm:p-3 bg-amber-50/60 dark:bg-amber-950/20 rounded-xl border border-amber-100 dark:border-amber-900/30 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                <Repeat className="w-3.5 h-3.5" />
                <span>جابجایی شیفت:</span>
              </div>
              <div className="text-lg sm:text-xl font-black text-amber-700 dark:text-amber-300 font-mono">
                {toPersianDigits(swapRecords.length)}{' '}
                <span className="text-[11px] font-normal">مورد</span>
              </div>
              <p className="text-[10px] text-amber-900/70 dark:text-amber-300/70">
                ثبت‌شده برای {activeProfile.personName || 'پرسنل'}
              </p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Repeat className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Practical Events Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveReportTab('all')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] ${
                  activeReportTab === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs font-black'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                همه ({toPersianDigits(filteredOverrides.length)})
              </button>
              <button
                type="button"
                onClick={() => setActiveReportTab('leaves')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] ${
                  activeReportTab === 'leaves'
                    ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-2xs font-black'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                مرخصی ({toPersianDigits(filteredOverrides.filter((o) => o.type === 'leave').length)})
              </button>
              <button
                type="button"
                onClick={() => setActiveReportTab('overtime')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] ${
                  activeReportTab === 'overtime'
                    ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-2xs font-black'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                اضافه‌کاری ({toPersianDigits(filteredOverrides.filter((o) => o.type === 'overtime').length)})
              </button>
              <button
                type="button"
                onClick={() => setActiveReportTab('swaps')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] ${
                  activeReportTab === 'swaps'
                    ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-2xs font-black'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                جابجایی ({toPersianDigits(filteredOverrides.filter((o) => o.type === 'swap').length)})
              </button>
            </div>

            <span className="text-[11px] text-slate-400">
              برای لغو یا تغییر هر مورد، روی آن کلیک کنید 👆
            </span>
          </div>

          {/* Practical Events List / Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {filteredOverrides.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs space-y-1">
                <Calendar className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-700" />
                <p>هیچ رخدادی در این بازه زمانی ثبت نشده است.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredOverrides
                  .filter((item) => {
                    if (activeReportTab === 'leaves') return item.type === 'leave';
                    if (activeReportTab === 'overtime') return item.type === 'overtime';
                    if (activeReportTab === 'swaps') return item.type === 'swap';
                    return true;
                  })
                  .sort((a, b) => (a.jalaliMonth * 31 + a.jalaliDay) - (b.jalaliMonth * 31 + b.jalaliDay))
                  .map((item) => {
                    const wIdx = getWeekdayIndex({
                      year: item.jalaliYear,
                      month: item.jalaliMonth,
                      day: item.jalaliDay,
                    });
                    const wName = WEEKDAY_NAMES_FA[wIdx];

                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectEvent && onSelectEvent(item)}
                        className="p-2.5 sm:p-3 flex items-center justify-between gap-2.5 hover:bg-blue-50/50 dark:hover:bg-slate-800/60 transition cursor-pointer group"
                        title="کلیک برای بازگشت به منوی تغییرات و لغو یا ویرایش"
                      >
                        {/* Right: Date & Title */}
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Day badge */}
                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                            <span className="text-[9px] text-slate-400 font-bold leading-none">{wName}</span>
                            <span className="text-sm font-black text-slate-900 dark:text-white font-mono leading-tight">
                              {toPersianDigits(item.jalaliDay)}
                            </span>
                          </div>

                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {/* Event Badge */}
                              {item.type === 'leave' && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-pink-100 dark:bg-pink-900/40 text-pink-700 dark:text-pink-300">
                                  ✈️ مرخصی {item.leaveType === 'sick' ? 'استعلاجی' : item.leaveType === 'hourly' ? `ساعتی (${toPersianDigits(item.hourlyLeaveHours || 2)} س)` : 'استحقاقی'}
                                  {item.hasSubstitute && ` (جانشین: ${resolveSubstituteName(item, allProfiles)})`}
                                  {!item.hasSubstitute && item.leaveType !== 'hourly' && ' (بدون جانشین)'}
                                </span>
                              )}
                              {item.type === 'swap' && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                                  🔄 جابجایی با {resolveSwapPersonName(item, allProfiles)}
                                </span>
                              )}
                              {item.type === 'overtime' && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300">
                                  ⚡ اضافه‌کاری ({toPersianDigits(item.overtimeHours || 0)} ساعت)
                                </span>
                              )}
                              {item.type === 'hourly_work' && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300">
                                  💼 پاس/موظف ساعتی ({toPersianDigits(item.neutralWorkHours || 0)} س)
                                </span>
                              )}
                              {item.type === 'note' && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                                  📝 یادداشت روز
                                </span>
                              )}

                              <span className="text-[11px] font-mono text-slate-400">
                                {MONTH_NAMES_FA[item.jalaliMonth - 1]} {toPersianDigits(item.jalaliYear)}
                              </span>
                            </div>

                            {/* Details text */}
                            <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2 truncate">
                              {item.noteText && (
                                <span className="truncate">توضیحات: {item.noteText}</span>
                              )}
                              {item.type === 'leave' && !item.noteText && (
                                <span>{item.leaveType === 'sick' ? 'ارائه گواهی استعلاجی' : 'ثبت‌شده در کارکرد قانونی'}</span>
                              )}
                              {item.type === 'swap' && !item.noteText && (
                                <span>تعویض نوبت تاییدشده با همکار</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Left Action Button to jump to changes modal */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onSelectEvent) onSelectEvent(item);
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-blue-900 group-hover:text-white text-slate-600 dark:text-slate-300 text-[10px] font-bold flex items-center gap-1 transition shadow-2xs cursor-pointer"
                          >
                            <span>لغو یا ویرایش</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Legal Entitlements Accordion (ماده ۶۴ قانون کار) */}
      <div className="pt-1">
        <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/50">
          <button
            type="button"
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-900 dark:text-sky-400" />
              <span>تنظیم سهمیه قانون کار:</span>
              <span className="text-slate-500 font-normal text-[11px]">
                {toPersianDigits(totalAnnualEntitlement)} روز سهمیه سالانه + {toPersianDigits(carriedOverFromLastYear)} روز ذخیره
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-blue-900 dark:text-sky-400 font-bold">
              <span>{isSettingsOpen ? 'بستن' : 'تغییر سهمیه'}</span>
              {isSettingsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </div>
          </button>

          {isSettingsOpen && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-2.5 animate-in fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-slate-500 mb-1 text-[11px] font-bold">
                    سهمیه سالانه مرخصی (روز):
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={annualEntitlementInput}
                    onChange={(e) => setAnnualEntitlementInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                    placeholder="26"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 mb-1 text-[11px] font-bold">
                    ذخیره منتقل شده از سال قبل (روز):
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={carriedOverInput}
                    onChange={(e) => setCarriedOverInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                    placeholder="4"
                  />
                </div>
              </div>

              {/* Statutory Note (ماده ۶۶ قانون کار) */}
              <p className="text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 p-2 rounded-lg">
                💡 <strong>نکته قانون کار (ماده ۶۶):</strong> کارگر نمی‌تواند بیش از ۹ روز از مرخصی سالانه خود را ذخیره کند. مابقی مرخصی در پایان سال باید تسویه یا بازخرید شود تا سوخت نگردد.
              </p>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleSaveQuota}
                  className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition"
                >
                  <Save className="w-3 h-3" />
                  <span>ذخیره سهمیه</span>
                </button>

                {saveSuccessMsg && (
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>سهمیه ذخیره شد</span>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
