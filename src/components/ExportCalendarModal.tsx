import React, { useRef, useState } from 'react';
import {
  X,
  Download,
  Share2,
  Image as ImageIcon,
  Check,
  Send,
  Copy,
  CalendarCheck,
  Smartphone,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
} from '../utils/jalali';
import { resolveShiftForDate, calculateProfileMonthStats } from '../utils/patternEngine';
import { getHolidayForDay } from '../utils/holidays';
import { downloadIcsFile } from '../utils/icsExport';
import { generateScheduleDirectCanvas } from '../utils/scheduleCanvasRenderer';
import { useModalBackButton } from '../utils/backButtonManager';

interface ExportCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  month: number;
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
}

export const ExportCalendarModal: React.FC<ExportCalendarModalProps> = ({
  isOpen,
  onClose,
  year,
  month,
  activeProfile,
  dayOverrides,
}) => {
  useModalBackButton(isOpen, onClose);

  const posterRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImgUrl, setGeneratedImgUrl] = useState<string | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<'navy' | 'emerald' | 'dark'>('navy');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const daysInMonth = getDaysInJalaliMonth(year, month);
  const firstDayWeekdayIndex = getWeekdayIndex({
    year,
    month,
    day: 1,
  });

  const monthName = MONTH_NAMES_FA[month - 1];
  const stats = calculateProfileMonthStats(activeProfile, year, month, dayOverrides);

  // Pre-generate image immediately on load or theme change
  React.useEffect(() => {
    try {
      const directCanvas = generateScheduleDirectCanvas(
        activeProfile,
        year,
        month,
        dayOverrides,
        { theme: selectedTheme }
      );
      const dataUrl = directCanvas.toDataURL('image/png', 0.95);
      setGeneratedImgUrl(dataUrl);
    } catch (e) {
      console.warn('Canvas pre-generation error:', e);
    }
  }, [activeProfile, year, month, dayOverrides, selectedTheme]);

  const handleCaptureImage = async (): Promise<string | null> => {
    setIsGenerating(true);
    try {
      const directCanvas = generateScheduleDirectCanvas(
        activeProfile,
        year,
        month,
        dayOverrides,
        { theme: selectedTheme }
      );
      const dataUrl = directCanvas.toDataURL('image/png', 0.95);
      setGeneratedImgUrl(dataUrl);
      setIsGenerating(false);
      return dataUrl;
    } catch (err) {
      console.error('Failed to generate poster', err);
      setIsGenerating(false);
      return null;
    }
  };

  const handleDownload = async () => {
    let url = generatedImgUrl;
    if (!url) {
      url = await handleCaptureImage();
    }
    if (!url) return;

    try {
      const link = document.createElement('a');
      link.download = `تقویم-شیفت-${monthName}-${year}-${activeProfile.name}.png`;
      link.href = url;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        if (document.body.contains(link)) {
          document.body.removeChild(link);
        }
      }, 1000);
    } catch (e) {
      console.warn('Download link error:', e);
    }
  };

  const handleNativeShare = async () => {
    let url = generatedImgUrl;
    if (!url) {
      url = await handleCaptureImage();
    }
    if (!url) return;

    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const file = new File([blob], `تقویم-شیفت-${monthName}-${year}.png`, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `تقویم شیفت کاری ${monthName} ${year}`,
          text: `تقویم شیفت کاری ${activeProfile.personName} (${activeProfile.name}) در ماه ${monthName} ${year}`,
        });
      } else if (navigator.share) {
        await navigator.share({
          title: `تقویم شیفت کاری ${monthName} ${year}`,
          text: shareText,
        });
        handleDownload();
      } else {
        handleDownload();
        copySummaryText();
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        handleDownload();
        copySummaryText();
      }
    }
  };

  const shareText = `📅 تقویم شیفت کاری ${monthName} ${year}\n👤 نام: ${activeProfile.personName} | الگوی: ${activeProfile.name}\n☀️ روزکار: ${toPersianDigits(stats.dayShiftsCount)} | 🌙 شب‌کار: ${toPersianDigits(stats.nightShiftsCount)} | 🌅 عصرکار: ${toPersianDigits(stats.eveningShiftsCount)} | 🏖️ استراحت/آف: ${toPersianDigits(stats.totalOffDays)} | ⏱️ مجموع کارکرد: ${toPersianDigits(stats.totalHours)} ساعت\n⚡ تهیه شده با اپلیکیشن شیفتیار`;

  const copySummaryText = () => {
    try {
      navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = shareText;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Messengers share handlers (Eitaa, Bale, Rubika, Telegram, WhatsApp)
  const openEitaa = () => {
    copySummaryText();
    handleDownload();
    window.open(`https://eitaa.com/share/url?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  const openBale = () => {
    copySummaryText();
    handleDownload();
    window.open(`https://ble.ir/share/url?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  const openRubika = () => {
    copySummaryText();
    handleDownload();
    window.open(`https://rubika.ir`, '_blank', 'noopener,noreferrer');
  };

  const openTelegram = () => {
    copySummaryText();
    handleDownload();
    window.open(`https://t.me/share/url?url=&text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  const openWhatsApp = () => {
    copySummaryText();
    handleDownload();
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 rounded-3xl shadow-2xl border border-slate-800 overflow-hidden text-right my-auto max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-400 text-slate-950 rounded-xl shadow-md">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                خروجی عکس باکیفیت تقویم ماهانه ({monthName} {toPersianDigits(year)})
              </h2>
              <p className="text-[11px] text-slate-400">
                پوستر گرافیکی شیک جهت ذخیره در گالری و ارسال در ایتا، بله، روبیکا، واتساپ یا تلگرام
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Poster Canvas Preview Area (Captured with html2canvas) */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="w-full flex justify-between items-center mb-2 text-xs text-slate-400 px-1">
                <span>پیش‌نمایش پوستر تقویم:</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px]">تم رنگی:</span>
                  <button
                    onClick={() => setSelectedTheme('navy')}
                    className={`w-4 h-4 rounded-full bg-blue-900 ${selectedTheme === 'navy' ? 'ring-2 ring-amber-400' : ''}`}
                    title="سرمه‌ای"
                  />
                  <button
                    onClick={() => setSelectedTheme('emerald')}
                    className={`w-4 h-4 rounded-full bg-emerald-800 ${selectedTheme === 'emerald' ? 'ring-2 ring-amber-400' : ''}`}
                    title="زمردی"
                  />
                  <button
                    onClick={() => setSelectedTheme('dark')}
                    className={`w-4 h-4 rounded-full bg-slate-800 ${selectedTheme === 'dark' ? 'ring-2 ring-amber-400' : ''}`}
                    title="تیره مدرن"
                  />
                </div>
              </div>

              {/* The Actual Poster Element */}
              <div
                ref={posterRef}
                className={`w-full rounded-3xl p-5 text-white shadow-2xl border border-white/10 ${
                  selectedTheme === 'navy'
                    ? 'bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950'
                    : selectedTheme === 'emerald'
                    ? 'bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950'
                    : 'bg-gradient-to-br from-slate-900 via-slate-950 to-neutral-900'
                }`}
                style={{ direction: 'rtl' }}
              >
                {/* Poster Top Bar */}
                <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-amber-400 text-slate-950 font-black flex items-center justify-center text-sm shadow-md">
                      ش
                    </div>
                    <div>
                      <h3 className="font-black text-sm text-white">
                        تقویم شیفت کاری {monthName} {toPersianDigits(year)}
                      </h3>
                      <span className="text-[10px] text-amber-300 font-bold">
                        {activeProfile.personName} • {activeProfile.companyName || activeProfile.name}
                      </span>
                    </div>
                  </div>

                  <div className="text-left text-[10px] text-slate-300">
                    <span className="bg-white/10 px-2 py-0.5 rounded-full font-bold">
                      {activeProfile.name}
                    </span>
                  </div>
                </div>

                {/* Week Days Header */}
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-1.5">
                  {WEEKDAY_SHORT_FA.map((dayName, idx) => (
                    <div key={idx} className={idx === 6 ? 'text-red-400' : ''}>
                      {dayName}
                    </div>
                  ))}
                </div>

                {/* Calendar Days Matrix */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {/* Empty cells before start day */}
                  {Array.from({ length: firstDayWeekdayIndex }).map((_, i) => (
                    <div key={`empty-${i}`} className="h-9 rounded-xl opacity-0" />
                  ))}

                  {/* Month Days */}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const dayNum = i + 1;
                    const resolved = resolveShiftForDate(
                      activeProfile,
                      { year, month, day: dayNum },
                      dayOverrides
                    );
                    const holiday = getHolidayForDay(month, dayNum, year);
                    const isFriday = (firstDayWeekdayIndex + i) % 7 === 6;

                    let bgClass = 'bg-white/5 border border-white/5';
                    let shiftName = resolved.displayTitle || '';
                    let shiftBadgeColor = 'bg-white/10 text-white';

                    if (resolved.isLeave) {
                      bgClass = 'bg-pink-500/20 border border-pink-500/40 text-pink-200';
                      shiftBadgeColor = 'bg-pink-600 text-white';
                      shiftName = 'مرخصی';
                    } else if (resolved.isSwap) {
                      bgClass = 'bg-yellow-500/20 border border-yellow-500/40 text-yellow-200';
                      shiftBadgeColor = 'bg-yellow-500 text-slate-950';
                      shiftName = 'جابجایی';
                    } else if (resolved.isOff) {
                      bgClass = 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-200';
                      shiftBadgeColor = 'bg-cyan-600 text-white';
                      shiftName = 'استراحت';
                    } else if (resolved.step.type === 'day') {
                      bgClass = 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-200';
                      shiftBadgeColor = 'bg-emerald-500 text-slate-950';
                      shiftName = 'روزکار';
                    } else if (resolved.step.type === 'night') {
                      bgClass = 'bg-indigo-500/25 border border-indigo-500/40 text-indigo-200';
                      shiftBadgeColor = 'bg-indigo-600 text-white';
                      shiftName = 'شب‌کار';
                    } else if (resolved.step.type === 'evening') {
                      bgClass = 'bg-amber-500/20 border border-amber-500/40 text-amber-200';
                      shiftBadgeColor = 'bg-amber-500 text-slate-950';
                      shiftName = 'عصرکار';
                    }

                    return (
                      <div
                        key={`day-${dayNum}`}
                        className={`h-9 rounded-xl flex flex-col items-center justify-center p-0.5 relative transition-all ${bgClass}`}
                      >
                        <span className={`text-[11px] font-black leading-none ${isFriday || holiday ? 'text-red-400' : 'text-white'}`}>
                          {toPersianDigits(dayNum)}
                        </span>
                        {shiftName && (
                          <span className={`text-[8px] font-black px-1 rounded-sm mt-0.5 leading-tight ${shiftBadgeColor} truncate max-w-full`}>
                            {shiftName}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Poster Footer Stats */}
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-2 font-bold flex-wrap">
                    <span className="text-emerald-300">روز: {toPersianDigits(stats.dayShiftsCount)}</span>
                    <span className="text-indigo-300">شب: {toPersianDigits(stats.nightShiftsCount)}</span>
                    <span className="text-amber-300">عصر: {toPersianDigits(stats.eveningShiftsCount)}</span>
                    <span className="text-cyan-300">استراحت: {toPersianDigits(stats.totalOffDays)}</span>
                    <span className="text-blue-300">کارکرد: {toPersianDigits(stats.totalHours)}س</span>
                  </div>

                  <span className="text-[9px] text-slate-400 font-sans">
                    Shiftyar App
                  </span>
                </div>
              </div>
            </div>

            {/* Sharing & Messaging Options */}
            <div className="lg:col-span-5 space-y-4 text-xs">
              
              {/* Primary Actions (Download Image & Web Share) */}
              <div className="bg-slate-800/60 border border-slate-700/60 rounded-3xl p-5 space-y-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>دانلود مستقیم تصویر تقویم</span>
                </h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  عکس تقویم با کیفیت بالا در گالری گوشی یا کامپیوتر شما ذخیره می‌شود تا در هر پیام‌رسانی ارسال کنید.
                </p>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={handleDownload}
                    disabled={isGenerating}
                    className="py-2.5 px-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isGenerating ? 'در حال ساخت...' : 'ذخیره عکس'}</span>
                  </button>

                  <button
                    onClick={handleNativeShare}
                    className="py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>اشتراک‌گذاری</span>
                  </button>
                </div>
              </div>

              {/* Google Calendar & Apple Calendar Sync (.ics) */}
              <div className="bg-gradient-to-r from-blue-950/80 to-indigo-950/80 border border-blue-500/40 rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-sky-400" />
                    <span>همگام‌سازی با تقویم گوگل و آیفون (.ics)</span>
                  </h4>
                  <span className="px-2 py-0.5 bg-sky-500/20 text-sky-300 rounded-lg text-[10px] font-bold">
                    کل سال {toPersianDigits(year)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  با دریافت فایل تقویم، تمام شیفت‌های شما مستقیماً وارد برنامه Google Calendar، تقویم آیفون (iOS) یا Outlook شده و روی ساعت هوشمند و صفحه قفل با آلارم اختصاصی فعال می‌شود.
                </p>

                <button
                  onClick={() => downloadIcsFile(activeProfile, year, dayOverrides)}
                  className="w-full py-2.5 px-3 bg-sky-600 hover:bg-sky-500 text-white font-black rounded-xl shadow-md shadow-sky-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>دانلود فایل تقویم گوشی (Google / Apple Calendar)</span>
                </button>
              </div>

              {/* Iranian & International Messengers Grid */}
              <div className="bg-slate-800/60 border border-slate-700/60 rounded-3xl p-5 space-y-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-emerald-400" />
                  <span>ارسال مستقیم به پیام‌رسان‌ها:</span>
                </h4>
                <p className="text-[10px] text-slate-400">
                  با انتخاب هر پیام‌رسان، ابتدا عکس دانلود شده و سپس پیام‌رسان مربوطه باز می‌شود:
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {/* Eitaa */}
                  <button
                    onClick={openEitaa}
                    className="p-3 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-2xl flex items-center gap-2.5 transition-all text-right group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-xs shrink-0 shadow-sm">
                      ایتا
                    </div>
                    <div>
                      <span className="font-bold text-amber-300 block">ارسال در ایتا</span>
                      <span className="text-[9px] text-slate-400">Eitaa Messenger</span>
                    </div>
                  </button>

                  {/* Bale */}
                  <button
                    onClick={openBale}
                    className="p-3 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-2xl flex items-center gap-2.5 transition-all text-right group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 font-black flex items-center justify-center text-xs shrink-0 shadow-sm">
                      بله
                    </div>
                    <div>
                      <span className="font-bold text-emerald-300 block">ارسال در بله</span>
                      <span className="text-[9px] text-slate-400">Bale Messenger</span>
                    </div>
                  </button>

                  {/* Rubika */}
                  <button
                    onClick={openRubika}
                    className="p-3 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 rounded-2xl flex items-center gap-2.5 transition-all text-right group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-purple-600 text-white font-black flex items-center justify-center text-xs shrink-0 shadow-sm">
                      روبیکا
                    </div>
                    <div>
                      <span className="font-bold text-purple-300 block">ارسال در روبیکا</span>
                      <span className="text-[9px] text-slate-400">Rubika</span>
                    </div>
                  </button>

                  {/* Telegram */}
                  <button
                    onClick={openTelegram}
                    className="p-3 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 rounded-2xl flex items-center gap-2.5 transition-all text-right group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-sky-500 text-white font-black flex items-center justify-center text-xs shrink-0 shadow-sm">
                      تلگرام
                    </div>
                    <div>
                      <span className="font-bold text-sky-300 block">ارسال در تلگرام</span>
                      <span className="text-[9px] text-slate-400">Telegram</span>
                    </div>
                  </button>
                </div>

                {/* Copy Text Summary Button */}
                <button
                  onClick={copySummaryText}
                  className="w-full py-2.5 px-3 bg-slate-700/60 hover:bg-slate-700 text-slate-200 font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all mt-2 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'متن خلاصه شیفت‌ها کپی شد!' : 'کپی متن خلاصه شیفت‌های ماه'}</span>
                </button>
              </div>

            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
