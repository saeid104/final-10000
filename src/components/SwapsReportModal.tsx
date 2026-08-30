import React, { useState, useMemo } from 'react';
import {
  X,
  Download,
  Share2,
  Copy,
  Printer,
  FileText,
  Calendar,
  Check,
  Send,
  Building2,
  Users,
  Filter,
  Clock,
  Briefcase,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  MONTH_NAMES_FA,
  toPersianDigits,
  getTodayJalali,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
} from '../utils/jalali';
import { downloadTextFile, shareOrDownloadFile } from '../utils/fileDownloader';

interface SwapsReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
  currentYear: number;
  currentMonth: number;
}

export const SwapsReportModal: React.FC<SwapsReportModalProps> = ({
  isOpen,
  onClose,
  activeProfile,
  dayOverrides,
  currentYear,
  currentMonth,
}) => {
  const [reportScope, setReportScope] = useState<'month' | 'year'>('month');
  const [filterType, setFilterType] = useState<'all' | 'swap' | 'leave' | 'overtime' | 'hourly_work'>('all');
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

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
        return o.jalaliYear === currentYear && o.jalaliMonth === currentMonth;
      }
      return o.jalaliYear === currentYear;
    });
  }, [dayOverrides, activeProfile.id, reportScope, currentYear, currentMonth]);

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

    const totalOvertimeHours = overtimes.reduce((acc, curr) => acc + (curr.overtimeHours || 0), 0);
    const totalHourlyWorkHours = hourlyWorks.reduce((acc, curr) => acc + (curr.neutralWorkHours || 0), 0);
    const totalHourlyLeaveHours = leaves
      .filter((l) => l.leaveType === 'hourly')
      .reduce((acc, curr) => acc + (curr.hourlyLeaveHours || 0), 0);
    const totalDailyLeaves = leaves.filter((l) => l.leaveType !== 'hourly').length;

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
    };
  }, [profileOverrides]);

  const scopeTitle =
    reportScope === 'month'
      ? `${MONTH_NAMES_FA[currentMonth - 1]} ${toPersianDigits(currentYear)}`
      : `کل سال ${toPersianDigits(currentYear)}`;

  // Generate plain text report content
  const generatedTextReport = useMemo(() => {
    const pName = activeProfile.personName || activeProfile.name;
    const cName = activeProfile.companyName || 'شرکت / کارگاه';

    let text = `========================================\n`;
    text += `📋 گزارش رسمی جابجایی‌ها و مرخصی‌ها\n`;
    text += `👤 نام پرسنل: ${pName}\n`;
    text += `🏢 محل خدمت: ${cName}\n`;
    text += `📅 بازه گزارش: ${scopeTitle}\n`;
    text += `🕒 تاریخ صدور: ${toPersianDigits(getTodayJalali().year)}/${toPersianDigits(getTodayJalali().month)}/${toPersianDigits(getTodayJalali().day)}\n`;
    text += `========================================\n\n`;

    text += `📊 خلاصه آمار و ارقام:\n`;
    text += `• تعداد کل جابجایی‌های شیفت: ${toPersianDigits(stats.totalSwaps)} مورد\n`;
    text += `• مرخصی‌های روزانه: ${toPersianDigits(stats.totalDailyLeaves)} روز\n`;
    text += `• مرخصی‌های ساعتی: ${toPersianDigits(stats.totalHourlyLeaveHours)} ساعت\n`;
    text += `• مجموع اضافه کاری ثبت شده: ${toPersianDigits(stats.totalOvertimeHours)} ساعت\n`;
    text += `• پاس ساعتی / ماموریت قانون کار: ${toPersianDigits(stats.totalHourlyWorkHours)} ساعت\n`;
    text += `----------------------------------------\n\n`;

    text += `📝 ریز رویدادها و سوابق:\n`;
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
              ? 'تبادل متقابل دوطرفه'
              : item.swapDirection === 'take_shift'
              ? 'من بجای همکار رفتم'
              : 'همکار بجای من آمد';
          text += `   🔄 جابجایی با: ${item.swapPerson || 'همکار'} (${dir})\n`;
          if (item.shiftTitle) text += `   شیفت: ${item.shiftTitle}\n`;
        } else if (item.type === 'leave') {
          const lType =
            item.leaveType === 'sick'
              ? 'استعلاجی'
              : item.leaveType === 'hourly'
              ? `ساعتی (${toPersianDigits(item.hourlyLeaveHours || 0)} ساعت)`
              : item.leaveType === 'unpaid'
              ? 'بدون حقوق'
              : 'استحقاقی روزانه';
          text += `   ✈️ مرخصی: ${lType}\n`;
        } else if (item.type === 'overtime') {
          text += `   ⚡ اضافه‌کاری: ${toPersianDigits(item.overtimeHours || 0)} ساعت\n`;
        } else if (item.type === 'hourly_work') {
          text += `   💼 پاس ساعتی / موظف: ${toPersianDigits(item.neutralWorkHours || 0)} ساعت (${item.hourlyWorkReason || 'ماموریت/پاس'})\n`;
        } else {
          text += `   📝 یادداشت کاری\n`;
        }

        if (item.noteText) {
          text += `   توضیحات: ${item.noteText}\n`;
        }
        text += `\n`;
      });
    }

    text += `========================================\n`;
    text += `⚡ تهیه شده توسط نرم‌افزار هوشمند نوبت‌کاری شیفت‌یار\n`;
    return text;
  }, [activeProfile, scopeTitle, stats, filteredOverrides]);

  const handleDownloadTxt = () => {
    const safePerson = (activeProfile.personName || 'پرسنل').replace(/[/\\?%*:|"<>]/g, '_');
    const filename = `گزارش_جابجایی_مرخصی_${safePerson}_${currentYear}_${currentMonth}.txt`;
    const success = downloadTextFile(generatedTextReport, filename);
    if (success) {
      showToast('فایل متنی گزارش با موفقیت دانلود و در گوشی شما ذخیره شد.');
    } else {
      showToast('خطا در دانلود خودکار، متن کپی شد.');
      handleCopyText();
    }
  };

  const handleShare = async () => {
    const safePerson = (activeProfile.personName || 'پرسنل').replace(/[/\\?%*:|"<>]/g, '_');
    const filename = `گزارش_جابجایی_${safePerson}_${currentYear}.txt`;
    const result = await shareOrDownloadFile({
      title: `گزارش جابجایی و مرخصی‌های ${activeProfile.personName}`,
      text: generatedTextReport,
      filename,
      fileContent: generatedTextReport,
    });

    if (result.method === 'native_share') {
      showToast('گزارش با موفقیت به اشتراک گذاشته شد.');
    } else if (result.method === 'download') {
      showToast('فایل گزارش در گوشی ذخیره شد.');
    } else {
      showToast('متن گزارش در کلیپ‌بورد کپی شد.');
    }
  };

  const handleCopyText = () => {
    try {
      navigator.clipboard.writeText(generatedTextReport);
      setCopied(true);
      showToast('متن کامل گزارش در حافظه کپی شد.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('امکان دسترسی به کلیپ‌بورد وجود ندارد.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Messenger links
  const openEitaa = () => {
    handleCopyText();
    window.open(`https://eitaa.com/share/url?text=${encodeURIComponent(generatedTextReport)}`, '_blank');
  };

  const openWhatsApp = () => {
    handleCopyText();
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(generatedTextReport)}`, '_blank');
  };

  const openBale = () => {
    handleCopyText();
    window.open(`https://ble.ir/share/url?text=${encodeURIComponent(generatedTextReport)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-right">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                خروجی و گزارش رسمی جابجایی‌ها و مرخصی‌ها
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
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setReportScope('month')}
                className={`px-3 py-1.5 rounded-xl font-bold transition text-xs cursor-pointer ${
                  reportScope === 'month'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                ماه فعلی ({MONTH_NAMES_FA[currentMonth - 1]})
              </button>
              <button
                onClick={() => setReportScope('year')}
                className={`px-3 py-1.5 rounded-xl font-bold transition text-xs cursor-pointer ${
                  reportScope === 'year'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                کل سال ({toPersianDigits(currentYear)})
              </button>
            </div>

            <div className="flex items-center gap-1 text-[11px]">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as any)}
                className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200"
              >
                <option value="all">همه رویدادها</option>
                <option value="swap">فقط جابجایی‌ها</option>
                <option value="leave">فقط مرخصی‌ها</option>
                <option value="overtime">فقط اضافه‌کاری</option>
                <option value="hourly_work">فقط پاس/موظف ساعتی</option>
              </select>
            </div>
          </div>

          {/* Stats Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
              <span className="text-[10px] text-amber-700 dark:text-amber-400 block font-bold">جابجایی شیفت</span>
              <span className="text-sm font-black text-amber-900 dark:text-amber-200 font-mono">
                {toPersianDigits(stats.totalSwaps)} مورد
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900/50">
              <span className="text-[10px] text-pink-700 dark:text-pink-400 block font-bold">مرخصی استحقاقی</span>
              <span className="text-sm font-black text-pink-900 dark:text-pink-200 font-mono">
                {toPersianDigits(stats.totalDailyLeaves)} روز
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50">
              <span className="text-[10px] text-orange-700 dark:text-orange-400 block font-bold">ساعت اضافه کار</span>
              <span className="text-sm font-black text-orange-900 dark:text-orange-200 font-mono">
                {toPersianDigits(stats.totalOvertimeHours)} ساعت
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50">
              <span className="text-[10px] text-sky-700 dark:text-sky-400 block font-bold">پاس / موظف ساعتی</span>
              <span className="text-sm font-black text-sky-900 dark:text-sky-200 font-mono">
                {toPersianDigits(stats.totalHourlyWorkHours)} ساعت
              </span>
            </div>
          </div>

          {/* Formatted Text Preview Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                پیش‌نمایش متن گزارش رسمی (آماده ذخیره و ارسال):
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {toPersianDigits(filteredOverrides.length)} سطر
              </span>
            </div>
            <pre className="p-3.5 rounded-2xl bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-56 select-all border border-slate-800 whitespace-pre-wrap">
              {generatedTextReport}
            </pre>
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
                className="py-2 px-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <span>ایتا (Eitaa)</span>
              </button>
              <button
                type="button"
                onClick={openBale}
                className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <span>بله (Bale)</span>
              </button>
              <button
                type="button"
                onClick={openWhatsApp}
                className="py-2 px-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <span>واتساپ</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleDownloadTxt}
              className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-black text-xs rounded-2xl shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>📥 دانلود فایل (.txt) در گوشی</span>
            </button>

            <button
              onClick={handleShare}
              className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl shadow-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Share2 className="w-4 h-4" />
              <span>📱 اشتراک‌گذاری عمومی (Share)</span>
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
              title="پرینت"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
