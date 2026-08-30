import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Calendar,
  Settings as SettingsIcon,
  Plus,
  Moon,
  Sun,
  Github,
  Clock,
  CheckCircle2,
  Users,
  Layers,
  HeartHandshake,
  CalendarCheck,
  Plane,
  Bus,
  BellRing,
  Image as ImageIcon,
  Users2,
  Database,
  Car,
  ShieldCheck,
} from 'lucide-react';
import {
  Shift,
  AppSettings,
  GroupRosterConfig,
  ShiftProfile,
  DayOverride,
  TransitServiceInfo,
  TransitExpense,
  ShiftAlarmConfig,
} from './types';
import { getTodayJalali, jalaliToGregorian, toPersianDigits } from './utils/jalali';
import { DEFAULT_ROSTER_CONFIG } from './utils/rosterCalculator';
import { DEFAULT_PROFILES } from './utils/patternEngine';
import { DashboardTab } from './components/DashboardTab';
import { ShiftsListTab } from './components/ShiftsListTab';
import { CalendarTab } from './components/CalendarTab';
import { GraphicCalendarTab } from './components/GraphicCalendarTab';
import { SwapsAndLeavesTab } from './components/SwapsAndLeavesTab';
import { TransitTrackerTab } from './components/TransitTrackerTab';
import { RosterTab } from './components/RosterTab';
import { SettingsTab } from './components/SettingsTab';
import { ShiftFormModal } from './components/ShiftFormModal';
import { UserGuideModal } from './components/UserGuideModal';
import { ShiftAlarmModal } from './components/ShiftAlarmModal';
import { ShareMonthlyScheduleModal } from './components/ShareMonthlyScheduleModal';
import { ShiftCompareModal } from './components/ShiftCompareModal';
import { BackupRestoreModal } from './components/BackupRestoreModal';
import { SleepEnergyModal } from './components/SleepEnergyModal';
import { SupervisorPlanningCalendar } from './components/SupervisorPlanningCalendar';
import shiftyarAppIcon from './assets/images/shiftyar_app_icon_1787826513661.jpg';

