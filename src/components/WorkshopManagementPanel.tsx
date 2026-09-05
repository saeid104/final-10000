import React, { useState } from 'react';
import {
  Building2,
  Users,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Palette,
  Briefcase,
  Layers,
  Sparkles,
  Phone,
  UserCheck,
  ChevronDown,
  Info,
  Sliders,
} from 'lucide-react';
import {
  Workshop,
  WorkshopStaffMember,
  ShiftGroup,
  GroupRosterConfig,
  GroupShiftKind,
} from '../types';
import { toPersianDigits } from '../utils/jalali';

interface WorkshopManagementPanelProps {
  workshops: Workshop[];
  staffList: WorkshopStaffMember[];
  rosterConfig: GroupRosterConfig;
  onSaveWorkshop: (workshop: Workshop) => void;
  onDeleteWorkshop: (workshopId: string) => void;
  onSaveStaff: (staff: WorkshopStaffMember) => void;
  onDeleteStaff: (staffId: string) => void;
  onUpdateRosterConfig: (config: GroupRosterConfig) => void;
}

// Predefined Shift Patterns for quick selection
const PRESET_PATTERNS = [
  {
    id: '2D_2N_4OFF',
    name: '۲ روزکار، ۲ شب‌کار، ۴ استراحت (۱۲ ساعته)',
    desc: 'استاندارد صنایع نفت، گاز، پتروشیمی و فولاد (چرخه ۸ روزه)',
    sequence: ['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF'] as GroupShiftKind[],
  },
  {
    id: '1D_1N_2OFF',
    name: '۱ روزکار، ۱ شب‌کار، ۲ استراحت (۱۲ ساعته)',
    desc: 'چرخه فشرده ۴ روزه مناسب کارگاه‌های ۴ شیفته',
    sequence: ['DAY_12H', 'NIGHT_12H', 'OFF', 'OFF'] as GroupShiftKind[],
  },
  {
    id: '24_48',
    name: '۲۴ ساعت کار، ۴۸ ساعت استراحت',
    desc: 'ویژه حراست، آتش‌نشانی، تاسیسات و اورژانس',
    sequence: ['DAY_12H', 'OFF', 'OFF'] as GroupShiftKind[],
  },
  {
    id: '12_24_12_48',
    name: '۱۲ روز، ۲۴ استراحت، ۱۲ شب، ۴۸ استراحت',
    desc: 'الگوی چرخشی بیمارستانی و کنترل کیفیت',
    sequence: ['DAY_12H', 'OFF', 'NIGHT_12H', 'OFF', 'OFF'] as GroupShiftKind[],
  },
  {
    id: '14D_14OFF',
    name: 'اقماری ۱۴ روز کار، ۱۴ روز استراحت',
    desc: 'مناطق عملیاتی عسلویه و پروژه‌های اقماری',
    sequence: [
      ...Array(14).fill('DAY_12H'),
      ...Array(14).fill('OFF'),
    ] as GroupShiftKind[],
  },
  {
    id: '7D_7OFF',
    name: 'اقماری ۷ روز کار، ۷ روز استراحت',
    desc: 'پروژه‌های اقماری هفتگی',
    sequence: [
      ...Array(7).fill('DAY_12H'),
      ...Array(7).fill('OFF'),
    ] as GroupShiftKind[],
  },
  {
    id: 'DAY_ONLY',
    name: 'روزکار عادی / اداری',
    desc: 'شنبه تا چهارشنبه روزکار، پنج‌شنبه و جمعه استراحت',
    sequence: ['DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H', 'DAY_12H', 'OFF', 'OFF'] as GroupShiftKind[],
  },
];

