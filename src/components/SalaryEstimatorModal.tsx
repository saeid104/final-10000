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
} from 'lucide-react';
import { toPersianDigits, MONTH_NAMES_FA, getTodayJalali } from '../utils/jalali';

export interface CustomSalaryItem {
  id: string;
  title: string;
  type: 'earning' | 'deduction'; // مزایا (+) یا کسورات (-)
  calcMode: 'fixed' | 'percentage'; // مبلغ ثابت به تومان یا درصد از حقوق پایه
  value: number; // مبلغ به تومان یا درصد (مثلا 10 یعنی 10%)
  enabled: boolean;
}

interface SalaryEstimatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOvertimeHours?: number;
  initialMonth?: number;
  initialYear?: number;
  initialPatternKind?: 'three_shift' | 'two_shift_12' | 'morning_evening' | 'fixed_night' | 'day_only';
}

const STORAGE_SALARY_CONFIG_KEY = 'shiftyar_salary_estimator_config_v3';
const STORAGE_CUSTOM_ITEMS_KEY = 'shiftyar_salary_custom_items_v3';

const DEFAULT_CUSTOM_ITEMS: CustomSalaryItem[] = [
  {
    id: 'item-pres-1',
    title: 'حق جذب و مسئولیت سرپرستی',
    type: 'earning',
    calcMode: 'percentage',
    value: 10,
    enabled: false,
  },
  {
    id: 'item-pres-2',
    title: 'سختی کار و آلایندگی محیط',
    type: 'earning',
    calcMode: 'fixed',
    value: 1500000,
    enabled: false,
  },
  {
    id: 'item-pres-3',
    title: 'قسط وام صندوق قرض‌الحسنه',
    type: 'deduction',
    calcMode: 'fixed',
    value: 1000000,
    enabled: false,
  },
  {
    id: 'item-pres-4',
    title: 'بیمه درمان تکمیلی',
    type: 'deduction',
    calcMode: 'fixed',
    value: 350000,
    enabled: false,
  },
];

const PRESET_SUGGESTIONS = [
  { title: 'حق جذب و تخصص', type: 'earning' as const, calcMode: 'percentage' as const, defaultValue: 10 },
  { title: 'سختی کار', type: 'earning' as const, calcMode: 'fixed' as const, defaultValue: 1500000 },
  { title: 'ایاب و ذهاب / حق سرویس', type: 'earning' as const, calcMode: 'fixed' as const, defaultValue: 800000 },
  { title: 'حق فنی / آچار', type: 'earning' as const, calcMode: 'percentage' as const, defaultValue: 15 },
  { title: 'پاداش تولید و بهره‌وری', type: 'earning' as const, calcMode: 'fixed' as const, defaultValue: 2000000 },
  { title: 'قسط وام صندوق', type: 'deduction' as const, calcMode: 'fixed' as const, defaultValue: 1000000 },
  { title: 'بیمه تکمیلی درمان', type: 'deduction' as const, calcMode: 'fixed' as const, defaultValue: 350000 },
  { title: 'مساعده دریافتی', type: 'deduction' as const, calcMode: 'fixed' as const, defaultValue: 2000000 },
];

