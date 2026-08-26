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

export const RosterConfigModal: React.FC<RosterConfigModalProps> = ({
  isOpen,
  onClose,
  config,
  onSave,
}) => {
  const [patternId, setPatternId] = useState<GroupRosterConfig['patternId']>(
    config.patternId
  );
  const [dayShiftStart, setDayShiftStart] = useState(config.dayShiftStart);
  const [dayShiftEnd, setDayShiftEnd] = useState(config.dayShiftEnd);
  const [nightShiftStart, setNightShiftStart] = useState(config.nightShiftStart);
  const [nightShiftEnd, setNightShiftEnd] = useState(config.nightShiftEnd);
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
          patternOffset: preset.defaultOffsets[idx] ?? g.patternOffset,
        }))
      );
    }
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden my-4 text-right animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-900 text-white flex items-center justify-center">
              <Settings2 className="w-4 h-4 text-sky-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                پیکربندی چرخه نوبت‌کاری و گروه‌ها
              </h3>
              <p className="text-[11px] text-slate-400">
                تنظیم الگوی ۱۲ ساعته، ساعات شروع/پایان و اسامی پرسنل ۴ گروه
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {/* Pattern Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                <span>الگوی چرخش نوبت‌کاری (Pattern)</span>
              </label>
              <span className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold">
                استاندارد صنایع و مراکز درمانی
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.values(PRESET_PATTERNS).map((preset) => (
                <button
                  type="button"
                  key={preset.id}
                  onClick={() => handlePatternChange(preset.id)}
                  className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between ${
                    patternId === preset.id
                      ? 'border-blue-900 dark:border-sky-500 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-sky-200 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs">{preset.name}</span>
                    {patternId === preset.id && (
                      <span className="w-4 h-4 rounded-full bg-blue-900 text-white flex items-center justify-center text-[10px]">
                        ✓
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Shift Times */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span>ساعات شیفت ۱۲ ساعته (روز و شب)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Day Shift */}
              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-amber-800 dark:text-amber-300 block">
                  ☀️ ساعت شیفت روزکار (۱۲ ساعته)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-0.5">از ساعت:</span>
                    <input
                      type="time"
                      value={dayShiftStart}
                      onChange={(e) => setDayShiftStart(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-0.5">تا ساعت:</span>
                    <input
                      type="time"
                      value={dayShiftEnd}
                      onChange={(e) => setDayShiftEnd(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Night Shift */}
              <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300 block">
                  🌙 ساعت شیفت شب‌کار (۱۲ ساعته)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-0.5">از ساعت:</span>
                    <input
                      type="time"
                      value={nightShiftStart}
                      onChange={(e) => setNightShiftStart(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-0.5">تا ساعت:</span>
                    <input
                      type="time"
                      value={nightShiftEnd}
                      onChange={(e) => setNightShiftEnd(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Reference Base Date */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <span>مبدأ تقویم و آغاز چرخش شیفت‌ها</span>
            </label>
            <p className="text-[11px] text-slate-400">
              تاریخی که در آن چرخه نوبت‌کاری برای گروه الف از روز اول الگو شروع می‌شود:
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <select
                  value={baseDay}
                  onChange={(e) => setBaseDay(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
                >
                  {Array.from({ length: 31 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      روز {toPersianDigits(i + 1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={baseMonth}
                  onChange={(e) => setBaseMonth(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
                >
                  {MONTH_NAMES_FA.map((m, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={baseYear}
                  onChange={(e) => setBaseYear(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
                >
                  {[1403, 1404, 1405, 1406].map((y) => (
                    <option key={y} value={y}>
                      سال {toPersianDigits(y)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Groups & 3 Members Each */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                <span>۴ گروه و اعضای هر شیفت (۳ نفر یا بیشتر)</span>
              </label>
              <span className="text-[11px] text-slate-400">
                ویرایش نام و پرسنل هر گروه
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="p-3.5 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: group.color }}
                      />
                      <input
                        type="text"
                        value={group.name}
                        onChange={(e) =>
                          handleGroupNameChange(group.id, e.target.value)
                        }
                        className="font-bold text-xs text-slate-900 dark:text-white bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-900 focus:outline-none px-1"
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-400">آفست:</span>
                      <select
                        value={group.patternOffset}
                        onChange={(e) =>
                          handleGroupOffsetChange(
                            group.id,
                            Number(e.target.value)
                          )
                        }
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-0.5 text-[10px]"
                        title="آفست شروع چرخه"
                      >
                        {[0, 1, 2, 3, 4, 5, 6, 7].map((num) => (
                          <option key={num} value={num}>
                            {toPersianDigits(num)} روز
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Member inputs */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-semibold text-slate-500 block">
                      اعضای گروه ({toPersianDigits(group.members.length)} نفر):
                    </span>
                    {group.members.map((member, mIdx) => (
                      <div key={mIdx} className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 w-3">
                          {toPersianDigits(mIdx + 1)}.
                        </span>
                        <input
                          type="text"
                          value={member}
                          onChange={(e) =>
                            handleMemberChange(group.id, mIdx, e.target.value)
                          }
                          placeholder={`نام همکار ${mIdx + 1}`}
                          className="flex-1 px-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
                        />
                        {group.members.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(group.id, mIdx)}
                            className="p-1 text-slate-400 hover:text-rose-500 rounded-md transition-colors"
                            title="حذف عضو"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleAddMember(group.id)}
                      className="inline-flex items-center gap-1 text-[11px] text-sky-600 dark:text-sky-400 font-semibold hover:underline pt-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>افزودن عضو جدید به {group.name}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازنشانی به پیش‌فرض ۴ گروهی</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl shadow-md transition-all"
              >
                ذخیره و اعمال در جدول
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
