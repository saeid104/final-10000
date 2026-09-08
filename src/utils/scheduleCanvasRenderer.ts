import { ShiftProfile, DayOverride } from '../types';
import {
  getDaysInJalaliMonth,
  jalaliToGregorian,
  getWeekdayIndex,
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
} from './jalali';
import { resolveShiftForDate, calculateProfileMonthStats } from './patternEngine';
import { getHolidayForDay } from './holidays';

export interface CanvasRenderOptions {
  theme?: 'navy' | 'emerald' | 'dark';
}

/**
 * Direct HTML5 2D Canvas schedule poster generator.
 * This completely avoids HTML DOM-cloning, CORS issues, tainted canvas or web permission errors.
 * Works 100% offline and synchronously in any browser, iframe, or webview.
 */
export function generateScheduleDirectCanvas(
  profile: ShiftProfile,
  year: number,
  month: number,
  overrides: DayOverride[] = [],
  options: CanvasRenderOptions = {}
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const width = 1080;
  const height = 1440;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const theme = options.theme || 'navy';
  const isEmerald = theme === 'emerald';
  const isDark = theme === 'dark';

  // 1. Background Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  if (isEmerald) {
    bgGrad.addColorStop(0, '#064e3b');
    bgGrad.addColorStop(0.5, '#022c22');
    bgGrad.addColorStop(1, '#0f172a');
  } else if (isDark) {
    bgGrad.addColorStop(0, '#18181b');
    bgGrad.addColorStop(0.5, '#09090b');
    bgGrad.addColorStop(1, '#000000');
  } else {
    // Navy default
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.4, '#1e3a8a');
    bgGrad.addColorStop(0.8, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Decorative glow circles
  ctx.save();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.beginPath();
  ctx.arc(180, 150, 180, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.beginPath();
  ctx.arc(width - 150, height - 200, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Helper text function for RTL Persian
  const drawText = (
    text: string,
    x: number,
    y: number,
    fontSize: number,
    color: string = '#ffffff',
    align: CanvasTextAlign = 'right',
    bold: boolean = true
  ) => {
    ctx.save();
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.font = `${bold ? 'bold' : 'normal'} ${fontSize}px "Vazirmatn", "IRANSans", "Segoe UI", system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  const drawRoundedRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    fillColor?: string,
    strokeColor?: string,
    strokeWidth: number = 1
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    }
    ctx.restore();
  };

  // 2. Top Header Card
  const headerX = 40;
  const headerY = 40;
  const headerW = width - 80;
  const headerH = 155;

  drawRoundedRect(headerX, headerY, headerW, headerH, 24, 'rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.15)', 1.5);

  // App Logo & Title
  drawText('شیفت‌یار — برنامه هوشمند نوبت‌کاری', width - 70, headerY + 40, 26, '#38bdf8', 'right', true);
  
  const monthName = MONTH_NAMES_FA[month - 1] || '';
  const monthYearTitle = `تقویم شیفت کاری ماه ${monthName} سال ${toPersianDigits(year)}`;
  drawText(monthYearTitle, width - 70, headerY + 80, 22, '#ffffff', 'right', true);

  const subInfo = `نام پرسنل: ${profile.personName || profile.name}  |  کارگاه: ${profile.workshop || profile.companyName || 'کارگاه اصلی'}`;
  drawText(subInfo, width - 70, headerY + 118, 16, '#cbd5e1', 'right', false);

  // Left side brand badge
  drawRoundedRect(70, headerY + 35, 150, 85, 18, 'rgba(14, 165, 233, 0.25)', 'rgba(56, 189, 248, 0.5)', 1.5);
  drawText('⚡ شیفت‌یار', 145, headerY + 65, 18, '#ffffff', 'center', true);
  drawText('ShiftYar Pro', 145, headerY + 95, 13, '#93c5fd', 'center', false);

  // 3. Month Stats Bar
  const stats = calculateProfileMonthStats(profile, year, month, overrides);
  const statsY = headerY + headerH + 20;
  const statsH = 75;
  drawRoundedRect(headerX, statsY, headerW, statsH, 20, 'rgba(15, 23, 42, 0.65)', 'rgba(255, 255, 255, 0.1)', 1);

  const statCols = [
    { label: 'کل شیفت‌های کاری', val: `${toPersianDigits(stats.totalWorkDays)} روز`, color: '#38bdf8' },
    { label: 'شیفت‌های روزکار', val: `${toPersianDigits(stats.dayShiftsCount)} نوبت`, color: '#34d399' },
    { label: 'شیفت‌های شب‌کار', val: `${toPersianDigits(stats.nightShiftsCount)} نوبت`, color: '#818cf8' },
    { label: 'استراحت و آف', val: `${toPersianDigits(stats.totalOffDays)} روز`, color: '#fbbf24' },
  ];

  const statItemW = headerW / statCols.length;
  statCols.forEach((col, idx) => {
    const cx = headerX + headerW - (idx + 0.5) * statItemW;
    drawText(col.label, cx, statsY + 25, 13, '#94a3b8', 'center', false);
    drawText(col.val, cx, statsY + 52, 19, col.color, 'center', true);

    // Separator line
    if (idx < statCols.length - 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      const lx = headerX + headerW - (idx + 1) * statItemW;
      ctx.moveTo(lx, statsY + 15);
      ctx.lineTo(lx, statsY + statsH - 15);
      ctx.stroke();
      ctx.restore();
    }
  });

  // 4. Calendar Weekday Headers
  const gridY = statsY + statsH + 20;
  const cellGap = 8;
  const colCount = 7;
  const totalCellW = headerW - (cellGap * (colCount - 1));
  const cellW = totalCellW / colCount;
  const headerCellH = 38;

  const weekdays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

  weekdays.forEach((wd, idx) => {
    const x = headerX + (6 - idx) * (cellW + cellGap);
    const isFriday = idx === 6;
    drawRoundedRect(
      x,
      gridY,
      cellW,
      headerCellH,
      12,
      isFriday ? 'rgba(244, 63, 94, 0.25)' : 'rgba(255, 255, 255, 0.08)',
      isFriday ? 'rgba(244, 63, 94, 0.4)' : 'rgba(255, 255, 255, 0.15)'
    );
    drawText(wd, x + cellW / 2, gridY + headerCellH / 2, 14, isFriday ? '#fda4af' : '#e2e8f0', 'center', true);
  });

  // 5. Calendar Days Matrix
  const daysInMonth = getDaysInJalaliMonth(year, month);
  const firstDayGregorian = jalaliToGregorian(year, month, 1);
  const firstDayWeekdayIdx = (firstDayGregorian.getDay() + 1) % 7; // 0=Shanbeh

  const dayGridStartY = gridY + headerCellH + cellGap;
  const availableGridH = height - dayGridStartY - 80; // reserve space for footer
  const totalWeeks = Math.ceil((firstDayWeekdayIdx + daysInMonth) / 7);
  const cellH = Math.min(160, Math.floor((availableGridH - (totalWeeks - 1) * cellGap) / totalWeeks));

  for (let day = 1; day <= daysInMonth; day++) {
    const slotIdx = firstDayWeekdayIdx + (day - 1);
    const row = Math.floor(slotIdx / 7);
    const colInWeek = slotIdx % 7; // 0=Shanbeh, 6=Jomeh
    const x = headerX + (6 - colInWeek) * (cellW + cellGap);
    const y = dayGridStartY + row * (cellH + cellGap);

    const shiftInfo = resolveShiftForDate(profile, { year, month, day }, overrides);
    const holiday = getHolidayForDay(month, day, year);
    const isFriday = colInWeek === 6;

    // Background color based on shift
    let cellBg = 'rgba(255, 255, 255, 0.05)';
    let cellBorder = 'rgba(255, 255, 255, 0.1)';
    let shiftColor = '#38bdf8';

    if (shiftInfo) {
      if (shiftInfo.isLeave) {
        cellBg = 'rgba(244, 63, 94, 0.15)';
        cellBorder = 'rgba(244, 63, 94, 0.4)';
        shiftColor = '#fb7185';
      } else if (shiftInfo.isSwap) {
        cellBg = 'rgba(234, 179, 8, 0.15)';
        cellBorder = 'rgba(234, 179, 8, 0.5)';
        shiftColor = '#facc15';
      } else if (shiftInfo.isOff) {
        cellBg = 'rgba(148, 163, 184, 0.08)';
        cellBorder = 'rgba(148, 163, 184, 0.2)';
        shiftColor = '#94a3b8';
      } else if (shiftInfo.step.type === 'night') {
        cellBg = 'rgba(99, 102, 241, 0.2)';
        cellBorder = 'rgba(129, 140, 248, 0.45)';
        shiftColor = '#a5b4fc';
      } else {
        // Day shift
        cellBg = 'rgba(16, 185, 129, 0.18)';
        cellBorder = 'rgba(52, 211, 153, 0.45)';
        shiftColor = '#6ee7b7';
      }
    }

    drawRoundedRect(x, y, cellW, cellH, 14, cellBg, cellBorder, 1.2);

    // Day Number
    const dayColor = (holiday || isFriday) ? '#f43f5e' : '#ffffff';
    drawText(toPersianDigits(day), x + cellW - 14, y + 20, 18, dayColor, 'right', true);

    // Holiday indicator dot
    if (holiday) {
      ctx.save();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(x + cellW - 38, y + 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shift Badge
    if (shiftInfo) {
      const shiftBadgeY = y + 55;
      drawRoundedRect(x + 8, shiftBadgeY, cellW - 16, 28, 8, 'rgba(0, 0, 0, 0.35)');
      
      let badgeTitle = shiftInfo.displayTitle || shiftInfo.step.title || 'شیفت';
      // Truncate if too long
      if (badgeTitle.length > 14) {
        badgeTitle = badgeTitle.slice(0, 13) + '…';
      }
      drawText(badgeTitle, x + cellW / 2, shiftBadgeY + 14, 12, shiftColor, 'center', true);

      // Work time label
      const timeLabel = shiftInfo.displayTime || (shiftInfo.isOff ? 'استراحت' : `${shiftInfo.step.startTime || ''} تا ${shiftInfo.step.endTime || ''}`);
      drawText(timeLabel, x + cellW / 2, y + 100, 10, 'rgba(255, 255, 255, 0.65)', 'center', false);
    }
  }

  // 6. Clean Footer
  const footerY = height - 40;
  drawText('⚡ تولید شده توسط سامانه هوشمند تقویم و نوبت‌کاری شیفت‌یار (نسخه نهایی)', width / 2, footerY, 13, '#94a3b8', 'center', false);

  return canvas;
}
