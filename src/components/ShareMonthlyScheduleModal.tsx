import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Share2,
  Download,
  Image as ImageIcon,
  Check,
  X,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Building2,
  User,
  Copy,
  ExternalLink,
  MessageCircle,
  Send,
  Smartphone,
  Eye,
  Info,
  Layers,
} from 'lucide-react';
import { ShiftProfile, DayOverride, Shift } from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  jalaliToGregorian,
  toPersianDigits,
} from '../utils/jalali';
import { resolveShiftForDate, calculateProfileMonthStats } from '../utils/patternEngine';
import { getHolidayForDay } from '../utils/holidays';
import { generateScheduleDirectCanvas } from '../utils/scheduleCanvasRenderer';
import { useModalBackButton } from '../utils/backButtonManager';
import { downloadIcsFile } from '../utils/icsExport';

interface ShareMonthlyScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ShiftProfile[];
  activeProfileId: string;
  dayOverrides: DayOverride[];
  shifts?: Shift[];
  initialYear?: number;
  initialMonth?: number;
}

export const ShareMonthlyScheduleModal: React.FC<ShareMonthlyScheduleModalProps> = ({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  dayOverrides,
  shifts = [],
}) => {
  useModalBackButton(isOpen, onClose);

  if (!isOpen) return null;

  const today = getTodayJalali();
  const [selectedYear, setSelectedYear] = useState<number>(today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);
  const [profileId, setProfileId] = useState<string>(activeProfileId);
  const [selectedTheme, setSelectedTheme] = useState<'navy' | 'emerald' | 'dark'>('navy');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [posterImageUrl, setPosterImageUrl] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'warn' } | null>(null);
  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [showFullscreenImage, setShowFullscreenImage] = useState<boolean>(false);

  const currentProfile = profiles.find((p) => p.id === profileId) || profiles[0];
  const monthName = MONTH_NAMES_FA[selectedMonth - 1];

  // Calculate monthly stats for text sharing and preview
  const stats = useMemo(() => {
    return calculateProfileMonthStats(currentProfile, selectedYear, selectedMonth, dayOverrides);
  }, [currentProfile, selectedYear, selectedMonth, dayOverrides]);

  // Generate share text for messengers (Eitaa, WhatsApp, Telegram, etc.)
  const shareText = useMemo(() => {
    const pName = currentProfile.personName || currentProfile.name;
    const cName = currentProfile.companyName ? ` (${currentProfile.companyName})` : '';
    return `📅 برنامه شیفت کاری ماه ${monthName} ${toPersianDigits(selectedYear)}
👤 همکار: ${pName}${cName}
━━━━━━━━━━━━━━━
☀️ روزکار: ${toPersianDigits(stats.dayShiftsCount)} نوبت
🌙 شب‌کار: ${toPersianDigits(stats.nightShiftsCount)} نوبت
🌅 عصرکار: ${toPersianDigits(stats.eveningShiftsCount)} نوبت
🏖️ استراحت / آف: ${toPersianDigits(stats.totalOffDays)} روز
⏱️ مجموع کارکرد: ${toPersianDigits(stats.totalHours)} ساعت
━━━━━━━━━━━━━━━
⚡ تولید شده توسط اپلیکیشن هوشمند شیفت‌یار`;
  }, [currentProfile, monthName, selectedYear, stats]);

  // Generate canvas poster image whenever profile, month, year, or theme changes
  useEffect(() => {
    if (!isOpen || !currentProfile) return;
    try {
      setIsGenerating(true);
      const canvas = generateScheduleDirectCanvas(
        currentProfile,
        selectedYear,
        selectedMonth,
        dayOverrides,
        { theme: selectedTheme }
      );
      const dataUrl = canvas.toDataURL('image/png', 0.95);
      setPosterImageUrl(dataUrl);
    } catch (err) {
      console.error('Error rendering schedule canvas poster:', err);
    } finally {
      setIsGenerating(false);
    }
  }, [isOpen, currentProfile, selectedYear, selectedMonth, dayOverrides, selectedTheme]);

  const showNotification = (text: string, type: 'success' | 'info' | 'warn' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  // Robust download handler with multi-fallback for all mobile and desktop browsers
  const handleDownloadImage = () => {
    if (!posterImageUrl) {
      showNotification('در حال آماده‌سازی تصویر، لطفاً چند لحظه صبر کنید...', 'info');
      return;
    }

    const safePerson = (currentProfile.personName || 'شیفت').replace(/[/\\?%*:|"<>]/g, '_');
    const fileName = `پوستر_شیفت_${safePerson}_${monthName}_${selectedYear}.png`;

    try {
      // 1. Direct Anchor Download
      const link = document.createElement('a');
      link.download = fileName;
      link.href = posterImageUrl;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        if (document.body.contains(link)) {
          document.body.removeChild(link);
        }
      }, 1000);

      showNotification('فایل تصویر پوستر با موفقیت دریافت و در دستگاه ذخیره شد.', 'success');
    } catch (err) {
      console.warn('Standard download link triggered fallback:', err);
      // Fallback: open data url or show popup
      setShowFullscreenImage(true);
      showNotification('برای ذخیره در گالری گوشی، دست خود را روی تصویر نگه دارید.', 'info');
    }
  };

  // Native Web Share API
  const handleNativeShare = async () => {
    if (!posterImageUrl) return;

    try {
      const res = await fetch(posterImageUrl);
      const blob = await res.blob();
      const fileName = `shiftyar_${selectedYear}_${selectedMonth}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `برنامه شیفت کاری ${monthName} ${toPersianDigits(selectedYear)}`,
          text: shareText,
        });
        showNotification('تصویر پوستر با موفقیت به اشتراک گذاشته شد.', 'success');
      } else if (navigator.share) {
        // Fallback to text sharing
        await navigator.share({
          title: `برنامه شیفت کاری ${monthName} ${toPersianDigits(selectedYear)}`,
          text: shareText,
        });
        handleDownloadImage();
      } else {
        // Not supported on this browser/iframe: download image and copy text
        handleDownloadImage();
        handleCopyText();
        showNotification('متن خلاصه کپی شد و فایل تصویر دانلود گردید.', 'info');
      }
    } catch (shareErr: any) {
      if (shareErr.name !== 'AbortError') {
        console.log('Share dismissed or blocked:', shareErr);
        handleDownloadImage();
        handleCopyText();
      }
    }
  };

  // 1-Click Copy Text Handler
  const handleCopyText = () => {
    try {
      navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      showNotification('متن خلاصه برنامه شیفت در حافظه (Clipboard) کپی شد.', 'success');
      setTimeout(() => setCopiedText(false), 3000);
    } catch {
      // Fallback copy
      const textArea = document.createElement('textarea');
      textArea.value = shareText;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopiedText(true);
      showNotification('متن خلاصه برنامه شیفت کپی شد.', 'success');
      setTimeout(() => setCopiedText(false), 3000);
    }
  };

  // Direct Messenger Handlers with auto-download and open link
  const handleShareToEitaa = () => {
    handleCopyText();
    handleDownloadImage();
    const eitaaUrl = `https://eitaa.com/share/url?text=${encodeURIComponent(shareText)}`;
    window.open(eitaaUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareToWhatsApp = () => {
    handleCopyText();
    handleDownloadImage();
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareToBale = () => {
    handleCopyText();
    handleDownloadImage();
    const baleUrl = `https://ble.ir/share/url?text=${encodeURIComponent(shareText)}`;
    window.open(baleUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareToRubika = () => {
    handleCopyText();
    handleDownloadImage();
    window.open('https://rubika.ir', '_blank', 'noopener,noreferrer');
  };

  const handleShareToTelegram = () => {
    handleCopyText();
    handleDownloadImage();
    const tgUrl = `https://t.me/share/url?text=${encodeURIComponent(shareText)}`;
    window.open(tgUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadIcs = () => {
    try {
      const ok = downloadIcsFile(currentProfile, selectedYear, dayOverrides, shifts);
      if (ok) {
        showNotification(
          `تقویم (.ics) سال ${toPersianDigits(selectedYear)} با موفقیت دانلود شد. برای همگام‌سازی در Google Calendar یا آیفون آن را باز کنید.`,
          'success'
        );
      } else {
        showNotification('خطا در دریافت فایل تقویم', 'warn');
      }
    } catch (e) {
      console.error('ICS download error:', e);
      showNotification('خطا در دریافت تقویم', 'warn');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 text-white rounded-3xl border border-slate-800 shadow-2xl overflow-hidden text-right my-auto max-h-[94vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
              <ImageIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <span>خروجی پوستر تصویر تقویم ماهانه</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-700 text-emerald-300">
                  کیفیت بالا HD
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                جهت ذخیره در گالری گوشی و ارسال به ایتا، واتساپ، بله، روبیکا یا تلگرام
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast Alert Banner */}
        {toastMessage && (
          <div
            className={`px-4 py-2.5 text-xs font-bold flex items-center gap-2 border-b animate-in fade-in ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-800 text-emerald-200'
                : toastMessage.type === 'warn'
                ? 'bg-amber-950/90 border-amber-800 text-amber-200'
                : 'bg-blue-950/90 border-blue-800 text-sky-200'
            }`}
          >
            <Check className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* Controls Bar: Profile, Month & Theme */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
            {/* 1. Profile Picker */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                انتخاب همکار / پروفایل:
              </label>
              <select
                value={profileId}
                onChange={(e) => setProfileId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.personName || p.name} {p.companyName ? `(${p.companyName})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Month Switcher */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                ماه و سال تقویم:
              </label>
              <div className="flex items-center justify-between bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5">
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1 hover:bg-slate-700 rounded-lg transition text-slate-300 hover:text-white cursor-pointer"
                  title="ماه بعد"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-black text-white">
                  {monthName} {toPersianDigits(selectedYear)}
                </span>
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1 hover:bg-slate-700 rounded-lg transition text-slate-300 hover:text-white cursor-pointer"
                  title="ماه قبل"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 3. Theme Picker */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                تم رنگی پوستر:
              </label>
              <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setSelectedTheme('navy')}
                  className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                    selectedTheme === 'navy'
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  سرمه‌ای
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTheme('emerald')}
                  className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                    selectedTheme === 'emerald'
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  زمردی
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTheme('dark')}
                  className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                    selectedTheme === 'dark'
                      ? 'bg-slate-700 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  تیره
                </button>
              </div>
            </div>
          </div>

          {/* Poster Image Preview with Real <img> tag */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>پیش‌نمایش تصویر تولید شده:</span>
              </span>
              <button
                type="button"
                onClick={() => setShowFullscreenImage(true)}
                className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer font-bold"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>نمایش تصویر تمام‌صفحه / ذخیره در گالری</span>
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex justify-center items-center p-2 sm:p-4 group">
              {posterImageUrl ? (
                <div className="relative max-w-sm w-full shadow-2xl rounded-2xl overflow-hidden">
                  <img
                    src={posterImageUrl}
                    alt="پوستر تقویم شیفت"
                    className="w-full h-auto rounded-xl object-contain max-h-[360px] cursor-pointer hover:opacity-95 transition"
                    onClick={() => setShowFullscreenImage(true)}
                  />

                  {/* Mobile Direct Tap-and-Hold Tip */}
                  <div className="p-2 bg-slate-900/90 text-center border-t border-slate-800">
                    <p className="text-[10px] text-amber-300 font-bold flex items-center justify-center gap-1">
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      <span>در گوشی: انگشت خود را روی تصویر نگه دارید (Long Press) و ذخیره در گالری را بزنید.</span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs font-bold">در حال ساخت تصویر پوستر تقویم...</p>
                </div>
              )}
            </div>
          </div>

          {/* Social Messenger 1-Click Action Hub (Eitaa, WhatsApp, Bale, Rubika, Telegram) */}
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-200 flex items-center gap-2">
                <Send className="w-4 h-4 text-emerald-400" />
                <span>ارسال مستقیم پوستر و متن شیفت به پیام‌رسان‌ها:</span>
              </span>
              <span className="text-[10px] text-slate-400 font-normal">
                (همراه با کپی خودکار متن شیفت)
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {/* Eitaa */}
              <button
                type="button"
                onClick={handleShareToEitaa}
                className="p-2.5 rounded-xl bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/40 text-orange-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95 shadow-xs"
                title="ارسال به پیام‌رسان ایتا"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                <span>ایتا (Eitaa)</span>
              </button>

              {/* WhatsApp */}
              <button
                type="button"
                onClick={handleShareToWhatsApp}
                className="p-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95 shadow-xs"
                title="ارسال به واتساپ"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>واتساپ</span>
              </button>

              {/* Bale */}
              <button
                type="button"
                onClick={handleShareToBale}
                className="p-2.5 rounded-xl bg-teal-600/20 hover:bg-teal-600/30 border border-teal-500/40 text-teal-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95 shadow-xs"
                title="ارسال به پیام‌رسان بله"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                <span>بله (Bale)</span>
              </button>

              {/* Rubika */}
              <button
                type="button"
                onClick={handleShareToRubika}
                className="p-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95 shadow-xs"
                title="ارسال به روبیکا"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                <span>روبیکا</span>
              </button>

              {/* Telegram */}
              <button
                type="button"
                onClick={handleShareToTelegram}
                className="p-2.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95 shadow-xs col-span-2 sm:col-span-1"
                title="ارسال به تلگرام"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                <span>تلگرام</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Bottom Bar: Download, Copy Text, and Direct Share */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between flex-wrap gap-2">
          {/* Copy Text Button */}
          <button
            type="button"
            onClick={handleCopyText}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            <Copy className="w-4 h-4" />
            <span>{copiedText ? 'متن کپی شد ✓' : 'کپی متن خلاصه شیفت‌ها'}</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Calendar .ics Sync Button */}
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-950 hover:bg-sky-900 border border-sky-500/40 text-sky-200 text-xs font-black shadow-md transition cursor-pointer active:scale-95"
              title="همگام‌سازی و دانلود فایل تقویم گوگل و آیفون (.ics)"
            >
              <Smartphone className="w-4 h-4 text-sky-400" />
              <span>تقویم گوشی (.ics)</span>
            </button>

            {/* Direct PNG Download Button */}
            <button
              type="button"
              onClick={handleDownloadImage}
              disabled={isGenerating || !posterImageUrl}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-black shadow-md transition disabled:opacity-50 cursor-pointer active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>دانلود فایل تصویر (PNG)</span>
            </button>

            {/* Native Share */}
            <button
              type="button"
              onClick={handleNativeShare}
              disabled={isGenerating || !posterImageUrl}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black shadow-md transition disabled:opacity-50 cursor-pointer active:scale-95"
            >
              <Share2 className="w-4 h-4" />
              <span>اشتراک‌گذاری</span>
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Image Modal (For easy saving on mobile phones) */}
      {showFullscreenImage && posterImageUrl && (
        <div className="fixed inset-0 z-60 bg-black/95 flex flex-col items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-xl flex items-center justify-between text-white pb-3 border-b border-slate-800 mb-3">
            <div className="text-right">
              <h4 className="text-sm font-black">تصویر با کیفیت کامل پوستر تقویم</h4>
              <p className="text-[11px] text-amber-300">
                انگشت خود را روی تصویر نگه دارید (Long Press) و گزینه «Save Image» یا «ذخیره تصویر» را بزنید.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFullscreenImage(false)}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="max-h-[75vh] overflow-auto flex justify-center p-2">
            <img
              src={posterImageUrl}
              alt="پوستر تقویم شیفت"
              className="max-h-[72vh] w-auto rounded-2xl shadow-2xl object-contain"
            />
          </div>

          <div className="flex items-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleDownloadImage}
              className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-black rounded-xl flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <Download className="w-4 h-4" />
              <span>دانلود مستقیم فایل</span>
            </button>
            <button
              type="button"
              onClick={() => setShowFullscreenImage(false)}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
