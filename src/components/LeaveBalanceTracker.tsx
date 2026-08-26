import React, { useState } from 'react';
import {
  Calendar,
  DollarSign,
  Info,
  CheckCircle2,
  TrendingUp,
  AlertCircle,
  Clock,
  Award,
  ChevronLeft,
  Briefcase
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import { toPersianDigits } from '../utils/jalali';

interface LeaveBalanceTrackerProps {
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
  currentYear: number;
}

export const LeaveBalanceTracker: React.FC<LeaveBalanceTrackerProps> = ({
  activeProfile,
  dayOverrides,
  currentYear,
}) => {
  // Iranian Labor Law constants:
  // 2.5 days per month -> 26 days per year standard + 4 Fridays included in full month calculation = approx 26-30 days
  const [totalAnnualEntitlement, setTotalAnnualEntitlement] = useState<number>(26);
  const [carriedOverFromLastYear, setCarriedOverFromLastYear] = useState<number>(4);
  const [baseDailyWage, setBaseDailyWage] = useState<number>(320000); // Daily wage in Tomans for encashment

  // Count leaves taken in this year for this profile
  const usedLeavesThisYear = dayOverrides.filter(
    (o) =>
      o.profileId === activeProfile.id &&
      o.type === 'leave' &&
      o.jalaliYear === currentYear &&
      o.leaveType !== 'sick' &&
      o.leaveType !== 'unpaid'
  );

  const usedSickLeaves = dayOverrides.filter(
    (o) =>
      o.profileId === activeProfile.id &&
      o.type === 'leave' &&
      o.jalaliYear === currentYear &&
      o.leaveType === 'sick'
  );

  const totalUsedDays = usedLeavesThisYear.length;
  const totalAvailable = totalAnnualEntitlement + carriedOverFromLastYear;
  const remainingLeaveDays = Math.max(0, totalAvailable - totalUsedDays);

  // Maximum days allowed to carry over to next year under Labor Law (usually max 9 days)
  const maxCarryOverNextYear = 9;
  const encashableDays = remainingLeaveDays;
  const estimatedEncashmentValue = encashableDays * baseDailyWage;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-pink-50 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              محاسبه‌گر هوشمند مانده مرخصی سال {toPersianDigits(currentYear)} (قانون کار)
            </h3>
            <p className="text-xs text-slate-500">
              سهمیه سالانه ۲۶ روز کاری (۲.۵ روز در ماه) + انتقال سال قبل
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-pink-100 dark:bg-pink-900/40 text-pink-700 dark:text-pink-300 rounded-xl text-xs font-bold font-mono">
            مانده: {toPersianDigits(remainingLeaveDays)} روز
          </span>
        </div>
      </div>

      {/* 4-Stat Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">سهمیه کل سال:</span>
          <div className="text-lg font-black text-slate-800 dark:text-slate-100 font-mono">
            {toPersianDigits(totalAvailable)} <span className="text-xs font-normal">روز</span>
          </div>
        </div>

        <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 rounded-2xl border border-rose-100 dark:border-rose-900/30 space-y-1">
          <span className="text-[11px] text-rose-600 dark:text-rose-400">استفاده شده:</span>
          <div className="text-lg font-black text-rose-700 dark:text-rose-300 font-mono">
            {toPersianDigits(totalUsedDays)} <span className="text-xs font-normal">روز</span>
          </div>
        </div>

        <div className="p-3.5 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900/30 space-y-1">
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400">مانده قابل استفاده:</span>
          <div className="text-lg font-black text-emerald-700 dark:text-emerald-300 font-mono">
            {toPersianDigits(remainingLeaveDays)} <span className="text-xs font-normal">روز</span>
          </div>
        </div>

        <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/30 space-y-1">
          <span className="text-[11px] text-blue-600 dark:text-blue-400">ارزش بازخرید برآوردی:</span>
          <div className="text-sm font-black text-blue-700 dark:text-blue-300 font-mono truncate">
            {toPersianDigits(estimatedEncashmentValue.toLocaleString('fa-IR'))} <span className="text-[10px] font-normal">تومان</span>
          </div>
        </div>
      </div>

      {/* Detailed adjustments and settings collapsible */}
      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-3">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-pink-500" />
          <span>تنظیم پارامترهای مرخصی و دستمزد روزانه جهت بازخرید:</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1">
              سهمیه سالانه (روز):
            </label>
            <input
              type="number"
              value={totalAnnualEntitlement}
              onChange={(e) => setTotalAnnualEntitlement(Number(e.target.value) || 0)}
              className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1">
              ذخیره منتقل شده از سال قبل (روز):
            </label>
            <input
              type="number"
              value={carriedOverFromLastYear}
              onChange={(e) => setCarriedOverFromLastYear(Number(e.target.value) || 0)}
              className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1">
              حقوق روزانه مبنای بازخرید (تومان):
            </label>
            <input
              type="number"
              value={baseDailyWage}
              onChange={(e) => setBaseDailyWage(Number(e.target.value) || 0)}
              className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
          <Info className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span>طبق ماده ۶۶ قانون کار، کارگر نمی‌تواند بیش از ۹ روز از مرخصی سالانه خود را ذخیره نماید و مازاد آن باید در پایان سال تسویه/بازخرید شود.</span>
        </div>
      </div>
    </div>
  );
};
