import type { DayOverride, ShiftAlarmConfig, ShiftProfile } from '../types';
import { jalaliToGregorian, type JalaliDateObj } from './jalali';
import { resolveShiftForDate } from './patternEngine';

export function calculateShiftAlarm(
  profile: ShiftProfile,
  date: JalaliDateObj,
  overrides: DayOverride[],
  minutesBefore: Pick<ShiftAlarmConfig, 'morningWakeupMinutesBefore' | 'eveningWakeupMinutesBefore' | 'nightWakeupMinutesBefore'>,
): Date | null {
  const resolved = resolveShiftForDate(profile, date, overrides);
  if (!resolved.isWorkDay || resolved.isOff) return null;
  const override = resolved.override;
  if (override && ['overtime', 'hourly_work', 'mission', 'swap', 'custom_shift'].includes(override.type) && !override.startTime) return null;
  if (override?.type === 'leave' && override.leaveType === 'hourly') return null;
  const start = override?.startTime || resolved.step.startTime;
  if (!start || !/^([01]?\d|2[0-3]):[0-5]\d$/.test(start)) return null;
  const [hour, minute] = start.split(':').map(Number);
  const title = resolved.displayTitle.toLowerCase();
  const stepType = resolved.step.type;
  const offset = title.includes('شب') || (!override?.shiftTitle && stepType === 'night')
    ? minutesBefore.nightWakeupMinutesBefore
    : title.includes('عصر') || (!override?.shiftTitle && stepType === 'evening')
      ? minutesBefore.eveningWakeupMinutesBefore
      : minutesBefore.morningWakeupMinutesBefore;
  if (!Number.isFinite(offset) || offset < 0) return null;
  const result = jalaliToGregorian(date.year, date.month, date.day);
  result.setHours(hour, minute, 0, 0);
  result.setMinutes(result.getMinutes() - offset);
  return result;
}

