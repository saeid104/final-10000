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
  Building2,
  Crown,
  Calculator,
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
import { DEFAULT_SETTINGS } from './utils/defaultSettings';
import { DEFAULT_PROFILES, PRESET_PATTERN_TEMPLATES } from './utils/patternEngine';
import { getLicenseInfo, LicenseInfo } from './utils/licenseManager';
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
import { restoreBackupStorage, writeStorageTransaction } from './utils/backupStorage';
import { SleepEnergyModal } from './components/SleepEnergyModal';
import { SupervisorPlanningCalendar } from './components/SupervisorPlanningCalendar';
import { VipUpgradeModal } from './components/VipUpgradeModal';
import { SalaryEstimatorModal } from './components/SalaryEstimatorModal';
import { AppUpdateNotification } from './components/AppUpdateNotification';
import { useServiceWorkerUpdate } from './utils/useServiceWorkerUpdate';
import { initGlobalBackButtonManager } from './utils/backButtonManager';
import { triggerHaptic, updateNativeStatusBar } from './utils/nativeMobile';
import { reconcileOverridesWithProfiles, cascadeProfileRename } from './utils/profileNameResolver';
import {
  cleanAndReconcileDayOverrides,
  findRelatedOverrideIds,
  prepareOverridesForSave,
  removeDayOverrides,
} from './utils/overrideIntegrity';
import { createAutoSafetyBackupBeforeUpdate } from './utils/autoBackupManager';
import { Capacitor } from '@capacitor/core';
import { nativeShiftAlarm } from './utils/nativeShiftAlarm';
import { findUnscheduledShiftAlarms, planUpcomingShiftAlarms } from './utils/shiftAlarmPlan';
import shiftyarAppIcon from './assets/images/app_icon_shiftyar_1789814532044.jpg';
import { refreshCalendarUpdates } from './utils/calendarUpdates';

const STORAGE_SHIFTS_KEY = 'shiftyar_shifts_v1';
const STORAGE_SETTINGS_KEY = 'shiftyar_settings_v1';
const STORAGE_ROSTER_KEY = 'shiftyar_roster_config_v1';
const STORAGE_PROFILES_KEY = 'shiftyar_profiles_v1';
const STORAGE_OVERRIDES_KEY = 'shiftyar_overrides_v1';
const STORAGE_TRANSIT_EXPENSES_KEY = 'shiftyar_transit_expenses_v1';

