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
  MessageSquarePlus,
  Send,
  ThumbsUp,
} from 'lucide-react';
import { AppSettings } from '../types';
import { toPersianDigits } from '../utils/jalali';
import { useModalBackButton } from '../utils/backButtonManager';

interface SettingsTabProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onSelectiveClearData?: (options: {
    shifts?: boolean;
    overrides?: boolean;
    transit?: boolean;
    health?: boolean;
    workshops?: boolean;
    resetProfiles?: boolean;
  }) => void;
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
  onSelectiveClearData,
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
  const [feedbackSubject, setFeedbackSubject] = useState('پیشنهاد الگو یا ویژگی جدید');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  // Selective Cleanup state
  const [clearSelection, setClearSelection] = useState({
    shifts: true,
    overrides: true,
    transit: true,
    health: true,
    workshops: true,
    resetProfiles: true,
  });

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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-900 dark:text-sky-400" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              درباره شیفت‌یار
            </h3>
          </div>
          <span className="text-[11px] font-mono font-bold text-slate-400">
            نسخه {toPersianDigits(settings.appVersion)}
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed text-justify">
          نرم‌افزار هوشمند «شیفت‌یار»، دستیار تخصصی نوبت‌کاران، پرسنل شیفتی صنایع (نفت، گاز، پتروشیمی، فولاد)، کادر درمان، آتش‌نشانی و خدمات ۲۴ ساعته جهت برنامه‌ریزی تقویم کاری، مدیریت سرویس ایاب و ذهاب، اسنپ، آلارم بیدارباش و اشتراک‌گذاری برنامه شیفت می‌باشد.
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed text-justify">
          تمامی محاسبات تقویم شمسی، کبیسه‌ها و مناسبت‌های رسمی تا سال ۱۴۲۰ به طور کاملاً دقیق، مستقل و بدون نیاز به اینترنت با مرجع مرکز تقویم استخراج شده‌اند.
        </p>

        {/* Support and Feedback Section - Simplified */}
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                ارسال نظرات، انتقادات و پیشنهادات
              </span>
            </div>
            <a
              href="mailto:saeid.eskandary@gmail.com"
              className="text-[11px] font-mono font-bold text-blue-800 dark:text-sky-400 hover:underline dir-ltr"
            >
              saeid.eskandary@gmail.com
            </a>
          </div>

          <textarea
            value={feedbackText}
            onChange={(e) => {
              setFeedbackText(e.target.value);
              setFeedbackSent(false);
            }}
            placeholder="نظر، پیشنهاد یا انتقاد خود را بنویسید..."
            rows={3}
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex items-center justify-between gap-2">
            {feedbackSent ? (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                ✓ پیام شما با موفقیت ثبت شد. متشکریم!
              </span>
            ) : (
              <span className="text-[10px] text-slate-400">
                نظرات شما مستقیماً توسط تیم توسعه بررسی می‌گردد.
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                if (!feedbackText.trim()) return;
                try {
                  const savedFeedback = JSON.parse(localStorage.getItem('shiftyar_user_feedback_logs') || '[]');
                  savedFeedback.push({
                    date: new Date().toISOString(),
                    text: feedbackText,
                  });
                  localStorage.setItem('shiftyar_user_feedback_logs', JSON.stringify(savedFeedback));
                } catch (e) {
                  console.warn('Feedback storage error:', e);
                }
                const subjectEncoded = encodeURIComponent('بازخورد و پیشنهاد کاربر شیفت‌یار');
                const bodyEncoded = encodeURIComponent(
                  `نسخه برنامه: ${settings.appVersion}\n\nمتن پیام:\n${feedbackText}`
                );
                window.location.href = `mailto:saeid.eskandary@gmail.com?subject=${subjectEncoded}&body=${bodyEncoded}`;
                setFeedbackSent(true);
                setFeedbackText('');
              }}
              disabled={!feedbackText.trim()}
              className="px-4 py-1.5 bg-blue-900 hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>ارسال</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
          <span>شیفت‌یار • کاملاً آفلاین و ایمن</span>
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
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl text-right animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-2.5 text-blue-900 dark:text-sky-400 mb-2">
              <Database className="w-5 h-5" />
              <h4 className="text-base font-black">
                بارگذاری شیفت‌های نمونه و الگوهای سریع
              </h4>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
              با تایید این بخش، مجموعه‌ای کامل از چرخه‌های واقعی صنایع کشور به همراه شیفت‌های تقویمی، جابجایی‌ها و هزینه‌ها در برنامه بارگذاری می‌شوند:
            </p>

            <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs mb-4">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span><strong>صنایع نفت و پتروشیمی:</strong> الگوی ۲ روزکار / ۲ شب‌کار / ۴ استراحت (۸ روزه)</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
                <span><strong>آتش‌نشانی و امداد:</strong> الگوی ۲۴ ساعت کار / ۴۸ ساعت استراحت</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
                <span><strong>کادر درمان و بیمارستان:</strong> چرخه گردشی صبح، عصر، شب و استراحت</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0" />
                <span><strong>اقماری پارس جنوبی و عسلویه:</strong> ۱۴ روز کار و ۱۴ روز استراحت</span>
              </div>
            </div>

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
                className="px-4 py-2 text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl cursor-pointer shadow-sm shadow-blue-900/20"
              >
                تایید و بارگذاری کامل نمونه‌ها
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All / Selective Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl text-right animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-2 text-rose-600 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <h4 className="text-base font-black">پاکسازی اطلاعات ثبت‌شده</h4>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
              می‌توانید تمام اطلاعات یا تنها دسته‌های مشخصی از سوابق ثبت‌شده را به انتخاب خود پاکسازی کنید:
            </p>

            {/* Category Checkboxes */}
            <div className="space-y-2 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-200 dark:border-slate-700/60 mb-3 text-xs">
              <label className="flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">شیفت‌های تقویمی و دستی</span>
                <input
                  type="checkbox"
                  checked={clearSelection.shifts}
                  onChange={(e) => setClearSelection((prev) => ({ ...prev, shifts: e.target.checked }))}
                  className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">جابجایی‌ها، مرخصی‌ها، مأموریت‌ها و یادداشت‌ها</span>
                <input
                  type="checkbox"
                  checked={clearSelection.overrides}
                  onChange={(e) => setClearSelection((prev) => ({ ...prev, overrides: e.target.checked }))}
                  className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">هزینه‌های ایاب و ذهاب و اسنپ</span>
                <input
                  type="checkbox"
                  checked={clearSelection.transit}
                  onChange={(e) => setClearSelection((prev) => ({ ...prev, transit: e.target.checked }))}
                  className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">سوابق خواب، آب و کافئین در دستیار سلامت</span>
                <input
                  type="checkbox"
                  checked={clearSelection.health}
                  onChange={(e) => setClearSelection((prev) => ({ ...prev, health: e.target.checked }))}
                  className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <span className="font-bold text-slate-800 dark:text-slate-200">کارگاه‌ها، پرسنل کارگاهی و اعضای گروه‌های نوبت‌کاری</span>
                <input
                  type="checkbox"
                  checked={clearSelection.workshops}
                  onChange={(e) => setClearSelection((prev) => ({ ...prev, workshops: e.target.checked }))}
                  className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-t border-slate-200 dark:border-slate-700/60 pt-2">
                <span className="font-bold text-slate-800 dark:text-slate-200">بازگردانی پروفایل‌ها به الگوهای پیش‌فرض</span>
                <input
                  type="checkbox"
                  checked={clearSelection.resetProfiles}
                  onChange={(e) => setClearSelection((prev) => ({ ...prev, resetProfiles: e.target.checked }))}
                  className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                />
              </label>
            </div>

            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl mb-4 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
              💡 <strong>توجه:</strong> الگوهای سریع و قالب‌های آماده برنامه هرگز حذف نمی‌شوند و همواره در دسترس شما خواهند بود.
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                انصراف
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (onSelectiveClearData) {
                      onSelectiveClearData(clearSelection);
                    } else {
                      onClearAllData();
                    }
                    setShowClearConfirm(false);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 dark:hover:bg-rose-900 rounded-xl cursor-pointer border border-rose-300 dark:border-rose-800"
                >
                  پاکسازی موارد تیک‌خورده
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setShowClearConfirm(false);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer shadow-sm shadow-rose-600/20"
                >
                  پاکسازی کامل همه
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