export const WorkshopManagementPanel: React.FC<WorkshopManagementPanelProps> = ({
  workshops,
  staffList,
  rosterConfig,
  onSaveWorkshop,
  onDeleteWorkshop,
  onSaveStaff,
  onDeleteStaff,
  onUpdateRosterConfig,
}) => {
  // Selected Workshop State
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>(
    workshops[0]?.id || ''
  );
  const selectedWorkshop = workshops.find((w) => w.id === selectedWorkshopId) || workshops[0];

  // Workshop Form State
  const [isWorkshopModalOpen, setIsWorkshopModalOpen] = useState(false);
  const [editingWorkshop, setEditingWorkshop] = useState<Workshop | null>(null);
  const [wsName, setWsName] = useState('');
  const [wsManager, setWsManager] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [wsColor, setWsColor] = useState('#2563eb');

  // Staff Form State
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<WorkshopStaffMember | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffGroupId, setStaffGroupId] = useState('group-a');

  // Group Pattern Modal State
  const [isPatternModalOpen, setIsPatternModalOpen] = useState(false);
  const [targetGroupForPattern, setTargetGroupForPattern] = useState<ShiftGroup | null>(null);

  // Group Edit State
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editGroupName, setEditGroupName] = useState('');

  // 1. Open Workshop Modal
  const handleOpenWorkshopModal = (ws?: Workshop) => {
    if (ws) {
      setEditingWorkshop(ws);
      setWsName(ws.name);
      setWsManager(ws.managerName || '');
      setWsDesc(ws.description || '');
      setWsColor(ws.color || '#2563eb');
    } else {
      setEditingWorkshop(null);
      setWsName('');
      setWsManager('');
      setWsDesc('');
      setWsColor('#2563eb');
    }
    setIsWorkshopModalOpen(true);
  };

  // Save Workshop
  const handleSaveWorkshopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;

    const newWs: Workshop = {
      id: editingWorkshop ? editingWorkshop.id : `ws-${Date.now()}`,
      name: wsName.trim(),
      managerName: wsManager.trim() || undefined,
      description: wsDesc.trim() || undefined,
      color: wsColor,
      defaultPatternId: editingWorkshop?.defaultPatternId || '2D_2N_4OFF',
    };

    onSaveWorkshop(newWs);
    setSelectedWorkshopId(newWs.id);
    setIsWorkshopModalOpen(false);
  };

  // Delete Workshop
  const handleDeleteWorkshopClick = (wsId: string) => {
    if (workshops.length <= 1) {
      alert('حداقل یک کارگاه باید در سیستم وجود داشته باشد.');
      return;
    }
    if (confirm('آیا از حذف این کارگاه و پرسنل منتسب به آن مطمئن هستید؟')) {
      onDeleteWorkshop(wsId);
      const remaining = workshops.filter((w) => w.id !== wsId);
      if (remaining.length > 0) setSelectedWorkshopId(remaining[0].id);
    }
  };

  // 2. Open Staff Modal
  const handleOpenStaffModal = (staff?: WorkshopStaffMember) => {
    if (staff) {
      setEditingStaff(staff);
      setStaffName(staff.name);
      setStaffRole(staff.role);
      setStaffPhone(staff.phone || '');
      setStaffGroupId(staff.groupId);
    } else {
      setEditingStaff(null);
      setStaffName('');
      setStaffRole('اپراتور');
      setStaffPhone('');
      setStaffGroupId(rosterConfig.groups[0]?.id || 'group-a');
    }
    setIsStaffModalOpen(true);
  };

  // Save Staff
  const handleSaveStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !selectedWorkshop) return;

    const newStaff: WorkshopStaffMember = {
      id: editingStaff ? editingStaff.id : `st-${Date.now()}`,
      workshopId: selectedWorkshop.id,
      name: staffName.trim(),
      role: staffRole.trim() || 'پرسنل',
      groupId: staffGroupId,
      phone: staffPhone.trim() || undefined,
    };

    onSaveStaff(newStaff);
    setIsStaffModalOpen(false);
  };

  // Delete Staff
  const handleDeleteStaffClick = (stId: string) => {
    if (confirm('آیا از حذف این پرسنل از لیست کارگاه اطمینان دارید؟')) {
      onDeleteStaff(stId);
    }
  };

  // 3. Assign Pattern to Group
  const handleAssignPattern = (pattern: (typeof PRESET_PATTERNS)[0]) => {
    if (!targetGroupForPattern) return;

    const updatedGroups = rosterConfig.groups.map((g) => {
      if (g.id === targetGroupForPattern.id) {
        return {
          ...g,
          patternId: pattern.id,
          customSequence: pattern.sequence,
        };
      }
      return g;
    });

    onUpdateRosterConfig({
      ...rosterConfig,
      groups: updatedGroups,
    });

    setIsPatternModalOpen(false);
  };

  // Update Group Offset
  const handleUpdateOffset = (groupId: string, offset: number) => {
    const updatedGroups = rosterConfig.groups.map((g) => {
      if (g.id === groupId) {
        return { ...g, startOffsetDays: offset };
      }
      return g;
    });
    onUpdateRosterConfig({ ...rosterConfig, groups: updatedGroups });
  };

  // Quick staff count in selected workshop
  const workshopStaff = staffList.filter((s) => s.workshopId === selectedWorkshop?.id);

  return (
    <div className="space-y-6 text-right">
      {/* ========================================================================= */}
      {/* SECTION 1: WORKSHOPS LIST & SELECTION                                    */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                ۱. کارگاه‌ها و ایستگاه‌های عملیاتی
              </h3>
              <p className="text-xs text-slate-500">
                کارگاه مورد نظر را انتخاب کنید یا کارگاه جدید تعریف نمایید
              </p>
            </div>
          </div>

          <button
            onClick={() => handleOpenWorkshopModal()}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>+ کارگاه جدید</span>
          </button>
        </div>

        {/* Workshop Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {workshops.map((ws) => {
            const isSelected = ws.id === selectedWorkshop?.id;
            const staffCount = staffList.filter((s) => s.workshopId === ws.id).length;

            return (
              <div
                key={ws.id}
                onClick={() => setSelectedWorkshopId(ws.id)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative ${
                  isSelected
                    ? 'bg-blue-50/60 dark:bg-blue-950/40 border-blue-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-850/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: ws.color || '#2563eb' }}
                    />
                    <h4 className="text-xs font-black text-slate-900 dark:text-white truncate max-w-[150px]">
                      {ws.name}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenWorkshopModal(ws);
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                      title="ویرایش کارگاه"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteWorkshopClick(ws.id);
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                      title="حذف کارگاه"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 text-[11px] text-slate-500 space-y-0.5">
                  <div>سرپرست: {ws.managerName || 'نامشخص'}</div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300 pt-1">
                    <span>پرسنل: {toPersianDigits(staffCount)} نفر</span>
                    {isSelected && (
                      <span className="text-blue-600 text-[10px] bg-blue-100 dark:bg-blue-900 px-1.5 py-0.5 rounded-md">
                        انتخاب شده
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: WORK GROUPS & SHIFT PATTERNS ASSIGNMENT                       */}
      {/* ========================================================================= */}
      {selectedWorkshop && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                <Layers className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  ۲. گروه‌های کاری و الگوی شیفت نوبت‌کاری
                </h3>
                <p className="text-xs text-slate-500">
                  اختصاص الگوی کاری (۱۲ ساعته، ۲۴-۴۸، اقماری و...) به هر گروه در {selectedWorkshop.name}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {rosterConfig.groups.map((group, idx) => {
              const matchedPreset = PRESET_PATTERNS.find((p) => p.id === group.patternId) || PRESET_PATTERNS[0];
              const groupStaffCount = staffList.filter(
                (s) => s.workshopId === selectedWorkshop.id && s.groupId === group.id
              ).length;

              return (
                <div
                  key={group.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: group.color || '#3b82f6' }}
                      />
                      <span className="text-xs font-black text-slate-900 dark:text-white">
                        گروه {group.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-bold">
                      {toPersianDigits(groupStaffCount)} نفر
                    </span>
                  </div>

                  {/* Shift Pattern Card */}
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-purple-100 dark:border-purple-900/50 space-y-1">
                    <div className="text-[11px] text-slate-400 font-bold">الگوی شیفت اختصاصی:</div>
                    <div className="text-xs font-black text-purple-700 dark:text-purple-300 truncate">
                      {matchedPreset.name}
                    </div>
                    <button
                      onClick={() => {
                        setTargetGroupForPattern(group);
                        setIsPatternModalOpen(true);
                      }}
                      className="mt-1.5 w-full py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 text-purple-700 dark:text-purple-300 text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>تغییر الگوی شیفت گروه</span>
                    </button>
                  </div>

                  {/* Shift Phase Offset */}
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60 dark:border-slate-750">
                    <span className="text-[11px] text-slate-500">تغییر فاز (آفست):</span>
                    <select
                      value={group.startOffsetDays || 0}
                      onChange={(e) => handleUpdateOffset(group.id, Number(e.target.value))}
                      className="p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold"
                    >
                      {Array.from({ length: 8 }).map((_, i) => (
                        <option key={i} value={i}>
                          +{toPersianDigits(i)} روز
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: STAFF MEMBERS MANAGEMENT                                     */}
      {/* ========================================================================= */}
      {selectedWorkshop && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                <Users className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  ۳. اعضای گروه و پرسنل ({selectedWorkshop.name})
                </h3>
                <p className="text-xs text-slate-500">
                  لیست پرسنل، سمت‌ها و انتساب به گروه‌های کاری نوبت‌کاری
                </p>
              </div>
            </div>

            <button
              onClick={() => handleOpenStaffModal()}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ افزودن پرسنل</span>
            </button>
          </div>

          {/* Staff Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-300">
                  <th className="p-3">نام و نام خانوادگی</th>
                  <th className="p-3">سمت سازمانی</th>
                  <th className="p-3">گروه نوبت‌کاری</th>
                  <th className="p-3">شماره تماس / پرسنلی</th>
                  <th className="p-3 text-center w-24">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {workshopStaff.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-400">
                      هنوز پرسنلی در این کارگاه ثبت نشده است. با زدن دکمه «+ افزودن پرسنل» اعضا را اضافه کنید.
                    </td>
                  </tr>
                ) : (
                  workshopStaff.map((staff) => {
                    const grp = rosterConfig.groups.find((g) => g.id === staff.groupId);
                    return (
                      <tr
                        key={staff.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-850/50 transition"
                      >
                        <td className="p-3 font-black text-slate-900 dark:text-white">
                          {staff.name}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-400">
                          {staff.role}
                        </td>
                        <td className="p-3">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold text-white shadow-2xs"
                            style={{ backgroundColor: grp?.color || '#3b82f6' }}
                          >
                            گروه {grp?.name || 'سازمانی'}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500 font-mono">
                          {staff.phone || '-'}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleOpenStaffModal(staff)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="ویرایش پرسنل"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteStaffClick(staff.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="حذف پرسنل"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / EDIT WORKSHOP                                             */}
      {/* ========================================================================= */}
      {isWorkshopModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveWorkshopSubmit}
            className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingWorkshop ? 'ویرایش اطلاعات کارگاه' : 'تعریف کارگاه جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setIsWorkshopModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام کارگاه یا ایستگاه: *
                </label>
                <input
                  type="text"
                  required
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  placeholder="مثلاً: واحد تعمیرات مکانیک یا خط ۲ تولید"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام سرپرست یا مدیر کارگاه:
                </label>
                <input
                  type="text"
                  value={wsManager}
                  onChange={(e) => setWsManager(e.target.value)}
                  placeholder="مثلاً: مهندس رضایی"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  توضیحات کوتاه:
                </label>
                <input
                  type="text"
                  value={wsDesc}
                  onChange={(e) => setWsDesc(e.target.value)}
                  placeholder="مثلاً: شیفت‌های ۱۲ ساعته پیوسته"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  رنگ شناسه کارگاه:
                </label>
                <div className="flex items-center gap-2">
                  {['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2'].map(
                    (c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setWsColor(c)}
                        className={`w-7 h-7 rounded-full transition cursor-pointer flex items-center justify-center ${
                          wsColor === c ? 'ring-2 ring-offset-2 ring-blue-600' : ''
                        }`}
                        style={{ backgroundColor: c }}
                      >
                        {wsColor === c && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsWorkshopModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                ذخیره کارگاه
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD / EDIT STAFF                                                */}
      {/* ========================================================================= */}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveStaffSubmit}
            className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingStaff ? 'ویرایش مشخصات پرسنل' : 'افزودن پرسنل جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setIsStaffModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام و نام خانوادگی: *
                </label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="مثلاً: علی رضایی"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  سمت سازمانی / تخصص:
                </label>
                <input
                  type="text"
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value)}
                  placeholder="مثلاً: سرشیفت، اپراتور ارشد، تکنسین برق..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  انتساب به گروه کاری نوبت‌کاری:
                </label>
                <select
                  value={staffGroupId}
                  onChange={(e) => setStaffGroupId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {rosterConfig.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      گروه {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  شماره تماس یا کد پرسنلی:
                </label>
                <input
                  type="text"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  placeholder="مثلاً: 09131234567"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsStaffModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                ذخیره پرسنل
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ASSIGN SHIFT PATTERN TO GROUP                                   */}
      {/* ========================================================================= */}
      {isPatternModalOpen && targetGroupForPattern && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  اختصاص الگوی شیفت نوبت‌کاری به گروه {targetGroupForPattern.name}
                </h3>
                <p className="text-xs text-slate-500">
                  یکی از الگوهای رایج صنعتی زیر را انتخاب نمایید:
                </p>
              </div>
              <button
                onClick={() => setIsPatternModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
              {PRESET_PATTERNS.map((pattern) => {
                const isCurrent = targetGroupForPattern.patternId === pattern.id;
                return (
                  <div
                    key={pattern.id}
                    onClick={() => handleAssignPattern(pattern)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      isCurrent
                        ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-500 ring-1 ring-purple-500'
                        : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-purple-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">
                        {pattern.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">{pattern.desc}</p>
                    </div>

                    <button className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition">
                      {isCurrent ? 'الگوی فعال' : 'انتخاب'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsPatternModalOpen(false)}
                className="px-4 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
