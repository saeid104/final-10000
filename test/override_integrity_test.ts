import assert from 'node:assert/strict';
import { findRelatedOverrideIds, prepareOverridesForSave } from '../src/utils/overrideIntegrity';
import type { DayOverride } from '../src/types';

const base: DayOverride = { id: 'a', profileId: 'a', jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 1, type: 'swap', swapPartnerProfileId: 'b', createdAt: '' };
const unrelated: DayOverride = { ...base, id: 'b', profileId: 'b', type: 'leave', swapPartnerProfileId: undefined };
const otherDate: DayOverride = { ...base, id: 'c', profileId: 'c', jalaliDay: 2, swapPartnerProfileId: 'a' };
assert.deepEqual(findRelatedOverrideIds('a', [base, unrelated, otherDate]), ['a']);
const replacement: DayOverride = { ...base, type: 'note', swapPartnerProfileId: undefined };
const saved = prepareOverridesForSave(replacement, [base, unrelated, otherDate]);
assert.ok(saved.some((item) => item.id === 'b' && item.type === 'leave'));
assert.ok(saved.some((item) => item.id === 'c'));
const partner: DayOverride = { ...base, id: 'b', profileId: 'b', swapPartnerProfileId: 'a' };
assert.deepEqual(new Set(findRelatedOverrideIds('a', [base, partner])), new Set(['a', 'b']));
console.log('Override deletion and preservation tests passed');

