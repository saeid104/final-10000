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
  ArrowLeftRight,
  Wrench,
  Clock,
  Coffee,
  Plus,
  Edit3,
  Crown,
  ClipboardList,
} from 'lucide-react';
import {
  GroupRosterConfig,
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
  ShiftProfile,
  DayOverride,
  Shift,
} from '../types';
import { makePersonalLeave, makeWorkshopLeave } from '../utils/workshopTransfer';
import { getTodayJalali, toPersianDigits, WEEKDAY_NAMES_FA, getWeekdayIndex, MONTH_NAMES_FA, SUPPORTED_JALALI_YEARS } from '../utils/jalali';
import { DEFAULT_ROSTER_CONFIG } from '../utils/rosterCalculator';
import { getLicenseInfo, FREE_LIMITS, LicenseInfo } from '../utils/licenseManager';
import {
  prepareWorkshopOverridesForSave,
  cleanAndReconcileWorkshopOverrides,
  findRelatedWorkshopOverrideIdsToDelete,
} from '../utils/overrideIntegrity';
import { PersonnelMonthlyMatrix } from './PersonnelMonthlyMatrix';
import { WorkshopManagementPanel } from './WorkshopManagementPanel';
import { OfficialMonthlyShiftReport } from './OfficialMonthlyShiftReport';
import { PersonnelIndividualReport } from './PersonnelIndividualReport';
import { RosterOverrideModal } from './RosterOverrideModal';
import { VipUpgradeModal } from './VipUpgradeModal';
import { DailyDutyAttendanceModal } from './DailyDutyAttendanceModal';

const STORAGE_WORKSHOPS_KEY = 'shiftyar_workshops_list';
const STORAGE_STAFF_KEY = 'shiftyar_workshop_staff_list';
const STORAGE_WORKSHOP_OVERRIDES_KEY = 'shiftyar_workshop_overrides_list';

const DEFAULT_WORKSHOPS: Workshop[] = [];

const DEFAULT_STAFF: WorkshopStaffMember[] = [];

interface RosterTabProps {
  config: GroupRosterConfig;
  onUpdateConfig: (newConfig: GroupRosterConfig) => void;
  myGroupId?: string;
  onSetMyGroupId?: (groupId: string) => void;
  onImportShiftsToPersonal?: (shifts: Shift[]) => void;
  profiles?: ShiftProfile[];
  dayOverrides?: DayOverride[];
  onTransferLeave?: (override: DayOverride) => boolean;
}

