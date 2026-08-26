import React, { useState, useEffect } from 'react';
import {
  Moon,
  Sun,
  Coffee,
  Activity,
  Bed,
  Sparkles,
  AlertTriangle,
  Clock,
  Utensils,
  Plus
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import { getTodayJalali, toPersianDigits } from '../utils/jalali';
import { resolveShiftForDate } from '../utils/patternEngine';

interface HealthAdvisorProps {
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
}

export const HealthAdvisor: React.FC<HealthAdvisorProps> = ({
  activeProfile,
  dayOverrides,
}) => {
  const today = getTodayJalali();
  const currentShift = resolveShiftForDate(
    activeProfile,
    today,
    dayOverrides
  );

  // Tomorrow's shift to prepare in advance
  let tomorrowYear = today.year;
  let tomorrowMonth = today.month;
  let tomorrowDay = today.day + 1;
  if (tomorrowDay > 30) {
    tomorrowDay = 1;
    tomorrowMonth = tomorrowMonth === 12 ? 1 : tomorrowMonth + 1;
  }
  const tomorrowShift = resolveShiftForDate(
    activeProfile,
    { year: tomorrowYear, month: tomorrowMonth, day: tomorrowDay },
    dayOverrides
  );

  const [activeNapTimer, setActiveNapTimer] = useState<number | null>(null);
  const [napSecondsLeft, setNapSecondsLeft] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState<number>(() => {
    const saved = localStorage.getItem(`water_${today.year}_${today.month}_${today.day}`);
    return saved ? Number(saved) : 4;
  });

  const handleAddWater = () => {
    const next = waterGlasses + 1;
    setWaterGlasses(next);
    localStorage.setItem(`water_${today.year}_${today.month}_${today.day}`, String(next));
  };

  const handleStartNap = (minutes: number) => {
    setActiveNapTimer(minutes);
    setNapSecondsLeft(minutes * 60);
    setIsTimerRunning(true);
  };

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && napSecondsLeft > 0) {
      interval = setInterval(() => {
        setNapSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            // Play gentle notification sound
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = audioCtx.createOscillator();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(800, audioCtx.currentTime);
              osc.connect(audioCtx.destination);
              osc.start();
              osc.stop(audioCtx.currentTime + 1.2);
            } catch (e) {}
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, napSecondsLeft]);

  const isNightShift = currentShift?.step?.type === 'night' || tomorrowShift?.step?.type === 'night';
  const is24hShift = currentShift?.step?.type === '24h' || tomorrowShift?.step?.type === '24h';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-indigo-700/50">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 backdrop-blur-md rounded-full border border-indigo-400/30 text-indigo-200 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>دستیار هوشمند سلامت و چرخه زیستی شیفت‌کاران (Circadian Rhythm)</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight">
              مدیریت خواب، انرژی و بازیابی توان بدنی
            </h2>
            <p className="text-xs md:text-sm text-indigo-200/90 max-w-2xl leading-relaxed">
              وضعیت شیفت امروز شما: <span className="font-bold text-amber-300">{currentShift ? currentShift.displayTitle : 'استراحت / آف'}</span>. پروتکل‌های زیر بر اساس آخرین پژوهش‌های طب کار و پزشکی خواب جهت حفظ شادابی و سلامت قلب شما تنظیم شده است.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
            <Activity className="w-8 h-8 text-emerald-400 animate-pulse" />
            <div>
              <div className="text-[11px] text-indigo-200">سطح هشیاری برآوردی</div>
              <div className="text-base font-black text-white">
                {isNightShift ? 'نیاز به تثبیت نور' : 'وضعیت مطلوب (۸۵٪)'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Modules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Module 1: Sleep Strategy Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <Bed className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">راهبرد خواب اختصاصی</h3>
                <span className="text-[11px] text-slate-500">پروتکل مناسب شیفت شما</span>
              </div>
            </div>
            <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-lg text-[10px] font-bold">
              {currentShift?.step?.type || 'off'}
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isNightShift ? (
              <>
                <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900/40">
                  <div className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5 mb-1">
                    <Moon className="w-3.5 h-3.5 text-indigo-500" />
                    <span>خواب پیش از شیفت شب:</span>
                  </div>
                  <p className="text-[11px]">
                    ساعت ۱۴:۳۰ تا ۱۷:۰۰ به مدت ۹۰ تا ۱۲۰ دقیقه استراحت در اتاق کاملاً تاریک و خنک.
                  </p>
                </div>
                <div className="p-3 bg-amber-50/50 dark:bg-amber-950/30 rounded-2xl border border-amber-100 dark:border-amber-900/40">
                  <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5 mb-1">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    <span>خواب بعد از شیفت شب:</span>
                  </div>
                  <p className="text-[11px]">
                    هنگام برگشت به منزل عینک آفتابی بزنید. از ساعت ۸:۳۰ صبح تا ساعت ۱۳:۳۰ بخوابید تا چرخه REM تکمیل شود.
                  </p>
                </div>
              </>
            ) : is24hShift ? (
              <div className="p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/40">
                <div className="font-bold text-blue-900 dark:text-blue-200 mb-1">پروتکل شیفت ۲۴ ساعته:</div>
                <p className="text-[11px]">
                  حتماً در طول ۲۴ ساعت دو نوبت چرت استراتژیک (ساعت ۱۴ و ساعت ۳ صبح) به مدت ۳۰ دقیقه داشته باشید.
                </p>
              </div>
            ) : (
              <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900/40">
                <div className="font-bold text-emerald-900 dark:text-emerald-200 mb-1">شیفت روزکار / استراحت:</div>
                <p className="text-[11px]">
                  خواب منظم از ساعت ۲۳:۰۰ تا ۰۶:۳۰ صبح بهترین ریتم ترشح هورمون ملاتونین و سوماتوتروپین را فراهم می‌کند.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Module 2: Caffeine & Diet Strategy */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Coffee className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">تغذیه و زمان مصرف کافئین</h3>
                <span className="text-[11px] text-slate-500">پنجره هوشیاری بدون افت انرژی</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
              <span className="text-slate-600 dark:text-slate-300 font-medium">بهترین زمان چای / قهوه:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-[11px] font-mono">
                {isNightShift ? '۲۰:۳۰ تا ۰۱:۳۰ بامداد' : '۰۹:۰۰ تا ۱۱:۳۰ صبح'}
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-rose-50/50 dark:bg-rose-950/30 rounded-xl border border-rose-100 dark:border-rose-900/30 text-rose-700 dark:text-rose-300">
              <span className="font-medium flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>ممنوعیت کافئین:</span>
              </span>
              <span className="font-bold text-[11px]">
                {isNightShift ? 'بعد از ساعت ۰۲:۳۰ شب' : 'بعد از ساعت ۱۸:۰۰'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span className="flex items-center gap-1">
                  <Utensils className="w-3.5 h-3.5 text-blue-500" />
                  <span>ثبت نوشیدن آب روزانه:</span>
                </span>
                <span className="font-mono text-blue-600 dark:text-blue-400">{toPersianDigits(waterGlasses)} لیوان</span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={handleAddWater}
                  className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>یک لیوان دیگر نوشیدم</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Module 3: Power Nap Timer */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">تایمر چرت کوتاه (Power Nap)</h3>
                <span className="text-[11px] text-slate-500">۲۰ دقیقه جهت ریست مغز</span>
              </div>
            </div>
          </div>

          <div className="text-center py-2">
            {isTimerRunning ? (
              <div className="space-y-2">
                <div className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400 tracking-wider">
                  {Math.floor(napSecondsLeft / 60)}:{(napSecondsLeft % 60).toString().padStart(2, '0')}
                </div>
                <div className="text-xs text-slate-500">چشمان خود را ببندید و در آرامش نفس بکشید...</div>
                <button
                  onClick={() => setIsTimerRunning(false)}
                  className="px-4 py-1 bg-rose-100 text-rose-700 rounded-xl text-xs font-bold hover:bg-rose-200 cursor-pointer"
                >
                  توقف تایمر
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  چرت ۲۰ دقیقه‌ای بدون وارد شدن به فاز خواب عمیق، خستگی شیفت را رفع کرده و مانع گیجی بیداری می‌شود.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={() => handleStartNap(15)}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    ۱۵ دقیقه
                  </button>
                  <button
                    onClick={() => handleStartNap(20)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-500/20 cursor-pointer"
                  >
                    ۲۰ دقیقه طلایی
                  </button>
                  <button
                    onClick={() => handleStartNap(30)}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    ۳۰ دقیقه
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
