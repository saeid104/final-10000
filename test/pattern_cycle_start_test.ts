import assert from 'node:assert/strict';
import { getCycleStartForDay, PRESET_PATTERN_TEMPLATES, resolveShiftForDate } from '../src/utils/patternEngine';
import type { ShiftProfile } from '../src/types';

const today = { year: 1405, month: 1, day: 2 };
const steps = PRESET_PATTERN_TEMPLATES.find(template => template.id === '2D_2N_4OFF')!.steps;

for (let index = 0; index < 8; index++) {
  const start = getCycleStartForDay(today, index);
  const profile: ShiftProfile = {
    id: 'test',
    name: 'test',
    personName: 'test',
    companyName: '',
    isSelf: false,
    color: '#000000',
    startYear: start.year,
    startMonth: start.month,
    startDay: start.day,
    patternSteps: steps,
    updatedAt: '',
  };
  const resolved = resolveShiftForDate(profile, today, []);
  assert.equal(resolved.dayIndexInStep, index);
  assert.equal(resolved.step.type, index < 2 ? 'day' : index < 4 ? 'night' : 'off');
}

assert.deepEqual(getCycleStartForDay(today, 2), { year: 1404, month: 12, day: 29 });
console.log('Pattern cycle start tests passed');