/**
 * تبدیل رشته حاوی اعداد فارسی، عربی یا انگلیسی و کاما به عدد معتبر
 * برای جلوگیری از باگ عدم امکان تایپ یا بازگشت مقدار پیش‌فرض هنگام پاک کردن اینپوت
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
  // اگر کاربر از نقطه به عنوان جداکننده سه‌رقمی استفاده کرده بود (مثلاً 12.000.000)
  if ((clean.match(/\./g) || []).length > 1) {
    clean = clean.replace(/\./g, '');
  }
  // پاکسازی هرگونه نقطه تنها یا در ابتدا و انتهای ورودی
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
}) => {
  const today = getTodayJalali();
  const year = initialYear || today.year;
  const month = initialMonth || today.month;

  // وضعیت‌های متنی برای اینپوت‌ها تا کاربر بتواند آزادانه عدد را پاک کرده، اعداد فارسی یا انگلیسی وارد کند
  const defaultInitialShiftPercent = initialPatternKind === 'two_shift_12' ? 22.5 : 15;
  const [baseSalaryInput, setBaseSalaryInput] = useState<string>('12000000');
  const [shiftPercentInput, setShiftPercentInput] = useState<string>(String(defaultInitialShiftPercent));
  const [monthlyDutyHoursInput, setMonthlyDutyHoursInput] = useState<string>('220');
  const [overtimeHoursInput, setOvertimeHoursInput] = useState<string>(String(initialOvertimeHours || 20));
  const [overtimeMultiplierInput, setOvertimeMultiplierInput] = useState<string>('1.4');
  const [overtimeBaseIncludeAdditions, setOvertimeBaseIncludeAdditions] = useState<boolean>(false);

  const [fridayWorkDaysInput, setFridayWorkDaysInput] = useState<string>('2');
  const [fridayCalcMethod, setFridayCalcMethod] = useState<'statutory_percent' | 'overtime_multiplier' | 'fixed_amount'>(
    'statutory_percent'
  );
  const [fridayStatutoryPercentInput, setFridayStatutoryPercentInput] = useState<string>('40');
  const [fridayHolidayMultiplierInput, setFridayHolidayMultiplierInput] = useState<string>('1.8');
  const [fridayShiftHoursPerDayInput, setFridayShiftHoursPerDayInput] = useState<string>('12');
  const [fridayFixedAmountPerDayInput, setFridayFixedAmountPerDayInput] = useState<string>('600000');

  const [housingAllowanceInput, setHousingAllowanceInput] = useState<string>('900000');
  const [groceryAllowanceInput, setGroceryAllowanceInput] = useState<string>('1400000');
  const [childrenCountInput, setChildrenCountInput] = useState<string>('1');
  const [includeDeductions, setIncludeDeductions] = useState<boolean>(true);
  const [includeBenefits, setIncludeBenefits] = useState<boolean>(true);

  const [showFormulaCustomizer, setShowFormulaCustomizer] = useState<boolean>(false);

  const [customItems, setCustomItems] = useState<CustomSalaryItem[]>(DEFAULT_CUSTOM_ITEMS);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemType, setNewItemType] = useState<'earning' | 'deduction'>('earning');
  const [newItemCalcMode, setNewItemCalcMode] = useState<'fixed' | 'percentage'>('fixed');
  const [newItemValueInput, setNewItemValueInput] = useState<string>('1000000');
  const [savedSuccessToast, setSavedSuccessToast] = useState(false);

  // مقادیر عددی محاسباتی مشتق‌شده
  const baseSalary = parseFlexibleNumber(baseSalaryInput);
  const shiftPercent = parseFlexibleNumber(shiftPercentInput);
  const monthlyDutyHours = parseFlexibleNumber(monthlyDutyHoursInput) || 220;
  const overtimeHours = parseFlexibleNumber(overtimeHoursInput);
  const overtimeMultiplier = parseFlexibleNumber(overtimeMultiplierInput) || 1.4;
  const fridayWorkDays = parseFlexibleNumber(fridayWorkDaysInput);
  const fridayStatutoryPercent = parseFlexibleNumber(fridayStatutoryPercentInput) || 40;
  const fridayHolidayMultiplier = parseFlexibleNumber(fridayHolidayMultiplierInput) || 1.8;
  const fridayShiftHoursPerDay = parseFlexibleNumber(fridayShiftHoursPerDayInput) || 12;
  const fridayFixedAmountPerDay = parseFlexibleNumber(fridayFixedAmountPerDayInput);
  const housingAllowance = parseFlexibleNumber(housingAllowanceInput);
  const groceryAllowance = parseFlexibleNumber(groceryAllowanceInput);
  const childrenCount = parseFlexibleNumber(childrenCountInput);
  const newItemValue = parseFlexibleNumber(newItemValueInput);

  // بازیابی تنظیمات از LocalStorage
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(STORAGE_SALARY_CONFIG_KEY);
      if (savedConfig) {
        const p = JSON.parse(savedConfig);
        if (p.baseSalary !== undefined) setBaseSalaryInput(String(p.baseSalary));
        if (p.shiftPercent !== undefined) setShiftPercentInput(String(p.shiftPercent));
        if (p.monthlyDutyHours !== undefined) setMonthlyDutyHoursInput(String(p.monthlyDutyHours));
        if (p.overtimeHours !== undefined) setOvertimeHoursInput(String(p.overtimeHours));
        if (p.overtimeMultiplier !== undefined) setOvertimeMultiplierInput(String(p.overtimeMultiplier));
        if (p.overtimeBaseIncludeAdditions !== undefined) setOvertimeBaseIncludeAdditions(p.overtimeBaseIncludeAdditions);
        if (p.fridayWorkDays !== undefined) setFridayWorkDaysInput(String(p.fridayWorkDays));
        if (p.fridayCalcMethod) setFridayCalcMethod(p.fridayCalcMethod);
        if (p.fridayStatutoryPercent !== undefined) setFridayStatutoryPercentInput(String(p.fridayStatutoryPercent));
        if (p.fridayHolidayMultiplier !== undefined) setFridayHolidayMultiplierInput(String(p.fridayHolidayMultiplier));
        if (p.fridayShiftHoursPerDay !== undefined) setFridayShiftHoursPerDayInput(String(p.fridayShiftHoursPerDay));
        if (p.fridayFixedAmountPerDay !== undefined) setFridayFixedAmountPerDayInput(String(p.fridayFixedAmountPerDay));
        if (p.housingAllowance !== undefined) setHousingAllowanceInput(String(p.housingAllowance));
        if (p.groceryAllowance !== undefined) setGroceryAllowanceInput(String(p.groceryAllowance));
        if (p.childrenCount !== undefined) setChildrenCountInput(String(p.childrenCount));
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

  // ذخیره تنظیمات در LocalStorage
  const handleSavePreferences = () => {
    try {
      localStorage.setItem(
        STORAGE_SALARY_CONFIG_KEY,
        JSON.stringify({
          baseSalary,
          shiftPercent,
          monthlyDutyHours,
          overtimeHours,
          overtimeMultiplier,
          overtimeBaseIncludeAdditions,
          fridayWorkDays,
          fridayCalcMethod,
          fridayStatutoryPercent,
          fridayHolidayMultiplier,
          fridayShiftHoursPerDay,
          fridayFixedAmountPerDay,
          housingAllowance,
          groceryAllowance,
          childrenCount,
        })
      );
      localStorage.setItem(STORAGE_CUSTOM_ITEMS_KEY, JSON.stringify(customItems));
      setSavedSuccessToast(true);
      setTimeout(() => setSavedSuccessToast(false), 2500);
    } catch (e) {
      console.error('Failed to save salary config:', e);
    }
  };

  // بازنشانی تمام ضرایب به استاندارد دقیق قانون کار
  const handleResetToLaborLaw = () => {
    setShiftPercentInput('22.5');
    setMonthlyDutyHoursInput('220');
    setOvertimeMultiplierInput('1.4');
    setOvertimeBaseIncludeAdditions(false);
    setFridayCalcMethod('statutory_percent');
    setFridayStatutoryPercentInput('40');
    setFridayHolidayMultiplierInput('1.8');
    setFridayShiftHoursPerDayInput('12');
    setFridayFixedAmountPerDayInput('600000');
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

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;

    const newItem: CustomSalaryItem = {
      id: 'custom-' + Date.now(),
      title: newItemTitle.trim(),
      type: newItemType,
      calcMode: newItemCalcMode,
      value: Math.max(0, newItemValue),
      enabled: true,
    };

    const updated = [...customItems, newItem];
    saveCustomItemsToStorage(updated);
    setNewItemTitle('');
    setIsAddingItem(false);
  };

  const handleApplyPreset = (preset: (typeof PRESET_SUGGESTIONS)[0]) => {
    setNewItemTitle(preset.title);
    setNewItemType(preset.type);
    setNewItemCalcMode(preset.calcMode);
    setNewItemValueInput(String(preset.defaultValue));
    setIsAddingItem(true);
  };

  // محاسبات کامل حقوق با پشتیبانی از فرمول‌های شرکتی
  const calculations = useMemo(() => {
    // موظفی ماهانه
    const safeMonthlyHours = monthlyDutyHours > 0 ? monthlyDutyHours : 220;

    // ۱. آیتم‌های اختصاصی کاربر
    const calculatedCustomEarnings = customItems
      .filter((i) => i.enabled && i.type === 'earning')
      .map((i) => {
        const amount =
          i.calcMode === 'percentage' ? Math.round(baseSalary * (i.value / 100)) : i.value;
        return { ...i, calculatedAmount: amount };
      });
    const customEarningsTotal = calculatedCustomEarnings.reduce(
      (sum, item) => sum + item.calculatedAmount,
      0
    );

    const calculatedCustomDeductions = customItems
      .filter((i) => i.enabled && i.type === 'deduction')
      .map((i) => {
        const amount =
          i.calcMode === 'percentage' ? Math.round(baseSalary * (i.value / 100)) : i.value;
        return { ...i, calculatedAmount: amount };
      });
    const customDeductionsTotal = calculatedCustomDeductions.reduce(
      (sum, item) => sum + item.calculatedAmount,
      0
    );

    // ۲. نرخ مزد پایه ساعتی و روزانه
    // اگر گزینه «مزد مبنا شامل مزایای مستمر» فعال باشد، آیتم‌های مزایای درصدی (مثل جذب/فنی) در مزد مبنا اضافه می‌شوند
    const wageBaseForHourly = overtimeBaseIncludeAdditions
      ? baseSalary + customEarningsTotal
      : baseSalary;

    const hourlyBaseRate = Math.round(wageBaseForHourly / safeMonthlyHours);
    const dailyBaseRate = Math.round(baseSalary / 30);

    // ۳. فوق‌العاده نوبت‌کاری (حق شیفت)
    const safeShiftPercent = Math.max(0, shiftPercent);
    const shiftAllowanceAmount = Math.round(baseSalary * (safeShiftPercent / 100));

    // ۴. مبلغ اضافه‌کاری
    const overtimeHourlyRate = Math.round(hourlyBaseRate * overtimeMultiplier);
    const overtimeTotalAmount = Math.round(overtimeHours * overtimeHourlyRate);

    // ۵. فوق‌العاده جمعه‌کاری و تعطیل‌کاری (طبق روش انتخابی)
    let fridayWorkTotalAmount = 0;
    let fridayMethodDescription = '';

    if (fridayCalcMethod === 'statutory_percent') {
      // ماده ۶۲ قانون کار: ۴۰٪ مازاد بر مزد روزانه
      const ratePerFriday = Math.round(dailyBaseRate * (fridayStatutoryPercent / 100));
      fridayWorkTotalAmount = Math.round(fridayWorkDays * ratePerFriday);
      fridayMethodDescription = `ماده ۶۲ قانون کار (${toPersianDigits(fridayStatutoryPercent)}٪ مازاد روزانه)`;
    } else if (fridayCalcMethod === 'overtime_multiplier') {
      // عرف صنایع: ساعات حضور در جمعه با ضریب تعطیل‌کاری (مثلاً ۱.۸×)
      const hourlyFridayRate = Math.round(hourlyBaseRate * fridayHolidayMultiplier);
      const totalFridayHours = fridayWorkDays * fridayShiftHoursPerDay;
      fridayWorkTotalAmount = Math.round(totalFridayHours * hourlyFridayRate);
      fridayMethodDescription = `اضافه‌کار تعطیل (${toPersianDigits(fridayHolidayMultiplier)}× نرخ ساعتی، روزی ${toPersianDigits(fridayShiftHoursPerDay)} ساعت)`;
    } else {
      // مبلغ مقطوع ثابت کارگاهی
      fridayWorkTotalAmount = Math.round(fridayWorkDays * fridayFixedAmountPerDay);
      fridayMethodDescription = `مبلغ مقطوع ثابت کارگاهی (روزی ${toPersianDigits(fridayFixedAmountPerDay.toLocaleString('fa-IR'))} ت)`;
    }

    // ۶. مزایای قانونی
    const childAllowancePerChild = Math.round(dailyBaseRate * 3);
    const totalChildAllowance = includeBenefits ? childrenCount * childAllowancePerChild : 0;
    const totalHousing = includeBenefits ? housingAllowance : 0;
    const totalGrocery = includeBenefits ? groceryAllowance : 0;
    const totalBenefits = totalHousing + totalGrocery + totalChildAllowance;

    // ۷. ناخالص کل
    const grossSalary =
      baseSalary +
      shiftAllowanceAmount +
      overtimeTotalAmount +
      fridayWorkTotalAmount +
      totalBenefits +
      customEarningsTotal;

    // ۸. کسورات
    const insurableGross = grossSalary;
    const insuranceDeduction = includeDeductions ? Math.round(insurableGross * 0.07) : 0;
    const taxableBase = Math.max(0, grossSalary - 12000000);
    const taxDeduction = includeDeductions ? Math.round(taxableBase * 0.1) : 0;
    const totalDeductions = insuranceDeduction + taxDeduction + customDeductionsTotal;

    // ۹. خالص دریافتی
    const netSalary = grossSalary - totalDeductions;

    return {
      hourlyBaseRate,
      dailyBaseRate,
      shiftPercent: safeShiftPercent,
      shiftAllowanceAmount,
      overtimeHourlyRate,
      overtimeTotalAmount,
      fridayWorkTotalAmount,
      fridayMethodDescription,
      childAllowancePerChild,
      totalChildAllowance,
      totalHousing,
      totalGrocery,
      totalBenefits,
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
    overtimeBaseIncludeAdditions,
    fridayWorkDays,
    fridayCalcMethod,
    fridayStatutoryPercent,
    fridayHolidayMultiplier,
    fridayShiftHoursPerDay,
    fridayFixedAmountPerDay,
    housingAllowance,
    groceryAllowance,
    childrenCount,
    includeBenefits,
    includeDeductions,
    customItems,
  ]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/70 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col my-6 max-h-[92vh] overflow-hidden text-right">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-800 via-teal-800 to-cyan-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/15 backdrop-blur-md">
              <Calculator className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                ماشین‌حساب فیش حقوقی با فرمول‌های کاملاً منعطف
              </h2>
              <p className="text-[11px] text-emerald-200 mt-0.5">
                تنظیم دقیق ضرایب حق شیفت، اضافه‌کاری شرکتی، جمعه‌کاری و آیتم‌های اختصاصی
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-black/10 hover:bg-black/20 text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-slate-800 dark:text-slate-100 text-xs flex-1">
          {/* Top Banner with Toggle Button */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-slate-700 dark:text-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                <strong>سازگار با تمام صنایع و کارگاه‌ها:</strong> شما می‌توانید درصد حق شیفت، ضریب اضافه‌کاری (۱.۲× تا ۲×)، روش جمعه‌کاری و ساعات موظفی را بر اساس آیین‌نامه شرکت خود تغییر دهید.
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowFormulaCustomizer(!showFormulaCustomizer)}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold transition flex items-center gap-1.5 shrink-0 self-end sm:self-auto cursor-pointer shadow-xs"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{showFormulaCustomizer ? 'بستن تنظیمات پیشرفته' : 'شخصی‌سازی ضرایب کارگاهی'}</span>
            </button>
          </div>

          {/* Advanced Formula Customizer (Collapsible) */}
          {showFormulaCustomizer && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/90 to-orange-50/50 dark:from-slate-800 dark:to-slate-800/80 border-2 border-amber-300 dark:border-amber-700/60 space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-amber-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="font-black text-xs text-slate-800 dark:text-slate-100">
                    تنظیمات پیشرفته ضرایب کارگاهی (متناسب با عرف شرکت شما):
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetToLaborLaw}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 text-amber-600" />
                  <span>بازنشانی به استاندارد قانون کار</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Shift Percent Customizer */}
                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-amber-200 dark:border-slate-700 space-y-1.5">
                  <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 block">
                    درصد حق شیفت (نوبت‌کاری):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={shiftPercentInput}
                      onChange={(e) => setShiftPercentInput(e.target.value)}
                      onBlur={() => {
                        if (!shiftPercentInput.trim()) setShiftPercentInput('0');
                      }}
                      className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-amber-50/50 dark:bg-slate-800 font-mono font-black text-sm text-amber-700 dark:text-amber-400 text-center"
                    />
                    <span className="text-xs font-bold text-slate-500">درصد (٪)</span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {[18.5, 22.5, 15, 10, 0].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setShiftPercentInput(String(pct))}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition cursor-pointer ${
                          shiftPercent === pct
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {toPersianDigits(pct)}٪
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Monthly Duty Hours */}
                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-amber-200 dark:border-slate-700 space-y-1.5">
                  <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 block">
                    ساعات موظفی ماهانه (مبنای مزد ساعتی):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={monthlyDutyHoursInput}
                      onChange={(e) => setMonthlyDutyHoursInput(e.target.value)}
                      onBlur={() => {
                        if (!monthlyDutyHoursInput.trim() || parseFlexibleNumber(monthlyDutyHoursInput) <= 0) {
                          setMonthlyDutyHoursInput('220');
                        }
                      }}
                      className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-amber-50/50 dark:bg-slate-800 font-mono font-black text-sm text-amber-700 dark:text-amber-400 text-center"
                    />
                    <span className="text-xs font-bold text-slate-500">ساعت در ماه</span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {[
                      { label: '۲۲۰ (قانون کار)', val: 220 },
                      { label: '۱۹۲ (۴۴س هفته)', val: 192 },
                      { label: '۱۷۶ (اداری)', val: 176 },
                    ].map((item) => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => setMonthlyDutyHoursInput(String(item.val))}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition cursor-pointer ${
                          monthlyDutyHours === item.val
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Overtime Multiplier & Wage Base */}
                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-amber-200 dark:border-slate-700 space-y-1.5">
                  <label className="text-[11px] font-black text-slate-800 dark:text-slate-200 block">
                    ضریب هر ساعت اضافه‌کاری:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={overtimeMultiplierInput}
                      onChange={(e) => setOvertimeMultiplierInput(e.target.value)}
                      onBlur={() => {
                        if (!overtimeMultiplierInput.trim() || parseFlexibleNumber(overtimeMultiplierInput) <= 0) {
                          setOvertimeMultiplierInput('1.4');
                        }
                      }}
                      className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-amber-50/50 dark:bg-slate-800 font-mono font-black text-sm text-amber-700 dark:text-amber-400 text-center"
                    />
                    <span className="text-xs font-bold text-slate-500">برابر مزد عادی</span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {[
                      { label: '۱.۴× (قانون کار)', val: 1.4 },
                      { label: '۱.۳۵×', val: 1.35 },
                      { label: '۱.۵×', val: 1.5 },
                      { label: '۱.۸×', val: 1.8 },
                      { label: '۱.۲×', val: 1.2 },
                    ].map((item) => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => setOvertimeMultiplierInput(String(item.val))}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition cursor-pointer ${
                          overtimeMultiplier === item.val
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Overtime Base Checkbox */}
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="chk-wage-base"
                  checked={overtimeBaseIncludeAdditions}
                  onChange={(e) => setOvertimeBaseIncludeAdditions(e.target.checked)}
                  className="rounded accent-amber-600 cursor-pointer"
                />
                <label htmlFor="chk-wage-base" className="text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  محاسبه نرخ اضافه‌کاری بر اساس «مزد مبنا» (پایه + حق جذب و سختی کار) طبق ماده ۳۶ قانون کار (در غیراینصورت فقط پایه)
                </label>
              </div>

              {/* Friday Work Method Selector */}
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-600" />
                    <span>روش محاسبه جمعه‌کاری و تعطیلات در کارگاه شما:</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label
                    className={`p-2 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      fridayCalcMethod === 'statutory_percent'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 font-bold'
                        : 'border-slate-200 dark:border-slate-700 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="fridayMethod"
                        checked={fridayCalcMethod === 'statutory_percent'}
                        onChange={() => setFridayCalcMethod('statutory_percent')}
                        className="accent-amber-600"
                      />
                      <span className="text-xs">قانون کار (درصدی از مزد روز)</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={fridayStatutoryPercentInput}
                        onChange={(e) => setFridayStatutoryPercentInput(e.target.value)}
                        onBlur={() => {
                          if (!fridayStatutoryPercentInput.trim()) setFridayStatutoryPercentInput('40');
                        }}
                        className="w-16 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-center font-mono text-xs bg-white dark:bg-slate-800"
                      />
                      <span className="text-[10px] text-slate-500">٪ مازاد روزانه (قانون: ۴۰٪)</span>
                    </div>
                  </label>

                  <label
                    className={`p-2 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      fridayCalcMethod === 'overtime_multiplier'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 font-bold'
                        : 'border-slate-200 dark:border-slate-700 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="fridayMethod"
                        checked={fridayCalcMethod === 'overtime_multiplier'}
                        onChange={() => setFridayCalcMethod('overtime_multiplier')}
                        className="accent-amber-600"
                      />
                      <span className="text-xs">اضافه‌کار تعطیلات (ساعتی)</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-[10px]">
                      <span>ضریب:</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={fridayHolidayMultiplierInput}
                        onChange={(e) => setFridayHolidayMultiplierInput(e.target.value)}
                        onBlur={() => {
                          if (!fridayHolidayMultiplierInput.trim()) setFridayHolidayMultiplierInput('1.8');
                        }}
                        className="w-14 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-center font-mono text-xs bg-white dark:bg-slate-800"
                      />
                      <span>× ساعت:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={fridayShiftHoursPerDayInput}
                        onChange={(e) => setFridayShiftHoursPerDayInput(e.target.value)}
                        onBlur={() => {
                          if (!fridayShiftHoursPerDayInput.trim()) setFridayShiftHoursPerDayInput('12');
                        }}
                        className="w-12 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-center font-mono text-xs bg-white dark:bg-slate-800"
                      />
                    </div>
                  </label>

                  <label
                    className={`p-2 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      fridayCalcMethod === 'fixed_amount'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 font-bold'
                        : 'border-slate-200 dark:border-slate-700 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="fridayMethod"
                        checked={fridayCalcMethod === 'fixed_amount'}
                        onChange={() => setFridayCalcMethod('fixed_amount')}
                        className="accent-amber-600"
                      />
                      <span className="text-xs">مبلغ مقطوع پاداش جمعه</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={fridayFixedAmountPerDayInput}
                        onChange={(e) => setFridayFixedAmountPerDayInput(e.target.value)}
                        className="w-24 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-center font-mono text-xs bg-white dark:bg-slate-800"
                      />
                      <span className="text-[10px] text-slate-500">تومان در روز</span>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Form Inputs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Input 1: Base Salary */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                  حقوق پایه ماهانه (تومان):
                </label>
                {baseSalary > 0 ? (
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                    {toPersianDigits(baseSalary.toLocaleString('fa-IR'))} تومان
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 font-sans">
                    (مبلغ را وارد کنید)
                  </span>
                )}
              </div>
              <div className="relative flex items-center">
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={baseSalaryInput}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/^\./, '');
                    setBaseSalaryInput(cleaned);
                  }}
                  placeholder="مثلاً: 12000000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-sm font-black text-emerald-700 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 pl-8"
                />
                {baseSalaryInput && (
                  <button
                    type="button"
                    onClick={() => setBaseSalaryInput('')}
                    className="absolute left-2.5 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-full cursor-pointer transition hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="پاک کردن کامل مبلغ"
                  >
                    ✕
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span>مزد هر ساعت عادی (÷ {toPersianDigits(monthlyDutyHours)} ساعت):</span>
                <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                  {baseSalary > 0
                    ? `${toPersianDigits(calculations.hourlyBaseRate.toLocaleString('fa-IR'))} تومان`
                    : '۰ تومان'}
                </span>
              </div>
            </div>

            {/* Input 2: Shift Allowance Percent */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-black text-slate-800 dark:text-slate-200 text-xs block">
                  درصد فوق‌العاده نوبت‌کاری (حق شیفت):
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
                  onBlur={() => {
                    if (!shiftPercentInput.trim()) setShiftPercentInput('0');
                  }}
                  className="w-20 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-xs font-black text-emerald-700 dark:text-emerald-400 text-center"
                />
                <div className="flex flex-wrap gap-1 flex-1">
                  {[
                    { label: '۱۸.۵٪ (شرکتی)', val: 18.5 },
                    { label: '۲۲.۵٪ (۱۲س)', val: 22.5 },
                    { label: '۱۵٪ (۳شیفت)', val: 15 },
                    { label: '۰٪', val: 0 },
                  ].map((chip) => (
                    <button
                      key={chip.val}
                      type="button"
                      onClick={() => setShiftPercentInput(String(chip.val))}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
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

              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span>مبلغ نوبت‌کاری ماهانه:</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  +{toPersianDigits(calculations.shiftAllowanceAmount.toLocaleString('fa-IR'))} تومان
                </span>
              </div>
            </div>

            {/* Input 3: Overtime Hours & Live Rate */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                  ساعات اضافه‌کاری در این ماه:
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black text-blue-600 dark:text-sky-400 font-mono">
                    {toPersianDigits(overtimeHours)} ساعت
                  </span>
                  <span className="text-[10px] text-slate-400">
                    (ضریب: {toPersianDigits(overtimeMultiplier)}×)
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="120"
                  step="1"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHoursInput(e.target.value)}
                  className="flex-1 accent-emerald-600"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={overtimeHoursInput}
                  onChange={(e) => setOvertimeHoursInput(e.target.value)}
                  onBlur={() => {
                    if (!overtimeHoursInput.trim()) setOvertimeHoursInput('0');
                  }}
                  className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-mono font-bold text-xs"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span>نرخ هر ساعت ({toPersianDigits(overtimeMultiplier)}×):</span>
                <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                  {toPersianDigits(calculations.overtimeHourlyRate.toLocaleString('fa-IR'))} تومان
                </span>
              </div>
            </div>

            {/* Input 4: Friday Work Days */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                  تعداد جمعه‌کاری / تعطیل‌کاری:
                </label>
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400 font-mono">
                  {toPersianDigits(fridayWorkDays)} روز
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="1"
                  value={fridayWorkDays}
                  onChange={(e) => setFridayWorkDaysInput(e.target.value)}
                  className="flex-1 accent-purple-600"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={fridayWorkDaysInput}
                  onChange={(e) => setFridayWorkDaysInput(e.target.value)}
                  onBlur={() => {
                    if (!fridayWorkDaysInput.trim()) setFridayWorkDaysInput('0');
                  }}
                  className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-mono font-bold text-xs"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span className="truncate max-w-[200px]" title={calculations.fridayMethodDescription}>
                  {calculations.fridayMethodDescription}:
                </span>
                <span className="font-bold text-slate-700 dark:text-slate-300 font-mono shrink-0">
                  +{toPersianDigits(calculations.fridayWorkTotalAmount.toLocaleString('fa-IR'))} تومان
                </span>
              </div>
            </div>
          </div>

          {/* Optional Benefits Accordion */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-black text-xs text-slate-800 dark:text-slate-200">
                مزایای رفاهی و بیمه قانون کار (اختیاری):
              </span>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold">
                  <input
                    type="checkbox"
                    checked={includeBenefits}
                    onChange={(e) => setIncludeBenefits(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <span>مزایای رفاهی (بن و مسکن و اولاد)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold">
                  <input
                    type="checkbox"
                    checked={includeDeductions}
                    onChange={(e) => setIncludeDeductions(e.target.checked)}
                    className="rounded accent-rose-600"
                  />
                  <span>کسر بیمه (۷٪) و مالیات</span>
                </label>
              </div>
            </div>

            {includeBenefits && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">حق مسکن (تومان):</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={housingAllowanceInput}
                    onChange={(e) => setHousingAllowanceInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">بن خواروبار (تومان):</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={groceryAllowanceInput}
                    onChange={(e) => setGroceryAllowanceInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">تعداد فرزند (حق اولاد):</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={childrenCountInput}
                    onChange={(e) => setChildrenCountInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Custom Items Section */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-3.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-black text-xs text-slate-800 dark:text-slate-200">
                  آیتم‌های اختصاصی فیش حقوقی (مزایا و کسورات دلخواه کارگاه شما)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingItem(!isAddingItem)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAddingItem ? 'بستن فرم افزودن' : 'افزودن آیتم جدید'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              هرگونه درآمد ثابت، پاداش، حق جذب، سختی کار یا اقساط وام را با مبلغ ثابت یا درصدی از حقوق پایه تعریف کنید:
            </p>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-400 font-bold ml-1">پیشنهادهای سریع:</span>
              {PRESET_SUGGESTIONS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                    preset.type === 'earning'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                  }`}
                >
                  <span>{preset.type === 'earning' ? '+' : '-'}</span>
                  <span>{preset.title}</span>
                </button>
              ))}
            </div>

            {/* Inline Add Form */}
            {isAddingItem && (
              <form
                onSubmit={handleAddCustomItem}
                className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 space-y-3 animate-in fade-in"
              >
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-emerald-600" />
                  <span>تعریف آیتم جدید در فیش حقوقی:</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[10px] text-slate-500 font-bold block">
                      نام / عنوان آیتم:
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: حق جذب، سختی کار، قسط وام..."
                      value={newItemTitle}
                      onChange={(e) => setNewItemTitle(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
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
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold focus:outline-none"
                    >
                      <option value="earning">مزایا (افزودن به حقوق +)</option>
                      <option value="deduction">کسورات (کسر از حقوق -)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 font-bold block">
                      نوع محاسبه:
                    </label>
                    <select
                      value={newItemCalcMode}
                      onChange={(e) => {
                        const mode = e.target.value as 'fixed' | 'percentage';
                        setNewItemCalcMode(mode);
                        if (mode === 'percentage' && parseFlexibleNumber(newItemValueInput) > 100) {
                          setNewItemValueInput('10');
                        } else if (mode === 'fixed' && parseFlexibleNumber(newItemValueInput) < 1000) {
                          setNewItemValueInput('1000000');
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold focus:outline-none"
                    >
                      <option value="fixed">مبلغ ثابت (تومان)</option>
                      <option value="percentage">درصدی از حقوق پایه (٪)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <label className="text-[10px] text-slate-500 font-bold shrink-0">
                      {newItemCalcMode === 'percentage' ? 'درصد (٪):' : 'مبلغ (تومان):'}
                    </label>
                    <input
                      type="text"
                      inputMode={newItemCalcMode === 'percentage' ? 'decimal' : 'numeric'}
                      value={newItemValueInput}
                      onChange={(e) => setNewItemValueInput(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-mono font-bold w-40"
                    />
                    <span className="text-[11px] text-slate-400 font-mono">
                      {newItemCalcMode === 'percentage'
                        ? `${toPersianDigits(newItemValue)}٪ پایه = ${toPersianDigits(
                            Math.round(baseSalary * (newItemValue / 100)).toLocaleString('fa-IR')
                          )} تومان`
                        : `${toPersianDigits(newItemValue.toLocaleString('fa-IR'))} تومان`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setIsAddingItem(false)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      disabled={!newItemTitle.trim()}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black transition flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>ثبت و اضافه به فیش</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* List of Custom Items */}
            {customItems.length === 0 ? (
              <div className="text-center py-4 text-slate-400 text-[11px] border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                هیچ آیتم اختصاصی ثبت نشده است. با زدن دکمه «افزودن آیتم جدید» می‌توانید آیتم اضافه کنید.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {customItems.map((item) => {
                  const calculatedVal =
                    item.calcMode === 'percentage'
                      ? Math.round(baseSalary * (item.value / 100))
                      : item.value;

                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                        item.enabled
                          ? item.type === 'earning'
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                            : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
                          : 'bg-slate-100/60 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={() => handleToggleCustomItem(item.id)}
                          className="rounded accent-emerald-600 cursor-pointer shrink-0"
                          title="فعال یا غیرفعال کردن در فیش"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-bold text-xs truncate ${
                                item.enabled
                                  ? 'text-slate-800 dark:text-slate-100'
                                  : 'line-through text-slate-400'
                              }`}
                            >
                              {item.title}
                            </span>
                            <span
                              className={`text-[9px] font-black px-1.5 py-0.2 rounded-full shrink-0 ${
                                item.type === 'earning'
                                  ? 'bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200'
                                  : 'bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200'
                              }`}
                            >
                              {item.type === 'earning' ? 'مزایا (+)' : 'کسورات (-)'}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                            {item.calcMode === 'percentage'
                              ? `${toPersianDigits(item.value)}٪ پایه = ${toPersianDigits(
                                  calculatedVal.toLocaleString('fa-IR')
                                )} ت`
                              : `${toPersianDigits(calculatedVal.toLocaleString('fa-IR'))} تومان`}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteCustomItem(item.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer shrink-0"
                        title="حذف این آیتم"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Payslip Card (فیش حقوقی برآوردی) */}
          <div className="rounded-3xl border-2 border-emerald-500/40 bg-gradient-to-b from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-slate-900 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-emerald-200 dark:border-emerald-800/80 pb-3">
              <div>
                <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  پیش‌نمایش فیش حقوقی نوبت‌کاری
                </span>
                <h3 className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  برآورد دریافتی نوبت‌کاری {MONTH_NAMES_FA[month - 1]} ماه {toPersianDigits(year)}
                </h3>
              </div>
              <span className="px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-xs font-black">
                حق شیفت {toPersianDigits(shiftPercent)}٪
              </span>
            </div>

            {/* Detailed Table */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">۱. حقوق پایه مصوب ماهانه:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {toPersianDigits(baseSalary.toLocaleString('fa-IR'))} تومان
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">
                  ۲. فوق‌العاده نوبت‌کاری (حق شیفت {toPersianDigits(shiftPercent)}٪):
                </span>
                <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                  +{toPersianDigits(calculations.shiftAllowanceAmount.toLocaleString('fa-IR'))} تومان
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">
                  ۳. مبلغ اضافه‌کاری ({toPersianDigits(overtimeHours)} ساعت با ضریب {toPersianDigits(overtimeMultiplier)}× - هر ساعت {toPersianDigits(calculations.overtimeHourlyRate.toLocaleString('fa-IR'))} ت):
                </span>
                <span className="font-mono font-black text-blue-600 dark:text-sky-400">
                  +{toPersianDigits(calculations.overtimeTotalAmount.toLocaleString('fa-IR'))} تومان
                </span>
              </div>

              {calculations.fridayWorkTotalAmount > 0 && (
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    ۴. فوق‌العاده جمعه‌کاری / تعطیل‌کاری ({toPersianDigits(fridayWorkDays)} روز - {calculations.fridayMethodDescription}):
                  </span>
                  <span className="font-mono font-black text-purple-600 dark:text-purple-400">
                    +{toPersianDigits(calculations.fridayWorkTotalAmount.toLocaleString('fa-IR'))} تومان
                  </span>
                </div>
              )}

              {includeBenefits && calculations.totalBenefits > 0 && (
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    ۵. مزایای قانونی (مسکن + بن + اولاد):
                  </span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    +{toPersianDigits(calculations.totalBenefits.toLocaleString('fa-IR'))} تومان
                  </span>
                </div>
              )}

              {/* Custom Active Earnings List */}
              {calculations.calculatedCustomEarnings.length > 0 && (
                <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-2.5 rounded-xl space-y-1.5 border border-emerald-200/60 dark:border-emerald-800/40">
                  <div className="font-bold text-emerald-800 dark:text-emerald-300 text-[11px] mb-1">
                    مزایای اختصاصی و توافقی کارگاه:
                  </div>
                  {calculations.calculatedCustomEarnings.map((item) => (
                    <div key={item.id} className="flex justify-between text-[11px]">
                      <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <span className="text-emerald-600">+</span>
                        <span>{item.title}</span>
                        {item.calcMode === 'percentage' && (
                          <span className="text-[10px] text-slate-400">
                            ({toPersianDigits(item.value)}٪ پایه)
                          </span>
                        )}
                      </span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        +{toPersianDigits(item.calculatedAmount.toLocaleString('fa-IR'))} تومان
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Custom Active Deductions List */}
              {calculations.calculatedCustomDeductions.length > 0 && (
                <div className="bg-rose-50/50 dark:bg-rose-950/20 p-2.5 rounded-xl space-y-1.5 border border-rose-200/60 dark:border-rose-800/40">
                  <div className="font-bold text-rose-800 dark:text-rose-300 text-[11px] mb-1">
                    کسورات اختصاصی و اقساط:
                  </div>
                  {calculations.calculatedCustomDeductions.map((item) => (
                    <div key={item.id} className="flex justify-between text-[11px]">
                      <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <span className="text-rose-600">-</span>
                        <span>{item.title}</span>
                        {item.calcMode === 'percentage' && (
                          <span className="text-[10px] text-slate-400">
                            ({toPersianDigits(item.value)}٪ پایه)
                          </span>
                        )}
                      </span>
                      <span className="font-mono font-bold text-rose-700 dark:text-rose-400">
                        -{toPersianDigits(item.calculatedAmount.toLocaleString('fa-IR'))} تومان
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Legal Deductions Summary */}
              {includeDeductions && (
                <div className="bg-slate-100 dark:bg-slate-800/70 p-2.5 rounded-xl space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                  <div className="flex justify-between">
                    <span>کسر بیمه تأمین اجتماعی سهم کارگر (۷٪):</span>
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                      -{toPersianDigits(calculations.insuranceDeduction.toLocaleString('fa-IR'))} تومان
                    </span>
                  </div>
                  {calculations.taxDeduction > 0 && (
                    <div className="flex justify-between">
                      <span>مالیات بر درآمد حقوق (مازاد بر معافیت):</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                        -{toPersianDigits(calculations.taxDeduction.toLocaleString('fa-IR'))} تومان
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Total Net Card */}
              <div className="pt-2 flex items-center justify-between bg-emerald-600 text-white p-4 rounded-2xl shadow-md">
                <div>
                  <div className="text-xs font-medium text-emerald-100">
                    خالص تخمینی دریافتی (واریز به حساب):
                  </div>
                  <div className="text-[10px] text-emerald-200 mt-0.5">
                    جمع کل ناخالص: {toPersianDigits(calculations.grossSalary.toLocaleString('fa-IR'))} تومان
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black font-mono">
                  {toPersianDigits(calculations.netSalary.toLocaleString('fa-IR'))}{' '}
                  <span className="text-xs font-normal text-emerald-100">تومان</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleSavePreferences}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              {savedSuccessToast ? <Check className="w-4 h-4 text-emerald-600" /> : null}
              <span>{savedSuccessToast ? 'تنظیمات ذخیره شد!' : 'ذخیره تنظیمات و ضرایب برای ماه‌های بعد'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs transition flex items-center gap-2 cursor-pointer shadow-sm active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ فیش برآوردی</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
