import assert from 'node:assert/strict';
import { calculateProfileMonthStats, computeShiftHoursWithOverride, computeOvertimeHours } from '../src/utils/patternEngine';
import { generateIcsCalendar } from '../src/utils/icsExport';
import type { DayOverride, Shift, ShiftProfile } from '../src/types';
import { nextJalaliDate } from '../src/utils/jalali';

assert.deepEqual(nextJalaliDate({ year: 1405, month: 1, day: 31 }), { year: 1405, month: 2, day: 1 });
assert.deepEqual(nextJalaliDate({ year: 1405, month: 7, day: 30 }), { year: 1405, month: 8, day: 1 });
assert.deepEqual(nextJalaliDate({ year: 1405, month: 12, day: 29 }), { year: 1406, month: 1, day: 1 });

const profile: ShiftProfile = {
  id: 'test', name: 'Test', personName: 'Test', companyName: '', isSelf: true,
  color: '#000', startYear: 1405, startMonth: 1, startDay: 1, updatedAt: '',
  patternSteps: [{ id: 'day', title: 'Day', type: 'day', durationDays: 1, startTime: '08:00', endTime: '16:00', color: '#000' }],
};
const override: DayOverride = {
  id: 'override', profileId: 'test', jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 1,
  type: 'custom_shift', startTime: '10:00', endTime: '14:00', createdAt: '',
};
const shift: Shift = {
  id: 'shift', title: 'Day', date: '2026-03-21', jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 1,
  startTime: '08:00', endTime: '16:00', type: 'morning', workplace: '', notes: '',
  status: 'planned', createdAt: '', updatedAt: '',
};

assert.equal(calculateProfileMonthStats(profile, 1405, 1).totalHours, 248);
assert.equal(calculateProfileMonthStats(profile, 1405, 1, [override]).totalHours, 244);
assert.equal(computeShiftHoursWithOverride(profile.patternSteps[0], override), 4);
assert.equal(computeShiftHoursWithOverride(profile.patternSteps[0]), 8);
assert.equal(computeShiftHoursWithOverride(profile.patternSteps[0], { ...override, startTime: '22:00', endTime: '06:00' }), 8);
const takeSwap: DayOverride = { ...override, type: 'swap', swapDirection: 'take_shift', startTime: '10:00', endTime: '14:00' };
assert.equal(computeShiftHoursWithOverride(profile.patternSteps[0], takeSwap), 4);
assert.equal(calculateProfileMonthStats(profile, 1405, 1, [takeSwap]).totalHours, 244);
assert.equal(computeShiftHoursWithOverride(profile.patternSteps[0], { ...takeSwap, swapDirection: 'give_and_take', startTime: '22:00', endTime: '06:00' }), 8);
assert.equal(computeShiftHoursWithOverride(profile.patternSteps[0], { ...takeSwap, swapDirection: 'give_shift' }), 0);
assert.equal(computeShiftHoursWithOverride(profile.patternSteps[0], { ...takeSwap, startTime: undefined, endTime: undefined }, 'عصر'), 8);
const leave: DayOverride = { ...override, type: 'leave', leaveType: 'hourly', hourlyLeaveHours: 2, startTime: undefined, endTime: undefined };
assert.equal(calculateProfileMonthStats(profile, 1405, 1, [leave]).totalHours, 246);
const combinedLeave = { ...leave, overtimeHours: 3 };
const combinedStats = calculateProfileMonthStats(profile, 1405, 1, [combinedLeave]);
assert.equal(combinedStats.totalHours, 249);
assert.equal(combinedStats.totalOvertimeHours, 3);
assert.equal(combinedStats.hourlyLeaveHours, 2);
const offProfile: ShiftProfile = { ...profile, patternSteps: [{ ...profile.patternSteps[0], type: 'off', startTime: '', endTime: '' }] };
const overtime: DayOverride = { ...override, type: 'overtime', overtimeHours: 2 };
assert.equal(computeOvertimeHours(overtime), 2);
assert.equal(computeOvertimeHours({ ...overtime, overtimeHours: undefined, startTime: '22:00', endTime: '01:00' }), 3);
assert.equal(calculateProfileMonthStats(profile, 1405, 1, [overtime]).totalHours, 250);
assert.equal(calculateProfileMonthStats(offProfile, 1405, 1, [overtime]).totalHours, 2);
const mission: DayOverride = { ...override, type: 'mission', missionType: 'hourly', missionHours: 3, startTime: undefined, endTime: undefined };
assert.equal(calculateProfileMonthStats(offProfile, 1405, 1, [mission]).totalHours, 3);
const calendar = generateIcsCalendar(profile, 1405, [override], [shift]);
assert.match(calendar, /DTSTART;TZID=Asia\/Tehran:20260321T100000/);
assert.match(calendar, /DTEND;TZID=Asia\/Tehran:20260321T140000/);
const annualLeave: DayOverride = { ...override, type: 'leave', leaveType: 'annual' };
assert.doesNotMatch(generateIcsCalendar(profile, 1405, [annualLeave], [shift]), /UID:shift-test-1405-01-01@/);
assert.doesNotMatch(generateIcsCalendar(profile, 1405, [leave], [shift]), /UID:shift-test-1405-01-01@/);
const noTimeProfile: ShiftProfile = { ...profile, patternSteps: [{ ...profile.patternSteps[0], startTime: '', endTime: '' }] };
assert.doesNotMatch(generateIcsCalendar(noTimeProfile, 1405, [], []), /BEGIN:VEVENT/);
console.log('Calendar regression tests passed');
