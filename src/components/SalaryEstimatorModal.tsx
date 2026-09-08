import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Calculator,
  Printer,
  DollarSign,
  TrendingUp,
  Clock,
  ShieldCheck,
  Info,
  Calendar,
  Sparkles,
  HelpCircle,
  FileSpreadsheet,
  Building2,
  AlertCircle,
  Layers,
  Percent,
  Plus,
  Trash2,
  Check,
  Tag,
  SlidersHorizontal,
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

const STORAGE_SALARY_CONFIG_KEY = 'shiftyar_salary_estimator_config_v1';
const STORAGE_CUSTOM_ITEMS_KEY = 'shiftyar_salary_custom_items_v1';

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
    title: 'سختی کار و آلایندگی محیط کار',
    type: 'earning',
    calcMode: 'fixed',
    value: 1500000,
    enabled: false,
  },
  {
    id: 'item-pres-3',
    title: 'قسط وام صندوق قرض‌الحسنه کارگاه',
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

  // Configuration state
  const [baseSalary, setBaseSalary] = useState<number>(12000000); // 12 million Tomans
  const [shiftType, setShiftType] = useState<
    'two_shift_12' | 'three_shift' | 'morning_evening' | 'fixed_night' | 'none'
  >(initialPatternKind === 'two_shift_12' ? 'two_shift_12' : 'three_shift');
  const [overtimeHours, setOvertimeHours] = useState<number>(initialOvertimeHours || 20);
  const [fridayWorkDays, setFridayWorkDays] = useState<number>(2);
  const [housingAllowance, setHousingAllowance] = useState<number>(900000); // 900k Tomans
  const [groceryAllowance, setGroceryAllowance] = useState<number>(1400000); // 1.4m Tomans
  const [childrenCount, setChildrenCount] = useState<number>(1);
  const [includeDeductions, setIncludeDeductions] = useState<boolean>(true);
  const [includeBenefits, setIncludeBenefits] = useState<boolean>(true);

  // Custom Items State
  const [customItems, setCustomItems] = useState<CustomSalaryItem[]>(DEFAULT_CUSTOM_ITEMS);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemType, setNewItemType] = useState<'earning' | 'deduction'>('earning');
  const [newItemCalcMode, setNewItemCalcMode] = useState<'fixed' | 'percentage'>('fixed');
  const [newItemValue, setNewItemValue] = useState<number>(1000000);
  const [savedSuccessToast, setSavedSuccessToast] = useState(false);

  // Load saved preferences and custom items
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(STORAGE_SALARY_CONFIG_KEY);
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig);
        if (parsed.baseSalary) setBaseSalary(parsed.baseSalary);
        if (parsed.shiftType) setShiftType(parsed.shiftType);
        if (parsed.housingAllowance !== undefined) setHousingAllowance(parsed.housingAllowance);
        if (parsed.groceryAllowance !== undefined) setGroceryAllowance(parsed.groceryAllowance);
        if (parsed.childrenCount !== undefined) setChildrenCount(parsed.childrenCount);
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

  // Save preferences and custom items
  const handleSavePreferences = () => {
    try {
      localStorage.setItem(
        STORAGE_SALARY_CONFIG_KEY,
        JSON.stringify({
          baseSalary,
          shiftType,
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

  // Helper to persist custom items whenever updated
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
    setNewItemValue(preset.defaultValue);
    setIsAddingItem(true);
  };

  // Labor Law Calculations (ماده ۵۶ و ۵۹ قانون کار) + آیتم‌های دلخواه
  const calculations = useMemo(() => {
    // موظفی قانون کار: ۳۰ روز × ۷.۳۳ ساعت = ۲۲۰ ساعت در ماه
    const standardMonthlyHours = 220;
    const hourlyBaseRate = Math.round(baseSalary / standardMonthlyHours);
    const dailyBaseRate = Math.round(baseSalary / 30);

    // ۱. درصد فوق‌العاده نوبت‌کاری (ماده ۵۶)
    let shiftPercent = 0;
    let shiftTypeName = 'بدون نوبت‌کاری (روزکار ثابت)';
    if (shiftType === 'two_shift_12') {
      shiftPercent = 22.5;
      shiftTypeName = 'نوبت‌کاری ۱۲ ساعته (صبح و شب / عصر و شب) - ۲۲.۵٪';
    } else if (shiftType === 'three_shift') {
      shiftPercent = 15;
      shiftTypeName = 'سه نوبت گردشی (صبح، عصر، شب) - ۱۵٪';
    } else if (shiftType === 'morning_evening') {
      shiftPercent = 10;
      shiftTypeName = 'دو نوبت غیر گردشی (صبح و عصر) - ۱۰٪';
    } else if (shiftType === 'fixed_night') {
      shiftPercent = 35;
      shiftTypeName = 'شب‌کاری ثابت (ماده ۵۸) - ۳۵٪ مازاد';
    }

    const shiftAllowanceAmount = Math.round(baseSalary * (shiftPercent / 100));

    // ۲. مبلغ اضافه‌کاری (ماده ۵۹: ۴۰٪ مازاد بر مزد ساعتی => ۱.۴ برابر)
    const overtimeHourlyRate = Math.round(hourlyBaseRate * 1.4);
    const overtimeTotalAmount = Math.round(overtimeHours * overtimeHourlyRate);

    // ۳. فوق‌العاده جمعه‌کاری (ماده ۶۲: ۴۰٪ مازاد بر مزد یک روز برای هر جمعه کاری)
    const fridayWorkTotalAmount = Math.round(fridayWorkDays * (dailyBaseRate * 0.4));

    // ۴. مزایای رفاهی و قانونی
    const childAllowancePerChild = Math.round(dailyBaseRate * 3);
    const totalChildAllowance = includeBenefits ? childrenCount * childAllowancePerChild : 0;
    const totalHousing = includeBenefits ? housingAllowance : 0;
    const totalGrocery = includeBenefits ? groceryAllowance : 0;
    const totalBenefits = totalHousing + totalGrocery + totalChildAllowance;

    // ۵. آیتم‌های اختصاصی کاربر (مزایا و کسورات)
    const calculatedCustomEarnings = customItems
      .filter((i) => i.enabled && i.type === 'earning')
      .map((i) => {
        const amount =
          i.calcMode === 'percentage'
            ? Math.round(baseSalary * (i.value / 100))
            : i.value;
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
          i.calcMode === 'percentage'
            ? Math.round(baseSalary * (i.value / 100))
            : i.value;
        return { ...i, calculatedAmount: amount };
      });
    const customDeductionsTotal = calculatedCustomDeductions.reduce(
      (sum, item) => sum + item.calculatedAmount,
      0
    );

    // ۶. ناخالص دریافتی
    const grossSalary =
      baseSalary +
      shiftAllowanceAmount +
      overtimeTotalAmount +
      fridayWorkTotalAmount +
      totalBenefits +
      customEarningsTotal;

    // ۷. کسورات قانونی (سهم بیمه کارگر ۷٪ و مالیات پلکانی)
    const insurableGross = grossSalary;
    const insuranceDeduction = includeDeductions ? Math.round(insurableGross * 0.07) : 0;

    // مالیات بر درآمد حقوق (سقف معافیت سالانه قانون بودجه: تا ۱۲ میلیون معاف، مازاد ۱۰٪)
    const taxableBase = Math.max(0, grossSalary - 12000000);
    const taxDeduction = includeDeductions ? Math.round(taxableBase * 0.1) : 0;

    const totalDeductions =
      insuranceDeduction + taxDeduction + customDeductionsTotal;

    // ۸. خالص دریافتی (واریزی به کارت)
    const netSalary = grossSalary - totalDeductions;

    return {
      hourlyBaseRate,
      dailyBaseRate,
      shiftPercent,
      shiftTypeName,
      shiftAllowanceAmount,
      overtimeHourlyRate,
      overtimeTotalAmount,
      fridayWorkTotalAmount,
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
    shiftType,
    overtimeHours,
    fridayWorkDays,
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
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-800 via-teal-800 to-cyan-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/15 backdrop-blur-md">
              <Calculator className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                ماشین‌حساب فیش حقوقی و فوق‌العاده نوبت‌کاری
              </h2>
              <p className="text-[11px] text-emerald-200 mt-0.5">
                محاسبه حق شیفت، اضافه‌کاری قانونی، مزایا و کسورات اختصاصی
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-black/10 hover:bg-black/20 text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-slate-800 dark:text-slate-100 text-xs flex-1">
          {/* Top Info Banner */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-slate-700 dark:text-slate-200 flex items-start gap-2.5">
            <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong>فرمول‌های قانونی و سفارشی:</strong> این محاسبه‌گر بر اساس <strong>ماده ۵۶ و ۵۹ قانون کار</strong> و همچنین <strong>آیتم‌های اختصاصی کارگاه شما (حق جذب، سختی کار، وام و...)</strong> طراحی شده است. می‌توانید هر آیتم دلخواهی را با مبلغ ثابت یا درصدی از حقوق پایه اضافه کنید.
            </div>
          </div>

          {/* Form Inputs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Input 1: Base Salary */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                  حقوق پایه ماهانه (تومان):
                </label>
                <span className="text-[10px] text-slate-400 font-mono">
                  {toPersianDigits(baseSalary.toLocaleString('fa-IR'))} تومان
                </span>
              </div>
              <input
                type="number"
                step="500000"
                min="0"
                value={baseSalary}
                onChange={(e) => setBaseSalary(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-sm font-black text-emerald-700 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span>مزد هر ساعت عادی (پایه ÷ ۲۲۰):</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {toPersianDigits(calculations.hourlyBaseRate.toLocaleString('fa-IR'))} تومان
                </span>
              </div>
            </div>

            {/* Input 2: Shift Pattern / Allowance Type */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <label className="font-black text-slate-800 dark:text-slate-200 text-xs block">
                نوع نوبت‌کاری (ماده ۵۶ قانون کار):
              </label>
              <select
                value={shiftType}
                onChange={(e) => setShiftType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="two_shift_12">نوبت‌کاری ۱۲ ساعته (صبح و شب / عصر و شب) - ۲۲.۵٪</option>
                <option value="three_shift">سه نوبت گردشی (صبح، عصر، شب) - ۱۵٪</option>
                <option value="morning_evening">دو نوبت غیر گردشی (صبح و عصر) - ۱۰٪</option>
                <option value="fixed_night">شب‌کاری ثابت (ماده ۵۸) - ۳۵٪ مازاد</option>
                <option value="none">روزکاری عادی (بدون حق شیفت) - ۰٪</option>
              </select>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span>فوق‌العاده نوبت‌کاری:</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400">
                  +{toPersianDigits(calculations.shiftAllowanceAmount.toLocaleString('fa-IR'))} تومان ({toPersianDigits(calculations.shiftPercent)}٪)
                </span>
              </div>
            </div>

            {/* Input 3: Overtime Hours */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-black text-slate-800 dark:text-slate-200 text-xs">
                  ساعات اضافه‌کاری در این ماه:
                </label>
                <span className="text-[11px] font-black text-blue-600 dark:text-sky-400 font-mono">
                  {toPersianDigits(overtimeHours)} ساعت
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="120"
                  step="1"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(Number(e.target.value))}
                  className="flex-1 accent-emerald-600"
                />
                <input
                  type="number"
                  min="0"
                  max="200"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(Number(e.target.value) || 0)}
                  className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-mono font-bold text-xs"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span>نرخ هر ساعت اضافه‌کار (۱.۴×):</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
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
                  onChange={(e) => setFridayWorkDays(Number(e.target.value))}
                  className="flex-1 accent-purple-600"
                />
                <input
                  type="number"
                  min="0"
                  max="6"
                  value={fridayWorkDays}
                  onChange={(e) => setFridayWorkDays(Number(e.target.value) || 0)}
                  className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-mono font-bold text-xs"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span>فوق‌العاده تعطیل‌کاری (۴۰٪ مازاد روزانه):</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  +{toPersianDigits(calculations.fridayWorkTotalAmount.toLocaleString('fa-IR'))} تومان
                </span>
              </div>
            </div>
          </div>

          {/* Optional Benefits & Deductions Accordion */}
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
                    type="number"
                    step="100000"
                    value={housingAllowance}
                    onChange={(e) => setHousingAllowance(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">بن خواروبار (تومان):</label>
                  <input
                    type="number"
                    step="100000"
                    value={groceryAllowance}
                    onChange={(e) => setGroceryAllowance(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">تعداد فرزند (حق اولاد):</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={childrenCount}
                    onChange={(e) => setChildrenCount(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Custom Items Section: مزایا و کسورات دلخواه کاربر */}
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
              شما می‌توانید هرگونه درآمد ثابت، پاداش، حق جذب، سختی کار یا کسوراتی نظیر قسط وام و بیمه تکمیلی را با مبلغ دلخواه یا به‌صورت درصدی از حقوق پایه تعریف کنید:
            </p>

            {/* Quick Presets Chips */}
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
                  {/* Item Title */}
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

                  {/* Type: Earning vs Deduction */}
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

                  {/* Calc Mode: Fixed vs Percentage */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 font-bold block">
                      نوع محاسبه:
                    </label>
                    <select
                      value={newItemCalcMode}
                      onChange={(e) => {
                        const mode = e.target.value as 'fixed' | 'percentage';
                        setNewItemCalcMode(mode);
                        if (mode === 'percentage' && newItemValue > 100) {
                          setNewItemValue(10);
                        } else if (mode === 'fixed' && newItemValue < 1000) {
                          setNewItemValue(1000000);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold focus:outline-none"
                    >
                      <option value="fixed">مبلغ ثابت (تومان)</option>
                      <option value="percentage">درصدی از حقوق پایه (٪)</option>
                    </select>
                  </div>
                </div>

                {/* Value Input */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <label className="text-[10px] text-slate-500 font-bold shrink-0">
                      {newItemCalcMode === 'percentage' ? 'درصد (٪):' : 'مبلغ (تومان):'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step={newItemCalcMode === 'percentage' ? '0.5' : '100000'}
                      value={newItemValue}
                      onChange={(e) => setNewItemValue(Number(e.target.value) || 0)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-mono font-bold w-40"
                    />
                    <span className="text-[11px] text-slate-400 font-mono">
                      {newItemCalcMode === 'percentage'
                        ? `${toPersianDigits(newItemValue)}٪ حقوق پایه = ${toPersianDigits(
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
                {calculations.shiftTypeName.split('-')[0]}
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
                  ۲. فوق‌العاده نوبت‌کاری (حق شیفت {toPersianDigits(calculations.shiftPercent)}٪):
                </span>
                <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                  +{toPersianDigits(calculations.shiftAllowanceAmount.toLocaleString('fa-IR'))} تومان
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">
                  ۳. مبلغ اضافه‌کاری ({toPersianDigits(overtimeHours)} ساعت × {toPersianDigits(calculations.overtimeHourlyRate.toLocaleString('fa-IR'))}):
                </span>
                <span className="font-mono font-black text-blue-600 dark:text-sky-400">
                  +{toPersianDigits(calculations.overtimeTotalAmount.toLocaleString('fa-IR'))} تومان
                </span>
              </div>

              {calculations.fridayWorkTotalAmount > 0 && (
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    ۴. فوق‌العاده جمعه‌کاری و تعطیل‌کاری ({toPersianDigits(fridayWorkDays)} روز):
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
              <span>{savedSuccessToast ? 'تنظیمات ذخیره شد!' : 'ذخیره تنظیمات و آیتم‌ها برای ماه‌های بعد'}</span>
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
