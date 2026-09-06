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
  // 1. 'operations' (تقویم، کارنامه و گزارش‌ها - تحت یک منوی یکپارچه طبق درخواست کاربر)
  // 2. 'structure' (تعریف ساختار سازمانی و شیفت‌ها: الگو -> گروه کاری -> اعضا -> کارگاه)
  const [mainSection, setMainSection] = useState<'operations' | 'structure'>('operations');

  // Sub-navigation within Operations & Reports:
  // 'matrix' (تقویم ماهانه پرسنل) | 'scorecard' (کارنامه پرسنل) | 'official' (گزارش رسمی کارگاه A4)
  const [operationsSubView, setOperationsSubView] = useState<'matrix' | 'scorecard' | 'official'>('matrix');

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
            <span>تقویم نوبت‌کاری، کارنامه و گزارش‌ها</span>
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
          {/* Sub-menu Pills: Calendar, Scorecards, Official A4 */}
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
                <span>تقویم ماهانه و ثبت تغییرات</span>
              </button>

              <button
                onClick={() => setOperationsSubView('scorecard')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black transition cursor-pointer ${
                  operationsSubView === 'scorecard'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>کارنامه انفرادی پرسنل</span>
              </button>

              <button
                onClick={() => setOperationsSubView('official')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black transition cursor-pointer ${
                  operationsSubView === 'official'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>گزارش رسمی و تراز کارگاه (A4)</span>
              </button>
            </div>

            <div className="text-[11px] font-bold text-slate-500 hidden sm:flex items-center gap-1">
              <Info className="w-3 h-3 text-purple-600" />
              <span>تمام گزارش‌ها، کارنامه‌ها و تقویم در این منو یکپارچه شده‌اند.</span>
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

          {/* Subview 2: Individual Scorecard Center */}
          {operationsSubView === 'scorecard' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      مرکز صدور کارنامه انفرادی نوبت‌کاری
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      مشاهده کارنامه ۳۰ روزه هر پرسنل شامل شیفت‌های روز و شب، مرخصی‌ها، ساعات اضافه‌کار و سوابق جابه‌جایی
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {staffList.map((st) => {
                    const ws = workshops.find((w) => w.id === st.workshopId);
                    const grp = config.groups.find((g) => g.id === st.groupId);
                    return (
                      <div
                        key={st.id}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 hover:border-purple-300 transition flex items-center justify-between gap-2"
                      >
                        <div className="truncate">
                          <div className="font-black text-xs text-slate-900 dark:text-white truncate">
                            {st.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {st.role} • گروه {grp?.name || 'الف'}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">
                            {ws?.name?.split('(')[0] || 'کارگاه'}
                          </div>
                        </div>
                        <button
                          onClick={() => handleOpenIndividualReport(st)}
                          className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-xs shrink-0"
                        >
                          مشاهده کارنامه
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Subview 3: Official A4 Workshop Report */}
          {operationsSubView === 'official' && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    شیت گزارش رسمی و اداری کارگاه‌ها (قطع افقی A4)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    شیت سازمانی با سربرگ استاندارد، تراز ماهانه و بخش امضای سرپرست کارگاه و منابع انسانی
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                  جهت چاپ یا خروجی PDF رسمی شیت کل پرسنل ایستگاه‌ها و کارگاه‌ها، روی دکمه زیر کلیک نمایید تا گزارش در قالب استاندارد A4 بارگذاری شود.
                </p>
                <button
                  onClick={() => setIsOfficialReportModalOpen(true)}
                  className="px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Printer className="w-4 h-4" />
                  <span>بارگذاری و چاپ گزارش رسمی کارگاه (A4)</span>
                </button>
              </div>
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
