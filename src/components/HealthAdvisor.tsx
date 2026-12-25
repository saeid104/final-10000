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
  Plus,
  Minus,
  CheckCircle2,
  Heart,
  Eye,
  Flame,
  Volume2,
  RefreshCw,
  BellRing,
  Calendar,
  ShieldAlert,
  Zap,
  Info,
  HeartPulse,
  Apple,
  Glasses,
  Check,
  Save,
  FileText,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { ShiftProfile, DayOverride, ShiftType } from '../types';
import {
  getTodayJalali,
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
} from '../utils/jalali';
import { resolveShiftForDate } from '../utils/patternEngine';
import { soundSynth } from '../utils/audioAlert';
import { MonthlyHealthReport } from './MonthlyHealthReport';
import { Capacitor } from '@capacitor/core';
import { nativeShiftAlarm } from '../utils/nativeShiftAlarm';

interface HealthAdvisorProps {
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
  onOpenAlarmConfig?: () => void;
}

export const HealthAdvisor: React.FC<HealthAdvisorProps> = ({
  activeProfile,
  dayOverrides,
  onOpenAlarmConfig,
}) => {
  const today = getTodayJalali();
  const currentWeekdayIdx = getWeekdayIndex(today);
  const weekdayName = WEEKDAY_NAMES_FA[currentWeekdayIdx];

  // Current shift resolution
  const currentShift = resolveShiftForDate(activeProfile, today, dayOverrides);

  // Tomorrow's shift calculation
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

  // 1. Sleep Calculator States
  const defaultBedTime = currentShift?.step?.type === 'night' ? '08:30' : '23:00';
  const [bedTimeInput, setBedTimeInput] = useState<string>(defaultBedTime);
  const [calculatedWakeCycles, setCalculatedWakeCycles] = useState<
    { cycles: number; durationHours: number; wakeTime: string; label: string; score: string }[]
  >([]);

  // 2. Caffeine Intake Log & Live Cut-off Tracker
  const [caffeineLogs, setCaffeineLogs] = useState<{ id: string; name: string; mg: number; time: string }[]>(() => {
    const saved = localStorage.getItem(`caffeine_log_${today.year}_${today.month}_${today.day}`);
    return saved ? JSON.parse(saved) : [];
  });

  // 3. Hydration Log State
  const [waterGlasses, setWaterGlasses] = useState<number>(() => {
    const saved = localStorage.getItem(`water_${today.year}_${today.month}_${today.day}`);
    return saved ? Number(saved) : 3;
  });
  const targetWaterGlasses = currentShift?.step?.type === 'night' || currentShift?.step?.type === '24h' ? 10 : 8;

  // 4. Power Nap Live Timer States
  const [activeNapMinutes, setActiveNapMinutes] = useState<number>(20);
  const [napSecondsLeft, setNapSecondsLeft] = useState<number>(20 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [timerFinished, setTimerFinished] = useState<boolean>(false);

  // 5. Fatigue Quick Assessment States
  const [fatigueQ1, setFatigueQ1] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`shiftyar_fatigue_${today.year}_${today.month}_${today.day}`);
      if (saved) return JSON.parse(saved).q1 ?? 2;
    } catch {}
    return 2;
  });
  const [fatigueQ2, setFatigueQ2] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`shiftyar_fatigue_${today.year}_${today.month}_${today.day}`);
      if (saved) return JSON.parse(saved).q2 ?? 2;
    } catch {}
    return 2;
  });
  const [fatigueQ3, setFatigueQ3] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`shiftyar_fatigue_${today.year}_${today.month}_${today.day}`);
      if (saved) return JSON.parse(saved).q3 ?? 2;
    } catch {}
    return 2;
  });
  const [fatigueQ4, setFatigueQ4] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`shiftyar_fatigue_${today.year}_${today.month}_${today.day}`);
      if (saved) return JSON.parse(saved).q4 ?? 2;
    } catch {}
    return 2;
  });

  // 6. Active Sleep Cycle Alarm Management
  const [activeAlarm, setActiveAlarm] = useState<{
    wakeTime: string;
    cycles: number;
    label: string;
    durationHours: number;
    enabled: boolean;
    scheduledTime?: number;
  } | null>(() => {
    try {
      if (Capacitor.getPlatform() === 'android') return null;
      const saved = localStorage.getItem('shiftyar_active_sleep_alarm');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [alarmRinging, setAlarmRinging] = useState<boolean>(false);
  const [alarmToast, setAlarmToast] = useState<string | null>(null);
  const [alarmBusy, setAlarmBusy] = useState(false);

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return;
    let cancelled = false;
    const refresh = () => nativeShiftAlarm.sleepStatus().then(({ time }) => {
      if (cancelled) return;
      if (time <= Date.now()) {
        setActiveAlarm(null);
        return;
      }
      const saved = localStorage.getItem('shiftyar_active_sleep_alarm');
      const alarm = saved ? JSON.parse(saved) : null;
      if (alarm?.scheduledTime === time) setActiveAlarm(alarm);
    }).catch(() => {
      if (!cancelled) setAlarmToast('وضعیت زنگ خواب قابل بررسی نیست.');
    });
    refresh();
    const interval = setInterval(refresh, 15000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  const handleSetAlarmForCycle = async (cycle: {
    wakeTime: string;
    cycles: number;
    label: string;
    durationHours: number;
  }) => {
    if (alarmBusy) return;
    const [bedHour, bedMinute] = bedTimeInput.split(':').map(Number);
    if (!Number.isInteger(bedHour) || !Number.isInteger(bedMinute)) return;
    const scheduled = new Date();
    scheduled.setHours(bedHour, bedMinute, 0, 0);
    if (scheduled.getTime() <= Date.now()) scheduled.setDate(scheduled.getDate() + 1);
    scheduled.setMinutes(scheduled.getMinutes() + 15 + cycle.durationHours * 60);
    if (Capacitor.getPlatform() === 'android') {
      setAlarmBusy(true);
      try {
        const permission = await nativeShiftAlarm.status();
        if (!permission.notifications || !permission.exactAlarms) {
          setAlarmToast('برای تنظیم زنگ خواب، ابتدا مجوزهای اعلان و آلارم دقیق را در تنظیمات بیدارباش فعال کنید.');
          return;
        }
        await nativeShiftAlarm.setSleepAlarm({ time: scheduled.getTime() });
      } catch {
        setAlarmToast('تنظیم زنگ خواب ناموفق بود؛ مجوزهای بیدارباش را بررسی کنید.');
        return;
      } finally {
        setAlarmBusy(false);
      }
    }
    const newAlarm = {
      wakeTime: cycle.wakeTime,
      cycles: cycle.cycles,
      label: cycle.label,
      durationHours: cycle.durationHours,
      enabled: true,
      scheduledTime: scheduled.getTime(),
    };
    setActiveAlarm(newAlarm);
    try {
      localStorage.setItem('shiftyar_active_sleep_alarm', JSON.stringify(newAlarm));
    } catch (e) {}

    // Calculate time remaining
    const now = new Date();
    const diffMinutes = Math.ceil((scheduled.getTime() - now.getTime()) / 60000);
    const leftH = Math.floor(diffMinutes / 60);
    const leftM = diffMinutes % 60;
    const remainingText = leftH > 0
      ? `${toPersianDigits(leftH)} ساعت و ${toPersianDigits(leftM)} دقیقه`
      : `${toPersianDigits(leftM)} دقیقه`;

    setAlarmToast(Capacitor.getPlatform() === 'android'
      ? `⏰ زنگ خواب برای ${scheduled.toLocaleDateString('fa-IR')} ساعت ${toPersianDigits(cycle.wakeTime)} تنظیم شد (${remainingText} باقیمانده).`
      : `⏰ یادآوری ساعت ${toPersianDigits(cycle.wakeTime)} فقط در همین صفحه و هنگام باز بودن برنامه بررسی می‌شود (${remainingText} باقیمانده). برای بیدار شدن از ساعت گوشی استفاده کنید.`);
    playChimeSound();

    setTimeout(() => {
      setAlarmToast(null);
    }, 5000);
  };

  const handleCancelAlarm = async () => {
    if (alarmBusy) return;
    if (Capacitor.getPlatform() === 'android') {
      setAlarmBusy(true);
      try {
        await nativeShiftAlarm.setSleepAlarm({ time: 0 });
      } catch {
        setAlarmToast('لغو زنگ خواب ناموفق بود؛ دوباره تلاش کنید.');
        return;
      } finally {
        setAlarmBusy(false);
      }
    }
    setActiveAlarm(null);
    try {
      localStorage.removeItem('shiftyar_active_sleep_alarm');
    } catch (e) {}
    soundSynth.stop();
    setAlarmRinging(false);
    setAlarmToast('زنگ بیدارباش لغو شد.');
    setTimeout(() => setAlarmToast(null), 3000);
  };

  const handleTestAlarmSound = () => {
    soundSynth.stop();
    soundSynth.playSound('gentle_piano_continuous', true);
    setAlarmToast('در حال پخش صدای نمونه آلارم بیدارباش...');
    setTimeout(() => {
      soundSynth.stop();
      setAlarmToast(null);
    }, 6000);
  };

  // Alarm background live checker
  useEffect(() => {
    if (Capacitor.getPlatform() === 'android') return;
    if (!activeAlarm || !activeAlarm.enabled) return;
    const interval = setInterval(() => {
      const now = new Date();
      const currentH = now.getHours().toString().padStart(2, '0');
      const currentM = now.getMinutes().toString().padStart(2, '0');
      const currentTimeStr = `${currentH}:${currentM}`;

      if (currentTimeStr === activeAlarm.wakeTime && !alarmRinging) {
        setAlarmRinging(true);
        soundSynth.playSound('gentle_piano_continuous', true);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [activeAlarm, alarmRinging]);

  // 7. Tab selection inside Health Advisor - Consolidated into 3 core sections:
  // (1) monthly_report: Visual Report & Charts Dashboard
  // (2) sleep_calc: Sleep & Wake Cycle Calculator (+ Power Nap + Night Protocol)
  // (3) daily_tracker: Daily Health & Shift Tracker (Hydration + Caffeine + Fatigue Test)
  const [activeSection, setActiveSection] = useState<'monthly_report' | 'sleep_calc' | 'daily_tracker'>('monthly_report');
  const [activeTrackerSub, setActiveTrackerSub] = useState<'hydration' | 'caffeine' | 'fatigue_test'>('hydration');
  const [activeSleepSub, setActiveSleepSub] = useState<'cycles' | 'nap' | 'nutrition_light'>('cycles');

  // Quick One-Touch Sleep Log States for Today
  const todaySleepKey = `shiftyar_sleep_log_${today.year}_${today.month}_${today.day}`;
  const [quickSleepHours, setQuickSleepHours] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(todaySleepKey);
      if (saved) {
        const p = JSON.parse(saved);
        return p.usefulHours || 7;
      }
    } catch {}
    return 7;
  });
  const [quickSleepQuality, setQuickSleepQuality] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(todaySleepKey);
      if (saved) {
        const p = JSON.parse(saved);
        return p.qualityRating || 4;
      }
    } catch {}
    return 4;
  });
  const [quickSleepSavedToast, setQuickSleepSavedToast] = useState<boolean>(false);

  const handleSaveQuickSleep = (hours: number, quality: number) => {
    setQuickSleepHours(hours);
    setQuickSleepQuality(quality);
    const logData = {
      date: `${today.year}/${today.month}/${today.day}`,
      usefulHours: hours,
      disturbedHours: 1,
      qualityRating: quality,
      notes: 'ثبت سریع از پنل دستیار سلامت',
      timestamp: Date.now(),
    };
    try {
      localStorage.setItem(todaySleepKey, JSON.stringify(logData));
      setQuickSleepSavedToast(true);
      setTimeout(() => setQuickSleepSavedToast(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  // Calculate sleep cycles when bedTimeInput changes
  useEffect(() => {
    try {
      const [hStr, mStr] = bedTimeInput.split(':');
      const bedH = parseInt(hStr, 10);
      const bedM = parseInt(mStr, 10);
      if (isNaN(bedH) || isNaN(bedM)) return;

      const totalBedMinutes = bedH * 60 + bedM;
      // Normal human takes ~14-15 minutes to fall asleep
      const fallAsleepDelay = 15;

      const cycles = [
        { cycles: 3, durationHours: 4.5, label: 'حداقل ریکاوری اضطراری (۳ چرخه)', score: '۶۵٪' },
        { cycles: 4, durationHours: 6.0, label: 'خواب مناسب و سبک (۴ چرخه)', score: '۸۵٪' },
        { cycles: 5, durationHours: 7.5, label: 'خواب کامل و ایده‌آل (۵ چرخه)', score: '۱۰۰٪' },
        { cycles: 6, durationHours: 9.0, label: 'خواب عمیق بازسازی توان (۶ چرخه)', score: '۹۵٪' },
      ].map((c) => {
        const totalSleepMinutes = totalBedMinutes + fallAsleepDelay + c.durationHours * 60;
        const wakeH = Math.floor((totalSleepMinutes / 60) % 24);
        const wakeM = totalSleepMinutes % 60;
        const wakeTime = `${wakeH.toString().padStart(2, '0')}:${wakeM.toString().padStart(2, '0')}`;
        return {
          ...c,
          wakeTime,
        };
      });

      setCalculatedWakeCycles(cycles);
    } catch (e) {
      console.error(e);
    }
  }, [bedTimeInput]);

  // Handle Water glasses
  const handleAddWater = () => {
    const next = waterGlasses + 1;
    setWaterGlasses(next);
    localStorage.setItem(`water_${today.year}_${today.month}_${today.day}`, String(next));
  };

  const handleRemoveWater = () => {
    if (waterGlasses <= 0) return;
    const next = waterGlasses - 1;
    setWaterGlasses(next);
    localStorage.setItem(`water_${today.year}_${today.month}_${today.day}`, String(next));
  };

  // Handle Caffeine Log
  const handleAddCaffeine = (name: string, mg: number) => {
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const newLog = {
      id: `caff-${Date.now()}`,
      name,
      mg,
      time: timeStr,
    };
    const updated = [newLog, ...caffeineLogs];
    setCaffeineLogs(updated);
    localStorage.setItem(`caffeine_log_${today.year}_${today.month}_${today.day}`, JSON.stringify(updated));
  };

  const handleClearCaffeine = () => {
    setCaffeineLogs([]);
    localStorage.removeItem(`caffeine_log_${today.year}_${today.month}_${today.day}`);
  };

  const totalCaffeineMg = caffeineLogs.reduce((sum, item) => sum + item.mg, 0);

  // Play Synthesizer Chime
  const playChimeSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.3); // A5

      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.5);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 1.5);
    } catch (e) {
      console.warn('Audio chime failed', e);
    }
  };

  // Nap timer effect
  const handleStartNap = (minutes: number) => {
    setActiveNapMinutes(minutes);
    setNapSecondsLeft(minutes * 60);
    setIsTimerRunning(true);
    setTimerFinished(false);
  };

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && napSecondsLeft > 0) {
      interval = setInterval(() => {
        setNapSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            setTimerFinished(true);
            playChimeSound();
            try {
              localStorage.setItem(
                `shiftyar_nap_${today.year}_${today.month}_${today.day}`,
                JSON.stringify({
                  taken: true,
                  minutes: activeNapMinutes,
                  timestamp: Date.now(),
                })
              );
            } catch (e) {}
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, napSecondsLeft, activeNapMinutes, today]);

  // Fatigue score calculation (0 - 100)
  const fatigueScore = Math.round(((5 - fatigueQ1 + (5 - fatigueQ2) + (5 - fatigueQ3) + (5 - fatigueQ4)) / 16) * 100);

  // Auto-save fatigue score whenever questions are answered
  useEffect(() => {
    try {
      localStorage.setItem(
        `shiftyar_fatigue_${today.year}_${today.month}_${today.day}`,
        JSON.stringify({
          score: fatigueScore,
          q1: fatigueQ1,
          q2: fatigueQ2,
          q3: fatigueQ3,
          q4: fatigueQ4,
          timestamp: Date.now(),
        })
      );
    } catch (e) {}
  }, [fatigueScore, fatigueQ1, fatigueQ2, fatigueQ3, fatigueQ4, today]);

  const isNightShift = currentShift?.step?.type === 'night';
  const is24hShift = currentShift?.step?.type === '24h';

  // Calculate Caffeine Cut-off Time based on Bedtime
  const getCaffeineCutoffTime = () => {
    try {
      const [hStr, mStr] = bedTimeInput.split(':');
      let bedH = parseInt(hStr, 10);
      const bedM = parseInt(mStr, 10);
      // Caffeine takes 6 hours to clear 50-75% from blood
      let cutoffH = bedH - 6;
      if (cutoffH < 0) cutoffH += 24;
      return `${cutoffH.toString().padStart(2, '0')}:${(bedM || 0).toString().padStart(2, '0')}`;
    } catch (e) {
      return isNightShift ? '۰۲:۳۰ بامداد' : '۱۷:۰۰';
    }
  };

  return (
    <div className="space-y-5 text-right animate-in fade-in duration-200">
      {/* 1. Header Banner & Quick Shift Summary */}
      <div className="bg-gradient-to-l from-slate-950 via-blue-950 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-indigo-700/40 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-blue-600/20 via-transparent to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-sky-200 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>مرکز سلامت و چرخه زیستی شیفت‌کاران (Circadian Health Suite)</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <span>مدیریت خواب، بیوریتم و کاهش خستگی شیفت</span>
            </h2>
            <div className="text-xs sm:text-sm text-sky-200/90 flex items-center gap-2 flex-wrap">
              <span>امروز: <strong>{weekdayName} {toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]}</strong></span>
              <span>•</span>
              <span>شیفت شما: <strong className="text-amber-300">{currentShift ? currentShift.displayTitle : 'استراحت / آف'}</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15">
            <Activity className="w-7 h-7 text-emerald-400 shrink-0" />
            <div>
              <div className="text-[11px] text-sky-200">شاخص ریکاوری بدنی</div>
              <div className="text-base font-black text-white font-mono">
                {fatigueScore >= 75 ? `${toPersianDigits(fatigueScore)}٪ (مطلوب)` : fatigueScore >= 50 ? `${toPersianDigits(fatigueScore)}٪ (متوسط)` : `${toPersianDigits(fatigueScore)}٪ (نیاز به استراحت)`}
              </div>
            </div>
          </div>
        </div>

        {/* Quick One-Touch Sleep Log Bar for Today */}
        <div className="mt-4 pt-3 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <Bed className="w-4 h-4 text-sky-300" />
            <span className="text-sky-200">ثبت سریع خواب امروز ({toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]}):</span>
            <div className="flex items-center gap-1 bg-black/25 p-0.5 rounded-xl">
              {[4, 5.5, 6, 7, 8, 9].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => handleSaveQuickSleep(h, quickSleepQuality)}
                  className={`px-2 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    quickSleepHours === h
                      ? 'bg-blue-500 text-white shadow-xs'
                      : 'text-sky-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {toPersianDigits(h)} س
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs text-sky-200">
              <span>کیفیت:</span>
              {[
                { r: 2, label: 'ضعیف', emoji: '🥱' },
                { r: 3, label: 'متوسط', emoji: '😐' },
                { r: 4, label: 'خوب', emoji: '😊' },
                { r: 5, label: 'عالی', emoji: '🌟' },
              ].map((q) => (
                <button
                  key={q.r}
                  type="button"
                  onClick={() => handleSaveQuickSleep(quickSleepHours, q.r)}
                  className={`px-2 py-1 rounded-lg text-xs transition cursor-pointer ${
                    quickSleepQuality === q.r
                      ? 'bg-amber-400 text-slate-950 font-black'
                      : 'hover:bg-white/10 text-slate-300'
                  }`}
                  title={q.label}
                >
                  <span>{q.emoji}</span>
                </button>
              ))}
            </div>

            {quickSleepSavedToast && (
              <span className="text-xs font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-2 py-0.5 rounded-lg animate-in fade-in">
                ✓ ثبت شد
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Interactive Section Nav Switcher - 3 Consolidated High-Value Sections */}
      <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveSection('monthly_report')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
            activeSection === 'monthly_report'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 ring-2 ring-rose-400/40'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-slate-700/50'
          }`}
        >
          <HeartPulse className="w-4 h-4" />
          <span className="hidden sm:inline">داشبورد و نمودار سلامت ماهانه</span>
          <span className="sm:hidden">گزارش ماهانه</span>
        </button>

        <button
          onClick={() => setActiveSection('sleep_calc')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
            activeSection === 'sleep_calc'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-400/40'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-slate-700/50'
          }`}
        >
          <Bed className="w-4 h-4" />
          <span className="hidden sm:inline">محاسبه چرخه خواب و چرت</span>
          <span className="sm:hidden">چرخه خواب</span>
        </button>

        <button
          onClick={() => setActiveSection('daily_tracker')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
            activeSection === 'daily_tracker'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 ring-2 ring-emerald-400/40'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-slate-700/50'
          }`}
        >
          <Utensils className="w-4 h-4" />
          <span className="hidden sm:inline">ثبت روزانه (آب، قهوه و خستگی)</span>
          <span className="sm:hidden">ثبت روزانه</span>
        </button>
      </div>

      {/* 3. Section Content Panels */}

      {/* Panel: Sleep & Rest Optimization (sleep_calc) */}
      {activeSection === 'sleep_calc' && (
        <div className="space-y-4">
          {/* Sub-tab navigation for Sleep Tools */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700/60 overflow-x-auto">
            <button
              onClick={() => setActiveSleepSub('calculator')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeSleepSub === 'calculator'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Bed className="w-4 h-4" />
              <span>محاسبه چرخه خواب و زنگ بیدارباش</span>
            </button>

            <button
              onClick={() => setActiveSleepSub('nap')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeSleepSub === 'nap'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>تایمر چرت استراتژیک (Power Nap)</span>
            </button>

            <button
              onClick={() => setActiveSleepSub('protocols')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeSleepSub === 'protocols'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Glasses className="w-4 h-4" />
              <span>پروتکل نور و عینک آفتابی</span>
            </button>
          </div>

          {/* Sub-view 1: Sleep Cycles & Alarm */}
          {activeSleepSub === 'calculator' && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              {/* Active Ringing Alarm Alert */}
              {alarmRinging && (
                <div className="p-4 bg-gradient-to-r from-amber-500 to-rose-600 text-white rounded-2xl shadow-xl flex items-center justify-between flex-wrap gap-3 animate-pulse">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                      <BellRing className="w-5 h-5 animate-bounce text-white" />
                    </div>
                    <div>
                      <div className="font-black text-sm sm:text-base">
                        ⏰ ساعت {toPersianDigits(activeAlarm?.wakeTime || '')} - زمان بیدارباش فرا رسید!
                      </div>
                      <div className="text-xs text-white/90">
                        پایان موفق {toPersianDigits(activeAlarm?.cycles || 5)} چرخه خواب REM با بالاترین سطح انرژی بدنی و مغزی
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundSynth.stop();
                      setAlarmRinging(false);
                    }}
                    className="px-5 py-2.5 bg-white text-slate-900 font-black text-xs rounded-xl shadow-lg hover:bg-slate-100 cursor-pointer transition"
                  >
                    بیدارم (قطع زنگ)
                  </button>
                </div>
              )}

              {/* Active Armed Alarm Banner */}
              {activeAlarm && activeAlarm.enabled && !alarmRinging && (
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 rounded-2xl flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
                      <BellRing className="w-4 h-4 animate-bounce" />
                    </div>
                    <div>
                      <div className="font-black text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                        <span>{Capacitor.getPlatform() === 'android' ? 'زنگ خواب تنظیم شد:' : 'یادآوری فقط در این صفحه:'}</span>
                        <span className="font-mono text-sm bg-emerald-100 dark:bg-emerald-900/80 px-2 py-0.5 rounded-md text-emerald-900 dark:text-emerald-200">
                          ساعت {toPersianDigits(activeAlarm.wakeTime)}
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                        برنامه‌ریزی‌شده برای اتمام {toPersianDigits(activeAlarm.cycles)} چرخه خواب کامل ({activeAlarm.durationHours} ساعت استراحت)
                        {activeAlarm.scheduledTime && `؛ تاریخ زنگ: ${new Date(activeAlarm.scheduledTime).toLocaleDateString('fa-IR')}`}
                        {Capacitor.getPlatform() !== 'android' && ' با بسته شدن برنامه یا خاموش شدن صفحه ممکن است پخش نشود؛ زنگ گوشی را تنظیم کنید.'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTestAlarmSound}
                      className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 rounded-xl font-bold text-[11px] flex items-center gap-1 cursor-pointer hover:bg-emerald-50 shadow-xs"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>تست صدا</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelAlarm}
                      disabled={alarmBusy}
                      className="px-2.5 py-1.5 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 rounded-xl font-bold text-[11px] cursor-pointer hover:bg-rose-100 shadow-xs"
                    >
                      لغو زنگ
                    </button>
                  </div>
                </div>
              )}

              {/* Alarm Feedback Toast */}
              {alarmToast && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in duration-150">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{alarmToast}</span>
                </div>
              )}

              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Bed className="w-5 h-5 text-blue-600" />
                <span>ماشین‌حساب هوشمند چرخه‌های خواب REM و بیدارباش باانرژی</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                هر چرخه خواب انسان ۹۰ دقیقه طول می‌کشد. بیدار شدن در انتهای چرخه مانع سردرد و لختی صبحگاهی می‌شود.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">ساعت به خواب رفتن:</label>
              <input
                type="time"
                value={bedTimeInput}
                onChange={(e) => setBedTimeInput(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {calculatedWakeCycles.map((cycle, idx) => {
              const isThisAlarmSet = activeAlarm?.enabled && activeAlarm.wakeTime === cycle.wakeTime;
              return (
                <div
                  key={idx}
                  className={`p-4 rounded-2xl border transition-all space-y-2 relative ${
                    isThisAlarmSet
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-600 ring-2 ring-emerald-500/40'
                      : cycle.cycles === 5
                      ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 ring-2 ring-blue-500/30'
                      : cycle.cycles === 4
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80'
                  }`}
                >
                  {isThisAlarmSet ? (
                    <span className="absolute -top-2.5 right-3 bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      <span>زنگ فعال</span>
                    </span>
                  ) : cycle.cycles === 5 ? (
                    <span className="absolute -top-2.5 right-3 bg-blue-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-sm">
                      پیشنهاد طلایی
                    </span>
                  ) : null}

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{cycle.label}</span>
                    <span className="text-xs font-black font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                      {cycle.durationHours} ساعت
                    </span>
                  </div>

                  <div className="text-2xl font-black font-mono text-slate-900 dark:text-white text-center py-1">
                    {cycle.wakeTime}
                  </div>

                  <div className="text-[10px] text-slate-500 dark:text-slate-400 text-center">
                    ساعت زنگ بیدارباش برای اتمام {toPersianDigits(cycle.cycles)} چرخه کامل
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSetAlarmForCycle(cycle)}
                    disabled={alarmBusy}
                    className={`w-full py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs active:scale-95 ${
                      isThisAlarmSet
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700 ring-1 ring-emerald-400'
                        : 'bg-blue-900 text-white hover:bg-blue-800 dark:bg-blue-700 dark:hover:bg-blue-600'
                    }`}
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span>
                      {isThisAlarmSet ? '✓ زنگ برای این ساعت کوک شد' : 'کوک کردن زنگ'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {onOpenAlarmConfig && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={onOpenAlarmConfig}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <span>تنظیمات پیشرفته آلارم و هماهنگی با برنامه شیفت‌های کاری</span>
                <span>←</span>
              </button>
            </div>
          )}

          {/* Scientific Protocols for the Shift */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>پروتکل‌های نور، ملاتونین و محافظت از قلب برای شیفت {currentShift?.displayTitle || 'جاری'}:</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white block mb-1">🕶️ مسیر بازگشت به منزل:</span>
                در شیفت‌های شب، حتماً هنگام خروج از محل کار عینک آفتابی تیره بزنید تا نور روز ترشح ملاتونین را در مغز خاموش نکند.
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white block mb-1">🌑 تاریکی و سکوت مطلق:</span>
                از چشم‌بند و گوش‌گیر استفاده کنید. دمای اتاق خواب را روی ۱۸ تا ۲۰ درجه سانتی‌گراد خنک نگه دارید.
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white block mb-1">🥗 تغذیه ضد رفلاکس:</span>
                قبل از خواب روزانه وعده غذایی سنگین، چرب و فست‌فود نخورید. یک لیوان شیر ولرم یا چند عدد بادام بهترین انتخاب است.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-view 2: Strategic Nap Timer inside sleep_calc */}
      {activeSection === 'sleep_calc' && activeSleepSub === 'nap' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-600" />
                <span>تایمر هوشمند چرت استراتژیک (Strategic Power Nap) با زنگ ملایم</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                چرت ۲۰ تا ۲۶ دقیقه‌ای قبل از شیفت شب، بدون ورود به خواب عمیق خستگی مغزی را خنثی کرده و تمرکز را تا ۳۴٪ بالا می‌برد.
              </p>
            </div>

            {/* Quick preset buttons */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleStartNap(15)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  activeNapMinutes === 15 && isTimerRunning
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                ۱۵ دقیقه
              </button>
              <button
                onClick={() => handleStartNap(20)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition ${
                  activeNapMinutes === 20 && isTimerRunning
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200'
                }`}
              >
                ۲۰ دقیقه طلایی
              </button>
              <button
                onClick={() => handleStartNap(26)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  activeNapMinutes === 26 && isTimerRunning
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
                title="چرت استاندارد ۲۶ دقیقه‌ای ناسا"
              >
                ۲۶ دقیقه (NASA)
              </button>
              <button
                onClick={() => handleStartNap(90)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  activeNapMinutes === 90 && isTimerRunning
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                ۹۰ دقیقه (۱ چرخه کامل)
              </button>
            </div>
          </div>

          <div className="text-center py-6 bg-slate-50 dark:bg-slate-800/40 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-4">
            <div className="text-5xl sm:text-6xl font-black font-mono tracking-wider text-emerald-600 dark:text-emerald-400">
              {Math.floor(napSecondsLeft / 60).toString().padStart(2, '0')}:{(napSecondsLeft % 60).toString().padStart(2, '0')}
            </div>

            {timerFinished ? (
              <div className="space-y-2 animate-bounce">
                <div className="text-sm font-black text-emerald-600">🔔 زمان چرت استراتژیک به پایان رسید!</div>
                <p className="text-xs text-slate-500">چند نفس عمیق بکشید و یک لیوان آب خنک بنوشید.</p>
                <button
                  onClick={() => {
                    setTimerFinished(false);
                    setNapSecondsLeft(activeNapMinutes * 60);
                  }}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md"
                >
                  تنظیم مجدد
                </button>
              </div>
            ) : isTimerRunning ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  چشم‌ها را ببندید، عضلات شانه را شل کنید و ریلکس باشید...
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => setIsTimerRunning(false)}
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer shadow-sm"
                  >
                    مکث تایمر
                  </button>
                  <button
                    onClick={() => {
                      setIsTimerRunning(false);
                      setNapSecondsLeft(activeNapMinutes * 60);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                  >
                    ریست
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  مدت زمان {toPersianDigits(activeNapMinutes)} دقیقه انتخاب شده است. برای شروع استراحت دکمه زیر را لمس کنید:
                </p>
                <button
                  onClick={() => setIsTimerRunning(true)}
                  className="px-8 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg shadow-emerald-600/30 transition cursor-pointer"
                >
                  شروع چرت انرژی‌بخش
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-view 3: Light & Sunglasses Protocols inside sleep_calc */}
      {activeSection === 'sleep_calc' && activeSleepSub === 'protocols' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                <Glasses className="w-4 h-4" />
                <span>پروتکل تنظیم نور و هورمون ملاتونین (Light Exposure)</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
                تکنیک عینک آفتابی و آمادگی مغز برای خواب عمیق روزانه
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                سلول‌های گیرنده نور در شبکیه چشم با دیدن نور آبی خورشید ترشح ملاتونین را متوقف می‌کنند. با این تکنیک مغز فریب نخورده و خوابی باکیفیت خواهید داشت.
              </p>
            </div>
          </div>

          {/* 3 Step Actionable Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-black text-xs">
                <Glasses className="w-4 h-4" />
                <span>۱. عینک آفتابی هنگام خروج</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                به محض خروج از کارخانه یا بیمارستان در صبح، عینک دودی با فیلتر UV و پلاریزه بزنید تا برخورد نور مستقیم صبحگاهی به چشم مهار شود.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-black text-xs">
                <Sunset className="w-4 h-4" />
                <span>۲. فیلتر نور آبی در مسیر بازگشت</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                حالت نور شب (Night Light) گوشی را روشن نگه دارید و در مسیر برگشت از نگاه کردن طولانی به تابلوها یا صفحات نمایش پرنور خودداری کنید.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-2">
              <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300 font-black text-xs">
                <Moon className="w-4 h-4" />
                <span>۳. تاریک‌سازی کامل اتاق خواب</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                از پرده‌های ضخیم شید (Blackout) یا چشم‌بند خواب باکیفیت استفاده کنید. دمای اتاق خواب را خنک (حدود ۱۸ تا ۲۱ درجه) نگه دارید.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
            <Info className="w-5 h-5 text-amber-500 shrink-0" />
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <strong>نکته کلیدی:</strong> تحقیقات نشان می‌دهد افرادی که در مسیر خانه از شیفت شب عینک آفتابی می‌زنند، به طور میانگین ۳۵ دقیقه سریع‌تر به خواب رفته و طول مدت خواب REM آنها ۱.۲ ساعت افزایش می‌یابد.
            </p>
          </div>
        </div>
      )}
    </div>
  )}

      {/* Panel: Daily Tracker Section (daily_tracker) */}
      {activeSection === 'daily_tracker' && (
        <div className="space-y-4">
          {/* Sub-tab navigation for Daily Tracker */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700/60 overflow-x-auto">
            <button
              onClick={() => setActiveTrackerSub('water')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTrackerSub === 'water'
                  ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Utensils className="w-4 h-4" />
              <span>مصرف آب و هیدراتاسیون</span>
            </button>

            <button
              onClick={() => setActiveTrackerSub('caffeine')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTrackerSub === 'caffeine'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Coffee className="w-4 h-4" />
              <span>قهوه و نیمه‌عمر کافئین</span>
            </button>

            <button
              onClick={() => setActiveTrackerSub('fatigue')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTrackerSub === 'fatigue'
                  ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>تست هوشیاری و خستگی</span>
            </button>

            <button
              onClick={() => setActiveTrackerSub('nutrition')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTrackerSub === 'nutrition'
                  ? 'bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Apple className="w-4 h-4" />
              <span>تغذیه شیفت شب</span>
            </button>
          </div>

          {/* Sub-view: Caffeine */}
          {activeTrackerSub === 'caffeine' && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Coffee className="w-5 h-5 text-amber-600" />
                    <span>ردیاب و محاسبه نیمه‌عمر کافئین و تعیین محدوده قرمز خواب</span>
                  </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                نیمه‌عمر کافئین در بدن ۵ تا ۶ ساعت است؛ مصرف دیرهنگام باعث سبک شدن خواب و افت عملکرد مغز می‌شود.
              </p>
            </div>

            <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <div className="text-xs">
                <span className="text-slate-600 dark:text-slate-400">ساعت قرمز قطع کافئین: </span>
                <strong className="text-amber-700 dark:text-amber-300 font-mono text-sm">{getCaffeineCutoffTime()}</strong>
              </div>
            </div>
          </div>

          {/* Quick Log Buttons */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">ثبت سریع نوشیدنی مصرف شده:</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                onClick={() => handleAddCaffeine('چای ایرانی (۱ استکان)', 40)}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-700 transition cursor-pointer text-right flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">🫖</span>
                  <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">۴۰ mg</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">چای ایرانی</div>
                  <div className="text-[10px] text-slate-400">۱ استکان معمولی</div>
                </div>
              </button>

              <button
                onClick={() => handleAddCaffeine('قهوه اسپرسو / دمی', 90)}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-700 transition cursor-pointer text-right flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">☕</span>
                  <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">۹۰ mg</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">قهوه اسپرسو / دمی</div>
                  <div className="text-[10px] text-slate-400">۱ شات / فنجان</div>
                </div>
              </button>

              <button
                onClick={() => handleAddCaffeine('نسکافه / قهوه فوری', 60)}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-700 transition cursor-pointer text-right flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">🥤</span>
                  <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">۶۰ mg</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">نسکافه / فوری</div>
                  <div className="text-[10px] text-slate-400">۱ ماگ</div>
                </div>
              </button>

              <button
                onClick={() => handleAddCaffeine('نوشابه انرژی‌زا', 80)}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-700 transition cursor-pointer text-right flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">⚡</span>
                  <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">۸۰ mg</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">نوشابه انرژی‌زا</div>
                  <div className="text-[10px] text-slate-400">۱ قوطی</div>
                </div>
              </button>
            </div>
          </div>

          {/* Today's Log Summary */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                مجموع کافئین دریافتی امروز: <strong className="text-amber-600 font-mono text-sm">{toPersianDigits(totalCaffeineMg)} میلی‌گرم</strong>
                <span className="text-[10px] text-slate-400 mr-2">(سقف مجاز روزانه: ۴۰۰ میلی‌گرم)</span>
              </div>
              {caffeineLogs.length > 0 && (
                <button
                  onClick={handleClearCaffeine}
                  className="text-[10px] text-rose-500 hover:text-rose-700 cursor-pointer"
                >
                  پاکسازی گزارش امروز
                </button>
              )}
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  totalCaffeineMg > 350
                    ? 'bg-rose-500'
                    : totalCaffeineMg > 200
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, (totalCaffeineMg / 400) * 100)}%` }}
              />
            </div>

            {caffeineLogs.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {caffeineLogs.map((log) => (
                  <span
                    key={log.id}
                    className="text-[11px] px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                  >
                    <span>{log.name}</span>
                    <span className="font-mono text-amber-600 font-bold">({log.time})</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">هنوز نوشیدنی کافئین‌داری برای امروز ثبت نشده است.</p>
            )}
          </div>
        </div>
      )}

      {/* Sub-view: Hydration Log */}
      {activeTrackerSub === 'water' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Utensils className="w-5 h-5 text-sky-600" />
                <span>ردیاب هوشمند مصرف آب و جلوگیری از دهیدراتاسیون شیفت</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                کم‌آبی بدن در طول شیفت کاری اولین عامل سردرد، تاری دید، پرخاشگری و احساس رخوت است.
              </p>
            </div>

            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              هدف شیفت امروز: <strong className="text-sky-600 font-mono text-sm">{toPersianDigits(targetWaterGlasses)} لیوان (۲.۵ لیتر)</strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 p-6 rounded-3xl bg-sky-50/50 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900/40">
            <div className="text-center sm:text-right space-y-2">
              <div className="text-xs text-sky-800 dark:text-sky-300 font-bold">میزان آب نوشیده شده تا این لحظه:</div>
              <div className="text-4xl sm:text-5xl font-black font-mono text-sky-600 dark:text-sky-400">
                {toPersianDigits(waterGlasses)} <span className="text-sm font-sans font-bold text-slate-500">لیوان</span>
              </div>
              <div className="text-xs text-slate-500">
                {waterGlasses >= targetWaterGlasses ? '🎉 آفرین! هدف هیدراتاسیون امروز تکمیل شد.' : `هنوز ${toPersianDigits(targetWaterGlasses - waterGlasses)} لیوان تا تکمیل هدف روز باقی مانده است.`}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleRemoveWater}
                className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center cursor-pointer transition shadow-sm"
                title="کاهش یک لیوان"
              >
                <Minus className="w-5 h-5" />
              </button>

              <button
                onClick={handleAddWater}
                className="px-6 h-12 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-sm flex items-center gap-2 cursor-pointer transition shadow-md shadow-sky-500/25"
              >
                <Plus className="w-5 h-5" />
                <span>یک لیوان دیگر نوشیدم</span>
              </button>
            </div>
          </div>

          {/* Visual Glass icons */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 text-center">
            {Array.from({ length: targetWaterGlasses }).map((_, idx) => {
              const isFilled = idx < waterGlasses;
              return (
                <div
                  key={idx}
                  onClick={() => {
                    const next = idx + 1;
                    setWaterGlasses(next);
                    localStorage.setItem(`water_${today.year}_${today.month}_${today.day}`, String(next));
                  }}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                    isFilled
                      ? 'bg-sky-500 text-white border-sky-500 shadow-sm scale-105'
                      : 'bg-slate-50 dark:bg-slate-800/40 text-slate-400 border-slate-200 dark:border-slate-700/60 hover:bg-sky-50'
                  }`}
                >
                  <span className="text-xl">{isFilled ? '💧' : '🥛'}</span>
                  <span className="text-[10px] font-mono font-bold">{toPersianDigits(idx + 1)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-view: Shift Fatigue & Safety Assessment */}
      {activeTrackerSub === 'fatigue' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-purple-600" />
                <span>ارزیابی سریع سطح خواب‌آلودگی، خستگی و ایمنی در شیفت</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                تست ۴ سوالی بر اساس مقیاس استاندارد هوشیاری اپ‌وورث (Epworth Sleepiness Scale) ویژه شیفت‌کاران
              </p>
            </div>

            <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300">
              نمره هوشیاری: <strong className="font-mono text-sm">{toPersianDigits(fatigueScore)} / ۱۰۰</strong>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/70 space-y-2">
              <label className="font-bold text-slate-900 dark:text-white block">۱. کیفیت و عمق خواب دیشب/روز قبل شما چگونه بود؟</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { val: 1, label: 'خیلی عالی و پیوسته' },
                  { val: 2, label: 'خوب و رضایت‌بخش' },
                  { val: 3, label: 'بریده‌بریده و کم' },
                  { val: 4, label: 'خیلی بد / بی‌خوابی' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setFatigueQ1(opt.val)}
                    className={`py-2 px-3 rounded-xl border text-[11px] font-bold cursor-pointer transition ${
                      fatigueQ1 === opt.val
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/70 space-y-2">
              <label className="font-bold text-slate-900 dark:text-white block">۲. آیا در حال حاضر احساس سنگینی پلک یا خمیازه مکرر دارید؟</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { val: 1, label: 'اصلاً، کاملاً سرحالم' },
                  { val: 2, label: 'خیلی کم و طبیعی' },
                  { val: 3, label: 'بله، چشمهایم خسته است' },
                  { val: 4, label: 'شدیداً پلکهایم سنگین است' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setFatigueQ2(opt.val)}
                    className={`py-2 px-3 rounded-xl border text-[11px] font-bold cursor-pointer transition ${
                      fatigueQ2 === opt.val
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/70 space-y-2">
              <label className="font-bold text-slate-900 dark:text-white block">۳. سطح تمرکز ذهنی شما روی کارهای دقیق کاری چقدر است؟</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { val: 1, label: '۱۰۰٪ هوشیار و متمرکز' },
                  { val: 2, label: 'خوب و قابل قبول' },
                  { val: 3, label: 'کمی حواس‌پرت' },
                  { val: 4, label: 'گیجی و افت شدید دقت' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setFatigueQ3(opt.val)}
                    className={`py-2 px-3 rounded-xl border text-[11px] font-bold cursor-pointer transition ${
                      fatigueQ3 === opt.val
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/70 space-y-2">
              <label className="font-bold text-slate-900 dark:text-white block">۴. آمادگی بدنی و انگیزه شما برای ادامه شیفت کاری:</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { val: 1, label: 'پرانرژی و بدون کوفتگی' },
                  { val: 2, label: 'خوب' },
                  { val: 3, label: 'احساس کوفتگی عضلانی' },
                  { val: 4, label: 'تحلیل کامل توان بدنی' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setFatigueQ4(opt.val)}
                    className={`py-2 px-3 rounded-xl border text-[11px] font-bold cursor-pointer transition ${
                      fatigueQ4 === opt.val
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Safety Recommendation Banner based on Score */}
          <div
            className={`p-4 rounded-2xl border text-xs leading-relaxed ${
              fatigueScore >= 75
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : fatigueScore >= 50
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-bold'
            }`}
          >
            {fatigueScore >= 75 ? (
              <p>✅ <strong>وضعیت عالی:</strong> سطح هوشیاری و آمادگی بدنی شما در وضعیت مطلوب قرار دارد. هیدراتاسیون را حفظ کنید.</p>
            ) : fatigueScore >= 50 ? (
              <p>⚠️ <strong>احتیاط متوسط:</strong> بهتر است یک چرت کوتاه ۲۰ دقیقه‌ای بزنید یا صورت خود را با آب سرد بشویید و از کارهای فوق‌العاده حساس یا رانندگی طولانی تا حد امکان پرهیز کنید.</p>
            ) : (
              <p>🚨 <strong>هشدار خطر خستگی مفرط:</strong> شاخص هوشیاری شما در منطقه قرمز است. <strong>اکیداً پشت فرمان ننشینید</strong>. از همکاران یا سرویس رفت‌وآمد استفاده کنید و بلافاصله برای خواب ریکاوری برنامه‌ریزی نمایید.</p>
            )}
          </div>
        </div>
      )}

      {/* Sub-view: Night Shift Nutrition Guide */}
      {activeTrackerSub === 'nutrition' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400 font-bold text-xs">
                <Apple className="w-4 h-4" />
                <span>راهنمای تغذیه علمی و محافظت از دستگاه گوارش</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
                تغذیه بهینه در شیفت شب و جلوگیری از سوزش معده و رفلاکس
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                معده انسان در ساعات نیمه‌شب ترشح آنزیم‌های هاضمه را به حداقل می‌رساند؛ رعایت این برنامه از کرختی و بیماری‌های گوارشی جلوگیری می‌کند.
              </p>
            </div>
          </div>

          {/* Timeline of Night Shift Meals */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>زمان‌بندی طلایی وعده‌های غذایی در شیفت شب</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-teal-800 dark:text-teal-200">۱. قبل از شروع شیفت (۱۹:۰۰ - ۲۰:۳۰)</span>
                  <span className="text-[10px] bg-teal-200 dark:bg-teal-900 px-2 py-0.5 rounded-full font-bold">وعده اصلی</span>
                </div>
                <p className="text-xs text-teal-900 dark:text-teal-100 leading-relaxed">
                  یک وعده پروتئینی متعادل با کربوهیدرات‌های پیچیده (مانند سینه مرغ، ماهی، تخم‌مرغ یا سوپ جو). از پرخوری سنگین بپرهیزید.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-800 dark:text-amber-200">۲. میان‌وعده نیمه‌شب (۰۰:۰۰ - ۰۲:۰۰)</span>
                  <span className="text-[10px] bg-amber-200 dark:bg-amber-900 px-2 py-0.5 rounded-full font-bold">سبک و مغذی</span>
                </div>
                <p className="text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
                  مغز بادام یا گردو، ماست یونانی کم‌چرب، سیب یا موز. از نان‌های سفید، شیرینی و چیپس به دلیل افت شدید قند خون خودداری کنید.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-indigo-800 dark:text-indigo-200">۳. پیش از خواب صبحگاهی (۰۶:۳۰ - ۰۷:۳۰)</span>
                  <span className="text-[10px] bg-indigo-200 dark:bg-indigo-900 px-2 py-0.5 rounded-full font-bold">خواب راحت</span>
                </div>
                <p className="text-xs text-indigo-900 dark:text-indigo-100 leading-relaxed">
                  هرگز با شکم خالی یا خیلی پر نخوابید. یک لیوان شیر ولرم یا یک لقمه کوچک نان و پنیر همراه گردو به آرامش و ترشح ملاتونین کمک می‌کند.
                </p>
              </div>
            </div>
          </div>

          {/* Do's and Don'ts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4" />
                <span>خوراکی‌های مجاز و مقوی شیفت شب</span>
              </div>
              <ul className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>آب ولرم همراه چند قطره آب‌لیمو تازه</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>مغزیجات خام (گردو، بادام درختی) برای حفظ تمرکز پایدار</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>دمنوش‌های آرام‌بخش مانند بابونه یا به‌لیمو در اواخر شیفت</span>
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs">
                <AlertTriangle className="w-4 h-4" />
                <span>غذاهای ممنوعه (عامل سوزش و کرختی)</span>
              </div>
              <ul className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span>غذاهای پرچرب، سرخ‌کرده یا فست‌فود بعد از ساعت ۲۲:۰۰</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span>شکلات‌های خیلی شیرین و نوشابه‌های گازدار</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span>قهوه و نوشابه انرژی‌زا در ۳ ساعت پایانی شیفت</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
        </div>
      )}

      {/* Panel 6: Monthly Circadian Health Report */}
      {activeSection === 'monthly_report' && (
        <MonthlyHealthReport
          activeProfile={activeProfile}
          dayOverrides={dayOverrides}
          today={today}
        />
      )}
    </div>
  );
};
