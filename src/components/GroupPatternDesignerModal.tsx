import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Sparkles,
  Check,
  RotateCcw,
  Sun,
  Moon,
  Sunset,
  ShieldAlert,
  Coffee,
  Bookmark,
  Building2,
  Layers,
  ArrowRight,
  Info,
  Calendar,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  ShiftGroup,
  Workshop,
  GroupShiftKind,
  CustomShiftPattern,
} from '../types';
import {
  getAllShiftPatterns,
  saveCustomShiftPattern,
  deleteCustomShiftPattern,
  getShiftKindMeta,
} from '../utils/rosterCalculator';
import { toPersianDigits } from '../utils/jalali';
import { useModalBackButton } from '../utils/backButtonManager';

interface GroupPatternDesignerModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetGroup: ShiftGroup | null;
  selectedWorkshop: Workshop | null;
  workshops: Workshop[];
  allGroups: ShiftGroup[];
  onApplyPatternToGroup: (
    groupId: string,
    pattern: { id: string; name: string; sequence: GroupShiftKind[]; cycleLength: number },
    startOffsetDays?: number
  ) => void;
  onApplyPatternToAllWorkshopGroups?: (
    workshopId: string,
    pattern: { id: string; name: string; sequence: GroupShiftKind[]; cycleLength: number }
  ) => void;
}

