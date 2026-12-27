import { getDaysInJalaliMonth, getWeekdayIndex } from './jalali';
import { getHolidayForDay } from './holidays';
import { resolveShiftForDate, computeStepWorkHours, computeShiftHoursWithOverride, computeOvertimeHours } from './patternEngine';
import type { DayOverride, ShiftProfile } from '../types';

export function getSalaryCalendarStats(year: number, month: number, currentProfile: ShiftProfile | null, dayOverrides: DayOverride[]) {
  const daysInMonth = getDaysInJalaliMonth(year, month);
  let totalWorkDays = 0; // روزهای کاری (غیر آف و غیر مرخصی کامل)
  let totalShiftDays = 0; // روزهایی که در نوبت‌کاری قرار گرفته است
  let totalOvertimeHours = 0; // مجموع ساعات اضافه کاری
  let totalHolidayWorkHours = 0; // ساعت کارکرد در تعطیلات رسمی
  let totalFridayWorkDays = 0; // روزهای جمعه‌ای که سر شیفت بوده است
  let totalLeaveDays = 0; // روزهای مرخصی کامل
  let totalOffDays = 0; // روزهای استراحت
  let totalMissionDays = 0; // روزهای مأموریت کاری

  for (let d = 1; d <= daysInMonth; d++) {
    const weekday = getWeekdayIndex({ year, month, day: d });
    const isFriday = weekday === 6;
    const holiday = getHolidayForDay(month, d, year);
    const isOfficialHoliday = Boolean(holiday?.isHoliday);

    // تطبیق شیفت برای روز مورد نظر
    const resolved = currentProfile
      ? resolveShiftForDate(currentProfile, { year, month, day: d }, dayOverrides)
      : null;

    // اضافه کاری ثبت شده روی روز در تقویم
    const dayOv = dayOverrides.find(
      (ov) =>
        ov.jalaliYear === year &&
        ov.jalaliMonth === month &&
        ov.jalaliDay === d &&
        (!currentProfile || ov.profileId === currentProfile.id)
    );

    if (dayOv?.type === 'overtime') {
      totalOvertimeHours += computeOvertimeHours(dayOv);
    } else if (dayOv?.overtimeHours && dayOv.overtimeHours > 0) {
      totalOvertimeHours += dayOv.overtimeHours;
    }

    if (dayOv?.type === 'mission') {
      totalMissionDays += 1;
    }

    if (resolved) {
      if (resolved.isLeave) {
        if (dayOv?.leaveType === 'hourly' && resolved.isOff) {
          if (dayOv.overtimeHours && dayOv.overtimeHours > 0) {
            totalWorkDays += 1;
            if (isFriday) totalFridayWorkDays += 1;
          } else {
            totalOffDays += 1;
          }
        } else if (dayOv?.leaveType === 'hourly') {
          // Hourly leave: person still works the day minus leave hours
          totalWorkDays += 1;
          totalShiftDays += 1;
          const shiftHours = computeStepWorkHours(resolved.step);
          const actualHours = Math.max(0, shiftHours - (dayOv.hourlyLeaveHours || 0));

          if (isFriday) {
            totalFridayWorkDays += 1;
          }
          if (isOfficialHoliday) {
            totalHolidayWorkHours += actualHours;
          }
        } else {
          totalLeaveDays += 1;
        }
      } else if (resolved.isOff) {
        totalOffDays += 1;
      } else {
        // روز کاری فعال
        totalWorkDays += 1;
        totalShiftDays += 1;

        // طول واقعی شیفت بر اساس زمان شروع و پایان واقعی الگو
        const shiftHours = computeShiftHoursWithOverride(resolved.step, dayOv, resolved.displayTitle);

        // بررسی جمعه‌کاری
        if (isFriday) {
          totalFridayWorkDays += 1;
        }

        // بررسی تعطیل‌کاری رسمی (اگر جمعه نباشد یا تعطیل رسمی تقویم باشد)
        if (isOfficialHoliday) {
          totalHolidayWorkHours += shiftHours;
        }
      }
    }
  }

  return {
    daysInMonth,
    totalWorkDays,
    totalShiftDays,
    totalOvertimeHours,
    totalHolidayWorkHours,
    totalFridayWorkDays,
    totalLeaveDays,
    totalOffDays,
    totalMissionDays,
    hasCalendarData: Boolean(currentProfile?.patternSteps?.length),
  };
}
