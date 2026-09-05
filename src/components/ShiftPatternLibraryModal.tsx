import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Sliders,
  Check,
  Sparkles,
  Calendar,
  Layers,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  Clock,
  Building2,
  Users,
} from 'lucide-react';
import {
  CustomShiftPattern,
  GroupShiftKind,
  Workshop,
  GroupRosterConfig,
  ShiftGroup,
  WorkshopGroup,
} from '../types';
import {
  getAllShiftPatterns,
  saveCustomShiftPattern,
  deleteCustomShiftPattern,
  getShiftKindMeta,
  DEFAULT_ROSTER_CONFIG,
} from '../utils/rosterCalculator';
import { toPersianDigits } from '../utils/jalali';
import { useModalBackButton } from '../utils/backButtonManager';

interface ShiftPatternLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  workshops: Workshop[];
  rosterConfig: GroupRosterConfig;
  onUpdateRosterConfig: (config: GroupRosterConfig) => void;
  onSaveWorkshop?: (workshop: Workshop) => void;
  preselectedWorkshopId?: string;
  preselectedGroupId?: string;
}

export const ShiftPatternLibraryModal: React.FC<ShiftPatternLibraryModalProps> = ({
  isOpen,
  onClose,
  workshops,
  rosterConfig,
  onUpdateRosterConfig,
  onSaveWorkshop,
  preselectedWorkshopId,
  preselectedGroupId,
}) => {
  useModalBackButton(isOpen, onClose);

  const [patterns, setPatterns] = useState<CustomShiftPattern[]>([]);
  const [selectedPatternId, setSelectedPatternId] = useState<string>('2D_2N_4OFF');

  // New Pattern Creation Form Mode
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newPatternName, setNewPatternName] = useState('');
  const [newPatternDesc, setNewPatternDesc] = useState('');
  const [newPatternSequence, setNewPatternSequence] = useState<GroupShiftKind[]>([
    'DAY_12H',
    'DAY_12H',
    'NIGHT_12H',
    'NIGHT_12H',
    'OFF',
    'OFF',
    'OFF',
    'OFF',
  ]);
  const [newDayStart, setNewDayStart] = useState('07:00');
  const [newDayEnd, setNewDayEnd] = useState('19:00');
  const [newNightStart, setNewNightStart] = useState('19:00');
  const [newNightEnd, setNewNightEnd] = useState('07:00');

  // Assignment Controls
  const [assignTargetWorkshopId, setAssignTargetWorkshopId] = useState<string>(
    preselectedWorkshopId || workshops[0]?.id || ''
  );
  const [assignTargetGroupId, setAssignTargetGroupId] = useState<string>(
    preselectedGroupId || 'all'
  );
  const [assignStartOffset, setAssignStartOffset] = useState<number>(0);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPatterns(getAllShiftPatterns());
      if (preselectedWorkshopId) setAssignTargetWorkshopId(preselectedWorkshopId);
      if (preselectedGroupId) setAssignTargetGroupId(preselectedGroupId);
    }
  }, [isOpen, preselectedWorkshopId, preselectedGroupId]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const selectedPattern = patterns.find((p) => p.id === selectedPatternId) || patterns[0];

  // Helper to toggle step kind in creation
  const handleToggleStepKind = (idx: number) => {
    const kinds: GroupShiftKind[] = ['DAY_12H', 'EVENING_8H', 'NIGHT_12H', 'SHIFT_24H', 'OFF'];
    setNewPatternSequence((prev) => {
      const next = [...prev];
      const cur = next[idx];
      const nextIdx = (kinds.indexOf(cur) + 1) % kinds.length;
      next[idx] = kinds[nextIdx];
      return next;
    });
  };

  const handleAddStep = (kind: GroupShiftKind) => {
    setNewPatternSequence((prev) => [...prev, kind]);
  };

  const handleClearPatternSequence = () => {
    setNewPatternSequence([]);
  };

  const handleRemoveStep = (idx: number) => {
    if (newPatternSequence.length <= 1) return;
    setNewPatternSequence((prev) => prev.filter((_, i) => i !== idx));
  };

  // Save new custom pattern
  const handleSaveNewPattern = () => {
    const trimmedName = newPatternName.trim();
    if (!trimmedName || newPatternSequence.length === 0) return;

    // Check duplicate name
    const existingName = patterns.find(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (existingName) {
      showToast(`الگویی با نام «${existingName.name}» از قبل وجود دارد. لطفاً نام دیگری انتخاب کنید.`);
      return;
    }

    // Check duplicate sequence
    const currentSeq = newPatternSequence.join('-');
    const existingSeq = patterns.find(
      (p) => p.sequence.join('-') === currentSeq
    );
    if (existingSeq) {
      showToast(`این توالی با الگوی «${existingSeq.name}» یکسان است و نیازی به ثبت الگوی تکراری نیست.`);
      return;
    }

    const pattern: CustomShiftPattern = {
      id: `pat-${Date.now()}`,
      name: trimmedName,
      description: newPatternDesc.trim() || undefined,
      sequence: [...newPatternSequence],
      cycleLength: newPatternSequence.length,
      dayShiftStart: newDayStart,
      dayShiftEnd: newDayEnd,
      nightShiftStart: newNightStart,
      nightShiftEnd: newNightEnd,
      isBuiltIn: false,
    };

    const updated = saveCustomShiftPattern(pattern);
    setPatterns(updated);
    setSelectedPatternId(pattern.id);
    setIsCreatingNew(false);
    setNewPatternName('');
    setNewPatternDesc('');
    showToast(`الگوی «${pattern.name}» با موفقیت ذخیره شد.`);
  };

  // Delete custom pattern
  const handleDeleteCustomPattern = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('آیا از حذف این الگوی کاری اطمینان دارید؟')) {
      const updated = deleteCustomShiftPattern(id);
      setPatterns(updated);
      setSelectedPatternId('2D_2N_4OFF');
      showToast('الگو با موفقیت حذف شد.');
    }
  };

  // Assign pattern to target group(s) or workshop
  const handleAssignPattern = () => {
    if (!selectedPattern) return;

    if (assignTargetGroupId === 'all') {
      // Assign to ALL groups with automatic staggered offsets
      const updatedGroups = rosterConfig.groups.map((g, idx) => {
        // Automatic distribution of starting day for 4-group continuity
        const calculatedOffset = (idx * Math.floor(selectedPattern.cycleLength / (rosterConfig.groups.length || 4))) % selectedPattern.cycleLength;
        return {
          ...g,
          patternId: selectedPattern.id,
          customSequence: [...selectedPattern.sequence],
          patternOffset: calculatedOffset,
        };
      });

      onUpdateRosterConfig({
        ...rosterConfig,
        patternId: selectedPattern.id,
        patternSequence: [...selectedPattern.sequence],
        groups: updatedGroups,
      });

      showToast(`الگوی «${selectedPattern.name}» با توالی شیفت هوشمند به تمام گروه‌ها اختصاص داده شد.`);
    } else {
      // Assign to a specific group
      const updatedGroups = rosterConfig.groups.map((g) => {
        if (g.id === assignTargetGroupId) {
          return {
            ...g,
            patternId: selectedPattern.id,
            customSequence: [...selectedPattern.sequence],
            patternOffset: assignStartOffset,
          };
        }
        return g;
      });

      onUpdateRosterConfig({
        ...rosterConfig,
        groups: updatedGroups,
      });

      const grpName = rosterConfig.groups.find((g) => g.id === assignTargetGroupId)?.name || assignTargetGroupId;
      showToast(`الگوی «${selectedPattern.name}» به ${grpName} اختصاص داده شد.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                کتابخانه و سازنده الگوهای شیفت نوبت‌کاری
              </h3>
              <p className="text-xs text-slate-400">
                تعریف چرخه‌های دلخواه شیفت و اختصاص آسان به کارگاه‌ها و گروه‌های کاری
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

        {/* Success Toast */}
        {successToast && (
          <div className="p-3 bg-emerald-500 text-white text-xs font-bold rounded-2xl flex items-center gap-2 animate-in slide-in-from-top-2 shadow-md">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Toggle between List / Builder */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {isCreatingNew ? 'ساخت الگوی شیفت جدید:' : 'انتخاب از میان الگوهای آماده و سفارشی:'}
          </span>
          <button
            onClick={() => setIsCreatingNew(!isCreatingNew)}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1 cursor-pointer ${
              isCreatingNew
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
            }`}
          >
            {isCreatingNew ? (
              <>
                <ArrowRight className="w-3.5 h-3.5" />
                <span>بازگشت به فهرست الگوها</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>+ ایجاد الگوی سفارشی جدید</span>
              </>
            )}
          </button>
        </div>

        {/* NEW PATTERN BUILDER */}
        {isCreatingNew ? (
          <div className="space-y-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                نام الگوی شیفت: <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={newPatternName}
                onChange={(e) => setNewPatternName(e.target.value)}
                placeholder="مثال: الگوی نوبت‌کاری واحد الف (۲ روز، ۲ شب، ۲ آف)"
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                توضیحات و کاربرد (اختیاری):
              </label>
              <input
                type="text"
                value={newPatternDesc}
                onChange={(e) => setNewPatternDesc(e.target.value)}
                placeholder="مثال: ویژه ایستگاه‌های تقویت فشار و بخش فنی"
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>

            {/* Clickable Sequence Builder */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  توالی روزهای چرخه ({toPersianDigits(newPatternSequence.length)} روزه):
                </label>
                <span className="text-[11px] text-slate-400">
                  برای تغییر نوع نوبت، روی هر روز ضربه بزنید
                </span>
              </div>

              <div className="flex flex-wrap gap-2 p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 min-h-[70px] items-center">
                {newPatternSequence.length === 0 ? (
                  <div className="text-xs text-slate-400 p-2">هنوز روزی اضافه نشده است. از دکمه‌های زیر ضربه بزنید.</div>
                ) : (
                  newPatternSequence.map((kind, idx) => {
                    const meta = getShiftKindMeta(kind);
                    return (
                      <div
                        key={idx}
                        onClick={() => handleToggleStepKind(idx)}
                        className="group relative px-3 py-2 rounded-xl text-xs font-black cursor-pointer shadow-xs transition-transform active:scale-95 flex items-center gap-1.5 select-none"
                        style={{ backgroundColor: meta.bgColor, color: meta.textColor }}
                        title="کلیک برای تغییر نوبت"
                      >
                        <span>{toPersianDigits(idx + 1)}.</span>
                        <span>
                          {kind === 'DAY_12H'
                            ? '☀️ روزکار'
                            : kind === 'EVENING_8H'
                            ? '🌇 عصرکار'
                            : kind === 'NIGHT_12H'
                            ? '🌙 شب‌کار'
                            : kind === 'SHIFT_24H'
                            ? '⏰ ۲۴ ساعته'
                            : '🏖️ استراحت'}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveStep(idx);
                          }}
                          className="opacity-60 hover:opacity-100 hover:text-red-500 p-0.5"
                          title="حذف روز"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Add Steps */}
              <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                <span className="text-[11px] text-slate-400">افزودن با ضربه زدن:</span>
                <button
                  type="button"
                  onClick={() => handleAddStep('DAY_12H')}
                  className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  + ☀️ روزکار
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStep('EVENING_8H')}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-xs font-bold cursor-pointer"
                >
                  + 🌇 عصرکار
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStep('NIGHT_12H')}
                  className="px-2.5 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 text-xs font-bold cursor-pointer"
                >
                  + 🌙 شب‌کار
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStep('SHIFT_24H')}
                  className="px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 text-xs font-bold cursor-pointer"
                >
                  + ⏰ ۲۴ ساعته
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStep('OFF')}
                  className="px-2.5 py-1 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 text-xs font-bold cursor-pointer"
                >
                  + 🏖️ استراحت
                </button>
                <button
                  type="button"
                  onClick={handleClearPatternSequence}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer ml-auto"
                >
                  پاکسازی
                </button>
              </div>
            </div>

            {/* Shift Times */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div>
                <label className="text-[10px] text-slate-500 block mb-1">شروع روزکار:</label>
                <input
                  type="time"
                  value={newDayStart}
                  onChange={(e) => setNewDayStart(e.target.value)}
                  className="w-full p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-center font-bold bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 block mb-1">پایان روزکار:</label>
                <input
                  type="time"
                  value={newDayEnd}
                  onChange={(e) => setNewDayEnd(e.target.value)}
                  className="w-full p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-center font-bold bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 block mb-1">شروع شب‌کار:</label>
                <input
                  type="time"
                  value={newNightStart}
                  onChange={(e) => setNewNightStart(e.target.value)}
                  className="w-full p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-center font-bold bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 block mb-1">پایان شب‌کار:</label>
                <input
                  type="time"
                  value={newNightEnd}
                  onChange={(e) => setNewNightEnd(e.target.value)}
                  className="w-full p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-center font-bold bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsCreatingNew(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={handleSaveNewPattern}
                disabled={!newPatternName.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md transition disabled:opacity-50 cursor-pointer"
              >
                ذخیره الگو در کتابخانه
              </button>
            </div>
          </div>
        ) : (
          /* PATTERN SELECTOR & PREVIEW */
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
              {patterns.map((pat) => {
                const isSelected = selectedPatternId === pat.id;
                return (
                  <div
                    key={pat.id}
                    onClick={() => setSelectedPatternId(pat.id)}
                    className={`p-3 rounded-2xl border text-right cursor-pointer transition relative ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                        {pat.name}
                      </h4>
                      {pat.isBuiltIn ? (
                        <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded-md font-bold shrink-0">
                          استاندارد
                        </span>
                      ) : (
                        <button
                          onClick={(e) => handleDeleteCustomPattern(pat.id, e)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                          title="حذف الگوی سفارشی"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">
                      {pat.description || `چرخه نوبت‌کاری ${toPersianDigits(pat.cycleLength)} روزه`}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Selected Pattern Preview */}
            {selectedPattern && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-slate-800 dark:text-slate-200">
                    پیش‌نمایش چرخه «{selectedPattern.name}» ({toPersianDigits(selectedPattern.cycleLength)} روز):
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedPattern.sequence.map((kind, i) => {
                    const meta = getShiftKindMeta(kind);
                    return (
                      <span
                        key={i}
                        className="text-[11px] px-2 py-1 rounded-lg font-black shadow-2xs flex items-center gap-1 select-none"
                        style={{ backgroundColor: meta.bgColor, color: meta.textColor }}
                      >
                        <span>{toPersianDigits(i + 1)}.</span>
                        <span>{kind === 'DAY_12H' ? '☀️ روز' : kind === 'NIGHT_12H' ? '🌙 شب' : '🏖️ استراحت'}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ASSIGNMENT SECTION */}
            <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-3">
              <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>اختصاص این الگو به کارگاه یا گروه کاری:</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    کارگاه هدف:
                  </label>
                  <select
                    value={assignTargetWorkshopId}
                    onChange={(e) => setAssignTargetWorkshopId(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  >
                    {workshops.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        🏢 {ws.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    گروه کاری هدف:
                  </label>
                  <select
                    value={assignTargetGroupId}
                    onChange={(e) => setAssignTargetGroupId(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  >
                    <option value="all">⚡ تمام گروه‌ها (با چرخش و پوشش خودکار ۲۴ ساعته)</option>
                    {rosterConfig.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        📌 فقط {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {assignTargetGroupId !== 'all' && (
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    روز شروع در چرخه نوبت (Offset):
                  </label>
                  <select
                    value={assignStartOffset}
                    onChange={(e) => setAssignStartOffset(parseInt(e.target.value, 10) || 0)}
                    className="w-full sm:w-1/2 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-xs"
                  >
                    {Array.from({ length: selectedPattern?.cycleLength || 8 }).map((_, i) => (
                      <option key={i} value={i}>
                        شروع از روز {toPersianDigits(i + 1)} چرخه (
                        {selectedPattern?.sequence[i] === 'DAY_12H'
                          ? '☀️ روزکار'
                          : selectedPattern?.sequence[i] === 'NIGHT_12H'
                          ? '🌙 شب‌کار'
                          : '🏖️ استراحت'}
                        )
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleAssignPattern}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>اعمال و اختصاص الگو</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
