import { GroupRosterConfig, GroupShiftKind, ShiftGroup, Shift } from '../types';
import {
  JalaliDateObj,
  jalaliToGregorian,
  getDaysInJalaliMonth,
  gregorianToJalali,
  toPersianDigits,
} from './jalali';

export const PRESET_PATTERNS: Record<
  string,
  {
    id: string;
    name: string;
    description: string;
    cycleLength: number;
    sequence: GroupShiftKind[];
    defaultOffsets: number[]; // For groups
  }
> = {
  '2D_2N_4OFF': {
    id: '2D_2N_4OFF',
    name: '۲ روزکار / ۲ شب‌کار / ۴ استراحت (چرخه ۸ روزه)',
    description: 'استانداردترین الگوی ۱۲ ساعته ۴ گروهی (پوشش ۲۴ ساعته کامل بدون خلاء)',
    cycleLength: 8,
    sequence: ['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF'],
    defaultOffsets: [0, 6, 4, 2], // Ensures exact 1 day, 1 night, 2 off every single day
  },
  '4D_4N_4OFF': {
    id: '4D_4N_4OFF',
    name: '۴ روزکار / ۴ شب‌کار / ۴ استراحت (چرخه ۱۲ روزه)',
    description: 'الگوی شیفت‌های ۴ روزه متوالی در صنایع نفت، گاز و پتروشیمی',
    cycleLength: 12,
    sequence: [
      'DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H',
      'NIGHT_12H', 'NIGHT_12H', 'NIGHT_12H', 'NIGHT_12H',
      'OFF', 'OFF', 'OFF', 'OFF'
    ],
    defaultOffsets: [0, 8, 4, 0],
  },
  '1D_1N_2OFF': {
    id: '1D_1N_2OFF',
    name: '۱ روزکار / ۱ شب‌کار / ۲ استراحت (چرخه ۴ روزه)',
    description: 'الگوی چرخش سریع روز و شب (بیمارستان‌ها، حراست و کارگاه‌ها)',
    cycleLength: 4,
    sequence: ['DAY_12H', 'NIGHT_12H', 'OFF', 'OFF'],
    defaultOffsets: [0, 1, 2, 3],
  },
  '3D_3N_3OFF': {
    id: '3D_3N_3OFF',
    name: '۳ روزکار / ۳ شب‌کار / ۳ استراحت (چرخه ۹ روزه)',
    description: 'الگوی شیفت‌های ۳ روزه ۱۲ ساعته متوالی',
    cycleLength: 9,
    sequence: ['DAY_12H', 'DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF'],
    defaultOffsets: [0, 3, 6, 0],
  },
  '2D_2N_2OFF': {
    id: '2D_2N_2OFF',
    name: '۲ روزکار / ۲ شب‌کار / ۲ استراحت (چرخه ۶ روزه)',
    description: 'الگوی چرخشی متراکم برای دوره‌های کاری فشرده',
    cycleLength: 6,
    sequence: ['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF'],
    defaultOffsets: [0, 4, 2, 0],
  },
  '24_48': {
    id: '24_48',
    name: '۲۴ ساعت کار / ۴۸ ساعت استراحت (چرخه ۳ روزه)',
    description: 'الگوی شیفت‌های ۲۴ ساعته آتش‌نشانی، بیمارستان و اورژانس',
    cycleLength: 3,
    sequence: ['DAY_12H', 'OFF', 'OFF'],
    defaultOffsets: [0, 1, 2, 0],
  },
  '24_72': {
    id: '24_72',
    name: '۲۴ ساعت کار / ۷۲ ساعت استراحت (چرخه ۴ روزه)',
    description: 'الگوی شیفت‌های امدادی و نگهبانی با استراحت طولانی',
    cycleLength: 4,
    sequence: ['DAY_12H', 'OFF', 'OFF', 'OFF'],
    defaultOffsets: [0, 1, 2, 3],
  },
  '12_24_12_48': {
    id: '12_24_12_48',
    name: '۱۲ روزکار / ۲۴ آف / ۱۲ شب‌کار / ۴۸ آف (چرخه ۴ روزه)',
    description: 'الگوی متناوب روز و شب با فاصله زمانی منظم',
    cycleLength: 4,
    sequence: ['DAY_12H', 'OFF', 'NIGHT_12H', 'OFF'],
    defaultOffsets: [0, 1, 2, 3],
  },
  'DAY_ONLY': {
    id: 'DAY_ONLY',
    name: 'روزکار ثابت (شنبه تا پنج‌شنبه روزکار، جمعه استراحت)',
    description: 'الگوی شیفت‌های ثابت روزانه و اداری',
    cycleLength: 7,
    sequence: ['DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H', 'OFF'],
    defaultOffsets: [0, 0, 0, 0],
  },
};

