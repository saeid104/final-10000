import { getDaysInJalaliMonth } from './jalali';
import type { CalendarEvent } from './holidays';

const UPDATE_URL = 'https://raw.githubusercontent.com/saeid104/final-10000/main/public/calendar-updates.json';
const CACHE_KEY = 'shiftyar_calendar_updates_v1';

interface YearUpdate {
  source: string;
  reviewedAt: string;
  events: CalendarEvent[];
}

interface CalendarUpdate {
  version: number;
  years: Record<string, YearUpdate>;
}

export function validateCalendarUpdate(value: unknown): CalendarUpdate | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const data = value as CalendarUpdate;
  if (!Number.isSafeInteger(data.version) || data.version < 1 || !data.years || typeof data.years !== 'object' || Array.isArray(data.years)) return undefined;
  const years = Object.entries(data.years);
  if (years.length > 40) return undefined;
  for (const [key, entry] of years) {
    const year = Number(key);
    if (!/^14\d\d$/.test(key) || !entry || typeof entry.source !== 'string' || !/^https:\/\//.test(entry.source) || entry.source.length > 500 ||
        typeof entry.reviewedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.reviewedAt) || !Array.isArray(entry.events) || entry.events.length < 10 || entry.events.length > 150) return undefined;
    for (const event of entry.events) {
      if (!event || !Number.isInteger(event.month) || event.month < 1 || event.month > 12 || !Number.isInteger(event.day) ||
          event.day < 1 || event.day > getDaysInJalaliMonth(year, event.month) || typeof event.title !== 'string' ||
          !event.title.trim() || event.title.length > 300 || typeof event.isHoliday !== 'boolean') return undefined;
    }
  }
  return data;
}

let current: CalendarUpdate | undefined;
try {
  const saved = localStorage.getItem(CACHE_KEY);
  if (saved) current = validateCalendarUpdate(JSON.parse(saved));
} catch {
  current = undefined;
}

export function getCalendarYearUpdate(year: number): YearUpdate | undefined {
  return current?.years[String(year)];
}

export async function refreshCalendarUpdates(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(UPDATE_URL, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) return false;
    const text = await response.text();
    if (text.length > 300000) return false;
    const incoming = validateCalendarUpdate(JSON.parse(text));
    if (!incoming || (current && incoming.version <= current.version)) return false;
    current = incoming;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(incoming));
    } catch {}
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
