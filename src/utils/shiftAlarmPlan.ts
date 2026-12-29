import type { DayOverride, ShiftAlarmConfig, ShiftProfile } from '../types';
import { gregorianToJalali, jalaliToGregorian, type JalaliDateObj } from './jalali';
import { resolveShiftForDate } from './patternEngine';

type AlarmIssue = 'hourly_leave' | 'missing_start';

export function getShiftAlarmIssue(profile: ShiftProfile, date: JalaliDateObj, overrides: DayOverride[]): AlarmIssue | null {
  const resolved = resolveShiftForDate(profile, date, overrides);
  if (!resolved.isWorkDay || resolved.isOff) return null;
  const override = resolved.override;
  if (override?.type === 'leave' && override.leaveType === 'hourly') return 'hourly_leave';
  if (override && ['hourly_work', 'mission', 'swap', 'custom_shift'].includes(override.type) && !override.startTime) return 'missing_start';
  if (override?.type === 'overtime' && !override.startTime && resolved.step.type === 'off') return 'missing_start';
  const start = override?.startTime || resolved.step.startTime;
  return !start || !/^([01]?\d|2[0-3]):[0-5]\d$/.test(start) ? 'missing_start' : null;
}

export function calculateShiftAlarm(
  profile: ShiftProfile,
  date: JalaliDateObj,
  overrides: DayOverride[],
  minutesBefore: Pick<ShiftAlarmConfig, 'morningWakeupMinutesBefore' | 'eveningWakeupMinutesBefore' | 'nightWakeupMinutesBefore'>,
): Date | null {
  const resolved = resolveShiftForDate(profile, date, overrides);
  if (!resolved.isWorkDay || resolved.isOff) return null;
  const override = resolved.override;
  if (getShiftAlarmIssue(profile, date, overrides)) return null;
  const start = override?.startTime || resolved.step.startTime;
  if (!start || !/^([01]?\d|2[0-3]):[0-5]\d$/.test(start)) return null;
  const [hour, minute] = start.split(':').map(Number);
  const title = (override?.shiftTitle || resolved.step.title).toLowerCase();
  const stepType = resolved.step.type;
  const offset = title.includes('شب') || title.includes('night') || (!override?.shiftTitle && stepType === 'night')
    ? minutesBefore.nightWakeupMinutesBefore
    : title.includes('عصر') || title.includes('evening') || (!override?.shiftTitle && stepType === 'evening')
      ? minutesBefore.eveningWakeupMinutesBefore
      : minutesBefore.morningWakeupMinutesBefore;
  if (!Number.isFinite(offset) || offset < 0) return null;
  const result = jalaliToGregorian(date.year, date.month, date.day);
  result.setHours(hour, minute, 0, 0);
  result.setMinutes(result.getMinutes() - offset);
  return result;
}

export function findUnscheduledShiftAlarms(profile: ShiftProfile, overrides: DayOverride[], now: Date, days: number): { date: JalaliDateObj; reason: AlarmIssue }[] {
  if (!Number.isInteger(days) || days < 1 || days > 366 || !Number.isFinite(now.getTime())) throw new Error('Invalid planning interval');
  const issues: { date: JalaliDateObj; reason: AlarmIssue }[] = [];
  const firstDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let dayIndex = 0; dayIndex <= days; dayIndex++) {
    const shiftDate = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + dayIndex);
    const date = gregorianToJalali(shiftDate.getFullYear(), shiftDate.getMonth() + 1, shiftDate.getDate());
    const reason = getShiftAlarmIssue(profile, date, overrides);
    if (reason) issues.push({ date, reason });
  }
  return issues;
}

export function planUpcomingShiftAlarms(
  profile: ShiftProfile,
  overrides: DayOverride[],
  minutesBefore: Pick<ShiftAlarmConfig, 'morningWakeupMinutesBefore' | 'eveningWakeupMinutesBefore' | 'nightWakeupMinutesBefore'>,
  now: Date,
  days: number,
): Date[] {
  if (!Number.isInteger(days) || days < 1 || days > 366 || !Number.isFinite(now.getTime())) throw new Error('Invalid planning interval');
  const offsets = [minutesBefore.morningWakeupMinutesBefore, minutesBefore.eveningWakeupMinutesBefore, minutesBefore.nightWakeupMinutesBefore];
  if (offsets.some(offset => !Number.isFinite(offset) || offset < 0 || offset > 1440)) throw new Error('Invalid alarm offset');
  const alarms: Date[] = [];
  const firstDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + days);
  for (let dayIndex = 0; dayIndex <= days; dayIndex++) {
    const shiftDate = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + dayIndex);
    const jalaliDate = gregorianToJalali(shiftDate.getFullYear(), shiftDate.getMonth() + 1, shiftDate.getDate());
    const alarm = calculateShiftAlarm(profile, jalaliDate, overrides, minutesBefore);
    if (alarm && alarm.getTime() > now.getTime() && alarm.getTime() < end.getTime()) alarms.push(alarm);
  }
  return alarms.sort((first, second) => first.getTime() - second.getTime());
}