export const DEFAULT_GROUPS: ShiftGroup[] = [
  {
    id: 'group-a',
    name: 'گروه الف (A)',
    color: '#2563eb', // Blue
    members: ['علی رضایی', 'رضا عظیمی', 'حسین کریمی'],
    patternOffset: 0,
  },
  {
    id: 'group-b',
    name: 'گروه ب (B)',
    color: '#0d9488', // Teal
    members: ['مهدی احمدی', 'سعید اسکندری', 'محمد حسینی'],
    patternOffset: 6,
  },
  {
    id: 'group-c',
    name: 'گروه ج (C)',
    color: '#d97706', // Amber
    members: ['امیر موسوی', 'وحید رحمانی', 'صادق مرادی'],
    patternOffset: 4,
  },
  {
    id: 'group-d',
    name: 'گروه د (D)',
    color: '#7c3aed', // Purple
    members: ['پیمان کاظمی', 'جواد ابراهیمی', 'فرزاد شریفی'],
    patternOffset: 2,
  },
];

export const DEFAULT_ROSTER_CONFIG: GroupRosterConfig = {
  patternId: '2D_2N_4OFF',
  patternSequence: PRESET_PATTERNS['2D_2N_4OFF'].sequence,
  dayShiftStart: '07:00',
  dayShiftEnd: '19:00',
  nightShiftStart: '19:00',
  nightShiftEnd: '07:00',
  baseYear: 1404,
  baseMonth: 1,
  baseDay: 1,
  groups: DEFAULT_GROUPS,
  overrides: {},
};

/**
 * Calculates day difference between two Jalali dates
 */
