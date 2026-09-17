import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Volume2,
  Clock,
  Check,
  Smartphone,
  X,
  Play,
  Square,
  Sun,
  Moon,
  Sunset,
  Bus,
} from 'lucide-react';
import { ShiftAlarmConfig, ShiftProfile, DayOverride } from '../types';
import { soundSynth } from '../utils/audioAlert';
import { getTodayJalali, toPersianDigits } from '../utils/jalali';
import { resolveShiftForDate } from '../utils/patternEngine';
import { useModalBackButton } from '../utils/backButtonManager';

interface ShiftAlarmModalProps {
  isOpen: boolean;
  onClose: () => void;
  config?: ShiftAlarmConfig;
  onSaveConfig: (cfg: ShiftAlarmConfig) => void;
  activeProfile?: ShiftProfile;
  dayOverrides?: DayOverride[];
}

export const ShiftAlarmModal: React.FC<ShiftAlarmModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  activeProfile,
  dayOverrides = [],
}) => {
  useModalBackButton(isOpen, onClose);

  if (!isOpen) return null;

  const [isEnabled, setIsEnabled] = useState<boolean>(config?.isEnabled ?? true);
  const [morningMinutes, setMorningMinutes] = useState<number>(
    config?.morningWakeupMinutesBefore ?? 60
  );
  const [eveningMinutes, setEveningMinutes] = useState<number>(
    config?.eveningWakeupMinutesBefore ?? 45
  );
  const [nightMinutes, setNightMinutes] = useState<number>(
    config?.nightWakeupMinutesBefore ?? 60
  );
  const [transitReminder, setTransitReminder] = useState<number>(
    config?.transitReminderMinutesBefore ?? 15
  );
  const [sound, setSound] = useState<ShiftAlarmConfig['sound']>(
    config?.sound ?? 'gentle_piano_continuous'
  );
  const [vibrate, setVibrate] = useState<boolean>(config?.vibrate ?? true);
  const [snoozeEnabled, setSnoozeEnabled] = useState<boolean>(config?.snoozeEnabled ?? true);
  const [snoozeMinutes, setSnoozeMinutes] = useState<number>(config?.snoozeMinutes ?? 5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Calculate tomorrow's shift status for current profile
  const today = getTodayJalali();
  let tomorrowYear = today.year;
  let tomorrowMonth = today.month;
  let tomorrowDay = today.day + 1;
  const daysInCurMonth = today.month <= 6 ? 31 : today.month <= 11 ? 30 : 29;
  if (tomorrowDay > daysInCurMonth) {
    tomorrowDay = 1;
    tomorrowMonth += 1;
    if (tomorrowMonth > 12) {
      tomorrowMonth = 1;
      tomorrowYear += 1;
    }
  }

  const tomorrowShift = activeProfile
    ? resolveShiftForDate(
        activeProfile,
        {
          year: tomorrowYear,
          month: tomorrowMonth,
          day: tomorrowDay,
        },
        dayOverrides
      )
    : null;

  // Compute calculated wakeup time for tomorrow
  let calculatedAlarmTime: string | null = null;
  if (tomorrowShift && !tomorrowShift.isOff && tomorrowShift.step.startTime) {
    const [hStr, mStr] = tomorrowShift.step.startTime.split(':');
    const startH = parseInt(hStr, 10);
    const startM = parseInt(mStr, 10);
    if (!isNaN(startH) && !isNaN(startM)) {
      let minutesBefore = morningMinutes;
      const stepType = (tomorrowShift.step.type || '').toLowerCase();
      const lowerTitle = (tomorrowShift.displayTitle || '').toLowerCase();
      if (stepType === 'evening' || lowerTitle.includes('عصر')) {
        minutesBefore = eveningMinutes;
      } else if (stepType === 'night' || lowerTitle.includes('شب')) {
        minutesBefore = nightMinutes;
      }
      let totalMinutes = startH * 60 + startM - minutesBefore;
      if (totalMinutes < 0) totalMinutes += 24 * 60;
      const alarmH = Math.floor(totalMinutes / 60) % 24;
      const alarmM = totalMinutes % 60;
      calculatedAlarmTime = `${String(alarmH).padStart(2, '0')}:${String(alarmM).padStart(2, '0')}`;
    }
  }

  const handleCloseModal = () => {
    soundSynth.stop();
    setIsPlaying(false);
    onClose();
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    soundSynth.stop();
    setIsPlaying(false);
    onSaveConfig({
      isEnabled,
      morningWakeupMinutesBefore: morningMinutes,
      eveningWakeupMinutesBefore: eveningMinutes,
      nightWakeupMinutesBefore: nightMinutes,
      transitReminderMinutesBefore: transitReminder,
      sound,
      vibrate,
      snoozeEnabled,
      snoozeMinutes,
    });
    onClose();
  };

  const handleTestSound = () => {
    if (isPlaying) {
      soundSynth.stop();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      soundSynth.playSound(sound, vibrate);
      setTimeout(() => {
        setIsPlaying(false);
      }, 7500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-right">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 flex items-center justify-center">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                آلارم و زنگ بیدارباش هوشمند
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تنظیم خودکار ساعت بیدارباش متناسب با شیفت روزانه
              </p>
            </div>
          </div>
          <button
            onClick={handleCloseModal}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tomorrow Shift Smart Status */}
        {tomorrowShift && (
          <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-3.5 rounded-2xl shadow-sm border border-blue-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-sky-300 font-bold">وضعیت شیفت فردا:</span>
              <p className="text-xs font-black mt-0.5">
                {tomorrowShift.displayTitle} ({toPersianDigits(tomorrowShift.step.startTime || '--:--')})
              </p>
            </div>
            <div className="text-left">
              <span className="text-[10px] text-sky-200 font-medium block">
                {tomorrowShift.isOff ? '💤 روز استراحت (بدون آلارم)' : '⏰ بیدارباش خودکار فعال'}
              </span>
              {calculatedAlarmTime && isEnabled && (
                <span className="text-[11px] font-mono font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded-lg inline-block mt-1">
                  زنگ فردا: {toPersianDigits(calculatedAlarmTime)}
                </span>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {/* Master Enable Switch */}
          <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-800 dark:text-sky-400" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                فعال‌سازی سیستم آلارم هوشمند شیفت
              </span>
            </div>
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
            />
          </div>

          {isEnabled && (
            <div className="space-y-3 pt-1 animate-in fade-in duration-200">
              {/* Morning Shift Wakeup */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      بیدارباش شیفت صبح (روزانه)
                    </span>
                  </div>
                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    {toPersianDigits(morningMinutes)} دقیقه قبل
                  </span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="120"
                  step="5"
                  value={morningMinutes}
                  onChange={(e) => setMorningMinutes(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>

              {/* Evening Shift Wakeup */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sunset className="w-4 h-4 text-orange-500" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      بیدارباش شیفت عصر
                    </span>
                  </div>
                  <span className="text-xs font-black text-orange-600 dark:text-orange-400">
                    {toPersianDigits(eveningMinutes)} دقیقه قبل
                  </span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="120"
                  step="5"
                  value={eveningMinutes}
                  onChange={(e) => setEveningMinutes(Number(e.target.value))}
                  className="w-full accent-orange-500"
                />
              </div>

              {/* Night Shift Wakeup */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4 text-indigo-400" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      بیدارباش شیفت شب
                    </span>
                  </div>
                  <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                    {toPersianDigits(nightMinutes)} دقیقه قبل
                  </span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="120"
                  step="5"
                  value={nightMinutes}
                  onChange={(e) => setNightMinutes(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>

              {/* Transit Reminder */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bus className="w-4 h-4 text-blue-500" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      یادآور حرکت به سمت سرویس
                    </span>
                  </div>
                  <span className="text-xs font-black text-blue-800 dark:text-sky-400">
                    {toPersianDigits(transitReminder)} دقیقه قبل
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="60"
                  step="5"
                  value={transitReminder}
                  onChange={(e) => setTransitReminder(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              {/* Sound Selector & Preview */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      نوع و آهنگ زنگ آلارم:
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestSound}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                      isPlaying
                        ? 'bg-rose-500 text-white shadow-xs'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="w-3 h-3" />
                        <span>توقف پخش</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        <span>پخش نمونه و ویبره</span>
                      </>
                    )}
                  </button>
                </div>

                <select
                  value={sound}
                  onChange={(e) => {
                    const newSound = e.target.value as ShiftAlarmConfig['sound'];
                    setSound(newSound);
                    soundSynth.stop();
                    setIsPlaying(false);
                  }}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                >
                  <option value="gentle_piano_continuous">🎹 ملودی پیانو و هارپ کلاسیک (طولانی و دلنشین)</option>
                  <option value="morning_birds">🐦 آواز پرندگان صبحگاهی و نسیم سحر (آرامش‌بخش و نشاط‌آور)</option>
                  <option value="soft_bell_chime">🔔 زنگ ناقوس ملایم و هارمونی ناقوس‌های کریستالی</option>
                  <option value="flute_melody">🕊️ فلوت دلنشین و آواز پرندگان سحرخیز</option>
                  <option value="marimba_loop">🎶 ملودی ماریمبا و زیلوفون شاداب</option>
                  <option value="morning_zen">🧘 کاسه تبتی و هارمونی آرامش‌بخش صبحگاهی (ذن)</option>
                  <option value="alarm_standard_loud">🚨 زنگ پرانرژی و هشدار قوی (برای خواب سنگین)</option>
                  <option value="digital_clock_pulse">⏰ زنگ ساعت دیجیتال الکترونیک (پالس ریتمیک)</option>
                  <option value="factory_horn_soft">🏭 شیپور شیفت کاری و صنعتی ملایم</option>
                </select>
              </div>

              {/* Vibration Toggle */}
              <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      لرزش (ویبره گوشی) همزمان با زنگ
                    </span>
                    <span className="text-[10px] text-slate-400">
                      لرزش ریتمیک هشداردهنده برای بیدارباش مطمئن
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={vibrate}
                  onChange={(e) => {
                    setVibrate(e.target.checked);
                    if (e.target.checked) {
                      soundSynth.triggerVibration();
                    }
                  }}
                  className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                />
              </div>

              {/* Snooze (چرت مجدد) Settings */}
              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                        قابلیت چرت مجدد (اسنوز / تکرار زنگ)
                      </span>
                      <span className="text-[10px] text-slate-400">
                        زنگ مجدد در صورت خاموش نشدن آلارم
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={snoozeEnabled}
                    onChange={(e) => setSnoozeEnabled(e.target.checked)}
                    className="w-5 h-5 accent-purple-600 rounded cursor-pointer"
                  />
                </div>

                {snoozeEnabled && (
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-xs">
                    <span className="text-slate-600 dark:text-slate-400 text-[11px]">فاصله تکرار زنگ:</span>
                    <div className="flex items-center gap-1.5">
                      {[3, 5, 10].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setSnoozeMinutes(mins)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            snoozeMinutes === mins
                              ? 'bg-purple-600 text-white shadow-xs'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300'
                          }`}
                        >
                          {toPersianDigits(mins)} دقیقه
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleCloseModal}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-900 text-white dark:bg-sky-500 dark:text-slate-950 text-xs font-bold shadow-md hover:bg-blue-800 transition cursor-pointer"
            >
              ذخیره تنظیمات آلارم
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