export const GroupPatternDesignerModal: React.FC<GroupPatternDesignerModalProps> = ({
  isOpen,
  onClose,
  targetGroup,
  selectedWorkshop,
  workshops,
  allGroups,
  onApplyPatternToGroup,
  onApplyPatternToAllWorkshopGroups,
}) => {
  useModalBackButton(isOpen, onClose);

  // Tab State: 'presets' (کتابخانه الگوها و انتساب) | 'builder' (طراحی الگوی دلخواه)
  const [activeTab, setActiveTab] = useState<'presets' | 'builder'>('presets');

  // Patterns list (built-in + saved)
  const [patterns, setPatterns] = useState<CustomShiftPattern[]>([]);
  const [selectedPatternId, setSelectedPatternId] = useState<string>(
    targetGroup?.patternId || '2D_2N_4OFF'
  );

  // Custom Builder State
  const [customName, setCustomName] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customSequence, setCustomSequence] = useState<GroupShiftKind[]>([
    'DAY_12H',
    'DAY_12H',
    'NIGHT_12H',
    'NIGHT_12H',
    'OFF',
    'OFF',
    'OFF',
    'OFF',
  ]);

  // Batch Adder State
  const [batchCount, setBatchCount] = useState<number>(2);
  const [batchKind, setBatchKind] = useState<GroupShiftKind>('DAY_12H');

  // Assignment Target (for Tab 1 or direct apply)
  const [targetGroupId, setTargetGroupId] = useState<string>(targetGroup?.id || 'all');
  const [startOffset, setStartOffset] = useState<number>(targetGroup?.startOffsetDays || 0);

  // Notification & Confirmation Modal State (No window.alert or window.confirm)
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [patternToDelete, setPatternToDelete] = useState<CustomShiftPattern | null>(null);

  useEffect(() => {
    if (isOpen) {
      const all = getAllShiftPatterns();
      setPatterns(all);
      setErrorMessage(null);

      if (targetGroup) {
        setTargetGroupId(targetGroup.id);
        setStartOffset(targetGroup.startOffsetDays !== undefined ? targetGroup.startOffsetDays : (targetGroup.patternOffset || 0));

        if (targetGroup.customSequence && targetGroup.customSequence.length > 0) {
          setCustomSequence([...targetGroup.customSequence]);
          setCustomName(`الگوی سفارشی ${targetGroup.name}`);
        } else if (targetGroup.patternId) {
          setSelectedPatternId(targetGroup.patternId);
          const found = all.find((p) => p.id === targetGroup.patternId);
          if (found) {
            setCustomSequence([...found.sequence]);
            setCustomName(found.name);
          }
        }
      }
    }
  }, [isOpen, targetGroup]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // 1. One-click Add Single Shift to Custom Sequence
  const handleAddSingleShift = (kind: GroupShiftKind) => {
    setErrorMessage(null);
    setCustomSequence((prev) => [...prev, kind]);
  };

  // 2. Batch Add Shifts
  const handleAddBatchShifts = () => {
    setErrorMessage(null);
    const count = Math.max(1, Math.min(30, batchCount));
    const additions = Array(count).fill(batchKind);
    setCustomSequence((prev) => [...prev, ...additions]);
    showToast(`+${toPersianDigits(count)} روز به توالی چرخه اضافه شد.`);
  };

  // 3. Remove Single Shift from Sequence
  const handleRemoveShiftAt = (idx: number) => {
    if (customSequence.length <= 1) {
      setErrorMessage('حداقل ۱ شیفت یا روز استراحت باید در چرخه الگو وجود داشته باشد.');
      return;
    }
    setCustomSequence((prev) => prev.filter((_, i) => i !== idx));
  };

  // 4. Cycle Shift Type on Tap (Day -> Evening -> Night -> 24h -> Off -> Day)
  const handleCycleShiftAt = (idx: number) => {
    const kinds: GroupShiftKind[] = ['DAY_12H', 'EVENING_8H', 'NIGHT_12H', 'SHIFT_24H', 'OFF'];
    setCustomSequence((prev) => {
      const copy = [...prev];
      const cur = copy[idx];
      const nextIdx = (kinds.indexOf(cur) + 1) % kinds.length;
      copy[idx] = kinds[nextIdx];
      return copy;
    });
  };

  // 5. Clear / Reset
  const handleClearSequence = () => {
    setCustomSequence([]);
  };

  const handleResetToStandard = () => {
    setCustomSequence(['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF']);
    setCustomName('۲ روزکار، ۲ شب‌کار، ۴ استراحت');
  };

  // 6. Save Custom Pattern to Library (Independent of Group Assignment!)
  const handleSaveCustomPatternToLibrary = (): CustomShiftPattern | null => {
    if (!customName.trim()) {
      setErrorMessage('لطفاً یک نام مشخص برای الگوی شیفت دلخواه وارد کنید.');
      return null;
    }
    if (customSequence.length === 0) {
      setErrorMessage('چرخه شیفت نمی‌تواند خالی باشد. حداقل یک روز شیفت یا استراحت اضافه کنید.');
      return null;
    }

    // 1. Validation: Prevent duplicate pattern by name
    const trimmedName = customName.trim();
    const existingPatternByName = patterns.find(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (existingPatternByName) {
      const msg = `الگویی با نام «${existingPatternByName.name}» از قبل در کتابخانه موجود است. لطفاً یک نام جدید و غیرتکراری وارد کنید.`;
      setErrorMessage(msg);
      showToast(msg);
      return null;
    }

    // 2. Validation: Prevent duplicate pattern by identical sequence
    const currentSeqStr = customSequence.join('-');
    const existingPatternBySeq = patterns.find(
      (p) => p.sequence.join('-') === currentSeqStr
    );
    if (existingPatternBySeq) {
      const msg = `این توالی دقیقاً با الگوی موجود «${existingPatternBySeq.name}» در کتابخانه یکسان است و نیازی به ثبت مجدد الگوی تکراری نیست.`;
      setErrorMessage(msg);
      showToast(msg);
      return null;
    }

    const newPattern: CustomShiftPattern = {
      id: `pat-custom-${Date.now()}`,
      name: trimmedName,
      description: customDesc.trim() || `الگوی سفارشی ${toPersianDigits(customSequence.length)} روزه`,
      sequence: [...customSequence],
      cycleLength: customSequence.length,
      isBuiltIn: false,
    };

    const updated = saveCustomShiftPattern(newPattern);
    setPatterns(updated);
    setSelectedPatternId(newPattern.id);
    setErrorMessage(null);
    showToast(`الگوی «${newPattern.name}» در کتابخانه و لیست الگوهای سریع ذخیره شد.`);

    // Switch to presets tab to view it in the library
    setActiveTab('presets');
    return newPattern;
  };

  // 7. Delete Custom Pattern from Library (Using In-App Dialog)
  const handleConfirmDeleteCustomPattern = () => {
    if (!patternToDelete) return;
    const updated = deleteCustomShiftPattern(patternToDelete.id);
    setPatterns(updated);
    if (selectedPatternId === patternToDelete.id) {
      setSelectedPatternId('2D_2N_4OFF');
    }
    setPatternToDelete(null);
    showToast('الگوی سفارشی با موفقیت از کتابخانه حذف شد.');
  };

  // 8. Apply Pattern from Library (Tab 1)
  const handleApplyPresetPattern = () => {
    const found = patterns.find((p) => p.id === selectedPatternId) || patterns[0];
    if (!found) return;

    const appliedPattern = {
      id: found.id,
      name: found.name,
      sequence: [...found.sequence],
      cycleLength: found.cycleLength,
    };

    if (targetGroupId === 'all') {
      if (selectedWorkshop && onApplyPatternToAllWorkshopGroups) {
        onApplyPatternToAllWorkshopGroups(selectedWorkshop.id, appliedPattern);
      } else {
        allGroups.forEach((g, idx) => {
          const autoOffset = (idx * 2) % appliedPattern.cycleLength;
          onApplyPatternToGroup(g.id, appliedPattern, autoOffset);
        });
      }
      showToast(`الگوی «${appliedPattern.name}» به تمام گروه‌های کارگاه اختصاص یافت.`);
    } else {
      onApplyPatternToGroup(targetGroupId, appliedPattern, startOffset);
      const grp = allGroups.find((g) => g.id === targetGroupId);
      showToast(`الگوی «${appliedPattern.name}» به ${grp?.name || 'گروه'} اختصاص داده شد.`);
    }

    setTimeout(() => {
      onClose();
    }, 600);
  };

  // 9. Save & Directly Apply from Builder (Tab 2)
  const handleSaveAndDirectlyApply = () => {
    const saved = handleSaveCustomPatternToLibrary();
    if (!saved) return;

    const appliedPattern = {
      id: saved.id,
      name: saved.name,
      sequence: [...saved.sequence],
      cycleLength: saved.cycleLength,
    };

    if (targetGroupId === 'all') {
      if (selectedWorkshop && onApplyPatternToAllWorkshopGroups) {
        onApplyPatternToAllWorkshopGroups(selectedWorkshop.id, appliedPattern);
      } else {
        allGroups.forEach((g, idx) => {
          const autoOffset = (idx * 2) % appliedPattern.cycleLength;
          onApplyPatternToGroup(g.id, appliedPattern, autoOffset);
        });
      }
      showToast(`الگوی «${appliedPattern.name}» ذخیره و به تمام گروه‌ها اختصاص یافت.`);
    } else {
      onApplyPatternToGroup(targetGroupId, appliedPattern, startOffset);
      const grp = allGroups.find((g) => g.id === targetGroupId);
      showToast(`الگوی «${appliedPattern.name}» ذخیره و به ${grp?.name || 'گروه'} اختصاص یافت.`);
    }

    setTimeout(() => {
      onClose();
    }, 600);
  };

  // Selected pattern object in Tab 1
  const selectedPattern = patterns.find((p) => p.id === selectedPatternId) || patterns[0];

  // Helpers for shift count in custom sequence
  const dayCount = customSequence.filter((k) => k === 'DAY_12H').length;
  const nightCount = customSequence.filter((k) => k === 'NIGHT_12H').length;
  const eveCount = customSequence.filter((k) => k === 'EVENING_8H').length;
  const shift24Count = customSequence.filter((k) => k === 'SHIFT_24H').length;
  const offCount = customSequence.filter((k) => k === 'OFF').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                مدیریت و طراحی الگوهای شیفت نوبت‌کاری
              </h3>
              <p className="text-xs text-slate-500">
                {targetGroup
                  ? `اختصاص الگوی کاری به گروه ${targetGroup.name} (${selectedWorkshop?.name || 'کارگاه'})`
                  : `کتابخانه الگوهای استاندارد و طراحی الگوی دلخواه کارگاه ${selectedWorkshop?.name || ''}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast / Error Notification */}
        {toastMessage && (
          <div className="p-3 bg-emerald-600 text-white text-xs font-bold rounded-2xl flex items-center gap-2 shadow-md animate-in slide-in-from-top-1">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-3 bg-rose-600 text-white text-xs font-bold rounded-2xl flex items-center gap-2 shadow-md animate-in slide-in-from-top-1">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setActiveTab('presets');
              setErrorMessage(null);
            }}
            className={`py-2 px-3 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'presets'
                ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>۱. کتابخانه الگوها و انتساب به گروه ({toPersianDigits(patterns.length)})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('builder');
              setErrorMessage(null);
            }}
            className={`py-2 px-3 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'builder'
                ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>۲. طراحی الگوی دلخواه (سازنده چرخه)</span>
          </button>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: PRESETS LIBRARY & GROUP ASSIGNMENT                                */}
        {/* ========================================================================= */}
        {activeTab === 'presets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                یک الگو را انتخاب کنید تا توالی و مشخصات آن نمایش داده شده و به گروه انتساب یابد:
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('builder');
                  setCustomName('');
                  setCustomDesc('');
                }}
                className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ طراحی الگوی جدید</span>
              </button>
            </div>

            {/* Pattern Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[38vh] overflow-y-auto p-1">
              {patterns.map((p) => {
                const isSelected = selectedPatternId === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSelectedPatternId(p.id);
                      setCustomSequence([...p.sequence]);
                      setCustomName(p.name);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative space-y-2 ${
                      isSelected
                        ? 'bg-purple-50/70 dark:bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/30 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-purple-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{p.name}</span>
                          {!p.isBuiltIn && (
                            <span className="text-[10px] bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded-md">
                              سفارشی
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{p.description}</div>
                      </div>

                      <div className="flex items-center gap-1">
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                        {!p.isBuiltIn && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPatternToDelete(p);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                            title="حذف الگو از کتابخانه"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Sequence Badge Strip */}
                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      {p.sequence.map((k, sIdx) => {
                        const meta = getShiftKindMeta(k);
                        return (
                          <span
                            key={sIdx}
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${meta.badgeBg} ${meta.badgeText} ${meta.borderColor}`}
                          >
                            {meta.shortLabel}
                          </span>
                        );
                      })}
                      <span className="text-[10px] text-slate-400 font-bold mr-auto">
                        چرخه {toPersianDigits(p.cycleLength)} روزه
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Pattern Assignment to Group Box (Explicitly in Tab 1!) */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-purple-600" />
                  <h4 className="text-xs font-black text-slate-900 dark:text-white">
                    اختصاص این الگو به گروه‌های کاری:
                  </h4>
                </div>
                {selectedPattern && (
                  <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300">
                    الگوی انتخابی: {selectedPattern.name} ({toPersianDigits(selectedPattern.cycleLength)} روزه)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    اختصاص به کدام گروه کاری؟
                  </label>
                  <select
                    value={targetGroupId}
                    onChange={(e) => setTargetGroupId(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    <option value="all">
                      ✨ تمام گروه‌های کارگاه ({selectedWorkshop?.name || 'این کارگاه'})
                    </option>
                    {allGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        گروه {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    تغییر فاز (روز شروع در چرخه نوبت):
                  </label>
                  <select
                    value={startOffset}
                    onChange={(e) => setStartOffset(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {Array.from({ length: 15 }).map((_, i) => (
                      <option key={i} value={i}>
                        {i === 0 ? 'بدون تاخیر (از روز ۱ چرخه)' : `+${toPersianDigits(i)} روز تاخیر فاز`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Apply Button */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  بستن
                </button>
                <button
                  type="button"
                  onClick={handleApplyPresetPattern}
                  className="px-6 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    تایید و اختصاص این الگو به {targetGroupId === 'all' ? 'تمام گروه‌های کارگاه' : 'گروه کاری'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: DYNAMIC CUSTOM PATTERN BUILDER                                     */}
        {/* ========================================================================= */}
        {activeTab === 'builder' && (
          <div className="space-y-4">
            {/* Pattern Name & Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام الگوی دلخواه: *
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => {
                    setCustomName(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="مثلاً: اقماری ۱۰-۱۰ یا چرخشی کوره ۲"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  توضیح کوتاه (اختیاری):
                </label>
                <input
                  type="text"
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="مثلاً: شیفت‌های چرخشی ویژه پرسنل عملیاتی"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            {/* Quick 1-Click Shift Type Appender Buttons */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                  افزودن سریع نوبت به چرخه الگو با ۱ کلیک:
                </span>
                <span className="text-[11px] text-slate-400 font-bold">
                  کلیک کنید تا به انتهای چرخه اضافه شود
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddSingleShift('DAY_12H')}
                  className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-100 transition cursor-pointer shadow-2xs"
                >
                  <Sun className="w-4 h-4 text-amber-600" />
                  <span>+ روزکار (۱۲س)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddSingleShift('NIGHT_12H')}
                  className="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-300 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-xs font-bold flex items-center gap-1.5 hover:bg-indigo-100 transition cursor-pointer shadow-2xs"
                >
                  <Moon className="w-4 h-4 text-indigo-600" />
                  <span>+ شب‌کار (۱۲س)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddSingleShift('EVENING_8H')}
                  className="px-3 py-2 rounded-xl bg-orange-50 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-800 text-orange-900 dark:text-orange-200 text-xs font-bold flex items-center gap-1.5 hover:bg-orange-100 transition cursor-pointer shadow-2xs"
                >
                  <Sunset className="w-4 h-4 text-orange-600" />
                  <span>+ عصرکار (۸س)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddSingleShift('SHIFT_24H')}
                  className="px-3 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-300 dark:border-purple-800 text-purple-900 dark:text-purple-200 text-xs font-bold flex items-center gap-1.5 hover:bg-purple-100 transition cursor-pointer shadow-2xs"
                >
                  <ShieldAlert className="w-4 h-4 text-purple-600" />
                  <span>+ شیفت ۲۴ ساعته</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddSingleShift('OFF')}
                  className="px-3 py-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-300 dark:border-cyan-800 text-cyan-900 dark:text-cyan-200 text-xs font-bold flex items-center gap-1.5 hover:bg-cyan-100 transition cursor-pointer shadow-2xs"
                >
                  <Coffee className="w-4 h-4 text-cyan-600" />
                  <span>+ استراحت (آف)</span>
                </button>
              </div>

              {/* Batch Generation row */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 font-bold">افزودن دسته‌ای:</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={batchCount}
                  onChange={(e) => setBatchCount(Number(e.target.value))}
                  className="w-14 p-1.5 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                />
                <span className="text-slate-500">روز متوالی از نوع:</span>
                <select
                  value={batchKind}
                  onChange={(e) => setBatchKind(e.target.value as GroupShiftKind)}
                  className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  <option value="DAY_12H">روزکار (۱۲س)</option>
                  <option value="NIGHT_12H">شب‌کار (۱۲س)</option>
                  <option value="EVENING_8H">عصرکار (۸س)</option>
                  <option value="SHIFT_24H">شیفت ۲۴س</option>
                  <option value="OFF">استراحت (آف)</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddBatchShifts}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white font-bold hover:bg-slate-700 cursor-pointer"
                >
                  + افزودن به چرخه
                </button>

                <div className="mr-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetToStandard}
                    className="text-[11px] text-slate-500 hover:text-slate-700 underline cursor-pointer"
                  >
                    الگوی استاندارد (۲D 2N 4OFF)
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSequence}
                    className="text-[11px] text-rose-500 hover:text-rose-700 underline cursor-pointer"
                  >
                    پاکسازی کل چرخه
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Sequence Pill Strip */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    توالی چرخه نوبت‌کاری ({toPersianDigits(customSequence.length)} روزه):
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  برای تغییر نوع نوبت، روی هر روز کلیک کنید یا با (×) حذف کنید
                </span>
              </div>

              {customSequence.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  هنوز شیفتی اضافه نشده است. با دکمه‌های بالا روزهای چرخه را اضافه کنید.
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 max-h-48 overflow-y-auto p-1">
                  {customSequence.map((kind, idx) => {
                    const meta = getShiftKindMeta(kind);
                    return (
                      <div
                        key={idx}
                        onClick={() => handleCycleShiftAt(idx)}
                        title="کلیک برای تغییر نوع شیفت"
                        className={`group relative flex items-center gap-1.5 pl-1.5 pr-2.5 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer shadow-2xs hover:scale-105 select-none ${meta.badgeBg} ${meta.badgeText} ${meta.borderColor}`}
                      >
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                          {toPersianDigits(idx + 1)}.
                        </span>
                        <span>{meta.shortLabel}</span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveShiftAt(idx);
                          }}
                          className="w-4 h-4 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-black/10 transition mr-0.5"
                          title="حذف این روز از چرخه"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Stats Bar */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-bold">
                <span>تعداد روزکار: {toPersianDigits(dayCount)}</span>
                <span>• شب‌کار: {toPersianDigits(nightCount)}</span>
                {eveCount > 0 && <span>• عصرکار: {toPersianDigits(eveCount)}</span>}
                {shift24Count > 0 && <span>• ۲۴س: {toPersianDigits(shift24Count)}</span>}
                <span>• استراحت: {toPersianDigits(offCount)}</span>
              </div>
            </div>

            {/* Action Bar for Tab 2: Save to Library WITHOUT forced assignment */}
            <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/60 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                <span className="font-bold text-purple-900 dark:text-purple-300">
                  ذخیره در کتابخانه و لیست الگوهای سریع:
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  الگو مستقیماً ذخیره شده و بدون الزام به انتساب به گروه، در لیست الگوهای سریع قرار می‌گیرد.
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  انصراف
                </button>

                {/* Primary Button: Save to Library without assignment */}
                <button
                  type="button"
                  onClick={() => handleSaveCustomPatternToLibrary()}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>ذخیره در کتابخانه و الگوهای سریع</span>
                </button>

                {/* Secondary Button: Optional Direct Apply */}
                <button
                  type="button"
                  onClick={handleSaveAndDirectlyApply}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                  title="ذخیره و اختصاص مستقیم به گروه کاری فعلی"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>ذخیره و اختصاص مستقیم</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* In-App Confirmation Dialog for deleting custom pattern */}
      {patternToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  حذف الگوی سفارشی
                </h4>
                <p className="text-xs text-slate-500">
                  {patternToDelete.name}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              آیا از حذف این الگوی ذخیره‌شده از کتابخانه الگوهای کاری اطمینان دارید؟ این عملیات قابل بازگشت نیست.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPatternToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCustomPattern}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black transition cursor-pointer shadow-sm"
              >
                حذف الگو
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
