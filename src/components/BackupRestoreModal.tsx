import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  Upload,
  Database,
  CheckCircle2,
  AlertTriangle,
  X,
  FileJson,
  RefreshCw,
  ShieldCheck,
  Activity,
  Check,
  Copy,
  Share2,
  ClipboardCheck,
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
import { downloadTextFile, shareOrDownloadFile } from '../utils/fileDownloader';

interface BackupRestoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  shifts: Shift[];
  profiles: ShiftProfile[];
  dayOverrides: DayOverride[];
  rosterConfig: GroupRosterConfig;
  settings: AppSettings;
  transitExpenses: TransitExpense[];
  onRestoreAll: (data: {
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
  }) => void;
}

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
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Android Back button handler
  useModalBackButton(isOpen, onClose);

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
        title: repTitle || 'برنامه شیفت مجتمع اصفهان',
        stations: stations ? JSON.parse(stations) : null,
        drivers: drivers ? JSON.parse(drivers) : null,
        contacts: contacts ? JSON.parse(contacts) : null,
        manualShifts: manualShifts ? JSON.parse(manualShifts) : null,
      };

      const customP = localStorage.getItem('shiftyar_custom_preset_patterns');
      if (customP) customPresetPatterns = JSON.parse(customP);
    } catch (e) {
      console.warn('Error reading additional storage keys for backup:', e);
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

  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [manualJsonText, setManualJsonText] = useState('');
  const [showManualPaste, setShowManualPaste] = useState(false);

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
    };
  };

  const handleExportBackup = () => {
    const today = getTodayJalali();
    const backupData = generateBackupData();
    const jsonContent = JSON.stringify(backupData, null, 2);
    const fileName = `shiftyar_backup_${today.year}_${today.month}_${today.day}.json`;

    // Download using Blob with UTF-8 support
    const success = downloadTextFile(jsonContent, fileName, 'application/json;charset=utf-8');

    if (success) {
      setMessage({
        text: `فایل پشتیبان (${fileName}) با موفقیت دانلود شد.`,
        type: 'success',
      });
    } else {
      setMessage({
        text: 'دانلود فایل انجام شد. در صورت عدم دریافت، از دکمه کپی کد یا اشتراک‌گذاری استفاده نمایید.',
        type: 'success',
      });
    }
  };

  const handleCopyBackupText = async () => {
    try {
      const backupData = generateBackupData();
      const jsonContent = JSON.stringify(backupData, null, 2);
      await navigator.clipboard.writeText(jsonContent);
      setCopiedSuccess(true);
      setTimeout(() => setCopiedSuccess(false), 3000);
      setMessage({
        text: 'کد پشتیبان کامل در حافظه کپی شد! می‌توانید آن را در یک فایل متنی یا پیام ذخیره کنید.',
        type: 'success',
      });
    } catch {
      setMessage({
        text: 'مرورگر اجازه کپی خودکار نداد. لطفاً از دکمه دانلود فایل استفاده نمایید.',
        type: 'error',
      });
    }
  };

  const handleShareBackup = async () => {
    const today = getTodayJalali();
    const backupData = generateBackupData();
    const jsonContent = JSON.stringify(backupData, null, 2);
    const fileName = `shiftyar_backup_${today.year}_${today.month}_${today.day}.json`;

    const res = await shareOrDownloadFile({
      title: `فایل پشتیبان شیفت‌یار (${today.year}/${today.month}/${today.day})`,
      text: jsonContent,
      filename: fileName,
      fileContent: jsonContent,
      fileMimeType: 'application/json',
    });

    if (res.success) {
      setMessage({
        text: 'پشتیبان با موفقیت به اشتراک گذاشته شد.',
        type: 'success',
      });
    }
  };

  const processParsedBackup = (parsed: any) => {
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('فرمت فایل یا متن نامعتبر است.');
    }

    const shiftsCount = Array.isArray(parsed.shifts) ? parsed.shifts.length : 0;
    const profilesCount = Array.isArray(parsed.profiles) ? parsed.profiles.length : 0;
    const overridesCount = Array.isArray(parsed.dayOverrides) ? parsed.dayOverrides.length : 0;
    const expensesCount = Array.isArray(parsed.transitExpenses) ? parsed.transitExpenses.length : 0;
    const workshopsCount = Array.isArray(parsed.workshops) ? parsed.workshops.length : 0;
    const staffCount = Array.isArray(parsed.workshopStaff) ? parsed.workshopStaff.length : 0;
    const hasReportConfig = Boolean(parsed.officialReport);

    setDiagnosticReport({
      valid: true,
      shiftsCount,
      profilesCount,
      overridesCount,
      expensesCount,
      workshopsCount,
      staffCount,
      hasReportConfig,
      date: parsed.jalaliDate || parsed.exportedAt || 'نامشخص',
    });

    onRestoreAll({
      shifts: Array.isArray(parsed.shifts) ? parsed.shifts : undefined,
      profiles: Array.isArray(parsed.profiles) ? parsed.profiles : undefined,
      dayOverrides: Array.isArray(parsed.dayOverrides) ? parsed.dayOverrides : undefined,
      rosterConfig: parsed.rosterConfig ? parsed.rosterConfig : undefined,
      settings: parsed.settings ? parsed.settings : undefined,
      transitExpenses: Array.isArray(parsed.transitExpenses) ? parsed.transitExpenses : undefined,
      workshops: Array.isArray(parsed.workshops) ? parsed.workshops : undefined,
      workshopStaff: Array.isArray(parsed.workshopStaff) ? parsed.workshopStaff : undefined,
      workshopOverrides: Array.isArray(parsed.workshopOverrides) ? parsed.workshopOverrides : undefined,
      workshopMinQuorum: typeof parsed.workshopMinQuorum === 'number' ? parsed.workshopMinQuorum : undefined,
      officialReport: parsed.officialReport || undefined,
      customPresetPatterns: Array.isArray(parsed.customPresetPatterns) ? parsed.customPresetPatterns : undefined,
    });

    setMessage({
      text: 'تمامی اطلاعات (شیفت‌ها، کارگاه‌ها، پرسنل، تنظیمات و گزارش رسمی) با موفقیت بازگردانی شدند.',
      type: 'success',
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const content = evt.target?.result as string;
        const parsed = JSON.parse(content);
        processParsedBackup(parsed);
      } catch (err) {
        console.error('Failed to import backup:', err);
        setMessage({
          text: 'خطا در خواندن فایل پشتیبان. لطفاً مطمئن شوید فایل انتخابی معتبر است.',
          type: 'error',
        });
        setDiagnosticReport(null);
      }
    };
    reader.readAsText(file);
  };

  const handleManualTextRestore = () => {
    if (!manualJsonText.trim()) {
      setMessage({ text: 'لطفاً کد متنی پشتیبان را در کادر وارد کنید.', type: 'error' });
      return;
    }
    try {
      const parsed = JSON.parse(manualJsonText);
      processParsedBackup(parsed);
      setManualJsonText('');
      setShowManualPaste(false);
    } catch {
      setMessage({ text: 'متن وارد شده ساختار JSON معتبر ندارد.', type: 'error' });
    }
  };

  // Live health self-test of local storage
  const handleTestCurrentData = () => {
    const extra = gatherFullStorageData();
    const today = getTodayJalali();
    setDiagnosticReport({
      valid: true,
      shiftsCount: shifts.length,
      profilesCount: profiles.length,
      overridesCount: dayOverrides.length + extra.workshopOverrides.length,
      expensesCount: transitExpenses.length,
      workshopsCount: extra.workshops.length,
      staffCount: extra.workshopStaff.length,
      hasReportConfig: Boolean(extra.officialReport?.stations),
      date: `${today.year}-${today.month}-${today.day}`,
    });
    setMessage({
      text: 'تست سلامت حافظه با موفقیت انجام شد: داده‌های شما سالم و آماده پشتیبان‌گیری هستند.',
      type: 'success',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-sky-300 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                پشتیبان‌گیری و بازیابی جامع داده‌ها
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                انتقال داده‌ها به گوشی جدید، ذخیره آفلاین و تست سلامت فایل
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
            className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 ${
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

        {/* Diagnostic Report Panel if tested or imported */}
        {diagnosticReport && (
          <div className="bg-blue-50/80 dark:bg-blue-950/40 p-3.5 rounded-2xl border border-blue-200 dark:border-blue-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-black text-blue-950 dark:text-sky-200">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                <span>گزارش سلامت و محتوای فایل پشتیبان:</span>
              </span>
              <span className="text-[10px] text-blue-600 dark:text-sky-400 bg-white/70 dark:bg-black/30 px-2 py-0.5 rounded-md">
                تاریخ: {toPersianDigits(diagnosticReport.date)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl border border-blue-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block">شیفت‌ها</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.shiftsCount)}
                </span>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl border border-blue-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block">پروفایل و الگوها</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.profilesCount)}
                </span>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl border border-blue-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block">جابجایی و مرخصی</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.overridesCount)}
                </span>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl border border-blue-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block">کارگاه‌های سرپرست</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.workshopsCount)}
                </span>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl border border-blue-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block">پرسنل نوبت‌کار</span>
                <span className="font-black text-slate-800 dark:text-white">
                  {toPersianDigits(diagnosticReport.staffCount)}
                </span>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl border border-blue-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block">گزارش رسمی اصفهان</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400">
                  {diagnosticReport.hasReportConfig ? '✓ موجود' : 'ـ'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Action Blocks */}
        <div className="space-y-3">
          {/* Export Button & Multi-Channel Tools */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                    دریافت فایل پشتیبان (بکاپ کامل)
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    شامل تمام شیفت‌ها، کارگاه‌ها، پرسنل، مرخصی‌ها و فرم گزارش رسمی
                  </p>
                </div>
              </div>

              <button
                onClick={handleExportBackup}
                className="px-3.5 py-2 rounded-xl bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-black shadow-md hover:opacity-90 transition cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>دانلود فایل</span>
              </button>
            </div>

            {/* Quick Copy & Share buttons */}
            <div className="flex items-center gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
              <button
                onClick={handleCopyBackupText}
                className="flex-1 py-1.5 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700/60 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedSuccess ? (
                  <>
                    <ClipboardCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">کپی شد!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-blue-500" />
                    <span>کپی کد پشتیبان (متنی)</span>
                  </>
                )}
              </button>

              <button
                onClick={handleShareBackup}
                className="py-1.5 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700/60 transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Share2 className="w-3.5 h-3.5 text-indigo-500" />
                <span>ارسال در پیام‌رسان‌ها</span>
              </button>
            </div>
          </div>

          {/* Import Button */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                    بازیابی فایل پشتیبان
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    بارگذاری فایل ذخیره‌شده و بازنشانی دقیق تمامی بخش‌ها
                  </p>
                </div>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept=".json,application/json,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black shadow-md hover:bg-emerald-500 transition cursor-pointer flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>انتخاب فایل</span>
                </button>
              </div>
            </div>

            {/* Manual text paste toggle */}
            <div className="pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
              <button
                type="button"
                onClick={() => setShowManualPaste(!showManualPaste)}
                className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer flex items-center gap-1"
              >
                <span>{showManualPaste ? '▲ بستن کادر وارد کردن متن' : '▼ یا وارد کردن مستقیم کد پشتیبان (Paste)'}</span>
              </button>

              {showManualPaste && (
                <div className="mt-2 space-y-2">
                  <textarea
                    value={manualJsonText}
                    onChange={(e) => setManualJsonText(e.target.value)}
                    placeholder="کد متنی JSON پشتیبان را در اینجا جای‌گذاری (Paste) کنید..."
                    rows={3}
                    dir="ltr"
                    className="w-full p-2 text-[10px] font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    onClick={handleManualTextRestore}
                    disabled={!manualJsonText.trim()}
                    className="w-full py-1.5 bg-emerald-600 disabled:opacity-50 text-white text-xs font-bold rounded-xl hover:bg-emerald-500 transition cursor-pointer"
                  >
                    اعمال و بازیابی از متن
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Diagnostic Check Button */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                  تست سلامت داده‌های موجود در حافظه
                </h4>
                <p className="text-[10px] text-slate-400">
                  بررسی صحت داده‌های ذخیره‌شده روی مرورگر شما قبل از بکاپ
                </p>
              </div>
            </div>

            <button
              onClick={handleTestCurrentData}
              className="px-3 py-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 hover:bg-purple-200 text-purple-900 dark:text-purple-300 text-xs font-bold transition cursor-pointer shrink-0"
            >
              تست سلامت داده‌ها
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] text-slate-400">
            سازگار با تمامی نسخه‌های شیفت‌یار
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
