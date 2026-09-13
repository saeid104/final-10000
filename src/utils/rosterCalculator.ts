import { GroupRosterConfig, GroupShiftKind, ShiftGroup, Shift, CustomShiftPattern, WorkshopStaffMember, WorkshopDayOverride, Workshop } from '../types';
import {
  JalaliDateObj,
  jalaliToGregorian,
  getDaysInJalaliMonth,
  gregorianToJalali,
  toPersianDigits,
} from './jalali';

export const DEFAULT_WORKSHOPS: Workshop[] = [
  {
    id: 'ws-1',
    name: 'ایستگاه و کارگاه شماره ۱ (واحد فرآیند و تولید)',
    description: 'خطوط اصلی تولید و بهره‌برداری پیوسته',
    managerName: 'مهندس رضایی',
    color: '#2563eb',
    defaultPatternId: '2D_2N_4OFF',
  },
  {
    id: 'ws-2',
    name: 'ایستگاه و کارگاه شماره ۲ (تعمیرات و نگهداری مکانیک و برق)',
    description: 'تعمیرات دوره‌ای، مکانیک، ابزار دقیق و برقی',
    managerName: 'مهندس حسینی',
    color: '#059669',
    defaultPatternId: 'DAY_ONLY',
  },
  {
    id: 'ws-10',
    name: 'ایستگاه شماره ۱۰ (انبار و تدارکات قطعات)',
    description: 'مدیریت موجودی، توزیع قطعات یدکی و لجستیک',
    managerName: 'مهندس اکبری',
    color: '#d97706',
    defaultPatternId: '1D_1N_2OFF',
  },
  {
    id: 'ws-3',
    name: 'ایستگاه شماره ۳ (کنترل کیفیت و آزمایشگاه)',
    description: 'پایش مستمر کیفیت، بازرسی و آزمایشگاه متالورژی',
    managerName: 'دکتر شادمان',
    color: '#7c3aed',
    defaultPatternId: '12_24_12_48',
  },
];

const STORAGE_CUSTOM_PATTERNS_KEY = 'shiftyar_custom_shift_patterns';

