import type { ResolvedDayShift } from './patternEngine';

export type ShiftSymbol = 'leave' | 'overtime' | 'mission' | 'off' | '24h' | 'evening' | 'night' | 'duty' | 'hourly' | 'day' | 'unknown';

export function getShiftSymbol(shift: ResolvedDayShift): ShiftSymbol {
  const type = shift.override?.type;
  if (type === 'leave' || shift.isLeave) return 'leave';
  if (type === 'overtime') return 'overtime';
  if (type === 'mission') return 'mission';
  if (type === 'hourly_work') return 'hourly';
  if (shift.isOff || shift.shortCode === 'ا') return 'off';
  if (shift.shortCode === '۲۴' || shift.shortCode === '24') return '24h';
  if (shift.shortCode === 'ع') return 'evening';
  if (shift.shortCode === 'ش') return 'night';
  if (/کشیک|نگهبان|حراست/.test(shift.displayTitle)) return 'duty';
  if (shift.shortCode === 'ر') return 'day';
  return 'unknown';
}
