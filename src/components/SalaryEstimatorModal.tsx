import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Calculator,
  Printer,
  TrendingUp,
  Clock,
  Info,
  Calendar,
  Sparkles,
  Plus,
  Trash2,
  Check,
  Tag,
  SlidersHorizontal,
  Settings2,
  RotateCcw,
  Sun,
  ShieldCheck,
  FileText,
  Edit2,
  Coins,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
  Zap,
  CalendarSync,
  Layers,
  Briefcase,
} from 'lucide-react';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  getTodayJalali,
  getDaysInJalaliMonth,
  getWeekdayIndex,
} from '../utils/jalali';
import { getHolidayForDay } from '../utils/holidays';
import { resolveShiftForDate, computeStepWorkHours, computeShiftHoursWithOverride, computeOvertimeHours } from '../utils/patternEngine';
import { numberToPersianWords } from '../utils/numberToWords';
import { DayOverride, ShiftProfile } from '../types';

export interface CustomSalaryItem {
  id: string;
  title: string;
  type: 'earning' | 'deduction'; // مزایا (+) یا کسورات (-)
  calcMode: 'fixed' | 'percentage_base' | 'percentage_gross' | 'hourly'; // نوع محاسبه
  value: number; // مبلغ به تومان، درصد، یا نرخ ساعتی
  hours?: number; // برای محاسبه ساعتی
  enabled: boolean;
}

interface SalaryEstimatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOvertimeHours?: number;
  initialMonth?: number;
  initialYear?: number;
  initialPatternKind?: 'three_shift' | 'two_shift_12' | 'morning_evening' | 'fixed_night' | 'day_only';
  profiles?: ShiftProfile[];
  activeProfileId?: string;
  dayOverrides?: DayOverride[];
}

const STORAGE_SALARY_CONFIG_KEY = 'shiftyar_salary_estimator_config_v4';
const STORAGE_CUSTOM_ITEMS_KEY = 'shiftyar_salary_custom_items_v4';

const DEFAULT_CUSTOM_ITEMS: CustomSalaryItem[] = [
  {
    id: 'item-pres-1',
    title: 'فوق‌العاده جذب و تخصص',
    type: 'earning',
    calcMode: 'percentage_base',
    value: 12,
    enabled: true,
  },
  {
    id: 'item-pres-2',
    title: 'مزد سنوات ماهانه',
    type: 'earning',
    calcMode: 'fixed',
    value: 700000,
    enabled: true,
  },
  {
    id: 'item-pres-3',
    title: 'حق آلایندگی و سختی کار',
    type: 'earning',
    calcMode: 'fixed',
    value: 1200000,
    enabled: false,
  },
  {
    id: 'item-pres-4',
    title: 'صرف وقت و آمادگی نوبت',
    type: 'earning',
    calcMode: 'fixed',
    value: 850000,
    enabled: false,
  },
  {
    id: 'item-pres-5',
    title: 'بیمه تکمیلی درمان',
    type: 'deduction',
    calcMode: 'fixed',
    value: 420000,
    enabled: true,
  },
  {
    id: 'item-pres-6',
    title: 'صندوق وام / پس‌انداز رفاه',
    type: 'deduction',
    calcMode: 'fixed',
    value: 1500000,
    enabled: false,
  },
  {
    id: 'item-pres-7',
    title: 'کارت رفاهی / بن‌کارت فروشگاه',
    type: 'deduction',
    calcMode: 'fixed',
    value: 2000000,
    enabled: false,
  },
];

const PRESET_SUGGESTIONS = [
  {
    title: 'فوق‌العاده جذب و سرپرستی',
    type: 'earning' as const,
    calcMode: 'percentage_base' as const,
    defaultValue: 12,
    tip: 'درصدی از مزد پایه بر اساس رده شغلی',
  },
  {
    title: 'مزد سنوات ماهانه',
    type: 'earning' as const,
    calcMode: 'fixed' as const,
    defaultValue: 700000,
    tip: 'پایه سنوات تجمیعی سال‌های سابقه کار',
  },
  {
    title: 'حق تأهل مصوب قانون کار',
    type: 'earning' as const,
    calcMode: 'fixed' as const,
    defaultValue: 500000,
    tip: 'حق تأهل ماهانه کارگران متأهل',
  },
  {
    title: 'سختی کار و آلایندگی',
    type: 'earning' as const,
    calcMode: 'fixed' as const,
    defaultValue: 1500000,
    tip: 'محیط‌های شیفتی، نفت، گاز، بیمارستان و پتروشیمی',
  },
  {
    title: 'صرف وقت و آمادگی',
    type: 'earning' as const,
    calcMode: 'fixed' as const,
    defaultValue: 800000,
    tip: 'حضور زودهنگام جهت تحویل و تحول شیفت',
  },
  {
    title: 'حق ورزش و تندرستی',
    type: 'earning' as const,
    calcMode: 'fixed' as const,
    defaultValue: 450000,
    tip: 'مزایای رفاهی ماهانه پرسنل',
  },
  {
    title: 'پاداش بهره‌وری / راندمان',
    type: 'earning' as const,
    calcMode: 'fixed' as const,
    defaultValue: 2500000,
    tip: 'پاداش ماهانه تولید و عملکرد',
  },
  {
    title: 'بیمه تکمیلی درمان',
    type: 'deduction' as const,
    calcMode: 'fixed' as const,
    defaultValue: 450000,
    tip: 'حق بیمه سهم کارمند برای بیمه تکمیلی',
  },
  {
    title: 'صندوق وام / پس‌انداز',
    type: 'deduction' as const,
    calcMode: 'fixed' as const,
    defaultValue: 1500000,
    tip: 'کسر اقساط وام شرکت یا صندوق قرض‌الحسنه',
  },
  {
    title: 'کارت رفاهی / بن فروشگاه',
    type: 'deduction' as const,
    calcMode: 'fixed' as const,
    defaultValue: 2000000,
    tip: 'خرید از فروشگاه‌های رفاه، اتکا، مهرکارت و...',
  },
  {
    title: 'مساعده دریافتی ماه',
    type: 'deduction' as const,
    calcMode: 'fixed' as const,
    defaultValue: 3000000,
    tip: 'مبالغ پیش‌دریافت بین‌ماهی',
  },
];

/**
 * تبدیل رشته حاوی اعداد فارسی، عربی یا انگلیسی و کاما به عدد معتبر
 */
export function parseFlexibleNumber(value: string | number | undefined | null): number {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return isNaN(value) ? 0 : value;
  let str = String(value).trim();
  if (!str) return 0;
  const persianDigits = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
  const arabicDigits = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
  for (let i = 0; i < 10; i++) {
    str = str.replace(persianDigits[i], String(i)).replace(arabicDigits[i], String(i));
  }
  let clean = str.replace(/[,،٬]/g, '');
  if ((clean.match(/\./g) || []).length > 1) {
    clean = clean.replace(/\./g, '');
  }
  clean = clean.replace(/^\.+|\.+$/g, '');
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : parsed;
}

