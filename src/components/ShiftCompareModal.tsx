import React, { useState, useEffect, useRef } from 'react';
import {
  Users2,
  Calendar,
  Sparkles,
  Heart,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Sun,
  Moon,
  Coffee,
  Check,
  Plus,
  RotateCcw,
  ListFilter,
  UserCheck,
  Share2,
  Download,
  Loader2,
} from 'lucide-react';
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
import { useModalBackButton } from '../utils/backButtonManager';
import { generateComparisonCanvas } from '../utils/compareCanvasRenderer';

interface ShiftCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ShiftProfile[];
  activeProfileId?: string;
  dayOverrides: DayOverride[];
}

export const ShiftCompareModal: React.FC<ShiftCompareModalProps> = ({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  dayOverrides,
}) => {
  useModalBackButton(isOpen, onClose);

  if (!isOpen) return null;

  const today = getTodayJalali();
  const [selectedYear, setSelectedYear] = useState<number>(today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);
  const [onlyGoldenOffDays, setOnlyGoldenOffDays] = useState<boolean>(false);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [isListOpen, setIsListOpen] = useState<boolean>(false);
  const listRef = useRef<HTMLDivElement>(null);

  // Helper to compute the default 2 profiles
  const getDefaultTwoProfileIds = (): string[] => {
    if (profiles.length === 0) return [];
    if (profiles.length === 1) return [profiles[0].id];

    const firstId =
      activeProfileId && profiles.some((p) => p.id === activeProfileId)
        ? activeProfileId
        : profiles[0].id;

    const remaining = profiles.filter((p) => p.id !== firstId);
    const secondId = remaining.length > 0 ? remaining[0].id : profiles[1].id;

    return [firstId, secondId];
  };

  // State: selected profile IDs (Defaults to exactly the 2 shifts)
  const [selectedProfileIds, setSelectedProfileIds] = useState<string[]>(() =>
    getDefaultTwoProfileIds()
  );

  // Reset to default two shifts if profiles change
  const handleResetToDefaultTwo = () => {
    setSelectedProfileIds(getDefaultTwoProfileIds());
  };

  // Toggle single profile in the list
  const toggleProfile = (id: string) => {
    if (selectedProfileIds.includes(id)) {
      if (selectedProfileIds.length > 1) {
        setSelectedProfileIds(selectedProfileIds.filter((pId) => pId !== id));
      }
    } else {
      setSelectedProfileIds([...selectedProfileIds, id]);
    }
  };

  // Handle changing Slot 1 or Slot 2 directly via dropdown
  const handleSlotChange = (slotIndex: number, newProfileId: string) => {
    if (!newProfileId) return;
    const newSelected = [...selectedProfileIds];
    if (slotIndex < newSelected.length) {
      newSelected[slotIndex] = newProfileId;
    } else {
      newSelected.push(newProfileId);
    }
    // Remove duplicates while maintaining order
    const unique = Array.from(new Set(newSelected));
    setSelectedProfileIds(unique);
  };

  // Add another shift from dropdown list
  const handleAddAnotherShift = (newProfileId: string) => {
    if (!newProfileId) return;
    if (!selectedProfileIds.includes(newProfileId)) {
      setSelectedProfileIds([...selectedProfileIds, newProfileId]);
    }
  };

  const selectedProfiles = profiles.filter((p) =>
    selectedProfileIds.includes(p.id)
  );

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);
  const firstDayGregorian = jalaliToGregorian(selectedYear, selectedMonth, 1);
  const startingDayOfWeek = (firstDayGregorian.getDay() + 1) % 7;

  // Comparison stats
  let allOffDaysCount = 0;
  let allWorkDaysCount = 0;
  const goldenOffDays: number[] = [];

  const comparisonDays = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const holiday = getHolidayForDay(selectedMonth, day, selectedYear);

    const shiftResults = selectedProfiles.map((p) => {
      const resolved = resolveShiftForDate(
        p,
        { year: selectedYear, month: selectedMonth, day },
        dayOverrides
      );
      return {
        profile: p,
        resolved,
      };
    });

    const isAllOff =
      shiftResults.length > 0 && shiftResults.every((s) => s.resolved.isOff);
    const isAllWork =
      shiftResults.length > 0 && shiftResults.every((s) => !s.resolved.isOff);

    if (isAllOff) {
      allOffDaysCount++;
      goldenOffDays.push(day);
    } else if (isAllWork) {
      allWorkDaysCount++;
    }

    return {
      day,
      holiday,
      shiftResults,
      isAllOff,
      isAllWork,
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

  // Share / Export high-res comparison poster image directly via Web Share API
  const handleShareComparisonImage = async () => {
    if (selectedProfiles.length === 0) return;
    setIsSharing(true);

    try {
      const canvas = generateComparisonCanvas(
        selectedProfiles,
        selectedYear,
        selectedMonth,
        dayOverrides,
        { onlyGoldenOffDays }
      );

      const monthName = MONTH_NAMES_FA[selectedMonth - 1];
      const peopleNames = selectedProfiles.map((p) => p.personName || p.name).join(' و ');
      const fileName = `تطبیق_شیفت_${monthName}_${selectedYear}.png`;

      const summaryText = `🌟 برنامه تطبیق شیفت‌های ${peopleNames} در ${monthName} ${toPersianDigits(selectedYear)}\n` +
        `🏖️ روزهای استراحت همزمان (تعطیل مشترک): ${toPersianDigits(allOffDaysCount)} روز\n` +
        (goldenOffDays.length > 0 ? `📅 روزها: ${goldenOffDays.map((d) => toPersianDigits(d)).join('، ')} ${monthName}\n` : '') +
        `⚡ اپلیکیشن هوشمند شیفت‌یار`;

      // Convert canvas to blob
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png', 0.95)
      );

      if (!blob) {
        throw new Error('Failed to generate image blob');
      }

      const file = new File([blob], fileName, { type: 'image/png' });

      // Check if native Web Share with files is supported (Android/iOS/Chrome/Safari)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `تطبیق شیفت کاری ${monthName} ${toPersianDigits(selectedYear)}`,
          text: summaryText,
        });
      } else {
        // Fallback: Trigger instant download of image and copy text to clipboard
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = fileName;
        link.href = url;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          if (document.body.contains(link)) {
            document.body.removeChild(link);
          }
          URL.revokeObjectURL(url);
        }, 1000);

        try {
          await navigator.clipboard.writeText(summaryText);
        } catch {}
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Error sharing comparison image:', err);
      }
    } finally {
      setIsSharing(false);
    }
  };

  // Close dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (listRef.current && !listRef.current.contains(event.target as Node)) {
        setIsListOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[95vh] overflow-y-auto text-right">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 flex items-center justify-center">
              <Users2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                تطبیق و مقایسه شیفت‌ها (همسر و همکاران)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مقایسه هوشمند روزهای کاری و یافتن روزهای استراحت مشترک طلایی
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shift Selection Controls */}
        <div className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/70">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <ListFilter className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                شیفت‌های انتخابی برای مقایسه (پیش‌فرض ۲ شیفت):
              </span>
            </div>

            {/* Month Switcher */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
              <button
                onClick={handleNextMonth}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                title="ماه بعد"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-xs font-black text-slate-800 dark:text-slate-200 px-1.5">
                {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
              </span>
              <button
                onClick={handlePrevMonth}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                title="ماه قبل"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Selectors for Primary 2 Shifts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {/* Slot 1 Dropdown */}
            <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                شیفت اول (اصلی):
              </label>
              <select
                value={selectedProfileIds[0] || ''}
                onChange={(e) => handleSlotChange(0, e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.personName || p.name} — ({p.name})
                  </option>
                ))}
              </select>
            </div>

            {/* Slot 2 Dropdown */}
            <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                شیفت دوم (طرف مقایسه):
              </label>
              <select
                value={selectedProfileIds[1] || ''}
                onChange={(e) => handleSlotChange(1, e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.personName || p.name} — ({p.name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Expandable Dropdown List for Selecting Other Shifts */}
          <div className="relative pt-1" ref={listRef}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsListOpen(!isListOpen)}
                className="flex items-center gap-2 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black shadow-xs transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  انتخاب شیفت دیگر یا شیفت‌های بیشتر از لیست ({toPersianDigits(selectedProfileIds.length)} شیفت فعال)
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isListOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {selectedProfileIds.length !== 2 && (
                <button
                  type="button"
                  onClick={handleResetToDefaultTwo}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                  title="بازگشت به ۲ شیفت اولیه"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>بازنشانی به ۲ شیفت پیش‌فرض</span>
                </button>
              )}
            </div>

            {/* Dropdown Menu / Checkbox List */}
            {isListOpen && (
              <div className="absolute top-full right-0 left-0 mt-2 z-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-3 space-y-2 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 px-1">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    لیست تمام شیفت‌ها و پرسنل برای افزودن/حذف از مقایسه:
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {toPersianDigits(selectedProfileIds.length)} از {toPersianDigits(profiles.length)} انتخاب شده
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {profiles.map((p) => {
                    const isSelected = selectedProfileIds.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        onClick={() => toggleProfile(p.id)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                          isSelected
                            ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800 text-purple-950 dark:text-purple-200 font-black'
                            : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}} // handled by parent div
                            className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                          />
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: p.colorTheme || p.color || '#3b82f6' }}
                          />
                          <div>
                            <span className="text-xs">{p.personName || p.name}</span>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                              الگو: {p.name} {p.companyName ? `• ${p.companyName}` : ''}
                            </span>
                          </div>
                        </div>

                        {isSelected && (
                          <span className="px-2 py-0.5 rounded-md bg-purple-600 text-white text-[10px] font-bold">
                            در حال مقایسه
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs px-1">
                  <button
                    type="button"
                    onClick={() => setSelectedProfileIds(profiles.map((p) => p.id))}
                    className="text-purple-600 dark:text-purple-400 font-bold hover:underline cursor-pointer text-[11px]"
                  >
                    انتخاب همه شیفت‌ها
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsListOpen(false)}
                    className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg font-bold text-slate-700 dark:text-slate-300 cursor-pointer text-[11px]"
                  >
                    تأیید و بستن لیست
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Active Chips Badges */}
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 ml-1">
              شیفت‌های فعال:
            </span>
            {selectedProfiles.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800/60 text-slate-800 dark:text-slate-200 text-xs font-bold shadow-2xs"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: p.colorTheme || p.color || '#3b82f6' }}
                />
                <span>{p.personName || p.name}</span>
                {selectedProfiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => toggleProfile(p.id)}
                    className="text-slate-400 hover:text-rose-500 rounded-full p-0.5 cursor-pointer"
                    title="حذف از مقایسه"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Golden Match Banner & Quick Filter */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 text-white flex items-center justify-center font-black shrink-0">
              <Sparkles className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-black flex items-center gap-2">
                <span>روزهای استراحت مشترک طلایی:</span>
                <span className="bg-white text-emerald-950 px-2.5 py-0.5 rounded-xl text-sm font-black shadow-xs">
                  {toPersianDigits(allOffDaysCount)} روز در این ماه
                </span>
              </h4>
              <p className="text-xs text-white/90 mt-1">
                {goldenOffDays.length > 0
                  ? `روزهای استراحت همزمان: ${goldenOffDays.map((d) => toPersianDigits(d)).join('، ')} ${MONTH_NAMES_FA[selectedMonth - 1]}`
                  : 'در این ماه روز استراحت مشترکی برای همه افراد انتخاب‌شده یافت نشد.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
            {/* Quick Filter Toggle Button */}
            <button
              type="button"
              onClick={() => setOnlyGoldenOffDays(!onlyGoldenOffDays)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-xs ${
                onlyGoldenOffDays
                  ? 'bg-amber-400 text-slate-950 ring-2 ring-white/50'
                  : 'bg-white/20 hover:bg-white/30 text-white'
              }`}
              title="فیلتر سریع روزهای استراحت مشترک"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>فقط روزهای مشترک</span>
            </button>

            {/* Universal Share Image Button */}
            <button
              type="button"
              onClick={handleShareComparisonImage}
              disabled={isSharing}
              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
              title="اشتراک‌گذاری مستقیم تصویر تطبیق شیفت در تمام برنامه‌ها (ایتا، واتساپ، بله، تلگرام و...)"
            >
              {isSharing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-slate-950" />
              )}
              <span>{isSharing ? 'در حال آماده‌سازی...' : 'اشتراک‌گذاری تصویر'}</span>
            </button>

            <div className="text-xs font-bold bg-black/25 px-2.5 py-1.5 rounded-xl text-emerald-100">
              {toPersianDigits(selectedProfiles.length)} شیفت
            </div>
          </div>
        </div>

        {/* Calendar Comparison Matrix */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1">
            {WEEKDAY_NAMES_FA.map((dName, idx) => (
              <div key={idx} className={idx === 6 ? 'text-rose-500' : ''}>
                {dName.slice(0, 2)}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: startingDayOfWeek }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="min-h-[72px] rounded-xl bg-slate-100/40 dark:bg-slate-800/20"
              />
            ))}

            {comparisonDays.map(({ day, holiday, shiftResults, isAllOff }) => {
              const isFriday = (startingDayOfWeek + day - 1) % 7 === 6;
              const isDimmed = onlyGoldenOffDays && !isAllOff;

              return (
                <div
                  key={day}
                  className={`min-h-[72px] p-1.5 rounded-xl border flex flex-col justify-between transition ${
                    isAllOff
                      ? 'bg-emerald-500 dark:bg-emerald-600 border-emerald-600 text-white shadow-md ring-2 ring-emerald-400/50 scale-[1.02] z-10'
                      : isDimmed
                      ? 'opacity-20 bg-slate-100/50 dark:bg-slate-900/50 border-dashed border-slate-200 dark:border-slate-800'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                  } ${holiday && !isAllOff && !isDimmed ? 'ring-1 ring-rose-400' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-black ${
                        isAllOff
                          ? 'text-white text-sm drop-shadow-sm'
                          : isFriday || holiday
                          ? 'text-rose-500'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {toPersianDigits(day)}
                    </span>
                    {isAllOff && (
                      <span className="text-[9px] font-black bg-white text-emerald-800 px-1 py-0.2 rounded-md shadow-xs">
                        تعطیل مشترک
                      </span>
                    )}
                  </div>

                  {/* Badges for each person */}
                  {!isDimmed && (
                    <div className="space-y-0.5 mt-1">
                      {shiftResults.map(({ profile, resolved }) => (
                        <div
                          key={profile.id}
                          style={{
                            backgroundColor: isAllOff
                              ? 'rgba(0,0,0,0.25)'
                              : resolved.displayColor || '#64748b',
                          }}
                          className="text-[8px] font-black text-white px-1 py-0.5 rounded truncate leading-tight text-center shadow-2xs"
                          title={`${profile.personName || profile.name}: ${resolved.displayTitle}`}
                        >
                          <span className="opacity-90">{profile.personName?.slice(0, 4)}: </span>
                          <span>{resolved.displayTitle?.slice(0, 6)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span>خانه سبز پررنگ: استراحت همزمان همه افراد</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShareComparisonImage}
              disabled={isSharing}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition shadow-xs disabled:opacity-50"
            >
              {isSharing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span>اشتراک‌گذاری تصویر جدول</span>
            </button>

            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs cursor-pointer transition"
            >
              بستن
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