export const RosterTab: React.FC<RosterTabProps> = ({
  config = DEFAULT_ROSTER_CONFIG,
  onUpdateConfig,
  profiles = [],
  dayOverrides = [],
  onTransferLeave,
}) => {
  const today = getTodayJalali();
  const [currentYear, setCurrentYear] = useState(today.year);
  const [currentMonth, setCurrentMonth] = useState(today.month);
  const [transferSourceId, setTransferSourceId] = useState('');
  const [transferProfileId, setTransferProfileId] = useState('');
  const [transferMessage, setTransferMessage] = useState('');
  const [personalSourceId, setPersonalSourceId] = useState('');
  const [transferStaffId, setTransferStaffId] = useState('');
  const [reverseTransferMessage, setReverseTransferMessage] = useState('');

  // Consolidated Top Navigation:
  // 1. 'operations' (تقویم و گزارش‌های نوبت‌کاری - شامل تقویم ماهانه و سامانه گزارش‌ها)
  // 2. 'structure' (تعریف ساختار سازمانی و شیفت‌ها: الگو -> گروه کاری -> اعضا -> کارگاه)
  const [mainSection, setMainSection] = useState<'operations' | 'structure'>('operations');

  // Sub-navigation within Operations & Reports:
  // 'matrix' (تقویم ماهانه پرسنل) | 'reports' (سامانه گزارش‌ها و کارنامه)
  const [operationsSubView, setOperationsSubView] = useState<'matrix' | 'reports'>('matrix');

  // Selected report type in reports center: 'individual' (کارنامه انفرادی) | 'group' (گزارش رسمی گروهی کارگاه A4) | 'changes' (دفتر ثبت و گزارش کلیه تغییرات)
  const [reportType, setReportType] = useState<'individual' | 'group' | 'changes'>('individual');
  const [reportSearchQuery, setReportSearchQuery] = useState('');
  const [reportWorkshopFilter, setReportWorkshopFilter] = useState('all');
  const [reportGroupFilter, setReportGroupFilter] = useState('all');
  const [groupReportWorkshopId, setGroupReportWorkshopId] = useState('all');
  const [changesTypeFilter, setChangesTypeFilter] = useState<'all' | 'swap' | 'leave' | 'overtime' | 'repair'>('all');

  // Override Modal for direct launch from reports center
  const [isTabOverrideModalOpen, setIsTabOverrideModalOpen] = useState(false);
  const [tabOverrideStaff, setTabOverrideStaff] = useState<WorkshopStaffMember | null>(null);
  const [tabOverrideDay, setTabOverrideDay] = useState<number>(today.day || 1);
  const [tabOverrideInitialType, setTabOverrideInitialType] = useState<'swap' | 'leave' | 'overtime' | 'repair'>('swap');
  const [tabOverrideExisting, setTabOverrideExisting] = useState<WorkshopDayOverride | undefined>(undefined);

  // State: Workshops
  const [workshops, setWorkshops] = useState<Workshop[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WORKSHOPS_KEY);
      if (saved) {
        const parsed: Workshop[] = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return DEFAULT_WORKSHOPS;
    } catch {
      return DEFAULT_WORKSHOPS;
    }
  });

  // State: Staff members
  const [staffList, setStaffList] = useState<WorkshopStaffMember[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_STAFF_KEY);
      if (saved) {
        const parsed: WorkshopStaffMember[] = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return DEFAULT_STAFF;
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
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return cleanAndReconcileWorkshopOverrides(parsed);
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // Individual Report Modal state
  const [individualReportStaff, setIndividualReportStaff] = useState<WorkshopStaffMember | null>(null);
  const [isIndividualReportOpen, setIsIndividualReportOpen] = useState(false);

  // Official Report Modal state
  const [isOfficialReportModalOpen, setIsOfficialReportModalOpen] = useState(false);
  const [isDailyDutyModalOpen, setIsDailyDutyModalOpen] = useState(false);

  // VIP / License state
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo>(getLicenseInfo());
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const [vipReason, setVipReason] = useState<string | undefined>(undefined);

  useEffect(() => {
    const handleLicenseChange = () => {
      setLicenseInfo(getLicenseInfo());
    };
    window.addEventListener('shiftyar_license_changed', handleLicenseChange);
    return () => {
      window.removeEventListener('shiftyar_license_changed', handleLicenseChange);
    };
  }, []);

  // Listen to system data purge / reset events
  useEffect(() => {
    const handleDataCleared = () => {
      setWorkshops([]);
      setStaffList([]);
      setWorkshopOverrides([]);
      if (onUpdateConfig) {
        onUpdateConfig({
          ...config,
          groups: config.groups.map((g) => ({ ...g, members: [], workshopId: 'all' })),
        });
      }
    };
    window.addEventListener('shiftyar_data_cleared', handleDataCleared);
    return () => {
      window.removeEventListener('shiftyar_data_cleared', handleDataCleared);
    };
  }, [config, onUpdateConfig]);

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
    const isNew = workshops.findIndex((w) => w.id === ws.id) < 0;
    if (isNew && licenseInfo.tier !== 'pro' && workshops.length >= FREE_LIMITS.maxWorkshops) {
      setVipReason(`در نسخه رایگان حداکثر ${toPersianDigits(FREE_LIMITS.maxWorkshops)} کارگاه قابل تعریف است. برای تعریف کارگاه‌ها و ایستگاه‌های نامحدود، به نسخه طلایی (VIP) ارتقا دهید.`);
      setIsVipModalOpen(true);
      return;
    }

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
    const isNew = staffList.findIndex((s) => s.id === staff.id) < 0;
    if (isNew && licenseInfo.tier !== 'pro' && staffList.length >= FREE_LIMITS.maxStaff) {
      setVipReason(`در نسخه رایگان حداکثر ${toPersianDigits(FREE_LIMITS.maxStaff)} پرسنل قابل ثبت است. برای تعریف پرسنل نامحدود، به نسخه طلایی (VIP) ارتقا دهید.`);
      setIsVipModalOpen(true);
      return;
    }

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

  // Override Save Handler (supports bidirectional swaps and automated orphan purge)
  const handleSaveOverride = (
    override: WorkshopDayOverride,
    linkedOverride?: WorkshopDayOverride
  ) => {
    setWorkshopOverrides((prev) => {
      const incoming = linkedOverride ? [override, linkedOverride] : [override];
      return prepareWorkshopOverridesForSave(incoming, prev);
    });
  };

  const handleDeleteOverride = (overrideId: string, linkedOverrideId?: string) => {
    setWorkshopOverrides((prev) => {
      const relatedIds = findRelatedWorkshopOverrideIdsToDelete(overrideId, prev);
      const idsToDelete = new Set<string>(relatedIds);
      if (linkedOverrideId) idsToDelete.add(linkedOverrideId);

      const filtered = prev.filter((o) => !idsToDelete.has(o.id));
      return cleanAndReconcileWorkshopOverrides(filtered);
    });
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

  const handleOpenOverrideFromChanges = (
    override?: WorkshopDayOverride,
    targetStaff?: WorkshopStaffMember,
    day?: number,
    initialType?: 'swap' | 'leave' | 'overtime' | 'repair'
  ) => {
    setTabOverrideExisting(override);
    if (targetStaff) {
      setTabOverrideStaff(targetStaff);
    } else if (override) {
      const found = staffList.find((s) => s.id === override.staffId);
      setTabOverrideStaff(found || null);
    } else {
      setTabOverrideStaff(null);
    }
    setTabOverrideDay(day || (override ? override.jalaliDay : (today.day || 1)));
    setTabOverrideInitialType(initialType || (override ? override.type : 'swap'));
    setIsTabOverrideModalOpen(true);
  };

  const transferLeave = () => {
    const source = workshopOverrides.find(item => item.id === transferSourceId);
    const profile = profiles.find(item => item.id === transferProfileId);
    if (!source || !profile || !onTransferLeave) {
      setTransferMessage('مرخصی و پروفایل مقصد را انتخاب کنید.');
      return;
    }
    try {
      const id = `workshop-leave-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const record = makePersonalLeave(source, profile.id, dayOverrides, id, new Date().toISOString());
      if (!window.confirm(`مرخصی ${source.staffName} در تاریخ ${source.jalaliYear}/${source.jalaliMonth}/${source.jalaliDay} به پروفایل ${profile.personName || profile.name} کپی شود؟ اطلاعات دو بخش پس از کپی مستقل خواهند بود.`)) return;
      setTransferMessage(onTransferLeave(record) ? 'مرخصی در بخش شخصی ثبت شد.' : 'ثبت ناموفق بود؛ اطلاعات قبلی حفظ شد.');
    } catch (error) {
      setTransferMessage(error instanceof Error && error.message === 'conflict' ? 'برای این روز در پروفایل مقصد تغییر دیگری ثبت شده است؛ ابتدا آن را بررسی کنید.' : 'اطلاعات مرخصی کامل نیست و امکان انتقال وجود ندارد.');
    }
  };

  const transferPersonalLeave = () => {
    const source = dayOverrides.find(item => item.id === personalSourceId);
    const staff = staffList.find(item => item.id === transferStaffId);
    if (!source || !staff) {
      setReverseTransferMessage('مرخصی شخصی و فرد مقصد را انتخاب کنید.');
      return;
    }
    try {
      const id = `personal-leave-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const record = makeWorkshopLeave(source, staff, workshopOverrides, id, new Date().toISOString());
      if (!window.confirm(`مرخصی تاریخ ${source.jalaliYear}/${source.jalaliMonth}/${source.jalaliDay} برای ${staff.name} در کارگاه ثبت شود؟ دو بخش پس از کپی مستقل خواهند بود.`)) return;
      const updated = [...workshopOverrides, record];
      localStorage.setItem('shiftyar_workshop_overrides_v2', JSON.stringify(updated));
      setWorkshopOverrides(updated);
      setReverseTransferMessage('مرخصی در بخش کارگاهی ثبت شد.');
    } catch (error) {
      setReverseTransferMessage(error instanceof Error && error.message === 'conflict' ? 'برای این فرد و تاریخ در بخش کارگاهی تغییری ثبت شده است.' : 'انتقال ناموفق بود؛ اطلاعات مرخصی و فضای دستگاه را بررسی کنید.');
    }
  };

  return (
    <div className="space-y-5 text-right max-w-7xl mx-auto pb-16">
      {onTransferLeave && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
          <h2 className="font-bold">کپی دستی مرخصی کارگاهی به تقویم شخصی</h2>
          <p className="text-sm">یک مرخصی و پروفایل مقصد را انتخاب کنید. تغییرات بعدی دو بخش مستقل است.</p>
          <select aria-label="مرخصی کارگاهی" value={transferSourceId} onChange={event => setTransferSourceId(event.target.value)} className="w-full rounded-xl p-2 text-slate-900">
            <option value="">انتخاب مرخصی کارگاهی</option>
            {workshopOverrides.filter(item => item.type === 'leave').map(item => <option key={item.id} value={item.id}>{item.staffName} — {item.jalaliYear}/{item.jalaliMonth}/{item.jalaliDay}</option>)}
          </select>
          <select aria-label="پروفایل شخصی مقصد" value={transferProfileId} onChange={event => setTransferProfileId(event.target.value)} className="w-full rounded-xl p-2 text-slate-900">
            <option value="">انتخاب پروفایل مقصد</option>
            {profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.personName || profile.name}</option>)}
          </select>
          <button type="button" onClick={transferLeave} className="rounded-xl bg-blue-700 px-4 py-2 text-white">بررسی و تأیید کپی</button>
          {transferMessage && <p role="status" className="text-sm">{transferMessage}</p>}
          <h2 className="font-bold">کپی دستی مرخصی شخصی به کارگاه</h2>
          <select aria-label="مرخصی شخصی" value={personalSourceId} onChange={event => setPersonalSourceId(event.target.value)} className="w-full rounded-xl p-2 text-slate-900">
            <option value="">انتخاب مرخصی شخصی</option>
            {dayOverrides.filter(item => item.type === 'leave').map(item => <option key={item.id} value={item.id}>{profiles.find(profile => profile.id === item.profileId)?.personName || item.profileId} — {item.jalaliYear}/{item.jalaliMonth}/{item.jalaliDay}</option>)}
          </select>
          <select aria-label="فرد مقصد در کارگاه" value={transferStaffId} onChange={event => setTransferStaffId(event.target.value)} className="w-full rounded-xl p-2 text-slate-900">
            <option value="">انتخاب فرد مقصد</option>
            {staffList.map(staff => <option key={staff.id} value={staff.id}>{staff.name} — {workshops.find(workshop => workshop.id === staff.workshopId)?.name || staff.workshopId}</option>)}
          </select>
          <button type="button" onClick={transferPersonalLeave} className="rounded-xl bg-blue-700 px-4 py-2 text-white">بررسی و تأیید کپی به کارگاه</button>
          {reverseTransferMessage && <p role="status" className="text-sm">{reverseTransferMessage}</p>}
        </section>
      )}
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

        {/* Unified 2 Main Tabs & VIP Status */}
        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-center md:justify-end">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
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

              <button
                type="button"
                onClick={() => setIsDailyDutyModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black transition cursor-pointer bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900 shadow-2xs"
                title="مشاهده لوحه حضور و غیاب شیفت امروز (حراست و نگهبانی)"
              >
                <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
                <span>لوحه حضور نگهبانی (امروز)</span>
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

                {/* 3 Choice Cards: Individual vs Group vs Changes Register */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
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
                            کارنامه اختصاصی ۳۰ روزه برای هر نفر شامل شیفت‌ها، اضافه‌کار، مرخصی و جابه‌جایی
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
                            گزارش جامع گروهی کارگاه (A4)
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            شیت کامل سازمانی کل پرسنل با جدول تقویمی، تراز حضور، مرخصی و امضاها
                          </div>
                        </div>
                      </div>
                      {reportType === 'group' && (
                        <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      )}
                    </div>
                  </button>

                  {/* Card 3: Changes & Overrides Register */}
                  <button
                    type="button"
                    onClick={() => setReportType('changes')}
                    className={`p-4 rounded-2xl border text-right transition cursor-pointer relative ${
                      reportType === 'changes'
                        ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-400/50 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2.5 rounded-xl ${
                            reportType === 'changes'
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <ArrowLeftRight className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-900 dark:text-white">
                            دفتر ثبت و گزارش کلیه تغییرات
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            فهرست کامل جابه‌جایی نوبت، مرخصی‌ها و تعمیرات با دسترسی مستقیم به منوی ویرایش
                          </div>
                        </div>
                      </div>
                      {reportType === 'changes' && (
                        <CheckCircle2 className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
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

                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Month & Year Selectors for Group Report */}
                      <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                        <select
                          value={currentMonth}
                          onChange={(e) => setCurrentMonth(Number(e.target.value))}
                          className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-xs text-slate-800 dark:text-slate-100 cursor-pointer"
                        >
                          {MONTH_NAMES_FA.map((name, i) => (
                            <option key={i + 1} value={i + 1}>
                              {name}
                            </option>
                          ))}
                        </select>

                        <select
                          value={currentYear}
                          onChange={(e) => setCurrentYear(Number(e.target.value))}
                          className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold font-mono text-xs text-slate-800 dark:text-slate-100 cursor-pointer"
                        >
                          {SUPPORTED_JALALI_YEARS.map((y) => (
                            <option key={y} value={y}>
                              سال {toPersianDigits(y)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <select
                        value={groupReportWorkshopId}
                        onChange={(e) => setGroupReportWorkshopId(e.target.value)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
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
                      onClick={() => {
                        if (licenseInfo.tier !== 'pro') {
                          setVipReason('چاپ شیت رسمی کارگاه در قطع استاندارد A4 با سربرگ، جدول ۳۰ روزه کلیه پرسنل و بخش امضاها، ویژه نسخه طلایی (VIP) است.');
                          setIsVipModalOpen(true);
                        } else {
                          setIsOfficialReportModalOpen(true);
                        }
                      }}
                      className={`px-6 py-3 rounded-2xl text-white text-xs font-black transition flex items-center gap-2 cursor-pointer shadow-md ${
                        licenseInfo.tier === 'pro'
                          ? 'bg-blue-600 hover:bg-blue-700'
                          : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700'
                      }`}
                    >
                      {licenseInfo.tier === 'pro' ? (
                        <Printer className="w-4 h-4" />
                      ) : (
                        <Crown className="w-4 h-4 text-amber-200" />
                      )}
                      <span>
                        {licenseInfo.tier === 'pro'
                          ? 'بارگذاری و پیش‌نمایش چاپ گزارش رسمی کارگاه (A4)'
                          : 'چاپ گزارش رسمی کارگاه (A4) - ارتقا به نسخه VIP'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* REPORT SCOPE 3: CHANGES & OVERRIDES LOG REGISTER */}
              {reportType === 'changes' && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
                  {/* Header & Controls Bar */}
                  <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                      <div className="relative w-full max-w-xs">
                        <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={reportSearchQuery}
                          onChange={(e) => setReportSearchQuery(e.target.value)}
                          placeholder="جستجو در تغییرات (نام، همکار، توضیحات)..."
                          className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      {/* Filter by Type */}
                      <select
                        value={changesTypeFilter}
                        onChange={(e) => setChangesTypeFilter(e.target.value as any)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300"
                      >
                        <option value="all">همه انواع تغییرات</option>
                        <option value="swap">فقط تعویض شیفت (جابه‌جایی نوبت)</option>
                        <option value="leave">فقط مرخصی‌ها</option>
                        <option value="repair">فقط نوبت‌های اورهال و تعمیرات</option>
                        <option value="overtime">فقط اضافه‌کار</option>
                      </select>

                      {/* Month & Year Selectors for Changes Log */}
                      <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                        <select
                          value={currentMonth}
                          onChange={(e) => setCurrentMonth(Number(e.target.value))}
                          className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-xs text-slate-800 dark:text-slate-100 cursor-pointer"
                        >
                          {MONTH_NAMES_FA.map((name, i) => (
                            <option key={i + 1} value={i + 1}>
                              {name}
                            </option>
                          ))}
                        </select>

                        <select
                          value={currentYear}
                          onChange={(e) => setCurrentYear(Number(e.target.value))}
                          className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold font-mono text-xs text-slate-800 dark:text-slate-100 cursor-pointer"
                        >
                          {SUPPORTED_JALALI_YEARS.map((y) => (
                            <option key={y} value={y}>
                              سال {toPersianDigits(y)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Workshop filter */}
                      <select
                        value={reportWorkshopFilter}
                        onChange={(e) => setReportWorkshopFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300"
                      >
                        <option value="all">همه کارگاه‌ها</option>
                        {workshops.map((ws) => (
                          <option key={ws.id} value={ws.id}>
                            {ws.name.split('(')[0]}
                          </option>
                        ))}
                      </select>

                      {/* Direct Create Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenOverrideFromChanges()}
                        className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>ثبت تغییر / مرخصی جدید</span>
                      </button>
                    </div>
                  </div>

                  {/* Summary Metric Strip */}
                  {(() => {
                    const monthlyAll = workshopOverrides.filter(
                      (o) =>
                        Number(o.jalaliYear) === Number(currentYear) &&
                        Number(o.jalaliMonth) === Number(currentMonth) &&
                        (reportWorkshopFilter === 'all' || o.workshopId === reportWorkshopFilter)
                    );
                    const swapCount = monthlyAll.filter((o) => o.type === 'swap').length;
                    const leaveCount = monthlyAll.filter((o) => o.type === 'leave').length;
                    const repairCount = monthlyAll.filter((o) => o.type === 'repair').length;
                    const otHours = monthlyAll
                      .filter((o) => o.type === 'overtime')
                      .reduce((acc, c) => acc + (c.overtimeHours || 0), 0);

                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/40">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
                              تعویض شیفت (جابه‌جایی)
                            </span>
                            <ArrowLeftRight className="w-4 h-4 text-purple-500" />
                          </div>
                          <div className="text-xl font-black text-purple-900 dark:text-purple-100 mt-1">
                            {toPersianDigits(swapCount)}{' '}
                            <span className="text-xs font-normal text-slate-500">مورد</span>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                              مرخصی‌های ثبت‌شده
                            </span>
                            <Coffee className="w-4 h-4 text-amber-500" />
                          </div>
                          <div className="text-xl font-black text-amber-900 dark:text-amber-100 mt-1">
                            {toPersianDigits(leaveCount)}{' '}
                            <span className="text-xs font-normal text-slate-500">نفر-روز</span>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/40">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-teal-700 dark:text-teal-300">
                              نوبت‌های اورهال و تعمیرات
                            </span>
                            <Wrench className="w-4 h-4 text-teal-500" />
                          </div>
                          <div className="text-xl font-black text-teal-900 dark:text-teal-100 mt-1">
                            {toPersianDigits(repairCount)}{' '}
                            <span className="text-xs font-normal text-slate-500">نفر-شیفت</span>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                              ساعات اضافه‌کار
                            </span>
                            <Clock className="w-4 h-4 text-emerald-500" />
                          </div>
                          <div className="text-xl font-black text-emerald-900 dark:text-emerald-100 mt-1">
                            {toPersianDigits(otHours)}{' '}
                            <span className="text-xs font-normal text-slate-500">ساعت</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Changes Master Table */}
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-right text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-black">
                          <th className="p-3">تاریخ</th>
                          <th className="p-3">پرسنل</th>
                          <th className="p-3">کارگاه و گروه</th>
                          <th className="p-3 text-center">نوع تغییر</th>
                          <th className="p-3">جزئیات تغییر</th>
                          <th className="p-3">توضیحات / علت</th>
                          <th className="p-3 text-center">عملیات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                        {(() => {
                          const filtered = workshopOverrides
                            .filter((o) => {
                              if (Number(o.jalaliYear) !== Number(currentYear)) return false;
                              if (Number(o.jalaliMonth) !== Number(currentMonth)) return false;
                              if (changesTypeFilter !== 'all' && o.type !== changesTypeFilter) return false;
                              if (reportWorkshopFilter !== 'all' && o.workshopId !== reportWorkshopFilter) return false;

                              if (reportSearchQuery.trim()) {
                                const q = reportSearchQuery.trim().toLowerCase();
                                const st = staffList.find((s) => s.id === o.staffId);
                                const matchName = st?.name.toLowerCase().includes(q);
                                const matchNote = o.notes?.toLowerCase().includes(q);
                                const matchSub = o.substituteStaffName?.toLowerCase().includes(q);
                                return matchName || matchNote || matchSub;
                              }
                              return true;
                            })
                            .sort((a, b) => a.jalaliDay - b.jalaliDay);

                          if (filtered.length === 0) {
                            return (
                              <tr>
                                <td colSpan={7} className="p-8 text-center text-slate-400">
                                  <div className="flex flex-col items-center justify-center gap-2">
                                    <Info className="w-6 h-6 text-slate-400" />
                                    <span>هیچ تغییری با فیلترهای انتخابی در این ماه ثبت نشده است.</span>
                                    <button
                                      onClick={() => handleOpenOverrideFromChanges()}
                                      className="mt-2 px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 text-xs font-bold hover:bg-amber-200 transition"
                                    >
                                      + ثبت اولین تغییر
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          }

                          return filtered.map((ov) => {
                            const st = staffList.find((s) => s.id === ov.staffId);
                            const ws = workshops.find((w) => w.id === ov.workshopId);
                            const grp = config.groups.find((g) => g.id === st?.groupId);
                            const wDay = getWeekdayIndex({ year: currentYear, month: currentMonth, day: ov.jalaliDay });
                            const dayName = WEEKDAY_NAMES_FA[wDay] || '';

                            return (
                              <tr
                                key={ov.id}
                                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                              >
                                <td className="p-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                  <span>{toPersianDigits(ov.jalaliDay)} {MONTH_NAMES_FA[currentMonth - 1]}</span>
                                  <span className="text-[10px] text-slate-400 block font-normal">{dayName}</span>
                                </td>

                                <td className="p-3 whitespace-nowrap">
                                  <div className="font-black text-slate-900 dark:text-white">{st?.name || 'نامشخص'}</div>
                                  <div className="text-[10px] text-slate-400">{st?.role || 'پرسنل'}</div>
                                </td>

                                <td className="p-3 whitespace-nowrap">
                                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    {ws?.name.split('(')[0] || 'کارگاه'}
                                  </div>
                                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                    <span
                                      className="w-2 h-2 rounded-full inline-block"
                                      style={{ backgroundColor: grp?.color || '#3b82f6' }}
                                    />
                                    <span>گروه {grp?.name || 'الف'}</span>
                                  </div>
                                </td>

                                <td className="p-3 text-center whitespace-nowrap">
                                  {ov.type === 'swap' && (
                                    <span className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 font-black text-[11px] inline-flex items-center gap-1">
                                      <ArrowLeftRight className="w-3 h-3" />
                                      <span>جابه‌جایی نوبت</span>
                                    </span>
                                  )}
                                  {ov.type === 'leave' && (
                                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-black text-[11px] inline-flex items-center gap-1">
                                      <Coffee className="w-3 h-3" />
                                      <span>مرخصی</span>
                                    </span>
                                  )}
                                  {ov.type === 'repair' && (
                                    <span className="px-2.5 py-1 rounded-lg bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 font-black text-[11px] inline-flex items-center gap-1">
                                      <Wrench className="w-3 h-3" />
                                      <span>تعمیرات / اورهال</span>
                                    </span>
                                  )}
                                  {ov.type === 'overtime' && (
                                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-black text-[11px] inline-flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      <span>اضافه‌کار</span>
                                    </span>
                                  )}
                                </td>

                                <td className="p-3 text-xs">
                                  {ov.type === 'swap' && (
                                    <div className="space-y-0.5">
                                      <span className="text-slate-600 dark:text-slate-300 font-bold">
                                        جانشین: {ov.substituteStaffName || 'پرسنل دیگر'}
                                      </span>
                                      {ov.swapDirection && (
                                        <div className="text-[10px] text-purple-600 font-bold">
                                          {ov.swapDirection === 'give' ? 'واگذاری نوبت به همکار' : 'تحویل نوبت از همکار'}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  {ov.type === 'leave' && (
                                    <div className="text-slate-600 dark:text-slate-300">
                                      نوع: {ov.leaveType === 'daily' ? 'استحقاقی روزانه' : ov.leaveType === 'sick' ? 'استعلاجی' : 'بدون حقوق / ضروری'}
                                    </div>
                                  )}
                                  {ov.type === 'repair' && (
                                    <div className="text-slate-600 dark:text-slate-300">
                                      نوبت: {ov.repairShiftType === 'night' ? 'تعمیرات شبانه' : 'تعمیرات روزکار'}
                                    </div>
                                  )}
                                  {ov.type === 'overtime' && (
                                    <div className="text-emerald-700 dark:text-emerald-400 font-bold">
                                      مدت: {toPersianDigits(ov.overtimeHours || 0)} ساعت
                                    </div>
                                  )}
                                </td>

                                <td className="p-3 text-[11px] text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                                  {ov.notes || '—'}
                                </td>

                                <td className="p-3 text-center whitespace-nowrap">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenOverrideFromChanges(ov, st, ov.jalaliDay)}
                                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-black text-[11px] transition flex items-center gap-1 cursor-pointer border border-amber-200 dark:border-amber-800/40"
                                      title="باز کردن منوی تغییرات برای ویرایش یا حذف این مورد"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>ویرایش تغییرات</span>
                                    </button>

                                    {st && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenIndividualReport(st)}
                                        className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 font-black text-[11px] transition flex items-center gap-1 cursor-pointer border border-purple-200 dark:border-purple-800/40"
                                        title="مشاهده کارنامه انفرادی ۳۰ روزه این پرسنل"
                                      >
                                        <Award className="w-3 h-3" />
                                        <span>کارنامه</span>
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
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
          allStaff={staffList}
          rosterConfig={config}
          workshopOverrides={workshopOverrides}
          year={currentYear}
          month={currentMonth}
          onSelectStaff={(s) => setIndividualReportStaff(s)}
          onSaveOverride={handleSaveOverride}
          onDeleteOverride={handleDeleteOverride}
        />
      )}

      {/* Roster Override Modal (From Changes / Reports) */}
      {isTabOverrideModalOpen && (
        <RosterOverrideModal
          isOpen={isTabOverrideModalOpen}
          onClose={() => setIsTabOverrideModalOpen(false)}
          staff={tabOverrideStaff}
          workshops={workshops}
          allStaff={staffList}
          rosterConfig={config}
          year={currentYear}
          month={currentMonth}
          day={tabOverrideDay}
          initialOverrideType={tabOverrideInitialType}
          existingOverride={tabOverrideExisting}
          workshopOverrides={workshopOverrides}
          onSaveOverride={handleSaveOverride}
          onDeleteOverride={handleDeleteOverride}
        />
      )}

      {/* VIP Upgrade Modal */}
      <VipUpgradeModal
        isOpen={isVipModalOpen}
        onClose={() => setIsVipModalOpen(false)}
        reasonMessage={vipReason}
        onLicenseChanged={() => setLicenseInfo(getLicenseInfo())}
      />

      {/* Daily Duty Attendance Modal (Guardhouse / Shift Roster) */}
      {isDailyDutyModalOpen && (
        <DailyDutyAttendanceModal
          isOpen={isDailyDutyModalOpen}
          onClose={() => setIsDailyDutyModalOpen(false)}
          workshops={workshops}
          staffList={staffList}
          workshopOverrides={workshopOverrides}
          rosterConfig={config}
          initialDate={today}
        />
      )}
    </div>
  );
};
