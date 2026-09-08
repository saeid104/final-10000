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
} from 'lucide-react';
import { toPersianDigits, MONTH_NAMES_FA, getTodayJalali } from '../utils/jalali';

interface SalaryEstimatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOvertimeHours?: number;
  initialMonth?: number;
  initialYear?: number;
  initialPatternKind?: 'three_shift' | 'two_shift_12' | 'morning_evening' | 'fixed_night' | 'day_only';
}

const STORAGE_SALARY_CONFIG_KEY = 'shiftyar_salary_estimator_config_v1';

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
  const [nightShiftCount, setNightShiftCount] = useState<number>(7);
  const [housingAllowance, setHousingAllowance] = useState<number>(900000); // 900k Tomans
  const [groceryAllowance, setGroceryAllowance] = useState<number>(1400000); // 1.4m Tomans
  const [childrenCount, setChildrenCount] = useState<number>(1);
  const [includeDeductions, setIncludeDeductions] = useState<boolean>(true);
  const [includeBenefits, setIncludeBenefits] = useState<boolean>(true);

  // Load saved preferences
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SALARY_CONFIG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.baseSalary) setBaseSalary(parsed.baseSalary);
        if (parsed.shiftType) setShiftType(parsed.shiftType);
        if (parsed.housingAllowance !== undefined) setHousingAllowance(parsed.housingAllowance);
        if (parsed.groceryAllowance !== undefined) setGroceryAllowance(parsed.groceryAllowance);
        if (parsed.childrenCount !== undefined) setChildrenCount(parsed.childrenCount);
      }
    } catch (e) {
      console.error('Failed to load salary config:', e);
    }
  }, []);

  // Save preferences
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
    } catch (e) {
      console.error('Failed to save salary config:', e);
    }
  };

  // Labor Law Calculations (ماده ۵۶ و ۵۹ قانون کار)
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
    // حق اولاد: برای هر فرزند سه برابر حداقل دستمزد روزانه (تقریباً ۷۱۶,۰۰۰ تومان به ازای هر فرزند)
    const childAllowancePerChild = Math.round(dailyBaseRate * 3);
    const totalChildAllowance = includeBenefits ? childrenCount * childAllowancePerChild : 0;
    const totalHousing = includeBenefits ? housingAllowance : 0;
    const totalGrocery = includeBenefits ? groceryAllowance : 0;
    const totalBenefits = totalHousing + totalGrocery + totalChildAllowance;

    // ۵. ناخالص دریافتی
    const grossSalary =
      baseSalary +
      shiftAllowanceAmount +
      overtimeTotalAmount +
      fridayWorkTotalAmount +
      totalBenefits;

    // ۶. کسورات قانونی (سهم بیمه کارگر ۷٪ و مالیات پلکانی)
    // بیمه ۷٪ از اقلام مشمول بیمه (پایه + حق شیفت + اضافه‌کار + بن و مسکن)
    const insurableGross = grossSalary;
    const insuranceDeduction = includeDeductions ? Math.round(insurableGross * 0.07) : 0;

    // مالیات بر درآمد حقوق (سقف معافیت سالانه قانون بودجه: تا ۱۲ میلیون معاف، مازاد ۱۰٪)
    const taxableBase = Math.max(0, grossSalary - 12000000);
    const taxDeduction = includeDeductions ? Math.round(taxableBase * 0.1) : 0;

    const totalDeductions = insuranceDeduction + taxDeduction;

    // ۷. خالص دریافتی (واریزی به کارت)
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
    includeDeductions,
    includeBenefits,
  ]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-3xl rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        dir="rtl"
      >
        {/* Modal Header */}
        <div className="relative bg-gradient-to-r from-emerald-700 via-teal-800 to-cyan-900 text-white p-5 shrink-0 shadow-md">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-inner">
                <Calculator className="w-7 h-7 text-emerald-100" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black tracking-tight text-white">
                    ماشین‌حساب برآورد حقوق و حق‌شیفت ماهانه
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white/20 text-emerald-100 border border-white/30">
                    قانون کار
                  </span>
                </div>
                <p className="text-xs text-emerald-100/90 mt-0.5">
                  برآورد دقیق فوق‌العاده نوبت‌کاری، اضافه‌کار، جمعه‌کاری و دریافتی برای {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}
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
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-100 text-xs flex-1">
          {/* Top Info Banner */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-slate-700 dark:text-slate-200 flex items-start gap-2.5">
            <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong>فرمول‌های قانونی:</strong> این محاسبه‌گر مستقیماً بر اساس <strong>ماده ۵۶ (فوق‌العاده نوبت‌کاری)</strong> و <strong>ماده ۵۹ (اضافه‌کاری با ضریب ۱.۴)</strong> قانون کار جمهوری اسلامی ایران طراحی شده تا به عنوان یک شیفت‌کار پیش از صدور فیش رسمی، از دریافتی واقعی خود مطلع باشید.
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
                <span>مزد هر ساعت عادی:</span>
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
                تنظیمات مزایای انگیزشی و کسورات (اختیاری):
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

              {/* Deductions Summary */}
              {includeDeductions && (
                <div className="bg-rose-50/60 dark:bg-rose-950/20 p-2.5 rounded-xl space-y-1 text-[11px] text-rose-900 dark:text-rose-200">
                  <div className="flex justify-between">
                    <span>کسر بیمه سهم کارگر (۷٪):</span>
                    <span className="font-mono font-bold">
                      -{toPersianDigits(calculations.insuranceDeduction.toLocaleString('fa-IR'))} تومان
                    </span>
                  </div>
                  {calculations.taxDeduction > 0 && (
                    <div className="flex justify-between">
                      <span>مالیات بر حقوق (مازاد بر معافیت):</span>
                      <span className="font-mono font-bold">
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
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition cursor-pointer"
            >
              ذخیره تنظیمات حقوق برای ماه‌های بعد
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