export const BUILTIN_SHIFT_PATTERNS: CustomShiftPattern[] = [
  {
    id: '2D_2N_4OFF',
    name: '۲ روزکار / ۲ شب‌کار / ۴ استراحت (۸ روزه استاندارد)',
    description: 'استانداردترین الگوی ۱۲ ساعته نوبت‌کاری (پوشش ۲۴ ساعته کامل)',
    cycleLength: 8,
    sequence: ['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF'],
    dayShiftStart: '07:00',
    dayShiftEnd: '19:00',
    nightShiftStart: '19:00',
    nightShiftEnd: '07:00',
    isBuiltIn: true,
  },
  {
    id: '2D_2N_2OFF',
    name: '۲ روزکار / ۲ شب‌کار / ۲ استراحت (۶ روزه فشرده)',
    description: 'الگوی چرخشی متراکم برای کارگاه‌های با شیفت پیوسته سریع',
    cycleLength: 6,
    sequence: ['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF'],
    dayShiftStart: '07:00',
    dayShiftEnd: '19:00',
    nightShiftStart: '19:00',
    nightShiftEnd: '07:00',
    isBuiltIn: true,
  },
  {
    id: '3D_3N_3OFF',
    name: '۳ روزکار / ۳ شب‌کار / ۳ استراحت (۹ روزه)',
    description: 'الگوی شیفت‌های ۳ روز متوالی در صنایع مادر و معادن',
    cycleLength: 9,
    sequence: ['DAY_12H', 'DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF'],
    dayShiftStart: '07:00',
    dayShiftEnd: '19:00',
    nightShiftStart: '19:00',
    nightShiftEnd: '07:00',
    isBuiltIn: true,
  },
  {
    id: '4D_4N_4OFF',
    name: '۴ روزکار / ۴ شب‌کار / ۴ استراحت (۱۲ روزه نفت و پتروشیمی)',
    description: 'الگوی شیفت‌های ۴ روزه در مناطق عملیاتی و پالایشگاه‌ها',
    cycleLength: 12,
    sequence: [
      'DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H',
      'NIGHT_12H', 'NIGHT_12H', 'NIGHT_12H', 'NIGHT_12H',
      'OFF', 'OFF', 'OFF', 'OFF'
    ],
    dayShiftStart: '07:00',
    dayShiftEnd: '19:00',
    nightShiftStart: '19:00',
    nightShiftEnd: '07:00',
    isBuiltIn: true,
  },
  {
    id: '1D_1N_2OFF',
    name: '۱ روزکار / ۱ شب‌کار / ۲ استراحت (۴ روزه چرخشی)',
    description: 'الگوی چرخش سریع روز و شب بیمارستانی و حراست',
    cycleLength: 4,
    sequence: ['DAY_12H', 'NIGHT_12H', 'OFF', 'OFF'],
    dayShiftStart: '07:00',
    dayShiftEnd: '19:00',
    nightShiftStart: '19:00',
    nightShiftEnd: '07:00',
    isBuiltIn: true,
  },
  {
    id: '24_48',
    name: '۲۴ ساعت کار / ۴۸ ساعت استراحت (۳ روزه)',
    description: 'الگوی آتش‌نشانی، اورژانس و ایستگاه‌های نگهبانی',
    cycleLength: 3,
    sequence: ['SHIFT_24H', 'OFF', 'OFF'],
    dayShiftStart: '08:00',
    dayShiftEnd: '08:00',
    isBuiltIn: true,
  },
  {
    id: '24_72',
    name: '۲۴ ساعت کار / ۷۲ ساعت استراحت (۴ روزه)',
    description: 'الگوی امداد و حراست با استراحت طولانی',
    cycleLength: 4,
    sequence: ['SHIFT_24H', 'OFF', 'OFF', 'OFF'],
    dayShiftStart: '08:00',
    dayShiftEnd: '08:00',
    isBuiltIn: true,
  },
  {
    id: '3_SHIFT_8H',
    name: '۲ صبح‌کار / ۲ عصرکار / ۲ شب‌کار / ۴ استراحت (۱۰ روزه)',
    description: 'الگوی چرخشی ۳ نوبت کاری ۸ ساعته شامل شیفت عصرکار',
    cycleLength: 10,
    sequence: ['DAY_12H', 'DAY_12H', 'EVENING_8H', 'EVENING_8H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF'],
    dayShiftStart: '07:00',
    dayShiftEnd: '15:00',
    nightShiftStart: '23:00',
    nightShiftEnd: '07:00',
    isBuiltIn: true,
  },
  {
    id: '12_24_12_48',
    name: '۱۲ روزکار / ۲۴ آف / ۱۲ شب‌کار / ۴۸ آف (۴ روزه متناوب)',
    description: 'الگوی متناوب روز و شب با فاصله زمانی منظم',
    cycleLength: 4,
    sequence: ['DAY_12H', 'OFF', 'NIGHT_12H', 'OFF'],
    dayShiftStart: '07:00',
    dayShiftEnd: '19:00',
    nightShiftStart: '19:00',
    nightShiftEnd: '07:00',
    isBuiltIn: true,
  },
  {
    id: 'DAY_ONLY',
    name: 'روزکار اداری و صنعتی (شنبه تا ۴شنبه کار، ۵شنبه و جمعه آف)',
    description: 'الگوی شیفت‌های ثابت روزانه اداری و تعمیرات',
    cycleLength: 7,
    sequence: ['DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H', 'OFF', 'OFF'],
    dayShiftStart: '07:30',
    dayShiftEnd: '16:00',
    isBuiltIn: true,
  },
];

/**
 * Load all shift patterns (Built-in + Custom Saved)
 */
export function getAllShiftPatterns(): CustomShiftPattern[] {
  try {
    const saved = localStorage.getItem(STORAGE_CUSTOM_PATTERNS_KEY);
    const customList: CustomShiftPattern[] = saved ? JSON.parse(saved) : [];
    return [...BUILTIN_SHIFT_PATTERNS, ...customList];
  } catch {
    return BUILTIN_SHIFT_PATTERNS;
  }
}

/**
 * Save a custom shift pattern to local library
 */
