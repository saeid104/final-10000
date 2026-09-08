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
  Calculator,
} from 'lucide-react';
import { AppSettings } from '../types';
import { toPersianDigits } from '../utils/jalali';
import { useModalBackButton } from '../utils/backButtonManager';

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
  onOpenSalaryEstimator?: () => void;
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
  onOpenSalaryEstimator,
}) => {
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showSampleConfirm, setShowSampleConfirm] = useState(false);

  useModalBackButton(showClearConfirm, () => setShowClearConfirm(false));
  useModalBackButton(showSampleConfirm, () => setShowSampleConfirm(false));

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
                  ایجاد فایل پشتیبان و بازیابی بر اساس تاریخ تولید
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-800 dark:text-amber-400">بکاپ</span>
          </button>

          {/* Salary & Shift Allowance Estimator */}
          {onOpenSalaryEstimator && (
            <button
              onClick={onOpenSalaryEstimator}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-100 dark:border-emerald-900/50 transition cursor-pointer text-right sm:col-span-2"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-sm">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-black text-slate-900 dark:text-white">
                      ماشین‌حساب برآورد حقوق و حق‌شیفت ماهانه
                    </p>
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200">
                      قانون کار
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    محاسبه فوق‌العاده نوبت‌کاری (۱۰٪ تا ۲۲.۵٪)، اضافه‌کاری با ضریب ۱.۴ و صدور فیش برآوردی
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">محاسبه فیش</span>
            </button>
          )}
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
          مدیریت داده‌ها و تنظیمات اولیه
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
                  بارگذاری شیفت‌های نمونه و الگوهای سریع
                </p>
                <p className="text-[11px] text-slate-400">
                  شامل الگوهای سریع، چرخه‌های کاری پیش‌فرض، شیفت‌های تقویمی، جابجایی و اسنپ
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
                  پاکسازی اطلاعات ثبت‌شده
                </p>
                <p className="text-[11px] text-slate-400">
                  حذف شیفت‌ها و جابجایی‌های ثبت‌شده (الگوهای پیش‌فرض برنامه حفظ می‌شوند)
                </p>
              </div>
            </div>
            <span className="text-xs text-rose-600 font-semibold">پاکسازی</span>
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
          <button
            type="button"
            onClick={() => {
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then((registrations) => {
                  for (let registration of registrations) {
                    registration.unregister();
                  }
                });
              }
              if ('caches' in window) {
                caches.keys().then((names) => {
                  for (let name of names) caches.delete(name);
                });
              }
              window.location.reload();
            }}
            className="text-[11px] font-bold text-blue-800 dark:text-sky-400 hover:underline cursor-pointer flex items-center gap-1"
          >
            <span>🔄 تازه‌سازی و دریافت آخرین نسخه</span>
          </button>
        </div>
      </div>

      {/* Sample Data Confirmation Modal */}
      {showSampleConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-right">
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              بارگذاری شیفت‌های نمونه و الگوهای سریع
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              آیا مایلید الگوهای سریع و از پیش تعیین‌شده شیفت (۲ روز ۲ شب ۴ آف، ۲۴-۴۸، بیمارستانی)، چند شیفت تقویمی، نمونه‌های جابجایی/مرخصی و هزینه‌های اسنپ آزمایشی برای بررسی بخش‌های مختلف برنامه بارگذاری شوند؟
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
                تایید و بارگذاری نمونه‌ها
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
              <h4 className="text-base font-bold">پاکسازی اطلاعات ثبت‌شده</h4>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
              آیا از حذف اطلاعات ثبت‌شده خود (شیفت‌های دستی، جابجایی‌ها، مرخصی‌ها، یادداشت‌ها و هزینه‌های ثبت‌شده) اطمینان دارید؟
            </p>
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl mb-4 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
              💡 <strong>توجه:</strong> الگوهای سریع و قالب‌های پیش‌فرض برنامه حذف نمی‌شوند و فقط اطلاعات و سوابق ثبت‌شده شما پاکسازی خواهند شد.
            </div>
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
                بله، اطلاعات ثبت‌شده را پاک کن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
