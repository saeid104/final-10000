import React, { useState, useEffect, useMemo } from 'react';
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
  Sunset,
  Moon,
  Coffee,
  Check,
  Bookmark,
  RotateCcw,
  ChevronDown,
  Repeat,
  Undo2,
  Palette,
} from 'lucide-react';
import { ShiftPatternStep, ShiftProfile } from '../types';
import {
  toPersianDigits,
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_SHORT_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  gregorianToJalali,
  jalaliToGregorian,
} from '../utils/jalali';
import {
  getAllPresetTemplates,
  saveCustomPresetTemplate,
  deleteCustomPresetTemplate,
  autoRegisterPatternIfNew,
  getPatternSummaryLabel,
  resolveShiftForDate,
  flattenPatternSteps,
  getCycleStartForDay,
} from '../utils/patternEngine';
import { useModalBackButton } from '../utils/backButtonManager';

interface PatternEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfile?: ShiftProfile | null;
  onSave: (profile: ShiftProfile) => boolean;
}

export const PatternEditorModal: React.FC<PatternEditorModalProps> = ({
  isOpen,
  onClose,
  initialProfile,
  onSave,
}) => {
  useModalBackButton(isOpen, onClose);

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
  const [effectiveYear, setEffectiveYear] = useState(today.year);
  const [effectiveMonth, setEffectiveMonth] = useState(today.month);
  const [effectiveDay, setEffectiveDay] = useState(today.day);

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

  // Synchronize state whenever initialProfile changes or modal opens
  useEffect(() => {
    if (initialProfile) {
      setPersonName(initialProfile.personName || '');
      setProfileName(initialProfile.name || (initialProfile.personName ? `شیفت ${initialProfile.personName}` : 'الگوی شیفت من'));
      setCompanyName(initialProfile.companyName || '');
      setProfileColor(initialProfile.color || '#10b981');
      const sy = Number(initialProfile.startYear) || today.year;
      const sm = Number(initialProfile.startMonth) || today.month;
      const sd = Number(initialProfile.startDay) || today.day;
      setStartYear(sy);
      setStartMonth(sm);
      setStartDay(sd);
      setCalNavYear(sy);
      setCalNavMonth(sm);
      if (initialProfile.patternSteps && initialProfile.patternSteps.length > 0) {
        setSteps(initialProfile.patternSteps);
      }
    } else {
      setPersonName('');
      setProfileName('الگوی شیفت من');
      setCompanyName('');
      setProfileColor('#10b981');
      setStartYear(today.year);
      setStartMonth(today.month);
      setStartDay(today.day);
      setCalNavYear(today.year);
      setCalNavMonth(today.month);
      setSteps([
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
      ]);
    }
  }, [initialProfile, isOpen]);

  const daysInStartMonth = useMemo(
    () => getDaysInJalaliMonth(startYear, startMonth),
    [startYear, startMonth]
  );

  // Clamp startDay if month length changes
  useEffect(() => {
    if (startDay > daysInStartMonth) {
      setStartDay(daysInStartMonth);
    }
  }, [daysInStartMonth, startDay]);

  // Live preview of what shift is scheduled for today with the chosen pattern and start date
  const previewShifts = useMemo(() => {
    if (steps.length === 0) return [];
    const tempProfile: ShiftProfile = {
      id: 'temp-preview',
      name: profileName,
      personName: personName,
      companyName: companyName,
      isSelf: false,
      color: profileColor,
      startYear: Number(startYear),
      startMonth: Number(startMonth),
      startDay: Number(startDay),
      patternSteps: steps,
      updatedAt: '',
    };
    const date = jalaliToGregorian(today.year, today.month, today.day);
    return Array.from({ length: 8 }, () => {
      const jalaliDate = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
      const shift = resolveShiftForDate(tempProfile, jalaliDate, []);
      date.setDate(date.getDate() + 1);
      return { date: jalaliDate, shift };
    });
  }, [steps, startYear, startMonth, startDay, today, profileName, personName, companyName, profileColor]);
  const previewShiftToday = previewShifts[0]?.shift;

  // Synchronizes profile title when user edits person name
  const handlePersonNameChange = (val: string) => {
    setPersonName(val);
    const oldPName = initialProfile?.personName?.trim() || '';
    if (
      !profileName.trim() ||
      profileName === 'الگوی شیفت من' ||
      profileName.startsWith('شیفت ') ||
      (oldPName && profileName.includes(oldPName))
    ) {
      if (oldPName && profileName.includes(oldPName)) {
        setProfileName(profileName.replaceAll(oldPName, val.trim()));
      } else {
        setProfileName(val.trim() ? `شیفت ${val.trim()}` : 'الگوی شیفت من');
      }
    }
  };

  const [saveAsQuickPreset, setSaveAsQuickPreset] = useState(true);
  const [presetList, setPresetList] = useState(getAllPresetTemplates());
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
    setIsTemplateDropdownOpen(false);
  };

  // Quick One-Click Day Appender (Tapping on words: روزکاری، عصرکاری، شب‌کاری، ۲۴س، استراحت)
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
      title = 'شیفت ۲۴س';
      sTime = '08:00';
      eTime = '08:00';
      color = '#8b5cf6';
    } else if (type === 'off') {
      title = 'استراحت';
      sTime = '';
      eTime = '';
      color = '#06b6d4';
    }

    setSteps((prev) => [
      ...prev,
      {
        id: `step-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title,
        type,
        durationDays: 1,
        startTime: sTime,
        endTime: eTime,
        color,
      },
    ]);
  };

  // Convert compact steps to flat daily array for interactive tapping
  const flatDays: {
    dayIndex: number;
    stepId: string;
    stepIndex: number;
    subDayIndex: number;
    type: ShiftPatternStep['type'];
    title: string;
    startTime: string;
    endTime: string;
    color: string;
  }[] = [];

  let dayCounter = 0;
  steps.forEach((step, sIdx) => {
    const dur = Math.max(1, step.durationDays || 1);
    for (let d = 0; d < dur; d++) {
      dayCounter++;
      flatDays.push({
        dayIndex: dayCounter,
        stepId: step.id,
        stepIndex: sIdx,
        subDayIndex: d,
        type: step.type,
        title: step.title,
        startTime: step.startTime,
        endTime: step.endTime,
        color: step.color,
      });
    }
  });

  // Cycle a single flat day on tap (روزکار ➡️ عصرکار ➡️ شب‌کار ➡️ ۲۴س ➡️ استراحت ➡️ روزکار)
  const handleCycleFlatDay = (flatIndex: number) => {
    const dayOrder: ShiftPatternStep['type'][] = ['day', 'evening', 'night', '24h', 'off'];
    const currentFlat = flatDays[flatIndex];
    if (!currentFlat) return;

    const curType = currentFlat.type;
    const nextType = dayOrder[(dayOrder.indexOf(curType) + 1) % dayOrder.length];

    // Reconstruct steps
    const newFlatList = flatDays.map((fd, idx) => {
      if (idx === flatIndex) {
        let t = 'روزکار';
        let c = '#10b981';
        let sT = defaultDayStart;
        let eT = defaultDayEnd;
        if (nextType === 'evening') {
          t = 'عصرکار';
          c = '#f59e0b';
          sT = defaultEveStart;
          eT = defaultEveEnd;
        } else if (nextType === 'night') {
          t = 'شب‌کار';
          c = '#4f46e5';
          sT = defaultNightStart;
          eT = defaultNightEnd;
        } else if (nextType === '24h') {
          t = 'شیفت ۲۴س';
          c = '#8b5cf6';
          sT = '08:00';
          eT = '08:00';
        } else if (nextType === 'off') {
          t = 'استراحت';
          c = '#06b6d4';
          sT = '';
          eT = '';
        }
        return {
          ...fd,
          type: nextType,
          title: t,
          color: c,
          startTime: sT,
          endTime: eT,
        };
      }
      return fd;
    });

    // Compact consecutive identical types into steps
    const compacted: ShiftPatternStep[] = [];
    newFlatList.forEach((item) => {
      if (compacted.length > 0 && compacted[compacted.length - 1].type === item.type) {
        compacted[compacted.length - 1].durationDays += 1;
      } else {
        compacted.push({
          id: `step-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          title: item.title,
          type: item.type,
          durationDays: 1,
          startTime: item.startTime,
          endTime: item.endTime,
          color: item.color,
        });
      }
    });

    setSteps(compacted);
  };

  // Remove a specific day by flat index
  const handleRemoveFlatDay = (flatIndex: number) => {
    if (flatDays.length <= 1) {
      setSteps([]);
      return;
    }
    const remaining = flatDays.filter((_, idx) => idx !== flatIndex);
    const compacted: ShiftPatternStep[] = [];
    remaining.forEach((item) => {
      if (compacted.length > 0 && compacted[compacted.length - 1].type === item.type) {
        compacted[compacted.length - 1].durationDays += 1;
      } else {
        compacted.push({
          id: `step-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          title: item.title,
          type: item.type,
          durationDays: 1,
          startTime: item.startTime,
          endTime: item.endTime,
          color: item.color,
        });
      }
    });
    setSteps(compacted);
  };

  // Remove the very last day added (Undo last tap)
  const handleRemoveLastFlatDay = () => {
    if (flatDays.length === 0) return;
    handleRemoveFlatDay(flatDays.length - 1);
  };

  const handleClearSteps = () => {
    setSteps([]);
  };

  // Duplicate cycle
  const handleDuplicateCycle = () => {
    if (steps.length === 0) return;
    setSteps([...steps, ...steps.map((s, idx) => ({ ...s, id: `step-dup-${Date.now()}-${idx}` }))]);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const finalPersonName = personName.trim();
    if (!finalPersonName) {
      alert('لطفاً نام شخص یا دارنده الگو را وارد کنید.');
      return;
    }
    if (steps.length === 0) {
      alert('الگو باید حداقل دارای یک روز یا گام کاری باشد.');
      return;
    }
    const patternChanged = initialProfile && (
      initialProfile.startYear !== startYear || initialProfile.startMonth !== startMonth ||
      initialProfile.startDay !== startDay || JSON.stringify(initialProfile.patternSteps) !== JSON.stringify(steps)
    );
    const effectiveDate = { year: effectiveYear, month: effectiveMonth, day: effectiveDay };
    const effectiveValue = effectiveYear * 10000 + effectiveMonth * 100 + effectiveDay;
    if (patternChanged) {
      if (!Number.isInteger(effectiveYear) || effectiveYear < 1300 || effectiveYear > 1499 ||
          !Number.isInteger(effectiveMonth) || effectiveMonth < 1 || effectiveMonth > 12 ||
          !Number.isInteger(effectiveDay) || effectiveDay < 1 || effectiveDay > getDaysInJalaliMonth(effectiveYear, effectiveMonth)) {
        alert('تاریخ اجرای تغییر الگو را به صورت تاریخ شمسی معتبر وارد کنید.');
        return;
      }
      const last = initialProfile.patternHistory?.filter(version => version.effectiveDate).at(-1)?.effectiveDate;
      if (last && effectiveValue < last.year * 10000 + last.month * 100 + last.day) {
        alert('تاریخ اجرای تغییر باید پس از آخرین تغییر ثبت‌شده باشد.');
        return;
      }
    }

    // Automatically check if pattern is unique and add it to quick presets list
    if (saveAsQuickPreset) {
      autoRegisterPatternIfNew(finalPersonName || profileName, steps);
    }

    let finalProfileName = profileName.trim();
    if (!finalProfileName || finalProfileName === 'الگوی شیفت من') {
      finalProfileName = `شیفت ${finalPersonName}`;
    } else if (initialProfile?.personName && finalProfileName.includes(initialProfile.personName)) {
      finalProfileName = finalProfileName.replaceAll(initialProfile.personName, finalPersonName);
    }

    const previousVersions = initialProfile?.patternHistory?.length ? initialProfile.patternHistory : initialProfile ? [{
      effectiveDate: null,
      startYear: initialProfile.startYear,
      startMonth: initialProfile.startMonth,
      startDay: initialProfile.startDay,
      patternSteps: initialProfile.patternSteps,
    }] : [];
    const patternHistory = patternChanged
      ? [...previousVersions.filter(version => !version.effectiveDate ||
          version.effectiveDate.year * 10000 + version.effectiveDate.month * 100 + version.effectiveDate.day !== effectiveValue),
        { effectiveDate, startYear, startMonth, startDay, patternSteps: steps }]
      : initialProfile?.patternHistory;
    const savedProfile: ShiftProfile = {
      ...initialProfile,
      id: initialProfile?.id || `profile-${Date.now()}`,
      name: finalProfileName,
      personName: finalPersonName,
      companyName: companyName.trim(),
      isSelf: initialProfile?.isSelf ?? false,
      color: profileColor,
      startYear,
      startMonth,
      startDay,
      patternSteps: steps,
      patternHistory,
      updatedAt: new Date().toISOString(),
    };

    if (onSave(savedProfile)) onClose();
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
                تعیین نوبت‌ها با ضربه زدن، تنظیم تاریخ مبدأ، و ذخیره خودکار الگوهای جدید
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

        {/* 1. Quick Presets Section (Interactive Dropdown Selector) */}
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 space-y-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <div>
              <span className="text-xs font-black text-blue-950 dark:text-sky-200 block">
                انتخاب از الگوهای آماده یا الگوهای سریع
              </span>
              <span className="text-[11px] text-blue-800/80 dark:text-sky-400">
                می‌توانید یکی از الگوهای رایج را انتخاب نمایید یا در بخش پایین با کلیک روی کلمات الگوی اختصاصی خود را بسازید:
              </span>
            </div>
          </div>

          {/* Primary Quick-Select Dropdown Button */}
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
                      : '▼ برای انتخاب از الگوهای آماده کلیک کنید...'}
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
                          onClick={() => {
                            handleApplyTemplate(preset);
                            setIsTemplateDropdownOpen(false);
                          }}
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
                              setIsTemplateDropdownOpen(false);
                            }}
                            className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-black shrink-0 cursor-pointer shadow-xs transition"
                          >
                            اعمال
                          </button>
                        </div>
                      );
                    })}

                  {/* Custom Templates */}
                  {filteredPresets.some((p) => p.isCustom) && (
                    <>
                      <div className="text-[10px] font-black text-slate-400 px-2 pt-2">
                        👤 الگوهای شخصی و سریع اضافه شده:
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
                              onClick={() => {
                                handleApplyTemplate(preset);
                                setIsTemplateDropdownOpen(false);
                              }}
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
                                    if (confirm(`آیا از حذف الگوی «${preset.name}» اطمینان دارید؟`)) {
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
                                    setIsTemplateDropdownOpen(false);
                                  }}
                                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-black shrink-0 cursor-pointer shadow-xs transition"
                                >
                                  اعمال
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
                onChange={(e) => handlePersonNameChange(e.target.value)}
                placeholder="مثلاً: نام شما / علی رضایی"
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

            {/* Profile color picker */}
            <div className="sm:col-span-3 flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/50">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-blue-900 dark:text-sky-400" />
                <span>رنگ اختصاصی الگو و نشانگر در تقویم:</span>
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#4f46e5', '#ef4444'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setProfileColor(col)}
                    className={`w-6 h-6 rounded-full transition-transform cursor-pointer shadow-xs ${
                      profileColor === col ? 'ring-2 ring-offset-2 ring-blue-900 dark:ring-sky-400 scale-110' : 'hover:scale-105 opacity-80'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 3. Interactive Direct & Graphical Start Date Picker */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-900/60 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <span className="text-xs font-black text-amber-950 dark:text-amber-200 block">
                    تاریخ آغاز چرخه و تکرار الگو در تقویم:
                  </span>
                  <span className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                    روز انتخاب‌شده برابر با روز اول الگو است؛ برای درست شدن نوبت امروز، تاریخی را انتخاب کنید که روز اول این چرخه بوده است.
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDatePicker(!showDatePicker)}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl transition shadow-xs cursor-pointer flex items-center gap-1"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{showDatePicker ? 'بستن تقویم ماهانه' : '📅 تقویم گرافیکی ماهانه'}</span>
              </button>
            </div>

            {steps.length > 0 && previewShiftToday && (
              <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-amber-200 dark:border-amber-800">
                <label htmlFor="today-cycle-day" className="block text-xs font-black text-slate-800 dark:text-slate-100">امروز کدام روز الگو است؟</label>
                <p className="mt-1 mb-2 text-[11px] text-slate-500 dark:text-slate-400">با انتخاب روز چرخه، تاریخ مبنا به‌صورت خودکار تنظیم می‌شود.</p>
                <select
                  id="today-cycle-day"
                  value={previewShiftToday.dayIndexInStep}
                  onChange={(event) => {
                    const start = getCycleStartForDay(today, Number(event.target.value));
                    setStartYear(start.year);
                    setStartMonth(start.month);
                    setStartDay(start.day);
                    setCalNavYear(start.year);
                    setCalNavMonth(start.month);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {flattenPatternSteps(steps).map((step, index) => (
                    <option key={index} value={index}>روز {toPersianDigits(index + 1)} چرخه: {step.title}</option>
                  ))}
                </select>
              </div>
            )}

            {initialProfile && (
              <div className="space-y-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                <p>تغییر الگو از تاریخ زیر اعمال می‌شود و سابقه پیش از آن حفظ خواهد شد. بیدارباش‌های آینده بر اساس الگوی جدید تنظیم می‌شوند.</p>
                <div className="grid grid-cols-3 gap-2">
                  <label>روز<input type="number" min="1" max="31" value={effectiveDay} onChange={event => setEffectiveDay(Number(event.target.value))} className="block w-full rounded-lg border p-2 text-slate-900" /></label>
                  <label>ماه<input type="number" min="1" max="12" value={effectiveMonth} onChange={event => setEffectiveMonth(Number(event.target.value))} className="block w-full rounded-lg border p-2 text-slate-900" /></label>
                  <label>سال شمسی<input type="number" min="1300" max="1499" value={effectiveYear} onChange={event => setEffectiveYear(Number(event.target.value))} className="block w-full rounded-lg border p-2 text-slate-900" /></label>
                </div>
                <p>پیش‌نمایش زیر الگوی ویرایش‌شده را بدون در نظر گرفتن تاریخ اجرای تغییر نشان می‌دهد.</p>
              </div>
            )}

            {/* Direct Select Inputs for Day, Month, Year */}
            <div className="grid grid-cols-3 gap-2.5 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-amber-200 dark:border-amber-800/80 shadow-xs">
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  روز شروع:
                </label>
                <select
                  value={startDay}
                  onChange={(e) => {
                    const d = Number(e.target.value);
                    setStartDay(d);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {Array.from({ length: daysInStartMonth }).map((_, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {toPersianDigits(idx + 1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  ماه شروع:
                </label>
                <select
                  value={startMonth}
                  onChange={(e) => {
                    const m = Number(e.target.value);
                    setStartMonth(m);
                    setCalNavMonth(m);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {MONTH_NAMES_FA.map((name, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  سال شروع:
                </label>
                <select
                  value={startYear}
                  onChange={(e) => {
                    const y = Number(e.target.value);
                    setStartYear(y);
                    setCalNavYear(y);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {Array.from({ length: 51 }).map((_, idx) => {
                    const y = 1380 + idx;
                    return (
                      <option key={y} value={y}>
                        {toPersianDigits(y)}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Quick date shortcuts & Live feedback preview */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">میانبرها:</span>
                <button
                  type="button"
                  onClick={() => {
                    setStartYear(today.year);
                    setStartMonth(today.month);
                    setStartDay(today.day);
                    setCalNavYear(today.year);
                    setCalNavMonth(today.month);
                  }}
                  className="px-2 py-1 rounded-lg bg-amber-200/70 hover:bg-amber-300 dark:bg-amber-900/40 text-amber-950 dark:text-amber-200 text-[10px] font-bold transition cursor-pointer"
                >
                  امروز ({toPersianDigits(today.day)} {MONTH_NAMES_FA[today.month - 1]})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStartYear(today.year);
                    setStartMonth(today.month);
                    setStartDay(1);
                    setCalNavYear(today.year);
                    setCalNavMonth(today.month);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-200/70 hover:bg-slate-300 dark:bg-slate-800 text-slate-800 dark:text-slate-300 text-[10px] font-bold transition cursor-pointer"
                >
                  اول ماه جاری
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStartYear(today.year);
                    setStartMonth(1);
                    setStartDay(1);
                    setCalNavYear(today.year);
                    setCalNavMonth(1);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-200/70 hover:bg-slate-300 dark:bg-slate-800 text-slate-800 dark:text-slate-300 text-[10px] font-bold transition cursor-pointer"
                >
                  اول فروردین {toPersianDigits(today.year)}
                </button>
              </div>

              {/* Real-time shift outcome badge */}
              {previewShiftToday && (
                <div className="flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 px-3 py-1 rounded-xl border border-amber-300 dark:border-amber-800/80 shadow-xs">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">نوبت امروز با این شروع:</span>
                  <span
                    className="px-2 py-0.5 rounded-lg text-white font-black text-[11px]"
                    style={{ backgroundColor: previewShiftToday.displayColor || '#10b981' }}
                  >
                    {previewShiftToday.displayTitle}
                  </span>
                </div>
              )}
            </div>

            {previewShifts.length > 0 && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 p-3">
                <p className="text-xs font-black text-slate-800 dark:text-slate-100">پیش‌نمایش امروز و ۷ روز آینده</p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">نوبت‌ها را با برنامه کاری خود مقایسه کنید. تغییرات موردی مثل مرخصی در این پیش‌نمایش نمایش داده نمی‌شوند.</p>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {previewShifts.map(({ date, shift }) => (
                    <div key={`${date.year}-${date.month}-${date.day}`} className="rounded-lg bg-slate-50 dark:bg-slate-800 p-2 text-xs">
                      <div className="text-slate-500 dark:text-slate-400">{toPersianDigits(date.day)} {MONTH_NAMES_FA[date.month - 1]}</div>
                      <div className="mt-1 font-bold text-slate-900 dark:text-white">{shift.displayTitle}</div>
                      {shift.displayTime && <div className="mt-1 text-slate-500 dark:text-slate-400" dir="ltr">{toPersianDigits(shift.displayTime)}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive Mini Calendar Picker */}
            {showDatePicker && (
              <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-amber-300 dark:border-amber-800 shadow-md space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between flex-wrap gap-2">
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

                    <select
                      value={calNavMonth}
                      onChange={(e) => setCalNavMonth(Number(e.target.value))}
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                    >
                      {MONTH_NAMES_FA.map((m, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          {m}
                        </option>
                      ))}
                    </select>

                    <select
                      value={calNavYear}
                      onChange={(e) => setCalNavYear(Number(e.target.value))}
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                    >
                      {Array.from({ length: 51 }).map((_, idx) => {
                        const y = 1380 + idx;
                        return (
                          <option key={y} value={y}>
                            {toPersianDigits(y)}
                          </option>
                        );
                      })}
                    </select>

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

          {/* 4. One-Click Rapid Shift Builder (ضربه‌زدن روی کلمات روزکاری، عصرکاری، شب‌کاری، ۲۴س، استراحت) */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-emerald-500/40 dark:border-emerald-700/50 shadow-md space-y-3.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>تعیین الگو با ضربه زدن روی نوبت‌ها (۱ ضربه = ۱ روز نوبت):</span>
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  با زدن روی هر دکمه، آن نوبت به ترتیب به چرخه اضافه می‌شود (مثلاً ۲ بار روزکاری، ۲ بار شب‌کاری، ۴ بار استراحت):
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleRemoveLastFlatDay}
                  disabled={flatDays.length === 0}
                  className="px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 rounded-lg transition flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  title="حذف آخرین نوبت اضافه شده"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>حذف آخرین نوبت</span>
                </button>

                <button
                  type="button"
                  onClick={handleDuplicateCycle}
                  disabled={steps.length === 0}
                  className="px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:text-sky-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 rounded-lg transition flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  title="تکرار مجدد همین چرخه"
                >
                  <Repeat className="w-3 h-3" />
                  <span>تکرار چرخه</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearSteps}
                  className="px-2.5 py-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 rounded-lg transition flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>پاکسازی</span>
                </button>
              </div>
            </div>

            {/* Prominent Tap Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('day')}
                className="p-3 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 hover:bg-emerald-200 dark:hover:bg-emerald-900 border-2 border-emerald-500 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200 font-black text-xs flex flex-col items-center gap-1 transition shadow-sm cursor-pointer active:scale-95"
              >
                <Sun className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-black">☀️ روزکاری</span>
                <span className="text-[10px] opacity-75 font-normal">ساعت ۰۷:۰۰ تا ۱۹:۰۰</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('evening')}
                className="p-3 rounded-2xl bg-amber-100 dark:bg-amber-950/70 hover:bg-amber-200 dark:hover:bg-amber-900 border-2 border-amber-500 dark:border-amber-600 text-amber-900 dark:text-amber-200 font-black text-xs flex flex-col items-center gap-1 transition shadow-sm cursor-pointer active:scale-95"
              >
                <Sunset className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <span className="text-sm font-black">🌇 عصرکاری</span>
                <span className="text-[10px] opacity-75 font-normal">ساعت ۱۵:۰۰ تا ۲۳:۰۰</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('night')}
                className="p-3 rounded-2xl bg-indigo-100 dark:bg-indigo-950/70 hover:bg-indigo-200 dark:hover:bg-indigo-900 border-2 border-indigo-500 dark:border-indigo-600 text-indigo-900 dark:text-indigo-200 font-black text-xs flex flex-col items-center gap-1 transition shadow-sm cursor-pointer active:scale-95"
              >
                <Moon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span className="text-sm font-black">🌙 شب‌کاری</span>
                <span className="text-[10px] opacity-75 font-normal">ساعت ۱۹:۰۰ تا ۰۷:۰۰</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('24h')}
                className="p-3 rounded-2xl bg-purple-100 dark:bg-purple-950/70 hover:bg-purple-200 dark:hover:bg-purple-900 border-2 border-purple-500 dark:border-purple-600 text-purple-900 dark:text-purple-200 font-black text-xs flex flex-col items-center gap-1 transition shadow-sm cursor-pointer active:scale-95"
              >
                <Clock className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <span className="text-sm font-black">⏰ ۲۴ ساعته</span>
                <span className="text-[10px] opacity-75 font-normal">شبانه روز کامل</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAddSingleShift('off')}
                className="p-3 rounded-2xl bg-cyan-100 dark:bg-cyan-950/70 hover:bg-cyan-200 dark:hover:bg-cyan-900 border-2 border-cyan-500 dark:border-cyan-600 text-cyan-900 dark:text-cyan-200 font-black text-xs flex flex-col items-center gap-1 transition shadow-sm cursor-pointer active:scale-95"
              >
                <Coffee className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                <span className="text-sm font-black">🏖️ استراحت</span>
                <span className="text-[10px] opacity-75 font-normal">آف / تعطیل</span>
              </button>
            </div>

            {/* Quick Undo & Status Bar */}
            {flatDays.length > 0 && (
              <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/40 px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-900/50 text-xs">
                <span className="text-amber-900 dark:text-amber-200 font-bold flex items-center gap-1.5">
                  <span>تعداد کل روزهای ثبت‌شده: <strong>{toPersianDigits(flatDays.length)} روز</strong></span>
                </span>
                <button
                  type="button"
                  onClick={handleRemoveLastFlatDay}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-lg shadow-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Undo2 className="w-4 h-4" />
                  <span>↶ پاک کردن روز آخر ({flatDays[flatDays.length - 1]?.title})</span>
                </button>
              </div>
            )}

            {/* Interactive Day-by-Day Ribbon (نوار روزهای چرخه) */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <span className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <span>نوار توالی روزهای چرخه ({toPersianDigits(flatDays.length)} روز):</span>
                </span>
                <span className="text-[10px] text-blue-600 dark:text-sky-400 font-bold">
                  💡 برای تغییر نوبت روی هر کارت کلیک کنید، یا دکمه قرمز × را برای حذف بزنید
                </span>
              </div>

              {flatDays.length === 0 ? (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    هنوز نوبتی به چرخه اضافه نشده است!
                  </p>
                  <p className="text-[11px] text-slate-400">
                    روی دکمه‌های بالا (روزکاری، عصرکاری، شب‌کاری یا استراحت) ضربه بزنید تا چرخه‌تان ساخته شود.
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2 overflow-x-auto pb-3 pt-2 px-1">
                  {flatDays.map((fd, idx) => {
                    const isDay = fd.type === 'day';
                    const isEve = fd.type === 'evening';
                    const isNight = fd.type === 'night';
                    const is24 = fd.type === '24h';
                    const isOff = fd.type === 'off';

                    return (
                      <div
                        key={`flat-${idx}`}
                        onClick={() => handleCycleFlatDay(idx)}
                        className={`relative group shrink-0 p-2.5 rounded-2xl border-2 transition-all cursor-pointer select-none text-center min-w-[80px] hover:scale-105 shadow-xs ${
                          isDay
                            ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-400 text-emerald-900 dark:text-emerald-200'
                            : isEve
                            ? 'bg-amber-50 dark:bg-amber-950/80 border-amber-400 text-amber-900 dark:text-amber-200'
                            : isNight
                            ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-400 text-indigo-900 dark:text-indigo-200'
                            : is24
                            ? 'bg-purple-50 dark:bg-purple-950/80 border-purple-400 text-purple-900 dark:text-purple-200'
                            : 'bg-cyan-50 dark:bg-cyan-950/80 border-cyan-400 text-cyan-900 dark:text-cyan-200'
                        }`}
                        title="برای تغییر نوع شیفت کلیک کنید یا دکمه × را بزنید"
                      >
                        <span className="block text-[10px] font-bold opacity-75">
                          روز {toPersianDigits(fd.dayIndex)}
                        </span>
                        <span className="block text-xs font-black my-0.5">
                          {isDay
                            ? '☀️ روزکار'
                            : isEve
                            ? '🌇 عصرکار'
                            : isNight
                            ? '🌙 شب‌کار'
                            : is24
                            ? '⏰ ۲۴س'
                            : '🏖️ استراحت'}
                        </span>
                        <span className="block text-[9px] opacity-70 truncate">
                          {fd.startTime && fd.endTime ? `${fd.startTime}` : 'آف'}
                        </span>

                        {/* Always Visible Delete Day Button (×) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveFlatDay(idx);
                          }}
                          className="absolute -top-2 -left-2 w-5 h-5 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center text-xs font-black shadow-md transition z-10 cursor-pointer active:scale-90"
                          title={`حذف روز ${toPersianDigits(fd.dayIndex)} (${fd.title}) از چرخه`}
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 5. Sequence Steps Detailed List (ویرایش ساعات و رنگ‌ها) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                <span>تنظیمات ساعات و گام‌های چرخه (طول چرخه: {toPersianDigits(totalCycleLength)} روز)</span>
              </label>
              <button
                type="button"
                onClick={handleAddStep}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-300 font-bold text-xs hover:bg-blue-100 transition-colors cursor-pointer"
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

                    <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
                      <span className="text-[11px] text-slate-500 font-bold px-1">مدت:</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (step.durationDays > 1) {
                            handleUpdateStep(step.id, { durationDays: step.durationDays - 1 });
                          } else if (steps.length > 1) {
                            handleRemoveStep(step.id);
                          }
                        }}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 hover:bg-rose-100 hover:text-rose-600 text-slate-700 dark:text-slate-200 flex items-center justify-center font-black text-sm shadow-xs transition cursor-pointer"
                        title="کاهش ۱ روز"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        max="90"
                        value={step.durationDays}
                        onChange={(e) => {
                          const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                          handleUpdateStep(step.id, { durationDays: val });
                        }}
                        className="w-12 py-1 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-black"
                      />
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">روز</span>
                      <button
                        type="button"
                        onClick={() => {
                          handleUpdateStep(step.id, { durationDays: (step.durationDays || 1) + 1 });
                        }}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 hover:bg-emerald-100 hover:text-emerald-600 text-slate-700 dark:text-slate-200 flex items-center justify-center font-black text-sm shadow-xs transition cursor-pointer"
                        title="افزایش ۱ روز"
                      >
                        +
                      </button>

                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(step.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition mr-1 cursor-pointer"
                          title="حذف کامل این گام"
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
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      >
                        <option value="day">☀️ روزکار</option>
                        <option value="evening">🌇 عصرکار</option>
                        <option value="night">🌙 شب‌کار</option>
                        <option value="24h">⏰ ۲۴ ساعته</option>
                        <option value="off">🏖️ استراحت (آف)</option>
                      </select>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">ساعت شروع نوبت:</span>
                      <input
                        type="time"
                        value={step.startTime}
                        disabled={step.type === 'off'}
                        onChange={(e) =>
                          handleUpdateStep(step.id, { startTime: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs disabled:opacity-40"
                      />
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">ساعت پایان نوبت:</span>
                      <input
                        type="time"
                        value={step.endTime}
                        disabled={step.type === 'off'}
                        onChange={(e) =>
                          handleUpdateStep(step.id, { endTime: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs disabled:opacity-40"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Auto Quick Presets Note */}
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 text-xs font-bold">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                در صورت جدید بودن این الگو، به طور خودکار به لیست الگوهای سریع اضافه خواهد شد تا همیشه در دسترس باشد.
              </span>
            </div>
            <label className="flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={saveAsQuickPreset}
                onChange={(e) => setSaveAsQuickPreset(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <span>ذخیره در الگوهای سریع</span>
            </label>
          </div>

          {/* Action buttons */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-700 dark:text-slate-200 space-y-1">
            <p className="font-black">خلاصه پیش از ذخیره</p>
            <p>فرد: {personName.trim() || 'وارد نشده'} — تاریخ مبنا: {toPersianDigits(startYear)}/{toPersianDigits(startMonth)}/{toPersianDigits(startDay)}</p>
            <p>{steps.map(step => `${step.title}، ${toPersianDigits(step.durationDays)} روز${step.startTime ? ` (${step.startTime}–${step.endTime})` : ''}`).join(' / ')}</p>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>ذخیره و اعمال الگوی نوبت‌کاری</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
