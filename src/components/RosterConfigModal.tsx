import React, { useState } from 'react';
import {
  X,
  Settings2,
  Users,
  Clock,
  Calendar,
  Layers,
  RotateCcw,
  Plus,
  Trash2,
  Check,
  Sparkles,
  HelpCircle,
  ShieldCheck,
  Sun,
  Moon,
  Coffee,
} from 'lucide-react';
import { GroupRosterConfig, ShiftGroup, GroupShiftKind } from '../types';
import {
  PRESET_PATTERNS,
  DEFAULT_ROSTER_CONFIG,
} from '../utils/rosterCalculator';
import { MONTH_NAMES_FA, toPersianDigits } from '../utils/jalali';
import { useModalBackButton } from '../utils/backButtonManager';

interface RosterConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: GroupRosterConfig;
  onSave: (newConfig: GroupRosterConfig) => void;
}

const DEFAULT_GROUP_COLORS = [
  '#0284c7', // Sky Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Purple
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#ef4444', // Red
  '#6366f1', // Indigo
];

export const RosterConfigModal: React.FC<RosterConfigModalProps> = ({
  isOpen,
  onClose,
  config,
  onSave,
}) => {
  useModalBackButton(isOpen, onClose);

  const [patternId, setPatternId] = useState<string>(config.patternId || '2D_2N_4OFF');
  const [customSequence, setCustomSequence] = useState<GroupShiftKind[]>(
    config.patternSequence || PRESET_PATTERNS['2D_2N_4OFF'].sequence
  );
  const [dayShiftStart, setDayShiftStart] = useState(config.dayShiftStart || '07:00');
  const [dayShiftEnd, setDayShiftEnd] = useState(config.dayShiftEnd || '19:00');
  const [nightShiftStart, setNightShiftStart] = useState(config.nightShiftStart || '19:00');
  const [nightShiftEnd, setNightShiftEnd] = useState(config.nightShiftEnd || '07:00');
  const [baseYear, setBaseYear] = useState(config.baseYear || 1404);
  const [baseMonth, setBaseMonth] = useState(config.baseMonth || 1);
  const [baseDay, setBaseDay] = useState(config.baseDay || 1);
  const [groups, setGroups] = useState<ShiftGroup[]>(config.groups);
  const [activeTab, setActiveTab] = useState<'pattern' | 'hours_date' | 'groups'>('pattern');

  if (!isOpen) return null;

  const handlePatternChange = (newPatternId: string) => {
    setPatternId(newPatternId);
    const preset = PRESET_PATTERNS[newPatternId];
    if (preset) {
      setCustomSequence(preset.sequence);
      // update default offsets for groups
      setGroups((prev) =>
        prev.map((g, idx) => ({
          ...g,
          patternOffset: preset.defaultOffsets[idx] ?? ((idx * 2) % preset.sequence.length),
        }))
      );
    }
  };

  const handleAddGroup = () => {
    const nextIdx = groups.length + 1;
    const newGroup: ShiftGroup = {
      id: `group-${Date.now()}`,
      name: `گروه ${nextIdx}`,
      color: DEFAULT_GROUP_COLORS[(nextIdx - 1) % DEFAULT_GROUP_COLORS.length],
      members: [`همکار ۱`, `همکار ۲`],
      patternOffset: (nextIdx - 1) * 2,
    };
    setGroups([...groups, newGroup]);
  };

  const handleRemoveGroup = (groupId: string) => {
    if (groups.length <= 1) {
      alert('حداقل باید یک گروه وجود داشته باشد.');
      return;
    }
    setGroups(groups.filter((g) => g.id !== groupId));
  };

  const handleMemberChange = (
    groupId: string,
    memberIdx: number,
    val: string
  ) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const newMembers = [...g.members];
        newMembers[memberIdx] = val;
        return { ...g, members: newMembers };
      })
    );
  };

  const handleAddMember = (groupId: string) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        return { ...g, members: [...g.members, `همکار ${g.members.length + 1}`] };
      })
    );
  };

  const handleRemoveMember = (groupId: string, memberIdx: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        if (g.members.length <= 1) return g;
        const newMembers = g.members.filter((_, idx) => idx !== memberIdx);
        return { ...g, members: newMembers };
      })
    );
  };

  const handleGroupNameChange = (groupId: string, val: string) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, name: val } : g))
    );
  };

  const handleGroupColorChange = (groupId: string, color: string) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, color } : g))
    );
  };

  const handleGroupOffsetChange = (groupId: string, offset: number) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, patternOffset: offset } : g))
    );
  };

  const handleGroupPatternChange = (groupId: string, pId: string) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        if (pId === 'inherit') {
          return { ...g, patternId: undefined, customSequence: undefined };
        }
        const preset = PRESET_PATTERNS[pId];
        return {
          ...g,
          patternId: pId,
          customSequence: preset ? preset.sequence : undefined,
        };
      })
    );
  };

  const handleAddStepToCustomSequence = (kind: GroupShiftKind) => {
    setCustomSequence([...customSequence, kind]);
    setPatternId('CUSTOM');
  };

  const handleRemoveStepFromCustomSequence = (idx: number) => {
    if (customSequence.length <= 1) return;
    setCustomSequence(customSequence.filter((_, i) => i !== idx));
    setPatternId('CUSTOM');
  };

  const handleResetToDefault = () => {
    setPatternId(DEFAULT_ROSTER_CONFIG.patternId);
    setCustomSequence(DEFAULT_ROSTER_CONFIG.patternSequence);
    setDayShiftStart(DEFAULT_ROSTER_CONFIG.dayShiftStart);
    setDayShiftEnd(DEFAULT_ROSTER_CONFIG.dayShiftEnd);
    setNightShiftStart(DEFAULT_ROSTER_CONFIG.nightShiftStart);
    setNightShiftEnd(DEFAULT_ROSTER_CONFIG.nightShiftEnd);
    setBaseYear(DEFAULT_ROSTER_CONFIG.baseYear);
    setBaseMonth(DEFAULT_ROSTER_CONFIG.baseMonth);
    setBaseDay(DEFAULT_ROSTER_CONFIG.baseDay);
    setGroups(DEFAULT_ROSTER_CONFIG.groups);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSequence =
      patternId === 'CUSTOM'
        ? customSequence
        : PRESET_PATTERNS[patternId]?.sequence || customSequence;

    onSave({
      patternId,
      patternSequence: finalSequence,
      dayShiftStart,
      dayShiftEnd,
      nightShiftStart,
      nightShiftEnd,
      baseYear,
      baseMonth,
      baseDay,
      groups,
      overrides: config.overrides || {},
      detailedOverrides: config.detailedOverrides || {},
    });
    onClose();
  };

  const currentPreset = PRESET_PATTERNS[patternId];
  const activeCycleLength = currentPreset?.cycleLength || customSequence.length || 8;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 w-full max-w-3xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto text-right">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-400 flex items-center justify-center">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                پیکربندی و تنظیم الگوی شیفت‌های گروهی و کارگاهی
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                امکان تعیین الگوی کلی یا الگوی مجزا برای هر گروه، ساعات نوبت‌ها و پرسنل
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

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('pattern')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pattern'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>۱. انتخاب و طراحی الگوی شیفت</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('groups')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'groups'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>۲. گروه‌ها و الگوهای اختصاصی ({toPersianDigits(groups.length)})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('hours_date')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'hours_date'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>۳. ساعات شیفت و تاریخ مبدأ</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* TAB 1: PATTERN SELECTION & CUSTOM BUILDER */}
          {activeTab === 'pattern' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                  <span>الگوهای آماده نوبت‌کاری استاندارد (صنعتی، بیمارستانی، امدادی و اداری):</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(PRESET_PATTERNS).map(([key, val]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handlePatternChange(key)}
                      className={`p-3 rounded-xl border text-right transition cursor-pointer ${
                        patternId === key
                          ? 'bg-blue-900 text-white border-blue-900 shadow-sm ring-2 ring-blue-500/30'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-xs">{val.name}</p>
                        {patternId === key && <Check className="w-4 h-4 text-sky-300 shrink-0" />}
                      </div>
                      <p
                        className={`text-[10px] mt-1 ${
                          patternId === key ? 'text-white/80' : 'text-slate-400'
                        }`}
                      >
                        {val.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Cycle Sequence Visualizer & Editor */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>توالی روزهای چرخه انتخابی (طول چرخه: {toPersianDigits(customSequence.length)} روز):</span>
                  </label>

                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400">افزودن روز:</span>
                    <button
                      type="button"
                      onClick={() => handleAddStepToCustomSequence('DAY_12H')}
                      className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 text-[10px] font-bold hover:bg-amber-200 cursor-pointer"
                    >
                      + روزکار
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddStepToCustomSequence('NIGHT_12H')}
                      className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-900 dark:text-indigo-300 text-[10px] font-bold hover:bg-indigo-200 cursor-pointer"
                    >
                      + شب‌کار
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddStepToCustomSequence('OFF')}
                      className="px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-300 text-[10px] font-bold hover:bg-slate-300 cursor-pointer"
                    >
                      + استراحت
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                  {customSequence.map((step, sIdx) => {
                    const isDay = step === 'DAY_12H';
                    const isNight = step === 'NIGHT_12H';
                    return (
                      <div
                        key={sIdx}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold ${
                          isDay
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300'
                            : isNight
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200'
                        }`}
                      >
                        {isDay ? (
                          <Sun className="w-3 h-3 text-amber-500" />
                        ) : isNight ? (
                          <Moon className="w-3 h-3 text-indigo-500" />
                        ) : (
                          <Coffee className="w-3 h-3 text-slate-400" />
                        )}
                        <span>
                          روز {toPersianDigits(sIdx + 1)}: {isDay ? 'روز' : isNight ? 'شب' : 'استراحت'}
                        </span>
                        {customSequence.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveStepFromCustomSequence(sIdx)}
                            className="text-slate-400 hover:text-rose-500 mr-1 p-0.5"
                            title="حذف این روز از چرخه"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GROUPS & INDIVIDUAL PATTERNS */}
          {activeTab === 'groups' && (
            <div className="space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                  <span>گروه‌ها و اسامی پرسنل (تعداد گروه‌ها: {toPersianDigits(groups.length)}):</span>
                </label>

                <button
                  type="button"
                  onClick={handleAddGroup}
                  className="px-3 py-1 bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-300 rounded-xl text-xs font-bold hover:bg-blue-100 transition flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ افزودن گروه جدید</span>
                </button>
              </div>

              <div className="space-y-3">
                {groups.map((group, gIdx) => (
                  <div
                    key={group.id}
                    className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                        <input
                          type="color"
                          value={group.color}
                          onChange={(e) => handleGroupColorChange(group.id, e.target.value)}
                          className="w-7 h-7 rounded-lg cursor-pointer border border-slate-300 dark:border-slate-600 p-0.5 bg-transparent"
                          title="انتخاب رنگ گروه"
                        />
                        <input
                          type="text"
                          value={group.name}
                          onChange={(e) => handleGroupNameChange(group.id, e.target.value)}
                          placeholder={`نام گروه ${gIdx + 1}`}
                          className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-black flex-1"
                        />
                      </div>

                      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                        {/* Separate Pattern Selector per Group */}
                        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-300 dark:border-slate-700">
                          <span className="text-[11px] text-slate-600 dark:text-slate-400 font-bold whitespace-nowrap">
                            الگوی شیفت این گروه:
                          </span>
                          <select
                            value={group.patternId || 'inherit'}
                            onChange={(e) => handleGroupPatternChange(group.id, e.target.value)}
                            className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            <option value="inherit">پیروی از الگوی کلی چرخه ({PRESET_PATTERNS[patternId]?.name || 'پیش‌فرض'})</option>
                            {Object.entries(PRESET_PATTERNS).map(([k, v]) => (
                              <option key={k} value={k}>
                                الگوی مجزا: {v.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Starting offset in cycle */}
                        <div className="flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/60 p-1.5 rounded-xl border border-blue-200 dark:border-blue-800/80">
                          <span className="text-[11px] text-blue-900 dark:text-sky-300 font-bold whitespace-nowrap">
                            روز شروع شیفت در چرخه:
                          </span>
                          <select
                            value={((group.patternOffset || 0) % activeCycleLength)}
                            onChange={(e) =>
                              handleGroupOffsetChange(group.id, Number(e.target.value) || 0)
                            }
                            className="px-2 py-1 bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 rounded-lg text-xs font-bold text-blue-900 dark:text-sky-300 cursor-pointer"
                          >
                            {Array.from({ length: activeCycleLength }, (_, i) => (
                              <option key={i} value={i}>
                                روز {toPersianDigits(i + 1)} چرخه
                              </option>
                            ))}
                          </select>
                        </div>

                        {groups.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveGroup(group.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                            title="حذف این گروه"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Members of this group */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>اعضای این گروه:</span>
                        <button
                          type="button"
                          onClick={() => handleAddMember(group.id)}
                          className="text-blue-600 dark:text-sky-400 hover:underline font-bold text-[10px] flex items-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>افزودن عضو جدید به {group.name}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {group.members.map((member, mIdx) => (
                          <div key={mIdx} className="flex items-center gap-1">
                            <input
                              type="text"
                              value={member}
                              onChange={(e) =>
                                handleMemberChange(group.id, mIdx, e.target.value)
                              }
                              placeholder={`نام پرسنل ${mIdx + 1}`}
                              className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                            />
                            {group.members.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(group.id, mIdx)}
                                className="text-slate-400 hover:text-rose-500 p-1"
                                title="حذف این پرسنل"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: SHIFT HOURS & BASE REFERENCE DATE */}
          {activeTab === 'hours_date' && (
            <div className="space-y-3 animate-in fade-in">
              {/* Shift Hours */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                  <span>ساعات شروع و پایان نوبت‌های کاری:</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 block mb-1.5">
                      ☀️ ساعات شیفت روزکار:
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <span className="text-[10px] text-slate-400 block">شروع:</span>
                        <input
                          type="time"
                          value={dayShiftStart}
                          onChange={(e) => setDayShiftStart(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-xs"
                        />
                      </div>
                      <div className="flex-1">
                        <span className="text-[10px] text-slate-400 block">پایان:</span>
                        <input
                          type="time"
                          value={dayShiftEnd}
                          onChange={(e) => setDayShiftEnd(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 block mb-1.5">
                      🌙 ساعات شیفت شب‌کار:
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <span className="text-[10px] text-slate-400 block">شروع:</span>
                        <input
                          type="time"
                          value={nightShiftStart}
                          onChange={(e) => setNightShiftStart(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-xs"
                        />
                      </div>
                      <div className="flex-1">
                        <span className="text-[10px] text-slate-400 block">پایان:</span>
                        <input
                          type="time"
                          value={nightShiftEnd}
                          onChange={(e) => setNightShiftEnd(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Base Date */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                  <span>تاریخ مبدأ چرخه شیفت‌ها:</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-400 block mb-0.5">روز مبدأ:</span>
                    <select
                      value={baseDay}
                      onChange={(e) => setBaseDay(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                    >
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          {toPersianDigits(d)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 block mb-0.5">ماه مبدأ:</span>
                    <select
                      value={baseMonth}
                      onChange={(e) => setBaseMonth(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                    >
                      {MONTH_NAMES_FA.map((m, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 block mb-0.5">سال مبدأ:</span>
                    <select
                      value={baseYear}
                      onChange={(e) => setBaseYear(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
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
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3 py-1.5 text-xs text-slate-500 hover:text-rose-600 transition flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازنشانی به پیش‌فرض</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-black rounded-xl shadow-md transition cursor-pointer"
              >
                ذخیره و اعمال الگوی شیفت
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

