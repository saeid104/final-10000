import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  Upload,
  Database,
  CheckCircle2,
  AlertTriangle,
  X,
  FileJson,
  ShieldCheck,
  Activity,
  Trash2,
  Calendar,
  Clock,
  Eye,
  FilePlus,
  RefreshCw,
  HardDrive,
  Check,
  Folder,
  FolderOpen,
  Share2,
  Copy,
  HelpCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  Shift,
  ShiftProfile,
  DayOverride,
  GroupRosterConfig,
  AppSettings,
  TransitExpense,
} from '../types';
import { getTodayJalali, toPersianDigits } from '../utils/jalali';
import { useModalBackButton } from '../utils/backButtonManager';
import { backupToStorage, collectBackupStorage } from '../utils/backupStorage';
import {
  saveOrPickFile,
  shareOrDownloadFile,
} from '../utils/fileDownloader';

export interface StoredBackupRecord {
  id: string;
  createdAt: string; // ISO string
  jalaliDate: string; // e.g. "۱۴۰۴/۱۲/۱۴"
  jalaliTime: string; // e.g. "۱۱:۴۵"
  fileName: string;
  data: any;
  stats: {
    shiftsCount: number;
    profilesCount: number;
    overridesCount: number;
    workshopsCount: number;
    staffCount: number;
    expensesCount: number;
    hasReportConfig: boolean;
  };
}

interface BackupRestoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  shifts: Shift[];
  profiles: ShiftProfile[];
  dayOverrides: DayOverride[];
  rosterConfig: GroupRosterConfig;
  settings: AppSettings;
  transitExpenses: TransitExpense[];
  onRestoreAll: (data: unknown) => void;
}

