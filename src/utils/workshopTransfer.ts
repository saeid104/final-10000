import type { DayOverride, WorkshopDayOverride } from '../types';

export function makePersonalLeave(
  source: WorkshopDayOverride,
  profileId: string,
  existing: DayOverride[],
  id: string,
  createdAt: string,
): DayOverride {
  if (source.type !== 'leave' || !source.leaveType || !profileId) throw new Error('invalid');
  if (source.leaveType === 'hourly' && (!Number.isFinite(source.hourlyLeaveHours) || (source.hourlyLeaveHours ?? 0) <= 0)) throw new Error('invalid');
  if (existing.some(item => item.profileId === profileId && Number(item.jalaliYear) === Number(source.jalaliYear) && Number(item.jalaliMonth) === Number(source.jalaliMonth) && Number(item.jalaliDay) === Number(source.jalaliDay))) throw new Error('conflict');
  return {
    id, profileId, jalaliYear: source.jalaliYear, jalaliMonth: source.jalaliMonth,
    jalaliDay: source.jalaliDay, type: 'leave', leaveType: source.leaveType,
    hourlyLeaveHours: source.leaveType === 'hourly' ? source.hourlyLeaveHours : undefined,
    dailyNoteText: source.notes, createdAt,
  };
}