export function getJalaliDaysDiff(from: JalaliDateObj, to: JalaliDateObj): number {
  const gFrom = jalaliToGregorian(from.year, from.month, from.day);
  const gTo = jalaliToGregorian(to.year, to.month, to.day);
  const diffTime = gTo.getTime() - gFrom.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Gets the shift kind for a specific group on a specific Jalali date
 */
export function getGroupShiftForDate(
  config: GroupRosterConfig,
  group: ShiftGroup,
  targetDate: JalaliDateObj
): GroupShiftKind {
  const dateKey = `${targetDate.year}-${String(targetDate.month).padStart(2, '0')}-${String(targetDate.day).padStart(2, '0')}_${group.id}`;
  if (config.overrides && config.overrides[dateKey]) {
    return config.overrides[dateKey];
  }

  const baseDate: JalaliDateObj = {
    year: config.baseYear,
    month: config.baseMonth,
    day: config.baseDay,
  };

  const daysDiff = getJalaliDaysDiff(baseDate, targetDate);
  // Support per-group custom sequence or per-group patternId, fallback to global config patternSequence
  let seq = config.patternSequence;
  if (group.customSequence && group.customSequence.length > 0) {
    seq = group.customSequence;
  } else if (group.patternId && PRESET_PATTERNS[group.patternId]) {
    seq = PRESET_PATTERNS[group.patternId].sequence;
  }

  const cycleLen = seq.length;

  if (cycleLen === 0) return 'OFF';

  // calculate modulo taking offset into account (supports negative day diffs)
  const offset = group.patternOffset || 0;
  const rawIdx = (daysDiff + offset) % cycleLen;
  const normalizedIdx = (rawIdx + cycleLen) % cycleLen;

  return seq[normalizedIdx] || 'OFF';
}

/**
 * Formats a shift kind to a readable Persian title and meta
 */
export function getShiftKindMeta(
  kind: GroupShiftKind,
  config: GroupRosterConfig = DEFAULT_ROSTER_CONFIG
): {
  label: string;
  shortLabel: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
  hours: number;
  timeRange: string;
  bgColor: string;
  textColor: string;
} {
  switch (kind) {
    case 'DAY_12H':
      return {
        label: 'روزکار (۱۲ ساعته)',
        shortLabel: 'روز',
        badgeBg: 'bg-amber-100 dark:bg-amber-950/70',
        badgeText: 'text-amber-800 dark:text-amber-300',
        borderColor: 'border-amber-400 dark:border-amber-700',
        bgColor: '#fef3c7',
        textColor: '#92400e',
        hours: 12,
        timeRange: `${config?.dayShiftStart || '07:00'} تا ${config?.dayShiftEnd || '19:00'}`,
      };
    case 'NIGHT_12H':
      return {
        label: 'شب‌کار (۱۲ ساعته)',
        shortLabel: 'شب',
        badgeBg: 'bg-indigo-100 dark:bg-indigo-950/70',
        badgeText: 'text-indigo-800 dark:text-indigo-300',
        borderColor: 'border-indigo-400 dark:border-indigo-700',
        bgColor: '#e0e7ff',
        textColor: '#3730a3',
        hours: 12,
        timeRange: `${config?.nightShiftStart || '19:00'} تا ${config?.nightShiftEnd || '07:00'}`,
      };
    case 'OFF':
    default:
      return {
        label: 'استراحت / آف',
        shortLabel: 'آف',
        badgeBg: 'bg-slate-100 dark:bg-slate-800/80',
        badgeText: 'text-slate-600 dark:text-slate-400',
        borderColor: 'border-slate-200 dark:border-slate-700',
        bgColor: '#f1f5f9',
        textColor: '#475569',
        hours: 0,
        timeRange: 'تعطیل',
      };
  }
}

/**
 * Calculates monthly statistics for all groups
 */
export function calculateMonthStatsForGroup(
  config: GroupRosterConfig,
  group: ShiftGroup,
  year: number,
  month: number
): {
  totalDayShifts: number;
  totalNightShifts: number;
  totalOffDays: number;
  totalHours: number;
  totalShifts: number;
} {
  const daysInMonth = getDaysInJalaliMonth(year, month);
  let dayShifts = 0;
  let nightShifts = 0;
  let offDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const shift = getGroupShiftForDate(config, group, { year, month, day });
    if (shift === 'DAY_12H') dayShifts++;
    else if (shift === 'NIGHT_12H') nightShifts++;
    else offDays++;
  }

  const totalShifts = dayShifts + nightShifts;
  const totalHours = totalShifts * 12;

  return {
    totalDayShifts: dayShifts,
    totalNightShifts: nightShifts,
    totalOffDays: offDays,
    totalHours,
    totalShifts,
  };
}

/**
 * Generates personal Shift objects for a chosen group for an entire month
 * to easily insert into the user's personal Shiftyar shifts!
 */
export function generatePersonalShiftsFromGroup(
  config: GroupRosterConfig,
  group: ShiftGroup,
  year: number,
  month: number
): Omit<Shift, 'id' | 'createdAt' | 'updatedAt'>[] {
  const daysInMonth = getDaysInJalaliMonth(year, month);
  const result: Omit<Shift, 'id' | 'createdAt' | 'updatedAt'>[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const targetDate: JalaliDateObj = { year, month, day };
    const shiftKind = getGroupShiftForDate(config, group, targetDate);

    if (shiftKind === 'OFF') continue; // Don't generate off days

    const gDate = jalaliToGregorian(year, month, day);
    const dateIso = gDate.toISOString().split('T')[0];

    if (shiftKind === 'DAY_12H') {
      result.push({
        title: `شیفت روزکار ۱۲ ساعته (${group.name})`,
        date: dateIso,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        startTime: config.dayShiftStart,
        endTime: config.dayShiftEnd,
        type: 'morning',
        workplace: 'نوبت‌کاری ۴ گروهی ۱۲ ساعته',
        notes: `اعضای شیفت: ${group.members.join('، ')}`,
        status: 'planned',
      });
    } else if (shiftKind === 'NIGHT_12H') {
      result.push({
        title: `شیفت شب‌کار ۱۲ ساعته (${group.name})`,
        date: dateIso,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        startTime: config.nightShiftStart,
        endTime: config.nightShiftEnd,
        type: 'night',
        workplace: 'نوبت‌کاری ۴ گروهی ۱۲ ساعته',
        notes: `اعضای شیفت: ${group.members.join('، ')}`,
        status: 'planned',
      });
    }
  }

  return result;
}
