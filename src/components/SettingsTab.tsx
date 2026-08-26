import React, { useState } from 'react';
import {
  Moon,
  Sun,
  Calendar,
  Database,
  Trash2,
  Info,
  Layers,
  Github,
  Check,
  AlertTriangle,
  BellRing,
  Image as ImageIcon,
  Users2,
  RefreshCw,
  Sparkles,
  Smartphone,
  Copy,
  Bus,
} from 'lucide-react';
import { AppSettings } from '../types';
import { toPersianDigits } from '../utils/jalali';

interface SettingsTabProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onOpenGithubGuide: () => void;
  onOpenAlarms: () => void;
  onOpenShareSchedule: () => void;
  onOpenShiftCompare: () => void;
  onOpenBackupRestore: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  onUpdateSettings,
  onLoadSampleData,
  onClearAllData,
  onOpenGithubGuide,
  onOpenAlarms,
  onOpenShareSchedule,
  onOpenShiftCompare,
  onOpenBackupRestore,
}) => {
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showSampleConfirm, setShowSampleConfirm] = useState(false);
  const [copiedName, setCopiedName] = useState<string | null>(null);

  const suggestedNames = [
    { title: 'یارشیفت (ShiftYar)', desc: 'نام فعلی و بسیار رند، صمیمی و ماندگار برای شیفت‌کاران' },
    { title: 'نوبت‌یار (NobatYar)', desc: 'ایرانی اصیل، رسمی و مناسب شرکت‌ها و بیمارستان‌ها' },
    { title: 'شیفت‌پلاس (ShiftPlus)', desc: 'مدرن و القاکننده امکانات فراتر از تقویم معمولی' },
    { title: 'ریتم‌کار (RhythmKar)', desc: 'اشاره به ریتم منظم چرخه کار و استراحت بدن' },
    { title: 'پایش‌شیفت (Payesh Shift)', desc: 'مناسب بخش‌های صنعتی، پتروشیمی، نفت و فولاد' },
    { title: 'شیفتانو (Shiftano)', desc: 'جذاب، جوان‌پسند و استارتاپی' },
  ];

  const handleCopyName = (name: string) => {
    navigator.clipboard.writeText(name);
    setCopiedName(name);
    setTimeout(() => setCopiedName(null), 2000);
  };

  return (
    <div className="space-y-5 pb-20 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          تنظیمات و ابزارهای پیشرفته
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          پیکربندی آلارم، خروجی پوستر، تطبیق شیفت، پشتیبان‌گیری و مدیریت برنامه
        </p>
      </div>

      {/* Quick Action Tools Hub */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <h3 className="text-xs font-black text-blue-900 dark:text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>جعبه ابزار هوشمند</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Smart Shift Alarms */}
          <button
            onClick={onOpenAlarms}
            className="flex items-center justify-between p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-100 dark:border-blue-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm">
                <BellRing className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  آلارم و زنگ بیدارباش
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  تنظیم هوشمند ساعت زنگ بر اساس شیفت فردا
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-blue-800 dark:text-sky-400">تنظیم</span>
          </button>

          {/* Share Monthly Poster */}
          <button
            onClick={onOpenShareSchedule}
            className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-100 dark:border-emerald-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-sm">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  پوستر تصویر برای ایتا/واتساپ
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  خروجی عکس باکیفیت تقویم ماهانه
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">خروجی</span>
          </button>

          {/* Compare Dual Shifts */}
          <button
            onClick={onOpenShiftCompare}
            className="flex items-center justify-between p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-100 dark:border-purple-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-purple-600 text-white shadow-sm">
                <Users2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  تطبیق شیفت با همسر/همکار
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  یافتن روزهای تعطیل مشترک مسافرت
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-purple-600 dark:text-purple-400">مقایسه</span>
          </button>

          {/* Backup & Restore */}
          <button
            onClick={onOpenBackupRestore}
            className="flex items-center justify-between p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-100 dark:border-amber-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500 text-slate-950 shadow-sm">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  پشتیبان‌گیری و بازیابی داده‌ها
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  خروجی و بازیابی فایل آفلاین JSON
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-800 dark:text-amber-400">بکاپ</span>
          </button>
        </div>
      </div>

      {/* Guide: How to Update App Without Losing Data */}
      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-5 shadow-sm border border-indigo-800 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-300">
            <RefreshCw className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h4 className="text-sm font-black text-white">
              راهنمای بروزرسانی اپلیکیشن بدون پاک شدن اطلاعات
            </h4>
            <p className="text-[11px] text-slate-300">
              چگونه نسخه جدید را روی نسخه قبلی گوشی نصب کنیم؟
            </p>
          </div>
        </div>

        <div className="bg-black/30 p-3.5 rounded-2xl border border-white/10 space-y-2 text-xs text-slate-200 leading-relaxed">
          <div className="flex items-start gap-2">
            <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              ۱
            </span>
            <p>
              <strong className="text-white">برنامه قبلی را پاک (Uninstall) نکنید!</strong> دیتابیس شیفت‌های شما در حافظه اختصاصی گوشی محفوظ است.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              ۲
            </span>
            <p>
              فایل جدید <code className="bg-slate-800 px-1.5 py-0.5 rounded text-sky-300">app-debug.apk</code> را از گیت‌هاب دانلود کرده و روی گوشی خود باز کنید.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              ۳
            </span>
            <p>
              اندروید پیغام <span className="text-sky-300 font-bold">«آیا مایل به به‌روزرسانی (Update) این برنامه هستید؟»</span> را نشان می‌دهد. دکمه <strong>Update</strong> را بزنید تا برنامه با حفظ ۱۰۰٪ داده‌ها به‌روز شود.
            </p>
          </div>
        </div>
      </div>

      {/* Suggested Brand Names */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-purple-500" />
          <span>پیشنهاد نام‌های جذاب برای اپلیکیشن</span>
        </h3>
        <p className="text-[11px] text-slate-400">
          می‌توانید روی هر نام کلیک کنید تا در حافظه کپی شود:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {suggestedNames.map((item, idx) => (
            <div
              key={idx}
              onClick={() => handleCopyName(item.title)}
              className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-purple-50 dark:hover:bg-purple-950/30 border border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 transition cursor-pointer flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-black text-slate-800 dark:text-slate-200 block">
                  {item.title}
                </span>
                <span className="text-[10px] text-slate-400">{item.desc}</span>
              </div>
              <div className="shrink-0 p-1 text-slate-400">
                {copiedName === item.title ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Appearance Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <h3 className="text-xs font-bold text-blue-900 dark:text-sky-400 uppercase tracking-wider">
          ظاهر و پوسته
        </h3>

        <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {settings.isDarkMode ? (
                <Moon className="w-4 h-4 text-sky-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                حالت تاریک (Dark Mode)
              </p>
              <p className="text-[11px] text-slate-400">
                تنظیم ظاهر و رنگ‌بندی تیره برای استفاده در محیط‌های کم‌نور
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.isDarkMode}
              onChange={(e) =>
                onUpdateSettings({ isDarkMode: e.target.checked })
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-900"></div>
          </label>
        </div>
      </div>

      {/* Calendar Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <h3 className="text-xs font-bold text-blue-900 dark:text-sky-400 uppercase tracking-wider">
          تقویم و هفته
        </h3>

        <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <Calendar className="w-4 h-4 text-blue-900 dark:text-sky-400" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                شروع روز اول هفته
              </p>
              <p className="text-[11px] text-slate-400">
                مبنای شروع هفته در تقویم و آمارها
              </p>
            </div>
          </div>

          <select
            value={settings.firstDayOfWeek}
            onChange={(e) =>
              onUpdateSettings({ firstDayOfWeek: Number(e.target.value) })
            }
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
          >
            <option value={0}>شنبه</option>
            <option value={1}>یکشنبه</option>
          </select>
        </div>
      </div>

      {/* Data Management Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <h3 className="text-xs font-bold text-blue-900 dark:text-sky-400 uppercase tracking-wider">
          مدیریت داده‌ها
        </h3>

        <div className="space-y-2">
          <button
            onClick={() => setShowSampleConfirm(true)}
            className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-slate-100 dark:border-slate-800 transition-colors text-right cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  بارگذاری شیفت‌های نمونه
                </p>
                <p className="text-[11px] text-slate-400">
                  ایجاد چند شیفت آزمایشی برای بررسی بخش‌های مختلف
                </p>
              </div>
            </div>
            <span className="text-xs text-sky-600 font-semibold">بارگذاری</span>
          </button>

          <button
            onClick={() => setShowClearConfirm(true)}
            className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-rose-50 dark:hover:bg-rose-950/20 border border-slate-100 dark:border-slate-800 transition-colors text-right cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  حذف تمام اطلاعات
                </p>
                <p className="text-[11px] text-slate-400">
                  پاکسازی دیتابیس محلی برنامه و شروع مجدد
                </p>
              </div>
            </div>
            <span className="text-xs text-rose-600 font-semibold">حذف</span>
          </button>
        </div>
      </div>

      {/* GitHub Actions & Build APK Banner */}
      <div className="bg-gradient-to-l from-slate-900 to-blue-950 text-white rounded-3xl p-5 shadow-sm border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-white/10 text-sky-300">
            <Github className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold">خروجی APK خودکار با GitHub Actions</h4>
            <p className="text-xs text-slate-300">
              راهنمای دریافت فایل APK برای نصب روی گوشی بدون نیاز به کامپیوتر
            </p>
          </div>
        </div>

        <button
          onClick={onOpenGithubGuide}
          className="shrink-0 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
        >
          مشاهده راهنما و دستورات
        </button>
      </div>

      {/* About Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm text-right space-y-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-900 dark:text-sky-400" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-white">
            درباره یارشیفت
          </h3>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          نرم‌افزار هوشمند «یارشیفت»، دستیار تخصصی نوبت‌کاران، پرسنل شیفتی صنایع (نفت، گاز، پتروشیمی، فولاد)، کادر درمان، آتش‌نشانی و خدمات ۲۴ ساعته جهت برنامه‌ریزی تقویم کاری، مدیریت سرویس ایاب و ذهاب، اسنپ، آلارم بیدارباش و اشتراک‌گذاری برنامه شیفت می‌باشد.
        </p>
        
        {/* Support and Feedback Email */}
        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold text-blue-900 dark:text-sky-300 block">
              ارتباط با توسعه‌دهنده و ارسال پیشنهادات / انتقادات:
            </span>
            <a
              href="mailto:saeid.eskandary@gmail.com"
              className="text-xs font-mono font-bold text-blue-800 dark:text-sky-400 hover:underline inline-block mt-0.5 dir-ltr text-left"
            >
              saeid.eskandary@gmail.com
            </a>
          </div>
          <a
            href="mailto:saeid.eskandary@gmail.com?subject=پیشنهاد%20و%20انتقاد%20یارشیفت"
            className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-[11px] font-bold text-center transition-colors"
          >
            ارسال ایمیل
          </a>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
          <span>نسخه برنامه: {toPersianDigits(settings.appVersion)}</span>
          <span>طراحی‌شده برای نوبت‌کاران ایران</span>
        </div>
      </div>

      {/* Sample Data Confirmation Modal */}
      {showSampleConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-right">
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              بارگذاری داده‌های نمونه
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
              آیا مایلید چند شیفت نمونه برای تست و بررسی عملکرد به برنامه اضافه شود؟
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSampleConfirm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoadSampleData();
                  setShowSampleConfirm(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-xl cursor-pointer"
              >
                بارگذاری
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-right">
            <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              حذف همه اطلاعات
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
              آیا از پاکسازی تمام اطلاعات ذخیره‌شده اطمینان دارید؟ تمام اطلاعات به صورت دائمی پاک خواهد شد.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setShowClearConfirm(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
              >
                بله، همه را حذف کن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
