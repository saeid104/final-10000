import assert from 'node:assert/strict';
import { getEventForDay, getHolidayForDay } from '../src/utils/holidays';
import { getDaysInJalaliMonth, gregorianToJalali, jalaliToGregorian } from '../src/utils/jalali';

assert.deepEqual(gregorianToJalali(2026, 3, 21), { year: 1405, month: 1, day: 1 });
assert.deepEqual(gregorianToJalali(2027, 3, 20), { year: 1405, month: 12, day: 29 });
assert.equal(jalaliToGregorian(1405, 12, 29).getDate(), 20);
assert.equal(getHolidayForDay(12, 30, 1405), undefined);
assert.equal(getHolidayForDay(12, 30, 1403)?.title, getEventForDay(12, 30, 1403)?.title);
assert.match(getEventForDay(2, 9, 1405)?.title ?? '', /امام رضا/);
assert.match(getEventForDay(7, 24, 1405)?.title ?? '', /روز پرستار/);
for (const day of [6, 8, 10]) assert.match(getEventForDay(12, day, 1405)?.title ?? '', /شب قدر/);
assert.match(getHolidayForDay(9, 21, 1406)?.title ?? '', /روز پدر/);
assert.equal(getHolidayForDay(9, 22, 1406), undefined);

const expectedHolidays1405 = [
  '01-01', '01-02', '01-03', '01-04', '01-12', '01-13', '01-25',
  '03-06', '03-14', '03-15', '04-03', '04-04', '05-13', '05-21',
  '05-22', '05-30', '06-08', '08-22', '10-02', '10-16', '11-04',
  '11-22', '12-09', '12-19', '12-20', '12-29',
];
const actualHolidays1405: string[] = [];
for (let month = 1; month <= 12; month++) {
  for (let day = 1; day <= getDaysInJalaliMonth(1405, month); day++) {
    if (getHolidayForDay(month, day, 1405)) actualHolidays1405.push(`${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }
}
assert.deepEqual(actualHolidays1405, expectedHolidays1405);
const expectedHolidays1406 = [
  '01-01', '01-02', '01-03', '01-04', '01-12', '01-13', '01-14',
  '02-27', '03-04', '03-14', '03-15', '03-24', '03-25', '05-03',
  '05-11', '05-12', '05-20', '05-29', '08-11', '09-21', '10-05',
  '10-23', '11-22', '11-28', '12-08', '12-09', '12-29',
];
const actualHolidays1406: string[] = [];
for (let month = 1; month <= 12; month++) {
  for (let day = 1; day <= getDaysInJalaliMonth(1406, month); day++) {
    if (getHolidayForDay(month, day, 1406)) actualHolidays1406.push(`${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }
}
assert.deepEqual(actualHolidays1406, expectedHolidays1406);

const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: 'numeric', day: 'numeric' });
for (let date = new Date(2026, 2, 21, 12); date < new Date(2037, 2, 21, 12); date.setDate(date.getDate() + 1)) {
  const parts = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, Number(part.value)]));
  const jalali = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  assert.deepEqual(jalali, { year: parts.year, month: parts.month, day: parts.day });
  assert.ok(jalali.day <= getDaysInJalaliMonth(jalali.year, jalali.month));
  const converted = jalaliToGregorian(jalali.year, jalali.month, jalali.day);
  assert.deepEqual([converted.getFullYear(), converted.getMonth(), converted.getDate()], [date.getFullYear(), date.getMonth(), date.getDate()]);
}

console.log('Calendar consistency checks passed');
