import { ShiftProfile, DayOverride } from '../types';
import { jalaliToGregorian, getDaysInJalaliMonth } from './jalali';
import { resolveShiftForDate } from './patternEngine';

/**
 * Generates an iCalendar (.ics) string compatible with Google Calendar, Apple Calendar, Outlook, and Android.
 */
export function generateIcsCalendar(
  profile: ShiftProfile,
  year: number,
  dayOverrides: DayOverride[]
): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  const formatIcsDateTime = (date: Date): string => {
    return (
      date.getUTCFullYear().toString() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      'T' +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      'Z'
    );
  };

  let eventsIcs = '';
  const nowIcs = formatIcsDateTime(new Date());

  // Loop through all 12 months of the given Jalali year
  for (let month = 1; month <= 12; month++) {
    const daysInMonth = getDaysInJalaliMonth(year, month);
    for (let day = 1; day <= daysInMonth; day++) {
      const resolved = resolveShiftForDate(profile, { year, month, day }, dayOverrides);
      if (!resolved || resolved.isOff || !resolved.isWorkDay) {
        continue;
      }

      const gDate = jalaliToGregorian(year, month, day);
      const step = resolved.step;

      // Determine Start & End DateTimes
      let startDt: Date;
      let endDt: Date;

      if (step.startTime && step.endTime) {
        const [sH, sM] = step.startTime.split(':').map(Number);
        const [eH, eM] = step.endTime.split(':').map(Number);

        startDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate(), sH || 0, sM || 0, 0);
        
        // If end hour is less than or equal to start hour, it spans into the next day (e.g. night shift 19:00 to 07:00)
        endDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate(), eH || 0, eM || 0, 0);
        if ((eH || 0) < (sH || 0) || ((eH || 0) === (sH || 0) && (eM || 0) <= (sM || 0))) {
          endDt.setDate(endDt.getDate() + 1);
        }
      } else {
        // Fallback times based on step type
        if (step.type === 'night') {
          startDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate(), 19, 0, 0);
          endDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate() + 1, 7, 0, 0);
        } else if (step.type === 'evening') {
          startDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate(), 14, 0, 0);
          endDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate(), 22, 0, 0);
        } else if (step.type === '24h') {
          startDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate(), 8, 0, 0);
          endDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate() + 1, 8, 0, 0);
        } else {
          // DAY / MORNING
          startDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate(), 7, 0, 0);
          endDt = new Date(gDate.getFullYear(), gDate.getMonth(), gDate.getDate(), 15, 0, 0);
        }
      }

      const uid = `shift-${profile.id}-${year}-${month}-${day}-${startDt.getTime()}@shiftyar.app`;
      const summary = `شیفت ${resolved.displayTitle} (${profile.personName || profile.name})`;
      const description = `شیفت کاری در تقویم شیفت‌یار\\nساعت کاری: ${step.startTime || '---'} تا ${step.endTime || '---'}\\nالگوی شیفت: ${profile.name}`;

      eventsIcs += `BEGIN:VEVENT
UID:${uid}
DTSTAMP:${nowIcs}
DTSTART:${formatIcsDateTime(startDt)}
DTEND:${formatIcsDateTime(endDt)}
SUMMARY:${summary}
DESCRIPTION:${description}
LOCATION:محل کار
STATUS:CONFIRMED
TRANSP:OPAQUE
BEGIN:VALARM
TRIGGER:-PT60M
ACTION:DISPLAY
DESCRIPTION:یادآوری: ۱ ساعت تا شروع شیفت ${resolved.displayTitle}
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
X-WR-CALNAME:شیفت‌های کاری ${profile.personName || profile.name} (${year})
X-WR-TIMEZONE:Asia/Tehran
X-WR-CALDESC:تقویم هوشمند نوبت‌کاری تولید شده توسط نرم‌افزار شیفت‌یار
${eventsIcs}END:VCALENDAR`;
}

/**
 * Initiates the download of the .ics calendar file
 */
export function downloadIcsFile(
  profile: ShiftProfile,
  year: number,
  dayOverrides: DayOverride[]
) {
  const icsContent = generateIcsCalendar(profile, year, dayOverrides);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const fileName = `Shifts_${(profile.personName || profile.name).replace(/\s+/g, '_')}_${year}.ics`;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
