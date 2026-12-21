import assert from 'node:assert/strict';
import { makePersonalLeave } from '../src/utils/workshopTransfer';
import type { WorkshopDayOverride } from '../src/types';

const source: WorkshopDayOverride = { id: 'w1', workshopId: 'w', staffId: 's', staffName: 'S', jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 2, type: 'leave', leaveType: 'hourly', hourlyLeaveHours: 2, notes: 'یادداشت', createdAt: '' };
const result = makePersonalLeave(source, 'p', [], 'personal', 'now');
assert.equal(result.profileId, 'p');
assert.equal(result.hourlyLeaveHours, 2);
assert.equal(result.dailyNoteText, 'یادداشت');
assert.throws(() => makePersonalLeave(source, 'p', [result], 'another', 'now'), /conflict/);
assert.throws(() => makePersonalLeave({ ...source, hourlyLeaveHours: undefined }, 'p', [], 'another', 'now'), /invalid/);
assert.throws(() => makePersonalLeave({ ...source, type: 'swap' }, 'p', [], 'another', 'now'), /invalid/);
assert.equal(source.id, 'w1');
console.log('Workshop transfer tests passed');
