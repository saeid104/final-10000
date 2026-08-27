import React, { useState } from 'react';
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
} from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [openSection, setOpenSection] = useState<string>('patterns');

  if (!isOpen) return null;

  const sections = [
    {
      id: 'patterns',
      title: '۱. تعریف و مدیریت الگوهای شیفت کاری',
      icon: <Calendar className="w-4 h-4 text-blue-600 dark:text-sky-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            با شیفت‌یار می‌توانید هر نوع الگوی نوبت‌کاری دوره‌ای (چرخشی یا اقماری) را به سادگی بسازید:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>الگوهای ۴ گروهی:</strong> مثل ۲ روزکار (۱۲ ساعته)، ۲ شب‌کار، ۴ روز استراحت.
            </li>
            <li>
              <strong>الگوهای ۳ شیفت ۸ ساعته:</strong> صبح‌کار، عصرکار، شب‌کار و آف.
            </li>
            <li>
              <strong>الگوهای اقماری جنوب:</strong> مثلاً ۱۴ روز کار و ۱۴ روز استراحت، یا ۷ کار و ۷ آف.
            </li>
            <li>
              <strong>پروفایل‌های همکاران:</strong> می‌توانید نامحدود پروفایل برای خود، همسر یا همکاران بسازید و بین آن‌ها سوئیچ کنید.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'leaves_swaps',
      title: '۲. ثبت مرخصی، جابجایی با همکار و یادداشت روزانه',
      icon: <HeartHandshake className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            در برگه «جابجایی و مرخصی» یا با لمس هر روز در تقویم می‌توانید:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>انتخاب فرد مورد نظر:</strong> تعیین کنید مرخصی یا جابجایی برای کدام شخص و پروفایل ثبت شود.
            </li>
            <li>
              <strong>جابجایی با همکار (Shift Swap):</strong> ثبت نوبت فرد جایگزین و ساعت تعویض شیفت.
            </li>
            <li>
              <strong>محاسبه مانده مرخصی:</strong> محاسبه ۲۶ روز مرخصی سالانه طبق قانون کار و نمایش مانده دقیق.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'compare',
      title: '۳. تطبیق و مقایسه همزمان چند شیفت',
      icon: <Users2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            از طریق دکمه «تطبیق شیفت» در هدر یا تنظیمات:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>انتخاب چند شیفت:</strong> می‌توانید ۲، ۳ یا تمام شیفت‌های ثبت‌شده را انتخاب کنید.
            </li>
            <li>
              <strong>مشاهده روزهای تعطیل مشترک:</strong> سیستم با رنگ سبز پررنگ روزهایی که همه اعضا تعطیل هستند را نشان می‌دهد تا برای مسافرت یا مهمانی برنامه‌ریزی کنید.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'alarms',
      title: '۴. آلارم و زنگ بیدارباش هوشمند',
      icon: <BellRing className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            سیستم آلارم شیفت‌یار متناسب با نوبت فردای شما ساعت بیدارباش را تنظیم می‌کند:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>تنوع صداها:</strong> انتخاب از میان انواع ملودی‌های پیانو، زنگ ریتمیک، هشدار فرودگاهی و ملودی آرام‌بخش.
            </li>
            <li>
              <strong>پیش‌شنیدن و ویبره:</strong> می‌توانید زنگ و ویبره را قبل از ذخیره تست و گوش کنید.
            </li>
            <li>
              <strong>یادآور سرویس:</strong> ارسال یادآوری ۱۵ دقیقه قبل از حرکت سرویس شرکت.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'transit',
      title: '۵. سرویس رفت‌وآمد و هزینه‌های اسنپ / تپسی',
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
      id: 'share_poster',
      title: '۶. خروجی تصویر برای اشتراک‌گذاری در ایتا و واتساپ',
      icon: <ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            با زدن دکمه تصویر در هدر:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              پوستر گرافیکی تقویم ماهانه تولید می‌شود که شامل روزهای کاری، شیفت‌های شب و روزهای استراحت است.
            </li>
            <li>
              می‌توانید عکس را مستقیماً ذخیره کرده یا از طریق دکمه «اشتراک‌گذاری» برای خانواده و همکاران ارسال کنید.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'backup',
      title: '۷. پشتیبان‌گیری و بازیابی داده‌ها',
      icon: <Database className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            از منوی تنظیمات - بخش «پشتیبان‌گیری»:
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              می‌توانید از تمام اطلاعات برنامه (شیفت‌ها، هزینه‌ها، الگوها) یک فایل خروجی پشتیبان دریافت کنید.
            </li>
            <li>
              در صورت تغییر گوشی یا نصب مجدد، با گزینه «بازیابی فایل بکاپ» تمامی داده‌های قبلی شما بلافاصله بازمی‌گردد.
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
                آموزش گام‌به‌گام تمامی امکانات و ابزارهای نوبت‌کاری
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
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
            شیفت‌یار • دستیار نوبت‌کاران سراسر کشور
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
