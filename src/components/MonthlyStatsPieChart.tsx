import React, { useState, useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  PieChart as PieChartIcon,
  Briefcase,
  Coffee,
  Plane,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  MONTH_NAMES_FA,
  toPersianDigits,
  getDaysInJalaliMonth,
} from '../utils/jalali';
import { calculateProfileMonthStats } from '../utils/patternEngine';

interface MonthlyStatsPieChartProps {
  activeProfile: ShiftProfile;
  currentYear: number;
  currentMonth: number;
  dayOverrides: DayOverride[];
}

export const MonthlyStatsPieChart: React.FC<MonthlyStatsPieChartProps> = ({
  activeProfile,
  currentYear,
  currentMonth,
  dayOverrides,
}) => {
  const [chartMode, setChartMode] = useState<'overview' | 'detailed'>('overview');
  const [isExpanded, setIsExpanded] = useState(true);

  const daysInMonth = getDaysInJalaliMonth(currentYear, currentMonth);

  // Calculate monthly stats using the pattern engine
  const stats = useMemo(() => {
    const rawStats = calculateProfileMonthStats(
      activeProfile,
      currentYear,
      currentMonth,
      dayOverrides
    );

    const workPercentage = Math.round((rawStats.totalWorkDays / daysInMonth) * 100);
    const offPercentage = Math.round((rawStats.totalOffDays / daysInMonth) * 100);
    const leavePercentage = Math.round((rawStats.totalLeaves / daysInMonth) * 100);

    return {
      daysInMonth,
      ...rawStats,
      workPercentage,
      offPercentage,
      leavePercentage,
    };
  }, [activeProfile, currentYear, currentMonth, dayOverrides, daysInMonth]);

  // Overview Data (3 slices: Work Days, Off Days, Used Leaves)
  const overviewData = useMemo(() => {
    const data = [
      {
        name: 'روزهای کاری',
        value: stats.totalWorkDays,
        color: '#10b981', // emerald
      },
      {
        name: 'استراحت و آف',
        value: stats.totalOffDays,
        color: '#0ea5e9', // sky/blue
      },
      {
        name: 'مرخصی‌های استفاده شده',
        value: stats.totalLeaves,
        color: '#f43f5e', // rose
      },
    ];
    return data.filter((item) => item.value > 0);
  }, [stats]);

  // Detailed Data (by Shift type & leaves)
  const detailedData = useMemo(() => {
    const data = [
      {
        name: 'شیفت روزکار',
        value: stats.dayShiftsCount,
        color: '#10b981', // emerald
      },
      {
        name: 'شیفت عصرکار',
        value: stats.eveningShiftsCount,
        color: '#f59e0b', // amber
      },
      {
        name: 'شیفت شب‌کار',
        value: stats.nightShiftsCount,
        color: '#6366f1', // indigo
      },
      {
        name: 'شیفت ۲۴ ساعته',
        value: stats.twentyFourHoursCount,
        color: '#8b5cf6', // purple
      },
      {
        name: 'استراحت و آف',
        value: stats.totalOffDays,
        color: '#0ea5e9', // sky
      },
      {
        name: 'مرخصی استحقاقی',
        value: stats.annualLeavesCount,
        color: '#f43f5e', // rose
      },
      {
        name: 'مرخصی استعلاجی',
        value: stats.sickLeavesCount,
        color: '#ec4899', // pink
      },
    ];
    return data.filter((item) => item.value > 0);
  }, [stats]);

  const activeChartData = chartMode === 'overview' ? overviewData : detailedData;

  // Custom tooltip for recharts
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0];
      const count = item.value;
      const percent = Math.round((count / daysInMonth) * 100);
      return (
        <div className="bg-slate-900/95 text-white p-2.5 rounded-xl border border-slate-700 shadow-xl text-right text-xs space-y-1 font-sans">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: item.payload.color }}
            />
            <span className="font-bold">{item.name}</span>
          </div>
          <div className="text-slate-300 font-mono flex items-center justify-between gap-4 text-[11px]">
            <span>تعداد روزها:</span>
            <span className="font-bold text-white">{toPersianDigits(count)} روز</span>
          </div>
          <div className="text-slate-400 font-mono flex items-center justify-between gap-4 text-[10px]">
            <span>درصد از کل ماه:</span>
            <span className="font-bold text-sky-400">{toPersianDigits(percent)}٪</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-2xl bg-blue-500/10 text-blue-800 dark:text-sky-400 flex items-center justify-center font-bold">
            <PieChartIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span>آمار ماهانه شیفت‌ها و مرخصی‌ها (نمودار دایره‌ای)</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-sky-300 font-bold">
                {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              پرسنل: {activeProfile.personName || activeProfile.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Toggle between Overview and Detailed */}
          <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setChartMode('overview')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] ${
                chartMode === 'overview'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              کلی
            </button>
            <button
              type="button"
              onClick={() => setChartMode('detailed')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] ${
                chartMode === 'detailed'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              تفکیک شیفت
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            title={isExpanded ? 'بستن' : 'نمایش'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4">
          {/* Summary Badges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* Work days badge */}
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold block truncate">
                  روزهای کاری
                </span>
                <span className="text-sm font-black text-emerald-950 dark:text-emerald-200 font-mono">
                  {toPersianDigits(stats.totalWorkDays)}{' '}
                  <span className="text-[10px] font-normal font-sans">روز ({toPersianDigits(stats.workPercentage)}٪)</span>
                </span>
              </div>
            </div>

            {/* Off days badge */}
            <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Coffee className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-sky-700 dark:text-sky-400 font-bold block truncate">
                  استراحت و آف
                </span>
                <span className="text-sm font-black text-sky-950 dark:text-sky-200 font-mono">
                  {toPersianDigits(stats.totalOffDays)}{' '}
                  <span className="text-[10px] font-normal font-sans">روز ({toPersianDigits(stats.offPercentage)}٪)</span>
                </span>
              </div>
            </div>

            {/* Leaves used badge */}
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Plane className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-rose-700 dark:text-rose-400 font-bold block truncate">
                  مرخصی‌های ثبت‌شده
                </span>
                <span className="text-sm font-black text-rose-950 dark:text-rose-200 font-mono">
                  {toPersianDigits(stats.totalLeaves)}{' '}
                  <span className="text-[10px] font-normal font-sans">روز ({toPersianDigits(stats.leavePercentage)}٪)</span>
                </span>
              </div>
            </div>

            {/* Estimated work hours badge */}
            <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-indigo-700 dark:text-indigo-400 font-bold block truncate">
                  مجموع کارکرد ماه
                </span>
                <span className="text-sm font-black text-indigo-950 dark:text-indigo-200 font-mono">
                  {toPersianDigits(stats.totalHours)}{' '}
                  <span className="text-[10px] font-normal font-sans">ساعت</span>
                </span>
              </div>
            </div>
          </div>

          {/* Recharts Pie Chart Section */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-2">
            {/* Chart Canvas */}
            <div className="md:col-span-6 h-56 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomTooltip />} />
                  <Pie
                    data={activeChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={46}
                    outerRadius={78}
                    paddingAngle={3}
                    dataKey="value"
                    animationDuration={600}
                  >
                    {activeChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Legends & Detail list */}
            <div className="md:col-span-6 space-y-2">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                <span>دسته‌بندی ({toPersianDigits(daysInMonth)} روز کل ماه):</span>
                <span>تعداد / سهم</span>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {activeChartData.map((item, idx) => {
                  const percent = Math.round((item.value / daysInMonth) * 100);
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs border border-slate-100 dark:border-slate-800/80"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 shadow-2xs"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono">
                        <span className="font-black text-slate-900 dark:text-white">
                          {toPersianDigits(item.value)} روز
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                          {toPersianDigits(percent)}٪
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