export function saveCustomShiftPattern(pattern: CustomShiftPattern): CustomShiftPattern[] {
  try {
    const saved = localStorage.getItem(STORAGE_CUSTOM_PATTERNS_KEY);
    let customList: CustomShiftPattern[] = saved ? JSON.parse(saved) : [];
    const idx = customList.findIndex((p) => p.id === pattern.id);
    if (idx >= 0) {
      customList[idx] = pattern;
    } else {
      customList.push(pattern);
    }
    localStorage.setItem(STORAGE_CUSTOM_PATTERNS_KEY, JSON.stringify(customList));
    return [...BUILTIN_SHIFT_PATTERNS, ...customList];
  } catch {
    return BUILTIN_SHIFT_PATTERNS;
  }
}

/**
 * Delete a custom shift pattern
 */
export function deleteCustomShiftPattern(patternId: string): CustomShiftPattern[] {
  try {
    const saved = localStorage.getItem(STORAGE_CUSTOM_PATTERNS_KEY);
    let customList: CustomShiftPattern[] = saved ? JSON.parse(saved) : [];
    customList = customList.filter((p) => p.id !== patternId);
    localStorage.setItem(STORAGE_CUSTOM_PATTERNS_KEY, JSON.stringify(customList));
    return [...BUILTIN_SHIFT_PATTERNS, ...customList];
  } catch {
    return BUILTIN_SHIFT_PATTERNS;
  }
}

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
    defaultOffsets: [0, 6, 4, 2],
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
    sequence: ['SHIFT_24H', 'OFF', 'OFF'],
    defaultOffsets: [0, 1, 2, 0],
  },
  '24_72': {
    id: '24_72',
    name: '۲۴ ساعت کار / ۷۲ ساعت استراحت (چرخه ۴ روزه)',
    description: 'الگوی شیفت‌های امدادی و نگهبانی با استراحت طولانی',
    cycleLength: 4,
    sequence: ['SHIFT_24H', 'OFF', 'OFF', 'OFF'],
    defaultOffsets: [0, 1, 2, 3],
  },
  '3_SHIFT_8H': {
    id: '3_SHIFT_8H',
    name: '۲ صبح‌کار / ۲ عصرکار / ۲ شب‌کار / ۴ استراحت (چرخه ۱۰ روزه)',
    description: 'الگوی چرخشی ۳ نوبت کاری ۸ ساعته با شیفت عصرکار',
    cycleLength: 10,
    sequence: ['DAY_12H', 'DAY_12H', 'EVENING_8H', 'EVENING_8H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF'],
    defaultOffsets: [0, 2, 4, 6],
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
    workshopId: 'all',
    patternId: '2D_2N_4OFF',
  },
  {
    id: 'group-b',
    name: 'گروه ب (B)',
    color: '#0d9488', // Teal
    members: ['مهدی احمدی', 'سعید اسکندری', 'محمد حسینی'],
    patternOffset: 6,
    workshopId: 'all',
    patternId: '2D_2N_4OFF',
  },
  {
    id: 'group-c',
    name: 'گروه ج (C)',
    color: '#d97706', // Amber
    members: ['امیر موسوی', 'وحید رحمانی', 'صادق مرادی'],
    patternOffset: 4,
    workshopId: 'all',
    patternId: '2D_2N_4OFF',
  },
  {
    id: 'group-d',
    name: 'گروه د (D)',
    color: '#7c3aed', // Purple
    members: ['پیمان کاظمی', 'جواد ابراهیمی', 'فرزاد شریفی'],
    patternOffset: 2,
    workshopId: 'all',
    patternId: '2D_2N_4OFF',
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
  group: {
    id: string;
    patternOffset?: number;
    startOffsetDays?: number;
    startDayInCycle?: number;
    customSequence?: GroupShiftKind[];
    patternId?: string;
    startDate?: { year: number; month: number; day: number };
    startShiftKind?: GroupShiftKind;
  },
  targetDate: JalaliDateObj
): GroupShiftKind {
  const normTargetDate: JalaliDateObj = {
    year: Math.floor(Number(targetDate.year)),
    month: Math.floor(Number(targetDate.month)),
    day: Math.floor(Number(targetDate.day)),
  };

  const dateKey = `${normTargetDate.year}-${String(normTargetDate.month).padStart(2, '0')}-${String(normTargetDate.day).padStart(2, '0')}_${group.id}`;
  if (config.overrides && config.overrides[dateKey]) {
    return config.overrides[dateKey];
  }

  // Resolve sequence: Check group custom sequence -> group patternId -> config patternSequence
  let seq = config?.patternSequence;
  if (group?.customSequence && group.customSequence.length > 0) {
    seq = group.customSequence;
  } else if (group?.patternId) {
    const allPatterns = getAllShiftPatterns();
    const found = allPatterns.find((p) => p.id === group.patternId);
    if (found && found.sequence && found.sequence.length > 0) {
      seq = found.sequence;
    } else if (PRESET_PATTERNS[group.patternId]) {
      seq = PRESET_PATTERNS[group.patternId].sequence;
    }
  }

  // Fallback if seq is missing, empty or corrupted to guarantee reliable calculation
  if (!seq || seq.length === 0) {
    seq = PRESET_PATTERNS['2D_2N_4OFF']?.sequence || [
      'DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF'
    ];
  }

  const cycleLen = seq.length;
  if (cycleLen === 0) return 'OFF';

  // Check if group has a specific Jalali calendar start date defined
  if (group.startDate && group.startDate.year && group.startDate.month && group.startDate.day) {
    const normStartDate: JalaliDateObj = {
      year: Math.floor(Number(group.startDate.year)),
      month: Math.floor(Number(group.startDate.month)),
      day: Math.floor(Number(group.startDate.day)),
    };
    const daysDiff = getJalaliDaysDiff(normStartDate, normTargetDate);
    
    // Find initial starting shift index in pattern sequence if startShiftKind is selected
    let startIdx = 0;
    if (group.startShiftKind) {
      const foundIdx = seq.findIndex((s) => s === group.startShiftKind);
      if (foundIdx >= 0) startIdx = foundIdx;
    } else if (group.startDayInCycle && group.startDayInCycle >= 1) {
      startIdx = (Math.floor(Number(group.startDayInCycle)) - 1) % cycleLen;
    }

    const rawIdx = (daysDiff + startIdx) % cycleLen;
    const normalizedIdx = (rawIdx + cycleLen) % cycleLen;
    return seq[normalizedIdx] || 'OFF';
  }

  // Fallback to global base date with offset
  const baseDate: JalaliDateObj = {
    year: Math.floor(Number(config.baseYear || 1404)),
    month: Math.floor(Number(config.baseMonth || 1)),
    day: Math.floor(Number(config.baseDay || 1)),
  };

  const daysDiff = getJalaliDaysDiff(baseDate, normTargetDate);

  // Calculate modulo with offset (support startOffsetDays, patternOffset, or startDayInCycle)
  const offset = group.startOffsetDays !== undefined
    ? Math.floor(Number(group.startOffsetDays))
    : (group.patternOffset !== undefined
        ? Math.floor(Number(group.patternOffset))
        : (group.startDayInCycle ? Math.floor(Number(group.startDayInCycle)) - 1 : 0));
  const rawIdx = (daysDiff + offset) % cycleLen;
  const normalizedIdx = (rawIdx + cycleLen) % cycleLen;

  return seq[normalizedIdx] || 'OFF';
}

