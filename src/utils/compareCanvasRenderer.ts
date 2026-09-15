import { ShiftProfile, DayOverride } from '../types';
import {
  getDaysInJalaliMonth,
  jalaliToGregorian,
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
} from './jalali';
import { resolveShiftForDate } from './patternEngine';
import { getHolidayForDay } from './holidays';

export interface CompareCanvasOptions {
  onlyGoldenOffDays?: boolean;
}

/**
 * Direct HTML5 2D Canvas for Shift Comparison Poster.
 * Generates an ultra-crisp, high-resolution image (1080x1440) comparing multiple shift schedules
 * and highlighting Golden Off-Days (days when both/all persons are off).
 * Works 100% offline and synchronously without external dependencies.
 */
export function generateComparisonCanvas(
  profiles: ShiftProfile[],
  year: number,
  month: number,
  overrides: DayOverride[] = [],
  options: CompareCanvasOptions = {}
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const width = 1080;
  const height = 1440;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const onlyGolden = !!options.onlyGoldenOffDays;

  // 1. Background Gradient (Sleek deep emerald & slate gradient)
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#042f2e'); // teal-950
  bgGrad.addColorStop(0.35, '#064e3b'); // emerald-950
  bgGrad.addColorStop(0.75, '#0f172a'); // slate-900
  bgGrad.addColorStop(1, '#022c22');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Decorative ambient glow
  ctx.save();
  ctx.fillStyle = 'rgba(52, 211, 153, 0.09)';
  ctx.beginPath();
  ctx.arc(220, 160, 220, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
  ctx.beginPath();
  ctx.arc(width - 180, 240, 190, 0, Math.PI * 2);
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
    borderColor?: string,
    borderWidth: number = 1
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();

    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      ctx.stroke();
    }
    ctx.restore();
  };

  const monthName = MONTH_NAMES_FA[month - 1];
  const daysInMonth = getDaysInJalaliMonth(year, month);
  const firstDayGregorian = jalaliToGregorian(year, month, 1);
  const firstDayWeekdayIdx = (firstDayGregorian.getDay() + 1) % 7; // 0=Shanbeh

  // Calculate stats & golden off days
  const goldenOffDays: number[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const isAllOff =
      profiles.length > 0 &&
      profiles.every((p) => {
        const res = resolveShiftForDate(p, { year, month, day }, overrides);
        return res.isOff;
      });
    if (isAllOff) {
      goldenOffDays.push(day);
    }
  }

  // 2. Header Card
  const headerCardY = 32;
  const headerCardH = 150;
  drawRoundedRect(40, headerCardY, width - 80, headerCardH, 24, 'rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.16)', 1.5);

  // App Logo/Badge Icon
  drawRoundedRect(width - 130, headerCardY + 30, 64, 64, 20, '#10b981');
  drawText('⚡', width - 98, headerCardY + 62, 32, '#ffffff', 'center', true);

  // Header Titles
  drawText(
    `جدول تطبیق و مقایسه شیفت‌ها • ${monthName} ${toPersianDigits(year)}`,
    width - 150,
    headerCardY + 48,
    28,
    '#ffffff',
    'right',
    true
  );

  const peopleNames = profiles
    .map((p) => p.personName || p.name)
    .join('  •  ');
  drawText(`افراد: ${peopleNames}`, width - 150, headerCardY + 84, 18, '#a7f3d0', 'right', false);

  // Golden Days Stat Pill on left
  drawRoundedRect(60, headerCardY + 35, 260, 78, 18, 'rgba(16, 185, 129, 0.25)', '#34d399', 1.5);
  drawText('استراحت مشترک:', 290, headerCardY + 60, 16, '#d1fae5', 'right', false);
  drawText(`${toPersianDigits(goldenOffDays.length)} روز طلایی`, 290, headerCardY + 88, 22, '#34d399', 'right', true);

  // 3. Golden Match Summary Banner
  const bannerY = headerCardY + headerCardH + 18;
  const bannerH = 75;
  drawRoundedRect(40, bannerY, width - 80, bannerH, 20, 'rgba(16, 185, 129, 0.22)', 'rgba(52, 211, 153, 0.45)', 1.5);

  const daysText =
    goldenOffDays.length > 0
      ? `روزهای استراحت همزمان: ${goldenOffDays.map((d) => toPersianDigits(d)).join('، ')} ${monthName}`
      : 'در این ماه روز استراحت مشترکی برای همه افراد یافت نشد.';
  drawText('🌟 روزهای استراحت مشترک طلایی:', width - 65, bannerY + 28, 18, '#fde047', 'right', true);
  drawText(daysText, width - 65, bannerY + 54, 15, '#ecfdf5', 'right', false);

  // 4. Calendar Matrix Grid
  const gridY = bannerY + bannerH + 20;
  const cellGap = 8;
  const cellW = Math.floor((width - 80 - 6 * cellGap) / 7);
  const headerCellH = 46;

  // Weekday Headers
  for (let i = 0; i < 7; i++) {
    const x = 40 + (6 - i) * (cellW + cellGap);
    const isFriday = i === 6;
    drawRoundedRect(
      x,
      gridY,
      cellW,
      headerCellH,
      12,
      isFriday ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 255, 255, 0.07)'
    );
    drawText(
      WEEKDAY_NAMES_FA[i],
      x + cellW / 2,
      gridY + headerCellH / 2,
      16,
      isFriday ? '#f87171' : '#cbd5e1',
      'center',
      true
    );
  }

  // Days
  const dayGridStartY = gridY + headerCellH + cellGap;
  const availableGridH = height - dayGridStartY - 70;
  const totalWeeks = Math.ceil((firstDayWeekdayIdx + daysInMonth) / 7);
  const cellH = Math.min(155, Math.floor((availableGridH - (totalWeeks - 1) * cellGap) / totalWeeks));

  for (let day = 1; day <= daysInMonth; day++) {
    const slotIdx = firstDayWeekdayIdx + (day - 1);
    const row = Math.floor(slotIdx / 7);
    const colInWeek = slotIdx % 7; // 0=Shanbeh, 6=Jomeh
    const x = 40 + (6 - colInWeek) * (cellW + cellGap);
    const y = dayGridStartY + row * (cellH + cellGap);

    const holiday = getHolidayForDay(month, day, year);
    const isFriday = colInWeek === 6;

    const shiftResults = profiles.map((p) => ({
      profile: p,
      resolved: resolveShiftForDate(p, { year, month, day }, overrides),
    }));

    const isAllOff =
      shiftResults.length > 0 && shiftResults.every((s) => s.resolved.isOff);
    const isDimmed = onlyGolden && !isAllOff;

    // Cell Styling
    let cellBg = 'rgba(255, 255, 255, 0.05)';
    let cellBorder = 'rgba(255, 255, 255, 0.1)';

    if (isAllOff) {
      cellBg = '#059669'; // vivid emerald-600
      cellBorder = '#34d399';
    } else if (isDimmed) {
      cellBg = 'rgba(255, 255, 255, 0.015)';
      cellBorder = 'rgba(255, 255, 255, 0.04)';
    }

    drawRoundedRect(x, y, cellW, cellH, 14, cellBg, cellBorder, isAllOff ? 2 : 1);

    // Day Number
    const dayColor = isAllOff
      ? '#ffffff'
      : isDimmed
      ? 'rgba(255, 255, 255, 0.25)'
      : holiday || isFriday
      ? '#f87171'
      : '#ffffff';

    drawText(toPersianDigits(day), x + cellW - 12, y + 18, 16, dayColor, 'right', true);

    if (isAllOff) {
      // Golden Badge
      drawRoundedRect(x + 8, y + 8, cellW - 40, 20, 6, '#047857');
      drawText('تعطیل مشترک', x + (cellW - 32) / 2, y + 18, 10, '#ecfdf5', 'center', true);
    }

    // Individual mini badges
    if (!isDimmed) {
      const badgeH = 22;
      const startBadgeY = y + 36;
      shiftResults.slice(0, 3).forEach((item, idx) => {
        const badgeY = startBadgeY + idx * (badgeH + 3);
        if (badgeY + badgeH <= y + cellH - 4) {
          const bgCol = isAllOff
            ? 'rgba(0, 0, 0, 0.35)'
            : item.resolved.displayColor || '#64748b';

          drawRoundedRect(x + 6, badgeY, cellW - 12, badgeH, 6, bgCol);
          const pName = (item.profile.personName || item.profile.name).slice(0, 5);
          const sTitle = (item.resolved.displayTitle || '').slice(0, 7);
          const label = `${pName}: ${sTitle}`;
          drawText(label, x + cellW / 2, badgeY + badgeH / 2, 10, '#ffffff', 'center', true);
        }
      });
    }
  }

  // 5. Footer
  const footerY = height - 32;
  drawText(
    '⚡ اپلیکیشن شیفت‌یار • تطبیق و مقایسه هوشمند نوبت‌کاری با خانواده و همکاران',
    width / 2,
    footerY,
    13,
    '#94a3b8',
    'center',
    false
  );

  return canvas;
}
