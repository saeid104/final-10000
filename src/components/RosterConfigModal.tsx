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
} from 'lucide-react';
import { GroupRosterConfig, ShiftGroup } from '../types';
import {
  PRESET_PATTERNS,
  DEFAULT_ROSTER_CONFIG,
} from '../utils/rosterCalculator';
import { MONTH_NAMES_FA, toPersianDigits } from '../utils/jalali';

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
  const [patternId, setPatternId] = useState<GroupRosterConfig['patternId']>(
    config.patternId
  );
  const [dayShiftStart, setDayShiftStart] = useState(config.dayShiftStart || '07:00');
  const [dayShiftEnd, setDayShiftEnd] = useState(config.dayShiftEnd || '19:00');
  const [nightShiftStart, setNightShiftStart] = useState(config.nightShiftStart || '19:00');
  const [nightShiftEnd, setNightShiftEnd] = useState(config.nightShiftEnd || '07:00');
  const [baseYear, setBaseYear] = useState(config.baseYear);
  const [baseMonth, setBaseMonth] = useState(config.baseMonth);
  const [baseDay, setBaseDay] = useState(config.baseDay);
  const [groups, setGroups] = useState<ShiftGroup[]>(config.groups);

  if (!isOpen) return null;

  const handlePatternChange = (newPatternId: GroupRosterConfig['patternId']) => {
    setPatternId(newPatternId);
    const preset = PRESET_PATTERNS[newPatternId];
    if (preset) {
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

  const handleResetToDefault = () => {
    setPatternId(DEFAULT_ROSTER_CONFIG.patternId);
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
    const preset = PRESET_PATTERNS[patternId] || PRESET_PATTERNS['2D_2N_4OFF'];
    onSave({
      patternId,
      patternSequence: preset.sequence,
      dayShiftStart,
      dayShiftEnd,
      nightShiftStart,
      nightShiftEnd,
      baseYear,
      baseMonth,
      baseDay,
      groups,
      overrides: config.overrides || {},
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 w-full max-w-3xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-400 flex items-center justify-center">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                پیکربندی پیشرفته شیفت‌های گروهی
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                شخصی‌سازی نامحدود تعداد گروه‌ها، نام‌ها، اعضا و ساعات شروع و پایان هر شیفت
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. Cycle Pattern Selection */}
          <div className="space-y-2 p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span>الگوی چرخه شیفت گروهی:</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(PRESET_PATTERNS).map(([key, val]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePatternChange(key as any)}
                  className={`p-2.5 rounded-xl border text-right transition ${
                    patternId === key
                      ? 'bg-blue-900 text-white border-blue-900 shadow-sm ring-2 ring-blue-500/30'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <p className="font-bold text-xs">{val.name}</p>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      patternId === key ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    {val.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Shift Hours (Day & Night) */}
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

          {/* 3. Base Reference Date */}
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

          {/* 4. Dynamic Group & Member Management */}
          <div className="space-y-3">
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
                      <div className="flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/60 p-1.5 rounded-xl border border-blue-200 dark:border-blue-800/80">
                        <span className="text-[11px] text-blue-900 dark:text-sky-300 font-bold whitespace-nowrap">
                          روز شروع شیفت در چرخه:
                        </span>
                        <select
                          value={((group.patternOffset || 0) % (PRESET_PATTERNS[patternId]?.cycleLength || 8))}
                          onChange={(e) =>
                            handleGroupOffsetChange(group.id, Number(e.target.value) || 0)
                          }
                          className="px-2 py-1 bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 rounded-lg text-xs font-bold text-blue-900 dark:text-sky-300 cursor-pointer"
                        >
                          {Array.from(
                            { length: PRESET_PATTERNS[patternId]?.cycleLength || 8 },
                            (_, i) => (
                              <option key={i} value={i}>
                                روز {toPersianDigits(i + 1)} چرخه ({
                                  PRESET_PATTERNS[patternId]?.sequence[i] === 'DAY_12H'
                                    ? 'روزکار'
                                    : PRESET_PATTERNS[patternId]?.sequence[i] === 'NIGHT_12H'
                                    ? 'شب‌کار'
                                    : 'استراحت/آف'
                                })
                              </option>
                            )
                          )}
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

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3 py-1.5 text-xs text-slate-500 hover:text-rose-600 transition flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازنشانی به حالت پیش‌فرض کارخانه</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-black rounded-xl shadow-md transition"
              >
                ذخیره و اعمال در تقویم گروهی
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