/**
 * Resolves exact active working personnel for a workshop & group on a specific date
 * Accurately computing Leaves, Swaps, and Overtimes!
 */
export function resolveDayAttendanceForGroup(
  workshopId: string,
  group: {
    id: string;
    name: string;
    patternOffset?: number;
    startOffsetDays?: number;
    customSequence?: GroupShiftKind[];
    patternId?: string;
  },
  targetDate: JalaliDateObj,
  staffList: WorkshopStaffMember[] = [],
  workshopOverrides: WorkshopDayOverride[] = [],
  rosterConfig: GroupRosterConfig = DEFAULT_ROSTER_CONFIG
): {
  scheduledShiftKind: GroupShiftKind;
  workingStaff: string[]; // List of names currently working (including substitutes & overtimes)
  onLeaveStaff: { staffId: string; name: string; leaveType: string; hourlyHours?: number }[];
  swappedStaff: { staffId: string; name: string; substituteName: string }[];
  overtimeStaff: { staffId: string; name: string; hours?: number }[];
  repairStaff: { staffId: string; name: string; repairType?: string; hours?: number }[];
} {
  const safeOverrides = Array.isArray(workshopOverrides) ? workshopOverrides : [];
  const safeStaffList = Array.isArray(staffList) ? staffList : [];
  const scheduledShiftKind = getGroupShiftForDate(rosterConfig, group, targetDate);
  const members = safeStaffList.filter((s) => s.workshopId === workshopId && s.groupId === group.id);

  const workingStaff: string[] = [];
  const onLeaveStaff: { staffId: string; name: string; leaveType: string; hourlyHours?: number }[] = [];
  const swappedStaff: { staffId: string; name: string; substituteName: string }[] = [];
  const overtimeStaff: { staffId: string; name: string; hours?: number }[] = [];
  const repairStaff: { staffId: string; name: string; repairType?: string; hours?: number }[] = [];

  // Track staff IDs already processed for this group to avoid duplicates
  const processedWorkingStaffIds = new Set<string>();

  // 1. Process regular scheduled members of this group
  members.forEach((member) => {
    // Check if this member has an override on this date
    const memberOverride = safeOverrides.find(
      (o) =>
        o.staffId === member.id &&
        Number(o.jalaliYear) === Number(targetDate.year) &&
        Number(o.jalaliMonth) === Number(targetDate.month) &&
        Number(o.jalaliDay) === Number(targetDate.day)
    );

    if (memberOverride) {
      if (memberOverride.type === 'leave') {
        onLeaveStaff.push({
          staffId: member.id,
          name: member.name,
          leaveType: memberOverride.leaveType || 'annual',
          hourlyHours: memberOverride.hourlyLeaveHours,
        });

        if (memberOverride.leaveType === 'hourly') {
          // Hourly leave: still works partial shift
          if (scheduledShiftKind !== 'OFF') {
            workingStaff.push(`${member.name} (${toPersianDigits(memberOverride.hourlyLeaveHours || 2)}س مرخصی)`);
            processedWorkingStaffIds.add(member.id);
          }
        } else {
          // Daily leave: if a substitute was assigned for this leave, substitute works today!
          if (memberOverride.swapWithStaffName) {
            const subName = memberOverride.swapWithStaffName;
            swappedStaff.push({
              staffId: member.id,
              name: member.name,
              substituteName: subName,
            });
            workingStaff.push(`${subName} (جانشین بجای ${member.name})`);
            if (memberOverride.swapWithStaffId) {
              processedWorkingStaffIds.add(memberOverride.swapWithStaffId);
            }
          }
        }
      } else if (memberOverride.type === 'swap') {
        // This member gave their shift to a substitute or swapped with someone
        const subName = memberOverride.swapWithStaffName || 'همکار جانشین';
        swappedStaff.push({
          staffId: member.id,
          name: member.name,
          substituteName: subName,
        });

        // The substitute comes to work in this group on this shift
        workingStaff.push(`${subName} (جانشین بجای ${member.name})`);
        if (memberOverride.swapWithStaffId) {
          processedWorkingStaffIds.add(memberOverride.swapWithStaffId);
        }
      } else if (memberOverride.type === 'overtime') {
        overtimeStaff.push({
          staffId: member.id,
          name: member.name,
          hours: memberOverride.overtimeHours,
        });
        workingStaff.push(`${member.name} (اضافه‌کار)`);
        processedWorkingStaffIds.add(member.id);
      } else if (memberOverride.type === 'repair') {
        const repairLabel =
          memberOverride.repairType === 'overhaul'
            ? 'اورهال'
            : memberOverride.repairType === 'emergency'
            ? 'تعمیر اضطراری'
            : memberOverride.repairType === 'on_call'
            ? 'کشیک تعمیرات'
            : 'تعمیرات PM';
        workingStaff.push(`${member.name} (🛠️ ${repairLabel})`);
        repairStaff.push({
          staffId: member.id,
          name: member.name,
          repairType: memberOverride.repairType,
          hours: memberOverride.repairHours,
        });
        processedWorkingStaffIds.add(member.id);
      }
    } else {
      // Normal scheduled attendance: if group is on duty (not OFF), member is working
      if (scheduledShiftKind !== 'OFF') {
        workingStaff.push(member.name);
        processedWorkingStaffIds.add(member.id);
      }
    }
  });

  // 2. Also check if members from OTHER groups in this workshop came to work in THIS group today (e.g. via direct overtime assignment)
  safeOverrides.forEach((o) => {
    if (
      o.workshopId === workshopId &&
      Number(o.jalaliYear) === Number(targetDate.year) &&
      Number(o.jalaliMonth) === Number(targetDate.month) &&
      Number(o.jalaliDay) === Number(targetDate.day)
    ) {
      if (o.type === 'overtime' && !members.some((m) => m.id === o.staffId)) {
        const staffObj = safeStaffList.find((s) => s.id === o.staffId);
        // If assigned specifically to this group or targeting this shift
        if (staffObj && staffObj.groupId === group.id && !processedWorkingStaffIds.has(o.staffId)) {
          workingStaff.push(`${o.staffName} (اضافه‌کار)`);
          overtimeStaff.push({ staffId: o.staffId, name: o.staffName, hours: o.overtimeHours });
          processedWorkingStaffIds.add(o.staffId);
        }
      }
    }
  });

  return {
    scheduledShiftKind,
    workingStaff,
    onLeaveStaff,
    swappedStaff,
    overtimeStaff,
    repairStaff,
  };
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
    case 'EVENING_8H':
      return {
        label: 'عصرکار (۸ ساعته)',
        shortLabel: 'عصر',
        badgeBg: 'bg-orange-100 dark:bg-orange-950/70',
        badgeText: 'text-orange-800 dark:text-orange-300',
        borderColor: 'border-orange-400 dark:border-orange-700',
        bgColor: '#ffedd5',
        textColor: '#9a3412',
        hours: 8,
        timeRange: '۱۵:۰۰ تا ۲۳:۰۰',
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
    case 'SHIFT_24H':
      return {
        label: 'شیفت ۲۴ ساعته',
        shortLabel: '۲۴س',
        badgeBg: 'bg-purple-100 dark:bg-purple-950/70',
        badgeText: 'text-purple-800 dark:text-purple-300',
        borderColor: 'border-purple-400 dark:border-purple-700',
        bgColor: '#f3e8ff',
        textColor: '#6b21a8',
        hours: 24,
        timeRange: '۰۸:۰۰ تا ۰۸:۰۰',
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
  totalEveningShifts: number;
  total24hShifts: number;
  totalOffDays: number;
  totalHours: number;
  totalShifts: number;
} {
  const daysInMonth = getDaysInJalaliMonth(year, month);
  let dayShifts = 0;
  let nightShifts = 0;
  let eveningShifts = 0;
  let shifts24h = 0;
  let offDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const shift = getGroupShiftForDate(config, group, { year, month, day });
    if (shift === 'DAY_12H') dayShifts++;
    else if (shift === 'NIGHT_12H') nightShifts++;
    else if (shift === 'EVENING_8H') eveningShifts++;
    else if (shift === 'SHIFT_24H') shifts24h++;
    else offDays++;
  }

  const totalShifts = dayShifts + nightShifts + eveningShifts + shifts24h;
  const totalHours = dayShifts * 12 + nightShifts * 12 + eveningShifts * 8 + shifts24h * 24;

  return {
    totalDayShifts: dayShifts,
    totalNightShifts: nightShifts,
    totalEveningShifts: eveningShifts,
    total24hShifts: shifts24h,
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
        startTime: config.dayShiftStart || '07:00',
        endTime: config.dayShiftEnd || '19:00',
        type: 'morning',
        workplace: 'نوبت‌کاری مجتمع',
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
        startTime: config.nightShiftStart || '19:00',
        endTime: config.nightShiftEnd || '07:00',
        type: 'night',
        workplace: 'نوبت‌کاری مجتمع',
        notes: `اعضای شیفت: ${group.members.join('، ')}`,
        status: 'planned',
      });
    } else if (shiftKind === 'EVENING_8H') {
      result.push({
        title: `شیفت عصرکار ۸ ساعته (${group.name})`,
        date: dateIso,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        startTime: '15:00',
        endTime: '23:00',
        type: 'evening',
        workplace: 'نوبت‌کاری مجتمع',
        notes: `اعضای شیفت: ${group.members.join('، ')}`,
        status: 'planned',
      });
    } else if (shiftKind === 'SHIFT_24H') {
      result.push({
        title: `شیفت ۲۴ ساعته (${group.name})`,
        date: dateIso,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        startTime: '08:00',
        endTime: '08:00',
        type: '24h',
        workplace: 'نوبت‌کاری مجتمع',
        notes: `اعضای شیفت: ${group.members.join('، ')}`,
        status: 'planned',
      });
    }
  }

  return result;
}
