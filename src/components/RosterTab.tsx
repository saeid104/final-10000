import React, { useState, useEffect } from 'react';
import {
  Building2,
  Calendar,
  Layers,
  FileSpreadsheet,
  Award,
  Users,
  Sparkles,
  Printer,
  ChevronLeft,
  ChevronRight,
  Info,
  Sliders,
  CalendarCheck,
  User,
  Search,
  CheckCircle2,
} from 'lucide-react';
import {
  GroupRosterConfig,
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
} from '../types';
import { getTodayJalali, toPersianDigits } from '../utils/jalali';
import { DEFAULT_ROSTER_CONFIG } from '../utils/rosterCalculator';
import { PersonnelMonthlyMatrix } from './PersonnelMonthlyMatrix';
import { WorkshopManagementPanel } from './WorkshopManagementPanel';
import { OfficialMonthlyShiftReport } from './OfficialMonthlyShiftReport';
import { PersonnelIndividualReport } from './PersonnelIndividualReport';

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
  onImportShiftsToPersonal?: (groupId: string) => void;
}

export const RosterTab: React.FC<RosterTabProps> = ({
  config = DEFAULT_ROSTER_CONFIG,
  onUpdateConfig,
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);

  // Consolidated Top Navigation:
  // 1. 'operations' (تقویم و گزارش‌های نوبت‌کاری - شامل تقویم ماهانه و سامانه گزارش‌ها)
  // 2. 'structure' (تعریف ساختار سازمانی و شیفت‌ها: الگو -> گروه کاری -> اعضا -> کارگاه)
  const [mainSection, setMainSection] = useState<'operations' | 'structure'>('operations');

  // Sub-navigation within Operations & Reports:
  // 'matrix' (تقویم ماهانه پرسنل) | 'reports' (سامانه گزارش‌ها و کارنامه)
  const [operationsSubView, setOperationsSubView] = useState<'matrix' | 'reports'>('matrix');

  // Selected report type in reports center: 'individual' (کارنامه انفرادی) | 'group' (گزارش رسمی گروهی کارگاه A4)
  const [reportType, setReportType] = useState<'individual' | 'group'>('individual');
  const [reportSearchQuery, setReportSearchQuery] = useState('');
  const [reportWorkshopFilter, setReportWorkshopFilter] = useState('all');
  const [reportGroupFilter, setReportGroupFilter] = useState('all');
  const [groupReportWorkshopId, setGroupReportWorkshopId] = useState('all');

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

  // State: Shift Overrides / Swaps / Leaves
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

  // Individual Report Modal state
  const [individualReportStaff, setIndividualReportStaff] = useState<WorkshopStaffMember | null>(null);
  const [isIndividualReportOpen, setIsIndividualReportOpen] = useState(false);

  // Official Report Modal state
  const [isOfficialReportModalOpen, setIsOfficialReportModalOpen] = useState(false);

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

  // Override Save Handler (supports bidirectional swaps)
  const handleSaveOverride = (
    override: WorkshopDayOverride,
    linkedOverride?: WorkshopDayOverride
  ) => {
    setWorkshopOverrides((prev) => {
      let next = prev.filter(
        (o) =>
          !(
            o.staffId === override.staffId &&
            Number(o.jalaliYear) === Number(override.jalaliYear) &&
            Number(o.jalaliMonth) === Number(override.jalaliMonth) &&
            Number(o.jalaliDay) === Number(override.jalaliDay)
          )
      );

      if (linkedOverride) {
        next = next.filter(
          (o) =>
            !(
              o.staffId === linkedOverride.staffId &&
              Number(o.jalaliYear) === Number(linkedOverride.jalaliYear) &&
              Number(o.jalaliMonth) === Number(linkedOverride.jalaliMonth) &&
              Number(o.jalaliDay) === Number(linkedOverride.jalaliDay)
            )
        );
        next.push(linkedOverride);
      }

      next.push(override);
      return next;
    });
  };

  const handleDeleteOverride = (overrideId: string, linkedOverrideId?: string) => {
    setWorkshopOverrides((prev) =>
      prev.filter(
        (o) =>
          o.id !== overrideId &&
          (!linkedOverrideId || (o.id !== linkedOverrideId && o.linkedOverrideId !== overrideId))
      )
    );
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

  const handleGoToToday = () => {
    setCurrentYear(today.year);
    setCurrentMonth(today.month);
  };

  const handleOpenIndividualReport = (staff: WorkshopStaffMember) => {
    setIndividualReportStaff(staff);
    setIsIndividualReportOpen(true);
  };

  return (
    <div className="space-y-5 text-right max-w-7xl mx-auto pb-16">
      {/* 1. Main Navigation Bar (Two Unified Portals) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Title */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-purple-600 to-blue-600 text-white shadow-md">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              سامانه نوبت‌کاری گروهی و کارگاه‌ها
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              مدیریت تقویم، ثبت مرخصی و جابه‌جایی نوبت، کارنامه پرسنل و ساختار سازمانی
            </p>
          </div>
        </div>

        {/* Unified 2 Main Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 w-full md:w-auto justify-center">
          <button
            onClick={() => setMainSection('operations')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
              mainSection === 'operations'
                ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <CalendarCheck className="w-4 h-4 text-purple-600" />
            <span>تقویم و گزارش‌های نوبت‌کاری</span>
          </button>

          <button
            onClick={() => setMainSection('structure')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
              mainSection === 'structure'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4 text-blue-600" />
            <span>تعریف ساختار سازمانی و شیفت‌ها</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: OPERATIONS & REPORTS PORTAL (UNIFIED)                          */}
      {/* ========================================================================= */}
      {mainSection === 'operations' && (
        <div className="space-y-4">
          {/* Sub-menu Pills: Matrix vs Reports Portal */}
          <div className="flex items-center justify-between flex-wrap gap-2 bg-slate-50 dark:bg-slate-850 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setOperationsSubView('matrix')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black transition cursor-pointer ${
                  operationsSubView === 'matrix'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>تقویم ماهانه شیفت‌ها و ثبت تغییرات</span>
              </button>

              <button
                onClick={() => setOperationsSubView('reports')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black transition cursor-pointer ${
                  operationsSubView === 'reports'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>سامانه صدور گزارش و کارنامه</span>
              </button>
            </div>

            <div className="text-[11px] font-bold text-slate-500 hidden sm:flex items-center gap-1">
              <Info className="w-3 h-3 text-purple-600" />
              <span>امکان انتخاب مستقیم گزارش به صورت انفرادی یا گروهی (کارگاهی)</span>
            </div>
          </div>

          {/* Subview 1: Personnel Monthly Matrix */}
          {operationsSubView === 'matrix' && (
            <PersonnelMonthlyMatrix
              workshops={workshops}
              staffList={staffList}
              workshopOverrides={workshopOverrides}
              rosterConfig={config}
              currentYear={currentYear}
              currentMonth={currentMonth}
              onChangeYear={setCurrentYear}
              onChangeMonth={setCurrentMonth}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onGoToToday={handleGoToToday}
              onSaveOverride={handleSaveOverride}
              onDeleteOverride={handleDeleteOverride}
              onOpenIndividualReport={handleOpenIndividualReport}
              onSaveStaff={handleSaveStaff}
              onDeleteStaff={handleDeleteStaff}
            />
          )}

          {/* Subview 2: Unified Reports & Scorecards Center */}
          {operationsSubView === 'reports' && (
            <div className="space-y-4">
              {/* Report Scope Selector Header */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <FileSpreadsheet className="w-5 h-5 text-purple-600" />
                      <span>مرکز صدور گزارش‌ها و کارنامه نوبت‌کاری</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      لطفاً نوع گزارش مورد نظر خود را (انفرادی برای هر پرسنل یا گزارش تجمیعی گروهی کارگاه) انتخاب نمایید:
                    </p>
                  </div>
                </div>

                {/* 2 Big Choice Cards: Individual vs Group */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {/* Card 1: Individual Scorecard */}
                  <button
                    type="button"
                    onClick={() => setReportType('individual')}
                    className={`p-4 rounded-2xl border text-right transition cursor-pointer relative ${
                      reportType === 'individual'
                        ? 'bg-purple-50/70 dark:bg-purple-950/40 border-purple-500 ring-2 ring-purple-400/50 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-purple-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2.5 rounded-xl ${
                            reportType === 'individual'
                              ? 'bg-purple-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <User className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-900 dark:text-white">
                            کارنامه انفرادی پرسنل
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            کارنامه اختصاصی ۳۰ روزه برای هر نفر شامل شیفت‌های روز و شب، اضافه‌کار، مرخصی و جابه‌جایی
                          </div>
                        </div>
                      </div>
                      {reportType === 'individual' && (
                        <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                      )}
                    </div>
                  </button>

                  {/* Card 2: Group Workshop Report */}
                  <button
                    type="button"
                    onClick={() => setReportType('group')}
                    className={`p-4 rounded-2xl border text-right transition cursor-pointer relative ${
                      reportType === 'group'
                        ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-400/50 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2.5 rounded-xl ${
                            reportType === 'group'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-900 dark:text-white">
                            گزارش جامع گروهی و تراز رسمی کارگاه (نسخه اداری A4)
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            شیت کامل سازمانی کل پرسنل ایستگاه‌ها و کارگاه‌ها با جدول تقویمی، تراز حضور، مرخصی و امضاها
                          </div>
                        </div>
                      </div>
                      {reportType === 'group' && (
                        <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      )}
                    </div>
                  </button>
                </div>
              </div>

              {/* REPORT SCOPE 1: INDIVIDUAL PERSONNEL REPORT */}
              {reportType === 'individual' && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  {/* Filters Bar */}
                  <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                      <div className="relative w-full max-w-xs">
                        <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={reportSearchQuery}
                          onChange={(e) => setReportSearchQuery(e.target.value)}
                          placeholder="جستجوی پرسنل (نام یا سمت)..."
                          className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      {/* Workshop filter */}
                      <select
                        value={reportWorkshopFilter}
                        onChange={(e) => setReportWorkshopFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300"
                      >
                        <option value="all">همه کارگاه‌ها / ایستگاه‌ها</option>
                        {workshops.map((ws) => (
                          <option key={ws.id} value={ws.id}>
                            {ws.name.split('(')[0]}
                          </option>
                        ))}
                      </select>

                      {/* Group filter */}
                      <select
                        value={reportGroupFilter}
                        onChange={(e) => setReportGroupFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300"
                      >
                        <option value="all">همه گروه‌های کاری</option>
                        {config.groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            گروه {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Staff List Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {staffList
                      .filter((st) => {
                        if (reportWorkshopFilter !== 'all' && st.workshopId !== reportWorkshopFilter) return false;
                        if (reportGroupFilter !== 'all' && st.groupId !== reportGroupFilter) return false;
                        if (reportSearchQuery.trim()) {
                          const q = reportSearchQuery.trim().toLowerCase();
                          return (
                            st.name.toLowerCase().includes(q) ||
                            st.role.toLowerCase().includes(q) ||
                            (st.phone && st.phone.includes(q))
                          );
                        }
                        return true;
                      })
                      .map((st) => {
                        const ws = workshops.find((w) => w.id === st.workshopId);
                        const grp = config.groups.find((g) => g.id === st.groupId);

                        // Quick stats in current month
                        const staffOverrides = workshopOverrides.filter(
                          (o) =>
                            o.staffId === st.id &&
                            Number(o.jalaliYear) === Number(currentYear) &&
                            Number(o.jalaliMonth) === Number(currentMonth)
                        );
                        const otCount = staffOverrides
                          .filter((o) => o.type === 'overtime')
                          .reduce((sum, o) => sum + (o.overtimeHours || 0), 0);
                        const leaveCount = staffOverrides.filter((o) => o.type === 'leave').length;
                        const swapCount = staffOverrides.filter((o) => o.type === 'swap').length;

                        return (
                          <div
                            key={st.id}
                            className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 hover:border-purple-300 transition flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="truncate">
                                <div className="font-black text-xs text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: grp?.color || '#3b82f6' }}
                                  />
                                  <span className="truncate">{st.name}</span>
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-1">
                                  {st.role} • گروه {grp?.name || 'الف'}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                  {ws?.name?.split('(')[0] || 'کارگاه'}
                                </div>
                              </div>

                              <button
                                onClick={() => handleOpenIndividualReport(st)}
                                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-xs shrink-0 flex items-center gap-1"
                              >
                                <Award className="w-3.5 h-3.5" />
                                <span>صدور کارنامه</span>
                              </button>
                            </div>

                            {/* Monthly Quick Snapshot Badges */}
                            <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/60 dark:border-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-400">
                              <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded-md">
                                {toPersianDigits(leaveCount)} مرخصی
                              </span>
                              <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded-md">
                                {toPersianDigits(otCount)}س اضافه‌کار
                              </span>
                              {swapCount > 0 && (
                                <span className="bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 px-1.5 py-0.5 rounded-md">
                                  {toPersianDigits(swapCount)} جابه‌جایی
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* REPORT SCOPE 2: OFFICIAL GROUP WORKSHOP REPORT (A4) */}
              {reportType === 'group' && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
                  <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">
                        تنظیمات صدور شیت رسمی و تراز کارگاه (A4)
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        انتخاب واحد سازمانی، سال و ماه جهت بارگذاری در قطع استاندارد اداری
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={groupReportWorkshopId}
                        onChange={(e) => setGroupReportWorkshopId(e.target.value)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
                      >
                        <option value="all">کلیه ایستگاه‌ها و کارگاه‌ها (تجمیعی)</option>
                        {workshops.map((ws) => (
                          <option key={ws.id} value={ws.id}>
                            {ws.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                      <div className="text-[11px] font-bold text-slate-500">تعداد کل پرسنل</div>
                      <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
                        {toPersianDigits(
                          staffList.filter(
                            (s) => groupReportWorkshopId === 'all' || s.workshopId === groupReportWorkshopId
                          ).length
                        )}{' '}
                        نفر
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40">
                      <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        کل مرخصی‌های ثبت‌شده
                      </div>
                      <div className="text-lg font-black text-amber-900 dark:text-amber-200 mt-1">
                        {toPersianDigits(
                          workshopOverrides.filter((o) => {
                            if (groupReportWorkshopId !== 'all' && o.workshopId !== groupReportWorkshopId) return false;
                            return (
                              o.type === 'leave' &&
                              Number(o.jalaliYear) === Number(currentYear) &&
                              Number(o.jalaliMonth) === Number(currentMonth)
                            );
                          }).length
                        )}{' '}
                        مورد
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40">
                      <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                        کل ساعات اضافه‌کار
                      </div>
                      <div className="text-lg font-black text-emerald-900 dark:text-emerald-200 mt-1">
                        {toPersianDigits(
                          workshopOverrides
                            .filter((o) => {
                              if (groupReportWorkshopId !== 'all' && o.workshopId !== groupReportWorkshopId) return false;
                              return (
                                o.type === 'overtime' &&
                                Number(o.jalaliYear) === Number(currentYear) &&
                                Number(o.jalaliMonth) === Number(currentMonth)
                              );
                            })
                            .reduce((acc, curr) => acc + (curr.overtimeHours || 0), 0)
                        )}{' '}
                        ساعت
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/40">
                      <div className="text-[11px] font-bold text-purple-800 dark:text-purple-300">
                        جابه‌جایی‌های ثبت‌شده
                      </div>
                      <div className="text-lg font-black text-purple-900 dark:text-purple-200 mt-1">
                        {toPersianDigits(
                          workshopOverrides.filter((o) => {
                            if (groupReportWorkshopId !== 'all' && o.workshopId !== groupReportWorkshopId) return false;
                            return (
                              o.type === 'swap' &&
                              Number(o.jalaliYear) === Number(currentYear) &&
                              Number(o.jalaliMonth) === Number(currentMonth)
                            );
                          }).length
                        )}{' '}
                        مورد
                      </div>
                    </div>
                  </div>

                  {/* Print Action Row */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-3">
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                      با کلیک روی دکمه زیر، شیت رسمی کارگاه در قطع استاندارد A4 افقی با سربرگ، جدول ۳۰ روزه کلیه پرسنل، خلاصه وضعیت و بخش امضاها بارگذاری می‌شود.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsOfficialReportModalOpen(true)}
                      className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Printer className="w-4 h-4" />
                      <span>بارگذاری و پیش‌نمایش چاپ گزارش رسمی کارگاه (A4)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: STRUCTURE (STEPS: PATTERN -> GROUP -> STAFF -> WORKSHOP)       */}
      {/* ========================================================================= */}
      {mainSection === 'structure' && (
        <WorkshopManagementPanel
          workshops={workshops}
          staffList={staffList}
          rosterConfig={config}
          onSaveWorkshop={handleSaveWorkshop}
          onDeleteWorkshop={handleDeleteWorkshop}
          onSaveStaff={handleSaveStaff}
          onDeleteStaff={handleDeleteStaff}
          onUpdateRosterConfig={onUpdateConfig}
        />
      )}

      {/* Official Workshop Monthly Report Modal */}
      {isOfficialReportModalOpen && (
        <OfficialMonthlyShiftReport
          isOpen={isOfficialReportModalOpen}
          onClose={() => setIsOfficialReportModalOpen(false)}
          workshops={workshops}
          staffList={staffList}
          workshopOverrides={workshopOverrides}
          rosterConfig={config}
          initialYear={currentYear}
          initialMonth={currentMonth}
        />
      )}

      {/* Individual Personnel Report Modal */}
      {isIndividualReportOpen && (
        <PersonnelIndividualReport
          isOpen={isIndividualReportOpen}
          onClose={() => setIsIndividualReportOpen(false)}
          staff={individualReportStaff}
          workshops={workshops}
          rosterConfig={config}
          workshopOverrides={workshopOverrides}
          year={currentYear}
          month={currentMonth}
        />
      )}
    </div>
  );
};