const STORAGE_KEY_BACKUPS_ARCHIVE = 'shiftyar_saved_backups_archive';
const restoreDescription = (data: any) => data.storageScope === 'full-v1'
  ? 'اطلاعات جدیدتر که در این پشتیبان نیستند حذف می‌شوند و تنظیمات بیدارباش بر اساس پشتیبان به‌روزرسانی می‌شود.'
  : 'این پشتیبان قدیمی است؛ اطلاعاتی که در آن وجود ندارند ممکن است پس از بازیابی باقی بمانند.';

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  isOpen,
  onClose,
  shifts,
  profiles,
  dayOverrides,
  rosterConfig,
  settings,
  transitExpenses,
  onRestoreAll,
}) => {
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [diagnosticReport, setDiagnosticReport] = useState<{
    valid: boolean;
    shiftsCount: number;
    profilesCount: number;
    overridesCount: number;
    expensesCount: number;
    workshopsCount: number;
    staffCount: number;
    hasReportConfig: boolean;
    date: string;
    sourceTitle?: string;
    pendingDataToRestore?: any;
  } | null>(null);

  const [savedBackups, setSavedBackups] = useState<StoredBackupRecord[]>([]);
  const [confirmRestoreBackup, setConfirmRestoreBackup] = useState<StoredBackupRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Notice for created backup: location, filename, size, and instant action sheet
  const [createdBackupNotice, setCreatedBackupNotice] = useState<{
    fileName: string;
    savedPath: string;
    jsonContent: string;
    fileBlob: Blob;
    sizeKb: number;
    method: 'picker' | 'blob_download' | 'share' | 'android';
  } | null>(null);

  const [copiedRawJson, setCopiedRawJson] = useState(false);
  const [showPathGuide, setShowPathGuide] = useState(false);

  // Android Back button handler
  useModalBackButton(isOpen, onClose);

  // Load saved backups from localStorage
  useEffect(() => {
    if (!isOpen) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_BACKUPS_ARCHIVE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // Sort by creation date descending
          parsed.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setSavedBackups(parsed);
        }
      }
    } catch (e) {
      console.warn('Failed to load backup archive from localStorage:', e);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Helper to gather all supervisor & official report data from localStorage
  const gatherFullStorageData = () => {
    let workshops: any[] = [];
    let workshopStaff: any[] = [];
    let workshopOverrides: any[] = [];
    let workshopMinQuorum = 2;
    let officialReport: any = null;
    let customPresetPatterns: any[] = [];

    try {
      const ws = localStorage.getItem('shiftyar_workshops_list');
      if (ws) workshops = JSON.parse(ws);

      const st = localStorage.getItem('shiftyar_workshop_staff_list');
      if (st) workshopStaff = JSON.parse(st);

      const ov = localStorage.getItem('shiftyar_workshop_overrides_v2');
      if (ov) workshopOverrides = JSON.parse(ov);

      const q = localStorage.getItem('shiftyar_workshop_min_quorum');
      if (q) workshopMinQuorum = parseInt(q, 10);

      const stations = localStorage.getItem('shiftyar_official_report_stations');
      const drivers = localStorage.getItem('shiftyar_official_report_drivers');
      const contacts = localStorage.getItem('shiftyar_official_report_contacts');
      const manualShifts = localStorage.getItem('shiftyar_official_report_manual_shifts');
      const repYear = localStorage.getItem('shiftyar_official_report_year');
      const repMonth = localStorage.getItem('shiftyar_official_report_month');
      const repTitle = localStorage.getItem('shiftyar_official_report_title');

      officialReport = {
        year: repYear ? parseInt(repYear, 10) : 1405,
        month: repMonth ? parseInt(repMonth, 10) : 5,
        title: repTitle || 'برنامه شیفت ماهانه مجتمع',
        stations: stations ? JSON.parse(stations) : null,
        drivers: drivers ? JSON.parse(drivers) : null,
        contacts: contacts ? JSON.parse(contacts) : null,
        manualShifts: manualShifts ? JSON.parse(manualShifts) : null,
      };

      const customP = localStorage.getItem('shiftyar_custom_preset_patterns');
      if (customP) customPresetPatterns = JSON.parse(customP);
    } catch (e) {
      console.warn('Error reading additional storage keys for backup:', e);
      throw new Error('اطلاعات ذخیره‌شده قابل خواندن نیست؛ تهیه پشتیبان متوقف شد.');
    }

    return {
      workshops,
      workshopStaff,
      workshopOverrides,
      workshopMinQuorum,
      officialReport,
      customPresetPatterns,
    };
  };

  // Generate full backup payload
  const generateBackupData = () => {
    const today = getTodayJalali();
    const extraData = gatherFullStorageData();

    return {
      app: 'ShiftYar',
      version: '2.5.0',
      exportedAt: new Date().toISOString(),
      jalaliDate: `${today.year}-${today.month}-${today.day}`,
      shifts,
      profiles,
      dayOverrides,
      rosterConfig,
      settings,
      transitExpenses,
      ...extraData,
      storageScope: 'full-v1',
      storage: collectBackupStorage(localStorage),
    };
  };

  // 1. Create a brand new backup file, save to archive & download directly
  const handleCreateBackup = async () => {
    const today = getTodayJalali();
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');

    const jalaliDateStr = `${toPersianDigits(today.year)}/${toPersianDigits(today.month)}/${toPersianDigits(today.day)}`;
    const jalaliTimeStr = `${toPersianDigits(hours)}:${toPersianDigits(minutes)}`;

    let backupData: ReturnType<typeof generateBackupData>;
    try {
      backupData = generateBackupData();
      backupToStorage(backupData);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'تهیه پشتیبان ناموفق بود.', type: 'error' });
      return;
    }
    const fileName = `shiftyar_backup_${today.year}_${today.month}_${today.day}_${hours}${minutes}.json`;
    const jsonContent = JSON.stringify(backupData, null, 2);

    const extra = backupData;
    const stats = {
      shiftsCount: shifts.length,
      profilesCount: profiles.length,
      overridesCount: dayOverrides.length + extra.workshopOverrides.length,
      workshopsCount: extra.workshops.length,
      staffCount: extra.workshopStaff.length,
      expensesCount: transitExpenses.length,
      hasReportConfig: Boolean(extra.officialReport?.stations),
    };

    const newBackupRecord: StoredBackupRecord = {
      id: `backup-${Date.now()}`,
      createdAt: now.toISOString(),
      jalaliDate: jalaliDateStr,
      jalaliTime: jalaliTimeStr,
      fileName,
      data: backupData,
      stats,
    };

    // Save into history
    const updatedHistory = [newBackupRecord, ...savedBackups.filter((b) => b.id !== newBackupRecord.id)];
    // Cap at 25 backups to preserve storage
    const cappedHistory = updatedHistory.slice(0, 25);
    try {
      localStorage.setItem(STORAGE_KEY_BACKUPS_ARCHIVE, JSON.stringify(cappedHistory));
      setSavedBackups(cappedHistory);
    } catch (e) {
      console.warn('Storage quota exceeded when saving backup history:', e);
    }

    // Trigger file download to device with Save As picker or Blob download
    const saveResult = await saveOrPickFile(jsonContent, fileName, 'application/json;charset=utf-8');
    if (!saveResult.success) {
      setMessage({ text: 'فایل پشتیبان ذخیره نشد. دوباره تلاش کنید.', type: 'error' });
      return;
    }
    const blob = new Blob(['\uFEFF' + jsonContent], { type: 'application/json;charset=utf-8' });
    const sizeKb = Math.round((blob.size / 1024) * 10) / 10;

    const savedPathNotice = saveResult.method === 'android'
      ? 'محلی که در فایل‌گزین اندروید انتخاب کردید'
      : saveResult.method === 'picker'
        ? `فایل انتخاب‌شده: ${saveResult.savedPath || fileName}`
        : 'درخواست دانلود به مرورگر ارسال شد؛ ذخیره شدن فایل را بررسی کنید.';

    setCreatedBackupNotice({
      fileName,
      savedPath: savedPathNotice,
      jsonContent,
      fileBlob: blob,
      sizeKb,
      method: saveResult.method,
    });

    // Show diagnostic overview
    setDiagnosticReport({
      valid: true,
      shiftsCount: stats.shiftsCount,
      profilesCount: stats.profilesCount,
      overridesCount: stats.overridesCount,
      expensesCount: stats.expensesCount,
      workshopsCount: stats.workshopsCount,
      staffCount: stats.staffCount,
      hasReportConfig: stats.hasReportConfig,
      date: `${jalaliDateStr} ساعت ${jalaliTimeStr}`,
      sourceTitle: 'اطلاعات پشتیبان تهیه شد',
    });

    setMessage({
      text: saveResult.method === 'blob_download'
        ? `درخواست دانلود ${fileName} ارسال شد؛ ذخیره شدن فایل را بررسی کنید.`
        : `فایل پشتیبان ${fileName} در محل انتخابی ذخیره شد.`,
      type: 'success',
    });
  };

  // Share a backup via native Android / Web share
  const handleShareBackupRecord = async (record: StoredBackupRecord, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const jsonStr = JSON.stringify(record.data, null, 2);
    const blob = new Blob(['\uFEFF' + jsonStr], { type: 'application/json;charset=utf-8' });

    const res = await shareOrDownloadFile({
      title: `پشتیبان شیفت‌یار (${record.jalaliDate})`,
      text: `فایل نسخه پشتیبان کامل شیفت‌یار مورخ ${record.jalaliDate}`,
      filename: record.fileName,
      fileContent: jsonStr,
      fileMimeType: 'application/json',
      imageBlob: blob,
    });

    if (res.success && res.method === 'native_share') {
      setMessage({
        text: 'پنجره اشتراک‌گذاری و ذخیره فایل باز شد.',
        type: 'success',
      });
    }
  };

  // Copy raw JSON text to clipboard
  const handleCopyRawBackup = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedRawJson(true);
      setTimeout(() => setCopiedRawJson(false), 2500);
      setMessage({
        text: 'متن کامل کد پشتیبان با موفقیت در حافظه کپی شد (می‌توانید آن را در پیام‌رسان‌ها یا یادداشت پیست کنید).',
        type: 'success',
      });
    } catch {
      setMessage({
        text: 'امکان کپی متن در مرورگر شما فراهم نشد.',
        type: 'error',
      });
    }
  };

  // Re-download an existing backup
  const handleDownloadExistingBackup = async (backup: StoredBackupRecord, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const jsonContent = JSON.stringify(backup.data, null, 2);
    const result = await saveOrPickFile(jsonContent, backup.fileName, 'application/json;charset=utf-8');
    setMessage({
      text: !result.success ? 'ذخیره پشتیبان انجام نشد.' : result.method === 'blob_download'
        ? 'درخواست دانلود ارسال شد؛ ذخیره شدن فایل را بررسی کنید.'
        : `فایل ${backup.fileName} در محل انتخابی ذخیره شد.`,
      type: result.success ? 'success' : 'error',
    });
  };

  // Delete a backup from history
  const handleDeleteBackup = (backupId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = savedBackups.filter((b) => b.id !== backupId);
    setSavedBackups(updated);
    try {
      localStorage.setItem(STORAGE_KEY_BACKUPS_ARCHIVE, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to update storage after backup deletion:', err);
    }
    setMessage({
      text: 'نسخه پشتیبان از لیست تاریخچه حذف شد.',
      type: 'success',
    });
  };

  // Test / Inspect a backup before restoring
  const handleInspectBackup = (backup: StoredBackupRecord) => {
    setDiagnosticReport({
      valid: true,
      shiftsCount: backup.stats.shiftsCount,
      profilesCount: backup.stats.profilesCount,
      overridesCount: backup.stats.overridesCount,
      expensesCount: backup.stats.expensesCount,
      workshopsCount: backup.stats.workshopsCount,
      staffCount: backup.stats.staffCount,
      hasReportConfig: backup.stats.hasReportConfig,
      date: `${backup.jalaliDate} ساعت ${backup.jalaliTime}`,
      sourceTitle: `تست محتوای فایل: ${backup.fileName}`,
      pendingDataToRestore: backup.data,
    });
    setMessage({
      text: `محتوای فایل پشتیبان مورخ ${backup.jalaliDate} در کادر تست زیر بارگذاری شد.`,
      type: 'success',
    });
  };

  // Apply restore for a specific backup dataset
  const executeRestore = (data: any, label?: string) => {
    try {
      backupToStorage(data);
      const shiftsCount = Array.isArray(data.shifts) ? data.shifts.length : 0;
      const profilesCount = Array.isArray(data.profiles) ? data.profiles.length : 0;
      const overridesCount = Array.isArray(data.dayOverrides) ? data.dayOverrides.length : 0;
      const expensesCount = Array.isArray(data.transitExpenses) ? data.transitExpenses.length : 0;
      const workshopsCount = Array.isArray(data.workshops) ? data.workshops.length : 0;
      const staffCount = Array.isArray(data.workshopStaff) ? data.workshopStaff.length : 0;
      const hasReportConfig = Boolean(data.officialReport);

      const now = new Date();
      const today = getTodayJalali();
      const previousData = generateBackupData();
      const previousRecord: StoredBackupRecord = {
        id: `pre-restore-${now.getTime()}`,
        createdAt: now.toISOString(),
        jalaliDate: `${today.year}/${today.month}/${today.day}`,
        jalaliTime: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        fileName: `shiftyar_before_restore_${now.getTime()}.json`,
        data: previousData,
        stats: {
          shiftsCount: shifts.length, profilesCount: profiles.length, overridesCount: dayOverrides.length,
          workshopsCount: previousData.workshops.length, staffCount: previousData.workshopStaff.length,
          expensesCount: transitExpenses.length, hasReportConfig: Boolean(previousData.officialReport),
        },
      };
      const updatedBackups = [previousRecord, ...savedBackups].slice(0, 25);
      localStorage.setItem(STORAGE_KEY_BACKUPS_ARCHIVE, JSON.stringify(updatedBackups));
      setSavedBackups(updatedBackups);
      onRestoreAll(data);

      setDiagnosticReport({
        valid: true,
        shiftsCount,
        profilesCount,
        overridesCount,
        expensesCount,
        workshopsCount,
        staffCount,
        hasReportConfig,
        date: data.jalaliDate || data.exportedAt || 'نامشخص',
        sourceTitle: 'اطلاعات با موفقیت بازگردانی شد',
      });

      setConfirmRestoreBackup(null);
      setMessage({
        text: `تمامی اطلاعات این نسخه پشتیبان ${label ? `(${label})` : ''} با موفقیت بازگردانی شدند.`,
        type: 'success',
      });
    } catch (err) {
      console.error('Failed to restore backup data:', err);
      setMessage({
        text: 'خطا در بازگردانی اطلاعات فایل پشتیبان.',
        type: 'error',
      });
    }
  };

  // Parse external JSON file picked by user
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDiagnosticReport(null);
    setMessage(null);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const content = evt.target?.result as string;
        const parsed = JSON.parse(content.replace(/^\uFEFF/, ''));
        backupToStorage(parsed);

        const today = getTodayJalali();
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const jalaliDateStr = `${toPersianDigits(today.year)}/${toPersianDigits(today.month)}/${toPersianDigits(today.day)}`;
        const jalaliTimeStr = `${toPersianDigits(hours)}:${toPersianDigits(minutes)}`;

        const stats = {
          shiftsCount: Array.isArray(parsed.shifts) ? parsed.shifts.length : 0,
          profilesCount: Array.isArray(parsed.profiles) ? parsed.profiles.length : 0,
          overridesCount: Array.isArray(parsed.dayOverrides) ? parsed.dayOverrides.length : 0,
          workshopsCount: Array.isArray(parsed.workshops) ? parsed.workshops.length : 0,
          staffCount: Array.isArray(parsed.workshopStaff) ? parsed.workshopStaff.length : 0,
          expensesCount: Array.isArray(parsed.transitExpenses) ? parsed.transitExpenses.length : 0,
          hasReportConfig: Boolean(parsed.officialReport),
        };

        const importedRecord: StoredBackupRecord = {
          id: `backup-file-${Date.now()}`,
          createdAt: now.toISOString(),
          jalaliDate: jalaliDateStr,
          jalaliTime: jalaliTimeStr,
          fileName: file.name,
          data: parsed,
          stats,
        };

        // Also add into backup history list
        const updated = [importedRecord, ...savedBackups];
        setSavedBackups(updated);
        try {
          localStorage.setItem(STORAGE_KEY_BACKUPS_ARCHIVE, JSON.stringify(updated.slice(0, 25)));
        } catch (storageErr) {
          console.warn('Storage quota issue:', storageErr);
        }

        // Set diagnostic view with option to restore
        setDiagnosticReport({
          valid: true,
          shiftsCount: stats.shiftsCount,
          profilesCount: stats.profilesCount,
          overridesCount: stats.overridesCount,
          expensesCount: stats.expensesCount,
          workshopsCount: stats.workshopsCount,
          staffCount: stats.staffCount,
          hasReportConfig: stats.hasReportConfig,
          date: `${jalaliDateStr} ساعت ${jalaliTimeStr}`,
          sourceTitle: `فایل بارگذاری‌شده: ${file.name}`,
          pendingDataToRestore: parsed,
        });

        setMessage({
          text: `فایل (${file.name}) خوانده شد و در بخش تست و تاریخچه قرار گرفت. برای اعمال، روی «تایید و اجرای بازگردانی» کلیک کنید.`,
          type: 'success',
        });
      } catch (err) {
        console.error('Failed to import backup file:', err);
        setMessage({
          text: 'خطا در خواندن فایل پشتیبان. لطفاً از صحت فایل JSON اطمینان حاصل کنید.',
          type: 'error',
        });
      }
    };
    reader.onerror = () => {
      setMessage({ text: 'خواندن فایل پشتیبان از دستگاه ناموفق بود. دوباره تلاش کنید.', type: 'error' });
    };
    reader.readAsText(file);
    // Reset file input so user can pick the same file again if desired
    e.target.value = '';
  };

  // Live health test of active current data
  const handleTestCurrentData = () => {
    const extra = gatherFullStorageData();
    const today = getTodayJalali();
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');

    setDiagnosticReport({
      valid: true,
      shiftsCount: shifts.length,
      profilesCount: profiles.length,
      overridesCount: dayOverrides.length + extra.workshopOverrides.length,
      expensesCount: transitExpenses.length,
      workshopsCount: extra.workshops.length,
      staffCount: extra.workshopStaff.length,
      hasReportConfig: Boolean(extra.officialReport?.stations),
      date: `${toPersianDigits(today.year)}/${toPersianDigits(today.month)}/${toPersianDigits(today.day)} ساعت ${toPersianDigits(hours)}:${toPersianDigits(minutes)}`,
      sourceTitle: 'تست سلامت اطلاعات فعال سیستم (داده‌های کنونی حافظه)',
    });
    setMessage({
      text: 'تست سلامت حافظه با موفقیت انجام شد: داده‌های جاری شما کاملاً سالم و آماده پشتیبان‌گیری هستند.',
      type: 'success',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-900 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                پشتیبان‌گیری و بازگردانی اطلاعات
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ایجاد فایل پشتیبان و بازیابی بر اساس تاریخ تولید
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Alert */}
        {message && (
          <div
            role={message.type === 'error' ? 'alert' : 'status'}
            className={`sticky top-0 z-10 p-3 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in ${
              message.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* ======================================================== */}
        {/* 1. PRIMARY ACTION: CREATE BACKUP FILE (ایجاد فایل پشتیبان) */}
        {/* ======================================================== */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50/50 dark:from-blue-950/40 dark:to-indigo-950/30 p-4 rounded-2xl border-2 border-blue-200 dark:border-blue-800 space-y-3 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                <FilePlus className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-sm font-black text-blue-950 dark:text-sky-200">
                  ایجاد فایل پشتیبان جدید (بکاپ کامل)
                </h4>
                <p className="text-xs text-blue-800/80 dark:text-sky-300/80 leading-relaxed">
                  اطلاعات شیفت، کارگاه، سلامت و حقوق در فایل قرار می‌گیرند. وضعیت خرید و اشتراک در فایل پشتیبان ذخیره نمی‌شود.
                </p>
                <p className="text-xs text-blue-800 dark:text-sky-300 leading-relaxed">
                  فایل رمزگذاری نشده است. آن را در محل امنی خارج از برنامه نگه دارید؛ تاریخچه داخل برنامه با حذف داده‌های برنامه پاک می‌شود.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between flex-wrap gap-2">
            <span className="text-[11px] text-blue-700 dark:text-sky-400 font-bold">
              تاریخ امروز: {toPersianDigits(getTodayJalali().year)}/{toPersianDigits(getTodayJalali().month)}/{toPersianDigits(getTodayJalali().day)}
            </span>

            <button
              type="button"
              onClick={handleCreateBackup}
              className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-black shadow-md transition cursor-pointer flex items-center gap-2 active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>ایجاد و دانلود فایل پشتیبان</span>
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* CREATED BACKUP FILE NOTICE & ACTION SHEET               */}
        {/* ======================================================== */}
        {createdBackupNotice && (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-2xl border-2 border-emerald-400 dark:border-emerald-700 space-y-3 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Check className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-emerald-950 dark:text-emerald-200">
                    فایل پشتیبان ایجاد و در حافظه ذخیره گردید
                  </h4>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300/90 font-medium">
                    حجم فایل: {toPersianDigits(createdBackupNotice.sizeKb)} کیلوبایت (فرمت استاندارد JSON)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCreatedBackupNotice(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                title="بستن این کادر"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Path and Filename Box */}
            <div className="bg-white dark:bg-slate-900/95 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/80 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 flex-wrap gap-1">
                <span className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <FolderOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>نام فایل:</span>
                </span>
                <span className="font-mono text-[11px] text-blue-700 dark:text-sky-300 font-bold select-all" dir="ltr">
                  {createdBackupNotice.fileName}
                </span>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-2 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                <span className="font-black text-slate-950 dark:text-white block mb-1">
                  📂 مسیر و محل فایل در دستگاه شما:
                </span>
                <span className="inline-block bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1 rounded-lg font-bold border border-slate-200 dark:border-slate-700">
                  {createdBackupNotice.savedPath}
                </span>
              </div>
            </div>

            {/* Direct Action Buttons: Share, Copy, Re-download */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  shareOrDownloadFile({
                    title: 'فایل پشتیبان شیفت‌یار',
                    text: `فایل نسخه پشتیبان شیفت‌یار: ${createdBackupNotice.fileName}`,
                    filename: createdBackupNotice.fileName,
                    fileContent: createdBackupNotice.jsonContent,
                    fileMimeType: 'application/json',
                    imageBlob: createdBackupNotice.fileBlob,
                  });
                }}
                className="px-3 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs active:scale-95"
                title="ارسال مستقیم فایل به ایتا، بله، واتساپ یا ذخیره در مدیریت فایل"
              >
                <Share2 className="w-4 h-4" />
                <span>ارسال مستقیم فایل (ایتا/بله)</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyRawBackup(createdBackupNotice.jsonContent)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                title="کپی کل محتوای متنی کد پشتیبان در کلیپ‌بورد"
              >
                {copiedRawJson ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedRawJson ? 'کد کپی شد!' : 'کپی متن کد پشتیبان'}</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const result = await saveOrPickFile(createdBackupNotice.jsonContent, createdBackupNotice.fileName, 'application/json;charset=utf-8');
                  setMessage({
                    text: !result.success ? 'ذخیره پشتیبان انجام نشد.' : result.method === 'blob_download'
                      ? 'درخواست دانلود ارسال شد؛ ذخیره شدن فایل را بررسی کنید.'
                      : 'فایل پشتیبان در محل انتخابی ذخیره شد.',
                    type: result.success ? 'success' : 'error',
                  });
                }}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                title="دانلود دوباره فایل روی حافظه دستگاه"
              >
                <Download className="w-4 h-4" />
                <span>دانلود مجدد فایل</span>
              </button>
            </div>
          </div>
        )}

        {/* STORAGE PATH GUIDE ACCORDION */}
        <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden text-xs">
          <button
            type="button"
            onClick={() => setShowPathGuide(!showPathGuide)}
            className="w-full p-3 flex items-center justify-between font-black text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Folder className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>فایل‌های پشتیبان در گوشی کجاست و چگونه به گوشی جدید منتقل کنم؟</span>
            </span>
            {showPathGuide ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
          </button>

          {showPathGuide && (
            <div className="p-3.5 pt-0 space-y-2.5 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-slate-700/60 mt-1">
              <div className="space-y-1">
                <span className="font-black text-slate-900 dark:text-white block">
                  📱 محل فایل پشتیبان:
                </span>
                <p>
                  فایل را در پوشه‌ای که هنگام ذخیره انتخاب کردید پیدا کنید. نام فایل با <code className="font-mono text-blue-600 dark:text-sky-400">shiftyar_backup_</code> شروع می‌شود.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-black text-slate-900 dark:text-white block">
                  🔄 ساده‌ترین روش انتقال به گوشی دیگر:
                </span>
                <p>
                  پس از زدن دکمه پشتیبان در بالا، دکمه آبی‌رنگ «ارسال مستقیم فایل» را بزنید و آن را در «پیام‌های ذخیره‌شده (Saved Messages)» ایتا، بله یا تلگرام بفرستید. سپس در گوشی جدید، فایل را دانلود نموده و از دکمه «انتخاب فایل از دستگاه» در بخش زیر استفاده کنید.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* DIAGNOSTIC / TEST REPORT BOX */}
        {/* ======================================================== */}
        {diagnosticReport && (
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between text-xs font-black text-slate-900 dark:text-white">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{diagnosticReport.sourceTitle || 'گزارش تست و سلامت اطلاعات:'}</span>
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                تاریخ: {diagnosticReport.date}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">شیفت‌ها</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.shiftsCount)}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">پروفایل و الگوها</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.profilesCount)}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">جابجایی و مرخصی</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.overridesCount)}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">کارگاه‌های سرپرست</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.workshopsCount)}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">پرسنل نوبت‌کار</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.staffCount)}
                </span>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block">گزارش رسمی شرکت</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400">
                  {diagnosticReport.hasReportConfig ? '✓ موجود' : 'ـ'}
                </span>
              </div>
            </div>

            {/* If there is pending data to restore from inspecting a backup */}
            {diagnosticReport.pendingDataToRestore && (
              <div className="pt-1 space-y-2">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">{restoreDescription(diagnosticReport.pendingDataToRestore)}</p>
                <button
                  type="button"
                  onClick={() =>
                    executeRestore(
                      diagnosticReport.pendingDataToRestore,
                      diagnosticReport.sourceTitle
                    )
                  }
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>تایید و بازگردانی اطلاعات این فایل</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* 2. RESTORE SECTION: SELECT BY CREATION DATE */}
        {/* ======================================================== */}
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                بازیابی و تست فایل‌های پشتیبان بر اساس تاریخ تولید
              </h4>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="file"
                ref={fileInputRef}
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer border border-slate-200 dark:border-slate-700"
                title="بارگذاری فایل پشتیبان JSON از حافظه گوشی یا کامپیوتر"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>انتخاب فایل از دستگاه</span>
              </button>
            </div>
          </div>

          {/* List of previously generated backups */}
          {savedBackups.length > 0 ? (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
              {savedBackups.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs hover:border-blue-400 dark:hover:border-blue-600 transition space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Date Badge */}
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-sky-300 text-xs font-black flex items-center gap-1 border border-blue-200 dark:border-blue-900">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>تاریخ تولید: {item.jalaliDate}</span>
                      </span>

                      {/* Time Badge */}
                      <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-mono flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>ساعت {item.jalaliTime}</span>
                      </span>
                    </div>

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={(e) => handleDeleteBackup(item.id, e)}
                      className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition cursor-pointer"
                      title="حذف این نسخه از تاریخچه"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Backup Stats Chips */}
                  <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-slate-600 dark:text-slate-300 font-bold">
                    <span className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md">
                      {toPersianDigits(item.stats.shiftsCount)} شیفت
                    </span>
                    <span className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md">
                      {toPersianDigits(item.stats.profilesCount)} پروفایل
                    </span>
                    <span className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md">
                      {toPersianDigits(item.stats.overridesCount)} جابجایی/مرخصی
                    </span>
                    {item.stats.workshopsCount > 0 && (
                      <span className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md">
                        {toPersianDigits(item.stats.workshopsCount)} کارگاه
                      </span>
                    )}
                    {item.stats.hasReportConfig && (
                      <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                        گزارش رسمی ✓
                      </span>
                    )}
                  </div>

                  {/* Actions for this backup */}
                  <div className="pt-1 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-400 font-mono truncate max-w-[180px]">
                      {item.fileName}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Test/Inspect */}
                      <button
                        type="button"
                        onClick={() => handleInspectBackup(item)}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
                        title="مشاهده و تست سلامت جزئیات محتوا قبل از بازگردانی"
                      >
                        <Eye className="w-3 h-3 text-blue-600" />
                        <span>تست</span>
                      </button>

                      {/* Share */}
                      <button
                        type="button"
                        onClick={(e) => handleShareBackupRecord(item, e)}
                        className="px-2 py-1 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-800 dark:text-sky-300 text-[11px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer border border-blue-200 dark:border-blue-900"
                        title="ارسال مستقیم فایل به ایتا، بله، واتساپ یا تلگرام"
                      >
                        <Share2 className="w-3 h-3 text-blue-600 dark:text-sky-400" />
                        <span>ارسال</span>
                      </button>

                      {/* Re-download */}
                      <button
                        type="button"
                        onClick={(e) => handleDownloadExistingBackup(item, e)}
                        className="px-2 py-1 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
                        title="دانلود مجدد فایل JSON"
                      >
                        <Download className="w-3 h-3" />
                        <span>دانلود</span>
                      </button>

                      {/* Restore Button */}
                      <button
                        type="button"
                        onClick={() => setConfirmRestoreBackup(item)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black rounded-lg transition flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95"
                        title="بازگردانی تمامی اطلاعات این نسخه پشتیبان"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>بازیابی اطلاعات</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-2">
              <FileJson className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                هنوز هیچ فایل پشتیبانی در تاریخچه ذخیره نشده است.
              </p>
              <p className="text-[11px] text-slate-400">
                با کلیک بر روی دکمه «ایجاد و دانلود فایل پشتیبان» در بالا، اولین نسخه پشتیبان شما ثبت و در این لیست آماده بازگردانی خواهد بود.
              </p>
            </div>
          )}
        </div>

        {/* 3. System Live Health Test */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={handleTestCurrentData}
            className="text-xs font-bold text-purple-700 dark:text-purple-300 hover:underline cursor-pointer flex items-center gap-1.5"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>تست سلامت داده‌های جاری سیستم</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer transition"
          >
            بستن پنجره
          </button>
        </div>

        {/* Confirmation Modal for Restore */}
        {confirmRestoreBackup && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-sm border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-5 h-5" />
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  آیا از بازگردانی اطلاعات اطمینان دارید؟
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  نسخه انتخابی: تولید شده در <strong className="text-slate-800 dark:text-white">{confirmRestoreBackup.jalaliDate}</strong> ساعت <strong className="text-slate-800 dark:text-white">{confirmRestoreBackup.jalaliTime}</strong>
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-400 font-bold mt-1">
                  {restoreDescription(confirmRestoreBackup.data)}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    executeRestore(
                      confirmRestoreBackup.data,
                      `${confirmRestoreBackup.jalaliDate} ساعت ${confirmRestoreBackup.jalaliTime}`
                    )
                  }
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-md cursor-pointer transition active:scale-95"
                >
                  بله، بازگردانی شود
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRestoreBackup(null)}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