export const SalaryEstimatorModal: React.FC<SalaryEstimatorModalProps> = ({
  isOpen,
  onClose,
  initialOvertimeHours = 0,
  initialMonth,
  initialYear,
  initialPatternKind = 'two_shift_12',
  profiles = [],
  activeProfileId = '',
  dayOverrides = [],
}) => {
  const today = getTodayJalali();
  const [year, setYear] = useState<number>(initialYear || today.year);
  const [month, setMonth] = useState<number>(initialMonth || today.month);

  useEffect(() => {
    if (initialYear) setYear(initialYear);
    if (initialMonth) setMonth(initialMonth);
  }, [initialYear, initialMonth]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  // وضعیت اتصال خودکار به تقویم شیفت کاربر (پیش‌فرض: فعال در صورت وجود اطلاعات)
  const [autoSyncWithCalendar, setAutoSyncWithCalendar] = useState<boolean>(true);

  // پیدا کردن پروفایل فعال شیفت
  const currentProfile = useMemo(() => {
    return profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;
  }, [profiles, activeProfileId]);

  // محاسبه هوشمند کارکردهای ماه از تقویم
  const calendarMonthlyStats = useMemo(() => {
    const daysInMonth = getDaysInJalaliMonth(year, month);
    let totalWorkDays = 0; // روزهای کاری (غیر آف و غیر مرخصی کامل)
    let totalShiftDays = 0; // روزهایی که در نوبت‌کاری قرار گرفته است
    let totalOvertimeHours = 0; // مجموع ساعات اضافه کاری
    let totalHolidayWorkHours = 0; // ساعت کارکرد در تعطیلات رسمی
    let totalFridayWorkDays = 0; // روزهای جمعه‌ای که سر شیفت بوده است
    let totalLeaveDays = 0; // روزهای مرخصی کامل
    let totalOffDays = 0; // روزهای استراحت
    let totalMissionDays = 0; // روزهای مأموریت کاری

    for (let d = 1; d <= daysInMonth; d++) {
      const weekday = getWeekdayIndex({ year, month, day: d });
      const isFriday = weekday === 6;
      const holiday = getHolidayForDay(month, d, year);
      const isOfficialHoliday = Boolean(holiday?.isHoliday);

      // تطبیق شیفت برای روز مورد نظر
      const resolved = currentProfile
        ? resolveShiftForDate(currentProfile, { year, month, day: d }, dayOverrides)
        : null;

      // اضافه کاری ثبت شده روی روز در تقویم
      const dayOv = dayOverrides.find(
        (ov) =>
          ov.jalaliYear === year &&
          ov.jalaliMonth === month &&
          ov.jalaliDay === d &&
          (!currentProfile || ov.profileId === currentProfile.id)
      );

      if (dayOv?.type === 'overtime') {
        totalOvertimeHours += computeOvertimeHours(dayOv);
      } else if (dayOv?.overtimeHours && dayOv.overtimeHours > 0) {
        totalOvertimeHours += dayOv.overtimeHours;
      }

      if (dayOv?.type === 'mission') {
        totalMissionDays += 1;
      }

      if (resolved) {
        if (resolved.isLeave) {
          if (dayOv?.leaveType === 'hourly') {
            // Hourly leave: person still works the day minus leave hours
            totalWorkDays += 1;
            totalShiftDays += 1;
            const shiftHours = computeStepWorkHours(resolved.step);
            const actualHours = Math.max(0, shiftHours - (dayOv.hourlyLeaveHours || 0));

            if (isFriday) {
              totalFridayWorkDays += 1;
            }
            if (isOfficialHoliday) {
              totalHolidayWorkHours += actualHours;
            }
          } else {
            totalLeaveDays += 1;
          }
        } else if (resolved.isOff) {
          totalOffDays += 1;
        } else {
          // روز کاری فعال
          totalWorkDays += 1;
          totalShiftDays += 1;

          // طول واقعی شیفت بر اساس زمان شروع و پایان واقعی الگو
          const shiftHours = computeShiftHoursWithOverride(resolved.step, dayOv, resolved.displayTitle);

          // بررسی جمعه‌کاری
          if (isFriday) {
            totalFridayWorkDays += 1;
          }

          // بررسی تعطیل‌کاری رسمی (اگر جمعه نباشد یا تعطیل رسمی تقویم باشد)
          if (isOfficialHoliday) {
            totalHolidayWorkHours += shiftHours;
          }
        }
      }
    }

    return {
      daysInMonth,
      totalWorkDays,
      totalShiftDays,
      totalOvertimeHours,
      totalHolidayWorkHours,
      totalFridayWorkDays,
      totalLeaveDays,
      totalOffDays,
      totalMissionDays,
      hasCalendarData: Boolean(currentProfile && (totalWorkDays > 0 || totalOvertimeHours > 0 || totalMissionDays > 0)),
    };
  }, [year, month, currentProfile, dayOverrides]);

  // وضعیت تب فعال: 'calculator' (ماشین‌حساب و شخصی‌سازی) یا 'payslip' (فیش ۳ ستونه رسمی)
  const [activeViewTab, setActiveViewTab] = useState<'calculator' | 'payslip'>('calculator');

  // واحد نمایش مبالغ: تومان یا ریال
  const [currencyUnit, setCurrencyUnit] = useState<'toman' | 'rial'>('toman');

  // ۱. اطلاعات کارکردها و کمیت‌ها (سایر)
  const [workDaysCountInput, setWorkDaysCountInput] = useState<string>('30');
  const [shiftWorkDaysCountInput, setShiftWorkDaysCountInput] = useState<string>('30');

  // ۲. حقوق پایه و موظفی
  const defaultInitialShiftPercent = initialPatternKind === 'two_shift_12' ? 22.5 : 15;
  const [baseSalaryInput, setBaseSalaryInput] = useState<string>('15000000');
  const [shiftPercentInput, setShiftPercentInput] = useState<string>(String(defaultInitialShiftPercent));
  const [monthlyDutyHoursInput, setMonthlyDutyHoursInput] = useState<string>('220');

  // ۳. اضافه‌کاری عادی
  const [overtimeHoursInput, setOvertimeHoursInput] = useState<string>(String(initialOvertimeHours || 24));
  const [overtimeMultiplierInput, setOvertimeMultiplierInput] = useState<string>('1.4');
  const [overtimeBaseIncludeAdditions, setOvertimeBaseIncludeAdditions] = useState<boolean>(false);

  // ۴. تعطیل‌کاری (تعطیلات رسمی تقویم)
  const [holidayWorkHoursInput, setHolidayWorkHoursInput] = useState<string>('12');
  const [holidayMultiplierInput, setHolidayMultiplierInput] = useState<string>('1.4');

  // ۵. جمعه‌کاری (روزهای جمعه ماه)
  const [fridayWorkDaysInput, setFridayWorkDaysInput] = useState<string>('2');
  const [fridayCalcMethod, setFridayCalcMethod] = useState<'statutory_percent' | 'overtime_multiplier' | 'fixed_amount'>(
    'statutory_percent'
  );
  const [fridayStatutoryPercentInput, setFridayStatutoryPercentInput] = useState<string>('40');
  const [fridayHolidayMultiplierInput, setFridayHolidayMultiplierInput] = useState<string>('1.8');
  const [fridayShiftHoursPerDayInput, setFridayShiftHoursPerDayInput] = useState<string>('12');
  const [fridayFixedAmountPerDayInput, setFridayFixedAmountPerDayInput] = useState<string>('700000');

  // ۵.۱. مأموریت کاری (ماده ۴۶ قانون کار)
  const [missionDaysInput, setMissionDaysInput] = useState<string>('0');
  const [missionRateMultiplierInput, setMissionRateMultiplierInput] = useState<string>('1.0'); // ضریب مزد روزانه (حداقل قانون کار ۱.۰)

  // ۶. مزایای قانونی کارگری
  const [housingAllowanceInput, setHousingAllowanceInput] = useState<string>('900000');
  const [groceryAllowanceInput, setGroceryAllowanceInput] = useState<string>('1400000');
  const [marriageAllowanceInput, setMarriageAllowanceInput] = useState<string>('500000');
  const [childrenCountInput, setChildrenCountInput] = useState<string>('1');
  const [includeDeductions, setIncludeDeductions] = useState<boolean>(true);
  const [includeBenefits, setIncludeBenefits] = useState<boolean>(true);

  // ۷. پنل تنظیمات پیشرفته ضرایب
  const [showFormulaCustomizer, setShowFormulaCustomizer] = useState<boolean>(false);

  // ۸. مدیریت آیتم‌های سفارشی (مزایا و کسورات دلخواه)
  const [customItems, setCustomItems] = useState<CustomSalaryItem[]>(DEFAULT_CUSTOM_ITEMS);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemType, setNewItemType] = useState<'earning' | 'deduction'>('earning');
  const [newItemCalcMode, setNewItemCalcMode] = useState<CustomSalaryItem['calcMode']>('fixed');
  const [newItemValueInput, setNewItemValueInput] = useState<string>('1000000');
  const [newItemHoursInput, setNewItemHoursInput] = useState<string>('10');

  const [savedSuccessToast, setSavedSuccessToast] = useState(false);

  // تبدیل ورودی‌ها به مقادیر عددی
  const baseSalary = parseFlexibleNumber(baseSalaryInput);
  const shiftPercent = parseFlexibleNumber(shiftPercentInput);
  const monthlyDutyHours = parseFlexibleNumber(monthlyDutyHoursInput) || 220;
  const workDaysCount = parseFlexibleNumber(workDaysCountInput) || 30;
  const shiftWorkDaysCount = parseFlexibleNumber(shiftWorkDaysCountInput) || 30;
  const overtimeHours = parseFlexibleNumber(overtimeHoursInput);
  const overtimeMultiplier = parseFlexibleNumber(overtimeMultiplierInput);
  const holidayWorkHours = parseFlexibleNumber(holidayWorkHoursInput);
  const holidayMultiplier = parseFlexibleNumber(holidayMultiplierInput);

  const fridayWorkDays = parseFlexibleNumber(fridayWorkDaysInput);
  const fridayStatutoryPercent = parseFlexibleNumber(fridayStatutoryPercentInput);
  const fridayHolidayMultiplier = parseFlexibleNumber(fridayHolidayMultiplierInput);
  const fridayShiftHoursPerDay = parseFlexibleNumber(fridayShiftHoursPerDayInput);
  const fridayFixedAmountPerDay = parseFlexibleNumber(fridayFixedAmountPerDayInput);

  const missionDays = parseFlexibleNumber(missionDaysInput);
  const missionRateMultiplier = parseFlexibleNumber(missionRateMultiplierInput) || 1.0;

  const housingAllowance = parseFlexibleNumber(housingAllowanceInput);
  const groceryAllowance = parseFlexibleNumber(groceryAllowanceInput);
  const marriageAllowance = parseFlexibleNumber(marriageAllowanceInput);
  const childrenCount = parseFlexibleNumber(childrenCountInput);
  const newItemValue = parseFlexibleNumber(newItemValueInput);
  const newItemHours = parseFlexibleNumber(newItemHoursInput) || 1;

  // ضریب واحد پول برای نمایش (تومان = ۱ ، ریال = ۱۰)
  const unitMultiplier = currencyUnit === 'rial' ? 10 : 1;
  const unitLabel = currencyUnit === 'rial' ? 'ریال' : 'تومان';

  // بازیابی تنظیمات از LocalStorage
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(STORAGE_SALARY_CONFIG_KEY);
      if (savedConfig) {
        const p = JSON.parse(savedConfig);
        if (p.baseSalary !== undefined) setBaseSalaryInput(String(p.baseSalary));
        if (p.shiftPercent !== undefined) setShiftPercentInput(String(p.shiftPercent));
        if (p.monthlyDutyHours !== undefined) setMonthlyDutyHoursInput(String(p.monthlyDutyHours));
        if (p.workDaysCount !== undefined) setWorkDaysCountInput(String(p.workDaysCount));
        if (p.shiftWorkDaysCount !== undefined) setShiftWorkDaysCountInput(String(p.shiftWorkDaysCount));
        if (p.overtimeHours !== undefined) setOvertimeHoursInput(String(p.overtimeHours));
        if (p.overtimeMultiplier !== undefined) setOvertimeMultiplierInput(String(p.overtimeMultiplier));
        if (p.holidayWorkHours !== undefined) setHolidayWorkHoursInput(String(p.holidayWorkHours));
        if (p.holidayMultiplier !== undefined) setHolidayMultiplierInput(String(p.holidayMultiplier));
        if (p.overtimeBaseIncludeAdditions !== undefined) setOvertimeBaseIncludeAdditions(p.overtimeBaseIncludeAdditions);
        if (p.fridayWorkDays !== undefined) setFridayWorkDaysInput(String(p.fridayWorkDays));
        if (p.fridayCalcMethod) setFridayCalcMethod(p.fridayCalcMethod);
        if (p.fridayStatutoryPercent !== undefined) setFridayStatutoryPercentInput(String(p.fridayStatutoryPercent));
        if (p.fridayHolidayMultiplier !== undefined) setFridayHolidayMultiplierInput(String(p.fridayHolidayMultiplier));
        if (p.fridayShiftHoursPerDay !== undefined) setFridayShiftHoursPerDayInput(String(p.fridayShiftHoursPerDay));
        if (p.fridayFixedAmountPerDay !== undefined) setFridayFixedAmountPerDayInput(String(p.fridayFixedAmountPerDay));
        if (p.missionDays !== undefined) setMissionDaysInput(String(p.missionDays));
        if (p.missionRateMultiplier !== undefined) setMissionRateMultiplierInput(String(p.missionRateMultiplier));
        if (p.housingAllowance !== undefined) setHousingAllowanceInput(String(p.housingAllowance));
        if (p.groceryAllowance !== undefined) setGroceryAllowanceInput(String(p.groceryAllowance));
        if (p.marriageAllowance !== undefined) setMarriageAllowanceInput(String(p.marriageAllowance));
        if (p.childrenCount !== undefined) setChildrenCountInput(String(p.childrenCount));
        if (p.currencyUnit) setCurrencyUnit(p.currencyUnit);
        if (p.autoSyncWithCalendar !== undefined) setAutoSyncWithCalendar(p.autoSyncWithCalendar);
      }

      const savedCustom = localStorage.getItem(STORAGE_CUSTOM_ITEMS_KEY);
      if (savedCustom) {
        const parsedCustom = JSON.parse(savedCustom);
        if (Array.isArray(parsedCustom) && parsedCustom.length > 0) {
          setCustomItems(parsedCustom);
        }
      }
    } catch (e) {
      console.error('Failed to load salary config:', e);
    }
  }, []);

  // ذخیره تنظیمات
  const handleSavePreferences = () => {
    try {
      localStorage.setItem(
        STORAGE_SALARY_CONFIG_KEY,
        JSON.stringify({
          baseSalary,
          shiftPercent,
          monthlyDutyHours,
          workDaysCount,
          shiftWorkDaysCount,
          overtimeHours,
          overtimeMultiplier,
          holidayWorkHours,
          holidayMultiplier,
          overtimeBaseIncludeAdditions,
          fridayWorkDays,
          fridayCalcMethod,
          fridayStatutoryPercent,
          fridayHolidayMultiplier,
          fridayShiftHoursPerDay,
          fridayFixedAmountPerDay,
          missionDays,
          missionRateMultiplier,
          housingAllowance,
          groceryAllowance,
          marriageAllowance,
          childrenCount,
          currencyUnit,
          autoSyncWithCalendar,
        })
      );
      localStorage.setItem(STORAGE_CUSTOM_ITEMS_KEY, JSON.stringify(customItems));
      setSavedSuccessToast(true);
      setTimeout(() => setSavedSuccessToast(false), 2500);
    } catch (e) {
      console.error('Failed to save salary config:', e);
    }
  };

  // همگام‌سازی مقادیر فرم با داده‌های تقویم شیفت
  const applyCalendarValuesToInputs = () => {
    if (!calendarMonthlyStats.hasCalendarData) return;
    if (calendarMonthlyStats.totalWorkDays > 0) {
      setWorkDaysCountInput(String(calendarMonthlyStats.totalWorkDays));
      setShiftWorkDaysCountInput(String(calendarMonthlyStats.totalShiftDays));
    }
    setOvertimeHoursInput(String(calendarMonthlyStats.totalOvertimeHours));
    setHolidayWorkHoursInput(String(calendarMonthlyStats.totalHolidayWorkHours));
    setFridayWorkDaysInput(String(calendarMonthlyStats.totalFridayWorkDays));
    setMissionDaysInput(String(calendarMonthlyStats.totalMissionDays));
  };

  // همگام‌سازی خودکار در صورت تغییر ماه، پروفایل یا فعال بودن سوییچ
  useEffect(() => {
    if (autoSyncWithCalendar && calendarMonthlyStats.hasCalendarData) {
      applyCalendarValuesToInputs();
    }
  }, [
    autoSyncWithCalendar,
    calendarMonthlyStats.hasCalendarData,
    calendarMonthlyStats.totalWorkDays,
    calendarMonthlyStats.totalShiftDays,
    calendarMonthlyStats.totalOvertimeHours,
    calendarMonthlyStats.totalHolidayWorkHours,
    calendarMonthlyStats.totalFridayWorkDays,
    calendarMonthlyStats.totalMissionDays,
  ]);

  // بازنشانی به استاندارد قانون کار
  const handleResetToLaborLaw = () => {
    setShiftPercentInput('22.5');
    setMonthlyDutyHoursInput('220');
    setOvertimeMultiplierInput('1.4');
    setHolidayMultiplierInput('1.4');
    setOvertimeBaseIncludeAdditions(false);
    setFridayCalcMethod('statutory_percent');
    setFridayStatutoryPercentInput('40');
    setFridayHolidayMultiplierInput('1.8');
    setFridayShiftHoursPerDayInput('12');
    setFridayFixedAmountPerDayInput('700000');
    setMissionRateMultiplierInput('1.0');
  };

  const saveCustomItemsToStorage = (updated: CustomSalaryItem[]) => {
    setCustomItems(updated);
    try {
      localStorage.setItem(STORAGE_CUSTOM_ITEMS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save custom items:', e);
    }
  };

  const handleToggleCustomItem = (id: string) => {
    const updated = customItems.map((item) =>
      item.id === id ? { ...item, enabled: !item.enabled } : item
    );
    saveCustomItemsToStorage(updated);
  };

  const handleDeleteCustomItem = (id: string) => {
    const updated = customItems.filter((item) => item.id !== id);
    saveCustomItemsToStorage(updated);
  };

  const handleOpenEditItem = (item: CustomSalaryItem) => {
    setEditingItemId(item.id);
    setNewItemTitle(item.title);
    setNewItemType(item.type);
    setNewItemCalcMode(item.calcMode);
    setNewItemValueInput(String(item.value));
    setNewItemHoursInput(String(item.hours || 10));
    setIsAddingItem(true);
  };

  const handleSaveCustomItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;

    if (editingItemId) {
      const updated = customItems.map((item) =>
        item.id === editingItemId
          ? {
              ...item,
              title: newItemTitle.trim(),
              type: newItemType,
              calcMode: newItemCalcMode,
              value: Math.max(0, newItemValue),
              hours: newItemCalcMode === 'hourly' ? Math.max(0, newItemHours) : undefined,
            }
          : item
      );
      saveCustomItemsToStorage(updated);
    } else {
      const newItem: CustomSalaryItem = {
        id: 'custom-' + Date.now(),
        title: newItemTitle.trim(),
        type: newItemType,
        calcMode: newItemCalcMode,
        value: Math.max(0, newItemValue),
        hours: newItemCalcMode === 'hourly' ? Math.max(0, newItemHours) : undefined,
        enabled: true,
      };
      saveCustomItemsToStorage([...customItems, newItem]);
    }

    setEditingItemId(null);
    setNewItemTitle('');
    setIsAddingItem(false);
  };

  const handleApplyPreset = (preset: (typeof PRESET_SUGGESTIONS)[0]) => {
    setEditingItemId(null);
    setNewItemTitle(preset.title);
    setNewItemType(preset.type);
    setNewItemCalcMode(preset.calcMode);
    setNewItemValueInput(String(preset.defaultValue));
    setIsAddingItem(true);
  };

  // محاسبات کامل حقوق و دستمزد
  const calculations = useMemo(() => {
    const safeMonthlyHours = monthlyDutyHours > 0 ? monthlyDutyHours : 220;

    // آیتم‌های مزایای درصدی یا ثابت اختصاصی قبل از ناخالص
    const preGrossItems = customItems.filter((i) => i.enabled && i.type === 'earning');
    const customBaseAdditions = preGrossItems
      .filter((i) => i.calcMode === 'percentage_base' || i.calcMode === 'fixed')
      .reduce((sum, item) => {
        const val =
          item.calcMode === 'percentage_base'
            ? Math.round(baseSalary * (item.value / 100))
            : item.value;
        return sum + val;
      }, 0);

    const wageBaseForHourly = overtimeBaseIncludeAdditions
      ? baseSalary + customBaseAdditions
      : baseSalary;

    const hourlyBaseRate = Math.round(wageBaseForHourly / safeMonthlyHours);
    const dailyBaseRate = Math.round(baseSalary / 30);

    // نوبت‌کاری (حق شیفت)
    const safeShiftPercent = Math.max(0, shiftPercent);
    const shiftAllowanceAmount = Math.round(baseSalary * (safeShiftPercent / 100));

    // اضافه‌کاری عادی
    const overtimeHourlyRate = Math.round(hourlyBaseRate * overtimeMultiplier);
    const overtimeTotalAmount = Math.round(overtimeHours * overtimeHourlyRate);

    // تعطیل‌کاری (تعطیلات رسمی تقویم غیر جمعه)
    const holidayHourlyRate = Math.round(hourlyBaseRate * holidayMultiplier);
    const holidayTotalAmount = Math.round(holidayWorkHours * holidayHourlyRate);

    // جمعه‌کاری
    let fridayWorkTotalAmount = 0;
    let fridayMethodDescription = '';
    if (fridayCalcMethod === 'statutory_percent') {
      const ratePerFriday = Math.round(dailyBaseRate * (fridayStatutoryPercent / 100));
      fridayWorkTotalAmount = Math.round(fridayWorkDays * ratePerFriday);
      fridayMethodDescription = `ماده ۶۲ قانون کار (${toPersianDigits(fridayStatutoryPercent)}٪ مازاد)`;
    } else if (fridayCalcMethod === 'overtime_multiplier') {
      const hourlyFridayRate = Math.round(hourlyBaseRate * fridayHolidayMultiplier);
      const totalFridayHours = fridayWorkDays * fridayShiftHoursPerDay;
      fridayWorkTotalAmount = Math.round(totalFridayHours * hourlyFridayRate);
      fridayMethodDescription = `اضافه‌کار جمعه (${toPersianDigits(fridayHolidayMultiplier)}× ساعتی)`;
    } else {
      fridayWorkTotalAmount = Math.round(fridayWorkDays * fridayFixedAmountPerDay);
      fridayMethodDescription = `مبلغ مقطوع روزی ${toPersianDigits(fridayFixedAmountPerDay.toLocaleString('fa-IR'))} ت`;
    }

    // فوق‌العاده مأموریت (ماده ۴۶ قانون کار: حداقل برابر با یک روز مزد ثابت یا مبنا)
    const missionDailyRate = Math.round(dailyBaseRate * missionRateMultiplier);
    const missionAllowanceAmount = Math.round(missionDays * missionDailyRate);

    // مزایای قانونی مصوب کارگری
    const childAllowancePerChild = Math.round(dailyBaseRate * 3);
    const totalChildAllowance = includeBenefits ? childrenCount * childAllowancePerChild : 0;
    const totalHousing = includeBenefits ? housingAllowance : 0;
    const totalGrocery = includeBenefits ? groceryAllowance : 0;
    const totalMarriage = includeBenefits ? marriageAllowance : 0;
    const totalStatutoryBenefits = totalHousing + totalGrocery + totalMarriage + totalChildAllowance;

    // ناخالص مقدماتی برای محاسبه آیتم‌های وابسته به ناخالص
    const preliminaryGross =
      baseSalary +
      shiftAllowanceAmount +
      overtimeTotalAmount +
      holidayTotalAmount +
      fridayWorkTotalAmount +
      missionAllowanceAmount +
      totalStatutoryBenefits +
      customBaseAdditions;

    // محاسبه مبالغ آیتم‌های سفارشی مزایا
    const calculatedCustomEarnings = customItems
      .filter((i) => i.enabled && i.type === 'earning')
      .map((i) => {
        let amount = 0;
        if (i.calcMode === 'percentage_base') {
          amount = Math.round(baseSalary * (i.value / 100));
        } else if (i.calcMode === 'percentage_gross') {
          amount = Math.round(preliminaryGross * (i.value / 100));
        } else if (i.calcMode === 'hourly') {
          amount = Math.round((i.hours || 1) * i.value);
        } else {
          amount = i.value;
        }
        return { ...i, calculatedAmount: amount };
      });
    const customEarningsTotal = calculatedCustomEarnings.reduce(
      (sum, item) => sum + item.calculatedAmount,
      0
    );

    // ناخالص کل نهایی
    const grossSalary =
      baseSalary +
      shiftAllowanceAmount +
      overtimeTotalAmount +
      holidayTotalAmount +
      fridayWorkTotalAmount +
      missionAllowanceAmount +
      totalStatutoryBenefits +
      customEarningsTotal;

    // کسورات قانونی
    const insurableGross = grossSalary;
    const insuranceDeduction = includeDeductions ? Math.round(insurableGross * 0.07) : 0;
    const taxableBase = Math.max(0, grossSalary - 12000000);
    const taxDeduction = includeDeductions ? Math.round(taxableBase * 0.1) : 0;

    // محاسبه مبالغ آیتم‌های سفارشی کسورات
    const calculatedCustomDeductions = customItems
      .filter((i) => i.enabled && i.type === 'deduction')
      .map((i) => {
        let amount = 0;
        if (i.calcMode === 'percentage_base') {
          amount = Math.round(baseSalary * (i.value / 100));
        } else if (i.calcMode === 'percentage_gross') {
          amount = Math.round(grossSalary * (i.value / 100));
        } else if (i.calcMode === 'hourly') {
          amount = Math.round((i.hours || 1) * i.value);
        } else {
          amount = i.value;
        }
        return { ...i, calculatedAmount: amount };
      });
    const customDeductionsTotal = calculatedCustomDeductions.reduce(
      (sum, item) => sum + item.calculatedAmount,
      0
    );

    const totalDeductions = insuranceDeduction + taxDeduction + customDeductionsTotal;
    const netSalary = grossSalary - totalDeductions;

    return {
      hourlyBaseRate,
      dailyBaseRate,
      shiftPercent: safeShiftPercent,
      shiftAllowanceAmount,
      overtimeHourlyRate,
      overtimeTotalAmount,
      holidayHourlyRate,
      holidayTotalAmount,
      fridayWorkTotalAmount,
      fridayMethodDescription,
      missionDailyRate,
      missionAllowanceAmount,
      childAllowancePerChild,
      totalChildAllowance,
      totalHousing,
      totalGrocery,
      totalMarriage,
      totalStatutoryBenefits,
      calculatedCustomEarnings,
      customEarningsTotal,
      calculatedCustomDeductions,
      customDeductionsTotal,
      grossSalary,
      insuranceDeduction,
      taxDeduction,
      totalDeductions,
      netSalary,
    };
  }, [
    baseSalary,
    shiftPercent,
    monthlyDutyHours,
    overtimeHours,
    overtimeMultiplier,
    holidayWorkHours,
    holidayMultiplier,
    overtimeBaseIncludeAdditions,
    fridayWorkDays,
    fridayCalcMethod,
    fridayStatutoryPercent,
    fridayHolidayMultiplier,
    fridayShiftHoursPerDay,
    fridayFixedAmountPerDay,
    missionDays,
    missionRateMultiplier,
    housingAllowance,
    groceryAllowance,
    marriageAllowance,
    childrenCount,
    includeBenefits,
    includeDeductions,
    customItems,
  ]);

  if (!isOpen) return null;

  // تابع قالب‌بندی مبلغ متناسب با واحد تومان/ریال
  const formatMoney = (amountInToman: number): string => {
    const finalVal = Math.round(amountInToman * unitMultiplier);
    return toPersianDigits(finalVal.toLocaleString('fa-IR'));
  };

  // مبلغ خالص به حروف فارسی
  const netSalaryWords = numberToPersianWords(Math.round(calculations.netSalary * unitMultiplier));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col my-4 max-h-[94vh] overflow-hidden text-right">
        {/* Header Bar */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-xs border border-white/10">
              <Calculator className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight">
                  برآورد حقوق و فیش نوبت‌کاری
                </h2>
                {/* Interactive Month Switcher */}
                <div className="flex items-center bg-black/25 rounded-full px-1.5 py-0.5 border border-emerald-500/30 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    title="ماه بعد"
                    className="p-0.5 text-emerald-300 hover:text-white transition cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 text-emerald-300 font-bold whitespace-nowrap">
                    {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}
                  </span>
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    title="ماه قبل"
                    className="p-0.5 text-emerald-300 hover:text-white transition cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-emerald-200/80 mt-0.5">
                برآورد حقوق با استفاده از اطلاعات و ضرایب واردشده؛ مبلغ نهایی را با فیش حقوقی خود مقایسه کنید.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Currency Switcher */}
            <div className="flex items-center bg-black/30 rounded-xl p-0.5 border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setCurrencyUnit('toman')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  currencyUnit === 'toman'
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                تومان
              </button>
              <button
                type="button"
                onClick={() => setCurrencyUnit('rial')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  currencyUnit === 'rial'
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                ریال
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer"
              title="بستن"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center justify-between px-5 pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveViewTab('calculator')}
              className={`pb-2.5 px-3 font-black text-xs border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeViewTab === 'calculator'
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>تنظیم پارامترها و آیتم‌ها</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveViewTab('payslip')}
              className={`pb-2.5 px-3 font-black text-xs border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeViewTab === 'payslip'
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>پیش‌نمایش رسمی فیش حقوقی (۳ ستونه)</span>
            </button>
          </div>

          <div className="flex items-center gap-2 pb-2">
            <button
              type="button"
              onClick={() => setShowFormulaCustomizer(!showFormulaCustomizer)}
              className="px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center gap-1 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>ضرایب محاسباتی</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Formula Customizer Drawer */}
          {showFormulaCustomizer && (
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 space-y-3 animate-in slide-in-from-top-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h4 className="font-bold text-xs text-amber-900 dark:text-amber-200">
                    تنظیمات ضرایب اضافه‌کاری، تعطیل‌کاری و جمعه‌کاری
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={handleResetToLaborLaw}
                  className="text-[11px] text-amber-700 dark:text-amber-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>بازنشانی به مقادیر پیش‌فرض</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">
                    ساعات موظفی استاندارد ماه:
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={monthlyDutyHoursInput}
                    onChange={(e) => setMonthlyDutyHoursInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 font-mono text-center"
                  />
                  <span className="text-[9px] text-slate-400">مقدار پیش‌فرض: ۲۲۰ ساعت؛ مطابق قرارداد خود تنظیم کنید.</span>
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">
                    ضریب اضافه‌کاری عادی:
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={overtimeMultiplierInput}
                    onChange={(e) => setOvertimeMultiplierInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 font-mono text-center"
                  />
                  <span className="text-[9px] text-slate-400">قانون کار: ۱.۴ (۴۰٪ مازاد)</span>
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">
                    ضریب تعطیل‌کاری رسمی:
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={holidayMultiplierInput}
                    onChange={(e) => setHolidayMultiplierInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 font-mono text-center"
                  />
                  <span className="text-[9px] text-slate-400">ضریب را مطابق روش محاسبه محل کار خود تنظیم کنید.</span>
                </div>
              </div>

              <p className="text-[11px] text-amber-900 dark:text-amber-200">
                مبلغ اضافه‌کاری، تعطیل‌کاری و جمعه‌کاری جداگانه محاسبه و با هم جمع می‌شود. اگر ساعتی هم‌زمان مشمول چند عنوان باشد، این برآورد ممکن است با روش پرداخت محل کار شما متفاوت باشد؛ ساعت‌ها و ضرایب را با فیش حقوقی خود بررسی کنید.
              </p>

              <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={overtimeBaseIncludeAdditions}
                    onChange={(e) => setOvertimeBaseIncludeAdditions(e.target.checked)}
                    className="rounded accent-amber-600"
                  />
                  <span>
                    محاسبه نرخ ساعتی اضافه‌کار با احتساب فوق‌العاده جذب و تخصص (مزد مبنای کارگاهی)
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* VIEW TAB 1: CALCULATOR & CUSTOM ITEMS FORM */}
          {activeViewTab === 'calculator' && (
            <div className="space-y-5">
              {/* Calendar Auto-Sync Integration Banner */}
              <div className={`p-3.5 sm:p-4 rounded-2xl border transition ${
                autoSyncWithCalendar && calendarMonthlyStats.hasCalendarData
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                  : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      autoSyncWithCalendar && calendarMonthlyStats.hasCalendarData
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                    }`}>
                      <CalendarSync className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black">
                          اتصال هوشمند به تقویم و شیفت‌های {currentProfile?.name ? `(پروفایل: ${currentProfile.name})` : 'شما'}
                        </span>
                        {autoSyncWithCalendar && calendarMonthlyStats.hasCalendarData && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                            فعال و متصل
                          </span>
                        )}
                        {(!autoSyncWithCalendar || !calendarMonthlyStats.hasCalendarData) && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-[10px] font-bold">
                            {autoSyncWithCalendar ? 'بدون داده تقویم' : 'حالت دستی (لغو شده)'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        {autoSyncWithCalendar && calendarMonthlyStats.hasCalendarData
                          ? `استخراج خودکار ${toPersianDigits(calendarMonthlyStats.totalWorkDays)} روز کارکرد، ${toPersianDigits(calendarMonthlyStats.totalOvertimeHours)} ساعت اضافه‌کار، ${toPersianDigits(calendarMonthlyStats.totalHolidayWorkHours)} ساعت تعطیل‌کاری و ${toPersianDigits(calendarMonthlyStats.totalFridayWorkDays)} روز جمعه‌کاری برای ماه ${MONTH_NAMES_FA[month - 1]}.`
                          : 'در این حالت مقادیر کارکرد، اضافه‌کاری و تعطیل‌کاری کاملاً دستی توسط شما وارد می‌شود.'}
                      </p>
                      {autoSyncWithCalendar && calendarMonthlyStats.hasCalendarData && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1">
                          ساعات تعطیل‌کاری خودکار شامل اضافه‌کاری ثبت‌شده نیست. جمعه‌کاری نیز بر اساس تعداد روزهای شیفت محاسبه می‌شود و اضافه‌کاری در روز استراحت را جداگانه لحاظ نمی‌کند. برای تطبیق با فیش خود، اتصال را خاموش و مقادیر را دستی بررسی کنید.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Controls: Toggle Switch & Manual Refresh */}
                  <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                    {autoSyncWithCalendar && calendarMonthlyStats.hasCalendarData && (
                      <button
                        type="button"
                        onClick={applyCalendarValuesToInputs}
                        title="بروزرسانی مجدد از تقویم"
                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 flex items-center gap-1 cursor-pointer transition shadow-2xs"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>بازنشانی از تقویم</span>
                      </button>
                    )}

                    <label className="flex items-center gap-2 cursor-pointer bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                      <span className="text-[11px] font-bold select-none">
                        {autoSyncWithCalendar ? 'اتصال خودکار روشن' : 'اتصال خودکار خاموش'}
                      </span>
                      <input
                        type="checkbox"
                        checked={autoSyncWithCalendar}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setAutoSyncWithCalendar(val);
                          if (val) {
                            applyCalendarValuesToInputs();
                          }
                        }}
                        className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* Calendar monthly chips preview when synced */}
                {autoSyncWithCalendar && calendarMonthlyStats.hasCalendarData && (
                  <div className="mt-2.5 pt-2.5 border-t border-emerald-500/20 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="text-slate-500 dark:text-slate-400">داده‌های استخراج‌شده:</span>
                    <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                      کارکرد: {toPersianDigits(calendarMonthlyStats.totalWorkDays)} روز
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-sky-300">
                      اضافه‌کار: {toPersianDigits(calendarMonthlyStats.totalOvertimeHours)} س
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300">
                      تعطیل‌کاری: {toPersianDigits(calendarMonthlyStats.totalHolidayWorkHours)} س
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300">
                      جمعه‌کاری: {toPersianDigits(calendarMonthlyStats.totalFridayWorkDays)} روز
                    </span>
                    {calendarMonthlyStats.totalOffDays > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300">
                        استراحت: {toPersianDigits(calendarMonthlyStats.totalOffDays)} روز
                      </span>
                    )}
                    {calendarMonthlyStats.totalMissionDays > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
                        مأموریت: {toPersianDigits(calendarMonthlyStats.totalMissionDays)} روز
                      </span>
                    )}
                  </div>
                )}
              </div>
              {/* Quantities & Base Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* 1. Base Salary */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                      مزد رده شغل (حقوق پایه ماه):
                    </label>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                      {formatMoney(baseSalary)} {unitLabel}
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={baseSalaryInput}
                      onChange={(e) => setBaseSalaryInput(e.target.value.replace(/^\./, ''))}
                      placeholder="15000000"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-sm font-black text-emerald-700 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 pl-8"
                    />
                    {baseSalaryInput && (
                      <button
                        type="button"
                        onClick={() => setBaseSalaryInput('')}
                        className="absolute left-2.5 text-xs text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        title="پاک کردن"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span>مزد هر ساعت عادی:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                      {formatMoney(calculations.hourlyBaseRate)} {unitLabel}
                    </span>
                  </div>
                </div>

                {/* 2. Shift Percentage */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                      فوق‌العاده نوبت‌کاری (حق شیفت):
                    </label>
                    <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 font-mono">
                      {toPersianDigits(shiftPercent)}٪
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={shiftPercentInput}
                      onChange={(e) => setShiftPercentInput(e.target.value)}
                      className="w-18 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-xs font-black text-emerald-700 dark:text-emerald-400 text-center"
                    />
                    <div className="flex flex-wrap gap-1 flex-1">
                      {[
                        { label: '۲۲.۵٪ (۱۲س)', val: 22.5 },
                        { label: '۱۸.۵٪ (شرکتی)', val: 18.5 },
                        { label: '۱۵٪ (۳شیفت)', val: 15 },
                        { label: '۱۰٪', val: 10 },
                      ].map((chip) => (
                        <button
                          key={chip.val}
                          type="button"
                          onClick={() => setShiftPercentInput(String(chip.val))}
                          className={`px-1.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                            shiftPercent === chip.val
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span>مبلغ نوبت‌کاری:</span>
                    <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono">
                      +{formatMoney(calculations.shiftAllowanceAmount)} {unitLabel}
                    </span>
                  </div>
                </div>

                {/* 3. Work Days & Shift Days */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                      روزهای کارکرد و نوبت‌کاری:
                    </label>
                    <span className="text-[10px] text-slate-400">کمیت‌های ماه</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1">روز کارکرد:</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={workDaysCountInput}
                        onChange={(e) => setWorkDaysCountInput(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-center text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1">روز نوبت‌کاری:</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={shiftWorkDaysCountInput}
                        onChange={(e) => setShiftWorkDaysCountInput(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-center text-xs font-bold"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span>مزد روزانه عادی:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                      {formatMoney(calculations.dailyBaseRate)} {unitLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Overtime, Holiday, Friday Work and Mission Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {/* Overtime */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                      ساعات اضافه‌کاری عادی:
                    </label>
                    <span className="text-[11px] font-black text-blue-600 dark:text-sky-400 font-mono">
                      {toPersianDigits(overtimeHours)} ساعت
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={overtimeHoursInput}
                      onChange={(e) => setOvertimeHoursInput(e.target.value)}
                      placeholder="24"
                      className="w-20 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-center text-xs font-bold"
                    />
                    <span className="text-[10px] text-slate-500">
                      نرخ ساعتی: {formatMoney(calculations.overtimeHourlyRate)} {unitLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span>مبلغ اضافه‌کاری:</span>
                    <span className="font-black text-blue-600 dark:text-sky-400 font-mono">
                      +{formatMoney(calculations.overtimeTotalAmount)} {unitLabel}
                    </span>
                  </div>
                </div>

                {/* Holiday Work (تعطیل‌کاری غیر جمعه) */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                      ساعات تعطیل‌کاری (تعطیل رسمی):
                    </label>
                    <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 font-mono">
                      {toPersianDigits(holidayWorkHours)} ساعت
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={holidayWorkHoursInput}
                      onChange={(e) => setHolidayWorkHoursInput(e.target.value)}
                      placeholder="12"
                      className="w-20 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-center text-xs font-bold"
                    />
                    <span className="text-[10px] text-slate-500">
                      ضریب: {toPersianDigits(holidayMultiplier)}×
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span>مبلغ تعطیل‌کاری:</span>
                    <span className="font-black text-indigo-600 dark:text-indigo-400 font-mono">
                      +{formatMoney(calculations.holidayTotalAmount)} {unitLabel}
                    </span>
                  </div>
                </div>

                {/* Friday Work (جمعه‌کاری) */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                      جمعه‌کاری (حضور در جمعه‌ها):
                    </label>
                    <span className="text-[11px] font-black text-purple-600 dark:text-purple-400 font-mono">
                      {toPersianDigits(fridayWorkDays)} روز
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={fridayWorkDaysInput}
                      onChange={(e) => setFridayWorkDaysInput(e.target.value)}
                      placeholder="2"
                      className="w-20 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-center text-xs font-bold"
                    />
                    <span className="text-[10px] text-slate-500 truncate">
                      {calculations.fridayMethodDescription}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span>مبلغ جمعه‌کاری:</span>
                    <span className="font-black text-purple-600 dark:text-purple-400 font-mono">
                      +{formatMoney(calculations.fridayWorkTotalAmount)} {unitLabel}
                    </span>
                  </div>
                </div>

                {/* Mission Allowance (فوق‌العاده مأموریت - ماده ۴۶ قانون کار) */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-black text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-amber-600" />
                      <span>حق مأموریت (ماده ۴۶):</span>
                    </label>
                    <span className="text-[11px] font-black text-amber-600 dark:text-amber-400 font-mono">
                      {toPersianDigits(missionDays)} روز
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={missionDaysInput}
                      onChange={(e) => setMissionDaysInput(e.target.value)}
                      placeholder="0"
                      className="w-20 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-center text-xs font-bold"
                    />
                    <span className="text-[10px] text-slate-500 truncate">
                      ضریب: {toPersianDigits(missionRateMultiplier)}× مزد روزانه
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span>مبلغ مأموریت:</span>
                    <span className="font-black text-amber-600 dark:text-amber-400 font-mono">
                      +{formatMoney(calculations.missionAllowanceAmount)} {unitLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Statutory Allowances Section */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span className="font-black text-xs text-slate-800 dark:text-slate-200">
                      مزایای قانونی کارگری (مسکن، بن، تأهل، حق اولاد)
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700 dark:text-slate-300 font-bold">
                    <input
                      type="checkbox"
                      checked={includeBenefits}
                      onChange={(e) => setIncludeBenefits(e.target.checked)}
                      className="rounded accent-emerald-600"
                    />
                    <span>محاسبه مزایای قانونی</span>
                  </label>
                </div>

                {includeBenefits && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 border-t border-slate-200/80 dark:border-slate-700/80">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1">حق مسکن:</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={housingAllowanceInput}
                        onChange={(e) => setHousingAllowanceInput(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1">بن خواروبار:</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={groceryAllowanceInput}
                        onChange={(e) => setGroceryAllowanceInput(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1">حق تأهل:</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={marriageAllowanceInput}
                        onChange={(e) => setMarriageAllowanceInput(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-1">
                        تعداد فرزند (اولاد):
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={childrenCountInput}
                        onChange={(e) => setChildrenCountInput(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-center"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* CUSTOM SALARY ITEMS (THE REAL POWERHOUSE REQUESTED BY USER) */}
              <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border-2 border-emerald-500/30 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-black text-sm text-slate-900 dark:text-white">
                        آیتم‌های اختصاصی فیش حقوقی (مزایا و کسورات کارگاه شما)
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      آیتم‌ها کاملاً دست شماست؛ هر عنوانی را به عنوان «پرداختی» یا «کسورات» با فرمول ثابت، درصدی یا ساعتی بیفزایید.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingItemId(null);
                      setNewItemTitle('');
                      setIsAddingItem(!isAddingItem);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAddingItem ? 'بستن فرم افزودن' : 'افزودن آیتم جدید به فیش'}</span>
                  </button>
                </div>

                {/* Real-world presets shortcuts */}
                <div className="space-y-1.5">
                  <span className="text-[10px] text-slate-400 font-bold block">
                    الگوهای آماده بر اساس فیش‌های حقوقی رسمی صنایع و شرکت‌ها:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_SUGGESTIONS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className={`px-2 py-1 rounded-xl text-[10px] font-bold border transition cursor-pointer flex items-center gap-1 hover:shadow-xs ${
                          preset.type === 'earning'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                            : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                        }`}
                        title={preset.tip}
                      >
                        <span className="font-mono font-black">{preset.type === 'earning' ? '+' : '-'}</span>
                        <span>{preset.title}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Form to Add / Edit Custom Item */}
                {isAddingItem && (
                  <form
                    onSubmit={handleSaveCustomItemSubmit}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-emerald-400 dark:border-emerald-600 space-y-3.5 shadow-md animate-in fade-in"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                      <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Tag className="w-4 h-4 text-emerald-600" />
                        <span>{editingItemId ? 'ویرایش آیتم فیش حقوقی' : 'ثبت آیتم جدید در فیش حقوقی'}</span>
                      </div>
                      {editingItemId && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                          در حال ویرایش
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1 sm:col-span-1">
                        <label className="text-[10px] text-slate-500 font-bold block">
                          عنوان / ردیف در فیش: *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="مثلاً: فوق‌العاده جذب، حق آلایندگی، اقساط وام..."
                          value={newItemTitle}
                          onChange={(e) => setNewItemTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          autoFocus
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 font-bold block">
                          ماهیت در فیش:
                        </label>
                        <select
                          value={newItemType}
                          onChange={(e) => setNewItemType(e.target.value as 'earning' | 'deduction')}
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold focus:outline-none"
                        >
                          <option value="earning">پرداختی‌ها / مزایا (افزودن به حقوق +)</option>
                          <option value="deduction">کسورات ماهانه (کسر از حقوق -)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 font-bold block">
                          نحوه محاسبه:
                        </label>
                        <select
                          value={newItemCalcMode}
                          onChange={(e) => {
                            const mode = e.target.value as CustomSalaryItem['calcMode'];
                            setNewItemCalcMode(mode);
                            if (mode === 'percentage_base' || mode === 'percentage_gross') {
                              if (parseFlexibleNumber(newItemValueInput) > 100) {
                                setNewItemValueInput('10');
                              }
                            }
                          }}
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold focus:outline-none"
                        >
                          <option value="fixed">مبلغ ثابت ماهانه (تومان)</option>
                          <option value="percentage_base">درصدی از مزد پایه (٪)</option>
                          <option value="percentage_gross">درصدی از کل ناخالص پرداختی (٪)</option>
                          <option value="hourly">محاسبه ساعتی (ساعت کارکرد × نرخ ساعتی)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {newItemCalcMode === 'hourly' ? (
                          <>
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-slate-500 font-bold">ساعت:</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={newItemHoursInput}
                                onChange={(e) => setNewItemHoursInput(e.target.value)}
                                className="w-16 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-mono text-center font-bold"
                              />
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-slate-500 font-bold">نرخ هر ساعت (تومان):</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={newItemValueInput}
                                onChange={(e) => setNewItemValueInput(e.target.value)}
                                className="w-28 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-mono text-center font-bold"
                              />
                            </div>
                            <span className="text-[11px] text-slate-500 font-mono">
                              = {formatMoney(newItemHours * newItemValue)} {unitLabel}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] text-slate-500 font-bold">
                              {newItemCalcMode === 'percentage_base' || newItemCalcMode === 'percentage_gross'
                                ? 'درصد (٪):'
                                : 'مبلغ به تومان:'}
                            </span>
                            <input
                              type="text"
                              inputMode={
                                newItemCalcMode === 'percentage_base' || newItemCalcMode === 'percentage_gross'
                                  ? 'decimal'
                                  : 'numeric'
                              }
                              value={newItemValueInput}
                              onChange={(e) => setNewItemValueInput(e.target.value)}
                              className="w-32 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-center"
                            />
                            <span className="text-[11px] text-slate-500 font-mono">
                              {newItemCalcMode === 'percentage_base'
                                ? `معادل ${formatMoney(Math.round(baseSalary * (newItemValue / 100)))} ${unitLabel}`
                                : `${formatMoney(newItemValue)} ${unitLabel}`}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingItem(false);
                            setEditingItemId(null);
                          }}
                          className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 cursor-pointer"
                        >
                          انصراف
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Check className="w-4 h-4" />
                          <span>{editingItemId ? 'ثبت تغییرات' : 'افزودن به فیش'}</span>
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* List of Custom Items Cards */}
                {customItems.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                    هنوز آیتم اختصاصی ثبت نکرده‌اید. با دکمه «افزودن آیتم جدید» می‌توانید آیتم اضافه کنید.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {customItems.map((item) => {
                      let calcAmount = 0;
                      if (item.calcMode === 'percentage_base') {
                        calcAmount = Math.round(baseSalary * (item.value / 100));
                      } else if (item.calcMode === 'percentage_gross') {
                        calcAmount = Math.round(calculations.grossSalary * (item.value / 100));
                      } else if (item.calcMode === 'hourly') {
                        calcAmount = Math.round((item.hours || 1) * item.value);
                      } else {
                        calcAmount = item.value;
                      }

                      return (
                        <div
                          key={item.id}
                          className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                            item.enabled
                              ? item.type === 'earning'
                                ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/60'
                                : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800/60'
                              : 'bg-slate-100/60 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700 opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={item.enabled}
                              onChange={() => handleToggleCustomItem(item.id)}
                              className="rounded accent-emerald-600 cursor-pointer shrink-0 w-4 h-4"
                              title="فعال یا غیرفعال در محاسبه"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`font-black text-xs truncate ${
                                    item.enabled
                                      ? 'text-slate-800 dark:text-slate-100'
                                      : 'line-through text-slate-400'
                                  }`}
                                >
                                  {item.title}
                                </span>
                                <span
                                  className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                                    item.type === 'earning'
                                      ? 'bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200'
                                      : 'bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-200'
                                  }`}
                                >
                                  {item.type === 'earning' ? 'پرداختی (+)' : 'کسورات (-)'}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono mt-0.5 text-slate-600 dark:text-slate-400 font-bold">
                                {formatMoney(calcAmount)} {unitLabel}{' '}
                                <span className="text-[10px] font-sans font-normal text-slate-400">
                                  {item.calcMode === 'percentage_base'
                                    ? `(${toPersianDigits(item.value)}٪ پایه)`
                                    : item.calcMode === 'percentage_gross'
                                    ? `(${toPersianDigits(item.value)}٪ کل ناخالص)`
                                    : item.calcMode === 'hourly'
                                    ? `(${toPersianDigits(item.hours || 0)}س × ${formatMoney(item.value)})`
                                    : ''}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenEditItem(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                              title="ویرایش این آیتم"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomItem(item.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                              title="حذف آیتم"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Legal Deductions (بیمه و مالیات) */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black text-xs text-slate-800 dark:text-slate-200">
                    کسورات قانونی (بیمه تأمین اجتماعی سهم کارگر ۷٪ و مالیات حقوق)
                  </span>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700 dark:text-slate-300 font-bold">
                    <input
                      type="checkbox"
                      checked={includeDeductions}
                      onChange={(e) => setIncludeDeductions(e.target.checked)}
                      className="rounded accent-rose-600"
                    />
                    <span>محاسبه بیمه و مالیات</span>
                  </label>
                </div>
                {includeDeductions && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1 border-t border-slate-200/80 dark:border-slate-700/80">
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">بیمه تأمین اجتماعی کارگر (۷٪):</span>
                      <span className="font-mono font-bold text-rose-600">
                        -{formatMoney(calculations.insuranceDeduction)} {unitLabel}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">مالیات بر درآمد حقوق:</span>
                      <span className="font-mono font-bold text-rose-600">
                        -{formatMoney(calculations.taxDeduction)} {unitLabel}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW TAB 2: OFFICIAL 3-COLUMN INDUSTRIAL PAYSLIP PREVIEW */}
          {activeViewTab === 'payslip' && (
            <div
              id="printable-payslip"
              className="bg-white dark:bg-slate-900 border-2 border-slate-800 dark:border-slate-700 rounded-3xl p-5 sm:p-6 shadow-md space-y-5 text-slate-900 dark:text-slate-100"
            >
              {/* Payslip Official Header */}
              <div className="border-b-2 border-slate-800 dark:border-slate-700 pb-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    سامانه هوشمند مدیریت شیفت شیفت‌یار
                  </div>
                  <h3 className="text-base sm:text-lg font-black tracking-tight">
                    فیش برآورد حقوق و دستمزد نوبت‌کاری
                  </h3>
                </div>

                <div className="flex items-center gap-4 text-xs font-bold">
                  <div className="bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    دوره: {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}
                  </div>
                  <div className="bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    واحد مبالغ: {unitLabel}
                  </div>
                </div>
              </div>

              {/* THREE INDUSTRIAL COLUMNS: سایر (کمیت‌ها) | پرداختی‌ها (مزایا) | کسورات */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* COLUMN 1: کارکردها و سایر کمیت‌ها */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
                  <div className="bg-slate-100 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 font-black text-xs text-slate-800 dark:text-slate-200 text-center">
                    سایر (کارکردها و کمیت‌ها)
                  </div>
                  <div className="p-3 text-xs space-y-2.5 flex-1 font-mono">
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-500 font-sans">روزهای کارکرد ماه:</span>
                      <span className="font-bold">{toPersianDigits(workDaysCount)} روز</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-500 font-sans">روزهای نوبت‌کاری:</span>
                      <span className="font-bold">{toPersianDigits(shiftWorkDaysCount)} روز</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-500 font-sans">درصد نوبت‌کاری:</span>
                      <span className="font-bold">{toPersianDigits(shiftPercent)}٪</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-500 font-sans">ساعات اضافه‌کاری:</span>
                      <span className="font-bold">{toPersianDigits(overtimeHours)} ساعت</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-500 font-sans">ساعات تعطیل‌کاری:</span>
                      <span className="font-bold">{toPersianDigits(holidayWorkHours)} ساعت</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-500 font-sans">روزهای جمعه‌کاری:</span>
                      <span className="font-bold">{toPersianDigits(fridayWorkDays)} روز</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-500 font-sans">تعداد فرزند:</span>
                      <span className="font-bold">{toPersianDigits(childrenCount)} نفر</span>
                    </div>
                    <div className="flex justify-between pb-1">
                      <span className="text-slate-500 font-sans">مزد ساعت عادی:</span>
                      <span className="font-bold">{formatMoney(calculations.hourlyBaseRate)}</span>
                    </div>
                  </div>
                </div>

                {/* COLUMN 2: پرداختی‌ها (مزایا) */}
                <div className="border border-emerald-200 dark:border-emerald-800/60 rounded-2xl overflow-hidden flex flex-col bg-emerald-50/20 dark:bg-emerald-950/10">
                  <div className="bg-emerald-100/70 dark:bg-emerald-900/40 px-3 py-2 border-b border-emerald-200 dark:border-emerald-800 font-black text-xs text-emerald-900 dark:text-emerald-200 text-center">
                    پرداختی‌ها (مزایا و ارقام ناخالص)
                  </div>
                  <div className="p-3 text-xs space-y-2 flex-1 font-mono">
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-600 dark:text-slate-300 font-sans">مزد رده شغل (پایه):</span>
                      <span className="font-bold">{formatMoney(baseSalary)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-600 dark:text-slate-300 font-sans">فوق‌العاده نوبت‌کاری:</span>
                      <span className="font-bold text-emerald-600">{formatMoney(calculations.shiftAllowanceAmount)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <span className="text-slate-600 dark:text-slate-300 font-sans">اضافه‌کاری عادی:</span>
                      <span className="font-bold text-blue-600">{formatMoney(calculations.overtimeTotalAmount)}</span>
                    </div>
                    {calculations.holidayTotalAmount > 0 && (
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                        <span className="text-slate-600 dark:text-slate-300 font-sans">تعطیل‌کاری رسمی:</span>
                        <span className="font-bold text-indigo-600">{formatMoney(calculations.holidayTotalAmount)}</span>
                      </div>
                    )}
                    {calculations.fridayWorkTotalAmount > 0 && (
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                        <span className="text-slate-600 dark:text-slate-300 font-sans">فوق‌العاده جمعه‌کاری:</span>
                        <span className="font-bold text-purple-600">{formatMoney(calculations.fridayWorkTotalAmount)}</span>
                      </div>
                    )}
                    {calculations.missionAllowanceAmount > 0 && (
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                        <span className="text-slate-600 dark:text-slate-300 font-sans">فوق‌العاده مأموریت:</span>
                        <span className="font-bold text-amber-600">{formatMoney(calculations.missionAllowanceAmount)}</span>
                      </div>
                    )}
                    {includeBenefits && (
                      <>
                        <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                          <span className="text-slate-600 dark:text-slate-300 font-sans">کمک‌هزینه مسکن:</span>
                          <span className="font-bold">{formatMoney(calculations.totalHousing)}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                          <span className="text-slate-600 dark:text-slate-300 font-sans">بن خواروبار:</span>
                          <span className="font-bold">{formatMoney(calculations.totalGrocery)}</span>
                        </div>
                        {marriageAllowance > 0 && (
                          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                            <span className="text-slate-600 dark:text-slate-300 font-sans">حق تأهل:</span>
                            <span className="font-bold">{formatMoney(calculations.totalMarriage)}</span>
                          </div>
                        )}
                        {calculations.totalChildAllowance > 0 && (
                          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                            <span className="text-slate-600 dark:text-slate-300 font-sans">حق اولاد:</span>
                            <span className="font-bold">{formatMoney(calculations.totalChildAllowance)}</span>
                          </div>
                        )}
                      </>
                    )}
                    {/* آیتم‌های سفارشی پرداختی */}
                    {calculations.calculatedCustomEarnings.map((item) => (
                      <div key={item.id} className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                        <span className="text-emerald-700 dark:text-emerald-300 font-sans">{item.title}:</span>
                        <span className="font-bold text-emerald-600">{formatMoney(item.calculatedAmount)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="bg-emerald-100/50 dark:bg-emerald-900/30 px-3 py-2 border-t border-emerald-200 dark:border-emerald-800 flex justify-between font-black text-xs font-mono">
                    <span className="font-sans text-emerald-950 dark:text-emerald-100">جمع ناخالص پرداختی:</span>
                    <span className="text-emerald-700 dark:text-emerald-300">
                      {formatMoney(calculations.grossSalary)} {unitLabel}
                    </span>
                  </div>
                </div>

                {/* COLUMN 3: کسورات */}
                <div className="border border-rose-200 dark:border-rose-800/60 rounded-2xl overflow-hidden flex flex-col bg-rose-50/20 dark:bg-rose-950/10">
                  <div className="bg-rose-100/70 dark:bg-rose-900/40 px-3 py-2 border-b border-rose-200 dark:border-rose-800 font-black text-xs text-rose-900 dark:text-rose-200 text-center">
                    کسورات ماهانه
                  </div>
                  <div className="p-3 text-xs space-y-2 flex-1 font-mono">
                    {includeDeductions && (
                      <>
                        <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                          <span className="text-slate-600 dark:text-slate-300 font-sans">بیمه سهم کارگر (۷٪):</span>
                          <span className="font-bold text-rose-600">{formatMoney(calculations.insuranceDeduction)}</span>
                        </div>
                        {calculations.taxDeduction > 0 && (
                          <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                            <span className="text-slate-600 dark:text-slate-300 font-sans">مالیات حقوق:</span>
                            <span className="font-bold text-rose-600">{formatMoney(calculations.taxDeduction)}</span>
                          </div>
                        )}
                      </>
                    )}
                    {/* آیتم‌های سفارشی کسورات */}
                    {calculations.calculatedCustomDeductions.map((item) => (
                      <div key={item.id} className="flex justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1">
                        <span className="text-rose-700 dark:text-rose-300 font-sans">{item.title}:</span>
                        <span className="font-bold text-rose-600">{formatMoney(item.calculatedAmount)}</span>
                      </div>
                    ))}
                    {calculations.calculatedCustomDeductions.length === 0 && !includeDeductions && (
                      <div className="text-slate-400 text-center py-4 font-sans text-[11px]">
                        کسوراتی در این ماه ثبت نشده است.
                      </div>
                    )}
                  </div>
                  <div className="bg-rose-100/50 dark:bg-rose-900/30 px-3 py-2 border-t border-rose-200 dark:border-rose-800 flex justify-between font-black text-xs font-mono">
                    <span className="font-sans text-rose-950 dark:text-rose-100">جمع کل کسورات:</span>
                    <span className="text-rose-700 dark:text-rose-300">
                      {formatMoney(calculations.totalDeductions)} {unitLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* NET SALARY HIGHLIGHT BAR */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-800 to-teal-800 text-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
                <div className="space-y-1 text-center sm:text-right">
                  <div className="text-xs font-bold text-emerald-100">
                    مبلغ خالص دریافتی قابل واریز (Net Pay):
                  </div>
                  <div className="text-xs text-emerald-200 font-medium">
                    به حروف: {netSalaryWords} {unitLabel}
                  </div>
                </div>

                <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white">
                  {formatMoney(calculations.netSalary)}{' '}
                  <span className="text-xs font-normal text-emerald-100">{unitLabel}</span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Net Summary Box (Always visible at bottom) */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between bg-emerald-600 text-white p-4 rounded-2xl shadow-md gap-3">
            <div>
              <div className="text-xs font-bold text-emerald-100">
                برآورد خالص دریافتی نوبت‌کاری {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}:
              </div>
              <div className="text-[11px] text-emerald-200 mt-0.5">
                جمع ناخالص: {formatMoney(calculations.grossSalary)} | جمع کسورات: {formatMoney(calculations.totalDeductions)} {unitLabel}
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black font-mono">
              {formatMoney(calculations.netSalary)}{' '}
              <span className="text-xs font-normal text-emerald-100">{unitLabel}</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleSavePreferences}
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            {savedSuccessToast ? <Check className="w-4 h-4 text-emerald-600" /> : null}
            <span>{savedSuccessToast ? 'تنظیمات و آیتم‌ها ذخیره شد!' : 'ذخیره دائمی آیتم‌ها و ضرایب'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveViewTab('payslip');
                setTimeout(() => window.print(), 100);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-black text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ فیش حقوقی</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition cursor-pointer shadow-sm active:scale-95"
            >
              تأیید و بستن
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
