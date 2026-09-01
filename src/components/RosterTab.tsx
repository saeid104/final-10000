import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  CheckCircle2,
  Clock,
  ArrowRightLeft,
  Sparkles,
  UserCheck,
  Palmtree,
  Plus,
  Trash2,
  FileSpreadsheet,
  Filter,
  Check,
  X,
  Layers,
  Factory,
  Edit2,
  Sliders,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import {
  GroupRosterConfig,
  GroupShiftKind,
  ShiftGroup,
  DetailedGroupOverride,
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
} from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  toPersianDigits,
} from '../utils/jalali';
import {
  getGroupShiftForDate,
  getShiftKindMeta,
  DEFAULT_ROSTER_CONFIG,
} from '../utils/rosterCalculator';
import { WorkshopsAndGroupsTab } from './WorkshopsAndGroupsTab';
import { OfficialMonthlyShiftReport } from './OfficialMonthlyShiftReport';

const STORAGE_WORKSHOPS_KEY = 'shiftyar_workshops_list';
const STORAGE_STAFF_KEY = 'shiftyar_workshop_staff_list';
const STORAGE_WORKSHOP_OVERRIDES_KEY = 'shiftyar_workshop_overrides_list';

const DEFAULT_WORKSHOPS: Workshop[] = [
  {
    id: 'ws-1',
    name: 'ایستگاه و کارگاه شماره ۱ (واحد فرآیند و تولید)',
    description: 'خطوط اصلی تولید و بهره‌برداری پیوسته',
    managerName: 'مهندس رضایی',
    color: '#2563eb',
  },
  {
    id: 'ws-2',
    name: 'ایستگاه و کارگاه شماره ۲ (تعمیرات و نگهداری مکانیک و برق)',
    description: 'تعمیرات دوره‌ای، مکانیک، ابزار دقیق و برقی',
    managerName: 'مهندس حسینی',
    color: '#059669',
  },
  {
    id: 'ws-10',
    name: 'ایستگاه شماره ۱۰ (انبار و تدارکات قطعات)',
    description: 'مدیریت موجودی، توزیع قطعات یدکی و لجستیک',
    managerName: 'مهندس اکبری',
    color: '#d97706',
  },
  {
    id: 'ws-3',
    name: 'ایستگاه شماره ۳ (کنترل کیفیت و آزمایشگاه)',
    description: 'پایش مستمر کیفیت، بازرسی و آزمایشگاه متالورژی',
    managerName: 'دکتر شادمان',
    color: '#7c3aed',
  },
];

const DEFAULT_STAFF: WorkshopStaffMember[] = [
  { id: 'st-1', workshopId: 'ws-1', name: 'بهرامی', role: 'سرشیفت', groupId: 'group-a', phone: '09131110001' },
  { id: 'st-2', workshopId: 'ws-1', name: 'سیامک', role: 'اپراتور', groupId: 'group-a', phone: '09131110002' },
  { id: 'st-3', workshopId: 'ws-1', name: 'چوپانی', role: 'سرشیفت', groupId: 'group-b', phone: '09131110003' },
  { id: 'st-4', workshopId: 'ws-1', name: 'دوستی', role: 'اپراتور', groupId: 'group-b', phone: '09131110004' },
  { id: 'st-5', workshopId: 'ws-1', name: 'ابراهیمی', role: 'سرشیفت', groupId: 'group-c', phone: '09131110005' },
  { id: 'st-6', workshopId: 'ws-1', name: 'شادمان', role: 'اپراتور', groupId: 'group-c', phone: '09131110006' },
  { id: 'st-7', workshopId: 'ws-1', name: 'فروزمند', role: 'سرشیفت', groupId: 'group-d', phone: '09131110007' },
  { id: 'st-8', workshopId: 'ws-1', name: 'جهانبانی', role: 'اپراتور', groupId: 'group-d', phone: '09131110008' },

  { id: 'st-9', workshopId: 'ws-2', name: 'فاضل', role: 'سرشیفت', groupId: 'group-a', phone: '09132220001' },
  { id: 'st-10', workshopId: 'ws-2', name: 'اسکندری', role: 'تکنسین برق', groupId: 'group-a', phone: '09132220002' },
  { id: 'st-11', workshopId: 'ws-2', name: 'شهسواری', role: 'سرشیفت', groupId: 'group-b', phone: '09132220003' },
  { id: 'st-12', workshopId: 'ws-2', name: 'دیلمی نژاد', role: 'تکنسین مکانیک', groupId: 'group-b', phone: '09132220004' },
  { id: 'st-13', workshopId: 'ws-2', name: 'حاجیان', role: 'سرشیفت', groupId: 'group-c', phone: '09132220005' },
  { id: 'st-14', workshopId: 'ws-2', name: 'تقوی', role: 'تکنسین مکانیک', groupId: 'group-c', phone: '09132220006' },
  { id: 'st-15', workshopId: 'ws-2', name: 'موسوی', role: 'سرشیفت', groupId: 'group-d', phone: '09132220007' },
  { id: 'st-16', workshopId: 'ws-2', name: 'صفاری', role: 'تکنسین برق', groupId: 'group-d', phone: '09132220008' },
];

