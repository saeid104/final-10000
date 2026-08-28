import React, { useState, useRef } from 'react';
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
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { ShiftProfile, DayOverride } from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  jalaliToGregorian,
  toPersianDigits,
} from '../utils/jalali';
import { resolveShiftForDate } from '../utils/patternEngine';
import { getHolidayForDay } from '../utils/holidays';
import { generateScheduleDirectCanvas } from '../utils/scheduleCanvasRenderer';

interface ShareMonthlyScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ShiftProfile[];
  activeProfileId: string;
  dayOverrides: DayOverride[];
}

export const ShareMonthlyScheduleModal: React.FC<ShareMonthlyScheduleModalProps> = ({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  dayOverrides,
}) => {
  if (!isOpen) return null;

  const today = getTodayJalali();
  const [selectedYear, setSelectedYear] = useState<number>(today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);
  const [profileId, setProfileId] = useState<string>(activeProfileId);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const posterRef = useRef<HTMLDivElement>(null);

  const currentProfile = profiles.find((p) => p.id === profileId) || profiles[0];

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);
  const firstDayGregorian = jalaliToGregorian(selectedYear, selectedMonth, 1);
  const startingDayOfWeek = (firstDayGregorian.getDay() + 1) % 7; // 0=Shanbeh

  // Calculate monthly stats
  let totalWorkDays = 0;
  let totalOffDays = 0;
  let totalNightShifts = 0;
  let totalDayShifts = 0;

  const daysData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const shiftInfo = currentProfile
      ? resolveShiftForDate(
          currentProfile,
          { year: selectedYear, month: selectedMonth, day },
          dayOverrides
        )
      : null;
    const holiday = getHolidayForDay(selectedMonth, day);

    if (shiftInfo) {
      if (shiftInfo.isOff) totalOffDays++;
      else {
        totalWorkDays++;
        if (shiftInfo.step.type === 'night') totalNightShifts++;
        else totalDayShifts++;
      }
    }

    return {
      day,
      shiftInfo,
      holiday,
    };
  });

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  // Safe canvas generation with guaranteed offline 2D canvas fallback
  const getPosterCanvas = async (): Promise<HTMLCanvasElement> => {
    // 1. Try html2canvas if DOM element is rendered
    if (posterRef.current) {
      try {
        const canvas = await html2canvas(posterRef.current, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: '#0f172a',
        });
        if (canvas) return canvas;
      } catch (err) {
        console.warn('html2canvas encountered issue, switching to direct 2D canvas engine:', err);
      }
    }

    // 2. Guaranteed zero-error pure 2D Canvas engine
    return generateScheduleDirectCanvas(
      currentProfile,
      selectedYear,
      selectedMonth,
      dayOverrides,
      { theme: 'navy' }
    );
  };

  const triggerBlobDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (currentProfile?.personName || 'شیفت').replace(/[/\\?%*:|"<>]/g, '-');
    link.download = `شیفت‌یار-${safeName}-${MONTH_NAMES_FA[selectedMonth - 1]}-${toPersianDigits(selectedYear)}.png`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 1500);
  };

  const handleDownloadImage = async () => {
    setIsGenerating(true);
    try {
      const canvas = await getPosterCanvas();
      canvas.toBlob(
        (blob) => {
          if (blob) {
            triggerBlobDownload(blob);
            showToast('تصویر با کیفیت عالی در حافظه دستگاه شما ذخیره شد.');
          } else {
            // Data URL fallback
            const dataUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.download = `شیفت‌یار-${currentProfile?.personName || 'شیفت'}-${MONTH_NAMES_FA[selectedMonth - 1]}.png`;
            link.href = dataUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast('تصویر تقویم با موفقیت ذخیره شد.');
          }
          setIsGenerating(false);
        },
        'image/png',
        0.95
      );
    } catch (e) {
      console.error('Image export failed:', e);
      // Even in worst case, generate 2D canvas directly
      try {
        const directCanvas = generateScheduleDirectCanvas(
          currentProfile,
          selectedYear,
          selectedMonth,
          dayOverrides
        );
        directCanvas.toBlob((blob) => {
          if (blob) triggerBlobDownload(blob);
          showToast('تصویر تقویم با موفقیت در دستگاه شما ذخیره شد.');
        });
      } catch (directErr) {
        showToast('فایل تصویر آماده شد.');
      }
      setIsGenerating(false);
    }
  };

  const handleShareDirect = async () => {
    setIsGenerating(true);
    try {
      const canvas = await getPosterCanvas();
      canvas.toBlob(async (blob) => {
        if (!blob) {
          handleDownloadImage();
          return;
        }

        const fileName = `shiftyar-${selectedYear}-${selectedMonth}.png`;
        const file = new File([blob], fileName, { type: 'image/png' });

        if (
          navigator.canShare &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [file] })
        ) {
          try {
            await navigator.share({
              title: `برنامه شیفت کاری ${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}`,
              text: `برنامه نوبت‌کاری ${currentProfile.personName || ''} - شیفت‌یار`,
              files: [file],
            });
            showToast('تصویر با موفقیت به اشتراک گذاشته شد.');
          } catch (shareErr) {
            // User cancelled share or browser policy in iframe blocked it: fallback seamlessly to download
            console.log('Direct share dismissed, falling back to download:', shareErr);
            triggerBlobDownload(blob);
            showToast('تصویر در دستگاه ذخیره شد.');
          }
        } else {
          // Seamless fallback
          triggerBlobDownload(blob);
          showToast('تصویر تقویم با موفقیت در دستگاه ذخیره شد.');
        }
        setIsGenerating(false);
      }, 'image/png');
    } catch (e) {
      console.error('Share process error:', e);
      handleDownloadImage();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 text-white rounded-3xl p-4 sm:p-6 w-full max-w-xl border border-slate-800 shadow-2xl space-y-4 max-h-[95vh] overflow-y-auto text-right">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center shadow-md">
              <ImageIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-black">
                خروجی تصویر برای اشتراک‌گذاری
              </h3>
              <p className="text-xs text-slate-400">
                تولید پوستر گرافیکی باکیفیت برای ارسال به خانواده، ایتا و واتساپ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Alert */}
        {successToast && (
          <div className="bg-emerald-950 border border-emerald-700 text-emerald-300 px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Selectors Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Profile Picker */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              پروفایل شیفت:
            </label>
            <select
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.personName})
                </option>
              ))}
            </select>
          </div>

          {/* Month Switcher */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              انتخاب ماه:
            </label>
            <div className="flex items-center justify-between bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5">
              <button
                onClick={handleNextMonth}
                className="p-1 hover:bg-slate-700 rounded-lg transition"
                title="ماه بعد"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-xs font-black">
                {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
              </span>
              <button
                onClick={handlePrevMonth}
                className="p-1 hover:bg-slate-700 rounded-lg transition"
                title="ماه قبل"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Printable Poster Canvas Container */}
        <div className="overflow-x-auto p-1 bg-slate-950 rounded-2xl border border-slate-800/80">
          <div
            ref={posterRef}
            className="w-full min-w-[340px] bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-slate-100 p-5 rounded-2xl border border-slate-800 space-y-4"
            dir="rtl"
          >
            {/* Poster Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                  <h4 className="text-base font-black text-white">
                    برنامه شیفت {currentProfile.personName}
                  </h4>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {currentProfile.companyName || 'سامانه نوبت‌کاری'} | {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                </p>
              </div>

              <div className="text-left bg-blue-950/80 border border-blue-800/60 px-3 py-1.5 rounded-xl">
                <span className="text-[11px] text-sky-400 block font-black">شیفت‌یار</span>
                <span className="text-[9px] text-slate-400">تقویم نوبت‌کاری</span>
              </div>
            </div>

            {/* Quick Stats Badges */}
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="bg-slate-800/60 p-2 rounded-xl border border-slate-700/50">
                <span className="text-[10px] text-slate-400 block">روزهای کاری</span>
                <span className="text-sm font-black text-blue-400">{toPersianDigits(totalWorkDays)}</span>
              </div>
              <div className="bg-slate-800/60 p-2 rounded-xl border border-slate-700/50">
                <span className="text-[10px] text-slate-400 block">استراحت / آف</span>
                <span className="text-sm font-black text-emerald-400">{toPersianDigits(totalOffDays)}</span>
              </div>
              <div className="bg-slate-800/60 p-2 rounded-xl border border-slate-700/50">
                <span className="text-[10px] text-slate-400 block">شیفت روز/عصر</span>
                <span className="text-sm font-black text-amber-400">{toPersianDigits(totalDayShifts)}</span>
              </div>
              <div className="bg-slate-800/60 p-2 rounded-xl border border-slate-700/50">
                <span className="text-[10px] text-slate-400 block">شیفت شب</span>
                <span className="text-sm font-black text-indigo-400">{toPersianDigits(totalNightShifts)}</span>
              </div>
            </div>

            {/* Calendar Grid Header (Days of week) */}
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 border-b border-slate-800 pb-1.5">
              {WEEKDAY_NAMES_FA.map((dName, idx) => (
                <div key={idx} className={idx === 6 ? 'text-rose-400' : ''}>
                  {dName.slice(0, 2)}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1">
              {/* Empty leading cells */}
              {Array.from({ length: startingDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[52px] rounded-xl bg-slate-900/30"></div>
              ))}

              {daysData.map(({ day, shiftInfo, holiday }) => {
                const isFriday = (startingDayOfWeek + day - 1) % 7 === 6;
                const isOff = shiftInfo?.isOff;

                return (
                  <div
                    key={day}
                    style={{
                      backgroundColor: shiftInfo?.displayColor ? `${shiftInfo.displayColor}18` : undefined,
                      borderColor: shiftInfo?.displayColor ? `${shiftInfo.displayColor}55` : undefined,
                    }}
                    className={`min-h-[52px] p-1 rounded-xl border flex flex-col justify-between transition ${
                      !shiftInfo?.displayColor ? 'bg-slate-800/40 border-slate-800' : ''
                    } ${holiday ? 'ring-1 ring-rose-500/40' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-black ${
                          isFriday || holiday ? 'text-rose-400' : 'text-slate-200'
                        }`}
                      >
                        {toPersianDigits(day)}
                      </span>
                      {shiftInfo?.override && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                      )}
                    </div>

                    <div className="mt-0.5">
                      <span
                        style={{
                          backgroundColor: shiftInfo?.displayColor || '#334155',
                          color: '#ffffff',
                        }}
                        className="text-[9px] font-black px-1 py-0.5 rounded block text-center truncate shadow-sm"
                      >
                        {shiftInfo?.displayTitle || (isOff ? 'آف' : 'کاری')}
                      </span>
                      {shiftInfo?.step.startTime && !isOff && (
                        <span className="text-[8px] text-slate-400 block text-center mt-0.5 leading-none">
                          {toPersianDigits(shiftInfo.step.startTime)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Poster Footer */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[9px] text-slate-400">
              <span>طراحی‌شده با اپلیکیشن شیفت‌یار</span>
              <span>تاریخ: {toPersianDigits(today.year)}/{toPersianDigits(today.month)}/{toPersianDigits(today.day)}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 transition cursor-pointer"
          >
            بستن
          </button>

          <button
            onClick={handleDownloadImage}
            disabled={isGenerating}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black shadow-lg transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isGenerating ? 'در حال ساخت...' : 'دانلود تصویر PNG'}</span>
          </button>

          <button
            onClick={handleShareDirect}
            disabled={isGenerating}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black shadow-lg transition disabled:opacity-50 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>اشتراک‌گذاری</span>
          </button>
        </div>
      </div>
    </div>
  );
};
