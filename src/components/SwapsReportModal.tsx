import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Share2,
  Copy,
  Printer,
  FileText,
  Calendar,
  Check,
  Building2,
  Users,
  Filter,
  Clock,
  Briefcase,
  FileDown,
  Loader2,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  MONTH_NAMES_FA,
  toPersianDigits,
  getTodayJalali,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
  SUPPORTED_JALALI_YEARS,
} from '../utils/jalali';
import { shareOrDownloadFile, downloadImageFile } from '../utils/fileDownloader';
import { exportElementToPdf } from '../utils/pdfGenerator';
import html2canvas from 'html2canvas';
import { resolveSwapPersonName, resolveSubstituteName } from '../utils/profileNameResolver';

interface SwapsReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
  currentYear: number;
  currentMonth: number;
  allProfiles?: ShiftProfile[];
}

export const SwapsReportModal: React.FC<SwapsReportModalProps> = ({
  isOpen,
  onClose,
  activeProfile,
  dayOverrides,
  currentYear: propYear,
  currentMonth: propMonth,
  allProfiles,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(propYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(propMonth);
  const [reportScope, setReportScope] = useState<'month' | 'year'>('month');
  const [filterType, setFilterType] = useState<'all' | 'swap' | 'leave' | 'mission' | 'overtime' | 'hourly_work'>('all');
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const reportContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedYear(propYear);
  }, [propYear]);

  useEffect(() => {
    setSelectedMonth(propMonth);
  }, [propMonth]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Filter overrides for activeProfile
  const profileOverrides = useMemo(() => {
    return dayOverrides.filter((o) => {
      if (o.profileId !== activeProfile.id) return false;
      if (reportScope === 'month') {
        return Number(o.jalaliYear) === Number(selectedYear) && Number(o.jalaliMonth) === Number(selectedMonth);
      }
      return Number(o.jalaliYear) === Number(selectedYear);
    });
  }, [dayOverrides, activeProfile.id, reportScope, selectedYear, selectedMonth]);

  // Apply sub-filter
  const filteredOverrides = useMemo(() => {
    return profileOverrides
      .filter((o) => (filterType === 'all' ? true : o.type === filterType))
      .sort((a, b) => {
        if (a.jalaliYear !== b.jalaliYear) return a.jalaliYear - b.jalaliYear;
        if (a.jalaliMonth !== b.jalaliMonth) return a.jalaliMonth - b.jalaliMonth;
        return a.jalaliDay - b.jalaliDay;
      });
  }, [profileOverrides, filterType]);

  // Statistics
  const stats = useMemo(() => {
    const swaps = profileOverrides.filter((o) => o.type === 'swap');
    const leaves = profileOverrides.filter((o) => o.type === 'leave');
    const overtimes = profileOverrides.filter((o) => o.type === 'overtime');
    const hourlyWorks = profileOverrides.filter((o) => o.type === 'hourly_work');
    const missions = profileOverrides.filter((o) => o.type === 'mission');

    const totalOvertimeHours = overtimes.reduce((acc, curr) => acc + (curr.overtimeHours || 0), 0);
    const totalHourlyWorkHours = hourlyWorks.reduce((acc, curr) => acc + (curr.neutralWorkHours || 0), 0);
    const totalHourlyLeaveHours = leaves
      .filter((l) => l.leaveType === 'hourly')
      .reduce((acc, curr) => acc + (curr.hourlyLeaveHours || 0), 0);
    const totalDailyLeaves = leaves.filter((l) => l.leaveType !== 'hourly').length;
    const totalDailyMissions = missions.filter((m) => m.missionType !== 'hourly').length;
    const totalHourlyMissionHours = missions
      .filter((m) => m.missionType === 'hourly')
      .reduce((acc, curr) => acc + (curr.missionHours || 0), 0);

    return {
      totalSwaps: swaps.length,
      giveAndTakeSwaps: swaps.filter((s) => s.swapDirection === 'give_and_take').length,
      takeShiftSwaps: swaps.filter((s) => s.swapDirection === 'take_shift').length,
      giveShiftSwaps: swaps.filter((s) => s.swapDirection === 'give_shift').length,
      totalLeaves: leaves.length,
      totalDailyLeaves,
      totalHourlyLeaveHours,
      totalOvertimeHours,
      totalHourlyWorkHours,
      totalMissions: missions.length,
      totalDailyMissions,
      totalHourlyMissionHours,
    };
  }, [profileOverrides]);

  const scopeTitle =
    reportScope === 'month'
      ? `${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}`
      : `کل سال ${toPersianDigits(selectedYear)}`;

  // Generate formatted text for sharing
  const formattedTextForSharing = useMemo(() => {
    const pName = activeProfile.personName || activeProfile.name;
    const cName = activeProfile.companyName || 'شرکت / کارگاه';

    let text = `📋 گزارش رسمی شیفت‌ها و جابجایی‌ها (${scopeTitle})\n`;
    text += `👤 نام پرسنل: ${pName}\n`;
    text += `🏢 محل خدمت: ${cName}\n`;
    text += `📅 بازه گزارش: ${scopeTitle}\n`;
    text += `🕒 تاریخ صدور: ${toPersianDigits(getTodayJalali().year)}/${toPersianDigits(getTodayJalali().month)}/${toPersianDigits(getTodayJalali().day)}\n\n`;

    text += `📊 خلاصه آمار:\n`;
    text += `• تعداد کل جابجایی‌ها: ${toPersianDigits(stats.totalSwaps)} مورد\n`;
    text += `• مرخصی‌های روزانه: ${toPersianDigits(stats.totalDailyLeaves)} روز\n`;
    text += `• مرخصی‌های ساعتی: ${toPersianDigits(stats.totalHourlyLeaveHours)} ساعت\n`;
    text += `• اضافه کاری ثبت شده: ${toPersianDigits(stats.totalOvertimeHours)} ساعت\n`;
    text += `• پاس ساعتی / موظف: ${toPersianDigits(stats.totalHourlyWorkHours)} ساعت\n\n`;

    text += `📝 ریز رویدادها:\n`;
    if (filteredOverrides.length === 0) {
      text += `هیچ موردی در این بازه زمانی ثبت نشده است.\n`;
    } else {
      filteredOverrides.forEach((item, index) => {
        const wIdx = getWeekdayIndex({ year: item.jalaliYear, month: item.jalaliMonth, day: item.jalaliDay });
        const wName = WEEKDAY_NAMES_FA[wIdx];
        const dateStr = `${wName} ${toPersianDigits(item.jalaliDay)} ${MONTH_NAMES_FA[item.jalaliMonth - 1]} ${toPersianDigits(item.jalaliYear)}`;

        text += `${toPersianDigits(index + 1)}. ${dateStr}\n`;
        if (item.type === 'swap') {
          const dir =
            item.swapDirection === 'give_and_take'
              ? 'تبادل متقابل'
              : item.swapDirection === 'take_shift'
              ? 'من بجای همکار رفتم'
              : 'همکار بجای من آمد';
          text += `   🔄 جابجایی: ${resolveSwapPersonName(item, allProfiles)} (${dir})\n`;
          if (item.shiftTitle) text += `   شیفت: ${item.shiftTitle}\n`;
        } else if (item.type === 'leave') {
          const lType =
            item.leaveType === 'sick'
              ? 'استعلاجی'
              : item.leaveType === 'hourly'
              ? `ساعتی (${toPersianDigits(item.hourlyLeaveHours || 0)} س)`
              : item.leaveType === 'unpaid'
              ? 'بدون حقوق'
              : 'استحقاقی';
          text += `   ✈️ مرخصی: ${lType}\n`;
        } else if (item.type === 'overtime') {
          text += `   ⚡ اضافه‌کاری: ${toPersianDigits(item.overtimeHours || 0)} ساعت\n`;
        } else if (item.type === 'mission') {
          const mInfo = item.missionType === 'hourly' ? `ساعتی (${toPersianDigits(item.missionHours || 0)} س)` : 'روزانه تمام‌وقت';
          const dest = item.missionDestination ? ` - مقصد: ${item.missionDestination}` : '';
          const ord = item.missionOrderNumber ? ` (حکم: ${item.missionOrderNumber})` : '';
          text += `   🏢 مأموریت کاری: ${mInfo}${dest}${ord}\n`;
        } else if (item.type === 'hourly_work') {
          text += `   💼 پاس ساعتی: ${toPersianDigits(item.neutralWorkHours || 0)} ساعت\n`;
        }

        if (item.noteText) {
          text += `   توضیحات: ${item.noteText}\n`;
        }
      });
    }

    text += `\n⚡ نرم‌افزار نوبت‌کاری شیفت‌یار`;
    return text;
  }, [activeProfile, scopeTitle, stats, filteredOverrides]);

  // Export as High-Quality PDF / Official Document
  const handleExportPDF = async () => {
    if (!reportContainerRef.current) return;
    setIsExportingPdf(true);
    showToast('در حال آماده‌سازی و دانلود فایل PDF گزارش...');

    try {
      const element = reportContainerRef.current;
      const safePerson = (activeProfile.personName || 'پرسنل').replace(/[/\\?%*:|"<>]/g, '_');
      const filename = `گزارش_رسمی_${safePerson}_${reportScope === 'month' ? `${selectedYear}_${selectedMonth}` : selectedYear}.pdf`;

      const result = await exportElementToPdf(element, {
        filename,
        orientation: 'portrait',
        format: 'a4',
        scale: 2,
      });

      if (result.success) {
        showToast('فایل PDF گزارش رسمی با موفقیت دانلود شد.');
      } else {
        window.print();
      }
    } catch (err) {
      console.error('PDF export error:', err);
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleShare = async () => {
    const safePerson = (activeProfile.personName || 'پرسنل').replace(/[/\\?%*:|"<>]/g, '_');
    const filename = `گزارش_جابجایی_${safePerson}_${selectedYear}.png`;

    if (reportContainerRef.current) {
      try {
        const canvas = await html2canvas(reportContainerRef.current, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
        });
        canvas.toBlob(async (blob) => {
          if (blob) {
            const res = await shareOrDownloadFile({
              title: `گزارش جابجایی و مرخصی‌های ${activeProfile.personName}`,
              text: formattedTextForSharing,
              filename,
              imageBlob: blob,
            });
            if (res.method === 'native_share') {
              showToast('گزارش با موفقیت به اشتراک گذاشته شد.');
            } else {
              showToast('تصویر گزارش ذخیره شد.');
            }
          }
        });
        return;
      } catch (e) {}
    }

    const result = await shareOrDownloadFile({
      title: `گزارش جابجایی و مرخصی‌های ${activeProfile.personName}`,
      text: formattedTextForSharing,
    });

    if (result.method === 'native_share') {
      showToast('گزارش با موفقیت به اشتراک گذاشته شد.');
    } else {
      showToast('متن گزارش در حافظه کپی شد.');
    }
  };

  const handleCopyText = () => {
    try {
      navigator.clipboard.writeText(formattedTextForSharing);
      setCopied(true);
      showToast('متن کامل گزارش در حافظه کپی شد.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('امکان دسترسی به حافظه موقت وجود ندارد.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Messenger links
  const openEitaa = () => {
    handleCopyText();
    window.open(`https://eitaa.com/share/url?text=${encodeURIComponent(formattedTextForSharing)}`, '_blank');
  };

  const openWhatsApp = () => {
    handleCopyText();
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(formattedTextForSharing)}`, '_blank');
  };

  const openBale = () => {
    handleCopyText();
    window.open(`https://ble.ir/share/url?text=${encodeURIComponent(formattedTextForSharing)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-right">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-900 text-white flex items-center justify-center font-bold shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                گزارش رسمی سوابق جابجایی، مرخصی و اضافه‌کاری
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {activeProfile.personName} — {scopeTitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs flex-1">
          {/* Toast message */}
          {toastMsg && (
            <div className="p-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold text-center animate-in fade-in shadow-md">
              {toastMsg}
            </div>
          )}

          {/* Scope and Filter Switchers */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Monthly vs Yearly Scope Tab */}
              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => setReportScope('month')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition text-xs cursor-pointer ${
                    reportScope === 'month'
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  گزارش ماهانه
                </button>
                <button
                  onClick={() => setReportScope('year')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition text-xs cursor-pointer ${
                    reportScope === 'year'
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  گزارش سالانه
                </button>
              </div>

              {/* Month Selector (if month scope) */}
              {reportScope === 'month' && (
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-slate-100 text-xs cursor-pointer"
                >
                  {MONTH_NAMES_FA.map((name, i) => (
                    <option key={i + 1} value={i + 1}>
                      {name}
                    </option>
                  ))}
                </select>
              )}

              {/* Year Selector (1401 to 1420) */}
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold font-mono text-slate-800 dark:text-slate-100 text-xs cursor-pointer"
              >
                {SUPPORTED_JALALI_YEARS.map((y) => (
                  <option key={y} value={y}>
                    سال {toPersianDigits(y)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-[11px]">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as any)}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 cursor-pointer text-xs"
              >
                <option value="all">همه رویدادها</option>
                <option value="swap">فقط جابجایی‌ها</option>
                <option value="leave">فقط مرخصی‌ها</option>
                <option value="mission">فقط مأموریت‌های کاری</option>
                <option value="overtime">فقط اضافه‌کاری</option>
                <option value="hourly_work">فقط پاس/موظف ساعتی</option>
              </select>
            </div>
          </div>

          {/* Printable & Exportable Visual Report Container */}
          <div
            ref={reportContainerRef}
            className="p-5 sm:p-7 rounded-3xl bg-white text-slate-900 border border-slate-200 shadow-sm space-y-5"
            style={{ direction: 'rtl' }}
          >
            {/* Report Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-800 pb-4">
              <div className="space-y-1">
                <h4 className="text-base font-black text-slate-900">
                  گزارش رسمی نوبت‌کاری، جابجایی، مرخصی و مأموریت
                </h4>
                <div className="flex items-center gap-3 text-xs text-slate-600 font-bold">
                  <span>نام پرسنل: <strong>{activeProfile.personName || activeProfile.name}</strong></span>
                  <span>•</span>
                  <span>کارگاه / شرکت: <strong>{activeProfile.companyName || 'مشخص نشده'}</strong></span>
                </div>
              </div>
              <div className="text-left font-mono text-[11px] text-slate-500 space-y-0.5">
                <div>دوره: <strong>{scopeTitle}</strong></div>
                <div>تاریخ صدور: {toPersianDigits(getTodayJalali().year)}/{toPersianDigits(getTodayJalali().month)}/{toPersianDigits(getTodayJalali().day)}</div>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                <span className="text-[10px] text-amber-800 block font-bold">تعداد کل جابجایی‌ها</span>
                <span className="text-sm font-black text-amber-950 font-mono">
                  {toPersianDigits(stats.totalSwaps)} مورد
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-pink-50 border border-pink-200">
                <span className="text-[10px] text-pink-800 block font-bold">مرخصی استحقاقی</span>
                <span className="text-sm font-black text-pink-950 font-mono">
                  {toPersianDigits(stats.totalDailyLeaves)} روز
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                <span className="text-[10px] text-rose-800 block font-bold">مأموریت‌های کاری</span>
                <span className="text-sm font-black text-rose-950 font-mono">
                  {toPersianDigits(stats.totalDailyMissions)} روز
                  {stats.totalHourlyMissionHours > 0 && ` + ${toPersianDigits(stats.totalHourlyMissionHours)}س`}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-orange-50 border border-orange-200">
                <span className="text-[10px] text-orange-800 block font-bold">ساعت اضافه کار</span>
                <span className="text-sm font-black text-orange-950 font-mono">
                  {toPersianDigits(stats.totalOvertimeHours)} ساعت
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                <span className="text-[10px] text-sky-800 block font-bold">پاس / کارکرد ساعتی</span>
                <span className="text-sm font-black text-sky-950 font-mono">
                  {toPersianDigits(stats.totalHourlyWorkHours)} ساعت
                </span>
              </div>
            </div>

            {/* Detailed Table */}
            <div className="space-y-2">
              <span className="text-xs font-black text-slate-800 block">
                ریز سوابق و وقایع ثبت‌شده:
              </span>

              {filteredOverrides.length > 0 ? (
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                      <tr>
                        <th className="p-2.5">ردیف</th>
                        <th className="p-2.5">تاریخ رویداد</th>
                        <th className="p-2.5">نوع رویداد</th>
                        <th className="p-2.5">طرف جابجایی / مشخصات</th>
                        <th className="p-2.5">ساعت / وضعیت</th>
                        <th className="p-2.5">توضیحات و احکام</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOverrides.map((item, idx) => {
                        const wIdx = getWeekdayIndex({ year: item.jalaliYear, month: item.jalaliMonth, day: item.jalaliDay });
                        const wName = WEEKDAY_NAMES_FA[wIdx];
                        return (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-mono font-bold text-slate-400">
                              {toPersianDigits(idx + 1)}
                            </td>
                            <td className="p-2.5 font-bold">
                              {wName} {toPersianDigits(item.jalaliDay)} {MONTH_NAMES_FA[item.jalaliMonth - 1]} {toPersianDigits(item.jalaliYear)}
                            </td>
                            <td className="p-2.5">
                              {item.type === 'swap' && <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">جابجایی شیفت</span>}
                              {item.type === 'leave' && <span className="px-2 py-0.5 rounded bg-pink-100 text-pink-900 font-bold text-[10px]">مرخصی</span>}
                              {item.type === 'mission' && <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-900 font-bold text-[10px]">مأموریت کاری</span>}
                              {item.type === 'overtime' && <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-900 font-bold text-[10px]">اضافه‌کاری</span>}
                              {item.type === 'hourly_work' && <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-bold text-[10px]">پاس ساعتی</span>}
                              {item.type === 'note' && <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">یادداشت</span>}
                            </td>
                            <td className="p-2.5">
                              {item.type === 'swap' && (
                                <span className="font-bold text-slate-800">
                                  {resolveSwapPersonName(item, allProfiles)} ({item.swapDirection === 'take_shift' ? 'من بجای همکار' : item.swapDirection === 'give_shift' ? 'همکار بجای من' : 'متقابل'})
                                </span>
                              )}
                              {item.type === 'leave' && (
                                <span>{item.leaveType === 'sick' ? 'استعلاجی' : item.leaveType === 'hourly' ? `ساعتی (${toPersianDigits(item.hourlyLeaveHours || 0)} س)` : 'استحقاقی'}</span>
                              )}
                              {item.type === 'mission' && (
                                <div>
                                  <span className="font-bold text-rose-900">
                                    {item.missionType === 'hourly' ? `مأموریت ساعتی (${toPersianDigits(item.missionHours || 0)} س)` : 'مأموریت روزانه کامل'}
                                  </span>
                                  {item.missionDestination && (
                                    <span className="text-[11px] text-slate-600 block">مقصد: {item.missionDestination}</span>
                                  )}
                                </div>
                              )}
                              {item.type === 'overtime' && (
                                <span>{toPersianDigits(item.overtimeHours || 0)} ساعت اضافه کار</span>
                              )}
                              {item.type === 'hourly_work' && (
                                <span>{toPersianDigits(item.neutralWorkHours || 0)} ساعت ({item.hourlyWorkReason || 'کارگاه/اداری'})</span>
                              )}
                            </td>
                            <td className="p-2.5 font-mono text-[11px] text-slate-600">
                              {item.type === 'mission' ? (
                                <span className="text-slate-700">
                                  {item.hasMissionAllowance ? 'دارای حق مأموریت' : 'بدون حق مأموریت'}
                                  {item.missionOrderNumber && ` • حکم: ${item.missionOrderNumber}`}
                                </span>
                              ) : item.startTime && item.endTime ? (
                                `${item.startTime} تا ${item.endTime}`
                              ) : (
                                item.shiftTitle || '—'
                              )}
                            </td>
                            <td className="p-2.5 text-slate-500 text-[11px]">
                              {item.noteText || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-2xl">
                  هیچ موردی در این بازه زمانی ({scopeTitle}) ثبت نشده است.
                </div>
              )}
            </div>

            {/* Footer stamp */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-[10px] text-slate-400 font-bold">
              <span>سامانه هوشمند تقویم و نوبت‌کاری شیفت‌یار</span>
              <span>تایید سرپرست / کارگزینی: ....................</span>
            </div>
          </div>

          {/* Messenger direct sharing */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block">
              ارسال مستقیم گزارش به پیام‌رسان‌ها:
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={openEitaa}
                className="py-2.5 px-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <span>ایتا (Eitaa)</span>
              </button>
              <button
                type="button"
                onClick={openBale}
                className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <span>بله (Bale)</span>
              </button>
              <button
                type="button"
                onClick={openWhatsApp}
                className="py-2.5 px-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <span>واتساپ</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleExportPDF}
              disabled={isExportingPdf}
              className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-black text-xs rounded-2xl shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              <span>خروجی PDF و سند رسمی</span>
            </button>

            <button
              onClick={handleShare}
              className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl shadow-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Share2 className="w-4 h-4" />
              <span>اشتراک‌گذاری سند</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyText}
              className="px-3 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-2xl transition flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'کپی شد' : 'کپی متن'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="p-2.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-2xl transition cursor-pointer"
              title="چاپ و پرینت مستقیم"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
