import { ShiftPatternStep, ShiftProfile, DayOverride } from '../types';
import {
  JalaliDateObj,
  jalaliToGregorian,
  gregorianToJalali,
  getDaysInJalaliMonth,
  toPersianDigits,
} from './jalali';

/**
 * Color Psychology for Shift Work:
 * - Green (#10b981): Day shift - promotes daylight alertness, vitality, and well-being.
 * - Indigo (#4f46e5): Night shift - represents deep night, calm contrast, and mental peace.
 * - Amber (#f59e0b): Evening shift - warm sunset, transitional focus.
 * - Purple (#8b5cf6): 24-hour shift - high endurance, specialized alertness.
 * - Cyan (#06b6d4): Off/Rest day - fresh oxygen, leisure, rejuvenation.
 * - Rose (#ec4899): Leave/Vacation - warmth, self-care, personal time.
 * - Gold (#eab308): Shift Swap - flexible exchange, collaboration.
 */
export const PSYCHOLOGY_COLOR_PALETTES = [
  {
    id: 'emerald',
    name: 'سبز زمردی (روزکار / شادابی)',
    hex: '#10b981',
    bgClass: 'bg-emerald-500',
    description: 'تحریک انرژی و افزایش تمرکز در ساعات روشنایی روز',
  },
  {
    id: 'navy',
    name: 'سرمه‌ای عمیق شبانه (شب‌کار / آرامش)',
    hex: '#1e3a8a',
    bgClass: 'bg-blue-900',
    description: 'کاهش خستگی چشم و القای آرامش در شیفت شب (متمایز از بنفش)',
  },
  {
    id: 'amber',
    name: 'نارنجی کهربایی (عصرکار / غروب)',
    hex: '#f59e0b',
    bgClass: 'bg-amber-500',
    description: 'تطبیق ریتم زیستی بدن در ساعات عصرگاهی',
  },
  {
    id: 'purple',
    name: 'بنفش سلطنتی (۲۴ ساعته / خاص)',
    hex: '#7c3aed',
    bgClass: 'bg-purple-600',
    description: 'نماد شیفت‌های ۲۴ ساعته و نیازمند تاب‌آوری',
  },
  {
    id: 'burgundy',
    name: 'زرشکی و عنابی رسمی (مأموریت اداری و کاری)',
    hex: '#9f1239',
    bgClass: 'bg-rose-800',
    description: 'حکم مأموریت رسمی، اعزام اداری و بازدیدهای خارج از شرکت',
  },
  {
    id: 'cyan',
    name: 'فیروزه‌ای زلال (استراحت / آف)',
    hex: '#06b6d4',
    bgClass: 'bg-cyan-500',
    description: 'حس اکسیژن تازه، ریکاوری و آسودگی خاطر',
  },
  {
    id: 'rose',
    name: 'صورتی رز (مرخصی / تفریح)',
    hex: '#ec4899',
    bgClass: 'bg-pink-500',
    description: 'رسیدگی به امور شخصی، خانواده و تعطیلات',
  },
  {
    id: 'gold',
    name: 'زرد طلایی (جابجایی شیفت)',
    hex: '#eab308',
    bgClass: 'bg-yellow-500',
    description: 'همکاری و تعویض نوبت کاری با همکاران',
  },
  {
    id: 'slate',
    name: 'طوسی خنک (خنثی / یادداشت)',
    hex: '#64748b',
    bgClass: 'bg-slate-500',
    description: 'رنگ ساختاریافته برای یادداشت‌ها و تسک‌ها',
  },
];

/**
 * Standard preset pattern templates
 */
