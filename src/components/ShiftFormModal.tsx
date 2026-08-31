import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  FileText,
  AlertCircle,
  Sun,
  Sunset,
  Moon,
  Sliders,
  CheckCircle2,
  Clock3,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { Shift, ShiftType, ShiftStatus } from '../types';
import {
  toPersianDigits,
  getTodayJalali,
  MONTH_NAMES_FA,
  jalaliToGregorian,
  getDaysInJalaliMonth,
  formatJalaliReadable,
} from '../utils/jalali';
import { useModalBackButton } from '../utils/backButtonManager';

interface ShiftFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (shiftData: Omit<Shift, 'id' | 'createdAt' | 'updatedAt'>, id?: string) => void;
  initialShift?: Shift | null;
  defaultDate?: { year: number; month: number; day: number } | null;
}

export const ShiftFormModal: React.FC<ShiftFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialShift,
  defaultDate,
}) => {
  useModalBackButton(isOpen, onClose);

  const today = getTodayJalali();

  const [title, setTitle] = useState('');
  const [jalaliYear, setJalaliYear] = useState(today.year);
  const [jalaliMonth, setJalaliMonth] = useState(today.month);
  const [jalaliDay, setJalaliDay] = useState(today.day);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:00');
  const [type, setType] = useState<ShiftType>('morning');
  const [workplace, setWorkplace] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<ShiftStatus>('planned');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (initialShift) {
      setTitle(initialShift.title);
      setJalaliYear(initialShift.jalaliYear);
      setJalaliMonth(initialShift.jalaliMonth);
      setJalaliDay(initialShift.jalaliDay);
      setStartTime(initialShift.startTime);
      setEndTime(initialShift.endTime);
      setType(initialShift.type);
      setWorkplace(initialShift.workplace);
      setNotes(initialShift.notes);
      setStatus(initialShift.status);
    } else if (defaultDate) {
      setTitle('شیفت کاری');
      setJalaliYear(defaultDate.year);
      setJalaliMonth(defaultDate.month);
      setJalaliDay(defaultDate.day);
      setStartTime('08:00');
      setEndTime('16:00');
      setType('morning');
      setWorkplace('');
      setNotes('');
      setStatus('planned');
    } else {
      setTitle('شیفت صبح');
      setJalaliYear(today.year);
      setJalaliMonth(today.month);
      setJalaliDay(today.day);
      setStartTime('08:00');
      setEndTime('16:00');
      setType('morning');
      setWorkplace('');
      setNotes('');
      setStatus('planned');
    }
    setErrorMessage('');
  }, [initialShift, defaultDate, isOpen]);

  if (!isOpen) return null;

  const handleTypeSelect = (selectedType: ShiftType) => {
    setType(selectedType);
    if (!initialShift) {
      if (title.startsWith('شیفت') || !title.trim()) {
        const typeLabels: Record<ShiftType, string> = {
          morning: 'صبح',
          evening: 'عصر',
          night: 'شب',
          '24h': '۲۴ ساعته',
          custom: 'سفارشی',
          off: 'استراحت',
        };
        setTitle(`شیفت ${typeLabels[selectedType] || 'کاری'}`);
      }
    }

    switch (selectedType) {
      case 'morning':
        setStartTime('08:00');
        setEndTime('16:00');
        break;
      case 'evening':
        setStartTime('16:00');
        setEndTime('23:30');
        break;
      case 'night':
        setStartTime('23:00');
        setEndTime('07:00');
        break;
      case '24h':
        setStartTime('08:00');
        setEndTime('08:00');
        break;
      case 'off':
        setStartTime('');
        setEndTime('');
        break;
      case 'custom':
        break;
    }
  };

  // Overnight check
  const isOvernight = (() => {
    try {
      const [sh, sm] = startTime.split(':').map(Number);
      const [eh, em] = endTime.split(':').map(Number);
      return eh * 60 + em <= sh * 60 + sm;
    } catch {
      return false;
    }
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setErrorMessage('لطفاً عنوان شیفت را وارد کنید.');
      return;
    }

    const gDate = jalaliToGregorian(jalaliYear, jalaliMonth, jalaliDay);
    const dateIso = gDate.toISOString().split('T')[0];

    onSave(
      {
        title: title.trim(),
        date: dateIso,
        jalaliYear,
        jalaliMonth,
        jalaliDay,
        startTime,
        endTime,
        type,
        workplace: workplace.trim(),
        notes: notes.trim(),
        status,
      },
      initialShift?.id
    );

    onClose();
  };

  const daysInCurrentMonth = getDaysInJalaliMonth(jalaliYear, jalaliMonth);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-6 text-right animate-in fade-in zoom-in-95">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-900 text-white flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4 text-sky-300" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {initialShift ? 'ویرایش شیفت کاری' : 'افزودن شیفت کاری جدید'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {errorMessage && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Shift Type Presets */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              نوع شیفت
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleTypeSelect('morning')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  type === 'morning'
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-500 mb-1" />
                <span>صبح</span>
              </button>

              <button
                type="button"
                onClick={() => handleTypeSelect('evening')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  type === 'evening'
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Sunset className="w-4 h-4 text-orange-500 mb-1" />
                <span>عصر</span>
              </button>

              <button
                type="button"
                onClick={() => handleTypeSelect('night')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  type === 'night'
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-500 mb-1" />
                <span>شب</span>
              </button>

              <button
                type="button"
                onClick={() => handleTypeSelect('custom')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  type === 'custom'
                    ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Sliders className="w-4 h-4 text-teal-500 mb-1" />
                <span>سفارشی</span>
              </button>
            </div>
          </div>

          {/* Title Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              عنوان شیفت *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً: شیفت صبح اورژانس یا نگهبانی"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          {/* Persian Date Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              تاریخ شیفت (تقویم شمسی) *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {/* Day */}
              <div>
                <select
                  value={jalaliDay}
                  onChange={(e) => setJalaliDay(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                >
                  {Array.from({ length: daysInCurrentMonth }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      روز {toPersianDigits(i + 1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Month */}
              <div>
                <select
                  value={jalaliMonth}
                  onChange={(e) => setJalaliMonth(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                >
                  {MONTH_NAMES_FA.map((m, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year */}
              <div>
                <select
                  value={jalaliYear}
                  onChange={(e) => setJalaliYear(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                >
                  {[1402, 1403, 1404, 1405, 1406].map((y) => (
                    <option key={y} value={y}>
                      سال {toPersianDigits(y)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {formatJalaliReadable({
                year: jalaliYear,
                month: jalaliMonth,
                day: jalaliDay,
              })}
            </p>
          </div>

          {/* Time Picker */}
          <div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ساعت شروع *
                </label>
                <div className="relative">
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ساعت پایان *
                </label>
                <div className="relative">
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>
            </div>

            {isOvernight && (
              <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>توجه: ساعت پایان بعد از نیمه‌شب (روز بعد) در نظر گرفته می‌شود.</span>
              </div>
            )}
          </div>

          {/* Status Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              وضعیت شیفت
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStatus('planned')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-medium border transition-all ${
                  status === 'planned'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Clock3 className="w-3.5 h-3.5 text-sky-500" />
                <span>برنامه‌ریزی</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('completed')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-medium border transition-all ${
                  status === 'completed'
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>انجام‌شده</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('cancelled')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-medium border transition-all ${
                  status === 'cancelled'
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <XCircle className="w-3.5 h-3.5 text-rose-500" />
                <span>لغوشده</span>
              </button>
            </div>
          </div>

          {/* Workplace Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              محل کار یا بخش (اختیاری)
            </label>
            <div className="relative">
              <input
                type="text"
                value={workplace}
                onChange={(e) => setWorkplace(e.target.value)}
                placeholder="مثلاً: بیمارستان، شرکت یا شعبه مرکزی"
                className="w-full pl-3 pr-9 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
              <MapPin className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Notes Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              توضیحات و یادداشت‌ها (اختیاری)
            </label>
            <div className="relative">
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="نکات مهم، همکاران شیفت، وظایف و..."
                className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl shadow-md transition-all"
            >
              {initialShift ? 'ذخیره تغییرات' : 'ثبت شیفت'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
