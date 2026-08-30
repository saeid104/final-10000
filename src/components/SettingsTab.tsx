import React, { useState } from 'react';
import {
  Moon,
  Sun,
  Calendar,
  Database,
  Trash2,
  Info,
  Layers,
  Check,
  AlertTriangle,
  BellRing,
  Image as ImageIcon,
  Users2,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { AppSettings } from '../types';
import { toPersianDigits } from '../utils/jalali';

interface SettingsTabProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onOpenUserGuide: () => void;
  onOpenAlarms: () => void;
  onOpenShareSchedule: () => void;
  onOpenShiftCompare: () => void;
  onOpenBackupRestore: () => void;
  onOpenHealthAdvisor?: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  onUpdateSettings,
  onLoadSampleData,
  onClearAllData,
  onOpenUserGuide,
  onOpenAlarms,
  onOpenShareSchedule,
  onOpenShiftCompare,
  onOpenBackupRestore,
  onOpenHealthAdvisor,
}) => {
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showSampleConfirm, setShowSampleConfirm] = useState(false);

  return (
    <div className="space-y-5 pb-20 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          تنظیمات و ابزارهای پیشرفته
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          پیکربندی آلارم هوشمند، خروجی پوستر، تطبیق شیفت، پشتیبان‌گیری و راهنمای برنامه
        </p>
      </div>

      {/* PWA & Installation Section */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-4 sm:p-5 shadow-lg border border-blue-800/60 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <img
              src="/icon-192.png"
              alt="شیفت‌یار"
              className="w-12 h-12 rounded-2xl shadow-md border-2 border-white/20 object-cover"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <span>نصب اپلیکیشن شیفت‌یار روی گوشی</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200 border border-emerald-400/40">
                  PWA فعال
                </span>
              </h3>
              <p className="text-xs text-blue-200">
                استفاده آفلاین بدون نیاز به اینترنت، با آیکون اختصاصی و سرعت بالا
              </p>
            </div>
          </div>
        </div>

        <div className="p-3 bg-white/10 rounded-2xl border border-white/10 text-xs text-blue-100 space-y-1.5 leading-relaxed">
          <p className="font-bold text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>راهنمای سریع نصب در گوشی:</span>
          </p>
          <p>
            • <strong>در گوشی‌های اندروید (Chrome / مرورگر سامسونگ):</strong> روی منوی ۳ نقطه بالای مرورگر بزنید و گزینه <strong>«نصب برنامه» (Install App)</strong> یا <strong>«افزودن به صفحه اصلی» (Add to Home screen)</strong> را انتخاب کنید.
          </p>
          <p>
            • <strong>در گوشی‌های آیفون (Safari):</strong> روی دکمه <strong>Share (اشتراک‌گذاری)</strong> در پایین صفحه بزنید و گزینه <strong>«Add to Home Screen»</strong> را لمس کنید.
          </p>
        </div>
      </div>

      {/* Quick Action Tools Hub */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
        <h3 className="text-xs font-black text-blue-900 dark:text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>جعبه ابزار هوشمند نوبت‌کاری</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* User Guide Menu */}
          <button
            onClick={onOpenUserGuide}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-100 dark:border-indigo-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-sm">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  راهنمای استفاده از نرم‌افزار
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  آموزش جامع ثبت الگوها، آلارم و امکانات
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-indigo-700 dark:text-sky-400">مشاهده</span>
          </button>

          {/* Smart Shift Alarms */}
          <button
            onClick={onOpenAlarms}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-100 dark:border-blue-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-sm">
                <BellRing className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  آلارم و زنگ بیدارباش
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  تنظیم خودکار ساعت زنگ بر اساس شیفت فردا
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-blue-800 dark:text-sky-400">تنظیم</span>
          </button>

          {/* Share Monthly Poster */}
          <button
            onClick={onOpenShareSchedule}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-100 dark:border-emerald-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-sm">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  خروجی تصویر برای اشتراک‌گذاری
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  خروجی عکس تقویم ماهانه جهت ارسال در ایتا و واتساپ
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">خروجی</span>
          </button>

          {/* Compare Multiple Shifts */}
          <button
            onClick={onOpenShiftCompare}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-100 dark:border-purple-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-600 text-white shadow-sm">
                <Users2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  تطبیق شیفت با همسر/همکار
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  یافتن روزهای تعطیل و استراحت مشترک
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-purple-600 dark:text-purple-400">مقایسه</span>
          </button>

          {/* Health & Circadian Advisor */}
          <button
            onClick={onOpenHealthAdvisor}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-100 dark:border-rose-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-600 text-white shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  دستیار سلامت، خواب و بیوریتم
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  محاسبه چرخه خواب REM، ردیاب کافئین، آب و تایمر چرت
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-rose-600 dark:text-rose-400">سلامت</span>
          </button>

          {/* Backup & Restore */}
          <button
            onClick={onOpenBackupRestore}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-100 dark:border-amber-900/50 transition cursor-pointer text-right"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500 text-slate-950 shadow-sm">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  پشتیبان‌گیری و بازیابی داده‌ها
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  خروجی و بازیابی فایل آفلاین اطلاعات
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-800 dark:text-amber-400">بکاپ</span>
          </button>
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
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none font-bold"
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

      {/* About Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm text-right space-y-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-900 dark:text-sky-400" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-white">
            درباره شیفت‌یار
          </h3>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          نرم‌افزار هوشمند «شیفت‌یار»، دستیار تخصصی نوبت‌کاران، پرسنل شیفتی صنایع (نفت، گاز، پتروشیمی، فولاد)، کادر درمان، آتش‌نشانی و خدمات ۲۴ ساعته جهت برنامه‌ریزی تقویم کاری، مدیریت سرویس ایاب و ذهاب، اسنپ، آلارم بیدارباش و اشتراک‌گذاری برنامه شیفت می‌باشد.
        </p>

        {/* Support and Feedback Email */}
        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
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
            href="mailto:saeid.eskandary@gmail.com?subject=پیشنهاد%20و%20انتقاد%20شیفت‌یار"
            className="px-3.5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold text-center transition-colors shadow-xs"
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
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoadSampleData();
                  setShowSampleConfirm(false);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl cursor-pointer"
              >
                تایید و بارگذاری
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-right">
            <div className="flex items-center gap-2 text-rose-600 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <h4 className="text-base font-bold">حذف تمامی اطلاعات</h4>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
              آیا از حذف تمامی شیفت‌ها، الگوها، هزینه‌ها و اطلاعات محلی اطمینان دارید؟ این عمل غیرقابل بازگشت است.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setShowClearConfirm(false);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
              >
                بله، همه را پاک کن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
