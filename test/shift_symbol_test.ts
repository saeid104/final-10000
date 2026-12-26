import assert from 'node:assert/strict';
import type { DayOverride, ShiftProfile } from '../src/types';
import { resolveShiftForDate } from '../src/utils/patternEngine';
import { getShiftSymbol } from '../src/utils/shiftSymbol';

const date = { year: 1405, month: 1, day: 1 };
const profile: ShiftProfile = {
  id: 'test', name: 'Test', personName: 'Test', companyName: '', isSelf: true,
  color: '#000', startYear: 1405, startMonth: 1, startDay: 1, updatedAt: '',
  patternSteps: [{ id: 'night', title: 'شب', type: 'night', durationDays: 1, startTime: '20:00', endTime: '08:00', color: '#000' }],
};
const override: DayOverride = {
  id: 'override', profileId: 'test', jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 1,
  type: 'swap', createdAt: '',
};
const symbol = (change?: DayOverride) => getShiftSymbol(resolveShiftForDate(profile, date, change ? [change] : []));

assert.equal(symbol(), 'night');
assert.equal(symbol({ ...override, swapDirection: 'give_shift' }), 'off');
assert.equal(symbol({ ...override, swapDirection: 'take_shift', shiftTitle: 'روزکار' }), 'day');
assert.equal(symbol({ ...override, swapDirection: 'take_shift', shiftTitle: 'عصرکار' }), 'evening');
assert.equal(symbol({ ...override, swapDirection: 'take_shift', shiftTitle: '۲۴ ساعته' }), '24h');
assert.equal(symbol({ ...override, swapDirection: 'take_shift', shiftTitle: 'شبانه‌روزی' }), '24h');
assert.equal(symbol({ ...override, type: 'leave', leaveType: 'hourly' }), 'leave');
assert.equal(symbol({ ...override, type: 'overtime' }), 'overtime');
assert.equal(symbol({ ...override, type: 'mission' }), 'mission');
assert.equal(symbol({ ...override, type: 'hourly_work' }), 'hourly');
console.log('Shift symbol tests passed');
