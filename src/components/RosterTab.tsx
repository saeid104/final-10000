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
  Printer,
  Download,
  Copy,
  CalendarDays,
  Shield,
  HelpCircle,
  Search,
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
  formatJalaliReadable,
} from '../utils/jalali';
import {
  getGroupShiftForDate,
  getShiftKindMeta,
  DEFAULT_ROSTER_CONFIG,
  getAllShiftPatterns,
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

const DEFAULT_STAFF: WorkshopStaffMember[] = [
  { id: 'st-1', workshopId: 'ws-1', name: 'قاسمی', role: 'سرشیفت', groupId: 'group-a', phone: '09131110001' },
  { id: 'st-2', workshopId: 'ws-1', name: 'محمدی', role: 'اپراتور ارشد', groupId: 'group-a', phone: '09131110002' },
  { id: 'st-3', workshopId: 'ws-1', name: 'نادری', role: 'سرشیفت', groupId: 'group-b', phone: '09131110003' },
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

  // Active view: 'matrix' (Master 31-day Matrix) vs 'workshops_groups' (Workshops & Staff) vs 'report' (Comprehensive Report & Stats)
  const [subView, setSubView] = useState<'matrix' | 'workshops_groups' | 'report'>('matrix');

  // Matrix Filter: 'all' or specific workshop ID
  const [selectedWorkshopFilter, setSelectedWorkshopFilter] = useState<string>('all');

  // Selected Day for Daily Master Inspector
  const [selectedInspectorDay, setSelectedInspectorDay] = useState<number>(today.day);

  // Copy schedule notification
  const [copiedScheduleMessage, setCopiedScheduleMessage] = useState(false);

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

  // Keep inspector day within month bounds
  useEffect(() => {
    if (selectedInspectorDay > daysInMonth) {
      setSelectedInspectorDay(daysInMonth);
    }
  }, [daysInMonth, selectedInspectorDay]);

  // Compute who is working on a specific day in a specific workshop and group
  // Takes workshop defaultPatternId + group pattern + individual leaves/swaps into account!
  const getWorkingStaffForCell = (workshop: Workshop, group: ShiftGroup, day: number) => {
    const targetDate = { year: currentYear, month: currentMonth, day };

    // Resolve effective group pattern (Workshop-level pattern override if group has no custom pattern)
    let effectiveGroup: ShiftGroup = { ...group };
    if (workshop.defaultPatternId && !group.patternId) {
      effectiveGroup.patternId = workshop.defaultPatternId;
    }

    const shiftKind = getGroupShiftForDate(config, effectiveGroup, targetDate);

    // Group members in this workshop
    const members = staffList.filter((s) => s.workshopId === workshop.id && s.groupId === group.id);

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

    let statusText = 'فعال';
    if (shiftKind === 'DAY_12H') statusText = '☀️ روزکار';
    else if (shiftKind === 'NIGHT_12H') statusText = '🌙 شب‌کار';
    else if (shiftKind === 'EVENING_8H') statusText = '🌆 عصرکار';
    else if (shiftKind === 'SHIFT_24H') statusText = '🚒 ۲۴ ساعته';

    return {
      shiftKind,
      activeMembers: activeStaffNames,
      statusText,
    };
  };

  // Filtered workshops for Matrix View
  const displayedWorkshopsInMatrix =
    selectedWorkshopFilter === 'all'
      ? workshops
      : workshops.filter((w) => w.id === selectedWorkshopFilter);

  // Inspector Date Object
  const inspectorDateObj = {
    year: currentYear,
    month: currentMonth,
    day: selectedInspectorDay,
  };
  const inspectorWeekday = WEEKDAY_NAMES_FA[getWeekdayIndex(inspectorDateObj)];

  // Export to CSV with UTF-8 BOM
  const handleExportCsv = (wsFilterId?: string) => {
    const wsToExport = wsFilterId && wsFilterId !== 'all'
      ? workshops.filter((w) => w.id === wsFilterId)
      : workshops;

    let csvContent = '\uFEFF'; // UTF-8 BOM for Persian in Excel
    const headers = ['تاریخ شمسی', 'روز هفته'];
    wsToExport.forEach((ws) => {
      config.groups.forEach((grp) => {
        headers.push(`[${ws.name}] - ${grp.name}`);
      });
    });
    csvContent += headers.map((h) => `"${h}"`).join(',') + '\n';

    for (let day = 1; day <= daysInMonth; day++) {
      const wDayIdx = getWeekdayIndex({ year: currentYear, month: currentMonth, day });
      const row = [
        `${currentYear}/${String(currentMonth).padStart(2, '0')}/${String(day).padStart(2, '0')}`,
        WEEKDAY_NAMES_FA[wDayIdx],
      ];
      wsToExport.forEach((ws) => {
        config.groups.forEach((grp) => {
          const res = getWorkingStaffForCell(ws, grp, day);
          const staffNames = res.activeMembers.length > 0 ? ` (${res.activeMembers.join('، ')})` : '';
          row.push(`"${res.statusText}${staffNames}"`);
        });
      });
      csvContent += row.join(',') + '\n';
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `تقویم-نوبت‌کاری-کارگاه‌ها-${currentYear}-${currentMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Copy Day Duty Summary
  const handleCopyDaySchedule = () => {
    let text = `📋 برنامه نوبت‌کاری مجتمع و کارگاه‌ها\n`;
    text += `📅 تاریخ: ${inspectorWeekday} ${toPersianDigits(selectedInspectorDay)} ${MONTH_NAMES_FA[currentMonth - 1]} ${toPersianDigits(currentYear)}\n`;
    text += `------------------------------------\n`;

    workshops.forEach((ws) => {
      text += `🏢 ${ws.name}:\n`;
      config.groups.forEach((grp) => {
        const res = getWorkingStaffForCell(ws, grp, selectedInspectorDay);
        text += `  • ${grp.name}: ${res.statusText}`;
        if (res.activeMembers.length > 0) {
          text += ` | پرسنل: ${res.activeMembers.join('، ')}`;
        }
        text += `\n`;
      });
      text += `\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedScheduleMessage(true);
    setTimeout(() => setCopiedScheduleMessage(false), 2500);
  };

  // Statistics calculation for Comprehensive Report Tab
  const monthlyStats = useMemo(() => {
    const stats: Record<string, Record<string, { day: number; night: number; off: number; hours: number }>> = {};

    workshops.forEach((ws) => {
      stats[ws.id] = {};
      config.groups.forEach((grp) => {
        let dayCount = 0;
        let nightCount = 0;
        let offCount = 0;
        let totalHours = 0;

        for (let d = 1; d <= daysInMonth; d++) {
          const res = getWorkingStaffForCell(ws, grp, d);
          if (res.shiftKind === 'DAY_12H') {
            dayCount++;
            totalHours += 12;
          } else if (res.shiftKind === 'NIGHT_12H') {
            nightCount++;
            totalHours += 12;
          } else if (res.shiftKind === 'SHIFT_24H') {
            dayCount++;
            totalHours += 24;
          } else if (res.shiftKind === 'EVENING_8H') {
            dayCount++;
            totalHours += 8;
          } else {
            offCount++;
          }
        }

        stats[ws.id][grp.id] = {
          day: dayCount,
          night: nightCount,
          off: offCount,
          hours: totalHours,
        };
      });
    });

    return stats;
  }, [workshops, config, currentYear, currentMonth, daysInMonth, staffList, workshopOverrides]);

  return (
    <div className="space-y-4 text-right">
      {/* Top Navigation Sub-Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-1.5 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-1.5">
        <button
          onClick={() => setSubView('matrix')}
          className={`flex-1 py-2.5 px-3 rounded-2xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
            subView === 'matrix'
              ? 'bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>تقویم جامع ماهانه کارگاه‌ها</span>
        </button>

        <button
          onClick={() => setSubView('workshops_groups')}
          className={`flex-1 py-2.5 px-3 rounded-2xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
            subView === 'workshops_groups'
              ? 'bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>مدیریت کارگاه‌ها و پرسنل</span>
        </button>

        <button
          onClick={() => setSubView('report')}
          className={`flex-1 py-2.5 px-3 rounded-2xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
            subView === 'report'
              ? 'bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>گزارش جامع و تحلیل کارکرد</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* VIEW 1: Master 31-Day Matrix Calendar with Live Daily Duty Inspector     */}
      {/* ========================================================================= */}
      {subView === 'matrix' && (
        <div className="space-y-4">
          {/* DAILY MASTER INSPECTOR: Real-time Multi-Workshop Duty Overview on Target Date */}
          <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white rounded-3xl p-5 border border-blue-800/40 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-blue-600/30 border border-blue-400/30 text-sky-300">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-sky-400 bg-sky-950/80 px-2 py-0.5 rounded-md border border-sky-800/60">
                      استعلام بلادرنگ وضعیت شیفت مجتمع
                    </span>
                    {selectedInspectorDay === today.day && currentMonth === today.month && currentYear === today.year && (
                      <span className="text-[10px] bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-full font-black animate-pulse">
                        امروز
                      </span>
                    )}
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-white mt-0.5">
                    برنامه شیفت کل کارگاه‌ها در {inspectorWeekday} {toPersianDigits(selectedInspectorDay)} {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                  </h2>
                </div>
              </div>

              {/* Inspector Controls */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={() => setSelectedInspectorDay((d) => Math.max(1, d - 1))}
                  disabled={selectedInspectorDay <= 1}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 transition cursor-pointer text-xs font-bold flex items-center gap-1"
                  title="روز قبل"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span className="hidden sm:inline">روز قبل</span>
                </button>

                <button
                  onClick={() => {
                    setCurrentYear(today.year);
                    setCurrentMonth(today.month);
                    setSelectedInspectorDay(today.day);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white transition text-xs font-black shadow-xs cursor-pointer"
                >
                  برو به امروز
                </button>

                <button
                  onClick={() => setSelectedInspectorDay((d) => Math.min(daysInMonth, d + 1))}
                  disabled={selectedInspectorDay >= daysInMonth}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 transition cursor-pointer text-xs font-bold flex items-center gap-1"
                  title="روز بعد"
                >
                  <span className="hidden sm:inline">روز بعد</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  onClick={handleCopyDaySchedule}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-sky-200 transition cursor-pointer"
                  title="کپی برنامه شیفت این روز برای پیام‌رسان‌ها (ایتا، بله، واتساپ)"
                >
                  {copiedScheduleMessage ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Quick Interactive Day Strip (Horizontal Slider of Days) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-bold text-sky-300">انتخاب سریع روز از ماه {MONTH_NAMES_FA[currentMonth - 1]}:</span>
                <span className="text-[10px] text-slate-400">با کلیک روی هر عدد، برنامه کارگاه‌ها فوراً بروزرسانی می‌شود</span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-2 scrollbar-thin">
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const d = idx + 1;
                  const isSelected = d === selectedInspectorDay;
                  const isToday = d === today.day && currentMonth === today.month && currentYear === today.year;
                  const wIdx = getWeekdayIndex({ year: currentYear, month: currentMonth, day: d });
                  const isFri = wIdx === 6;

                  return (
                    <button
                      key={d}
                      onClick={() => setSelectedInspectorDay(d)}
                      className={`shrink-0 w-8 h-10 rounded-xl flex flex-col items-center justify-center transition cursor-pointer font-bold ${
                        isSelected
                          ? 'bg-sky-400 text-slate-950 ring-2 ring-sky-300 shadow-md'
                          : isToday
                          ? 'bg-blue-600 text-white'
                          : isFri
                          ? 'bg-rose-900/40 text-rose-300 hover:bg-rose-900/60'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      <span className="text-[9px] opacity-80">{WEEKDAY_SHORT_FA[wIdx]}</span>
                      <span className="text-xs font-mono font-black">{toPersianDigits(d)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multi-Workshop Duty Grid for this specific day */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {workshops.map((ws) => {
                return (
                  <div
                    key={ws.id}
                    className="bg-white/5 dark:bg-slate-800/60 rounded-2xl p-3.5 border border-white/10 hover:border-sky-400/40 transition flex flex-col justify-between space-y-3"
                  >
                    <div>
                      {/* Workshop Header */}
                      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0 shadow-xs"
                            style={{ backgroundColor: ws.color || '#3b82f6' }}
                          />
                          <span className="text-xs font-black text-white truncate" title={ws.name}>
                            {ws.name}
                          </span>
                        </div>
                        {ws.managerName && (
                          <span className="text-[10px] text-slate-300 bg-white/10 px-1.5 py-0.5 rounded-md shrink-0">
                            {ws.managerName}
                          </span>
                        )}
                      </div>

                      {/* Groups Status on this Day */}
                      <div className="mt-2.5 space-y-2">
                        {config.groups.map((grp) => {
                          const res = getWorkingStaffForCell(ws, grp, selectedInspectorDay);
                          const meta = getShiftKindMeta(res.shiftKind);

                          return (
                            <div
                              key={grp.id}
                              className="bg-black/20 rounded-xl p-2 flex flex-col gap-1 border border-white/5"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: grp.color || '#3b82f6' }}
                                  />
                                  <span className="text-[11px] font-bold text-slate-200">
                                    {grp.name}:
                                  </span>
                                </div>
                                <span
                                  className="text-[10px] px-2 py-0.5 rounded-md font-black shadow-xs"
                                  style={{ backgroundColor: meta.bgColor, color: meta.textColor }}
                                >
                                  {res.statusText}
                                </span>
                              </div>

                              {/* On-Duty Personnel Names */}
                              {res.activeMembers.length > 0 ? (
                                <div className="text-[10px] text-sky-200 pr-3.5 space-y-0.5 font-bold">
                                  {res.activeMembers.map((name, nIdx) => (
                                    <div key={nIdx} className="truncate">
                                      • {name}
                                    </div>
                                  ))}
                                </div>
                              ) : res.shiftKind !== 'OFF' ? (
                                <span className="text-[9px] text-slate-400 pr-3.5 italic">بدون پرسنل تخصیص‌یافته</span>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Matrix Calendar Controls & Workshop Filter */}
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
                  title="ماه بعد"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-black px-2">
                  {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
                </span>
                <button
                  onClick={handlePrevMonth}
                  className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                  title="ماه قبل"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => handleExportCsv(selectedWorkshopFilter)}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
                title="دانلود فایل اکسل برنامه نوبت‌کاری این ماه"
              >
                <Download className="w-4 h-4" />
                <span>خروجی اکسل (CSV)</span>
              </button>

              <button
                onClick={() => {
                  setReportTargetWorkshopId(selectedWorkshopFilter === 'all' ? undefined : selectedWorkshopFilter);
                  setIsOfficialReportOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>چاپ فرم رسمی A4</span>
              </button>
            </div>
          </div>

          {/* Render Full 31-Day Matrix Tables for Displayed Workshops */}
          <div className="space-y-4">
            {displayedWorkshopsInMatrix.map((ws) => {
              const wsStaff = staffList.filter((s) => s.workshopId === ws.id);

              return (
                <div
                  key={ws.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
                >
                  {/* Workshop Table Header */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-3.5 h-3.5 rounded-full shadow-xs"
                        style={{ backgroundColor: ws.color || '#2563eb' }}
                      />
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {ws.name}
                      </h3>
                      {ws.managerName && (
                        <span className="text-[11px] bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full font-bold">
                          سرپرست: {ws.managerName}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span>{toPersianDigits(wsStaff.length)} نفر پرسنل</span>
                      <button
                        onClick={() => {
                          setReportTargetWorkshopId(ws.id);
                          setIsOfficialReportOpen(true);
                        }}
                        className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>فرم چاپی این کارگاه</span>
                      </button>
                    </div>
                  </div>

                  {/* 31-day Matrix Table */}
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
                                  className="w-2.5 h-2.5 rounded-full shadow-xs"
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
                          const isSelectedInInspector = day === selectedInspectorDay;

                          return (
                            <tr
                              key={day}
                              onClick={() => setSelectedInspectorDay(day)}
                              className={`transition-colors cursor-pointer ${
                                isSelectedInInspector
                                  ? 'bg-sky-100/70 dark:bg-sky-950/40 ring-1 ring-sky-400'
                                  : isFriday
                                  ? 'bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-100/50'
                                  : isToday
                                  ? 'bg-blue-50/60 dark:bg-blue-950/30 hover:bg-blue-100/60'
                                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                              }`}
                              title="کلیک برای مشاهده جزئیات این تاریخ در استعلام‌گر بالای صفحه"
                            >
                              <td className="p-2 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                                <span className={`px-2 py-0.5 rounded-md ${isSelectedInInspector ? 'bg-sky-600 text-white' : ''}`}>
                                  {toPersianDigits(day)}
                                </span>
                              </td>
                              <td className={`p-2 text-center text-[11px] font-bold ${isFriday ? 'text-rose-600' : 'text-slate-500'}`}>
                                {weekday}
                              </td>

                              {/* Groups output for this day */}
                              {config.groups.map((grp) => {
                                const res = getWorkingStaffForCell(ws, grp, day);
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

      {/* ========================================================================= */}
      {/* VIEW 2: Hierarchical Workshops, Groups & Staff Management Hub             */}
      {/* ========================================================================= */}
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

      {/* ========================================================================= */}
      {/* VIEW 3: Comprehensive Monthly Plant Report & Performance Analytics        */}
      {/* ========================================================================= */}
      {subView === 'report' && (
        <div className="space-y-4">
          {/* Report Top Actions Header */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  گزارش تحلیلی و تراز نوبت‌کاری مجتمع ({MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)})
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                محاسبه ساعات موظف، تعداد نوبت‌های روزکار، شب‌کار و ایام استراحت هر کارگاه و گروه کاری
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => handleExportCsv()}
                className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>دانلود فایل اکسل</span>
              </button>

              <button
                onClick={() => {
                  setReportTargetWorkshopId(undefined);
                  setIsOfficialReportOpen(true);
                }}
                className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>پیش‌نمایش چاپ A4 رسمی</span>
              </button>
            </div>
          </div>

          {/* Detailed Statistics Cards by Workshop */}
          <div className="space-y-4">
            {workshops.map((ws) => {
              const wsStaff = staffList.filter((s) => s.workshopId === ws.id);
              const wsStats = monthlyStats[ws.id] || {};

              return (
                <div
                  key={ws.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: ws.color || '#2563eb' }}
                      />
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">
                        {ws.name}
                      </h4>
                      {ws.managerName && (
                        <span className="text-[11px] text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md font-bold">
                          مدیر: {ws.managerName}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-slate-500">
                      {toPersianDigits(wsStaff.length)} نفر پرسنل
                    </span>
                  </div>

                  {/* Groups Table of stats */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                          <th className="p-3 text-right">گروه کاری</th>
                          <th className="p-3 text-center">تعداد روزکار ☀️</th>
                          <th className="p-3 text-center">تعداد شب‌کار 🌙</th>
                          <th className="p-3 text-center">ایام استراحت 🌴</th>
                          <th className="p-3 text-center">ساعات موظف کاری ⏱️</th>
                          <th className="p-3 text-center">تعداد پرسنل</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {config.groups.map((grp) => {
                          const grpStat = wsStats[grp.id] || { day: 0, night: 0, off: 0, hours: 0 };
                          const grpStaffCount = wsStaff.filter((s) => s.groupId === grp.id).length;

                          return (
                            <tr key={grp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                              <td className="p-3 font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: grp.color || '#3b82f6' }}
                                />
                                <span>{grp.name}</span>
                              </td>
                              <td className="p-3 text-center font-bold text-amber-600 dark:text-amber-400 font-mono">
                                {toPersianDigits(grpStat.day)} شیفت
                              </td>
                              <td className="p-3 text-center font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                                {toPersianDigits(grpStat.night)} شیفت
                              </td>
                              <td className="p-3 text-center font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                                {toPersianDigits(grpStat.off)} روز
                              </td>
                              <td className="p-3 text-center font-black text-slate-900 dark:text-white font-mono">
                                {toPersianDigits(grpStat.hours)} ساعت
                              </td>
                              <td className="p-3 text-center font-bold text-slate-500 font-mono">
                                {toPersianDigits(grpStaffCount)} نفر
                              </td>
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
