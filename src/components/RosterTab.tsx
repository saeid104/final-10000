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

  // Clean 3 Main Tabs: 'matrix' (تقویم ماتریسی ماهانه) | 'structure' (کارگاه‌ها، گروه‌ها و پرسنل) | 'reports' (مرکز گزارش‌ها)
  const [mainTab, setMainTab] = useState<'matrix' | 'structure' | 'reports'>('matrix');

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

  // State: Individual Overrides (leaves, swaps, overtime)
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

  // Override Save Handler (supports bidirectional swaps!)
  const handleSaveOverride = (
    override: WorkshopDayOverride,
    linkedOverride?: WorkshopDayOverride
  ) => {
    setWorkshopOverrides((prev) => {
      // Remove existing overrides on the same day for requester
      let next = prev.filter(
        (o) =>
          !(
            o.staffId === override.staffId &&
            Number(o.jalaliYear) === Number(override.jalaliYear) &&
            Number(o.jalaliMonth) === Number(override.jalaliMonth) &&
            Number(o.jalaliDay) === Number(override.jalaliDay)
          )
      );

      // If there's a linked substitute override (e.g. mutual swap or leave substitute)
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
      {/* Top Main Navigation Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Title */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              سامانه نوبت‌کاری گروهی و کارگاه‌ها
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              مدیریت کارگاه‌ها، الگوهای شیفت، جابه‌جایی دوطرفه، مرخصی و کارنامه رسمی
            </p>
          </div>
        </div>

        {/* 3 Main Tabs Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 w-full md:w-auto justify-center">
          <button
            onClick={() => setMainTab('matrix')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
              mainTab === 'matrix'
                ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Calendar className="w-4 h-4 text-purple-600" />
            <span>تقویم ماهانه پرسنل</span>
          </button>

          <button
            onClick={() => setMainTab('structure')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
              mainTab === 'structure'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4 text-blue-600" />
            <span>کارگاه‌ها و پرسنل ({toPersianDigits(workshops.length)})</span>
          </button>

          <button
            onClick={() => setMainTab('reports')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
              mainTab === 'reports'
                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Award className="w-4 h-4 text-emerald-600" />
            <span>کارنامه و گزارش‌ها</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: PERSONNEL MONTHLY MATRIX                                          */}
      {/* ========================================================================= */}
      {mainTab === 'matrix' && (
        <PersonnelMonthlyMatrix
          workshops={workshops}
          staffList={staffList}
          workshopOverrides={workshopOverrides}
          rosterConfig={config}
          currentYear={currentYear}
          currentMonth={currentMonth}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onGoToToday={handleGoToToday}
          onSaveOverride={handleSaveOverride}
          onDeleteOverride={handleDeleteOverride}
          onOpenIndividualReport={handleOpenIndividualReport}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 2: STRUCTURE (WORKSHOPS, GROUPS & STAFF)                             */}
      {/* ========================================================================= */}
      {mainTab === 'structure' && (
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

      {/* ========================================================================= */}
      {/* TAB 3: REPORTS & SCORECARDS HUB                                          */}
      {/* ========================================================================= */}
      {mainTab === 'reports' && (
        <div className="space-y-6">
          {/* Quick Choice Banner */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option A: Comprehensive Workshop Monthly Report (A4 Printable) */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 w-fit">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  گزارش رسمی و تراز ماهانه کارگاه (قطع افقی A4)
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  تولید جدول جامع شیفت ماهانه کل پرسنل و ایستگاه‌ها با سربرگ اداری، تراز ساعات کاری،
                  محل امضای سرپرست کارگاه و مدیر منابع انسانی جهت بایگانی و حقوق و دستمزد.
                </p>
              </div>

              <button
                onClick={() => setIsOfficialReportModalOpen(true)}
                className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>مشاهده و چاپ گزارش رسمی کارگاه (A4)</span>
              </button>
            </div>

            {/* Option B: Individual Personnel Scorecards */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 w-fit">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  کارنامه و گزارش انفرادی پرسنل
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  صدور کارنامه ماهانه به تفکیک هر پرسنل شامل تقویم ۳۰ روزه، تعداد شیفت‌های روز و شب،
                  مجموع ساعات اضافه‌کاری، مرخصی‌های استفاده‌شده و سوابق جابه‌جایی نوبت.
                </p>
              </div>

              {staffList.length > 0 ? (
                <div className="flex items-center gap-2">
                  <select
                    id="select-staff-report"
                    className="flex-1 p-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                    defaultValue={staffList[0].id}
                    onChange={(e) => {
                      const st = staffList.find((s) => s.id === e.target.value);
                      if (st) handleOpenIndividualReport(st);
                    }}
                  >
                    <option value="">-- انتخاب پرسنل جهت صدور کارنامه --</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      const selectEl = document.getElementById('select-staff-report') as HTMLSelectElement;
                      const selectedId = selectEl?.value || staffList[0].id;
                      const target = staffList.find((s) => s.id === selectedId) || staffList[0];
                      handleOpenIndividualReport(target);
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black transition cursor-pointer shadow-md shrink-0"
                  >
                    صدور
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-400">ابتدا در تب کارگاه‌ها، پرسنل را تعریف کنید.</p>
              )}
            </div>
          </div>

          {/* Quick Personnel Quick-View Table for Reports */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              <span>فهرست پرسنل جهت صدور سریع کارنامه فردی:</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {staffList.map((st) => {
                const ws = workshops.find((w) => w.id === st.workshopId);
                const grp = config.groups.find((g) => g.id === st.groupId);

                return (
                  <div
                    key={st.id}
                    onClick={() => handleOpenIndividualReport(st)}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-slate-200 dark:border-slate-800 hover:border-purple-300 transition cursor-pointer flex items-center justify-between group"
                  >
                    <div>
                      <div className="text-xs font-black text-slate-900 dark:text-white group-hover:text-purple-700 dark:group-hover:text-purple-300">
                        {st.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {st.role} • گروه {grp?.name || 'سازمانی'}
                      </div>
                    </div>
                    <span className="text-[11px] text-purple-600 dark:text-purple-400 font-bold">
                      مشاهده ←
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: INDIVIDUAL SCORECARD REPORT                                       */}
      {/* ========================================================================= */}
      <PersonnelIndividualReport
        isOpen={isIndividualReportOpen}
        onClose={() => setIsIndividualReportOpen(false)}
        staff={individualReportStaff}
        workshops={workshops}
        allStaff={staffList}
        workshopOverrides={workshopOverrides}
        rosterConfig={config}
        initialYear={currentYear}
        initialMonth={currentMonth}
        onSelectStaff={(st) => setIndividualReportStaff(st)}
      />

      {/* ========================================================================= */}
      {/* MODAL: OFFICIAL FULL WORKSHOP A4 REPORT                                  */}
      {/* ========================================================================= */}
      {isOfficialReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-6xl max-h-[94vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                گزارش رسمی و شیت سازمانی نوبت‌کاری ماهانه
              </h3>
              <button
                onClick={() => setIsOfficialReportModalOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                بستن
              </button>
            </div>

            <OfficialMonthlyShiftReport
              rosterConfig={config}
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
