import React, { useState } from 'react';
import {
  X,
  Save,
  Plus,
  Trash2,
  Calendar,
  Layers,
  Sparkles,
  User,
  Building2,
  Clock,
  ChevronRight,
  ChevronLeft,
  Sun,
  Moon,
  Coffee,
  Check,
  Bookmark,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';
import { ShiftPatternStep, ShiftProfile } from '../types';
import {
  toPersianDigits,
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
} from '../utils/jalali';
import {
  getAllPresetTemplates,
  saveCustomPresetTemplate,
  deleteCustomPresetTemplate,
  PSYCHOLOGY_COLOR_PALETTES,
} from '../utils/patternEngine';

interface PatternEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfile?: ShiftProfile | null;
  onSave: (profile: ShiftProfile) => void;
}

export const PatternEditorModal: React.FC<PatternEditorModalProps> = ({
  isOpen,
  onClose,
  initialProfile,
  onSave,
}) => {
  const today = getTodayJalali();

  const [personName, setPersonName] = useState(
    initialProfile?.personName || ''
  );
  const [profileName, setProfileName] = useState(
    initialProfile?.name || 'الگوی شیفت من'
  );
  const [companyName, setCompanyName] = useState(
    initialProfile?.companyName || ''
  );
  const [profileColor, setProfileColor] = useState(
    initialProfile?.color || '#10b981'
  );

  // Jalali Start Date
  const [startYear, setStartYear] = useState(
    initialProfile?.startYear || today.year
  );
  const [startMonth, setStartMonth] = useState(
    initialProfile?.startMonth || today.month
  );
  const [startDay, setStartDay] = useState(
    initialProfile?.startDay || today.day
  );

  // Calendar picker navigation
  const [calNavYear, setCalNavYear] = useState(startYear);
  const [calNavMonth, setCalNavMonth] = useState(startMonth);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Default shift times
  const [defaultDayStart, setDefaultDayStart] = useState('07:00');
  const [defaultDayEnd, setDefaultDayEnd] = useState('19:00');
  const [defaultNightStart, setDefaultNightStart] = useState('19:00');
  const [defaultNightEnd, setDefaultNightEnd] = useState('07:00');
  const [defaultEveStart, setDefaultEveStart] = useState('15:00');
  const [defaultEveEnd, setDefaultEveEnd] = useState('23:00');

  // Steps
  const [steps, setSteps] = useState<ShiftPatternStep[]>(
    initialProfile?.patternSteps && initialProfile.patternSteps.length > 0
      ? initialProfile.patternSteps
      : [
          {
            id: 's1',
            title: 'روزکار (۱۲س)',
            type: 'day',
            durationDays: 2,
            startTime: '07:00',
            endTime: '19:00',
            color: '#10b981',
          },
          {
            id: 's2',
            title: 'شب‌کار (۱۲س)',
            type: 'night',
            durationDays: 2,
            startTime: '19:00',
            endTime: '07:00',
            color: '#4f46e5',
          },
          {
            id: 's3',
            title: 'استراحت (آف)',
            type: 'off',
            durationDays: 4,
            startTime: '',
            endTime: '',
            color: '#06b6d4',
          },
        ]
  );

  const [saveAsQuickPreset, setSaveAsQuickPreset] = useState(false);
  const [presetList, setPresetList] = useState(getAllPresetTemplates());
  const [isTemplateListOpen, setIsTemplateListOpen] = useState(false);
  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');
  const [templateSearchQuery, setTemplateSearchQuery] = useState('');

  if (!isOpen) return null;

  // Apply template
  const handleApplyTemplate = (template: {
    id?: string;
    name: string;
    description?: string;
    steps: ShiftPatternStep[];
  }) => {
    if (template.id) setSelectedPresetId(template.id);
    setProfileName(`الگوی ${template.name}`);
    setSteps(
      template.steps.map((s, idx) => ({
        ...s,
        id: `s-${Date.now()}-${idx}`,
      }))
    );
    setIsTemplateListOpen(false);
    setIsTemplateDropdownOpen(false);
  };

  // Quick One-Click Step Appenders (e.g. user clicks +1 DayShift twice -> 2 day shifts)
  const handleQuickAddSingleShift = (type: 'day' | 'night' | 'evening' | '24h' | 'off') => {
    let title = 'روزکار';
    let sTime = defaultDayStart;
    let eTime = defaultDayEnd;
    let color = '#10b981';

    if (type === 'night') {
      title = 'شب‌کار';
      sTime = defaultNightStart;
      eTime = defaultNightEnd;
      color = '#4f46e5';
    } else if (type === 'evening') {
      title = 'عصرکار';
      sTime = defaultEveStart;
      eTime = defaultEveEnd;
      color = '#f59e0b';
    } else if (type === '24h') {
      title = 'شیفت ۲۴ ساعته';
      sTime = '08:00';
      eTime = '08:00';
      color = '#8b5cf6';
    } else if (type === 'off') {
      title = 'استراحت (آف)';
      sTime = '';
      eTime = '';
      color = '#06b6d4';
    }

    // Check if the last step is of the same type -> increment duration, or add new single-day step
    setSteps((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].type === type) {
        const last = prev[prev.length - 1];
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          durationDays: last.durationDays + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `step-${Date.now()}-${Math.random()}`,
          title,
          type,
          durationDays: 1,
          startTime: sTime,
          endTime: eTime,
          color,
        },
      ];
    });
  };

  const handleClearSteps = () => {
    setSteps([]);
  };

  // Step manipulation
  const handleAddStep = () => {
    const newStep: ShiftPatternStep = {
      id: `step-${Date.now()}`,
      title: 'روزکار جدید',
      type: 'day',
      durationDays: 1,
      startTime: defaultDayStart,
      endTime: defaultDayEnd,
      color: '#10b981',
    };
    setSteps([...steps, newStep]);
  };

  const handleRemoveStep = (id: string) => {
    if (steps.length <= 1) return;
    setSteps(steps.filter((s) => s.id !== id));
  };

  const handleUpdateStep = (id: string, updates: Partial<ShiftPatternStep>) => {
    setSteps(steps.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const totalCycleLength = steps.reduce(
    (acc, s) => acc + (s.durationDays || 1),
    0
  );

  const [templateSaveError, setTemplateSaveError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTemplateSaveError(null);

    if (!personName.trim()) {
      alert('لطفاً نام شخص یا دارنده الگو را وارد کنید.');
      return;
    }
    if (steps.length === 0) {
      alert('الگو باید حداقل دارای یک گام باشد.');
      return;
    }

    if (saveAsQuickPreset) {
      const saveResult = saveCustomPresetTemplate(
        profileName || `الگوی ${personName.trim()}`,
        `الگوی سفارشی ساخته شده برای ${personName.trim()}`,
        steps
      );
      if (!saveResult.success) {
        setTemplateSaveError(saveResult.error || 'این الگو قبلاً در لیست الگوهای سریع وجود دارد.');
        alert(saveResult.error || 'الگوی تکراری نمی‌تواند به لیست الگوهای سریع اضافه شود.');
        return;
      }
    }

    const savedProfile: ShiftProfile = {
      id: initialProfile?.id || `profile-${Date.now()}`,
      name: profileName || `شیفت ${personName}`,
      personName: personName.trim(),
      companyName: companyName.trim(),
      isSelf: initialProfile?.isSelf ?? false,
      color: profileColor,
      startYear,
      startMonth,
      startDay,
      patternSteps: steps,
      updatedAt: new Date().toISOString(),
    };

    onSave(savedProfile);
    onClose();
  };

  // Mini Calendar calculations for start date picker
  const daysInCalMonth = getDaysInJalaliMonth(calNavYear, calNavMonth);
  const firstDayWkIndex = getWeekdayIndex({
    year: calNavYear,
    month: calNavMonth,
    day: 1,
  });

  const filteredPresets = presetList.filter((p) => {
    if (!templateSearchQuery.trim()) return true;
    const q = templateSearchQuery.trim().toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.description && p.description.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 w-full max-w-3xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto text-right">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-400 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {initialProfile ? 'ویرایش و شخصی‌سازی الگوی شیفت' : 'تعریف الگوی جدید برای خود / دوست'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تنظیم دقیق تاریخ مبدأ، تعداد روزهای کار و استراحت، و ساعات شروع و پایان
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Quick Presets Section (Dropdown + Expandable List) */}
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <div>
                <span className="text-xs font-black text-blue-950 dark:text-sky-200 block">
                  انتخاب نوع الگو از لیست کشویی الگوهای سریع
                </span>
                <span className="text-[11px] text-blue-800/80 dark:text-sky-400">
                  جهت اعمال فوری چرخه، الگوی کاری خود را از لیست زیر انتخاب فرمایید:
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsTemplateListOpen(!isTemplateListOpen)}
              className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <span>{isTemplateListOpen ? 'بستن کارت‌های الگو' : '📋 نمایش کاتالوگ الگوها'}</span>
            </button>
          </div>

          {/* Primary Dropdown Selection (لیست بازشونده تعاملی و کاربردی برای کاربر) */}
          <div className="space-y-2">
            <label className="text-[11px] font-black text-blue-950 dark:text-sky-300 flex items-center justify-between">
              <span>لیست بازشونده انتخاب سریع نوع الگو:</span>
              <span className="text-[10px] text-blue-800 dark:text-sky-400 font-normal">
                (روی دکمه زیر کلیک کنید تا منوی بازشونده الگوها نمایش داده شود)
              </span>
            </label>

            {/* Custom Interactive Expandable Dropdown Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsTemplateDropdownOpen(!isTemplateDropdownOpen)}
                className="w-full flex items-center justify-between p-3 bg-white dark:bg-slate-900 border-2 border-blue-400 dark:border-blue-700 hover:border-blue-600 rounded-2xl shadow-xs transition-all cursor-pointer text-right"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="truncate">
                    <span className="text-xs font-black text-slate-900 dark:text-white block truncate">
                      {presetList.find((p) => p.id === selectedPresetId)?.name
                        ? `الگوی انتخاب‌شده: ${presetList.find((p) => p.id === selectedPresetId)?.name}`
                        : '▼ برای انتخاب سریع الگو کلیک کنید (لیست بازشونده)...'}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                      {presetList.find((p) => p.id === selectedPresetId)?.description ||
                        'شامل ۲ روز ۲ شب، ۲۴ ساعته، اقماری، بیمارستانی، اداری و...'}
                    </span>
                  </div>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-blue-600 dark:text-sky-400 transition-transform duration-200 shrink-0 ${
                    isTemplateDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Expandable Open Dropdown List */}
              {isTemplateDropdownOpen && (
                <div className="mt-2 p-2.5 bg-white dark:bg-slate-900 border-2 border-blue-300 dark:border-blue-700 rounded-2xl shadow-xl space-y-2 max-h-80 overflow-y-auto z-30 animate-in fade-in zoom-in-95">
                  <div className="p-1">
                    <input
                      type="text"
                      value={templateSearchQuery}
                      onChange={(e) => setTemplateSearchQuery(e.target.value)}
                      placeholder="🔍 جستجو در نام یا نوع الگو (مثلاً: ۲ روز ۲ شب، ۲۴ ساعته، اقماری)..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div className="space-y-1">
                    {/* Standard Templates */}
                    <div className="text-[10px] font-black text-slate-400 px-2 pt-1">
                      🏭 الگوهای استاندارد صنعتی و اداری:
                    </div>
                    {filteredPresets
                      .filter((p) => !p.isCustom)
                      .map((preset) => {
                        const totalDays = preset.steps.reduce(
                          (acc, s) => acc + (s.durationDays || 1),
                          0
                        );
                        const isSelected = preset.id === selectedPresetId;
                        return (
                          <div
                            key={preset.id}
                            onClick={() => handleApplyTemplate(preset)}
                            className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              isSelected
                                ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-1 ring-blue-500'
                                : 'bg-white dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 hover:border-blue-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <div className="space-y-1 text-right flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-black text-slate-900 dark:text-white">
                                  {preset.name}
                                </span>
                                <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 font-bold">
                                  چرخه {toPersianDigits(totalDays)} روزه
                                </span>
                              </div>
                              {preset.description && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {preset.description}
                                </p>
                              )}
                              {/* Visual Shift Steps Pills */}
                              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                                {preset.steps.map((step, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="text-[9px] font-bold px-1.5 py-0.5 rounded-md text-white shadow-2xs"
                                    style={{ backgroundColor: step.color || '#3b82f6' }}
                                  >
                                    {step.title} ({toPersianDigits(step.durationDays || 1)} روز)
                                  </span>
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleApplyTemplate(preset);
                              }}
                              className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-black shrink-0 cursor-pointer shadow-xs transition"
                            >
                              اعمال این الگو
                            </button>
                          </div>
                        );
                      })}

                    {/* Custom Templates */}
                    {filteredPresets.some((p) => p.isCustom) && (
                      <>
                        <div className="text-[10px] font-black text-slate-400 px-2 pt-2">
                          👤 الگوهای شخصی و سفارشی شما:
                        </div>
                        {filteredPresets
                          .filter((p) => p.isCustom)
                          .map((preset) => {
                            const totalDays = preset.steps.reduce(
                              (acc, s) => acc + (s.durationDays || 1),
                              0
                            );
                            const isSelected = preset.id === selectedPresetId;
                            return (
                              <div
                                key={preset.id}
                                onClick={() => handleApplyTemplate(preset)}
                                className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                  isSelected
                                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 ring-1 ring-amber-500'
                                    : 'bg-white dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 hover:border-amber-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="space-y-1 text-right flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-black text-slate-900 dark:text-white">
                                      ⭐️ {preset.name}
                                    </span>
                                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold">
                                      چرخه {toPersianDigits(totalDays)} روزه
                                    </span>
                                  </div>
                                  {preset.description && (
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                      {preset.description}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-1 flex-wrap pt-0.5">
                                    {preset.steps.map((step, sIdx) => (
                                      <span
                                        key={sIdx}
                                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-md text-white shadow-2xs"
                                        style={{ backgroundColor: step.color || '#eab308' }}
                                      >
                                        {step.title} ({toPersianDigits(step.durationDays || 1)} روز)
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (window.confirm(`آیا از حذف الگوی «${preset.name}» اطمینان دارید؟`)) {
                                        deleteCustomPresetTemplate(preset.id);
                                        setPresetList(getAllPresetTemplates());
                                      }
                                    }}
                                    className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition text-xs cursor-pointer"
                                    title="حذف این الگو"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleApplyTemplate(preset);
                                    }}
                                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-black shrink-0 cursor-pointer shadow-xs transition"
                                  >
                                    اعمال این الگو
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Native Select fallback & companion */}
            <div className="pt-1">
              <select
                aria-label="انتخاب نوع الگوی شیفت"
                value={selectedPresetId}
                onChange={(e) => {
                  const found = presetList.find((p) => p.id === e.target.value);
                  if (found) {
                    handleApplyTemplate(found);
                  }
                }}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 shadow-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 cursor-pointer"
              >
                <option value="" disabled>
                  ▼ یا از این منوی گزینه‌ها انتخاب نمایید...
                </option>
                {presetList.filter((p) => !p.isCustom).length > 0 && (
                  <optgroup label="🏭 الگوهای استاندارد صنعتی و اداری">
                    {presetList
                      .filter((p) => !p.isCustom)
                      .map((preset) => {
                        const totalDays = preset.steps.reduce(
                          (acc, s) => acc + (s.durationDays || 1),
                          0
                        );
                        return (
                          <option key={preset.id} value={preset.id}>
                            {preset.name} — ({toPersianDigits(totalDays)} روزه: {preset.description})
                          </option>
                        );
                      })}
                  </optgroup>
                )}
                {presetList.filter((p) => p.isCustom).length > 0 && (
                  <optgroup label="👤 الگوهای شخصی و سفارشی شما">
                    {presetList
                      .filter((p) => p.isCustom)
                      .map((preset) => {
                        const totalDays = preset.steps.reduce(
                          (acc, s) => acc + (s.durationDays || 1),
                          0
                        );
                        return (
                          <option key={preset.id} value={preset.id}>
                            ⭐️ {preset.name} — ({toPersianDigits(totalDays)} روزه)
                          </option>
                        );
                      })}
                  </optgroup>
                )}
              </select>
            </div>
          </div>

          {/* Expandable Catalog / Search View if user clicks "نمایش کاتالوگ الگوها" */}
          {isTemplateListOpen && (
            <div className="space-y-2.5 pt-2 border-t border-blue-200 dark:border-blue-900/50 animate-in fade-in">
              <input
                type="text"
                value={templateSearchQuery}
                onChange={(e) => setTemplateSearchQuery(e.target.value)}
                placeholder="🔍 جستجو در الگوهای آماده (مثلاً: ۲ روز ۲ شب، ۲۴ ساعته، ۸ ساعته)..."
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-bold"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
                {filteredPresets.map((preset) => {
                  const totalDays = preset.steps.reduce((acc, s) => acc + (s.durationDays || 1), 0);
                  return (
                    <div
                      key={preset.id}
                      className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800/70 hover:border-blue-500 dark:hover:border-sky-400 transition shadow-xs flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-slate-900 dark:text-white">
                            {preset.name}
                          </span>
                          {preset.isCustom ? (
                            <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded-md">
                              الگوی شخصی
                            </span>
                          ) : (
                            <span className="text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-sky-300 font-bold px-1.5 py-0.5 rounded-md">
                              استاندارد
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {preset.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] font-bold text-slate-400">
                          چرخه: {toPersianDigits(totalDays)} روزه ({toPersianDigits(preset.steps.length)} گام)
                        </span>

                        <div className="flex items-center gap-1">
                          {preset.isCustom && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`آیا از حذف الگوی «${preset.name}» اطمینان دارید؟`)) {
                                  deleteCustomPresetTemplate(preset.id);
                                  setPresetList(getAllPresetTemplates());
                                }
                              }}
                              className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition text-xs cursor-pointer"
                              title="حذف این الگو"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleApplyTemplate(preset)}
                            className="px-3 py-1 bg-blue-900 hover:bg-blue-800 text-white rounded-lg font-black text-xs transition cursor-pointer"
                          >
                            اعمال این الگو
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 2. Person & Profile Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                <User className="w-3.5 h-3.5 text-blue-900 dark:text-sky-400" />
                <span>نام شخص یا دارنده الگو: *</span>
              </label>
              <input
                type="text"
                required
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="مثلاً: سعید اسکندری / علی"
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                <Building2 className="w-3.5 h-3.5 text-blue-900 dark:text-sky-400" />
                <span>نام شرکت / واحد / سازمان:</span>
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="مثلاً: پتروشیمی زاگرس / اورژانس"
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                <Bookmark className="w-3.5 h-3.5 text-blue-900 dark:text-sky-400" />
                <span>عنوان الگو:</span>
              </label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="مثلاً: ۲ روز ۲ شب ۴ استراحت"
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* 3. Interactive Graphical Start Date Picker */}
          <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <div>
                  <span className="text-xs font-black text-amber-950 dark:text-amber-200 block">
                    تاریخ آغاز چرخه و تکرار الگو در تقویم:
                  </span>
                  <span className="text-[11px] text-amber-800 dark:text-amber-400">
                    انتخاب‌شده:{' '}
                    <strong className="font-bold">
                      {toPersianDigits(startDay)} {MONTH_NAMES_FA[startMonth - 1]} {toPersianDigits(startYear)}
                    </strong>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDatePicker(!showDatePicker)}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl transition shadow-xs cursor-pointer"
              >
                {showDatePicker ? 'بستن تقویم انتخاب' : '📅 انتخاب گرافیکی از روی تقویم'}
              </button>
            </div>

            {/* Interactive Mini Calendar Picker */}
            {showDatePicker && (
              <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-amber-300 dark:border-amber-800 shadow-md space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (calNavMonth === 1) {
                          setCalNavYear(calNavYear - 1);
                          setCalNavMonth(12);
                        } else {
                          setCalNavMonth(calNavMonth - 1);
                        }
                      }}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200 px-2">
                      {MONTH_NAMES_FA[calNavMonth - 1]} {toPersianDigits(calNavYear)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (calNavMonth === 12) {
                          setCalNavYear(calNavYear + 1);
                          setCalNavMonth(1);
                        } else {
                          setCalNavMonth(calNavMonth + 1);
                        }
                      }}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setStartYear(today.year);
                      setStartMonth(today.month);
                      setStartDay(today.day);
                      setCalNavYear(today.year);
                      setCalNavMonth(today.month);
                    }}
                    className="text-[11px] font-bold text-blue-900 dark:text-sky-400 hover:underline"
                  >
                    انتخاب امروز ({toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]})
                  </button>
                </div>

                {/* Weekday headers */}
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
                  {WEEKDAY_SHORT_FA.map((w, idx) => (
                    <div key={idx} className={idx === 6 ? 'text-rose-500' : ''}>
                      {w}
                    </div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: firstDayWkIndex }).map((_, idx) => (
                    <div key={`empty-${idx}`} />
                  ))}
                  {Array.from({ length: daysInCalMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const isSelected =
                      startYear === calNavYear &&
                      startMonth === calNavMonth &&
                      startDay === day;
                    const isToday =
                      today.year === calNavYear &&
                      today.month === calNavMonth &&
                      today.day === day;

                    return (
                      <button
                        key={`d-${day}`}
                        type="button"
                        onClick={() => {
                          setStartYear(calNavYear);
                          setStartMonth(calNavMonth);
                          setStartDay(day);
                          setShowDatePicker(false);
                        }}
                        className={`py-2 text-xs rounded-xl font-bold transition-all ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 font-black shadow-md scale-105 ring-2 ring-amber-400'
                            : isToday
                            ? 'bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-300 border border-blue-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {toPersianDigits(day)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 4. One-Click Rapid Shift Builder & Shift Hours Settings */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                  <span>ساخت سریع الگو با کلیک‌های متوالی (۱ کلیک = ۱ نوبت):</span>
                </span>
                <span className="text-[11px] text-slate-400">
                  مثلاً با ۲ بار زدن «روزکار» و ۲ بار زدن «شب‌کار» و ۴ بار زدن «استراحت»، الگوی ۸ روزه شما ساخته می‌شود.
                </span>
              </div>

              <button
                type="button"
                onClick={handleClearSteps}
                className="px-2.5 py-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 rounded-lg transition flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>پاکسازی گام‌ها</span>
              </button>
            </div>

            {/* Quick action buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('day')}
                className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300 font-black text-xs flex flex-col items-center gap-1 transition shadow-xs cursor-pointer active:scale-95"
              >
                <Sun className="w-4 h-4 text-emerald-600" />
                <span>+ ۱ روزکار</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('night')}
                className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800/80 text-indigo-800 dark:text-indigo-300 font-black text-xs flex flex-col items-center gap-1 transition shadow-xs cursor-pointer active:scale-95"
              >
                <Moon className="w-4 h-4 text-indigo-600" />
                <span>+ ۱ شب‌کار</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('evening')}
                className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800/80 text-amber-800 dark:text-amber-300 font-black text-xs flex flex-col items-center gap-1 transition shadow-xs cursor-pointer active:scale-95"
              >
                <Sun className="w-4 h-4 text-amber-600" />
                <span>+ ۱ عصرکار</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('24h')}
                className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-800/80 text-purple-800 dark:text-purple-300 font-black text-xs flex flex-col items-center gap-1 transition shadow-xs cursor-pointer active:scale-95"
              >
                <Clock className="w-4 h-4 text-purple-600" />
                <span>+ ۱ شیفت ۲۴س</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('off')}
                className="p-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 border border-cyan-200 dark:border-cyan-800/80 text-cyan-800 dark:text-cyan-300 font-black text-xs flex flex-col items-center gap-1 transition shadow-xs cursor-pointer active:scale-95"
              >
                <Coffee className="w-4 h-4 text-cyan-600" />
                <span>+ ۱ استراحت (آف)</span>
              </button>
            </div>
          </div>

          {/* 5. Sequence Steps Detailed List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                <span>گام‌های چرخه شیفت (طول کل چرخه: {toPersianDigits(totalCycleLength)} روز)</span>
              </label>
              <button
                type="button"
                onClick={handleAddStep}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-300 font-bold text-xs hover:bg-blue-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن گام سفارشی</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {steps.map((step, idx) => (
                <div
                  key={step.id}
                  className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-black text-xs">
                        {toPersianDigits(idx + 1)}
                      </span>
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) =>
                          handleUpdateStep(step.id, { title: e.target.value })
                        }
                        placeholder="عنوان نوبت"
                        className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-bold text-xs flex-1"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 font-bold">تعداد روز متوالی:</span>
                      <select
                        value={step.durationDays}
                        onChange={(e) =>
                          handleUpdateStep(step.id, {
                            durationDays: Number(e.target.value),
                          })
                        }
                        className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 10, 14, 21, 30].map((d) => (
                          <option key={d} value={d}>
                            {toPersianDigits(d)} روز
                          </option>
                        ))}
                      </select>

                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(step.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                          title="حذف این گام"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Step Hours & Color */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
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
                        className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                      >
                        <option value="day">☀️ روزکار (۱۲ یا ۸ ساعته)</option>
                        <option value="night">🌙 شب‌کار (۱۲ یا ۸ ساعته)</option>
                        <option value="evening">🌇 عصرکار (۸ ساعته)</option>
                        <option value="24h">⏱️ ۲۴ ساعته (شبانه روزی)</option>
                        <option value="off">☕ استراحت / آف (Off)</option>
                      </select>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">ساعات شیفت:</span>
                      {step.type === 'off' ? (
                        <div className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-400 text-xs">
                          استراحت / تعطیل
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
                            className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono w-1/2"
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
                            className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono w-1/2"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">رنگ در تقویم:</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={step.color}
                          onChange={(e) =>
                            handleUpdateStep(step.id, { color: e.target.value })
                          }
                          className="w-7 h-7 rounded-lg cursor-pointer border border-slate-200 dark:border-slate-700 p-0.5 bg-transparent"
                        />
                        <span className="text-[11px] text-slate-500 font-mono">
                          {step.color}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6. Save as Quick Preset Option */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={saveAsQuickPreset}
                onChange={(e) => setSaveAsQuickPreset(e.target.checked)}
                className="rounded border-slate-300 text-blue-900 focus:ring-blue-900 w-4 h-4"
              />
              <span>ذخیره این الگو در لیست الگوهای آماده و سریع (جهت استفاده‌های بعدی)</span>
            </label>
          </div>

          {/* 7. Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-black rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>ثبت و ذخیره نهایی الگو</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
