import assert from 'node:assert/strict';
import { calculateShiftAlarm } from '../src/utils/shiftAlarmPlan';
import type { DayOverride, ShiftProfile } from '../src/types';

const profile: ShiftProfile = { id: 'a', name: 'A', personName: 'A', companyName: '', isSelf: true, color: '#000', startYear: 1405, startMonth: 1, startDay: 1, updatedAt: '', patternSteps: [{ id: 'day', title: 'روز', type: 'day', durationDays: 1, startTime: '00:30', endTime: '08:30', color: '#000' }] };
const date = { year: 1405, month: 1, day: 1 };
const config = { morningWakeupMinutesBefore: 60, eveningWakeupMinutesBefore: 45, nightWakeupMinutesBefore: 90 };
const result = calculateShiftAlarm(profile, date, [], config);
assert.ok(result);
assert.equal(result.getFullYear(), 2026);
assert.equal(result.getMonth(), 2);
assert.equal(result.getDate(), 20);
assert.equal(result.getHours(), 23);
assert.equal(result.getMinutes(), 30);
const leave: DayOverride = { id: 'x', profileId: 'a', jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 1, type: 'leave', leaveType: 'annual', createdAt: '' };
assert.equal(calculateShiftAlarm(profile, date, [leave], config), null);
assert.equal(calculateShiftAlarm(profile, date, [{ ...leave, type: 'overtime' }], config), null);
console.log('Shift alarm planning tests passed');

