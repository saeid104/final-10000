import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Calendar,
  Clock,
  Users2,
  BellRing,
  Car,
  Database,
  ArrowRightLeft,
  Sparkles,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  Share2,
  CalendarRange,
  CheckCircle2,
  Coffee,
  Moon,
  Sun,
  ShieldCheck,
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

  const [openSection, setOpenSection] = useState<string>('setup_pattern');

  if (!isOpen) return null;

  const sections = [
    {
      id: 'setup_pattern',
      title: '۱. تنظیم الگوی شیفت و انتخاب چرخه کاری (شروع سریع)',
      icon: <CalendarRange className="w-4 h-4 text-blue-600 dark:text-sky-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <div className="p-3.5 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-100 space-y-2">
            <strong className="block text-xs font-black text-blue-900 dark:text-sky-300">
              چگونه برنامه کاری خود را برای کل سال تنظیم کنیم؟
            </strong>
            <p className="text-[11px] leading-5">
              شیفت‌یار بر مبنای سیستم خودکار «چرخه شیفت» کار می‌کند؛ یعنی تنها با یک بار انتخاب الگوی نوبت‌کاری خود، تمام روزهای سال جاری و سال‌های آینده به‌صورت هوشمند چیده می‌شوند و نیازی به ثبت دستی روزبه‌روز ندارید.
            </p>
          </div>

          <div className="space-y-2">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>مرحله ۱: باز کردن کتابخانه الگوها</span>
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 pr-5">
                در بالای برگه تقویم، دکمه <strong>«الگوی شیفت»</strong> را لمس کنید تا پنجره الگوهای آماده باز شود.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>مرحله ۲: انتخاب الگوی شغلی</span>
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 pr-5 leading-5">
                از میان الگوهای استاندارد (نظیر <strong>۲ روز ۲ شب ۴ آف پتروشیمی</strong>، <strong>۲۴-۴۸ آتش‌نشانی</strong>، <strong>۱۲-۳۶</strong>، <strong>گروه‌های چهارگانه A, B, C, D</strong>، و الگوهای درمانی) الگوی مربوط به نوبت‌کاری خود را انتخاب کنید.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>مرحله ۳: تعیین تاریخ مبنا و شخصی‌سازی</span>
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 pr-5 leading-5">
                تاریخ مبنای شروع چرخه را مشخص کنید (یا روز آغاز شیفت خود را تنظیم کنید). همچنین می‌توانید در بخش «طراحی الگوی جدید» هر نوع توالی دلخواهی از روزها، شب‌ها، عصرها و آف‌ها بسازید.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'graphic_calendar',
      title: '۲. کار با تقویم گرافیکی و مشاهده جزئیات هر روز',
      icon: <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            برگه اصلی برنامه تقویم شمسی ماهانه با تفکیک رنگی دقیق است:
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-bold text-[11px]">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 flex flex-col items-center gap-1">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>شیفت روز</span>
              <span className="text-[10px] font-normal opacity-80">معمولاً ۰۷:۰۰ تا ۱۹:۰۰</span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 flex flex-col items-center gap-1">
              <Moon className="w-4 h-4 text-indigo-500" />
              <span>شیفت شب</span>
              <span className="text-[10px] font-normal opacity-80">معمولاً ۱۹:۰۰ تا ۰۷:۰۰</span>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-300 flex flex-col items-center gap-1">
              <Clock className="w-4 h-4 text-purple-500" />
              <span>شیفت عصر</span>
              <span className="text-[10px] font-normal opacity-80">۱۵:۰۰ تا ۲۳:۰۰</span>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex flex-col items-center gap-1">
              <Sparkles className="w-4 h-4 text-emerald-500" />
              <span>استراحت (آف)</span>
              <span className="text-[10px] font-normal opacity-80">تعطیلی بین چرخه‌ها</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
            <strong className="block text-slate-900 dark:text-white text-[11px]">
              لمس روزهای تقویم:
            </strong>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
              با لمس هر خانه در تقویم، پیش‌نمایش کاملی از مشخصات آن روز باز می‌شود؛ در این پنجره می‌توانید به سرعت جابجایی نوبت، مرخصی، اضافه‌کاری، یادداشت یا هزینه ایاب‌وذهاب مربوط به آن روز را ثبت نمایید.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'swaps_leaves',
      title: '۳. ثبت جابجایی شیفت، مرخصی و اضافه‌کاری (تغییرات مقطعی)',
      icon: <ArrowRightLeft className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
            در صورتی که در یک روز خاص جایگزین همکارتان شدید، به مرخصی رفتید یا اضافه‌کاری داشتید، نیازی به دستکاری چرخه سالانه نیست:
          </p>

          <div className="space-y-2">
            <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/50 space-y-1">
              <span className="font-bold text-amber-900 dark:text-amber-300 text-xs">
                🔄 ثبت جابجایی با همکار (Shift Swap):
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
                کافیست در برگه <strong>«جابجایی و مرخصی»</strong>، تاریخ، نام همکار و شیفت مورد توافق را ثبت کنید. این روز بلافاصله با برچسب و رنگ متمایز در تقویم ظاهر شده و پس از پایان آن، چرخه اصلی بدون کوچک‌ترین تغییری ادامه می‌یابد.
              </p>
            </div>

            <div className="p-3 bg-pink-50/70 dark:bg-pink-950/30 rounded-xl border border-pink-200 dark:border-pink-800/50 space-y-1">
              <span className="font-bold text-pink-900 dark:text-pink-300 text-xs">
                🏖️ ثبت انواع مرخصی (استحقاقی، استعلاجی، ساعتی):
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
                روزهای مرخصی را ثبت کنید تا در تقویم با عنوان مرخصی نمایش داده شوند و آمار روزهای مرخصی شما در گزارش ماهانه به‌طور خودکار محاسبه گردد.
              </p>
            </div>

            <div className="p-3 bg-orange-50/70 dark:bg-orange-950/30 rounded-xl border border-orange-200 dark:border-orange-800/50 space-y-1">
              <span className="font-bold text-orange-900 dark:text-orange-300 text-xs">
                ⏱️ ثبت اضافه‌کاری و کشیک فوق‌العاده:
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
                ساعات کاری اضافه و کشیک‌های خارج از برنامه را ثبت نموده و مجموع ساعات اضافه‌کاری ماهانه را محاسبه و دریافت کنید.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'transit_tracker',
      title: '۴. ثبت هزینه‌های اسنپ، تاکسی و سرویس ایاب و ذهاب',
      icon: <Car className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
            برای پرسنلی که به دلیل تاخیر یا عدم وجود سرویس از اسنپ، تپسی یا تاکسی استفاده می‌کنند:
          </p>

          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800 space-y-2">
            <strong className="block text-xs font-black text-indigo-900 dark:text-indigo-200">
              ویژگی‌های بخش هزینه‌های تردد:
            </strong>
            <ul className="space-y-1.5 list-disc list-inside text-[11px] text-slate-700 dark:text-slate-300 leading-5">
              <li>ثبت نوع وسیله نقلیه (اسنپ، تپسی، تاکسی خطی یا دربستی).</li>
              <li>ثبت دلیل هزینه (مانند جاماندن از سرویس، اضافه ماندن در کارگاه، ماموریت).</li>
              <li>محاسبه آنی جمع مبالغ ماهانه به ریال و تومان.</li>
              <li>قابلیت کپی و خروجی جهت ارائه فاکتور به امور اداری یا حسابداری شرکت.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'smart_alarm',
      title: '۵. آلارم و زنگ بیدارباش هوشمند شیفت',
      icon: <BellRing className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <div className="p-3 bg-sky-50 dark:bg-sky-950/40 rounded-xl border border-sky-200 dark:border-sky-800 text-sky-950 dark:text-sky-100 space-y-2">
            <strong className="block text-xs font-black text-sky-900 dark:text-sky-300">
              خداحافظی با فراموشی تنظیم ساعت زنگ گوشی!
            </strong>
            <p className="text-[11px] leading-5">
              یکی از بزرگ‌ترین چالش‌های نوبت‌کاران، تغییر مداوم ساعت خواب و بیداری است. با سیستم آلارم هوشمند شیفت‌یار:
            </p>
          </div>

          <ul className="space-y-2 text-[11px] text-slate-700 dark:text-slate-300">
            <li className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2">
              <span className="text-sky-600 dark:text-sky-400 font-bold shrink-0">۱.</span>
              <span><strong>تنظیم ساعت به تفکیک شیفت:</strong> ساعت بیداری شیفت روز، عصر یا شب را یک‌بار مشخص می‌کنید.</span>
            </li>
            <li className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2">
              <span className="text-sky-600 dark:text-sky-400 font-bold shrink-0">۲.</span>
              <span><strong>سکوت خودکار در روزهای آف:</strong> در روزهای استراحت، آلارم به شکل خودکار غیرفعال شده و مزاحم خواب شما نخواهد شد.</span>
            </li>
            <li className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2">
              <span className="text-sky-600 dark:text-sky-400 font-bold shrink-0">۳.</span>
              <span><strong>یادآور حرکت سرویس:</strong> زنگ هشدار برای آماده شدن و رسیدن به‌موقع به ایستگاه سرویس.</span>
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'compare_schedule',
      title: '۶. تطبیق شیفت و مقایسه برنامه کاری با همسر یا همکار',
      icon: <Users2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
            آیا همسر، یکی از اعضای خانواده یا همکار صمیمی شما هم نوبت‌کار است و می‌خواهید روزهای تعطیل مشترک خود را پیدا کنید؟
          </p>

          <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-800 space-y-2">
            <strong className="block text-xs font-black text-purple-900 dark:text-purple-300">
              چگونه کار می‌کند؟
            </strong>
            <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300 pr-1 leading-5">
              <li>در بالای تقویم یا بخش پروفایل‌ها، شیفت فرد مورد نظر را اضافه کنید.</li>
              <li>از منوی تنظیمات گزینه <strong>«تطبیق شیفت با همسر/همکار»</strong> را لمس کنید.</li>
              <li>سیستم تمام روزهای ماه را بررسی کرده و روزهایی که <strong>هر دو نفر همزمان آف (تعطیل)</strong> هستند را مشخص می‌کند تا بتوانید برای سفر، مهمانی و استراحت برنامه‌ریزی کنید.</li>
            </ol>
          </div>
        </div>
      ),
    },
    {
      id: 'health_sleep',
      title: '۷. دستیار سلامت، خواب REM و ردیاب انرژی نوبت‌کاری',
      icon: <HeartPulse className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
            کار شیفتی فشارهای زیادی بر ریتم شبانه‌روزی (Circadian) وارد می‌کند؛ ابزار سلامت شیفت‌یار برای همراهی شماست:
          </p>

          <div className="space-y-2">
            <div className="p-3 bg-rose-50/70 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-800/50 space-y-1">
              <span className="font-bold text-rose-900 dark:text-rose-300 text-xs flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-rose-600" />
                <span>محاسبه چرخه خواب ۹۰ دقیقه‌ای (REM):</span>
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
                محاسبه ساعت بهینه به خواب رفتن و بیدار شدن تا دقیقاً در انتهای یک چرخه سبک بیدار شوید و احساس کسالت نکنید.
              </p>
            </div>

            <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/50 space-y-1">
              <span className="font-bold text-amber-900 dark:text-amber-300 text-xs flex items-center gap-1.5">
                <Coffee className="w-3.5 h-3.5 text-amber-600" />
                <span>ردیاب کافئین و آب مصرفی:</span>
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
                پیشنهاد زمان توقف مصرف چای و قهوه قبل از پایان شیفت شب جهت تسهیل به خواب رفتن در طول روز.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'share_poster',
      title: '۸. خروجی تصویر تقویم ماهانه برای ارسال به خانواده و دوستان',
      icon: <Share2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
            همواره خانواده و دوستان می‌پرسند کدام روزها سرکار هستید یا تعطیلید؟
          </p>

          <div className="p-3 bg-teal-50 dark:bg-teal-950/40 rounded-xl border border-teal-200 dark:border-teal-800 space-y-2">
            <strong className="block text-xs font-black text-teal-900 dark:text-teal-300">
              ساخت آسان پوستر ماهانه:
            </strong>
            <p className="text-[11px] leading-5">
              در بخش تنظیمات، دکمه <strong>«خروجی تصویر برای اشتراک‌گذاری»</strong> را بزنید. برنامه بلافاصله یک تصویر باکیفیت و جذاب با کدهای رنگی تقویم ماه انتخابی تولید می‌کند که با یک کلیک می‌توانید آن را دانلود کرده و در ایتا، بله، واتساپ یا تلگرام ارسال کنید.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'backup_restore',
      title: '۹. پشتیبان‌گیری و انتقال امن داده‌ها به گوشی دیگر',
      icon: <Database className="w-4 h-4 text-slate-600 dark:text-slate-300" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
            اطلاعات شما ۱۰۰٪ در حافظه محلی مرورگر خودتان ذخیره می‌شود و هیچ فرد ثالثی به آن دسترسی ندارد:
          </p>

          <div className="space-y-2">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
              <span className="font-bold text-slate-900 dark:text-white text-xs">
                📥 دریافت فایل پشتیبان (بکاپ):
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
                از بخش تنظیمات و گزینه «پشتیبان‌گیری و بازیابی داده‌ها»، دکمه پشتیبان‌گیری را بزنید تا فایل استاندارد JSON در گوشی شما ذخیره شود.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
              <span className="font-bold text-slate-900 dark:text-white text-xs">
                📤 بازیابی در گوشی دیگر:
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
                در هنگام تعویض گوشی یا مرورگر، فایل دانلود شده را در همان بخش انتخاب کنید تا تمام شیفت‌ها، جابجایی‌ها و هزینه‌ها در کسری از ثانیه بازیابی شوند.
              </p>
            </div>
          </div>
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
                راهنمای جامع استفاده از شیفت‌یار
              </h3>
              <p className="text-[11px] text-slate-400">
                آموزش گام‌به‌گام کار با تقویم، الگوها، جابجایی، آلارم و امکانات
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
            شیفت‌یار • دستیار نوبت‌کاران صنعتی و خدماتی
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
