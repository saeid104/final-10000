import React, { useState, useEffect } from 'react';
import {
  Moon,
  Sun,
  Coffee,
  BatteryCharging,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Heart,
  Eye,
  Bed,
  Flame,
  Activity,
  ArrowLeft,
  X,
} from 'lucide-react';
import { ShiftType } from '../types';
import { toPersianDigits } from '../utils/jalali';

interface SleepEnergyModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentShiftType?: ShiftType;
  nextShiftType?: ShiftType;
  shiftStartTime?: string;
  shiftEndTime?: string;
}

export const SleepEnergyModal: React.FC<SleepEnergyModalProps> = ({
  isOpen,
  onClose,
  currentShiftType = 'night',
  nextShiftType = 'day',
  shiftStartTime = '19:00',
  shiftEndTime = '07:00',
}) => {
  const [selectedShiftForAdvice, setSelectedShiftForAdvice] = useState<ShiftType>(currentShiftType);
  const [userChronotype, setUserChronotype] = useState<'lark' | 'owl' | 'intermediate'>('intermediate');
  const [currentEnergyLevel, setCurrentEnergyLevel] = useState<number>(75);
  const [caffeineLoggedCount, setCaffeineLoggedCount] = useState<number>(1);

  if (!isOpen) return null;

  // Recommendations generator based on scientific Circadian biology for Shift Workers
  const getProtocol = (type: ShiftType) => {
    switch (type) {
      case 'night':
        return {
          title: 'پروتکل طلایی شیفت شب (ساعت ۱۹:۰۰ الی ۰۷:۰۰)',
          circadianPhase: 'معکوس‌سازی فاز ترشح ملاتونین',
          anchorSleep: 'خواب اصلی عمیق: ۰۸:۳۰ صبح تا ۱۴:۳۰ (۶ ساعت در تاریکی مطلق)',
          powerNap: 'چرت انرژی‌بخش (Power Nap): ۱۷:۳۰ الی ۱۸:۱۵ قبل از شروع شیفت شب',
          caffeineCutoff: 'قطع کامل مصرف چای و قهوه از ساعت ۰۳:۰۰ بامداد به بعد',
          blueLightWarning: 'استفاده از عینک آفتابی در مسیر بازگشت به منزل برای جلوگیری از مهار ملاتونین',
          nutritionAdvice: 'وعده سبک پرپروتئین در ساعت ۲۴:۰۰ و پرهیز از قندهای ساده و فست‌فود در نیمه‌شب',
          recoveryScore: 88,
          energySteps: [
            { time: '۱۹:۰۰ - ۲۳:۰۰', desc: 'انرژی بالا - تمرکز روی کارهای تحلیلی و پرخطر', status: 'high' },
            { time: '۰۲:۰۰ - ۰۵:۰۰', desc: 'پنجره بحرانی افت دمای بدن - مصرف آب خنک و حرکات کششی سبک', status: 'low' },
            { time: '۰۶:۰۰ - ۰۷:۰۰', desc: 'پایان شیفت - آماده‌سازی چشم‌ها برای خواب و عینک ضد نور', status: 'mid' },
          ],
        };
      case 'morning':
      case 'custom':
        return {
          title: 'پروتکل شیفت روز و صبحگاهی (ساعت ۰۷:۰۰ الی ۱۹:۰۰)',
          circadianPhase: 'انطباق حداکثری با نور طبیعی روز',
          anchorSleep: 'خواب شبانه استاندارد: ۲۲:۳۰ تا ۰۵:۳۰ صبح (۷ ساعت)',
          powerNap: 'چرت کوتاه ریکاوری: ۲۰ دقیقه بلافاصله پس از بازگشت به خانه (ساعت ۱۹:۴۵)',
          caffeineCutoff: 'آخرین فنجان چای یا قهوه حداکثر ساعت ۱۴:۰۰',
          blueLightWarning: 'کاهش نور آبی گوشی و تلویزیون از ساعت ۲۱:۰۰',
          nutritionAdvice: 'صبحانه مغذی با تخم‌مرغ و غلات کامل برای تامین انرژی پایدار ۱۲ ساعته',
          recoveryScore: 95,
          energySteps: [
            { time: '۰۷:۰۰ - ۱۲:۰۰', desc: 'پیک راندمان ذهنی و بدنی', status: 'high' },
            { time: '۱۳:۳۰ - ۱۵:۰۰', desc: 'افت طبیعی انرژی بعد از ناهار - پیاده‌روی ۵ دقیقه‌ای', status: 'low' },
            { time: '۱۶:۰۰ - ۱۹:۰۰', desc: 'تمرکز روی بستن امور روزانه و گزارش‌نویسی', status: 'mid' },
          ],
        };
      case 'evening':
        return {
          title: 'پروتکل شیفت عصر (ساعت ۱۵:۰۰ الی ۲۳:۰۰)',
          circadianPhase: 'ثبات ریتم بعدازظهر',
          anchorSleep: 'خواب شبانه: ۲۴:۳۰ تا ۰۸:۳۰ صبح (۸ ساعت کامل)',
          powerNap: 'اختیاری: ۱۵ دقیقه قبل از حرکت در ساعت ۱۳:۰۰',
          caffeineCutoff: 'قطع کافئین از ساعت ۱۸:۰۰',
          blueLightWarning: 'فضای آرام و تاریک بعد از بازگشت به منزل در ساعت ۲۳:۳۰',
          nutritionAdvice: 'شام بسیار سبک در ساعت ۲۱:۰۰ جهت جلوگیری از رفلاکس معده در خواب',
          recoveryScore: 92,
          energySteps: [
            { time: '۱۵:۰۰ - ۱۹:۰۰', desc: 'اوج راندمان کاری', status: 'high' },
            { time: '۲۰:۰۰ - ۲۳:۰۰', desc: 'حفظ آرامش و آمادگی برای خواب پس از شیفت', status: 'mid' },
          ],
        };
      default: // OFF / 24h
        return {
          title: 'پروتکل روز استراحت (آف) و بازتنظیم بدن',
          circadianPhase: 'تخلیه سموم مغزی و جبران بدهی خواب',
          anchorSleep: 'خواب ترمیمی: ۲۳:۰۰ تا ۰۸:۰۰ صبح بدون کوک کردن زنگ اجباری',
          powerNap: 'چرت عصرگاهی: ۳۰ دقیقه در بازه ساعت ۱۵:۰۰ تا ۱۶:۰۰',
          caffeineCutoff: 'محدودیت مصرف کافئین تا ۱ فنجان صبحگاهی',
          blueLightWarning: 'حداقل ۲ ساعت در معرض نور مستقیم آفتاب قرار گرفتن برای سنتز ویتامین D',
          nutritionAdvice: 'هیدراتاسیون فراوان (۸ لیوان آب) و مصرف سالاد و آنتی‌اکسیدان‌ها',
          recoveryScore: 99,
          energySteps: [
            { time: 'صبح', desc: 'پیاده‌روی در فضای باز و جذب آفتاب', status: 'high' },
            { time: 'عصر', desc: 'ورزش سبک یا استخر و ریکاوری عضلات', status: 'high' },
          ],
        };
    }
  };

  const protocol = getProtocol(selectedShiftForAdvice);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto text-right">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 flex items-center justify-center font-bold">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>مرکز هوشمند مدیریت خواب، بیوریتم و انرژی شیفت‌کاران</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold">
                  علمی
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تنظیم ساعات خواب، زمان قطع کافئین و ارتقای سلامت در شیفت‌های متوالی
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

        {/* Shift Type Switcher for tailored advice */}
        <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            انتخاب نوع شیفت برای دریافت برنامه اختصاصی خواب و ریکاوری:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'night', label: '🌙 شیفت شب', desc: 'ساعت ۱۹ تا ۰۷' },
              { id: 'day', label: '☀️ شیفت روزکار', desc: 'ساعت ۰۷ تا ۱۹' },
              { id: 'evening', label: '🌇 شیفت عصر', desc: 'ساعت ۱۵ تا ۲۳' },
              { id: 'off', label: '☕ روز استراحت (آف)', desc: 'ریکاوری و بازتنظیم' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedShiftForAdvice(item.id as ShiftType)}
                className={`p-2.5 rounded-xl border text-right transition cursor-pointer ${
                  selectedShiftForAdvice === item.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm font-black'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="text-xs block">{item.label}</span>
                <span className={`text-[10px] block opacity-80 ${selectedShiftForAdvice === item.id ? 'text-white' : 'text-slate-400'}`}>
                  {item.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Energy & Sleep Status Card */}
        <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white p-4.5 rounded-3xl shadow-md space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-amber-300">
                <BatteryCharging className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-white">{protocol.title}</h4>
                <p className="text-xs text-indigo-200">{protocol.circadianPhase}</p>
              </div>
            </div>

            <div className="text-left bg-white/10 px-3 py-1.5 rounded-2xl border border-white/10">
              <span className="text-[10px] text-indigo-200 block">شاخص ریکاوری بیولوژیک:</span>
              <span className="text-sm font-black text-emerald-300">%{toPersianDigits(protocol.recoveryScore)} عالی</span>
            </div>
          </div>

          {/* Quick Schedule Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
            <div className="bg-black/25 p-3 rounded-2xl border border-white/10 space-y-1">
              <div className="flex items-center gap-1.5 text-indigo-300 font-bold">
                <Bed className="w-4 h-4" />
                <span>ساعت خواب اصلی (Anchor Sleep):</span>
              </div>
              <p className="text-white font-black text-xs leading-relaxed">{protocol.anchorSleep}</p>
            </div>

            <div className="bg-black/25 p-3 rounded-2xl border border-white/10 space-y-1">
              <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Coffee className="w-4 h-4" />
                <span>زمان قطع مصرف کافئین:</span>
              </div>
              <p className="text-white font-black text-xs leading-relaxed">{protocol.caffeineCutoff}</p>
            </div>
          </div>
        </div>

        {/* Actionable Rules Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Power Nap */}
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-black">
              <Sparkles className="w-4 h-4" />
              <span>چرت انرژی‌بخش (Power Nap):</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
              {protocol.powerNap}
            </p>
          </div>

          {/* Blue light */}
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-black">
              <Eye className="w-4 h-4" />
              <span>مدیریت نور و ملاتونین:</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
              {protocol.blueLightWarning}
            </p>
          </div>

          {/* Nutrition */}
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5 sm:col-span-2">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-black">
              <Activity className="w-4 h-4" />
              <span>تغذیه هماهنگ با ریتم شبانه‌روزی (Circadian Nutrition):</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
              {protocol.nutritionAdvice}
            </p>
          </div>
        </div>

        {/* Shift Energy Timeline Curve */}
        <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
          <h5 className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>منحنی پیش‌بینی سطح هوشیاری در طول شیفت:</span>
          </h5>

          <div className="space-y-1.5">
            {protocol.energySteps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/60 text-xs"
              >
                <span className="font-mono font-bold text-indigo-600 dark:text-sky-300 text-[11px] shrink-0">
                  {toPersianDigits(step.time)}
                </span>
                <span className="text-slate-700 dark:text-slate-300 text-[11px] px-2">{step.desc}</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                    step.status === 'high'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                      : step.status === 'low'
                      ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {step.status === 'high' ? 'پیک انرژی' : step.status === 'low' ? 'پنجره افت' : 'متوسط'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] text-slate-400">
            بر اساس استانداردهای بین‌المللی سلامت نوبت‌کاران (NIOSH & Circadian Institute)
          </span>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs cursor-pointer shadow-xs transition"
          >
            متوجه شدم و بستن
          </button>
        </div>
      </div>
    </div>
  );
};
