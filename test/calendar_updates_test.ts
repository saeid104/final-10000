import assert from 'node:assert/strict';

const storage = new Map<string, string>();
Object.assign(globalThis, { localStorage: {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
} });

async function run() {
  const { validateCalendarUpdate, refreshCalendarUpdates, getCalendarYearUpdate } = await import('../src/utils/calendarUpdates');
  const { getLunarEventsForYear } = await import('../src/utils/holidays');
  const events = Array.from({ length: 10 }, (_, index) => ({ month: 1, day: index + 1, title: `مناسبت ${index + 1}`, isHoliday: index === 0 }));
  const valid = { version: 2, years: { 1405: { source: 'https://example.org/calendar', reviewedAt: '2026-12-26', events } } };
  assert.ok(validateCalendarUpdate(valid));
  assert.equal(validateCalendarUpdate({ ...valid, years: { 1405: { ...valid.years[1405], events: [{ ...events[0], day: 40 }] } } }), undefined);
  Object.assign(globalThis, { fetch: async () => ({ ok: true, text: async () => JSON.stringify(valid) }) });
  assert.equal(await refreshCalendarUpdates(), true);
  assert.equal(getCalendarYearUpdate(1405)?.reviewedAt, '2026-12-26');
  assert.equal(getLunarEventsForYear(1405)[0].title, 'مناسبت 1');
  assert.equal(await refreshCalendarUpdates(), false);
  Object.assign(globalThis, { fetch: async () => ({ ok: true, text: async () => JSON.stringify({ ...valid, version: 1 }) }) });
  assert.equal(await refreshCalendarUpdates(), false);
  assert.equal(getCalendarYearUpdate(1405)?.events[0].title, 'مناسبت 1');
  Object.assign(globalThis, { fetch: async () => ({ ok: true, text: async () => '{invalid' }) });
  assert.equal(await refreshCalendarUpdates(), false);
  Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: () => { throw new Error('storage unavailable'); } } });
  Object.assign(globalThis, { fetch: async () => ({ ok: true, text: async () => JSON.stringify({ ...valid, version: 3 }) }) });
  assert.equal(await refreshCalendarUpdates(), true);
  Object.assign(globalThis, { fetch: async () => { throw new Error('offline'); } });
  assert.equal(await refreshCalendarUpdates(), false);
  assert.equal(getCalendarYearUpdate(1405)?.events[0].title, 'مناسبت 1');
  console.log('Calendar update tests passed');
}

void run();
