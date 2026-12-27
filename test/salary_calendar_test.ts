import assert from 'node:assert/strict';
import { getSalaryCalendarStats } from '../src/utils/salaryCalendarStats';
import type { DayOverride, ShiftProfile } from '../src/types';

const profile: ShiftProfile = {
  id: 'salary-test', name: 'Test', personName: 'Test', companyName: '', isSelf: true,
  color: '#000', startYear: 1405, startMonth: 1, startDay: 1, updatedAt: '',
  patternSteps: [{ id: 'off', title: 'Off', type: 'off', durationDays: 1, startTime: '', endTime: '', color: '#000' }],
};

const hourlyLeave: DayOverride = {
  id: 'leave', profileId: profile.id, jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 1,
  type: 'leave', leaveType: 'hourly', hourlyLeaveHours: 2, createdAt: '',
};

const offMonth = getSalaryCalendarStats(1405, 1, profile, []);
assert.equal(offMonth.hasCalendarData, true);
assert.equal(offMonth.totalWorkDays, 0);
assert.equal(offMonth.totalOffDays, 31);

const leaveOnOff = getSalaryCalendarStats(1405, 1, profile, [hourlyLeave]);
assert.equal(leaveOnOff.totalWorkDays, 0);
assert.equal(leaveOnOff.totalOffDays, 31);

const overtime: DayOverride = { ...hourlyLeave, id: 'overtime', type: 'overtime', overtimeHours: 2 };
const overtimeOnOff = getSalaryCalendarStats(1405, 1, profile, [overtime]);
assert.equal(overtimeOnOff.totalWorkDays, 1);
assert.equal(overtimeOnOff.totalOvertimeHours, 2);
assert.equal(overtimeOnOff.totalHolidayWorkHours, 0);
const leaveAndOvertimeOnOff = getSalaryCalendarStats(1405, 1, profile, [{ ...hourlyLeave, overtimeHours: 2 }]);
assert.equal(leaveAndOvertimeOnOff.totalWorkDays, 1);
assert.equal(leaveAndOvertimeOnOff.totalOffDays, 30);
assert.equal(leaveAndOvertimeOnOff.totalOvertimeHours, 2);

assert.equal(getSalaryCalendarStats(1405, 1, null, []).hasCalendarData, false);
assert.equal(getSalaryCalendarStats(1405, 1, { ...profile, patternSteps: [] }, []).hasCalendarData, false);

console.log('Salary calendar tests passed');
