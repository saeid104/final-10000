import { ShiftProfile, DayOverride, Shift } from '../types';
import { jalaliToGregorian, getDaysInJalaliMonth } from './jalali';
import { resolveShiftForDate } from './patternEngine';
import { downloadBlobFile } from './fileDownloader';

/**
 * Generates an iCalendar (.ics) string compatible with Google Calendar, Apple Calendar, Outlook, and Android.
 * Synchronizes with the latest modifications of every day:
 * - Customized start and end times (e.g. customized from 08:00-16:00 to 10:00-14:00)
 * - Swaps, overtime, hourly work, and missions
 * - Personal shifts created or edited via ShiftFormModal
 * - Hourly leaves
 */
export function generateIcsCalendar(
  profile: ShiftProfile,
  year: number,
  dayOverrides: DayOverride[] = [],
  shifts: Shift[] = []
): string {
  // If shifts or overrides are empty, attempt reading from localStorage
  if ((!shifts || shifts.length === 0) && typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = localStorage.getItem('shiftyar_shifts_v1');
      if (raw) shifts = JSON.parse(raw);
    } catch {}
  }
  if ((!dayOverrides || dayOverrides.length === 0) && typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = localStorage.getItem('shiftyar_overrides_v1');
      if (raw) dayOverrides = JSON.parse(raw);
    } catch {}
  }

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const escapeText = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');

  const parseTime = (timeStr?: string): [number, number] | null => {
    if (!timeStr) return null;
    const parts = timeStr.trim().split(':');
    if (parts.length < 2) return null;
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return null;
    return [h, m];
  };

  const now = new Date();
  const nowIcs =
    now.getUTCFullYear().toString() +
    pad(now.getUTCMonth() + 1) +
    pad(now.getUTCDate()) +
    'T' +
    pad(now.getUTCHours()) +
    pad(now.getUTCMinutes()) +
    pad(now.getUTCSeconds()) +
    'Z';

  let eventsIcs = '';

  for (let month = 1; month <= 12; month++) {
    const daysInMonth = getDaysInJalaliMonth(year, month);
    for (let day = 1; day <= daysInMonth; day++) {
      // 1. Resolve pattern and day override
      const resolved = resolveShiftForDate(profile, { year, month, day }, dayOverrides);
      const ov = resolved.override;

      if (ov?.type === 'leave' || (ov?.type === 'swap' && ov.swapDirection === 'give_shift')) continue;
      if (ov?.type === 'overtime') continue;
      if (ov && ['hourly_work', 'mission', 'swap', 'custom_shift'].includes(ov.type) && !(ov.startTime && ov.endTime)) continue;

      // 2. Look for an explicit custom shift in the personal shifts table for this date
      const explicitShift = shifts?.find(
        (s) => s.jalaliYear === year && s.jalaliMonth === month && s.jalaliDay === day
      );

      // Determine if this day is a work day or off
      const hasExplicitWorkShift = Boolean(explicitShift && explicitShift.status !== 'cancelled' && explicitShift.type !== 'off');
      const isWorkDay = hasExplicitWorkShift || (resolved.isWorkDay && !resolved.isOff);

      if (!isWorkDay) {
        continue;
      }

      const gDate = jalaliToGregorian(year, month, day);
      const step = resolved.step;

      // 3. Determine latest effective start time and end time
      // Priority:
      // a) Day override startTime & endTime (from DayDetailsModal / custom_shift / swap / overtime)
      // b) Explicit shift startTime & endTime (from ShiftFormModal / personal shifts)
      // c) Base pattern step startTime & endTime
      // d) Fallback by shift type
      const usableShift = hasExplicitWorkShift ? explicitShift : undefined;
      let effStart = ov?.startTime || usableShift?.startTime || step.startTime || '';
      let effEnd = ov?.endTime || usableShift?.endTime || step.endTime || '';

      if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(effStart) || !/^([01]?\d|2[0-3]):[0-5]\d$/.test(effEnd)) continue;

      // If hourly work without start/end
      if (ov?.type === 'hourly_work' && (!effStart || !effEnd)) {
        effStart = '08:00';
        const nwH = ov.neutralWorkHours || 4;
        const eH = Math.min(23, 8 + nwH);
        effEnd = `${pad(eH)}:00`;
      }

      let sH = 8, sM = 0;
      let eH = 16, eM = 0;
      let isOvernight = false;

      const parsedStart = parseTime(effStart);
      const parsedEnd = parseTime(effEnd);

      if (parsedStart && parsedEnd) {
        [sH, sM] = parsedStart;
        [eH, eM] = parsedEnd;
        effStart = `${pad(sH)}:${pad(sM)}`;
        effEnd = `${pad(eH)}:${pad(eM)}`;
        if (eH < sH || (eH === sH && eM <= sM)) {
          isOvernight = true;
        }
      } else {
        // Fallback by shift type / title
        if (
          explicitShift?.type === 'night' ||
          step.type === 'night' ||
          resolved.displayTitle.includes('شب')
        ) {
          sH = 19; sM = 0; eH = 7; eM = 0; isOvernight = true;
          effStart = '19:00'; effEnd = '07:00';
        } else if (
          explicitShift?.type === 'evening' ||
          step.type === 'evening' ||
          resolved.displayTitle.includes('عصر')
        ) {
          sH = 15; sM = 0; eH = 23; eM = 0; isOvernight = false;
          effStart = '15:00'; effEnd = '23:00';
        } else if (
          explicitShift?.type === '24h' ||
          step.type === '24h' ||
          resolved.displayTitle.includes('۲۴')
        ) {
          sH = 7; sM = 0; eH = 7; eM = 0; isOvernight = true;
          effStart = '07:00'; effEnd = '07:00';
        } else {
          sH = 8; sM = 0; eH = 16; eM = 0; isOvernight = false;
          effStart = '08:00'; effEnd = '16:00';
        }
      }

      // Format start and end date/time strings (local time in Asia/Tehran timezone)
      const startYearStr = gDate.getFullYear().toString();
      const startMonthStr = pad(gDate.getMonth() + 1);
      const startDayStr = pad(gDate.getDate());
      const dtStartStr = `${startYearStr}${startMonthStr}${startDayStr}T${pad(sH)}${pad(sM)}00`;

      let dtEndStr: string;
      if (isOvernight) {
        const nextGDate = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate() + 1);
        const endYearStr = nextGDate.getFullYear().toString();
        const endMonthStr = pad(nextGDate.getMonth() + 1);
        const endDayStr = pad(nextGDate.getDate());
        dtEndStr = `${endYearStr}${endMonthStr}${endDayStr}T${pad(eH)}${pad(eM)}00`;
      } else {
        dtEndStr = `${startYearStr}${startMonthStr}${startDayStr}T${pad(eH)}${pad(eM)}00`;
      }

      // Title & Summary
      const shiftTitle = explicitShift?.title || resolved.displayTitle || 'شیفت کاری';
      const summary = `شیفت ${shiftTitle} (${profile.personName || profile.name})`;

      // Rich Description lines
      const descLines: string[] = [
        `📅 تقویم نوبت‌کاری شیفت‌یار`,
        `👤 همکار: ${profile.personName || profile.name}`,
        `🏷️ شیفت: ${shiftTitle}`,
        `⏰ ساعت کاری: ${effStart} تا ${effEnd}`,
      ];

      if (explicitShift?.workplace || profile.companyName) {
        descLines.push(`🏢 محل کار: ${explicitShift?.workplace || profile.companyName}`);
      }

      if (ov) {
        if (ov.type === 'swap') {
          descLines.push(`🤝 جابه‌جایی: با ${ov.swapPerson || 'همکار'}`);
        } else if (ov.type === 'mission') {
          descLines.push(`💼 مأموریت کاری: مقصد ${ov.missionDestination || 'سازمان'}`);
        } else if (ov.type === 'custom_shift') {
          descLines.push(`🔄 تغییر شیفت روزانه اختصاصی (${effStart} تا ${effEnd})`);
        }

        if (ov.noteText) {
          descLines.push(`📝 یادداشت: ${ov.noteText.replace(/\r?\n/g, ' ')}`);
        }
        if (ov.dailyNoteText) {
          descLines.push(`📌 یادداشت روز: ${ov.dailyNoteText.replace(/\r?\n/g, ' ')}`);
        }
      }

      if (explicitShift?.notes) {
        descLines.push(`📝 توضیحات: ${explicitShift.notes.replace(/\r?\n/g, ' ')}`);
      }

      const description = descLines.map(escapeText).join('\\n');
      const location = explicitShift?.workplace || profile.workshop || profile.companyName || 'محل کار';
      const uid = `shift-${profile.id}-${year}-${pad(month)}-${pad(day)}@shiftyar.app`;

      eventsIcs += `BEGIN:VEVENT
UID:${uid}
DTSTAMP:${nowIcs}
DTSTART;TZID=Asia/Tehran:${dtStartStr}
DTEND;TZID=Asia/Tehran:${dtEndStr}
SUMMARY:${escapeText(summary)}
DESCRIPTION:${description}
LOCATION:${escapeText(location)}
STATUS:CONFIRMED
TRANSP:OPAQUE
BEGIN:VALARM
TRIGGER:-PT60M
ACTION:DISPLAY
DESCRIPTION:${escapeText(`یادآوری: ۱ ساعت تا شروع شیفت ${shiftTitle}`)}
END:VALARM
END:VEVENT
`;
    }
  }

  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ShiftYar//Shift Calendar Sync//FA
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:${escapeText(`شیفت‌های کاری ${profile.personName || profile.name} (${year})`)}
X-WR-TIMEZONE:Asia/Tehran
X-WR-CALDESC:تقویم هوشمند نوبت‌کاری تولید شده توسط نرم‌افزار شیفت‌یار
BEGIN:VTIMEZONE
TZID:Asia/Tehran
X-LIC-LOCATION:Asia/Tehran
BEGIN:STANDARD
TZOFFSETFROM:+0330
TZOFFSETTO:+0330
TZNAME:+0330
DTSTART:19700101T000000
END:STANDARD
END:VTIMEZONE
${eventsIcs}END:VCALENDAR`.replace(/\r?\n/g, '\r\n');
}

/**
 * Initiates the download of the .ics calendar file
 */
export function downloadIcsFile(
  profile: ShiftProfile,
  year: number,
  dayOverrides: DayOverride[] = [],
  shifts: Shift[] = []
): boolean {
  try {
    const icsContent = generateIcsCalendar(profile, year, dayOverrides, shifts);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const fileName = `Shifts_${(profile.personName || profile.name).replace(/\s+/g, '_')}_${year}.ics`;
    return downloadBlobFile(blob, fileName, 'text/calendar;charset=utf-8');
  } catch (err) {
    console.error('Error downloading ICS file:', err);
    return false;
  }
}
