import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  CalendarCheck,
} from 'lucide-react';
import { Shift } from '../types';
import {
  toPersianDigits,
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  getDaysInJalaliMonth,
  gregorianToJalali,
  jalaliToGregorian,
  getWeekdayIndex,
  formatJalaliReadable,
  formatJalali,
} from '../utils/jalali';
import { ShiftCard } from './ShiftCard';

interface CalendarTabProps {
  shifts: Shift[];
  onAddNewForDate: (year: number, month: number, day: number) => void;
  onEdit: (shift: Shift) => void;
  onDelete: (id: string) => void;
}

export const CalendarTab: React.FC<CalendarTabProps> = ({
  shifts,
  onAddNewForDate,
  onEdit,
  onDelete,
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);
  const [selectedDay, setSelectedDay] = useState(today.day);

  // Month navigation
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentYear((y) => y - 1);
      setCurrentMonth(12);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentYear((y) => y + 1);
      setCurrentMonth(1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleGoToToday = () => {
    setCurrentYear(today.year);
    setCurrentMonth(today.month);
    setSelectedDay(today.day);
  };

  const daysInMonth = getDaysInJalaliMonth(currentYear, currentMonth);
  const firstDayWeekdayIndex = getWeekdayIndex({
    year: currentYear,
    month: currentMonth,
    day: 1,
  });

  // Shifts for selected day
  const selectedDayShifts = shifts.filter(
    (s) =>
      s.jalaliYear === currentYear &&
      s.jalaliMonth === currentMonth &&
      s.jalaliDay === selectedDay
  );

  return (
    <div className="space-y-4 pb-20">
      {/* Top Bar with Navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleNextMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors"
              title="ماه بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h2 className="text-base font-black text-slate-900 dark:text-white px-2">
              {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
            </h2>
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors"
              title="ماه قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGoToToday}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors"
            >
              امروز
            </button>
            <button
              onClick={() => onAddNewForDate(currentYear, currentMonth, selectedDay)}
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>شیفت برای این روز</span>
            </button>
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 gap-1 text-center py-2 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500">
          {WEEKDAY_SHORT_FA.map((shortName, idx) => (
            <div
              key={idx}
              className={idx === 6 ? 'text-rose-500 font-bold' : ''}
            >
              {shortName}
            </div>
          ))}
        </div>

        {/* Calendar Days Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 pt-2">
          {/* Empty cells before month start */}
          {Array.from({ length: firstDayWeekdayIndex }).map((_, i) => (
            <div key={`empty-${i}`} className="h-10 sm:h-12" />
          ))}

          {/* Days */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const isToday =
              currentYear === today.year &&
              currentMonth === today.month &&
              dayNum === today.day;
            const isSelected = dayNum === selectedDay;
            const dayShifts = shifts.filter(
              (s) =>
                s.jalaliYear === currentYear &&
                s.jalaliMonth === currentMonth &&
                s.jalaliDay === dayNum
            );
            const isFriday = (firstDayWeekdayIndex + i) % 7 === 6;

            return (
              <button
                key={dayNum}
                onClick={() => setSelectedDay(dayNum)}
                className={`h-11 sm:h-13 rounded-2xl flex flex-col items-center justify-center p-1 transition-all relative ${
                  isSelected
                    ? 'bg-blue-900 text-white shadow-md font-bold'
                    : isToday
                    ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 font-bold border border-sky-400'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span
                  className={`text-xs sm:text-sm ${
                    !isSelected && isFriday ? 'text-rose-500 font-semibold' : ''
                  }`}
                >
                  {toPersianDigits(dayNum)}
                </span>

                {/* Dot badges for shifts */}
                {dayShifts.length > 0 && (
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {dayShifts.slice(0, 3).map((s, sIdx) => {
                      let dotColor = 'bg-amber-400';
                      if (s.type === 'evening') dotColor = 'bg-orange-500';
                      if (s.type === 'night') dotColor = 'bg-indigo-400';
                      if (s.type === 'custom') dotColor = 'bg-teal-400';
                      if (isSelected) dotColor = 'bg-white';
                      return (
                        <span
                          key={sIdx}
                          className={`w-1.5 h-1.5 rounded-full ${dotColor}`}
                        />
                      );
                    })}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Details Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              شیفت‌های روز {formatJalaliReadable({ year: currentYear, month: currentMonth, day: selectedDay })}
            </h3>
          </div>
          <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 rounded-lg">
            {toPersianDigits(selectedDayShifts.length)} شیفت
          </span>
        </div>

        {selectedDayShifts.length > 0 ? (
          <div className="space-y-3 pt-2">
            {selectedDayShifts.map((shift) => (
              <ShiftCard
                key={shift.id}
                shift={shift}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400 text-xs">
            <p className="mb-3">در این روز هیچ شیفتی ثبت نشده است.</p>
            <button
              onClick={() => onAddNewForDate(currentYear, currentMonth, selectedDay)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold rounded-xl hover:bg-sky-200 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ثبت شیفت کاری برای این تاریخ</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