const STORAGE_SHIFTS_KEY = 'shiftyar_shifts_v1';
const STORAGE_SETTINGS_KEY = 'shiftyar_settings_v1';
const STORAGE_ROSTER_KEY = 'shiftyar_roster_config_v1';
const STORAGE_PROFILES_KEY = 'shiftyar_profiles_v1';
const STORAGE_OVERRIDES_KEY = 'shiftyar_overrides_v1';
const STORAGE_TRANSIT_EXPENSES_KEY = 'shiftyar_transit_expenses_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<
    'graphic_calendar' | 'swaps_leaves' | 'transit' | 'roster' | 'supervisor' | 'shifts' | 'dashboard' | 'settings'
  >('graphic_calendar');

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [profiles, setProfiles] = useState<ShiftProfile[]>(DEFAULT_PROFILES);
  const [activeProfileId, setActiveProfileId] = useState<string>('profile-self');
  const [dayOverrides, setDayOverrides] = useState<DayOverride[]>([]);
  const [transitExpenses, setTransitExpenses] = useState<TransitExpense[]>([]);

  const [settings, setSettings] = useState<AppSettings>({
    isDarkMode: false,
    firstDayOfWeek: 0,
    appVersion: '2.0.0',
    myGroupId: 'group-a',
    activeProfileId: 'profile-self',
    serviceInfo: {
      driverName: '',
      driverPhone: '',
      pickupStation: '',
      pickupTime: '05:45',
      returnStation: '',
      returnTime: '19:15',
      vehicleModel: '',
      licensePlate: '',
    },
    alarmConfig: {
      isEnabled: true,
      morningWakeupMinutesBefore: 60,
      eveningWakeupMinutesBefore: 45,
      nightWakeupMinutesBefore: 60,
      transitReminderMinutesBefore: 15,
      sound: 'gentle_piano',
      vibrate: true,
    },
  });
  const [rosterConfig, setRosterConfig] = useState<GroupRosterConfig>(DEFAULT_ROSTER_CONFIG);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [defaultModalDate, setDefaultModalDate] = useState<{ year: number; month: number; day: number } | null>(null);
  const [isGithubGuideOpen, setIsGithubGuideOpen] = useState(false);
  const [isAlarmModalOpen, setIsAlarmModalOpen] = useState(false);
  const [isSharePosterOpen, setIsSharePosterOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [isBackupRestoreOpen, setIsBackupRestoreOpen] = useState(false);
  const [isSleepEnergyOpen, setIsSleepEnergyOpen] = useState(false);
  const [swapsInitialDay, setSwapsInitialDay] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Browser History & Android Back Button Handling
  const navigateToTab = (tab: typeof activeTab, pushHistory = true) => {
    if (tab === activeTab) return;
    if (pushHistory) {
      window.history.pushState({ tab }, '', '');
    }
    setActiveTab(tab);
  };

  useEffect(() => {
    // Initial root history state
    window.history.replaceState({ tab: 'graphic_calendar' }, '', '');

    const handlePopState = (event: PopStateEvent) => {
      // 1. Check if any modal is currently open and close the modal first
      if (
        isFormOpen ||
        isGithubGuideOpen ||
        isAlarmModalOpen ||
        isSharePosterOpen ||
        isCompareModalOpen ||
        isBackupRestoreOpen ||
        isSleepEnergyOpen
      ) {
        setIsFormOpen(false);
        setIsGithubGuideOpen(false);
        setIsAlarmModalOpen(false);
        setIsSharePosterOpen(false);
        setIsCompareModalOpen(false);
        setIsBackupRestoreOpen(false);
        setIsSleepEnergyOpen(false);
        return;
      }

      // 2. If no modal is open, navigate back in tabs or back to main calendar
      if (event.state && event.state.tab) {
        setActiveTab(event.state.tab);
      } else {
        setActiveTab('graphic_calendar');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    isFormOpen,
    isGithubGuideOpen,
    isAlarmModalOpen,
    isSharePosterOpen,
    isCompareModalOpen,
    isBackupRestoreOpen,
    isSleepEnergyOpen,
  ]);

  // Load from local storage on mount
  useEffect(() => {
    try {
      const savedShifts = localStorage.getItem(STORAGE_SHIFTS_KEY);
      if (savedShifts) {
        setShifts(JSON.parse(savedShifts));
      } else {
        loadInitialSampleData();
      }

      const savedProfiles = localStorage.getItem(STORAGE_PROFILES_KEY);
      if (savedProfiles) {
        const parsedProfiles = JSON.parse(savedProfiles);
        if (Array.isArray(parsedProfiles) && parsedProfiles.length > 0) {
          setProfiles(parsedProfiles);
        }
      }

      const savedOverrides = localStorage.getItem(STORAGE_OVERRIDES_KEY);
      if (savedOverrides) {
        setDayOverrides(JSON.parse(savedOverrides));
      }

      const savedTransitExpenses = localStorage.getItem(STORAGE_TRANSIT_EXPENSES_KEY);
      if (savedTransitExpenses) {
        setTransitExpenses(JSON.parse(savedTransitExpenses));
      }

      const savedRoster = localStorage.getItem(STORAGE_ROSTER_KEY);
      if (savedRoster) {
        setRosterConfig(JSON.parse(savedRoster));
      }

      const savedSettings = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        setSettings(parsed);
        if (parsed.activeProfileId) {
          setActiveProfileId(parsed.activeProfileId);
        }
        if (parsed.isDarkMode) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
    } catch (e) {
      console.error('Failed to load local storage:', e);
    }
  }, []);

  // Sync shifts to local storage
  const updateShiftsState = (newShifts: Shift[]) => {
    setShifts(newShifts);
    try {
      localStorage.setItem(STORAGE_SHIFTS_KEY, JSON.stringify(newShifts));
    } catch (e) {
      console.error('Failed to save shifts:', e);
    }
  };

  // Sync profiles
  const handleSaveProfile = (profile: ShiftProfile) => {
    const exists = profiles.some((p) => p.id === profile.id);
    let updated: ShiftProfile[];
    if (exists) {
      updated = profiles.map((p) => (p.id === profile.id ? profile : p));
    } else {
      updated = [...profiles, profile];
    }
    setProfiles(updated);
    setActiveProfileId(profile.id);
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save profiles:', e);
    }
    showToast(`الگوی «${profile.name}» با موفقیت ذخیره شد.`);
  };

  const handleDeleteProfile = (profileId: string) => {
    const updated = profiles.filter((p) => p.id !== profileId);
    setProfiles(updated);
    if (activeProfileId === profileId && updated.length > 0) {
      setActiveProfileId(updated[0].id);
    }
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to delete profile:', e);
    }
    showToast('الگوی نوبت‌کاری حذف شد.');
  };

  // Sync overrides
  const handleSaveOverride = (override: DayOverride) => {
    const existingIndex = dayOverrides.findIndex(
      (o) =>
        o.profileId === override.profileId &&
        o.jalaliYear === override.jalaliYear &&
        o.jalaliMonth === override.jalaliMonth &&
        o.jalaliDay === override.jalaliDay
    );

    let updated: DayOverride[];
    if (existingIndex >= 0) {
      updated = [...dayOverrides];
      updated[existingIndex] = override;
    } else {
      updated = [...dayOverrides, override];
    }

    setDayOverrides(updated);
    try {
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save override:', e);
    }
    showToast('تغییر روز / جابجایی با موفقیت ثبت شد.');
  };

  const handleSaveMultipleOverrides = (newOverrides: DayOverride[]) => {
    let updated = [...dayOverrides];
    for (const ov of newOverrides) {
      const existingIndex = updated.findIndex(
        (o) =>
          o.profileId === ov.profileId &&
          o.jalaliYear === ov.jalaliYear &&
          o.jalaliMonth === ov.jalaliMonth &&
          o.jalaliDay === ov.jalaliDay
      );
      if (existingIndex >= 0) {
        updated[existingIndex] = ov;
      } else {
        updated.push(ov);
      }
    }
    setDayOverrides(updated);
    try {
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save multiple overrides:', e);
    }
    showToast('تبادل متقابل شیفت برای هر دو همکار در تقویم ثبت گردید.');
  };

  const handleDeleteOverride = (id: string) => {
    const updated = dayOverrides.filter((o) => o.id !== id);
    setDayOverrides(updated);
    try {
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to delete override:', e);
    }
    showToast('تغییر روز حذف شد.');
  };

  // Transit Expenses Handlers
  const handleAddTransitExpense = (expense: TransitExpense) => {
    const updated = [expense, ...transitExpenses];
    setTransitExpenses(updated);
    try {
      localStorage.setItem(STORAGE_TRANSIT_EXPENSES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save transit expenses:', e);
    }
    showToast('هزینه اسنپ/تاکسی با موفقیت ثبت شد.');
  };

  const handleUpdateTransitExpense = (expense: TransitExpense) => {
    const updated = transitExpenses.map((e) => (e.id === expense.id ? expense : e));
    setTransitExpenses(updated);
    try {
      localStorage.setItem(STORAGE_TRANSIT_EXPENSES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to update transit expenses:', e);
    }
    showToast('هزینه با موفقیت ویرایش شد.');
  };

  const handleDeleteTransitExpense = (id: string) => {
    const updated = transitExpenses.filter((e) => e.id !== id);
    setTransitExpenses(updated);
    try {
      localStorage.setItem(STORAGE_TRANSIT_EXPENSES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to delete transit expense:', e);
    }
    showToast('هزینه مورد نظر حذف شد.');
  };

  const handleSaveServiceInfo = (info: TransitServiceInfo) => {
    const updatedSettings = { ...settings, serviceInfo: info };
    setSettings(updatedSettings);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch (e) {
      console.error('Failed to save service info:', e);
    }
    showToast('مشخصات سرویس رفت‌وآمد ذخیره شد.');
  };

  const handleSaveAlarmConfig = (cfg: ShiftAlarmConfig) => {
    const updatedSettings = { ...settings, alarmConfig: cfg };
    setSettings(updatedSettings);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch (e) {
      console.error('Failed to save alarm config:', e);
    }
    showToast('تنظیمات آلارم و زنگ بیدارباش ذخیره شد.');
  };

  // Sync roster config
  const handleUpdateRosterConfig = (newCfg: GroupRosterConfig) => {
    setRosterConfig(newCfg);
    try {
      localStorage.setItem(STORAGE_ROSTER_KEY, JSON.stringify(newCfg));
    } catch (e) {
      console.error('Failed to save roster config:', e);
    }
    showToast('تنظیمات برنامه ۴ گروهی ذخیره شد.');
  };

  const handleImportShiftsToPersonal = (importedShifts: Shift[]) => {
    const existingKeys = new Set(
      shifts.map((s) => `${s.jalaliYear}-${s.jalaliMonth}-${s.jalaliDay}`)
    );
    const nonDuplicates = importedShifts.filter(
      (s) => !existingKeys.has(`${s.jalaliYear}-${s.jalaliMonth}-${s.jalaliDay}`)
    );

    const merged = [...shifts, ...nonDuplicates];
    updateShiftsState(merged);
    showToast(`${toPersianDigits(nonDuplicates.length)} شیفت گروهی به تقویم اضافه شد.`);
  };

  // Restore all data handler from Backup file
  const handleRestoreAll = (data: {
    shifts?: Shift[];
    profiles?: ShiftProfile[];
    dayOverrides?: DayOverride[];
    rosterConfig?: GroupRosterConfig;
    settings?: AppSettings;
    transitExpenses?: TransitExpense[];
    workshops?: any[];
    workshopStaff?: any[];
    workshopOverrides?: any[];
    workshopMinQuorum?: number;
    officialReport?: any;
    customPresetPatterns?: any[];
  }) => {
    if (data.shifts) {
      setShifts(data.shifts);
      localStorage.setItem(STORAGE_SHIFTS_KEY, JSON.stringify(data.shifts));
    }
    if (data.profiles && data.profiles.length > 0) {
      setProfiles(data.profiles);
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(data.profiles));
    }
    if (data.dayOverrides) {
      setDayOverrides(data.dayOverrides);
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(data.dayOverrides));
    }
    if (data.rosterConfig) {
      setRosterConfig(data.rosterConfig);
      localStorage.setItem(STORAGE_ROSTER_KEY, JSON.stringify(data.rosterConfig));
    }
    if (data.transitExpenses) {
      setTransitExpenses(data.transitExpenses);
      localStorage.setItem(STORAGE_TRANSIT_EXPENSES_KEY, JSON.stringify(data.transitExpenses));
    }
    if (data.settings) {
      setSettings(data.settings);
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(data.settings));
      if (data.settings.isDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
    // Restore supervisor, workshop, and official report extra keys
    try {
      if (Array.isArray(data.workshops)) {
        localStorage.setItem('shiftyar_workshops_list', JSON.stringify(data.workshops));
      }
      if (Array.isArray(data.workshopStaff)) {
        localStorage.setItem('shiftyar_workshop_staff_list', JSON.stringify(data.workshopStaff));
      }
      if (Array.isArray(data.workshopOverrides)) {
        localStorage.setItem('shiftyar_workshop_overrides_v2', JSON.stringify(data.workshopOverrides));
      }
      if (typeof data.workshopMinQuorum === 'number') {
        localStorage.setItem('shiftyar_workshop_min_quorum', data.workshopMinQuorum.toString());
      }
      if (data.officialReport) {
        if (data.officialReport.stations) {
          localStorage.setItem('shiftyar_official_report_stations', JSON.stringify(data.officialReport.stations));
        }
        if (data.officialReport.drivers) {
          localStorage.setItem('shiftyar_official_report_drivers', JSON.stringify(data.officialReport.drivers));
        }
        if (data.officialReport.contacts) {
          localStorage.setItem('shiftyar_official_report_contacts', JSON.stringify(data.officialReport.contacts));
        }
        if (data.officialReport.manualShifts) {
          localStorage.setItem('shiftyar_official_report_manual_shifts', JSON.stringify(data.officialReport.manualShifts));
        }
        if (data.officialReport.year) {
          localStorage.setItem('shiftyar_official_report_year', data.officialReport.year.toString());
        }
        if (data.officialReport.month) {
          localStorage.setItem('shiftyar_official_report_month', data.officialReport.month.toString());
        }
        if (data.officialReport.title) {
          localStorage.setItem('shiftyar_official_report_title', data.officialReport.title);
        }
      }
      if (Array.isArray(data.customPresetPatterns)) {
        localStorage.setItem('shiftyar_custom_preset_patterns', JSON.stringify(data.customPresetPatterns));
      }
    } catch (e) {
      console.warn('Error saving restored extra supervisor keys:', e);
    }
    showToast('تمامی اطلاعات با موفقیت بازیابی شدند.');
  };

  // Load sample initial data if empty
  const loadInitialSampleData = () => {
    const today = getTodayJalali();
    const sampleShifts: Shift[] = [
      {
        id: 'sample-1',
        title: 'شیفت صبح (بخش اورژانس)',
        type: 'morning',
        date: new Date().toISOString(),
        jalaliYear: today.year,
        jalaliMonth: today.month,
        jalaliDay: today.day,
        startTime: '07:00',
        endTime: '15:00',
        color: '#0284c7',
        workplace: 'بیمارستان / اورژانس',
        notes: 'تحویل بخش از همکار شیفت شب',
        status: 'planned',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'sample-2',
        title: 'شیفت شب (بخش مراقبت ویژه)',
        type: 'night',
        date: new Date(Date.now() + 86400000).toISOString(),
        jalaliYear: today.year,
        jalaliMonth: today.month,
        jalaliDay: today.day + 1 <= 30 ? today.day + 1 : 1,
        startTime: '23:00',
        endTime: '07:00',
        color: '#1e1b4b',
        workplace: 'بخش مراقبت ویژه ICU',
        notes: 'داروهای نوبت شب آماده شود',
        status: 'planned',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    updateShiftsState(sampleShifts);
  };

  // Shift CRUD Handlers
  const handleSaveShift = (shift: Shift) => {
    let updated: Shift[];
    const exists = shifts.some((s) => s.id === shift.id);
    if (exists) {
      updated = shifts.map((s) => (s.id === shift.id ? shift : s));
      showToast('شیفت با موفقیت ویرایش شد.');
    } else {
      updated = [shift, ...shifts];
      showToast('شیفت جدید ثبت شد.');
    }
    updateShiftsState(updated);
    setIsFormOpen(false);
    setEditingShift(null);
  };

  const handleDeleteShift = (id: string) => {
    const updated = shifts.filter((s) => s.id !== id);
    updateShiftsState(updated);
    showToast('شیفت کاری حذف شد.');
  };

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save settings:', e);
    }

    if (newSettings.isDarkMode !== undefined) {
      if (newSettings.isDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  const handleClearAll = () => {
    localStorage.removeItem(STORAGE_SHIFTS_KEY);
    localStorage.removeItem(STORAGE_OVERRIDES_KEY);
    localStorage.removeItem(STORAGE_PROFILES_KEY);
    localStorage.removeItem(STORAGE_ROSTER_KEY);
    localStorage.removeItem(STORAGE_TRANSIT_EXPENSES_KEY);
    setShifts([]);
    setDayOverrides([]);
    setTransitExpenses([]);
    setProfiles(DEFAULT_PROFILES);
    setActiveProfileId('profile-self');
    showToast('تمامی اطلاعات با موفقیت پاکسازی شدند.');
  };

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200 font-sans pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 dark:bg-slate-100/90 text-white dark:text-slate-900 px-4 py-2.5 rounded-2xl shadow-xl backdrop-blur-md text-xs font-bold flex items-center gap-2 border border-slate-700/50 dark:border-slate-200/50 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main App Container */}
      <div className="max-w-2xl mx-auto min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 shadow-2xl border-x border-slate-200 dark:border-slate-800/80">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-md border border-blue-600/30 flex items-center justify-center bg-slate-900 shrink-0">
              <img
                src={shiftyarAppIcon}
                alt="شیفت‌یار"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-slate-900 dark:text-white">
                  شیفت‌یار
                </h1>
                <span className="bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-800">
                  سامانه جامع
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                سامانه هوشمند تقویم، سرویس و نوبت‌کاری
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Health & Sleep Advisor Quick Button */}
            <button
              onClick={() => setIsSleepEnergyOpen(true)}
              className="p-2 rounded-2xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition cursor-pointer"
              title="دستیار هوشمند سلامت، خواب و بیوریتم"
            >
              <HeartHandshake className="w-4 h-4" />
            </button>

            {/* Alarm Quick Button */}
            <button
              onClick={() => setIsAlarmModalOpen(true)}
              className="p-2 rounded-2xl text-blue-900 dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition cursor-pointer"
              title="تنظیم آلارم و زنگ بیدارباش شیفت"
            >
              <BellRing className="w-4 h-4" />
            </button>

            {/* Poster Quick Button */}
            <button
              onClick={() => setIsSharePosterOpen(true)}
              className="p-2 rounded-2xl text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition cursor-pointer"
              title="خروجی پوستر تصویر برای ایتا و واتساپ"
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            {/* Compare Quick Button */}
            <button
              onClick={() => setIsCompareModalOpen(true)}
              className="p-2 rounded-2xl text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/60 transition cursor-pointer"
              title="تطبیق شیفت با همسر یا همکار"
            >
              <Users2 className="w-4 h-4" />
            </button>

            {/* Supervisor Quick Button */}
            <button
              onClick={() => navigateToTab('supervisor')}
              className={`p-2 rounded-2xl transition cursor-pointer ${
                activeTab === 'supervisor'
                  ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold'
                  : 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60'
              }`}
              title="داشبورد و میز کار سرپرست شیفت"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>

            {/* Quick Dark Mode Toggle */}
            <button
              id="header-toggle-theme"
              onClick={() =>
                handleUpdateSettings({ isDarkMode: !settings.isDarkMode })
              }
              className="p-2 rounded-2xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title="تغییر حالت شب/روز"
            >
              {settings.isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 p-4 md:p-5">
          {activeTab === 'graphic_calendar' && (
            <GraphicCalendarTab
              profiles={profiles}
              activeProfileId={activeProfileId}
              dayOverrides={dayOverrides}
              onSelectProfile={(pId) => {
                setActiveProfileId(pId);
                handleUpdateSettings({ activeProfileId: pId });
              }}
              onSaveProfile={handleSaveProfile}
              onDeleteProfile={handleDeleteProfile}
              onSaveOverride={handleSaveOverride}
              onDeleteOverride={handleDeleteOverride}
              onNavigateToSwapsTab={(pId, targetDay) => {
                if (pId) {
                  setActiveProfileId(pId);
                  handleUpdateSettings({ activeProfileId: pId });
                }
                if (targetDay) {
                  setSwapsInitialDay(targetDay);
                }
                setActiveTab('swaps_leaves');
              }}
            />
          )}

          {activeTab === 'swaps_leaves' && (
            <SwapsAndLeavesTab
              profiles={profiles}
              activeProfileId={activeProfileId}
              dayOverrides={dayOverrides}
              initialTargetDay={swapsInitialDay}
              onClearInitialTarget={() => setSwapsInitialDay(null)}
              onSaveOverride={handleSaveOverride}
              onSaveMultipleOverrides={handleSaveMultipleOverrides}
              onDeleteOverride={handleDeleteOverride}
              onSelectProfile={(pId) => {
                setActiveProfileId(pId);
                handleUpdateSettings({ activeProfileId: pId });
              }}
            />
          )}

          {activeTab === 'transit' && (
            <TransitTrackerTab
              serviceInfo={settings.serviceInfo}
              expenses={transitExpenses}
              onSaveServiceInfo={handleSaveServiceInfo}
              onAddExpense={handleAddTransitExpense}
              onUpdateExpense={handleUpdateTransitExpense}
              onDeleteExpense={handleDeleteTransitExpense}
            />
          )}

          {activeTab === 'roster' && (
            <RosterTab
              config={rosterConfig}
              onUpdateConfig={handleUpdateRosterConfig}
              onImportShiftsToPersonal={handleImportShiftsToPersonal}
              myGroupId={settings.myGroupId}
              onSetMyGroupId={(grpId) =>
                handleUpdateSettings({ myGroupId: grpId })
              }
              profiles={profiles}
              dayOverrides={dayOverrides}
              onSaveOverride={handleSaveOverride}
              onDeleteOverride={handleDeleteOverride}
            />
          )}

          {activeTab === 'supervisor' && (
            <SupervisorPlanningCalendar
              profiles={profiles}
              dayOverrides={dayOverrides}
              onSaveOverride={handleSaveOverride}
              onDeleteOverride={handleDeleteOverride}
              rosterConfig={rosterConfig}
            />
          )}

          {activeTab === 'shifts' && (
            <ShiftsListTab
              shifts={shifts}
              onAddNew={() => {
                setEditingShift(null);
                setDefaultModalDate(null);
                setIsFormOpen(true);
              }}
              onEdit={(shift) => {
                setEditingShift(shift);
                setIsFormOpen(true);
              }}
              onDelete={handleDeleteShift}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardTab
              shifts={shifts}
              onAddNew={() => {
                setEditingShift(null);
                setDefaultModalDate(null);
                setIsFormOpen(true);
              }}
              onEdit={(shift) => {
                setEditingShift(shift);
                setIsFormOpen(true);
              }}
              onDelete={handleDeleteShift}
              onNavigateToCalendar={() => setActiveTab('graphic_calendar')}
              onNavigateToShifts={() => setActiveTab('shifts')}
              onNavigateToSwaps={() => setActiveTab('swaps_leaves')}
              onNavigateToRoster={() => setActiveTab('roster')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onLoadSampleData={() => {
                loadInitialSampleData();
                showToast('شیفت‌های نمونه اضافه شدند.');
              }}
              onClearAllData={handleClearAll}
              onOpenUserGuide={() => setIsGithubGuideOpen(true)}
              onOpenAlarms={() => setIsAlarmModalOpen(true)}
              onOpenShareSchedule={() => setIsSharePosterOpen(true)}
              onOpenShiftCompare={() => setIsCompareModalOpen(true)}
              onOpenBackupRestore={() => setIsBackupRestoreOpen(true)}
              onOpenHealthAdvisor={() => setIsSleepEnergyOpen(true)}
            />
          )}
        </main>

        {/* Bottom Navigation Bar */}
        <nav className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 z-40 px-1 py-1.5 flex items-center justify-around shadow-lg">
          {/* Tab 1: Graphic Calendar & Custom Patterns */}
          <button
            id="nav-tab-graphic-calendar"
            onClick={() => navigateToTab('graphic_calendar')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'graphic_calendar'
                ? 'text-blue-900 dark:text-sky-400 font-bold'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1.5 rounded-xl transition-all ${
                activeTab === 'graphic_calendar'
                  ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-sky-300'
                  : ''
              }`}
            >
              <Calendar className="w-4 h-4" />
            </div>
            <span className="text-[10px]">تقویم الگوها</span>
          </button>

          {/* Tab 2: Swaps & Leaves */}
          <button
            id="nav-tab-swaps-leaves"
            onClick={() => navigateToTab('swaps_leaves')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'swaps_leaves'
                ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1.5 rounded-xl transition-all ${
                activeTab === 'swaps_leaves'
                  ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-300'
                  : ''
              }`}
            >
              <Plane className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-[10px]">جابجایی</span>
          </button>

          {/* Tab 3: Transit & Snapp */}
          <button
            id="nav-tab-transit"
            onClick={() => navigateToTab('transit')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'transit'
                ? 'text-amber-600 dark:text-amber-400 font-bold'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1.5 rounded-xl transition-all ${
                activeTab === 'transit'
                  ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300'
                  : ''
              }`}
            >
              <Car className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <span className="text-[10px]">سرویس و اسنپ</span>
          </button>

          {/* Tab 4: Group Roster Matrix */}
          <button
            id="nav-tab-roster"
            onClick={() => navigateToTab('roster')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'roster'
                ? 'text-blue-900 dark:text-sky-400 font-bold'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1.5 rounded-xl transition-all ${
                activeTab === 'roster'
                  ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-sky-300'
                  : ''
              }`}
            >
              <Users className="w-4 h-4" />
            </div>
            <span className="text-[10px]">گروهی</span>
          </button>

          {/* Tab 5: Settings & Tools */}
          <button
            id="nav-tab-settings"
            onClick={() => navigateToTab('settings')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'text-blue-900 dark:text-sky-400 font-bold'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1.5 rounded-xl transition-all ${
                activeTab === 'settings'
                  ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-sky-300'
                  : ''
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
            </div>
            <span className="text-[10px]">تنظیمات</span>
          </button>
        </nav>

        {/* Modal: Single Shift Creation/Editing */}
        {isFormOpen && (
          <ShiftFormModal
            isOpen={isFormOpen}
            onClose={() => {
              setIsFormOpen(false);
              setEditingShift(null);
            }}
            onSave={handleSaveShift}
            initialData={editingShift}
            defaultDate={defaultModalDate}
          />
        )}

        {/* Modal: Smart Shift Alarms */}
        {isAlarmModalOpen && (
          <ShiftAlarmModal
            isOpen={isAlarmModalOpen}
            onClose={() => setIsAlarmModalOpen(false)}
            config={settings.alarmConfig}
            onSaveConfig={handleSaveAlarmConfig}
            activeProfile={activeProfile}
            dayOverrides={dayOverrides}
          />
        )}

        {/* Modal: Export Monthly Poster */}
        {isSharePosterOpen && (
          <ShareMonthlyScheduleModal
            isOpen={isSharePosterOpen}
            onClose={() => setIsSharePosterOpen(false)}
            profiles={profiles}
            activeProfileId={activeProfileId}
            dayOverrides={dayOverrides}
          />
        )}

        {/* Modal: Shift Compare & Match */}
        {isCompareModalOpen && (
          <ShiftCompareModal
            isOpen={isCompareModalOpen}
            onClose={() => setIsCompareModalOpen(false)}
            profiles={profiles}
            activeProfileId={activeProfileId}
            dayOverrides={dayOverrides}
          />
        )}

        {/* Modal: Backup & Restore */}
        {isBackupRestoreOpen && (
          <BackupRestoreModal
            isOpen={isBackupRestoreOpen}
            onClose={() => setIsBackupRestoreOpen(false)}
            shifts={shifts}
            profiles={profiles}
            dayOverrides={dayOverrides}
            rosterConfig={rosterConfig}
            settings={settings}
            transitExpenses={transitExpenses}
            onRestoreAll={handleRestoreAll}
          />
        )}

        {/* Modal: Health & Sleep Advisor */}
        {isSleepEnergyOpen && (
          <SleepEnergyModal
            isOpen={isSleepEnergyOpen}
            onClose={() => setIsSleepEnergyOpen(false)}
            activeProfile={activeProfile}
            dayOverrides={dayOverrides}
            onOpenAlarmConfig={() => {
              setIsSleepEnergyOpen(false);
              setIsAlarmModalOpen(true);
            }}
          />
        )}

        {/* Modal: User Guide */}
        {isGithubGuideOpen && (
          <UserGuideModal
            isOpen={isGithubGuideOpen}
            onClose={() => setIsGithubGuideOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
