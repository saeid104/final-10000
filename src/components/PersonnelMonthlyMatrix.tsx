import React, { useState, useMemo } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Coffee,
  Users,
  Building2,
  Filter,
  Search,
  ArrowLeftRight,
  Clock,
  Printer,
  Sparkles,
  Info,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react';
import {
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
  GroupRosterConfig,
  GroupShiftKind,
} from '../types';
import {
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
  getDaysInJalaliMonth,
  toPersianDigits,
  getTodayJalali,
} from '../utils/jalali';
import { getGroupShiftForDate } from '../utils/rosterCalculator';
import { RosterOverrideModal } from './RosterOverrideModal';

interface PersonnelMonthlyMatrixProps {
  workshops: Workshop[];
  staffList: WorkshopStaffMember[];
  workshopOverrides: WorkshopDayOverride[];
  rosterConfig: GroupRosterConfig;
  currentYear: number;
  currentMonth: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToToday: () => void;
  onSaveOverride: (override: WorkshopDayOverride, linkedOverride?: WorkshopDayOverride) => void;
  onDeleteOverride: (overrideId: string, linkedOverrideId?: string) => void;
  onOpenIndividualReport: (staff: WorkshopStaffMember) => void;
}

export const PersonnelMonthlyMatrix: React.FC<PersonnelMonthlyMatrixProps> = ({
  workshops,
  staffList,
  workshopOverrides,
  rosterConfig,
  currentYear,
  currentMonth,
  onPrevMonth,
  onNextMonth,
  onGoToToday,
  onSaveOverride,
  onDeleteOverride,
  onOpenIndividualReport,
}) => {
  const today = getTodayJalali();
  const daysInMonth = getDaysInJalaliMonth(currentYear, currentMonth);

  // Filters
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Cell Click / Modal State
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState<boolean>(false);
  const [modalStaff, setModalStaff] = useState<WorkshopStaffMember | null>(null);
  const [modalDay, setModalDay] = useState<number>(today.day);
  const [modalExistingOverride, setModalExistingOverride] = useState<WorkshopDayOverride | undefined>(undefined);

  // Filtered Staff List
  const filteredStaff = useMemo(() => {
    return staffList.filter((staff) => {
      if (selectedWorkshopId !== 'all' && staff.workshopId !== selectedWorkshopId) return false;
      if (selectedGroupId !== 'all' && staff.groupId !== selectedGroupId) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = staff.name.toLowerCase().includes(q);
        const matchRole = staff.role.toLowerCase().includes(q);
        if (!matchName && !matchRole) return false;
      }
      return true;
    });
  }, [staffList, selectedWorkshopId, selectedGroupId, searchQuery]);

  // Handle cell click
  const handleCellClick = (staff: WorkshopStaffMember, day: number) => {
    // Find if an override already exists for this staff on this date
    const override = workshopOverrides.find(
      (o) =>
        o.staffId === staff.id &&
        Number(o.jalaliYear) === Number(currentYear) &&
        Number(o.jalaliMonth) === Number(currentMonth) &&
        Number(o.jalaliDay) === Number(day)
    );

    setModalStaff(staff);
    setModalDay(day);
    setModalExistingOverride(override);
    setIsOverrideModalOpen(true);
  };

  // Stats for the month
  const monthStats = useMemo(() => {
    const totalStaffCount = staffList.length;
    let totalOverridesCount = 0;
    let swapCount = 0;
    let leaveCount = 0;
    let otHours = 0;

    workshopOverrides.forEach((o) => {
      if (Number(o.jalaliYear) === Number(currentYear) && Number(o.jalaliMonth) === Number(currentMonth)) {
        totalOverridesCount++;
        if (o.type === 'swap') swapCount++;
        if (o.type === 'leave') leaveCount++;
        if (o.type === 'overtime') otHours += Number(o.overtimeHours || 0);
      }
    });

    return { totalStaffCount, totalOverridesCount, swapCount, leaveCount, otHours };
  }, [staffList, workshopOverrides, currentYear, currentMonth]);

  return (
    <div className="space-y-4">
      {/* 1. Header Toolbar & Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          {/* Month Navigator */}
          <div className="flex items-center gap-2">
            <button
              onClick={onPrevMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
              title="ماه قبل"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-850 px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-800">
              <Calendar className="w-5 h-5 text-purple-600" />
              <span className="font-black text-slate-900 dark:text-white text-base">
                {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
              </span>
            </div>

            <button
              onClick={onNextMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
              title="ماه بعد"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              onClick={onGoToToday}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              برو به امروز
            </button>
          </div>

          {/* Quick Statistics Badges */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-bold">
              <ArrowLeftRight className="w-4 h-4" />
              <span>جابه‌جایی نوبت‌ها: {toPersianDigits(monthStats.swapCount)}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold">
              <Coffee className="w-4 h-4" />
              <span>مرخصی‌ها: {toPersianDigits(monthStats.leaveCount)}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold">
              <Clock className="w-4 h-4" />
              <span>اضافه‌کار: {toPersianDigits(monthStats.otHours)} ساعت</span>
            </div>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          {/* Workshop Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">فیلتر بر اساس کارگاه:</label>
            <select
              value={selectedWorkshopId}
              onChange={(e) => setSelectedWorkshopId(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
            >
              <option value="all">🏢 تمام کارگاه‌ها ({workshops.length})</option>
              {workshops.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          {/* Group Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">فیلتر بر اساس گروه کاری:</label>
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
            >
              <option value="all">👥 تمام گروه‌های کاری</option>
              {rosterConfig.groups
                .filter(
                  (g) =>
                    selectedWorkshopId === 'all' ||
                    !g.workshopId ||
                    g.workshopId === selectedWorkshopId
                )
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    گروه {g.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Search Query */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">جستجوی نام یا سمت پرسنل:</label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="نام پرسنل یا سمت..."
                className="w-full p-2 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5" />
            </div>
          </div>
        </div>

        {/* Distinct Legend Bar */}
        <div className="flex items-center gap-3 flex-wrap pt-2 text-[11px] font-bold text-slate-600 dark:text-slate-400">
          <span className="text-slate-400">راهنمای رنگ‌ها:</span>
          <span className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
            <Sun className="w-3 h-3" /> روزکار عادی
          </span>
          <span className="flex items-center gap-1 bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-400 px-2 py-0.5 rounded-lg border border-sky-200 dark:border-sky-800">
            <Moon className="w-3 h-3" /> شب‌کار عادی
          </span>
          <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <Coffee className="w-3 h-3" /> استراحت (OFF)
          </span>
          <span className="flex items-center gap-1 bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 px-2.5 py-0.5 rounded-lg border border-purple-300 dark:border-purple-700 shadow-2xs font-black">
            <ArrowLeftRight className="w-3 h-3 text-purple-600" /> جابه‌جایی نوبت (هر دو طرف)
          </span>
          <span className="flex items-center gap-1 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 rounded-lg border border-amber-300 dark:border-amber-700 font-black">
            <Coffee className="w-3 h-3 text-amber-600" /> مرخصی (با/بدون جانشین)
          </span>
          <span className="flex items-center gap-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 rounded-lg border border-emerald-300 dark:border-emerald-700 font-black">
            <Clock className="w-3 h-3 text-emerald-600" /> اضافه‌کاری
          </span>
          <span className="text-slate-400 text-[10px] mr-auto flex items-center gap-1">
            <Info className="w-3 h-3" /> روی هر سلول کلیک کنید تا تغییر ثبت یا ویرایش شود.
          </span>
        </div>
      </div>

      {/* 2. Full Month Matrix Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                {/* Fixed Column: Personnel Info */}
                <th className="sticky right-0 z-20 bg-slate-100 dark:bg-slate-800 p-3 min-w-[190px] border-l border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-black">
                  پرسنل و نوبت‌کاری ({toPersianDigits(filteredStaff.length)} نفر)
                </th>

                {/* Days Columns */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const d = i + 1;
                  const targetDate = { year: currentYear, month: currentMonth, day: d };
                  const weekdayIndex = getWeekdayIndex(targetDate);
                  const isFriday = weekdayIndex === 6;
                  const isToday =
                    today.year === currentYear &&
                    today.month === currentMonth &&
                    today.day === d;

                  return (
                    <th
                      key={d}
                      className={`p-2 text-center min-w-[48px] max-w-[56px] border-l border-slate-200 dark:border-slate-700/60 ${
                        isToday
                          ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-sky-300 font-black'
                          : isFriday
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400'
                          : ''
                      }`}
                    >
                      <div className="font-black text-[13px]">{toPersianDigits(d)}</div>
                      <div className="text-[10px] font-bold opacity-75">
                        {WEEKDAY_NAMES_FA[weekdayIndex]?.slice(0, 1)}
                      </div>
                    </th>
                  );
                })}

                {/* Performance Summary Columns */}
                <th className="p-2 text-center min-w-[60px] bg-amber-50/50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 font-bold border-l border-slate-200 dark:border-slate-700">
                  روزکار
                </th>
                <th className="p-2 text-center min-w-[60px] bg-sky-50/50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 font-bold border-l border-slate-200 dark:border-slate-700">
                  شب‌کار
                </th>
                <th className="p-2 text-center min-w-[60px] bg-purple-50/50 dark:bg-purple-950/30 text-purple-800 dark:text-purple-300 font-bold border-l border-slate-200 dark:border-slate-700">
                  جابه‌جا
                </th>
                <th className="p-2 text-center min-w-[60px] bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold border-l border-slate-200 dark:border-slate-700">
                  اضافه‌کار
                </th>
                <th className="p-2 text-center min-w-[60px] bg-slate-100 dark:bg-slate-800 font-bold">
                  کارنامه
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td
                    colSpan={daysInMonth + 6}
                    className="p-8 text-center text-slate-500 font-bold"
                  >
                    هیچ پرسنلی با فیلترهای انتخابی یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((staff) => {
                  const workshop = workshops.find((w) => w.id === staff.workshopId);
                  const group = rosterConfig.groups.find((g) => g.id === staff.groupId);

                  // Performance counters for this staff in this month
                  let dayShiftsCount = 0;
                  let nightShiftsCount = 0;
                  let swapActionsCount = 0;
                  let overtimeHoursTotal = 0;

                  return (
                    <tr
                      key={staff.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition group"
                    >
                      {/* Sticky Staff Info */}
                      <td className="sticky right-0 z-10 bg-white dark:bg-slate-900 group-hover:bg-slate-50/95 dark:group-hover:bg-slate-850/95 p-2.5 border-l border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="truncate">
                            <div className="font-black text-slate-900 dark:text-white text-xs flex items-center gap-1.5 truncate">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: group?.color || '#3b82f6' }}
                              />
                              <span className="truncate">{staff.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {staff.role} • گروه {group?.name || 'سازمانی'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Daily Cells */}
                      {Array.from({ length: daysInMonth }).map((_, i) => {
                        const d = i + 1;
                        const targetDate = { year: currentYear, month: currentMonth, day: d };
                        const isFriday = getWeekdayIndex(targetDate) === 6;
                        const isToday =
                          today.year === currentYear &&
                          today.month === currentMonth &&
                          today.day === d;

                        // 1. Regular scheduled shift
                        const scheduledShift: GroupShiftKind = group
                          ? getGroupShiftForDate(rosterConfig, group, targetDate)
                          : 'OFF';

                        // 2. Check for override
                        const override = workshopOverrides.find(
                          (o) =>
                            o.staffId === staff.id &&
                            Number(o.jalaliYear) === Number(currentYear) &&
                            Number(o.jalaliMonth) === Number(currentMonth) &&
                            Number(o.jalaliDay) === Number(d)
                        );

                        // Calculate final effective shift
                        let effectiveShift = scheduledShift;
                        let cellContent = null;

                        if (override) {
                          if (override.type === 'swap') {
                            swapActionsCount++;
                            effectiveShift = override.swapShiftKind || 'OFF';

                            const isRequester = override.swapDirection === 'requester' || (!override.swapDirection && override.hasSubstitute);
                            const label = override.hasSubstitute
                              ? isRequester
                                ? `با ${override.swapWithStaffName || 'همکار'}`
                                : `جای ${override.swapWithStaffName || 'همکار'}`
                              : 'انفرادی';

                            cellContent = (
                              <div
                                className="w-full py-1 px-0.5 rounded-md bg-purple-100 text-purple-900 dark:bg-purple-950/80 dark:text-purple-200 border border-purple-300 dark:border-purple-700 text-[10px] font-black leading-tight text-center shadow-2xs"
                                title={`جابه‌جایی نوبت: ${override.notes || label}`}
                              >
                                <div className="flex items-center justify-center gap-0.5">
                                  <ArrowLeftRight className="w-2.5 h-2.5 text-purple-700 dark:text-purple-300" />
                                  <span className="truncate">{effectiveShift === 'DAY_12H' ? 'روز' : effectiveShift === 'NIGHT_12H' ? 'شب' : 'استراحت'}</span>
                                </div>
                                <div className="text-[8px] text-purple-700 dark:text-purple-300 truncate opacity-90">{label}</div>
                              </div>
                            );
                          } else if (override.type === 'leave') {
                            effectiveShift = 'OFF';
                            const leaveLabel =
                              override.leaveType === 'sick'
                                ? 'استعلاجی'
                                : override.leaveType === 'hourly'
                                ? `${toPersianDigits(override.hourlyLeaveHours || 0)}ساعتی`
                                : 'مرخصی';

                            cellContent = (
                              <div
                                className="w-full py-1 px-0.5 rounded-md bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-black leading-tight text-center"
                                title={`مرخصی: ${override.notes || leaveLabel}${override.substituteStaffName ? ` (جانشین: ${override.substituteStaffName})` : ''}`}
                              >
                                <div className="flex items-center justify-center gap-0.5">
                                  <Coffee className="w-2.5 h-2.5 text-amber-700" />
                                  <span className="truncate">{leaveLabel}</span>
                                </div>
                                {override.substituteStaffName && (
                                  <div className="text-[8px] text-amber-700 dark:text-amber-300 truncate">
                                    ج: {override.substituteStaffName}
                                  </div>
                                )}
                              </div>
                            );
                          } else if (override.type === 'overtime') {
                            overtimeHoursTotal += Number(override.overtimeHours || 0);
                            cellContent = (
                              <div
                                className="w-full py-1 px-0.5 rounded-md bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 text-[10px] font-black leading-tight text-center"
                                title={`اضافه‌کاری: ${override.overtimeHours} ساعت`}
                              >
                                <div className="flex items-center justify-center gap-0.5">
                                  <Clock className="w-2.5 h-2.5 text-emerald-700" />
                                  <span>{toPersianDigits(override.overtimeHours || 0)}س</span>
                                </div>
                                <div className="text-[8px] text-emerald-700 dark:text-emerald-300">اضافه</div>
                              </div>
                            );
                          }
                        }

                        if (!cellContent) {
                          if (effectiveShift === 'DAY_12H') {
                            dayShiftsCount++;
                            cellContent = (
                              <div className="w-full py-1 rounded-md bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 text-[11px] font-bold text-center flex items-center justify-center gap-0.5">
                                <Sun className="w-3 h-3 text-amber-600" />
                                <span>روز</span>
                              </div>
                            );
                          } else if (effectiveShift === 'NIGHT_12H') {
                            nightShiftsCount++;
                            cellContent = (
                              <div className="w-full py-1 rounded-md bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-400 text-[11px] font-bold text-center flex items-center justify-center gap-0.5">
                                <Moon className="w-3 h-3 text-sky-600" />
                                <span>شب</span>
                              </div>
                            );
                          } else {
                            cellContent = (
                              <div className="w-full py-1 rounded-md text-slate-400 text-[11px] font-normal text-center">
                                -
                              </div>
                            );
                          }
                        }

                        return (
                          <td
                            key={d}
                            onClick={() => handleCellClick(staff, d)}
                            className={`p-1 text-center border-l border-slate-200 dark:border-slate-700/50 cursor-pointer transition select-none hover:ring-2 hover:ring-purple-500/50 ${
                              isToday
                                ? 'bg-blue-50/50 dark:bg-blue-950/30'
                                : isFriday
                                ? 'bg-rose-50/30 dark:bg-rose-950/20'
                                : ''
                            }`}
                          >
                            {cellContent}
                          </td>
                        );
                      })}

                      {/* Performance Counters */}
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-amber-700 dark:text-amber-400 bg-amber-50/20 dark:bg-amber-950/10">
                        {toPersianDigits(dayShiftsCount)}
                      </td>
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-sky-700 dark:text-sky-400 bg-sky-50/20 dark:bg-sky-950/10">
                        {toPersianDigits(nightShiftsCount)}
                      </td>
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-purple-700 dark:text-purple-400 bg-purple-50/20 dark:bg-purple-950/10">
                        {toPersianDigits(swapActionsCount)}
                      </td>
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700 font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50/20 dark:bg-emerald-950/10">
                        {toPersianDigits(overtimeHoursTotal)}س
                      </td>

                      {/* Open Individual Report */}
                      <td className="p-2 text-center">
                        <button
                          onClick={() => onOpenIndividualReport(staff)}
                          className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950 text-slate-700 dark:text-slate-300 hover:text-purple-600 font-bold text-[11px] transition cursor-pointer"
                        >
                          مشاهده
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Override Modal */}
      <RosterOverrideModal
        isOpen={isOverrideModalOpen}
        onClose={() => setIsOverrideModalOpen(false)}
        staff={modalStaff}
        workshops={workshops}
        allStaff={staffList}
        rosterConfig={rosterConfig}
        year={currentYear}
        month={currentMonth}
        day={modalDay}
        existingOverride={modalExistingOverride}
        onSaveOverride={onSaveOverride}
        onDeleteOverride={onDeleteOverride}
      />
    </div>
  );
};
