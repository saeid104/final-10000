import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Clock,
  Check,
  Printer,
  Download,
  Copy,
  CalendarDays,
  Sparkles,
  Factory,
  Wrench,
  Package,
  FlaskConical,
  Users,
  FileSpreadsheet,
} from 'lucide-react';
import {
  GroupRosterConfig,
  GroupShiftKind,
  ShiftGroup,
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
} from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  toPersianDigits,
} from '../utils/jalali';
import {
  getGroupShiftForDate,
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
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);

  // Clean 2-tab view: 'calendar' vs 'settings'
  const [activeTab, setActiveTab] = useState<'calendar' | 'settings'>('calendar');

  // Workshop Filter: 'all' or specific workshop ID
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>('all');

  // Selected Day for Daily Inspector
  const [selectedDay, setSelectedDay] = useState<number>(today.day);

  // Copy status message toast
  const [copiedToast, setCopiedToast] = useState(false);

  // Official Report Modal State
  const [isOfficialReportOpen, setIsOfficialReportOpen] = useState(false);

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

  // State: Individual Overrides
  const [workshopOverrides, setWorkshopOverrides] = useState<WorkshopDayOverride[]>(() => {
    try {
      const saved =
        localStorage.getItem('shiftyar_workshop_overrides_v2') ||
        localStorage.getItem(STORAGE_WORKSHOP_OVERRIDES_KEY);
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
    localStorage.setItem('shiftyar_workshop_overrides_v2', JSON.stringify(workshopOverrides));
    localStorage.setItem(STORAGE_WORKSHOP_OVERRIDES_KEY, JSON.stringify(workshopOverrides));
  }, [workshopOverrides]);

  const daysInMonth = getDaysInJalaliMonth(currentYear, currentMonth);

  // Workshop CRUD Handlers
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
    if (selectedWorkshopId === wsId) setSelectedWorkshopId('all');
  };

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

  const handleSaveOverride = (override: WorkshopDayOverride) => {
    setWorkshopOverrides((prev) => {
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

  // Month navigation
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

  // Active workshop object
  const activeWorkshop = useMemo(() => {
    if (selectedWorkshopId === 'all') return null;
    return workshops.find((w) => w.id === selectedWorkshopId) || null;
  }, [workshops, selectedWorkshopId]);

  // Compute shift and staff for a workshop, group, and day
  const getCellShift = (ws: Workshop, group: ShiftGroup, day: number) => {
    const targetDate = { year: currentYear, month: currentMonth, day };

    let effectiveGroup: ShiftGroup = { ...group };
    if (ws.defaultPatternId && !group.patternId) {
      effectiveGroup.patternId = ws.defaultPatternId;
    }

    const shiftKind = getGroupShiftForDate(config, effectiveGroup, targetDate);
    const members = staffList.filter((s) => s.workshopId === ws.id && s.groupId === group.id);

    return { shiftKind, members };
  };

  // Daily Inspector details
  const inspectorWeekday = WEEKDAY_NAMES_FA[
    getWeekdayIndex({ year: currentYear, month: currentMonth, day: selectedDay })
  ];

  // Which groups are on Day and Night shifts today
  const dailyDutySummary = useMemo(() => {
    const targetWorkshops = activeWorkshop ? [activeWorkshop] : workshops;
    const dayDuties: { wsName: string; groupName: string; staffNames: string[] }[] = [];
    const nightDuties: { wsName: string; groupName: string; staffNames: string[] }[] = [];

    targetWorkshops.forEach((ws) => {
      config.groups.forEach((grp) => {
        const res = getCellShift(ws, grp, selectedDay);
        const staffNames = res.members.map((m) => m.name);
        if (res.shiftKind === 'DAY_12H') {
          dayDuties.push({ wsName: ws.name, groupName: grp.name, staffNames });
        } else if (res.shiftKind === 'NIGHT_12H') {
          nightDuties.push({ wsName: ws.name, groupName: grp.name, staffNames });
        }
      });
    });

    return { dayDuties, nightDuties };
  }, [activeWorkshop, workshops, config, selectedDay, currentYear, currentMonth, staffList]);

  // Monthly summary stats for active workshop
  const monthlySummary = useMemo(() => {
    const targetWorkshops = activeWorkshop ? [activeWorkshop] : workshops;
    let totalDayShifts = 0;
    let totalNightShifts = 0;
    let totalOffDays = 0;

    targetWorkshops.forEach((ws) => {
      config.groups.forEach((grp) => {
        for (let d = 1; d <= daysInMonth; d++) {
          const { shiftKind } = getCellShift(ws, grp, d);
          if (shiftKind === 'DAY_12H') totalDayShifts++;
          else if (shiftKind === 'NIGHT_12H') totalNightShifts++;
          else totalOffDays++;
        }
      });
    });

    const count = Math.max(1, targetWorkshops.length * config.groups.length);
    return {
      avgDay: Math.round(totalDayShifts / count),
      avgNight: Math.round(totalNightShifts / count),
      avgOff: Math.round(totalOffDays / count),
      avgHours: Math.round(((totalDayShifts + totalNightShifts) * 12) / count),
    };
  }, [activeWorkshop, workshops, config, currentYear, currentMonth, daysInMonth, staffList]);

  // Copy today's shift summary
  const handleCopyDaySummary = () => {
    let text = `📋 برنامه نوبت‌کاری - ${inspectorWeekday} ${toPersianDigits(selectedDay)} ${MONTH_NAMES_FA[currentMonth - 1]} ${toPersianDigits(currentYear)}\n`;
    text += `🏢 واحد: ${activeWorkshop ? activeWorkshop.name : 'تمام کارگاه‌های مجتمع'}\n`;
    text += `------------------------------------\n`;

    if (dailyDutySummary.dayDuties.length > 0) {
      text += `☀️ شیفت روزکار:\n`;
      dailyDutySummary.dayDuties.forEach((d) => {
        text += `  • ${d.wsName}: ${d.groupName} ${d.staffNames.length > 0 ? `(${d.staffNames.join('، ')})` : ''}\n`;
      });
    }

    if (dailyDutySummary.nightDuties.length > 0) {
      text += `🌙 شیفت شب‌کار:\n`;
      dailyDutySummary.nightDuties.forEach((d) => {
        text += `  • ${d.wsName}: ${d.groupName} ${d.staffNames.length > 0 ? `(${d.staffNames.join('، ')})` : ''}\n`;
      });
    }

    navigator.clipboard.writeText(text);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2500);
  };

  // Export Excel CSV
  const handleExportCsv = () => {
    let csv = '\uFEFF';
    csv += `"برنامه نوبت‌کاری کارگاه‌ها - ${MONTH_NAMES_FA[currentMonth - 1]} ${toPersianDigits(currentYear)}"\n`;
    csv += `"واحد: ${activeWorkshop ? activeWorkshop.name : 'تمام کارگاه‌ها'}"\n\n`;

    const headers = ['تاریخ', 'روز هفته'];
    if (activeWorkshop) {
      config.groups.forEach((grp) => headers.push(`گروه ${grp.name}`));
    } else {
      workshops.forEach((ws) => headers.push(`${ws.name} (روز / شب)`));
    }
    csv += headers.map((h) => `"${h}"`).join(',') + '\n';

    for (let d = 1; d <= daysInMonth; d++) {
      const wIdx = getWeekdayIndex({ year: currentYear, month: currentMonth, day: d });
      const row = [
        `${currentYear}/${String(currentMonth).padStart(2, '0')}/${String(d).padStart(2, '0')}`,
        WEEKDAY_NAMES_FA[wIdx],
      ];

      if (activeWorkshop) {
        config.groups.forEach((grp) => {
          const { shiftKind } = getCellShift(activeWorkshop, grp, d);
          let label = 'استراحت';
          if (shiftKind === 'DAY_12H') label = 'روزکار';
          else if (shiftKind === 'NIGHT_12H') label = 'شب‌کار';
          row.push(`"${label}"`);
        });
      } else {
        workshops.forEach((ws) => {
          const dayGrp = config.groups.find((g) => getCellShift(ws, g, d).shiftKind === 'DAY_12H');
          const nightGrp = config.groups.find((g) => getCellShift(ws, g, d).shiftKind === 'NIGHT_12H');
          row.push(`"روز: ${dayGrp?.name || '-'} | شب: ${nightGrp?.name || '-'}"`);
        });
      }
      csv += row.join(',') + '\n';
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `نوبت_کاری_${currentYear}_${currentMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-right">
      {/* Toast */}
      {copiedToast && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2 rounded-2xl shadow-xl text-xs font-bold border border-slate-700 animate-in fade-in">
          برنامه شیفت با موفقیت در کلیپ‌بورد کپی شد.
        </div>
      )}

      {/* TOP HEADER & LIGHTWEIGHT NAVIGATION */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-400">
              <Factory className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                نوبت‌کاری کارگاه‌ها و ایستگاه‌ها
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                تقویم جامع ماهانه، استعلام شیفت بلادرنگ و گزارش رسمی سازمانی
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher & Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-end">
          {/* View Switcher Tabs */}
          <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl flex items-center gap-1 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('calendar')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'calendar'
                  ? 'bg-white dark:bg-slate-700 text-blue-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>تقویم و استعلام شیفت</span>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'settings'
                  ? 'bg-white dark:bg-slate-700 text-blue-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>مدیریت کارگاه‌ها و پرسنل</span>
            </button>
          </div>

          {/* Print Official A4 Report Button */}
          <button
            onClick={() => setIsOfficialReportOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer"
            title="چاپ فرم رسمی A4 نوبت‌کاری با امضاهای اداری"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ گزارش رسمی A4</span>
          </button>

          {/* Export CSV */}
          <button
            onClick={handleExportCsv}
            className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition cursor-pointer"
            title="دانلود فایل اکسل (CSV)"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: CALENDAR & LIVE SHIFT INSPECTOR                                  */}
      {/* ========================================================================= */}
      {activeTab === 'calendar' && (
        <div className="space-y-4">
          {/* WORKSHOP HORIZONTAL PILLS (Effortless 1-click filtering) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-2 border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setSelectedWorkshopId('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                selectedWorkshopId === 'all'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>همه کارگاه‌ها ({toPersianDigits(workshops.length)})</span>
            </button>

            {workshops.map((ws) => (
              <button
                key={ws.id}
                onClick={() => setSelectedWorkshopId(ws.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                  selectedWorkshopId === ws.id
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: ws.color || '#2563eb' }}
                />
                <span>{ws.name}</span>
              </button>
            ))}
          </div>

          {/* COMPACT DAILY SHIFT INSPECTOR (Sleek, light, takes minimal space) */}
          <div className="bg-slate-50 dark:bg-slate-850 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 shadow-2xs">
            {/* Date Navigator */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 rounded-xl p-1 border border-slate-200 dark:border-slate-700 shadow-2xs">
                <button
                  onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                  disabled={selectedDay <= 1}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg disabled:opacity-30 cursor-pointer"
                  title="روز قبل"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-black px-2 text-slate-800 dark:text-white">
                  {inspectorWeekday} {toPersianDigits(selectedDay)} {MONTH_NAMES_FA[currentMonth - 1]}
                </span>
                <button
                  onClick={() => setSelectedDay((d) => Math.min(daysInMonth, d + 1))}
                  disabled={selectedDay >= daysInMonth}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg disabled:opacity-30 cursor-pointer"
                  title="روز بعد"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              {selectedDay !== today.day && (
                <button
                  onClick={() => {
                    setCurrentYear(today.year);
                    setCurrentMonth(today.month);
                    setSelectedDay(today.day);
                  }}
                  className="text-[11px] font-bold text-blue-900 dark:text-sky-400 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  برو به امروز
                </button>
              )}
            </div>

            {/* Active shifts status preview */}
            <div className="flex items-center gap-3 flex-wrap text-xs">
              <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 px-2.5 py-1 rounded-xl">
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-bold text-slate-700 dark:text-slate-300">روزکار:</span>
                <span className="font-black text-amber-900 dark:text-amber-300">
                  {dailyDutySummary.dayDuties.length > 0
                    ? dailyDutySummary.dayDuties.map((d) => d.groupName).join('، ')
                    : 'ندارد'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/50 px-2.5 py-1 rounded-xl">
                <Moon className="w-3.5 h-3.5 text-sky-600" />
                <span className="font-bold text-slate-700 dark:text-slate-300">شب‌کار:</span>
                <span className="font-black text-sky-900 dark:text-sky-300">
                  {dailyDutySummary.nightDuties.length > 0
                    ? dailyDutySummary.nightDuties.map((d) => d.groupName).join('، ')
                    : 'ندارد'}
                </span>
              </div>

              <button
                onClick={handleCopyDaySummary}
                className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold border border-slate-200 dark:border-slate-700 transition flex items-center gap-1 cursor-pointer"
                title="کپی خلاصه شیفت امروز برای پیام‌رسان‌ها"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>کپی وضعیت</span>
              </button>
            </div>
          </div>

          {/* MONTH NAVIGATION BAR & STATS PILLS */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            {/* Month Switcher */}
            <div className="flex items-center gap-1">
              <button
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                title="ماه بعد"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-sm font-black px-2 text-slate-900 dark:text-white">
                {MONTH_NAMES_FA[currentMonth - 1]} {toPersianDigits(currentYear)}
              </span>
              <button
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                title="ماه قبل"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Monthly Stats Badges */}
            <div className="flex items-center gap-2 text-xs flex-wrap">
              <span className="bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 px-2.5 py-1 rounded-xl font-bold border border-amber-200 dark:border-amber-800/40">
                ☀️ روزکار: {toPersianDigits(monthlySummary.avgDay)} نوبت
              </span>
              <span className="bg-sky-50 dark:bg-sky-950/30 text-sky-900 dark:text-sky-300 px-2.5 py-1 rounded-xl font-bold border border-sky-200 dark:border-sky-800/40">
                🌙 شب‌کار: {toPersianDigits(monthlySummary.avgNight)} نوبت
              </span>
              <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-xl font-bold border border-slate-200 dark:border-slate-700">
                🌴 استراحت: {toPersianDigits(monthlySummary.avgOff)} روز
              </span>
            </div>
          </div>

          {/* ========================================================= */}
          {/* THE 31-DAY SHIFT MATRIX                                   */}
          {/* ========================================================= */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              {activeWorkshop ? (
                /* VIEW A: SPECIFIC WORKSHOP (Columns are Group A, B, C, D) */
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-black text-slate-700 dark:text-slate-300">
                      <th className="p-3 text-center w-14">روز</th>
                      <th className="p-3 text-center w-24">روز هفته</th>
                      {config.groups.map((grp) => (
                        <th key={grp.id} className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: grp.color || '#2563eb' }}
                            />
                            <span>{grp.name}</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-[11px]">
                    {Array.from({ length: daysInMonth }).map((_, idx) => {
                      const day = idx + 1;
                      const weekday =
                        WEEKDAY_NAMES_FA[
                          getWeekdayIndex({ year: currentYear, month: currentMonth, day })
                        ];
                      const isFriday = weekday === 'جمعه';
                      const isSelected = selectedDay === day;

                      return (
                        <tr
                          key={day}
                          onClick={() => setSelectedDay(day)}
                          className={`cursor-pointer transition ${
                            isSelected
                              ? 'bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-500/30'
                              : isFriday
                              ? 'bg-rose-50/40 dark:bg-rose-950/10'
                              : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="p-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                            {toPersianDigits(day)}
                          </td>
                          <td
                            className={`p-2 text-center font-bold ${
                              isFriday ? 'text-rose-600 font-black' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {weekday}
                          </td>

                          {config.groups.map((grp) => {
                            const { shiftKind, members } = getCellShift(activeWorkshop, grp, day);
                            let badgeStyle = 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
                            let label = 'استراحت';
                            if (shiftKind === 'DAY_12H') {
                              badgeStyle = 'bg-amber-100 text-amber-950 border-amber-300 font-black dark:bg-amber-950/50 dark:text-amber-200';
                              label = '☀️ روزکار';
                            } else if (shiftKind === 'NIGHT_12H') {
                              badgeStyle = 'bg-sky-100 text-sky-950 border-sky-300 font-black dark:bg-sky-950/50 dark:text-sky-200';
                              label = '🌙 شب‌کار';
                            }

                            return (
                              <td key={grp.id} className="p-2 text-center">
                                <span className={`inline-block px-2.5 py-0.5 rounded-md border text-[10px] ${badgeStyle}`}>
                                  {label}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                /* VIEW B: ALL WORKSHOPS COMPARATIVE MATRIX (Columns are Workshops!) */
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-black text-slate-700 dark:text-slate-300">
                      <th className="p-3 text-center w-14">روز</th>
                      <th className="p-3 text-center w-24">روز هفته</th>
                      {workshops.map((ws) => (
                        <th key={ws.id} className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: ws.color || '#2563eb' }}
                            />
                            <span>{ws.name}</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-[11px]">
                    {Array.from({ length: daysInMonth }).map((_, idx) => {
                      const day = idx + 1;
                      const weekday =
                        WEEKDAY_NAMES_FA[
                          getWeekdayIndex({ year: currentYear, month: currentMonth, day })
                        ];
                      const isFriday = weekday === 'جمعه';
                      const isSelected = selectedDay === day;

                      return (
                        <tr
                          key={day}
                          onClick={() => setSelectedDay(day)}
                          className={`cursor-pointer transition ${
                            isSelected
                              ? 'bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-500/30'
                              : isFriday
                              ? 'bg-rose-50/40 dark:bg-rose-950/10'
                              : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="p-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                            {toPersianDigits(day)}
                          </td>
                          <td
                            className={`p-2 text-center font-bold ${
                              isFriday ? 'text-rose-600 font-black' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {weekday}
                          </td>

                          {workshops.map((ws) => {
                            const dayGrp = config.groups.find(
                              (g) => getCellShift(ws, g, day).shiftKind === 'DAY_12H'
                            );
                            const nightGrp = config.groups.find(
                              (g) => getCellShift(ws, g, day).shiftKind === 'NIGHT_12H'
                            );

                            return (
                              <td key={ws.id} className="p-2 text-center">
                                <div className="flex items-center justify-center gap-1 text-[10px]">
                                  {dayGrp && (
                                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-950 border border-amber-300 font-bold dark:bg-amber-950/40 dark:text-amber-300">
                                      ☀️ {dayGrp.name}
                                    </span>
                                  )}
                                  {nightGrp && (
                                    <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-950 border border-sky-300 font-bold dark:bg-sky-950/40 dark:text-sky-300">
                                      🌙 {nightGrp.name}
                                    </span>
                                  )}
                                  {!dayGrp && !nightGrp && (
                                    <span className="text-slate-400 text-[10px]">استراحت</span>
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
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: WORKSHOPS & STAFF MANAGEMENT                                     */}
      {/* ========================================================================= */}
      {activeTab === 'settings' && (
        <WorkshopsAndGroupsTab
          workshops={workshops}
          staffList={staffList}
          workshopOverrides={workshopOverrides}
          overrides={workshopOverrides}
          onSaveWorkshop={handleSaveWorkshop}
          onDeleteWorkshop={handleDeleteWorkshop}
          onSaveStaff={handleSaveStaff}
          onDeleteStaff={handleDeleteStaff}
          onSaveOverride={handleSaveOverride}
          onDeleteOverride={handleDeleteOverride}
          rosterConfig={config}
          onUpdateRosterConfig={onUpdateConfig}
          onOpenOfficialReport={() => setIsOfficialReportOpen(true)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL: OFFICIAL MONTHLY SHIFT REPORT (PRINT-READY A4)                    */}
      {/* ========================================================================= */}
      {isOfficialReportOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-5xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <OfficialMonthlyShiftReport
              rosterConfig={config}
              onClose={() => setIsOfficialReportOpen(false)}
              initialYear={currentYear}
              initialMonth={currentMonth}
              workshopId={selectedWorkshopId === 'all' ? undefined : selectedWorkshopId}
              workshops={workshops}
              staffList={staffList}
              workshopOverrides={workshopOverrides}
            />
          </div>
        </div>
      )}
    </div>
  );
};