interface RosterTabProps {
  config: GroupRosterConfig;
  onUpdateConfig: (newConfig: GroupRosterConfig) => void;
  myGroupId?: string;
  onSetMyGroupId?: (groupId: string) => void;
  profiles?: any[];
  dayOverrides?: any[];
  onSaveOverride?: (override: any) => void;
  onDeleteOverride?: (id: string) => void;
  onImportShiftsToPersonal?: (groupId: string) => void;
}

export const RosterTab: React.FC<RosterTabProps> = ({
  config,
  onUpdateConfig,
  myGroupId = 'group-a',
  onSetMyGroupId,
  profiles = [],
  dayOverrides = [],
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);

  // Active view: 'workshops_groups' (Hierarchical management) vs 'matrix' (31-day Matrix Table)
  const [subView, setSubView] = useState<'workshops_groups' | 'matrix'>('workshops_groups');

  // Matrix Filter: 'all' or specific workshop ID
  const [selectedWorkshopFilter, setSelectedWorkshopFilter] = useState<string>('all');

  // Official Report Modal
  const [isOfficialReportOpen, setIsOfficialReportOpen] = useState(false);
  const [reportTargetWorkshopId, setReportTargetWorkshopId] = useState<string | undefined>(undefined);

  // State: Workshops
  const [workshops, setWorkshops] = useState<Workshop[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WORKSHOPS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_WORKSHOPS;
    } catch {
      return DEFAULT_WORKSHOPS;
    }
  });

  // State: Staff members
  const [staffList, setStaffList] = useState<WorkshopStaffMember[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_STAFF_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_STAFF;
    } catch {
      return DEFAULT_STAFF;
    }
  });

  // State: Individual Overrides (Leaves / Swaps)
  const [workshopOverrides, setWorkshopOverrides] = useState<WorkshopDayOverride[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WORKSHOP_OVERRIDES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_WORKSHOPS_KEY, JSON.stringify(workshops));
  }, [workshops]);

  useEffect(() => {
    localStorage.setItem(STORAGE_STAFF_KEY, JSON.stringify(staffList));
  }, [staffList]);

  useEffect(() => {
    localStorage.setItem(STORAGE_WORKSHOP_OVERRIDES_KEY, JSON.stringify(workshopOverrides));
  }, [workshopOverrides]);

  // Workshop CRUD
  const handleSaveWorkshop = (ws: Workshop) => {
    setWorkshops((prev) => {
      const idx = prev.findIndex((w) => w.id === ws.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = ws;
        return next;
      }
      return [...prev, ws];
    });
  };

  const handleDeleteWorkshop = (wsId: string) => {
    setWorkshops((prev) => prev.filter((w) => w.id !== wsId));
    setStaffList((prev) => prev.filter((s) => s.workshopId !== wsId));
    setWorkshopOverrides((prev) => prev.filter((o) => o.workshopId !== wsId));
  };

  // Staff CRUD
  const handleSaveStaff = (staff: WorkshopStaffMember) => {
    setStaffList((prev) => {
      const idx = prev.findIndex((s) => s.id === staff.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = staff;
        return next;
      }
      return [...prev, staff];
    });
  };

  const handleDeleteStaff = (staffId: string) => {
    setStaffList((prev) => prev.filter((s) => s.id !== staffId));
    setWorkshopOverrides((prev) => prev.filter((o) => o.staffId !== staffId));
  };

  // Individual Swap / Leave CRUD
  const handleSaveOverride = (override: WorkshopDayOverride) => {
    setWorkshopOverrides((prev) => {
      // Clean previous override for the exact same staff member on this date if exists
      const filtered = prev.filter(
        (o) =>
          !(
            o.staffId === override.staffId &&
            Number(o.jalaliYear) === Number(override.jalaliYear) &&
            Number(o.jalaliMonth) === Number(override.jalaliMonth) &&
            Number(o.jalaliDay) === Number(override.jalaliDay)
          )
      );
      return [...filtered, override];
    });
  };

  const handleDeleteOverride = (overrideId: string) => {
    setWorkshopOverrides((prev) => prev.filter((o) => o.id !== overrideId));
  };

  // Month navigation for matrix
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentYear((y) => y - 1);
      setCurrentMonth(12);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentYear((y) => y + 1);
      setCurrentMonth(1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const daysInMonth = getDaysInJalaliMonth(currentYear, currentMonth);

  // Compute who is working on a specific day in a specific workshop and group
  // Takes group pattern + individual leaves/swaps into account!
  const getWorkingStaffForCell = (workshopId: string, group: ShiftGroup, day: number) => {
    const targetDate = { year: currentYear, month: currentMonth, day };
    const shiftKind = getGroupShiftForDate(config, group, targetDate);

    // Group members in this workshop
    const members = staffList.filter((s) => s.workshopId === workshopId && s.groupId === group.id);

    if (shiftKind === 'OFF') {
      return {
        shiftKind: 'OFF' as GroupShiftKind,
        activeMembers: [] as string[],
        statusText: 'استراحت (آف)',
      };
    }

    // Process overrides for these members on this day
    const activeStaffNames: string[] = [];

    members.forEach((member) => {
      const override = workshopOverrides.find(
        (o) =>
          o.staffId === member.id &&
          Number(o.jalaliYear) === Number(currentYear) &&
          Number(o.jalaliMonth) === Number(currentMonth) &&
          Number(o.jalaliDay) === Number(day)
      );

      if (override) {
        if (override.type === 'leave') {
          if (override.swapWithStaffName) {
            activeStaffNames.push(`${override.swapWithStaffName} (جانشین ${member.name})`);
          } else {
            activeStaffNames.push(`(مرخصی: ${member.name})`);
          }
        } else if (override.type === 'swap') {
          // Member swapped: replacement name comes to work
          activeStaffNames.push(`${override.swapWithStaffName || 'جانشین'} (بجای ${member.name})`);
        } else if (override.type === 'overtime') {
          activeStaffNames.push(`${member.name} (اضافه‌کار)`);
        } else {
          activeStaffNames.push(member.name);
        }
      } else {
        activeStaffNames.push(member.name);
      }
    });

    return {
      shiftKind,
      activeMembers: activeStaffNames,
      statusText: shiftKind === 'DAY_12H' ? '☀️ روزکار' : '🌙 شب‌کار',
    };
  };

  // Filtered workshops for Matrix View
  const displayedWorkshopsInMatrix =
    selectedWorkshopFilter === 'all'
      ? workshops
      : workshops.filter((w) => w.id === selectedWorkshopFilter);

  return (
    <div className="space-y-4 text-right">
      {/* Top Sub-Tab Navigation Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-1.5 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-1.5">
        <button
          onClick={() => setSubView('workshops_groups')}
          className={`flex-1 py-2.5 px-3 rounded-2xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
            subView === 'workshops_groups'
              ? 'bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>کارگاه‌ها و گروه‌ها (آبشاری)</span>
        </button>

        <button
          onClick={() => setSubView('matrix')}
          className={`flex-1 py-2.5 px-3 rounded-2xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
            subView === 'matrix'
              ? 'bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>تقویم ماتریسی ۳۱ روزه</span>
        </button>
      </div>

      {/* VIEW 1: Cascading Workshops & Groups Hub */}
      {subView === 'workshops_groups' && (
        <WorkshopsAndGroupsTab
          workshops={workshops}
          staffList={staffList}
          workshopOverrides={workshopOverrides}
          rosterConfig={config}
          onSaveWorkshop={handleSaveWorkshop}
          onDeleteWorkshop={handleDeleteWorkshop}
          onSaveStaff={handleSaveStaff}
          onDeleteStaff={handleDeleteStaff}
          onSaveOverride={handleSaveOverride}
          onDeleteOverride={handleDeleteOverride}
          onUpdateRosterConfig={onUpdateConfig}
          onOpenOfficialReport={(wsId) => {
            setReportTargetWorkshopId(wsId);
            setIsOfficialReportOpen(true);
          }}
        />
      )}

      {/* VIEW 2: 31-Day Matrix Calendar Table */}
      {subView === 'matrix' && (
        <div className="space-y-4">
          {/* Matrix Controls & Workshop Filter */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-500">فیلتر کارگاه:</span>
              <select
                value={selectedWorkshopFilter}
                onChange={(e) => setSelectedWorkshopFilter(e.target.value)}
                className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <option value="all">🏢 تمام کارگاه‌ها ({toPersianDigits(workshops.length)} کارگاه)</option>
                {workshops.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    کارگاه: {ws.name}
                  </option>
                ))}
              </select>

              {/* Month Navigation */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
                <button
                  onClick={handleNextMonth}
                  className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-black px-2">
                  {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                </span>
                <button
                  onClick={handlePrevMonth}
                  className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => {
                  setReportTargetWorkshopId(selectedWorkshopFilter === 'all' ? undefined : selectedWorkshopFilter);
                  setIsOfficialReportOpen(true);
                }}
                className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>گزارش رسمی A4</span>
              </button>
            </div>
          </div>

          {/* Render Matrix Tables for Displayed Workshops */}
          <div className="space-y-4">
            {displayedWorkshopsInMatrix.map((ws) => {
              const wsStaff = staffList.filter((s) => s.workshopId === ws.id);

              return (
                <div
                  key={ws.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
                >
                  {/* Workshop Header */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: ws.color || '#2563eb' }}
                      />
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {ws.name}
                      </h3>
                    </div>
                    <span className="text-xs text-slate-400">
                      {toPersianDigits(wsStaff.length)} نفر پرسنل
                    </span>
                  </div>

                  {/* 31-day table for this workshop */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-black">
                          <th className="p-2.5 text-center w-16">تاریخ</th>
                          <th className="p-2.5 text-center w-20">روز هفته</th>
                          {config.groups.map((g) => (
                            <th key={g.id} className="p-2.5 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: g.color || '#3b82f6' }}
                                />
                                <span>{g.name}</span>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {Array.from({ length: daysInMonth }).map((_, idx) => {
                          const day = idx + 1;
                          const weekday =
                            WEEKDAY_NAMES_FA[
                              getWeekdayIndex({
                                year: currentYear,
                                month: currentMonth,
                                day,
                              })
                            ];
                          const isFriday = weekday === 'جمعه';
                          const isToday =
                            today.year === currentYear &&
                            today.month === currentMonth &&
                            today.day === day;

                          return (
                            <tr
                              key={day}
                              className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                                isFriday ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''
                              } ${isToday ? 'bg-blue-50/60 dark:bg-blue-950/30' : ''}`}
                            >
                              <td className="p-2 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                                {toPersianDigits(day)}
                              </td>
                              <td className={`p-2 text-center text-[11px] font-bold ${isFriday ? 'text-rose-600' : 'text-slate-500'}`}>
                                {weekday}
                              </td>

                              {/* Groups output for this day */}
                              {config.groups.map((grp) => {
                                const res = getWorkingStaffForCell(ws.id, grp, day);
                                const meta = getShiftKindMeta(res.shiftKind);

                                return (
                                  <td key={grp.id} className="p-2 align-top text-center">
                                    <div className="space-y-1">
                                      <span
                                        className="inline-block text-[10px] px-2 py-0.5 rounded-md font-black shadow-2xs"
                                        style={{ backgroundColor: meta.bgColor, color: meta.textColor }}
                                      >
                                        {res.statusText}
                                      </span>

                                      {/* Working staff names list */}
                                      {res.activeMembers.length > 0 && (
                                        <div className="text-[10px] text-slate-600 dark:text-slate-300 font-bold space-y-0.5">
                                          {res.activeMembers.map((name, mIdx) => (
                                            <div key={mIdx} className="truncate">
                                              {name}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Official Monthly Shift Report Modal */}
      {isOfficialReportOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in">
          <div className="max-w-5xl mx-auto my-4">
            <OfficialMonthlyShiftReport
              rosterConfig={config}
              initialYear={currentYear}
              initialMonth={currentMonth}
              onClose={() => setIsOfficialReportOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
