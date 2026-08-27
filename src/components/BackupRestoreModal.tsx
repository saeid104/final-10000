import React, { useState, useRef } from 'react';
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
} from 'lucide-react';
import {
  Shift,
  ShiftProfile,
  DayOverride,
  GroupRosterConfig,
  AppSettings,
  TransitServiceInfo,
  TransitExpense,
} from '../types';
import { getTodayJalali, toPersianDigits } from '../utils/jalali';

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
  if (!isOpen) return null;

  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportBackup = () => {
    const today = getTodayJalali();
    const backupData = {
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
      jalaliDate: `${today.year}-${today.month}-${today.day}`,
      shifts,
      profiles,
      dayOverrides,
      rosterConfig,
      settings,
      transitExpenses,
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `shiftyar_backup_${today.year}_${today.month}_${today.day}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setMessage({
      text: 'فایل پشتیبان با موفقیت دانلود شد. آن را در محل امنی ذخیره کنید.',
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

        if (!parsed || typeof parsed !== 'object') {
          throw new Error('فرمت فایل معتبر نیست.');
        }

        onRestoreAll({
          shifts: Array.isArray(parsed.shifts) ? parsed.shifts : undefined,
          profiles: Array.isArray(parsed.profiles) ? parsed.profiles : undefined,
          dayOverrides: Array.isArray(parsed.dayOverrides) ? parsed.dayOverrides : undefined,
          rosterConfig: parsed.rosterConfig ? parsed.rosterConfig : undefined,
          settings: parsed.settings ? parsed.settings : undefined,
          transitExpenses: Array.isArray(parsed.transitExpenses) ? parsed.transitExpenses : undefined,
        });

        setMessage({
          text: 'تمامی اطلاعات و تنظیمات با موفقیت از فایل پشتیبان بازگردانی شدند.',
          type: 'success',
        });
      } catch (err) {
        console.error('Failed to import backup:', err);
        setMessage({
          text: 'خطا در خواندن فایل پشتیبان. لطفاً از صحت فایل انتخابی مطمئن شوید.',
          type: 'error',
        });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-sky-300 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                پشتیبان‌گیری و بازیابی داده‌ها
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                انتقال داده‌ها به گوشی جدید یا نگهداری فایل آفلاین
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

        {/* Statistics of Current Data */}
        <div className="bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-center">
          <div>
            <span className="text-[10px] text-slate-400 block">پروفایل‌ها</span>
            <span className="text-sm font-black text-slate-800 dark:text-slate-100">
              {toPersianDigits(profiles.length)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block">جابجایی و مرخصی</span>
            <span className="text-sm font-black text-slate-800 dark:text-slate-100">
              {toPersianDigits(dayOverrides.length)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block">هزینه‌های اسنپ</span>
            <span className="text-sm font-black text-slate-800 dark:text-slate-100">
              {toPersianDigits(transitExpenses.length)}
            </span>
          </div>
        </div>

        {/* Action Blocks */}
        <div className="space-y-3">
          {/* Export Button */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-sky-300 flex items-center justify-center">
                <Download className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                  دریافت فایل پشتیبان
                </h4>
                <p className="text-[10px] text-slate-400">
                  خروجی کامل از تمام شیفت‌ها، الگوها و هزینه‌ها
                </p>
              </div>
            </div>

            <button
              onClick={handleExportBackup}
              className="px-3.5 py-2 rounded-xl bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-black shadow-md hover:opacity-90 transition cursor-pointer"
            >
              دانلود فایل پشتیبان
            </button>
          </div>

          {/* Import Button */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
                <Upload className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                  بازیابی فایل پشتیبان
                </h4>
                <p className="text-[10px] text-slate-400">
                  بارگذاری فایل ذخیره‌شده قبلی برای بازنشانی اطلاعات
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

            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black shadow-md hover:bg-emerald-500 transition cursor-pointer"
            >
              انتخاب فایل پشتیبان
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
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
