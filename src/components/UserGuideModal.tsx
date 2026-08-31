import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Calendar,
  Clock,
  Users2,
  BellRing,
  Bus,
  Database,
  ArrowRightLeft,
  Sparkles,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  CheckCircle2,
  Smartphone,
  ShieldCheck,
  Zap,
  Download,
  Store,
  ExternalLink,
  Layers,
  FileSpreadsheet,
  Check,
} from 'lucide-react';
import { useModalBackButton } from '../utils/backButtonManager';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  useModalBackButton(isOpen, onClose);

  const [openSection, setOpenSection] = useState<string>('one_step');
  const [copiedPwaUrl, setCopiedPwaUrl] = useState(false);

  if (!isOpen) return null;

  const handleCopyUrl = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setCopiedPwaUrl(true);
      setTimeout(() => setCopiedPwaUrl(false), 2500);
    } catch {}
  };

  const sections = [
    {
      id: 'one_step',
      title: '⚡ راهنمای ۱ مرحله‌ای شروع کار (زیر ۳۰ ثانیه)',
      icon: <Zap className="w-4 h-4 text-amber-500" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <div className="p-4 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent rounded-2xl border border-amber-300/50 dark:border-amber-700/50 text-slate-800 dark:text-slate-100 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center font-black text-xs shrink-0">
                ۱
              </span>
              <strong className="text-sm font-black text-amber-950 dark:text-amber-200">
                تنها اقدام لازم: انتخاب گروه یا الگوی کاری!
              </strong>
            </div>
            <p className="text-[12px] leading-6 text-slate-700 dark:text-slate-200">
              کافیست در بالای تقویم روی دکمه <strong>«الگوی شیفت»</strong> یا <strong>«تنظیم شیفت گروهی»</strong> بزنید و گروه خود (مثلاً <strong>A، B، C یا D</strong>) یا چرخه کاری‌تان (مثلاً ۲ روز، ۲ شب، ۴ استراحت) را انتخاب کنید.
            </p>
            <div className="p-2.5 bg-white/80 dark:bg-slate-800/80 rounded-xl border border-amber-200 dark:border-amber-900/60 flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300 text-[11px]">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span>تمام روزهای سال جاری و سال‌های آینده به صورت هوشمند و خودکار چیده می‌شوند!</span>
            </div>
          </div>

          {/* Quick Color Codes */}
          <div className="grid grid-cols-3 gap-2 pt-1 text-center font-bold text-[11px]">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 flex flex-col items-center gap-1">
              <span>☀️ روزکار</span>
              <span className="text-[9px] font-normal opacity-80">رنگ زرد/کهربایی</span>
            </div>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 flex flex-col items-center gap-1">
              <span>🌙 شب‌کار</span>
              <span className="text-[9px] font-normal opacity-80">رنگ نیلی/سرمه‌ای</span>
            </div>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex flex-col items-center gap-1">
              <span>🏖️ استراحت (آف)</span>
              <span className="text-[9px] font-normal opacity-80">رنگ سبز روشن</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'back_button_manager',
      title: '📱 مدیریت دکمه بازگشت (Back) در گوشی و ژست‌های حرکتی',
      icon: <Smartphone className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
      content: (
        <div className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p className="font-bold text-slate-800 dark:text-slate-100">
            سیستم هوشمند کلید بازگشت (Back) گوشی به گونه‌ای تنظیم شده تا هرگز تصادفی از برنامه خارج نشوید:
          </p>
          <div className="space-y-2">
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2">
              <span className="text-blue-600 dark:text-sky-400 font-bold shrink-0">۱.</span>
              <span><strong>بستن پنجره‌ها:</strong> اگر هر پنجره، پیش‌نمایش روز یا فرمی باز باشد، زدن دکمه Back <strong>فقط همان پنجره را می‌بندد</strong>.</span>
            </div>
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2">
              <span className="text-blue-600 dark:text-sky-400 font-bold shrink-0">۲.</span>
              <span><strong>بازگشت به تقویم اصلی:</strong> اگر در برگه‌های دیگر (مانند میز کار سرپرست، تنظیمات، جابجایی یا سرویس) باشید، زدن Back شما را مستقیماً به <strong>تقویم اصلی</strong> برمی‌گرداند.</span>
            </div>
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2">
              <span className="text-blue-600 dark:text-sky-400 font-bold shrink-0">۳.</span>
              <span><strong>حفاظت از خروج ناخواسته:</strong> در صفحه اصلی، با اولین زدن دکمه Back پیام تایید نمایش داده می‌شود و تنها با دو بار زدن سریع برنامه بسته خواهد شد.</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'pwa_install',
      title: '📲 نصب آسان روی صفحه گوشی (آفلاین بدون نیاز به اینترنت)',
      icon: <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p className="text-slate-800 dark:text-slate-100 font-medium">
            شیفت‌یار یک وب‌اپلیکیشن پیش‌رونده (PWA) است و می‌توانید آن را همانند یک اپلیکیشن بومی روی صفحه اصلی گوشی یا تبلت خود نصب کنید:
          </p>

          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-100 space-y-2">
            <strong className="block font-black text-xs text-blue-900 dark:text-blue-200">
              دستورالعمل نصب در چند ثانیه:
            </strong>
            <ul className="space-y-1.5 list-disc list-inside text-[11px]">
              <li>
                <strong>گوشی‌های اندروید (Chrome / Samsung Internet):</strong> منوی سه‌نقطه بالای مرورگر را لمس کرده و گزینه <strong>«نصب برنامه» (Install App)</strong> یا <strong>«افزودن به صفحه اصلی» (Add to Home screen)</strong> را انتخاب کنید.
              </li>
              <li>
                <strong>گوشی‌های آیفون (Safari):</strong> دکمه اشتراک‌گذاری (مربع با فلش رو به بالا <span className="font-mono">Share</span>) را بزنید و سپس <strong>«Add to Home Screen»</strong> را لمس کنید.
              </li>
            </ul>
          </div>

          <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              آدرس وب‌اپلیکیشن شیفت‌یار:
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
            >
              {copiedPwaUrl ? <Check className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
              <span>{copiedPwaUrl ? 'کپی شد!' : 'کپی آدرس'}</span>
            </button>
          </div>
        </div>
      ),
    },
    {
      id: 'bazaar_guide',
      title: '🛍️ راهنمای دریافت فایل نصبی (APK) و انتشار در کافه بازار',
      icon: <Store className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-2xl border border-purple-200 dark:border-purple-800 text-purple-950 dark:text-purple-200 space-y-2">
            <strong className="block font-black text-xs text-purple-900 dark:text-purple-300">
              برای انتشار در کافه بازار یا ساخت فایل نصبی APK چه باید کرد؟
            </strong>
            <p className="text-[11px] leading-5">
              شیفت‌یار با جدیدترین استانداردهای <strong>PWA و TWA (Trusted Web Activity)</strong> طراحی شده است؛ بنابراین به دو روش بسیار ساده می‌توانید آن را در کافه بازار منتشر کرده یا فایل نصبی APK مستقیم دریافت کنید:
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] flex items-center justify-center font-bold">
                  روش ۱
                </span>
                <span>ساخت خودکار فایل APK در ۳ دقیقه با PWABuilder (پیشنهادی):</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-700 dark:text-slate-300 pr-1">
                <li>وارد سامانه رایگان و معتبر <strong>PWABuilder.com</strong> (ابزار رسمی مایکروسافت/گوگل) شوید.</li>
                <li>آدرس دامنه شیفت‌یار خود را وارد کرده و دکمه <strong>Start</strong> را بزنید.</li>
                <li>در بخش Android، روی <strong>Package for Store</strong> کلیک کنید تا بسته آماده نصبی (APK و AAB) به همراه کلید امضا تولید و دانلود شود!</li>
              </ol>
            </div>

            <div className="p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center font-bold">
                  روش ۲
                </span>
                <span>ثبت و بارگذاری در پیشخوان توسعه‌دهندگان کافه بازار:</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-700 dark:text-slate-300 pr-1">
                <li>به پنل توسعه‌دهندگان کافه بازار در آدرس <strong>developers.cafebazaar.ir</strong> بروید.</li>
                <li>گزینه «ایجاد برنامه جدید» را بزنید و فایل APK دانلود شده از مرحله قبل را آپلود کنید.</li>
                <li>عنوان، توضیحات و آیکون شیفت‌یار را تنظیم نموده و درخواست انتشار را ثبت کنید.</li>
              </ol>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'supervisor_guide',
      title: '📋 میز کار سرپرست و فرم گزارش رسمی ماه (طرح اصفهان)',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            بخش ویژه مسئولین خط و سرپرستان شیفت مجتمع‌های صنعتی:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-slate-700 dark:text-slate-200 text-[11px]">
            <li>
              <strong>جدول ماتریسی ۳۱ روزه:</strong> چیدمان پرسنل ایستگاه‌های ۱، ۲، ۱۰ و ۳ با تفکیک شیفت‌های A، B، C و D.
            </li>
            <li>
              <strong>ویرایش دستی نام پرسنل و رانندگان:</strong> امکان تغییر مستقیم اسامی و شماره‌های تماس رانندگان سرویس.
            </li>
            <li>
              <strong>خروجی استاندارد:</strong> چاپ کاغذی (PDF)، فایل اکسل (CSV) و کپی متن برای پیام‌رسان‌ها (ایتا، واتساپ، بله).
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'backup_guide',
      title: '💾 پشتیبان‌گیری و انتقال داده‌ها به گوشی دیگر',
      icon: <Database className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            اطلاعات شما ۱۰۰٪ در حافظه محلی ذخیره می‌شود:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-slate-700 dark:text-slate-200 text-[11px]">
            <li>
              <strong>دانلود فایل پشتیبان:</strong> از منوی تنظیمات یا دکمه بکاپ، با یک کلیک فایل کامل ذخیره می‌شود.
            </li>
            <li>
              <strong>بازیابی در گوشی جدید:</strong> با بارگذاری همان فایل در گوشی دیگر، کلیه شیفت‌ها و الگوها بلافاصله بازنشانی می‌گردند.
            </li>
          </ul>
        </div>
      ),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-4 text-right animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-blue-900 text-white flex items-center justify-center font-bold shadow-sm">
              <BookOpen className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                راهنمای سریع و کاربردی شیفت‌یار
              </h3>
              <p className="text-[11px] text-slate-400">
                آموزش ۱ مرحله‌ای، مدیریت کلید بازگشت، PWA و انتشار در بازار
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            title="بستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-2.5 max-h-[75vh] overflow-y-auto">
          {sections.map((sec) => {
            const isExpanded = openSection === sec.id;
            return (
              <div
                key={sec.id}
                className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-all shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenSection(isExpanded ? '' : sec.id)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 transition cursor-pointer text-right"
                >
                  <div className="flex items-center gap-2.5">
                    {sec.icon}
                    <span className="text-xs font-black text-slate-900 dark:text-white">
                      {sec.title}
                    </span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {isExpanded && (
                  <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 animate-in fade-in duration-200">
                    {sec.content}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            شیفت‌یار • دستیار نوبت‌کاران صنعتی
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
          >
            متوجه شدم
          </button>
        </div>
      </div>
    </div>
  );
};