export const PRESET_PATTERN_TEMPLATES: {
  id: string;
  name: string;
  description: string;
  steps: ShiftPatternStep[];
}[] = [
  {
    id: '2D_2N_4OFF',
    name: '۲ روزکار / ۲ شب‌کار / ۴ استراحت (۸ روزه)',
    description: 'محبوب‌ترین الگوی ۱۲ ساعته صنایع نفت، گاز، پتروشیمی و فولاد',
    steps: [
      {
        id: 's1',
        title: 'روزکار (۱۲س)',
        type: 'day',
        durationDays: 2,
        startTime: '07:00',
        endTime: '19:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'شب‌کار (۱۲س)',
        type: 'night',
        durationDays: 2,
        startTime: '19:00',
        endTime: '07:00',
        color: '#1e3a8a',
      },
      {
        id: 's3',
        title: 'استراحت (آف)',
        type: 'off',
        durationDays: 4,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '24_48',
    name: '۲۴ ساعت کار / ۴۸ ساعت استراحت (۳ روزه)',
    description: 'الگوی استاندارد آتش‌نشانی، اورژانس، بیمارستان‌ها و حراست',
    steps: [
      {
        id: 's1',
        title: 'شیفت ۲۴ ساعته',
        type: '24h',
        durationDays: 1,
        startTime: '08:00',
        endTime: '08:00',
        color: '#7c3aed',
      },
      {
        id: 's2',
        title: 'استراحت ۴۸ ساعته',
        type: 'off',
        durationDays: 2,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '2D_2N_2OFF',
    name: '۲ روزکار / ۲ شب‌کار / ۲ استراحت (۶ روزه)',
    description: 'الگوی چرخشی متراکم و فشرده',
    steps: [
      {
        id: 's1',
        title: 'روزکار',
        type: 'day',
        durationDays: 2,
        startTime: '07:00',
        endTime: '19:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'شب‌کار',
        type: 'night',
        durationDays: 2,
        startTime: '19:00',
        endTime: '07:00',
        color: '#1e3a8a',
      },
      {
        id: 's3',
        title: 'استراحت',
        type: 'off',
        durationDays: 2,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '3D_3N_3OFF',
    name: '۳ روزکار / ۳ شب‌کار / ۳ استراحت (۹ روزه)',
    description: 'الگوی چرخه‌های ۳ روزه متوالی ۱۲ ساعته',
    steps: [
      {
        id: 's1',
        title: 'روزکار (۱۲س)',
        type: 'day',
        durationDays: 3,
        startTime: '07:00',
        endTime: '19:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'شب‌کار (۱۲س)',
        type: 'night',
        durationDays: 3,
        startTime: '19:00',
        endTime: '07:00',
        color: '#1e3a8a',
      },
      {
        id: 's3',
        title: 'استراحت',
        type: 'off',
        durationDays: 3,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: 'M_E_N_2OFF',
    name: 'صبح / عصر / شب / ۲ استراحت (۵ روزه ۸ ساعته)',
    description: 'الگوی گردشی سه‌شیفته ۸ ساعته کارخانجات و مراکز صنعتی',
    steps: [
      {
        id: 's1',
        title: 'شیفت صبح (۸س)',
        type: 'day',
        durationDays: 1,
        startTime: '07:00',
        endTime: '15:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'شیفت عصر (۸س)',
        type: 'evening',
        durationDays: 1,
        startTime: '15:00',
        endTime: '23:00',
        color: '#f59e0b',
      },
      {
        id: 's3',
        title: 'شیفت شب (۸س)',
        type: 'night',
        durationDays: 1,
        startTime: '23:00',
        endTime: '07:00',
        color: '#1e3a8a',
      },
      {
        id: 's4',
        title: 'استراحت',
        type: 'off',
        durationDays: 2,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '14D_14OFF',
    name: '۱۴ روز کار / ۱۴ روز استراحت (اقماری ۲۸ روزه)',
    description: 'الگوی استاندارد پرسنل اقماری مناطق عملیاتی، سکوهای نفتی، پارس جنوبی و عسلویه',
    steps: [
      {
        id: 's1',
        title: 'روزکار اقماری (۱۲س)',
        type: 'day',
        durationDays: 7,
        startTime: '06:00',
        endTime: '18:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'شب‌کار اقماری (۱۲س)',
        type: 'night',
        durationDays: 7,
        startTime: '18:00',
        endTime: '06:00',
        color: '#1e3a8a',
      },
      {
        id: 's3',
        title: 'استراحت و مرخصی اقماری',
        type: 'off',
        durationDays: 14,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '7D_7OFF',
    name: '۷ روز کار / ۷ روز استراحت (اقماری ۱۴ روزه)',
    description: 'الگوی شیفت اقماری هفتگی پروژه‌های معدنی، ساختمانی و پایپ‌لاین',
    steps: [
      {
        id: 's1',
        title: 'کار اقماری (۱۲س)',
        type: 'day',
        durationDays: 7,
        startTime: '07:00',
        endTime: '19:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'استراحت اقماری',
        type: 'off',
        durationDays: 7,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '24_24',
    name: '۲۴ ساعت کار / ۲۴ ساعت استراحت (۲ روزه)',
    description: 'الگوی فشرده حراست، نگهبانی، تأسیسات و ایستگاه‌های پمپاژ',
    steps: [
      {
        id: 's1',
        title: 'شیفت ۲۴ ساعته',
        type: '24h',
        durationDays: 1,
        startTime: '08:00',
        endTime: '08:00',
        color: '#7c3aed',
      },
      {
        id: 's2',
        title: 'استراحت ۲۴ ساعته',
        type: 'off',
        durationDays: 1,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '12_24_12_48',
    name: '۱۲ روزکار / ۲۴ استراحت / ۱۲ شب‌کار / ۴۸ استراحت (۴ روزه)',
    description: 'الگوی چرخشی کلاسیک صنایع پتروشیمی، فولاد و کنترل ترافیک',
    steps: [
      {
        id: 's1',
        title: 'روزکار (۱۲س)',
        type: 'day',
        durationDays: 1,
        startTime: '07:00',
        endTime: '19:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'استراحت (۲۴س)',
        type: 'off',
        durationDays: 1,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
      {
        id: 's3',
        title: 'شب‌کار (۱۲س)',
        type: 'night',
        durationDays: 1,
        startTime: '19:00',
        endTime: '07:00',
        color: '#1e3a8a',
      },
      {
        id: 's4',
        title: 'استراحت (۴۸س)',
        type: 'off',
        durationDays: 1,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: 'HOSPITAL_D_E_N_OFF',
    name: 'کادر درمان و بیمارستان (صبح، عصر، شب، استراحت)',
    description: 'الگوی استاندارد پرستاران، مامایی و بخش‌های بالینی بیمارستان',
    steps: [
      {
        id: 's1',
        title: 'شیفت صبح',
        type: 'day',
        durationDays: 1,
        startTime: '07:30',
        endTime: '14:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'شیفت عصر',
        type: 'evening',
        durationDays: 1,
        startTime: '13:30',
        endTime: '20:00',
        color: '#f59e0b',
      },
      {
        id: 's3',
        title: 'شیفت شب',
        type: 'night',
        durationDays: 1,
        startTime: '19:30',
        endTime: '08:00',
        color: '#1e3a8a',
      },
      {
        id: 's4',
        title: 'استراحت بعد از شب',
        type: 'off',
        durationDays: 1,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '21D_21OFF',
    name: '۲۱ روز کار / ۲۱ روز استراحت (اقماری ۴۲ روزه)',
    description: 'الگوی پروژه‌های دوردست، حفاری چاه‌های نفت و گاز و صنایع فراساحلی',
    steps: [
      {
        id: 's1',
        title: 'روزکار اقماری (۱۲س)',
        type: 'day',
        durationDays: 11,
        startTime: '06:00',
        endTime: '18:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'شب‌کار اقماری (۱۲س)',
        type: 'night',
        durationDays: 10,
        startTime: '18:00',
        endTime: '06:00',
        color: '#1e3a8a',
      },
      {
        id: 's3',
        title: 'استراحت و مرخصی اقماری',
        type: 'off',
        durationDays: 21,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: '4D_4N_4OFF',
    name: '۴ روزکار / ۴ شب‌کار / ۴ استراحت (۱۲ روزه)',
    description: 'الگوی شیفت ۱۲ ساعته متوالی در مجتمع‌های پتروشیمی و پالایشگاهی',
    steps: [
      {
        id: 's1',
        title: 'روزکار (۱۲س)',
        type: 'day',
        durationDays: 4,
        startTime: '07:00',
        endTime: '19:00',
        color: '#10b981',
      },
      {
        id: 's2',
        title: 'شب‌کار (۱۲س)',
        type: 'night',
        durationDays: 4,
        startTime: '19:00',
        endTime: '07:00',
        color: '#1e3a8a',
      },
      {
        id: 's3',
        title: 'استراحت',
        type: 'off',
        durationDays: 4,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
  {
    id: 'ADMIN_SAT_WED',
    name: 'اداری و ستادی شنبه تا چهارشنبه (پنج‌شنبه و جمعه تعطیل)',
    description: 'الگوی رسمی موظفی هفتگی اداری، مهندسی و پشتیبانی ستادی',
    steps: [
      {
        id: 's1',
        title: 'ساعت موظف اداری (شنبه تا ۴شنبه)',
        type: 'day',
        durationDays: 5,
        startTime: '07:30',
        endTime: '16:00',
        color: '#2563eb',
      },
      {
        id: 's2',
        title: 'تعطیل آخر هفته (۵شنبه و جمعه)',
        type: 'off',
        durationDays: 2,
        startTime: '',
        endTime: '',
        color: '#06b6d4',
      },
    ],
  },
];

export function getAllPresetTemplates(): {
  id: string;
  name: string;
  description: string;
  steps: ShiftPatternStep[];
  isCustom?: boolean;
}[] {
  let customTemplates: any[] = [];
  try {
    const saved = localStorage.getItem('shiftyar_custom_preset_patterns');
    if (saved) {
      customTemplates = JSON.parse(saved);
    }
  } catch (e) {}

  return [...PRESET_PATTERN_TEMPLATES, ...customTemplates];
}

export function getPatternDaySequence(steps: ShiftPatternStep[]): ('day' | 'evening' | 'night' | '24h' | 'off' | 'custom')[] {
  if (!steps || steps.length === 0) return [];
  const result: ('day' | 'evening' | 'night' | '24h' | 'off' | 'custom')[] = [];
  for (const s of steps) {
    const d = Math.max(1, s.durationDays || 1);
    for (let i = 0; i < d; i++) {
      result.push(s.type);
    }
  }
  return result;
}

export function getPatternFingerprint(steps: ShiftPatternStep[]): string {
  if (!steps || steps.length === 0) return '';
  const seq = getPatternDaySequence(steps);
  return seq.join('-');
}

export function arePatternsEqual(stepsA: ShiftPatternStep[], stepsB: ShiftPatternStep[]): boolean {
  return getPatternFingerprint(stepsA) === getPatternFingerprint(stepsB);
}

export function getPatternSummaryLabel(steps?: ShiftPatternStep[]): string {
  if (!Array.isArray(steps) || steps.length === 0) return 'الگوی خالی';
  const parts = steps
    .filter((s) => s != null)
    .map((s) => {
      const days = Number(s.durationDays) || 1;
      let label = '';
      if (s.type === 'day') label = `${days} روزکار`;
      else if (s.type === 'night') label = `${days} شب‌کار`;
      else if (s.type === 'evening') label = `${days} عصرکار`;
      else if (s.type === '24h') label = `${days} ۲۴ساعته`;
      else if (s.type === 'off') label = `${days} استراحت`;
      else label = `${days} ${s.title || 'شیفت'}`;
      return label;
    });
  return parts.length > 0 ? parts.join(' / ') : 'الگوی خالی';
}

export function findMatchingPreset(steps: ShiftPatternStep[]) {
  const existing = getAllPresetTemplates();
  const targetFingerprint = getPatternFingerprint(steps);
  if (!targetFingerprint) return null;
  return existing.find((t) => getPatternFingerprint(t.steps) === targetFingerprint) || null;
}

export function saveCustomPresetTemplate(
  name: string,
  description: string,
  steps: ShiftPatternStep[]
): { success: boolean; template?: any; isDuplicate?: boolean; error?: string } {
  try {
    const existing = getAllPresetTemplates();
    const newFingerprint = getPatternFingerprint(steps);
    const newNameClean = name.trim().toLowerCase();

    // Check for duplicates by structure or identical name
    const duplicate = existing.find(
      (t) =>
        getPatternFingerprint(t.steps) === newFingerprint ||
        t.name.trim().toLowerCase() === newNameClean
    );

    if (duplicate) {
      return {
        success: true,
        template: duplicate,
        isDuplicate: true,
        error: `این الگو قبلاً با عنوان «${duplicate.name}» در لیست الگوها وجود دارد.`,
      };
    }

    const customOnly = existing.filter((t) => t.isCustom);
    const newTemplate = {
      id: `custom_preset_${Date.now()}`,
      name: name.trim(),
      description: description || 'الگوی سفارشی ساخته شده توسط کاربر',
      steps,
      isCustom: true,
    };
    const updated = [newTemplate, ...customOnly];
    localStorage.setItem('shiftyar_custom_preset_patterns', JSON.stringify(updated));
    return { success: true, template: newTemplate, isDuplicate: false };
  } catch (e) {
    console.error('Failed to save custom preset:', e);
    return { success: false, error: 'خطا در ذخیره‌سازی الگو در حافظه مرورگر.' };
  }
}

/**
 * Automatically checks if a pattern sequence is not in quick presets, and if unique, saves it!
 */
export function autoRegisterPatternIfNew(
  titleOrPersonName: string,
  steps: ShiftPatternStep[]
): { added: boolean; templateName?: string } {
  if (!steps || steps.length === 0) return { added: false };
  const matching = findMatchingPreset(steps);
  if (matching) {
    return { added: false, templateName: matching.name };
  }

  const summary = getPatternSummaryLabel(steps);
  const totalDays = steps.reduce((acc, s) => acc + (s.durationDays || 1), 0);
  const templateName = `${summary} (${toPersianDigits(totalDays)} روزه)`;
  const desc = `الگوی ساخته‌شده برای ${titleOrPersonName.trim() || 'کاربر'}`;

  const res = saveCustomPresetTemplate(templateName, desc, steps);
  if (res.success && !res.isDuplicate) {
    return { added: true, templateName };
  }
  return { added: false };
}

export function deleteCustomPresetTemplate(id: string) {
  try {
    const saved = localStorage.getItem('shiftyar_custom_preset_patterns');
    if (saved) {
      const parsed = JSON.parse(saved);
      const filtered = parsed.filter((p: any) => p.id !== id);
      localStorage.setItem('shiftyar_custom_preset_patterns', JSON.stringify(filtered));
    }
  } catch (e) {}
}

/**
 * Default sample profiles (User & Friends in different companies)
 */
export const DEFAULT_PROFILES: ShiftProfile[] = [
  {
    id: 'profile-self',
    name: 'شیفت من',
    personName: 'شیفت من',
    companyName: '',
    isSelf: true,
    color: '#10b981',
    startYear: 1404,
    startMonth: 1,
    startDay: 1,
    patternSteps: PRESET_PATTERN_TEMPLATES[0].steps,
    updatedAt: new Date().toISOString(),
  },
];

export interface ResolvedDayShift {
  step: ShiftPatternStep;
  dayIndexInStep: number;
  totalCycleDay: number;
  isWorkDay: boolean;
  isOff: boolean;
  override?: DayOverride;
  displayTitle: string;
  displayTime: string;
  displayColor: string;
  isLeave: boolean;
  isSwap: boolean;
  hasNote: boolean;
  shortCode: string;
  codeDescription: string;
}

/**
 * Flattens pattern steps into an array of single-day steps
 */
export function flattenPatternSteps(steps?: ShiftPatternStep[]): ShiftPatternStep[] {
  if (!Array.isArray(steps) || steps.length === 0) return [];
  const flattened: ShiftPatternStep[] = [];
  for (const step of steps) {
    if (!step) continue;
    const days = Math.max(1, Math.min(365, Number(step.durationDays) || 1));
    for (let i = 0; i < days; i++) {
      flattened.push(step);
    }
  }
  return flattened;
}

export function getCycleStartForDay(date: JalaliDateObj, cycleDayIndex: number): JalaliDateObj {
  const start = jalaliToGregorian(date.year, date.month, date.day);
  start.setDate(start.getDate() - cycleDayIndex);
  return gregorianToJalali(start.getFullYear(), start.getMonth() + 1, start.getDate());
}

export function getPatternForDate(profile: ShiftProfile, date: JalaliDateObj) {
  const dateValue = (value: JalaliDateObj) => value.year * 10000 + value.month * 100 + value.day;
  const targetValue = dateValue(date);
  const versions = Array.isArray(profile.patternHistory) ? profile.patternHistory : [];
  let selectedVersion = versions.find(version => version.effectiveDate === null);
  for (const version of versions) {
    if (version.effectiveDate && dateValue(version.effectiveDate) <= targetValue &&
        (!selectedVersion?.effectiveDate || dateValue(version.effectiveDate) > dateValue(selectedVersion.effectiveDate))) {
      selectedVersion = version;
    }
  }
  return selectedVersion || profile;
}

/**
 * Resolves the exact shift for a profile on a target Jalali date
 */
export function resolveShiftForDate(
  profile?: ShiftProfile | null,
  targetDate?: JalaliDateObj | null,
  overrides: DayOverride[] = []
): ResolvedDayShift {
  if (!profile) {
    return {
      step: {
        id: 'fallback',
        title: 'نامشخص',
        type: 'off',
        durationDays: 1,
        startTime: '',
        endTime: '',
        color: '#94a3b8',
      },
      dayIndexInStep: 0,
      totalCycleDay: 0,
      isWorkDay: false,
      isOff: true,
      override: undefined,
      displayTitle: 'نامشخص',
      displayTime: '',
      displayColor: '#94a3b8',
      isLeave: false,
      isSwap: false,
      hasNote: false,
      shortCode: '؟',
      codeDescription: 'نامشخص',
    };
  }

  const targetY = Number(targetDate?.year) || Number(profile.startYear) || 1404;
  const targetM = Number(targetDate?.month) || 1;
  const targetD = Number(targetDate?.day) || 1;
  const pattern = getPatternForDate(profile, { year: targetY, month: targetM, day: targetD });
  const startY = Number(pattern.startYear) || 1404;
  const startM = Number(pattern.startMonth) || 1;
  const startD = Number(pattern.startDay) || 1;

  const gStart = jalaliToGregorian(startY, startM, startD);
  const gTarget = jalaliToGregorian(targetY, targetM, targetD);

  // Use UTC to completely eliminate Daylight Saving Time and timezone offset discrepancies
  const gStartUtc = Date.UTC(gStart.getFullYear(), gStart.getMonth(), gStart.getDate());
  const gTargetUtc = Date.UTC(gTarget.getFullYear(), gTarget.getMonth(), gTarget.getDate());
  const daysDiff = Math.round((gTargetUtc - gStartUtc) / (1000 * 60 * 60 * 24));

  const flatSteps = flattenPatternSteps(pattern.patternSteps);
  const cycleLength = flatSteps.length || 1;

  // Normalized modulo supporting past and future dates
  const rawIdx = daysDiff % cycleLength;
  const normalizedIdx = (rawIdx + cycleLength) % cycleLength;
  const fallbackStep: ShiftPatternStep = {
    id: 'fallback',
    title: 'روزکار',
    type: 'day',
    durationDays: 1,
    startTime: '07:00',
    endTime: '19:00',
    color: '#10b981',
  };
  const baseStep = flatSteps[normalizedIdx] || (Array.isArray(pattern.patternSteps) && pattern.patternSteps[0]) || fallbackStep;

  // Find any specific DayOverride
  const override = overrides.find(
    (o) =>
      o.profileId === profile.id &&
      Number(o.jalaliYear) === targetY &&
      Number(o.jalaliMonth) === targetM &&
      Number(o.jalaliDay) === targetD
  );

  let displayTitle = baseStep.title;
  let displayTime =
    baseStep.startTime && baseStep.endTime
      ? `${baseStep.startTime} تا ${baseStep.endTime}`
      : baseStep.type === 'off'
      ? 'استراحت / آف'
      : '';
  let displayColor = baseStep.color;
  let isWorkDay = baseStep.type !== 'off';
  let isOff = baseStep.type === 'off';
  let isLeave = false;
  let isSwap = false;
  let hasNote = false;

  if (override) {
    if (override.type === 'leave') {
      isLeave = true;
      if (override.leaveType === 'hourly') {
        // Hourly leave: employee is still working on this day (minus the leave hours)
        isWorkDay = baseStep.type !== 'off';
        isOff = baseStep.type === 'off';
        displayTitle = override.hourlyLeaveHours
          ? `مرخصی ساعتی (${toPersianDigits(override.hourlyLeaveHours)}س)`
          : 'مرخصی ساعتی';
        displayColor = '#ec4899'; // Rose
        displayTime =
          baseStep.startTime && baseStep.endTime
            ? `${baseStep.startTime} تا ${baseStep.endTime} (${toPersianDigits(override.hourlyLeaveHours || 2)}س مرخصی)`
            : `${toPersianDigits(override.hourlyLeaveHours || 2)} ساعت مرخصی ساعتی`;
      } else {
        isWorkDay = false;
        isOff = true;
        displayTitle = `مرخصی ${
          override.leaveType === 'sick'
            ? 'استعلاجی'
            : override.leaveType === 'unpaid'
            ? 'بدون حقوق'
            : 'استحقاقی'
        }`;
        displayColor = '#ec4899'; // Rose
        displayTime = 'مرخصی ثبت‌شده';
      }
    } else if (override.type === 'swap') {
      isSwap = true;
      const titleLower = (override.shiftTitle || '').toLowerCase();
      const isOffShift =
        override.swapDirection === 'give_shift' ||
        titleLower.includes('استراحت') ||
        titleLower.includes('آف');
      isOff = isOffShift;
      isWorkDay = !isOffShift;

      // Smart color detection based on final shift nature
      let defaultShiftColor = '#10b981'; // Day (default)
      if (isOffShift) {
        defaultShiftColor = '#06b6d4'; // Cyan (Off / Rest)
      } else if (titleLower.includes('۲۴') || titleLower.includes('24') || titleLower.includes('شبانه‌روزی') || titleLower.includes('شبانه روزی')) {
        defaultShiftColor = '#7c3aed'; // Royal Purple (24h)
      } else if (titleLower.includes('شب') || titleLower.includes('night')) {
        defaultShiftColor = '#1e3a8a'; // Deep Midnight Navy Blue (Night)
      } else if (titleLower.includes('عصر') || titleLower.includes('evening')) {
        defaultShiftColor = '#f59e0b'; // Amber (Evening)
      }

      displayColor = override.customColor || defaultShiftColor;

      if (override.swapDirection === 'give_shift' || isOffShift) {
        displayTitle = `استراحت (واگذاری به ${override.swapPerson || 'همکار'})`;
        displayTime = 'استراحت / آف (جابجاشده)';
      } else if (override.swapDirection === 'take_shift') {
        displayTitle = override.shiftTitle
          ? `${override.shiftTitle} (بجای ${override.swapPerson || 'همکار'})`
          : `پوشش شیفت (بجای ${override.swapPerson || 'همکار'})`;
        displayTime =
          override.startTime && override.endTime
            ? `${override.startTime} تا ${override.endTime}`
            : 'پوشش شیفت همکار';
      } else {
        // give_and_take (default)
        displayTitle = override.shiftTitle
          ? `${override.shiftTitle} (با ${override.swapPerson || 'همکار'})`
          : `تبادل نوبت (با ${override.swapPerson || 'همکار'})`;
        displayTime =
          override.startTime && override.endTime
            ? `${override.startTime} تا ${override.endTime}`
            : 'جابجایی متقابل';
      }
    } else if (override.type === 'overtime') {
      isWorkDay = true;
      isOff = false;
      displayTitle = override.overtimeHours
        ? `اضافه‌کاری (${toPersianDigits(override.overtimeHours)} ساعت)`
        : 'اضافه‌کاری موظف';
      displayColor = '#ea580c'; // Vivid Flame Orange
      displayTime = override.startTime && override.endTime
        ? `${override.startTime} تا ${override.endTime}`
        : `${override.overtimeHours || 0} ساعت اضافه کار`;
    } else if (override.type === 'hourly_work') {
      isWorkDay = true;
      isOff = false;
      displayTitle = override.neutralWorkHours
        ? `پاس / کارکرد ساعتی (${toPersianDigits(override.neutralWorkHours)} س)`
        : 'کارکرد ساعتی';
      displayColor = '#0284c7'; // Sky/Blue
      displayTime = override.hourlyWorkReason || `${override.neutralWorkHours || 0} ساعت کارکرد قانون کار`;
    } else if (override.type === 'mission') {
      isWorkDay = true;
      isOff = false;
      const isHourly = override.missionType === 'hourly';
      displayTitle = isHourly
        ? `مأموریت ساعتی (${toPersianDigits(override.missionHours || 2)} س)`
        : `مأموریت روزانه${override.missionDestination ? ` (${override.missionDestination})` : ''}`;
      displayColor = '#9f1239'; // Deep Burgundy / Maroon (کاملاً متمایز از سرمه‌ای شب و بنفش ۲۴س)
      displayTime = override.missionDestination
        ? `مقصد: ${override.missionDestination}`
        : isHourly
        ? `${toPersianDigits(override.missionHours || 2)} ساعت مأموریت اداری`
        : 'مأموریت کامل روزانه';
    } else if (override.type === 'custom_shift') {
      if (override.shiftTitle) displayTitle = override.shiftTitle;
      if (override.startTime && override.endTime)
        displayTime = `${override.startTime} تا ${override.endTime}`;
      if (override.customColor) displayColor = override.customColor;
      isWorkDay = true;
      isOff = false;
    }

    if (override.noteText) {
      hasNote = true;
    }
  }

  // Calculate short shift abbreviation code and label
  // «ر» برای روزکاری، «ش» برای شبکاری، «ع» برای عصرکاری، «ا» برای استراحت/آف، «۲۴» برای شیفت ۲۴ ساعته
  let shortCode = 'ر';
  let codeDescription = 'روزکار';

  if (override) {
    if (override.type === 'leave') {
      if (override.leaveType === 'hourly') {
        shortCode = 'مس';
        codeDescription = override.hourlyLeaveHours
          ? `مرخصی ساعتی (${toPersianDigits(override.hourlyLeaveHours)}س)`
          : 'مرخصی ساعتی';
      } else {
        shortCode = 'م';
        codeDescription = 'مرخصی';
      }
    } else if (override.type === 'swap') {
      const t = (override.shiftTitle || '').toLowerCase();
      if (isOff || t.includes('استراحت') || t.includes('آف')) {
        shortCode = 'ا';
        codeDescription = 'استراحت (واگذاری به همکار)';
      } else if (t.includes('۲۴') || t.includes('24') || t.includes('شبانه‌روزی') || t.includes('شبانه روزی')) {
        shortCode = '۲۴';
        codeDescription = 'شیفت ۲۴س (جابجایی)';
      } else if (t.includes('شب') || t.includes('night')) {
        shortCode = 'ش';
        codeDescription = 'شب‌کار (جابجایی)';
      } else if (t.includes('عصر') || t.includes('evening')) {
        shortCode = 'ع';
        codeDescription = 'عصرکار (جابجایی)';
      } else {
        shortCode = 'ر';
        codeDescription = 'روزکار (جابجایی)';
      }
    } else if (override.type === 'overtime') {
      shortCode = 'اض';
      codeDescription = 'اضافه‌کاری';
    } else if (override.type === 'hourly_work') {
      shortCode = 'س';
      codeDescription = 'کارکرد ساعتی';
    } else if (override.type === 'mission') {
      shortCode = 'ما';
      codeDescription = 'مأموریت کاری';
    } else if (override.type === 'custom_shift') {
      const t = (override.shiftTitle || '').trim();
      if (t.includes('۲۴') || t.includes('24') || t.includes('شبانه‌روزی') || t.includes('شبانه روزی')) {
        shortCode = '۲۴';
        codeDescription = 'شیفت ۲۴ ساعته';
      } else if (t.includes('شب')) {
        shortCode = 'ش';
        codeDescription = 'شب‌کار';
      } else if (t.includes('عصر')) {
        shortCode = 'ع';
        codeDescription = 'عصرکار';
      } else if (t.includes('استراحت') || t.includes('آف')) {
        shortCode = 'ا';
        codeDescription = 'استراحت / آف';
      } else {
        shortCode = 'ر';
        codeDescription = t || 'روزکار';
      }
    }
  } else {
    const title = (baseStep.title || '').trim();
    const type = baseStep.type;
    if (type === '24h' || title.includes('۲۴') || title.includes('24') || title.includes('شبانه‌روزی') || title.includes('شبانه روزی')) {
      shortCode = '۲۴';
      codeDescription = 'شیفت ۲۴ ساعته';
    } else if (type === 'night' || title.includes('شب')) {
      shortCode = 'ش';
      codeDescription = 'شب‌کار';
    } else if (type === 'evening' || title.includes('عصر')) {
      shortCode = 'ع';
      codeDescription = 'عصرکار';
    } else if (type === 'off' || title.includes('استراحت') || title.includes('آف')) {
      shortCode = 'ا';
      codeDescription = 'استراحت / آف';
    } else {
      shortCode = 'ر';
      codeDescription = 'روزکار';
    }
  }

  return {
    step: baseStep,
    dayIndexInStep: normalizedIdx,
    totalCycleDay: cycleLength,
    isWorkDay,
    isOff,
    override,
    displayTitle,
    displayTime,
    displayColor,
    isLeave,
    isSwap,
    hasNote,
    shortCode,
    codeDescription,
  };
}

/**
 * Calculates the duration in hours between two HH:mm strings.
 * Handles shifts crossing midnight (e.g. 19:00 to 07:00 = 12h, 22:00 to 06:00 = 8h).
 */
export function computeTimeSpanHours(
  startTime?: string,
  endTime?: string,
  defaultHours: number = 8
): number {
  if (!startTime || !endTime) return defaultHours;
  const parseMin = (t: string): number | null => {
    const parts = t.trim().split(':');
    if (parts.length < 2) return null;
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return null;
    return h * 60 + m;
  };

  const startMin = parseMin(startTime);
  const endMin = parseMin(endTime);
  if (startMin === null || endMin === null) return defaultHours;

  let diff = endMin - startMin;
  if (diff < 0) {
    // Crosses midnight, e.g. 19:00 to 07:00 -> +24h
    diff += 24 * 60;
  } else if (diff === 0) {
    return defaultHours > 0 ? defaultHours : 24;
  }

  const hours = diff / 60;
  return Math.round(hours * 100) / 100;
}

/**
 * Calculates accurate working hours for a shift step based on actual start and end times.
 * Supports cross-midnight shifts (e.g. 19:00 to 07:00 = 12h, 08:00 to 16:00 = 8h).
 */
export function computeStepWorkHours(step: ShiftPatternStep): number {
  if (!step || step.type === 'off') return 0;
  if (step.type === '24h') {
    if (step.startTime && step.endTime && step.startTime !== step.endTime) {
      return computeTimeSpanHours(step.startTime, step.endTime, 24);
    }
    return 24;
  }

  const defaultByType =
    step.type === 'night' ? 12 :
    step.type === 'evening' ? 8 :
    step.type === 'day' ? 12 : 8;

  if (step.startTime && step.endTime) {
    const hours = computeTimeSpanHours(step.startTime, step.endTime, defaultByType);
    return hours > 0 ? hours : defaultByType;
  }

  return defaultByType;
}

export function computeShiftHoursWithOverride(step: ShiftPatternStep, override?: DayOverride, displayTitle = ''): number {
  const scheduledHours = computeStepWorkHours(step);
  if (override?.type === 'custom_shift') {
    return override.startTime && override.endTime
      ? computeTimeSpanHours(override.startTime, override.endTime, 8)
      : scheduledHours || 8;
  }
  if (override?.type === 'swap') {
    if (override.swapDirection === 'give_shift') return 0;
    if (override.swapDirection === 'take_shift') {
      return override.startTime && override.endTime
        ? computeTimeSpanHours(override.startTime, override.endTime, 12)
        : displayTitle.includes('24') ? 24 : displayTitle.includes('عصر') ? 8 : 12;
    }
    return override.startTime && override.endTime
      ? computeTimeSpanHours(override.startTime, override.endTime, scheduledHours || 12)
      : scheduledHours || 12;
  }
  return scheduledHours;
}

export function computeOvertimeHours(override: DayOverride): number {
  return override.overtimeHours ||
    (override.startTime && override.endTime ? computeTimeSpanHours(override.startTime, override.endTime, 4) : 4);
}

/**
 * Calculates full monthly stats for a profile based on actual start and end times
 * of shifts and day overrides (hourly leave, overtime, missions, swaps).
 */
export function calculateProfileMonthStats(
  profile: ShiftProfile,
  year: number,
  month: number,
  overrides: DayOverride[] = []
): {
  totalWorkDays: number;
  totalOffDays: number;
  totalLeaves: number;
  annualLeavesCount: number;
  sickLeavesCount: number;
  hourlyLeavesCount: number;
  hourlyLeaveHours: number;
  totalSwaps: number;
  totalHours: number;
  totalOvertimeHours: number;
  totalNeutralWorkHours: number;
  dayShiftsCount: number;
  nightShiftsCount: number;
  eveningShiftsCount: number;
  twentyFourHoursCount: number;
  missionDaysCount: number;
  overtimeDaysCount: number;
} {
  const daysInMonth = getDaysInJalaliMonth(year, month);
  let totalWorkDays = 0;
  let totalOffDays = 0;
  let totalLeaves = 0;
  let annualLeavesCount = 0;
  let sickLeavesCount = 0;
  let hourlyLeavesCount = 0;
  let hourlyLeaveHours = 0;
  let totalSwaps = 0;
  let totalHours = 0;
  let totalOvertimeHours = 0;
  let totalNeutralWorkHours = 0;
  let dayShiftsCount = 0;
  let nightShiftsCount = 0;
  let eveningShiftsCount = 0;
  let twentyFourHoursCount = 0;
  let missionDaysCount = 0;
  let overtimeDaysCount = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const resolved = resolveShiftForDate(profile, { year, month, day }, overrides);
    const ov = resolved.override;
    const scheduledHours = computeStepWorkHours(resolved.step);

    if (ov?.type === 'overtime') {
      overtimeDaysCount++;
      totalWorkDays++;
      const otHours = computeOvertimeHours(ov);
      totalOvertimeHours += otHours;

      // If the scheduled day was already a work shift, add regular shift hours too
      if (resolved.step.type !== 'off') {
        totalHours += scheduledHours + otHours;
        if (resolved.step.type === 'day') dayShiftsCount++;
        else if (resolved.step.type === 'night') nightShiftsCount++;
        else if (resolved.step.type === 'evening') eveningShiftsCount++;
        else if (resolved.step.type === '24h') twentyFourHoursCount++;
      } else {
        totalHours += otHours;
      }
    } else if (ov?.type === 'hourly_work') {
      const nwHours = ov.neutralWorkHours || 8;
      totalNeutralWorkHours += nwHours;
      totalHours += nwHours;
      totalWorkDays++;
      if (resolved.step.type === 'day') dayShiftsCount++;
      else if (resolved.step.type === 'night') nightShiftsCount++;
      else if (resolved.step.type === 'evening') eveningShiftsCount++;
      else if (resolved.step.type === '24h') twentyFourHoursCount++;
    } else if (resolved.isLeave) {
      if (ov?.leaveType === 'hourly') {
        hourlyLeavesCount++;
        const leaveH = ov.hourlyLeaveHours || 2;
        hourlyLeaveHours += leaveH;
        const combinedOvertime = Math.max(0, ov.overtimeHours || 0);
        if (combinedOvertime > 0) {
          overtimeDaysCount++;
          totalOvertimeHours += combinedOvertime;
          totalHours += combinedOvertime;
        }

        if (resolved.step.type !== 'off') {
          totalWorkDays++;
          const workedH = Math.max(0, scheduledHours - leaveH);
          totalHours += workedH;

          if (resolved.step.type === 'day') dayShiftsCount++;
          else if (resolved.step.type === 'night') nightShiftsCount++;
          else if (resolved.step.type === 'evening') eveningShiftsCount++;
          else if (resolved.step.type === '24h') twentyFourHoursCount++;
        } else {
          if (combinedOvertime > 0) totalWorkDays++;
          else totalOffDays++;
        }
      } else {
        totalLeaves++;
        if (ov?.leaveType === 'sick') {
          sickLeavesCount++;
        } else {
          annualLeavesCount++;
        }
        totalOffDays++;
      }
    } else if (ov?.type === 'mission') {
      missionDaysCount++;
      totalWorkDays++;
      const mHours =
        ov.missionType === 'hourly'
          ? (resolved.step.type === 'off' ? Math.max(0, ov.missionHours ?? 0) : scheduledHours)
          : scheduledHours > 0
          ? scheduledHours
          : 8;
      totalHours += mHours;

      if (resolved.step.type === 'day') dayShiftsCount++;
      else if (resolved.step.type === 'night') nightShiftsCount++;
      else if (resolved.step.type === 'evening') eveningShiftsCount++;
      else if (resolved.step.type === '24h') twentyFourHoursCount++;
    } else if (ov?.type === 'custom_shift') {
      totalWorkDays++;
      const hours =
        ov.startTime && ov.endTime
          ? computeTimeSpanHours(ov.startTime, ov.endTime, 8)
          : scheduledHours > 0
          ? scheduledHours
          : 8;
      totalHours += hours;

      const t = (ov.shiftTitle || '').trim();
      if (t.includes('۲۴') || t.includes('24')) twentyFourHoursCount++;
      else if (t.includes('شب')) nightShiftsCount++;
      else if (t.includes('عصر')) eveningShiftsCount++;
      else dayShiftsCount++;
    } else if (resolved.isSwap) {
      totalSwaps++;
      if (ov?.swapDirection === 'give_shift') {
        // User gave shift to colleague -> user is off
        totalOffDays++;
      } else if (ov?.swapDirection === 'take_shift') {
        // User covered colleague's shift
        totalWorkDays++;
        const hours =
          ov.startTime && ov.endTime
            ? computeTimeSpanHours(ov.startTime, ov.endTime, 12)
            : resolved.displayTitle?.includes('24')
            ? 24
            : resolved.displayTitle?.includes('عصر')
            ? 8
            : 12;
        totalOvertimeHours += hours;
        totalHours += hours;

        if (
          resolved.displayTitle?.includes('۲۴') ||
          resolved.displayTitle?.includes('24')
        )
          twentyFourHoursCount++;
        else if (resolved.displayTitle?.includes('شب')) nightShiftsCount++;
        else if (resolved.displayTitle?.includes('عصر')) eveningShiftsCount++;
        else dayShiftsCount++;
      } else {
        // Mutual swap (give_and_take)
        if (resolved.isWorkDay) {
          totalWorkDays++;
          const hours =
            ov?.startTime && ov?.endTime
              ? computeTimeSpanHours(ov.startTime, ov.endTime, scheduledHours || 12)
              : scheduledHours > 0
              ? scheduledHours
              : 12;
          totalHours += hours;

          if (
            resolved.displayTitle?.includes('۲۴') ||
            resolved.displayTitle?.includes('24')
          )
            twentyFourHoursCount++;
          else if (resolved.displayTitle?.includes('شب')) nightShiftsCount++;
          else if (resolved.displayTitle?.includes('عصر')) eveningShiftsCount++;
          else dayShiftsCount++;
        } else {
          totalOffDays++;
        }
      }
    } else if (resolved.isWorkDay) {
      totalWorkDays++;
      totalHours += scheduledHours;
      if (resolved.step.type === 'day') {
        dayShiftsCount++;
      } else if (resolved.step.type === 'night') {
        nightShiftsCount++;
      } else if (resolved.step.type === 'evening') {
        eveningShiftsCount++;
      } else if (resolved.step.type === '24h') {
        twentyFourHoursCount++;
      } else {
        dayShiftsCount++;
      }
    } else {
      totalOffDays++;
    }
  }

  return {
    totalWorkDays,
    totalOffDays,
    totalLeaves,
    annualLeavesCount,
    sickLeavesCount,
    hourlyLeavesCount,
    hourlyLeaveHours,
    totalSwaps,
    totalHours: Math.round(totalHours * 100) / 100,
    totalOvertimeHours: Math.round(totalOvertimeHours * 100) / 100,
    totalNeutralWorkHours: Math.round(totalNeutralWorkHours * 100) / 100,
    dayShiftsCount,
    nightShiftsCount,
    eveningShiftsCount,
    twentyFourHoursCount,
    missionDaysCount,
    overtimeDaysCount,
  };
}

/**
 * Finds all days in a month where BOTH Profile A and Profile B are OFF
 * (Great for planning trips/gatherings with friends)
 */
export function findCoincidingOffDays(
  profileA: ShiftProfile,
  profileB: ShiftProfile,
  year: number,
  month: number,
  overrides: DayOverride[] = []
): number[] {
  const daysInMonth = getDaysInJalaliMonth(year, month);
  const matchingDays: number[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const target = { year, month, day };
    const resA = resolveShiftForDate(profileA, target, overrides);
    const resB = resolveShiftForDate(profileB, target, overrides);

    if (resA.isOff && resB.isOff) {
      matchingDays.push(day);
    }
  }

  return matchingDays;
}
