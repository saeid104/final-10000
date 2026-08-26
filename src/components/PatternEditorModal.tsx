import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Calendar,
  Layers,
  Palette,
  Sparkles,
  User,
  Building2,
  Clock,
  ArrowRight,
  RotateCcw,
  Check,
  HelpCircle,
} from 'lucide-react';
import { ShiftProfile, ShiftPatternStep } from '../types';
import {
  PRESET_PATTERN_TEMPLATES,
  PSYCHOLOGY_COLOR_PALETTES,
} from '../utils/patternEngine';
import { MONTH_NAMES_FA, toPersianDigits, getTodayJalali } from '../utils/jalali';

interface PatternEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile?: ShiftProfile | null;
  onSaveProfile: (profile: ShiftProfile) => void;
  onDeleteProfile?: (profileId: string) => void;
}

export const PatternEditorModal: React.FC<PatternEditorModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSaveProfile,
  onDeleteProfile,
}) => {
  const today = getTodayJalali();

  const [name, setName] = useState(profile?.name || 'شیفت جدید');
  const [personName, setPersonName] = useState(profile?.personName || 'خودم');
  const [companyName, setCompanyName] = useState(profile?.companyName || '');
  const [isSelf, setIsSelf] = useState(profile?.isSelf ?? true);
  const [color, setColor] = useState(profile?.color || '#10b981');
  const [startYear, setStartYear] = useState(profile?.startYear || today.year);
  const [startMonth, setStartMonth] = useState(profile?.startMonth || 1);
  const [startDay, setStartDay] = useState(profile?.startDay || 1);

  const [steps, setSteps] = useState<ShiftPatternStep[]>(
    profile?.patternSteps || PRESET_PATTERN_TEMPLATES[0].steps
  );

  if (!isOpen) return null;

  const handleApplyPreset = (presetId: string) => {
    const found = PRESET_PATTERN_TEMPLATES.find((p) => p.id === presetId);
    if (found) {
      setSteps(
        found.steps.map((s) => ({
          ...s,
          id: `step-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        }))
      );
    }
  };

  const handleAddStep = () => {
    const newStep: ShiftPatternStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      title: 'شیفت جدید',
      type: 'day',
      durationDays: 1,
      startTime: '07:00',
      endTime: '19:00',
      color: '#10b981',
    };
    setSteps([...steps, newStep]);
  };

  const handleUpdateStep = (stepId: string, updates: Partial<ShiftPatternStep>) => {
    setSteps(
      steps.map((s) => (s.id === stepId ? { ...s, ...updates } : s))
    );
  };

  const handleRemoveStep = (stepId: string) => {
    if (steps.length <= 1) return;
    setSteps(steps.filter((s) => s.id !== stepId));
  };

  const totalCycleLength = steps.reduce(
    (acc, s) => acc + Math.max(1, s.durationDays || 1),
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const saved: ShiftProfile = {
      id: profile?.id || `profile-${Date.now()}`,
      name: name.trim() || 'شیفت کاری',
      personName: personName.trim() || 'کاربر',
      companyName: companyName.trim(),
      isSelf,
      color,
      startYear,
      startMonth,
      startDay,
      patternSteps: steps,
      updatedAt: new Date().toISOString(),
    };
    onSaveProfile(saved);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden my-4 text-right animate-in fade-in zoom-in-95">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-900 text-white flex items-center justify-center">
              <Layers className="w-4 h-4 text-sky-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {profile ? 'ویرایش الگوی نوبت‌کاری' : 'تعریف الگوی جدید (خودم یا دوست)'}
              </h3>
              <p className="text-[11px] text-slate-400">
                تنظیم توالی شیفت‌ها، تاریخ آغاز و روانشناسی رنگ‌ها
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[78vh] overflow-y-auto text-xs">
          {/* Profile Identity (Self vs Friend) */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <User className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                <span>مشخصات دارنده شیفت و شرکت</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsSelf(true);
                    setPersonName('خودم');
                  }}
                  className={`px-3 py-1 rounded-xl font-bold transition-all ${
                    isSelf
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  برای خودم
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSelf(false);
                    if (personName === 'خودم') setPersonName('علی محمدی');
                  }}
                  className={`px-3 py-1 rounded-xl font-bold transition-all ${
                    !isSelf
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  برای دوستم / همکار
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <span className="text-[11px] text-slate-500 block mb-1">عنوان الگو:</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً: شیفت پتروشیمی زاگرس"
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-medium focus:outline-blue-900"
                />
              </div>

              <div>
                <span className="text-[11px] text-slate-500 block mb-1">نام شخص:</span>
                <input
                  type="text"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="نام دوست یا خودتان"
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-medium focus:outline-blue-900"
                />
              </div>

              <div>
                <span className="text-[11px] text-slate-500 block mb-1">نام شرکت / کارگاه:</span>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="مثلاً: فولاد مبارکه، بیمارستان"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-medium focus:outline-blue-900"
                />
              </div>
            </div>
          </div>

          {/* Preset Templates Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>انتخاب سریع از الگوهای استاندارد صنعتی</span>
              </label>
              <span className="text-[10px] text-slate-400">یا زیر آن گام‌ها را ویرایش کنید</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRESET_PATTERN_TEMPLATES.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => handleApplyPreset(p.id)}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-900 dark:hover:border-sky-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 text-right transition-all"
                >
                  <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">
                    {p.name}
                  </span>
                  <span className="text-[10px] text-slate-400 block truncate mt-0.5">
                    {p.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Start Date & Projection to Forward */}
          <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>تاریخ آغاز و تکرار الگو به سمت آینده (Forward Cycle)</span>
              </label>
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                طول هر چرخه: {toPersianDigits(totalCycleLength)} روز
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              این الگو دقیقاً از این تاریخ شروع شده و تا روزها، ماه‌ها و سال‌های آینده بدون انقضا تکرار خواهد شد:
            </p>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div>
                <span className="text-[10px] text-slate-500 block mb-1">روز شروع:</span>
                <select
                  value={startDay}
                  onChange={(e) => setStartDay(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl"
                >
                  {Array.from({ length: 31 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      روز {toPersianDigits(i + 1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="text-[10px] text-slate-500 block mb-1">ماه شروع:</span>
                <select
                  value={startMonth}
                  onChange={(e) => setStartMonth(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl"
                >
                  {MONTH_NAMES_FA.map((m, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="text-[10px] text-slate-500 block mb-1">سال شروع:</span>
                <select
                  value={startYear}
                  onChange={(e) => setStartYear(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl"
                >
                  {[1403, 1404, 1405, 1406, 1407].map((y) => (
                    <option key={y} value={y}>
                      سال {toPersianDigits(y)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Sequence Steps Builder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                <span>گام‌های متوالی چرخه (تعداد روزها و رنگ‌بندی روانشناسانه)</span>
              </label>
              <button
                type="button"
                onClick={handleAddStep}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-300 font-bold hover:bg-blue-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن نوبت به چرخه</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {steps.map((step, idx) => (
                <div
                  key={step.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[10px]">
                        {toPersianDigits(idx + 1)}
                      </span>
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) =>
                          handleUpdateStep(step.id, { title: e.target.value })
                        }
                        placeholder="عنوان نوبت"
                        className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-bold text-xs flex-1"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500">مدت:</span>
                      <select
                        value={step.durationDays}
                        onChange={(e) =>
                          handleUpdateStep(step.id, {
                            durationDays: Number(e.target.value),
                          })
                        }
                        className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 14].map((d) => (
                          <option key={d} value={d}>
                            {toPersianDigits(d)} روز پیاپی
                          </option>
                        ))}
                      </select>

                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(step.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="حذف این گام"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Step Type & Hours & Color */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {/* Shift Type */}
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">نوع نوبت:</span>
                      <select
                        value={step.type}
                        onChange={(e) => {
                          const newType = e.target.value as ShiftPatternStep['type'];
                          let defaultColor = step.color;
                          let sTime = step.startTime;
                          let eTime = step.endTime;
                          if (newType === 'day') {
                            defaultColor = '#10b981';
                            sTime = '07:00';
                            eTime = '19:00';
                          } else if (newType === 'night') {
                            defaultColor = '#4f46e5';
                            sTime = '19:00';
                            eTime = '07:00';
                          } else if (newType === 'evening') {
                            defaultColor = '#f59e0b';
                            sTime = '15:00';
                            eTime = '23:00';
                          } else if (newType === '24h') {
                            defaultColor = '#8b5cf6';
                            sTime = '08:00';
                            eTime = '08:00';
                          } else if (newType === 'off') {
                            defaultColor = '#06b6d4';
                            sTime = '';
                            eTime = '';
                          }
                          handleUpdateStep(step.id, {
                            type: newType,
                            color: defaultColor,
                            startTime: sTime,
                            endTime: eTime,
                          });
                        }}
                        className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      >
                        <option value="day">☀️ روزکار (۱۲ یا ۸ ساعته)</option>
                        <option value="night">🌙 شب‌کار (۱۲ یا ۸ ساعته)</option>
                        <option value="evening">🌇 عصرکار (۸ ساعته)</option>
                        <option value="24h">⏱️ ۲۴ ساعته (یک شبانه‌روز)</option>
                        <option value="off">☕ استراحت / آف (Off)</option>
                        <option value="custom">⚙️ سفارشی</option>
                      </select>
                    </div>

                    {/* Hours */}
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">ساعات شیفت:</span>
                      {step.type === 'off' ? (
                        <div className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-400 text-xs">
                          تعطیل / استراحت
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <input
                            type="time"
                            value={step.startTime}
                            onChange={(e) =>
                              handleUpdateStep(step.id, {
                                startTime: e.target.value,
                              })
                            }
                            className="w-1/2 px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px]"
                          />
                          <span className="text-slate-400 text-[10px]">تا</span>
                          <input
                            type="time"
                            value={step.endTime}
                            onChange={(e) =>
                              handleUpdateStep(step.id, {
                                endTime: e.target.value,
                              })
                            }
                            className="w-1/2 px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px]"
                          />
                        </div>
                      )}
                    </div>

                    {/* Color Swatch & Psychology */}
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">
                        رنگ در تقویم گرافیکی:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <div
                          className="w-6 h-6 rounded-lg shrink-0 border border-slate-300 dark:border-slate-600 shadow-xs"
                          style={{ backgroundColor: step.color }}
                        />
                        <div className="flex items-center gap-1 overflow-x-auto py-0.5">
                          {PSYCHOLOGY_COLOR_PALETTES.map((p) => (
                            <button
                              type="button"
                              key={p.id}
                              onClick={() =>
                                handleUpdateStep(step.id, { color: p.hex })
                              }
                              className={`w-5 h-5 rounded-md transition-transform shrink-0 ${
                                step.color === p.hex
                                  ? 'ring-2 ring-blue-900 dark:ring-white scale-110'
                                  : 'hover:scale-105'
                              }`}
                              style={{ backgroundColor: p.hex }}
                              title={p.name}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            {profile && !profile.isSelf && onDeleteProfile ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`آیا از حذف الگوی "${profile.name}" مطمئن هستید؟`)) {
                    onDeleteProfile(profile.id);
                    onClose();
                  }
                }}
                className="text-rose-500 hover:text-rose-600 font-bold text-xs flex items-center gap-1 px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف این الگو</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl shadow-md transition-all active:scale-95"
              >
                ذخیره و اعمال در تقویم گرافیکی
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
