import assert from 'node:assert/strict';
import type { ShiftPatternStep, ShiftProfile } from '../src/types';
import { resolveShiftForDate } from '../src/utils/patternEngine';
import { getSalaryCalendarStats } from '../src/utils/salaryCalendarStats';
import { calculateShiftAlarm } from '../src/utils/shiftAlarmPlan';
import { backupToStorage } from '../src/utils/backupStorage';

const oldStep: ShiftPatternStep = { id: 'old', title: 'روزکار', type: 'day', durationDays: 1, startTime: '07:00', endTime: '19:00', color: '#000000' };
const newStep: ShiftPatternStep = { id: 'new', title: 'استراحت', type: 'off', durationDays: 1, startTime: '', endTime: '', color: '#000000' };
const profile: ShiftProfile = {
  id: 'person', name: 'person', personName: 'person', companyName: '', isSelf: false, color: '#000000',
  startYear: 1405, startMonth: 2, startDay: 1, patternSteps: [newStep], updatedAt: '',
  patternHistory: [
    { effectiveDate: null, startYear: 1405, startMonth: 1, startDay: 1, patternSteps: [oldStep] },
    { effectiveDate: { year: 1405, month: 2, day: 1 }, startYear: 1405, startMonth: 2, startDay: 1, patternSteps: [newStep] },
  ],
};
const before = { year: 1405, month: 1, day: 31 };
const after = { year: 1405, month: 2, day: 1 };
assert.equal(resolveShiftForDate(profile, before, []).step.type, 'day');
assert.equal(resolveShiftForDate(profile, after, []).step.type, 'off');
assert.equal(getSalaryCalendarStats(1405, 1, profile, []).totalWorkDays, 31);
assert.equal(getSalaryCalendarStats(1405, 2, profile, []).totalWorkDays, 0);
const offsets = { morningWakeupMinutesBefore: 30, eveningWakeupMinutesBefore: 30, nightWakeupMinutesBefore: 30 };
assert.ok(calculateShiftAlarm(profile, before, [], offsets));
assert.equal(calculateShiftAlarm(profile, after, [], offsets), null);
const backup = backupToStorage({ app: 'ShiftYar', shifts: [], profiles: [profile], dayOverrides: [], rosterConfig: {}, settings: {} });
const restored = JSON.parse(backup.shiftyar_profiles_v1)[0] as ShiftProfile;
assert.equal(resolveShiftForDate(restored, before, []).step.type, 'day');
assert.equal(resolveShiftForDate(restored, after, []).step.type, 'off');
console.log('Pattern history, salary, alarm and backup tests passed');