export default function App() {
  const [calendarUpdate, setCalendarUpdate] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = () => { void refreshCalendarUpdates().then(changed => { if (active && changed) setCalendarUpdate(value => value + 1); }); };
    refresh();
    window.addEventListener('online', refresh);
    return () => { active = false; window.removeEventListener('online', refresh); };
  }, []);
  const [activeTab, setActiveTab] = useState<
    'graphic_calendar' | 'swaps_leaves' | 'transit' | 'roster' | 'shifts' | 'dashboard' | 'settings'
  >('graphic_calendar');

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [profiles, setProfiles] = useState<ShiftProfile[]>(DEFAULT_PROFILES);
  const [activeProfileId, setActiveProfileId] = useState<string>('profile-self');
  const [dayOverrides, setDayOverrides] = useState<DayOverride[]>([]);
  const [transitExpenses, setTransitExpenses] = useState<TransitExpense[]>([]);
  const [alarmDataLoaded, setAlarmDataLoaded] = useState(false);
  const [alarmScheduleStatus, setAlarmScheduleStatus] = useState<string | null>(null);
  const [alarmRefresh, setAlarmRefresh] = useState(0);
  const alarmQueue = React.useRef<Promise<void>>(Promise.resolve());

  // PWA / Service Worker Update Manager
  const updateState = useServiceWorkerUpdate();

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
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
  const [isVipUpgradeOpen, setIsVipUpgradeOpen] = useState(false);
  const [isSalaryEstimatorOpen, setIsSalaryEstimatorOpen] = useState(false);
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo>(getLicenseInfo());
  const today = getTodayJalali();
  const [sharedYear, setSharedYear] = useState<number>(today.year);
  const [sharedMonth, setSharedMonth] = useState<number>(today.month);
  const [swapsInitialTarget, setSwapsInitialTarget] = useState<{
    profileId?: string;
    year?: number;
    month?: number;
    day?: number;
    action?: 'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'note';
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Browser History & Android Back Button Handling (Step-by-Step Navigation)
  const activeTabRef = React.useRef(activeTab);
  activeTabRef.current = activeTab;

  const tabHistoryRef = React.useRef<(typeof activeTab)[]>([activeTab]);

  const navigateToTab = (tab: typeof activeTab, pushHistory = true) => {
    if (tab === activeTabRef.current) return;
    triggerHaptic('selection');
    if (pushHistory) {
      tabHistoryRef.current.push(tab);
      try {
        window.history.pushState({ tab }, '', '');
      } catch {}
    }
    setActiveTab(tab);
  };

  const handleGoBackStep = (): boolean => {
    // If we have more than 1 tab in history, go back one step
    if (tabHistoryRef.current.length > 1) {
      tabHistoryRef.current.pop(); // remove current tab
      const previousTab = tabHistoryRef.current[tabHistoryRef.current.length - 1];
      setActiveTab(previousTab);
      return true; // successfully moved one step back
    }
    return false; // at root of navigation
  };

  useEffect(() => {
    initGlobalBackButtonManager(
      handleGoBackStep,
      (msg) => showToast(msg)
    );
  }, []);

  // Load from local storage on mount (Preserving all user data - no automatic data purges!)
  useEffect(() => {
    try {
      // 1. Safety check: If app version has changed, take an auto safety backup before any update changes
      const lastRecordedVersion = localStorage.getItem('shiftyar_last_known_version');
      const currentVersion = '2.0.0';
      if (lastRecordedVersion && lastRecordedVersion !== currentVersion) {
        createAutoSafetyBackupBeforeUpdate(`ارتقا به نسخه ${currentVersion}`);
      }
      localStorage.setItem('shiftyar_last_known_version', currentVersion);

      // 2. Load user shifts exactly as saved
      const savedShifts = localStorage.getItem(STORAGE_SHIFTS_KEY);
      if (savedShifts) {
        const parsed = JSON.parse(savedShifts);
        setShifts(Array.isArray(parsed) ? parsed : []);
      } else {
        setShifts([]);
        try {
          localStorage.setItem(STORAGE_SHIFTS_KEY, JSON.stringify([]));
        } catch {}
      }

      // 3. Load user profiles exactly as saved
      let loadedProfiles = DEFAULT_PROFILES;
      const savedProfiles = localStorage.getItem(STORAGE_PROFILES_KEY);
      if (savedProfiles) {
        const parsedProfiles = JSON.parse(savedProfiles);
        if (Array.isArray(parsedProfiles) && parsedProfiles.length > 0) {
          loadedProfiles = parsedProfiles;
          setProfiles(parsedProfiles);
        } else {
          setProfiles(DEFAULT_PROFILES);
        }
      } else {
        setProfiles(DEFAULT_PROFILES);
        try {
          localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(DEFAULT_PROFILES));
        } catch {}
      }

      // 4. Load user day overrides (swaps, leaves, missions, notes) without any text-filtering
      const savedOverrides = localStorage.getItem(STORAGE_OVERRIDES_KEY);
      if (savedOverrides) {
        const parsedOverrides = JSON.parse(savedOverrides);
        if (Array.isArray(parsedOverrides)) {
          setDayOverrides(parsedOverrides);
        } else {
          setDayOverrides([]);
        }
      } else {
        setDayOverrides([]);
      }

      // 5. Load transit expenses without text filtering
      const savedTransitExpenses = localStorage.getItem(STORAGE_TRANSIT_EXPENSES_KEY);
      if (savedTransitExpenses) {
        const parsed = JSON.parse(savedTransitExpenses);
        setTransitExpenses(Array.isArray(parsed) ? parsed : []);
      } else {
        setTransitExpenses([]);
      }

      // 6. Load roster config without deleting user groups
      const savedRoster = localStorage.getItem(STORAGE_ROSTER_KEY);
      if (savedRoster) {
        try {
          const parsed = JSON.parse(savedRoster);
          setRosterConfig(parsed);
        } catch {
          setRosterConfig({ ...DEFAULT_ROSTER_CONFIG, groups: [], overrides: {} });
        }
      } else {
        setRosterConfig({ ...DEFAULT_ROSTER_CONFIG, groups: [], overrides: {} });
      }

      // 7. Load settings
      const savedSettings = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        setSettings(parsed);
        if (parsed.activeProfileId) {
          setActiveProfileId(parsed.activeProfileId);
        }
        if (parsed.isDarkMode) {
          document.documentElement.classList.add('dark');
          updateNativeStatusBar(true);
        } else {
          document.documentElement.classList.remove('dark');
          updateNativeStatusBar(false);
        }
      }
      setAlarmDataLoaded(true);
    } catch (e) {
      console.error('Failed to load local storage:', e);
    }

    const handleLicenseChange = () => {
      setLicenseInfo(getLicenseInfo());
    };
    window.addEventListener('shiftyar_license_changed', handleLicenseChange);
    return () => {
      window.removeEventListener('shiftyar_license_changed', handleLicenseChange);
    };
  }, []);

  // Automatically prompt for lifetime upgrade when trial expires
  useEffect(() => {
    if (licenseInfo.isTrialExpired && !licenseInfo.isLifetime) {
      const hasPrompted = sessionStorage.getItem('shiftyar_trial_expired_prompted');
      if (!hasPrompted) {
        sessionStorage.setItem('shiftyar_trial_expired_prompted', 'true');
        setIsVipUpgradeOpen(true);
      }
    }
  }, [licenseInfo.isTrialExpired, licenseInfo.isLifetime]);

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
    const oldProfile = profiles.find((p) => p.id === profile.id);
    const exists = !!oldProfile;
    let updated: ShiftProfile[];
    if (exists) {
      updated = profiles.map((p) => (p.id === profile.id ? profile : p));
    } else {
      updated = [...profiles, profile];
    }
    const updatedSettings = { ...settings, activeProfileId: profile.id };
    const cascaded = oldProfile ? cascadeProfileRename(oldProfile, profile, dayOverrides) : dayOverrides;
    try {
      writeStorageTransaction(localStorage, {
        [STORAGE_PROFILES_KEY]: JSON.stringify(updated),
        [STORAGE_SETTINGS_KEY]: JSON.stringify(updatedSettings),
        ...(cascaded !== dayOverrides ? { [STORAGE_OVERRIDES_KEY]: JSON.stringify(cascaded) } : {}),
      });
    } catch (e) {
      console.error('Failed to save profiles:', e);
      window.alert('ذخیره فرد و الگوی شیفت ناموفق بود. فضای ذخیره‌سازی دستگاه را بررسی کنید و دوباره تلاش کنید.');
      return false;
    }
    setProfiles(updated);
    setActiveProfileId(profile.id);
    setSettings(updatedSettings);
    if (cascaded !== dayOverrides) setDayOverrides(cascaded);
    showToast(`الگوی «${profile.personName || profile.name}» با موفقیت ذخیره شد.`);
    return true;
  };

  const handleDeleteProfile = (profileId: string) => {
    const updated = profiles.filter((p) => p.id !== profileId);
    const updatedSettings = activeProfileId === profileId && updated.length > 0
      ? { ...settings, activeProfileId: updated[0].id }
      : settings;
    try {
      writeStorageTransaction(localStorage, {
        [STORAGE_PROFILES_KEY]: JSON.stringify(updated),
        ...(updatedSettings !== settings ? { [STORAGE_SETTINGS_KEY]: JSON.stringify(updatedSettings) } : {}),
      });
    } catch (e) {
      console.error('Failed to delete profile:', e);
      window.alert('حذف فرد ذخیره نشد. فضای ذخیره‌سازی دستگاه را بررسی کنید و دوباره تلاش کنید.');
      return;
    }
    setProfiles(updated);
    if (updatedSettings !== settings) {
      setActiveProfileId(updatedSettings.activeProfileId!);
      setSettings(updatedSettings);
    }
    showToast('الگوی نوبت‌کاری حذف شد.');
  };

  // Sync overrides
  const handleSaveOverride = (override: DayOverride) => {
    const updated = prepareOverridesForSave(override, dayOverrides, profiles);
    try {
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save override:', e);
      showToast('ذخیره تغییر ناموفق بود؛ فضای دستگاه را بررسی کنید.');
      return;
    }
    setDayOverrides(updated);
    showToast('تغییر روز / جابجایی با موفقیت ثبت شد.');
  };

  const handleTransferLeave = (override: DayOverride): boolean => {
    if (dayOverrides.some(item => item.profileId === override.profileId && Number(item.jalaliYear) === Number(override.jalaliYear) && Number(item.jalaliMonth) === Number(override.jalaliMonth) && Number(item.jalaliDay) === Number(override.jalaliDay))) return false;
    const updated = [...dayOverrides, override];
    try {
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(updated));
    } catch {
      return false;
    }
    setDayOverrides(updated);
    return true;
  };

  const handleSaveMultipleOverrides = (newOverrides: DayOverride[]) => {
    const updated = prepareOverridesForSave(newOverrides, dayOverrides, profiles);
    try {
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save multiple overrides:', e);
      showToast('ذخیره جابجایی ناموفق بود؛ فضای دستگاه را بررسی کنید.');
      return;
    }
    setDayOverrides(updated);
    showToast('تبادل متقابل شیفت برای هر دو همکار در تقویم ثبت گردید.');
  };

  const handleDeleteOverride = (idOrIds: string | string[]) => {
    const idsToDelete = new Set(findRelatedOverrideIds(idOrIds, dayOverrides));
    const updated = removeDayOverrides(idOrIds, dayOverrides);
    try {
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to delete override:', e);
      showToast('حذف تغییر ناموفق بود؛ فضای دستگاه را بررسی کنید.');
      return;
    }
    setDayOverrides(updated);
    showToast(idsToDelete.size > 1 ? 'جابجایی و تغییرات دوطرفه لغو شد.' : 'تغییر لغو شد.');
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
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch (e) {
      console.error('Failed to save alarm config:', e);
      return false;
    }
    setSettings(updatedSettings);
    showToast('تنظیمات آلارم و زنگ بیدارباش ذخیره شد.');
    return true;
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

  const handleRestoreAll = (data: unknown) => {
    restoreBackupStorage(localStorage, data);
    window.location.reload();
  };

  // Load sample initial data (Quick patterns, predefined rotational cycles - keeping user data clean and raw)
  const handleLoadSampleData = () => {
    const today = getTodayJalali();

    const sampleProfiles: ShiftProfile[] = [
      {
        id: 'profile-self',
        name: 'شیفت من',
        personName: 'شیفت من',
        companyName: '',
        isSelf: true,
        color: '#10b981',
        startYear: today.year,
        startMonth: 1,
        startDay: 1,
        patternSteps: PRESET_PATTERN_TEMPLATES[0].steps, // 2D-2N-4OFF
        updatedAt: new Date().toISOString(),
      },
    ];

    updateShiftsState([]);
    setProfiles(sampleProfiles);
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(sampleProfiles));
    } catch {}
    setActiveProfileId('profile-self');

    setDayOverrides([]);
    try {
      localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify([]));
    } catch {}

    setTransitExpenses([]);
    try {
      localStorage.setItem(STORAGE_TRANSIT_EXPENSES_KEY, JSON.stringify([]));
    } catch {}

    showToast('الگوهای پایه شیفت تنظیم شدند (برنامه در حالت خام و آماده ورود اطلاعات است).');
  };

  const loadInitialSampleData = () => {
    handleLoadSampleData();
  };

  // Selective cleanup handler
  const handleSelectiveClear = (options: {
    shifts?: boolean;
    overrides?: boolean;
    transit?: boolean;
    health?: boolean;
    workshops?: boolean;
    resetProfiles?: boolean;
  }) => {
    let clearedCount = 0;

    if (options.shifts) {
      localStorage.removeItem(STORAGE_SHIFTS_KEY);
      setShifts([]);
      clearedCount++;
    }

    if (options.overrides) {
      localStorage.removeItem(STORAGE_OVERRIDES_KEY);
      setDayOverrides([]);
      clearedCount++;
    }

    if (options.transit) {
      localStorage.removeItem(STORAGE_TRANSIT_EXPENSES_KEY);
      localStorage.removeItem('shiftyar_transit_expenses_v1');
      localStorage.removeItem('shiftyar_transit_drivers');
      localStorage.removeItem('shiftyar_drivers_list');
      setTransitExpenses([]);
      const cleanServiceInfo = {
        driverName: '',
        driverPhone: '',
        pickupStation: '',
        pickupTime: '05:45',
        returnStation: '',
        returnTime: '19:15',
        vehicleModel: '',
        licensePlate: '',
        driversList: [],
      };
      const updatedSettings = {
        ...settings,
        serviceInfo: cleanServiceInfo,
      };
      setSettings(updatedSettings);
      try {
        localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updatedSettings));
      } catch {}
      clearedCount++;
    }

    if (options.health) {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (
            key &&
            (key.startsWith('shiftyar_sleep_log_') ||
              key.startsWith('shiftyar_water_log_') ||
              key.startsWith('shiftyar_caffeine_log_') ||
              key.startsWith('shiftyar_nap_'))
          ) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
        clearedCount++;
      } catch (e) {
        console.warn('Error clearing health keys:', e);
      }
    }

    if (options.workshops) {
      localStorage.setItem('shiftyar_workshops_list', JSON.stringify([]));
      localStorage.setItem('shiftyar_workshop_staff_list', JSON.stringify([]));
      localStorage.setItem('shiftyar_workshop_overrides_v2', JSON.stringify([]));
      localStorage.setItem('shiftyar_workshop_overrides_list', JSON.stringify([]));
      localStorage.removeItem('shiftyar_my_staff_id');
      localStorage.removeItem('shiftyar_official_report_stations');
      localStorage.removeItem('shiftyar_official_report_drivers');
      localStorage.removeItem('shiftyar_official_report_contacts');
      localStorage.removeItem('shiftyar_official_report_manual_shifts');
      localStorage.removeItem('shiftyar_official_report_title');
      const cleanRoster = {
        ...rosterConfig,
        groups: [],
        overrides: {},
      };
      setRosterConfig(cleanRoster);
      try {
        localStorage.setItem(STORAGE_ROSTER_KEY, JSON.stringify(cleanRoster));
      } catch {}
      window.dispatchEvent(new CustomEvent('shiftyar_data_cleared'));
      clearedCount++;
    }

    if (options.resetProfiles) {
      setProfiles(DEFAULT_PROFILES);
      try {
        localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(DEFAULT_PROFILES));
      } catch {}
      setActiveProfileId('profile-self');
      clearedCount++;
    }

    showToast('بخش‌های انتخاب‌شده با موفقیت پاکسازی شدند.');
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
        updateNativeStatusBar(true);
      } else {
        document.documentElement.classList.remove('dark');
        updateNativeStatusBar(false);
      }
    }
  };

  const handleClearAll = () => {
    // 1. Clear user recorded shifts
    localStorage.removeItem(STORAGE_SHIFTS_KEY);
    setShifts([]);

    // 2. Clear user recorded overrides (swaps, leaves, missions, overtime notes)
    localStorage.removeItem(STORAGE_OVERRIDES_KEY);
    setDayOverrides([]);

    // 3. Clear user recorded transit expenses & driver service info
    localStorage.removeItem(STORAGE_TRANSIT_EXPENSES_KEY);
    localStorage.removeItem('shiftyar_transit_expenses_v1');
    localStorage.removeItem('shiftyar_transit_drivers');
    localStorage.removeItem('shiftyar_drivers_list');
    setTransitExpenses([]);
    const cleanServiceInfo = {
      driverName: '',
      driverPhone: '',
      pickupStation: '',
      pickupTime: '05:45',
      returnStation: '',
      returnTime: '19:15',
      vehicleModel: '',
      licensePlate: '',
      driversList: [],
    };
    const updatedSettings = {
      ...settings,
      serviceInfo: cleanServiceInfo,
    };
    setSettings(updatedSettings);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch {}

    // 4. Clear workshops, staff, and workshop overrides completely
    localStorage.setItem('shiftyar_workshops_list', JSON.stringify([]));
    localStorage.setItem('shiftyar_workshop_staff_list', JSON.stringify([]));
    localStorage.setItem('shiftyar_workshop_overrides_v2', JSON.stringify([]));
    localStorage.setItem('shiftyar_workshop_overrides_list', JSON.stringify([]));
    localStorage.removeItem('shiftyar_my_staff_id');
    localStorage.removeItem('shiftyar_official_report_stations');
    localStorage.removeItem('shiftyar_official_report_drivers');
    localStorage.removeItem('shiftyar_official_report_contacts');
    localStorage.removeItem('shiftyar_official_report_manual_shifts');
    localStorage.removeItem('shiftyar_official_report_title');

    // 5. Reset roster groups to empty array (raw app without groups A, B, C, D)
    const cleanRoster = {
      ...rosterConfig,
      groups: [],
      overrides: {},
    };
    setRosterConfig(cleanRoster);
    try {
      localStorage.setItem(STORAGE_ROSTER_KEY, JSON.stringify(cleanRoster));
    } catch {}

    // 6. Clear user health / sleep / water logs and manual report logs from localStorage
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.startsWith('shiftyar_sleep_log_') ||
            key.startsWith('shiftyar_water_log_') ||
            key.startsWith('shiftyar_caffeine_log_') ||
            key.startsWith('shiftyar_nap_') ||
            key.startsWith('shiftyar_official_report_') ||
            key.startsWith('shiftyar_workshop_'))
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch (e) {
      console.warn('Error clearing extra local keys:', e);
    }

    // 7. Preserve quick preset patterns & reset to standard default profiles
    setProfiles(DEFAULT_PROFILES);
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(DEFAULT_PROFILES));
    } catch {}
    setActiveProfileId('profile-self');

    // Notify any active listeners (like RosterTab)
    window.dispatchEvent(new CustomEvent('shiftyar_data_cleared'));

    showToast('تمامی اطلاعات با موفقیت پاکسازی شدند و برنامه کاملاً خام و آماده استفاده شد.');
  };

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') setAlarmRefresh(value => value + 1);
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  useEffect(() => {
    if (!alarmDataLoaded || Capacitor.getPlatform() !== 'android') return;
    let cancelled = false;
    const config = settings.alarmConfig;
    alarmQueue.current = alarmQueue.current.catch(() => {}).then(async () => {
      if (cancelled) return;
      try {
        if (!config?.nativeAlarmEnabled) {
          await nativeShiftAlarm.replace({ times: [] });
          if (!cancelled) setAlarmScheduleStatus(null);
          return;
        }
        if (!activeProfile) throw new Error('No active profile');
        const permission = await nativeShiftAlarm.status();
        if (!permission.exactAlarms || !permission.notifications) throw new Error('Alarm permission unavailable');
        const now = new Date();
        const times = planUpcomingShiftAlarms(activeProfile, dayOverrides, config, now, 180).map(date => date.getTime());
        const issues = findUnscheduledShiftAlarms(activeProfile, dayOverrides, now, 180);
        if (cancelled) return;
        await nativeShiftAlarm.replace({ times });
        if (!cancelled) {
          const dates = issues.slice(0, 3).map(({ date }) => toPersianDigits(`${date.year}/${date.month}/${date.day}`)).join('، ');
          setAlarmScheduleStatus(issues.length
            ? `برای ${toPersianDigits(issues.length)} روز بیدارباش تنظیم نشد (${dates}${issues.length > 3 ? '، ...' : ''}). مرخصی ساعتی یا ساعت شروع شیفت را بررسی کنید و برای این روزها از ساعت گوشی استفاده کنید.`
            : times.length ? null : 'برای ۱۸۰ روز آینده بیدارباشی پیدا نشد؛ شیفت و ساعت شروع آن را بررسی کنید.');
        }
      } catch (error) {
        console.error('Failed to schedule shift alarms:', error);
        if (!cancelled) setAlarmScheduleStatus('به‌روزرسانی بیدارباش ناموفق بود. مجوزها و تنظیمات شیفت را بررسی کنید و از ساعت گوشی استفاده کنید.');
      }
    });
    return () => { cancelled = true; };
  }, [alarmDataLoaded, activeProfile, dayOverrides, settings.alarmConfig, alarmRefresh]);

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
        {alarmScheduleStatus && <div role="alert" className="bg-amber-100 p-3 text-xs font-bold text-amber-950">{alarmScheduleStatus}</div>}
        {Capacitor.getPlatform() === 'android' && <button type="button" onClick={async () => {
          try {
            await nativeShiftAlarm.stopRinging();
            showToast('درخواست توقف زنگ ارسال شد.');
          } catch {
            showToast('توقف زنگ ناموفق بود؛ از اعلان بیدارباش استفاده کنید.');
          }
        }} className="w-full bg-rose-700 p-3 text-sm font-black text-white">قطع صدای بیدارباش</button>}
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
          <div className="flex min-w-0 items-center gap-3">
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

          <div className="flex flex-wrap items-center gap-1">
            {/* Lifetime License / Trial Status Button */}
            <button
              onClick={() => setIsVipUpgradeOpen(true)}
              className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-2xl transition cursor-pointer flex items-center gap-1.5 text-[11px] font-black shadow-xs ${
                licenseInfo.isLifetime
                  ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/70'
                  : licenseInfo.isTrial
                  ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/70'
                  : 'bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white shadow-amber-500/20'
              }`}
              title="وضعیت دسترسی شیفت‌یار"
            >
              {licenseInfo.isLifetime ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline">دائمی فعال</span>
                </>
              ) : licenseInfo.isTrial ? (
                <>
                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-pulse" />
                  <span>نسخه آزمایشی</span>
                </>
              ) : (
                <>
                  <Crown className="w-3.5 h-3.5 text-amber-100" />
                  <span>وضعیت دسترسی</span>
                </>
              )}
            </button>

            {/* Salary & Overtime Estimator Quick Button */}
            <button
              onClick={() => setIsSalaryEstimatorOpen(true)}
              className="p-2 rounded-2xl text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition cursor-pointer"
              title="ماشین‌حساب برآورد حقوق، حق‌شیفت و اضافه‌کار (قانون کار)"
            >
              <Calculator className="w-4 h-4" />
            </button>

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
        <main className="min-w-0 flex-1 p-3.5 sm:p-4 md:p-5 pb-24 md:pb-28">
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
              onSaveMultipleOverrides={handleSaveMultipleOverrides}
              onDeleteOverride={handleDeleteOverride}
              currentYear={sharedYear}
              currentMonth={sharedMonth}
              onMonthChange={(y, m) => {
                setSharedYear(y);
                setSharedMonth(m);
              }}
              onOpenSalaryEstimator={() => setIsSalaryEstimatorOpen(true)}
              onOpenAlarmConfig={() => setIsAlarmModalOpen(true)}
              alarmEnabled={settings.alarmConfig?.nativeAlarmEnabled === true}
              alarmAvailable={Capacitor.getPlatform() === 'android'}
              alarmDataLoaded={alarmDataLoaded}
              alarmScheduleStatus={alarmScheduleStatus}
              onNavigateToRosterTab={() => navigateToTab('roster')}
              onNavigateToSwapsTab={(pId, targetDay, targetMonth, targetYear, targetAction) => {
                if (pId) {
                  setActiveProfileId(pId);
                  handleUpdateSettings({ activeProfileId: pId });
                }
                if (targetYear && targetMonth) {
                  setSharedYear(targetYear);
                  setSharedMonth(targetMonth);
                }
                setSwapsInitialTarget({
                  profileId: pId,
                  day: targetDay,
                  month: targetMonth || sharedMonth,
                  year: targetYear || sharedYear,
                  action: targetAction || 'swap',
                });
                navigateToTab('swaps_leaves');
              }}
            />
          )}

          {activeTab === 'swaps_leaves' && (
            <SwapsAndLeavesTab
              profiles={profiles}
              activeProfileId={activeProfileId}
              dayOverrides={dayOverrides}
              initialTarget={swapsInitialTarget}
              initialTargetDay={swapsInitialTarget?.day || null}
              currentYear={sharedYear}
              currentMonth={sharedMonth}
              onMonthChange={(y, m) => {
                setSharedYear(y);
                setSharedMonth(m);
              }}
              onClearInitialTarget={() => setSwapsInitialTarget(null)}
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
              onTransferLeave={handleTransferLeave}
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
              onNavigateToCalendar={() => navigateToTab('graphic_calendar')}
              onNavigateToShifts={() => navigateToTab('shifts')}
              onNavigateToSwaps={() => navigateToTab('swaps_leaves')}
              onNavigateToRoster={() => navigateToTab('roster')}
              onOpenSalaryEstimator={() => setIsSalaryEstimatorOpen(true)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              updateState={updateState}
              onUpdateSettings={handleUpdateSettings}
              onLoadSampleData={handleLoadSampleData}
              onClearAllData={handleClearAll}
              onSelectiveClearData={handleSelectiveClear}
              onOpenUserGuide={() => setIsGithubGuideOpen(true)}
              onOpenAlarms={() => setIsAlarmModalOpen(true)}
              onOpenShareSchedule={() => setIsSharePosterOpen(true)}
              onOpenShiftCompare={() => setIsCompareModalOpen(true)}
              onOpenBackupRestore={() => setIsBackupRestoreOpen(true)}
              onOpenHealthAdvisor={() => setIsSleepEnergyOpen(true)}
              onOpenSalaryEstimator={() => setIsSalaryEstimatorOpen(true)}
              onOpenVipUpgrade={() => setIsVipUpgradeOpen(true)}
            />
          )}
        </main>

        {/* Bottom Navigation Bar */}
        <nav className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 z-40 px-1 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom,0px))] flex items-center justify-around shadow-lg">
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

          {/* Tab 3: Transit & Transportation */}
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
            <span className="text-[10px]">سرویس و حمل و نقل</span>
          </button>

          {/* Tab 4: Workshops & Group Roster Matrix */}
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
              <Building2 className="w-4 h-4" />
            </div>
            <span className="text-[10px]">کارگاه و گروهی</span>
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
            scheduleStatus={alarmScheduleStatus}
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
            shifts={shifts}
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

        {/* Modal: VIP Upgrade (Cafe Bazaar) */}
        <VipUpgradeModal
          isOpen={isVipUpgradeOpen}
          onClose={() => setIsVipUpgradeOpen(false)}
          onLicenseChanged={() => setLicenseInfo(getLicenseInfo())}
        />

        {/* Modal: Salary & Shift Estimator (Labor Law) */}
        <SalaryEstimatorModal
          isOpen={isSalaryEstimatorOpen}
          calendarUpdate={calendarUpdate}
          onClose={() => setIsSalaryEstimatorOpen(false)}
          profiles={profiles}
          activeProfileId={activeProfileId}
          dayOverrides={dayOverrides}
          initialYear={sharedYear}
          initialMonth={sharedMonth}
        />

        {/* Floating In-App Update Notification Banner & Mini Button */}
        <AppUpdateNotification updateState={updateState} />
      </div>
    </div>
  );
}
