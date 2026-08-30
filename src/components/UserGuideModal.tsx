import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  Calendar,
  Clock,
  Users2,
  BellRing,
  Bus,
  Image as ImageIcon,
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
} from 'lucide-react';
import { pushBackHandler } from '../utils/backButtonManager';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [openSection, setOpenSection] = useState<string>('quick_start');

  // Handle Android Hardware Back Button
  useEffect(() => {
    if (!isOpen) return;
    const unregister = pushBackHandler(() => {
      onClose();
      return true;
    });
    return unregister;
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sections = [
    {
      id: 'quick_start',
      title: '⚡ راهنمای سریع و خلاصه کاربر (۵ مرحله کلیدی)',
      icon: <Zap className="w-4 h-4 text-amber-500" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-2">
            <p className="font-black text-sm">
              خوش آمدید! در ۵ مرحله ساده بر کل شیفت‌یار مسلط شوید:
            </p>
            <ol className="list-decimal list-inside space-y-2 text-xs font-medium">
              <li>
                <strong>انتخاب گروه و الگوی نوبت‌کاری:</strong> در صفحه اصلی روی دکمه «تنظیم شیفت گروهی» یا «الگوی شیفت» بزنید و گروه خود (مثلاً A، B، C یا D) و نوع چرخه (مثلاً ۲ روز، ۲ شب، ۴ استراحت) را انتخاب نمایید. تقویم تا سال‌های آینده خودکار چیده می‌شود!
              </li>
              <li>
                <strong>مشاهده وضعیت روز و نوبت کاری:</strong> رنگ زرد ☀️ نشانه شیفت روز، رنگ نیلی 🌙 نشانه شیفت شب، و رنگ سبز 🏖️ نشانه روزهای تعطیل و استراحت (آف) شماست.
              </li>
              <li>
                <strong>ثبت مرخصی، جابجایی یا اضافه‌کار:</strong> با لمس هر روز در تقویم یا رفتن به تب «جابجایی و مرخصی»، می‌توانید مرخصی ساعتی یا روزانه، جابجایی دوطرفه با همکار، یا ساعات اضافه‌کار را ثبت کنید. مانده مرخصی سالانه هم خودکار محاسبه می‌شود.
              </li>
              <li>
                <strong>میز کار سرپرست و فرم گزارش رسمی ماهانه:</strong> از تب «میز کار سرپرست» می‌توانید چیدمان پرسنل کارگاه‌ها را مدیریت کنید، کسری شیفت را پایش کنید و در بخش «فرم گزارش رسمی ماه (طرح اصفهان)» جدول ۳۱ روزه آماده چاپ و خروجی اکسل را دریافت کنید.
              </li>
              <li>
                <strong>کلید بازگشت (Back) در گوشی:</strong> هنگام زدن دکمه Back گوشی، پنجره‌ها یک مرحله به عقب برمی‌گردند تا ناخواسته از برنامه خارج نشوید.
              </li>
            </ol>
          </div>

          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>نصب آسان روی صفحه گوشی (آفلاین PWA):</span>
            </p>
            <p className="text-[11px]">
              • <strong>اندروید (Chrome / سامسونگ):</strong> ۳ نقطه بالای مرورگر ➔ «افزودن به صفحه اصلی» (Add to Home screen) یا «نصب برنامه».
            </p>
            <p className="text-[11px]">
              • <strong>آیفون (Safari):</strong> دکمه Share (مربع با فلش رو به بالا) ➔ «Add to Home Screen».
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'back_button',
      title: '📱 مدیریت دکمه بازگشت (Back) در گوشی',
      icon: <Smartphone className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            برای راحتی شما، کلید سخت‌افزاری بازگشت (Back) گوشی یا ژست حرکتی لبه صفحه به گونه‌ای تنظیم شده که:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>اگر هر پنجره یا فرمی (مانند ویرایش شیفت، تنظیمات، راهنما یا ثبت مرخصی) باز باشد، با زدن دکمه Back <strong>فقط همان پنجره بسته می‌شود</strong>.</li>
            <li>اگر در برگه‌های دیگر (مثل تنظیمات، سرپرست، سرویس) باشید، با زدن دکمه Back به <strong>صفحه اصلی تقویم</strong> هدایت می‌شوید.</li>
            <li>برای جلوگیری از بسته‌شدن ناخواسته برنامه در صفحه اصلی، سیستم پیام تایید نشان می‌دهد و با دو بار زدن سریع دکمه Back برنامه بسته خواهد شد.</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'supervisor',
      title: '📋 میز کار مسئول شیفت و فرم گزارش رسمی (طرح اصفهان)',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            بخش اختصاصی برای سرپرستان خط و مسئولین شیفت:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>فرم گزارش رسمی ماه:</strong> جدول ماتریسی ۳۱ روزه مطابق ساختار مجتمع اصفهان با ایستگاه‌های ۱، ۲، ۱۰، ۳ و شیفت‌های A، B، C، D.
            </li>
            <li>
              <strong>ویرایش دستی توسط مسئول شیفت:</strong> امکان تغییر مستقیم اسامی پرسنل، نام رانندگان سواری و ون و شماره‌های کشیک همراه با ذخیره خودکار.
            </li>
            <li>
              <strong>خروجی و چاپ:</strong> دکمه‌های آماده جهت چاپ استاندارد کاغذ (PDF)، خروجی فایل اکسل (CSV) و کپی متن مرتب‌شده برای پیام‌رسان‌ها (ایتا، واتساپ، بله).
            </li>
            <li>
              <strong>ثبت دستورات سرپرست:</strong> ثبت سریع مرخصی، اضافه‌کاری پوششی یا جابجایی دوطرفه مستقیم از روی تقویم ماه.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'patterns',
      title: '📅 تعریف و مدیریت الگوهای شیفت کاری',
      icon: <Calendar className="w-4 h-4 text-blue-600 dark:text-sky-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            با شیفت‌یار می‌توانید هر نوع الگوی نوبت‌کاری دوره‌ای (چرخشی یا اقماری) را بسازید:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>الگوهای ۴ گروهی:</strong> ۲ روزکار ۱۲ ساعته، ۲ شب‌کار، ۴ روز استراحت (الگوی مرسوم صنایع فولاد و نفت).
            </li>
            <li>
              <strong>الگوهای ۳ شیفت ۸ ساعته:</strong> صبح‌کار، عصرکار، شب‌کار و آف هفتگی.
            </li>
            <li>
              <strong>الگوهای اقماری جنوب:</strong> ۱۴ روز کار و ۱۴ روز استراحت، یا ۷ کار و ۷ آف.
            </li>
            <li>
              <strong>پروفایل‌های همکاران:</strong> ساخت نامحدود پروفایل برای خود، اعضای خانواده یا همکاران و سوئیچ سریع میان آن‌ها.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'transit',
      title: '🚌 سرویس رفت‌وآمد و هزینه‌های اسنپ / تپسی',
      icon: <Bus className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            در برگه «سرویس و اسنپ»:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>اطلاعات راننده و ایستگاه:</strong> ثبت شماره تماس راننده و ساعت سوار شدن صبح و برگشت عصر.
            </li>
            <li>
              <strong>ثبت کرایه تاکسی اینترنتی:</strong> ثبت هزینه‌ها برای هر ماه با امکان ناوبری به ماه‌های قبل و بعد.
            </li>
            <li>
              <strong>کپی گزارش برای تنخواه شرکت:</strong> با یک دکمه متن مرتب‌شده کل هزینه‌های ماه را کپی و برای مدیر مالی یا سرپرست ارسال کنید.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'backup',
      title: '💾 پشتیبان‌گیری، بازیابی داده‌ها و کارکرد آفلاین',
      icon: <Database className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            تمامی اطلاعات شما به صورت ۱۰۰٪ آفلاین و بدون نیاز به اینترنت در حافظه دستگاه ذخیره می‌شود:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>دریافت فایل بکاپ:</strong> با یک کلیک فایل کامل پشتیبان شامل تمام شیفت‌ها، کارگاه‌ها، پرسنل و فرم گزارش رسمی را دانلود کنید.
            </li>
            <li>
              <strong>انتقال به گوشی جدید:</strong> با بارگذاری فایل بکاپ در گوشی جدید، تمامی داده‌ها بلافاصله بازنشانی و همگام می‌شوند.
            </li>
            <li>
              <strong>تست سلامت فایل:</strong> با دکمه «تست سلامت داده‌ها» از صحت اطلاعات ذخیره‌شده مطمئن شوید.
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
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-blue-900 text-white flex items-center justify-center font-bold">
              <BookOpen className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                راهنمای جامع استفاده از شیفت‌یار
              </h3>
              <p className="text-[11px] text-slate-400">
                آموزش سریع، مدیریت دکمه بازگشت و ابزارهای نوبت‌کاری
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-3 max-h-[75vh] overflow-y-auto">
          {sections.map((sec) => {
            const isExpanded = openSection === sec.id;
            return (
              <div
                key={sec.id}
                className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-all"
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
          <span className="text-[11px] text-slate-400 font-medium">
            شیفت‌یار • دستیار هوشمند نوبت‌کاران صنعتی
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
          >
            متوجه شدم
          </button>
        </div>
      </div>
    </div>
  );
};
