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
  Bookmark,
  Calendar,
  AlertTriangle,
  Sun,
  Moon,
  Coffee,
  Clock,
  ArrowRight,
  ArrowLeft,
  Search,
  Undo,
  RotateCcw,
  UserPlus,
} from 'lucide-react';
import {
  Workshop,
  WorkshopStaffMember,
  ShiftGroup,
  GroupRosterConfig,
  GroupShiftKind,
  CustomShiftPattern,
} from '../types';
import { toPersianDigits } from '../utils/jalali';
import {
  getAllShiftPatterns,
  getShiftKindMeta,
  saveCustomShiftPattern,
  deleteCustomShiftPattern,
} from '../utils/rosterCalculator';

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

const PRESET_COLORS = [
  '#2563eb', // Blue
  '#0d9488', // Teal
  '#d97706', // Amber
  '#7c3aed', // Purple
  '#059669', // Emerald
  '#dc2626', // Red
  '#e11d48', // Rose
  '#0891b2', // Cyan
  '#4f46e5', // Indigo
  '#475569', // Slate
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
  // ----------------------------------------------------
  // ACTIVE WORKSHOP STATE (Top level)
  // ----------------------------------------------------
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>(
    workshops[0]?.id || 'ws-1'
  );
  const selectedWorkshop =
    workshops.find((w) => w.id === selectedWorkshopId) || workshops[0] || {
      id: 'ws-1',
      name: 'کارگاه اصلی',
      color: '#2563eb',
    };

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // In-app confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // ----------------------------------------------------
  // INLINE QUICK-ADD STAFF PER GROUP
  // ----------------------------------------------------
  const [quickStaffInputs, setQuickStaffInputs] = useState<
    Record<string, { name: string; role: string }>
  >({});

  const handleQuickStaffChange = (groupId: string, field: 'name' | 'role', val: string) => {
    setQuickStaffInputs((prev) => ({
      ...prev,
      [groupId]: {
        name: field === 'name' ? val : prev[groupId]?.name || '',
        role: field === 'role' ? val : prev[groupId]?.role || 'اپراتور',
      },
    }));
  };

  const handleQuickAddStaffSubmit = (groupId: string) => {
    const input = quickStaffInputs[groupId];
    if (!input || !input.name.trim()) {
      showToast('لطفاً نام پرسنل را وارد کنید.');
      return;
    }

    const newStaff: WorkshopStaffMember = {
      id: `st-${Date.now()}`,
      workshopId: selectedWorkshop.id,
      groupId: groupId,
      name: input.name.trim(),
      role: input.role.trim() || 'اپراتور',
    };

    onSaveStaff(newStaff);
    setQuickStaffInputs((prev) => ({
      ...prev,
      [groupId]: { name: '', role: 'اپراتور' },
    }));
    showToast(`پرسنل «${newStaff.name}» به گروه اضافه شد.`);
  };

  // ----------------------------------------------------
  // WORKSHOP MODAL (Add / Edit)
  // ----------------------------------------------------
  const [isWorkshopModalOpen, setIsWorkshopModalOpen] = useState(false);
  const [editingWorkshop, setEditingWorkshop] = useState<Workshop | null>(null);
  const [wsName, setWsName] = useState('');
  const [wsManager, setWsManager] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [wsColor, setWsColor] = useState('#2563eb');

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
      setWsColor(PRESET_COLORS[workshops.length % PRESET_COLORS.length]);
    }
    setIsWorkshopModalOpen(true);
  };

  const handleSaveWorkshopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) {
      showToast('لطفاً نام کارگاه را وارد کنید.');
      return;
    }

    const isEdit = !!editingWorkshop;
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
    showToast(isEdit ? `کارگاه «${newWs.name}» بروزرسانی شد.` : `کارگاه «${newWs.name}» ایجاد شد.`);
  };

  const handleDeleteWorkshopClick = (wsId: string) => {
    if (workshops.length <= 1) {
      showToast('حداقل یک کارگاه باید در سامانه فعال باشد.');
      return;
    }

    const targetWs = workshops.find((w) => w.id === wsId);
    const assignedCount = staffList.filter((s) => s.workshopId === wsId).length;

    setConfirmDialog({
      isOpen: true,
      title: 'حذف کارگاه',
      message: `آیا از حذف کامل «${targetWs?.name || ''}» اطمینان دارید؟ تمام ${toPersianDigits(assignedCount)} نفر پرسنل و سوابق این کارگاه نیز حذف خواهند شد.`,
      confirmText: 'حذف کارگاه',
      danger: true,
      onConfirm: () => {
        onDeleteWorkshop(wsId);
        const remaining = workshops.filter((w) => w.id !== wsId);
        if (remaining.length > 0) setSelectedWorkshopId(remaining[0].id);
        showToast('کارگاه با موفقیت حذف شد.');
      },
    });
  };

  // ----------------------------------------------------
  // GROUP MODAL (Add / Edit)
  // ----------------------------------------------------
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ShiftGroup | null>(null);
  const [grpName, setGrpName] = useState('');
  const [grpColor, setGrpColor] = useState('#2563eb');
  const [grpOffset, setGrpOffset] = useState<number>(0);

  const handleOpenGroupModal = (group?: ShiftGroup) => {
    if (group) {
      setEditingGroup(group);
      setGrpName(group.name);
      setGrpColor(group.color || '#2563eb');
      setGrpOffset(group.startOffsetDays || group.patternOffset || 0);
    } else {
      setEditingGroup(null);
      setGrpName('');
      setGrpColor(PRESET_COLORS[rosterConfig.groups.length % PRESET_COLORS.length]);
      setGrpOffset(0);
    }
    setIsGroupModalOpen(true);
  };

  const handleSaveGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grpName.trim()) {
      showToast('لطفاً نام گروه کاری را وارد کنید.');
      return;
    }

    if (editingGroup) {
      const updatedGroups = rosterConfig.groups.map((g) => {
        if (g.id === editingGroup.id) {
          return {
            ...g,
            name: grpName.trim(),
            color: grpColor,
            startOffsetDays: grpOffset,
            patternOffset: grpOffset,
          };
        }
        return g;
      });

      onUpdateRosterConfig({
        ...rosterConfig,
        groups: updatedGroups,
      });
      showToast(`مشخصات «${grpName.trim()}» بروزرسانی شد.`);
    } else {
      const newGroup: ShiftGroup = {
        id: `grp-${Date.now()}`,
        name: grpName.trim(),
        color: grpColor,
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: '2D_2N_4OFF',
        patternOffset: grpOffset,
        startOffsetDays: grpOffset,
      };

      onUpdateRosterConfig({
        ...rosterConfig,
        groups: [...rosterConfig.groups, newGroup],
      });
      showToast(`گروه کاری «${newGroup.name}» با موفقیت افزوده شد.`);
    }

    setIsGroupModalOpen(false);
  };

  const handleDeleteGroupClick = (groupId: string) => {
    if (rosterConfig.groups.length <= 1) {
      showToast('حداقل یک گروه کاری باید در سیستم فعال باشد.');
      return;
    }

    const targetGroup = rosterConfig.groups.find((g) => g.id === groupId);
    const assignedCount = staffList.filter((s) => s.groupId === groupId).length;
    let message = `آیا از حذف گروه کاری «${targetGroup?.name || ''}» اطمینان دارید؟`;
    if (assignedCount > 0) {
      message = `توجه: تعداد ${toPersianDigits(assignedCount)} نفر پرسنل در این گروه حضور دارند. آیا از حذف گروه اطمینان دارید؟`;
    }

    setConfirmDialog({
      isOpen: true,
      title: 'حذف گروه کاری',
      message,
      confirmText: 'حذف گروه',
      danger: true,
      onConfirm: () => {
        const updated = rosterConfig.groups.filter((g) => g.id !== groupId);
        onUpdateRosterConfig({
          ...rosterConfig,
          groups: updated,
        });
        showToast('گروه کاری با موفقیت حذف شد.');
      },
    });
  };

  const handleAutoCreate4Groups = () => {
    const defaultPattern = '2D_2N_4OFF';
    const wsPrefix = selectedWorkshop.name.length > 10 ? selectedWorkshop.name.slice(0, 10) : selectedWorkshop.name;
    const newGroups: ShiftGroup[] = [
      {
        id: `grp-${selectedWorkshop.id}-a-${Date.now()}`,
        name: `گروه الف (${wsPrefix})`,
        color: '#2563eb',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 0,
        startOffsetDays: 0,
      },
      {
        id: `grp-${selectedWorkshop.id}-b-${Date.now()}`,
        name: `گروه ب (${wsPrefix})`,
        color: '#0d9488',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 6,
        startOffsetDays: 6,
      },
      {
        id: `grp-${selectedWorkshop.id}-c-${Date.now()}`,
        name: `گروه ج (${wsPrefix})`,
        color: '#d97706',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 4,
        startOffsetDays: 4,
      },
      {
        id: `grp-${selectedWorkshop.id}-d-${Date.now()}`,
        name: `گروه د (${wsPrefix})`,
        color: '#7c3aed',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 2,
        startOffsetDays: 2,
      },
    ];

    onUpdateRosterConfig({
      ...rosterConfig,
      groups: [...rosterConfig.groups, ...newGroups],
    });
    showToast('۴ گروه کاری استاندارد (الف، ب، ج، د) برای این کارگاه ایجاد شدند.');
  };

  // ----------------------------------------------------
  // FULL STAFF EDIT MODAL
  // ----------------------------------------------------
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<WorkshopStaffMember | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('اپراتور');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffGroupId, setStaffGroupId] = useState('');

  const handleOpenStaffModal = (staff: WorkshopStaffMember) => {
    setEditingStaff(staff);
    setStaffName(staff.name);
    setStaffRole(staff.role);
    setStaffPhone(staff.phone || '');
    setStaffGroupId(staff.groupId || rosterConfig.groups[0]?.id || 'group-a');
    setIsStaffModalOpen(true);
  };

  const handleSaveStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) {
      showToast('لطفاً نام پرسنل را وارد کنید.');
      return;
    }

    if (editingStaff) {
      const updated: WorkshopStaffMember = {
        ...editingStaff,
        name: staffName.trim(),
        role: staffRole.trim() || 'پرسنل',
        groupId: staffGroupId,
        phone: staffPhone.trim() || undefined,
      };
      onSaveStaff(updated);
      showToast(`مشخصات «${updated.name}» با موفقیت ویرایش شد.`);
    }
    setIsStaffModalOpen(false);
  };

  const handleDeleteStaffClick = (staffId: string) => {
    const st = staffList.find((s) => s.id === staffId);
    setConfirmDialog({
      isOpen: true,
      title: 'حذف پرسنل',
      message: `آیا از حذف «${st?.name || 'این پرسنل'}» اطمینان دارید؟`,
      confirmText: 'حذف پرسنل',
      danger: true,
      onConfirm: () => {
        onDeleteStaff(staffId);
        showToast('پرسنل با موفقیت حذف شد.');
      },
    });
  };

  // Quick move staff to another group
  const handleQuickMoveGroup = (staffId: string, newGroupId: string) => {
    const target = staffList.find((s) => s.id === staffId);
    if (!target) return;
    onSaveStaff({ ...target, groupId: newGroupId });
    const targetGroup = rosterConfig.groups.find((g) => g.id === newGroupId);
    showToast(`«${target.name}» به ${targetGroup?.name || 'گروه جدید'} انتقال یافت.`);
  };

  // ----------------------------------------------------
  // PATTERN DESIGNER & ASSIGNMENT MODAL
  // ----------------------------------------------------
  const [isPatternModalOpen, setIsPatternModalOpen] = useState(false);
  const [patternTargetGroup, setPatternTargetGroup] = useState<ShiftGroup | null>(null);
  const [builderSequence, setBuilderSequence] = useState<GroupShiftKind[]>([
    'DAY_12H',
    'DAY_12H',
    'NIGHT_12H',
    'NIGHT_12H',
    'OFF',
    'OFF',
    'OFF',
    'OFF',
  ]);
  const [builderName, setBuilderName] = useState('');
  const [builderError, setBuilderError] = useState<string | null>(null);
  const [patternsRevision, setPatternsRevision] = useState(0);

  const handleOpenPatternModal = (group: ShiftGroup) => {
    setPatternTargetGroup(group);
    setBuilderError(null);

    // If group already has custom sequence or pattern
    if (group.customSequence && group.customSequence.length > 0) {
      setBuilderSequence([...group.customSequence]);
    } else {
      const allP = getAllShiftPatterns();
      const match = allP.find((p) => p.id === group.patternId) || allP[0];
      setBuilderSequence(match ? [...match.sequence] : ['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF']);
    }
    setBuilderName(`الگوی شیفت ${group.name}`);
    setIsPatternModalOpen(true);
  };

  const handleAddShiftToSequence = (kind: GroupShiftKind) => {
    setBuilderSequence((prev) => [...prev, kind]);
    setBuilderError(null);
  };

  const handleRemoveShiftFromSequence = (index: number) => {
    setBuilderSequence((prev) => prev.filter((_, i) => i !== index));
    setBuilderError(null);
  };

  const handleApplyPatternToTargetGroup = (patternId: string, sequence: GroupShiftKind[], patternName: string) => {
    if (!patternTargetGroup) return;

    const updatedGroups = rosterConfig.groups.map((g) => {
      if (g.id === patternTargetGroup.id) {
        return {
          ...g,
          patternId: patternId,
          customSequence: [...sequence],
        };
      }
      return g;
    });

    onUpdateRosterConfig({
      ...rosterConfig,
      groups: updatedGroups,
    });

    setIsPatternModalOpen(false);
    showToast(`الگوی «${patternName}» به «${patternTargetGroup.name}» اختصاص یافت.`);
  };

  const handleSaveCustomPatternAndApply = () => {
    if (!patternTargetGroup) return;

    if (builderSequence.length === 0) {
      setBuilderError('لطفاً حداقل یک شیفت (روزکار، شب‌کار یا استراحت) به الگو اضافه کنید.');
      return;
    }

    const trimmedName = builderName.trim();
    if (!trimmedName) {
      setBuilderError('لطفاً یک نام مشخص برای این الگو وارد کنید.');
      return;
    }

    const allP = getAllShiftPatterns();

    // Check duplicate by sequence
    const duplicateSequence = allP.find(
      (p) =>
        p.sequence.length === builderSequence.length &&
        p.sequence.every((kind, idx) => kind === builderSequence[idx])
    );

    let finalPatternId = `pat-${Date.now()}`;
    let finalPatternName = trimmedName;

    if (duplicateSequence) {
      // Use existing pattern directly
      finalPatternId = duplicateSequence.id;
      finalPatternName = duplicateSequence.name;
    } else {
      // Save new custom pattern
      const newPattern: CustomShiftPattern = {
        id: finalPatternId,
        name: trimmedName,
        description: `الگوی سفارشی ${toPersianDigits(builderSequence.length)} روزه`,
        cycleLength: builderSequence.length,
        sequence: [...builderSequence],
        dayShiftStart: '07:00',
        dayShiftEnd: '19:00',
        nightShiftStart: '19:00',
        nightShiftEnd: '07:00',
        isBuiltIn: false,
      };
      saveCustomShiftPattern(newPattern);
      setPatternsRevision((r) => r + 1);
    }

    handleApplyPatternToTargetGroup(finalPatternId, builderSequence, finalPatternName);
  };

  // ----------------------------------------------------
  // DERIVED DATA FOR ACTIVE WORKSHOP
  // ----------------------------------------------------
  // Groups of this workshop (or general groups if none specifically assigned)
  const currentWorkshopGroups = rosterConfig.groups.filter(
    (g) => g.workshopId === selectedWorkshop.id || (!g.workshopId && selectedWorkshop.id === workshops[0]?.id)
  );

  const allPatterns = getAllShiftPatterns();

  return (
    <div className="space-y-5 text-right">
      {/* Toast Banner */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 border border-slate-700 animate-in fade-in">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 1: WORKSHOP TABS / CARDS (TOP LEVEL)                              */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                کارگاه‌ها و ایستگاه‌های عملیاتی
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                کارگاه مورد نظر را انتخاب کنید تا گروه‌های کاری و پرسنل آن بلافاصله نمایش داده شوند
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOpenWorkshopModal()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>+ کارگاه جدید</span>
          </button>
        </div>

        {/* Workshop Pill Tabs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {workshops.map((ws) => {
            const isSelected = ws.id === selectedWorkshop.id;
            const wsStaffCount = staffList.filter((s) => s.workshopId === ws.id).length;
            const wsGroupsCount = rosterConfig.groups.filter(
              (g) => g.workshopId === ws.id || (!g.workshopId && ws.id === workshops[0]?.id)
            ).length;

            return (
              <div
                key={ws.id}
                onClick={() => setSelectedWorkshopId(ws.id)}
                className={`p-3.5 rounded-2xl border transition cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/30 shadow-md'
                    : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: ws.color || '#2563eb' }}
                    />
                    <h3 className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {ws.name}
                    </h3>
                  </div>

                  {/* Actions for workshop */}
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => handleOpenWorkshopModal(ws)}
                      className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                      title="ویرایش کارگاه"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {workshops.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteWorkshopClick(ws.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                        title="حذف کارگاه"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold border-t border-slate-200/60 dark:border-slate-800 pt-2">
                  <span>{toPersianDigits(wsGroupsCount)} گروه کاری</span>
                  <span>{toPersianDigits(wsStaffCount)} نفر پرسنل</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: WORK GROUPS & STAFF MEMBERS (INSIDE ACTIVE WORKSHOP)            */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Header of Active Workshop's Groups */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: selectedWorkshop.color || '#2563eb' }}
            />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>گروه‌های کاری و اعضای مستقر در «{selectedWorkshop.name}»</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                برای هر گروه می‌توانید الگوی شیفت را تنظیم کرده، اعضا را اضافه، ویرایش یا حذف کنید.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoCreate4Groups}
              className="px-3.5 py-1.5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-bold transition cursor-pointer hover:bg-blue-100"
            >
              ایجاد خودکار ۴ گروه (الف، ب، ج، د)
            </button>
            <button
              type="button"
              onClick={() => handleOpenGroupModal()}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ گروه کاری جدید</span>
            </button>
          </div>
        </div>

        {/* Groups Cards Grid */}
        {currentWorkshopGroups.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
            <Users className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs font-bold text-slate-500">
              هنوز گروه کاری برای این کارگاه تعریف نشده است.
            </p>
            <button
              type="button"
              onClick={handleAutoCreate4Groups}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-md"
            >
              ایجاد فوری ۴ گروه کاری استاندارد (الف، ب، ج، د)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {currentWorkshopGroups.map((group) => {
              const pat = allPatterns.find((p) => p.id === group.patternId) || allPatterns[0];
              const members = staffList.filter((s) => s.groupId === group.id);
              const quickInput = quickStaffInputs[group.id] || { name: '', role: 'اپراتور' };

              return (
                <div
                  key={group.id}
                  className="bg-slate-50 dark:bg-slate-850 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3.5 flex flex-col justify-between"
                >
                  {/* Group Header */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-4 h-4 rounded-full shrink-0 shadow-xs"
                          style={{ backgroundColor: group.color || '#2563eb' }}
                        />
                        <h4 className="text-xs font-black text-slate-900 dark:text-white">
                          گروه کاری {group.name}
                        </h4>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {toPersianDigits(members.length)} نفر
                        </span>
                      </div>

                      {/* Group Action Buttons: Edit, Delete */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenGroupModal(group)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                          title="ویرایش نام، رنگ و آفست گروه"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {rosterConfig.groups.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteGroupClick(group.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                            title="حذف این گروه کاری"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Assigned Pattern Strip & Change Pattern Button */}
                    <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                      <div className="truncate">
                        <span className="text-[11px] text-slate-500 font-bold block">
                          الگوی شیفت نوبت‌کاری:
                        </span>
                        <span className="font-black text-purple-700 dark:text-purple-300 truncate block mt-0.5">
                          {pat?.name || '۲ روزکار / ۲ شب‌کار / ۴ استراحت'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenPatternModal(group)}
                        className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/50 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 rounded-xl text-xs font-bold border border-purple-200 dark:border-purple-800 transition flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>تنظیم / تغییر الگو</span>
                      </button>
                    </div>
                  </div>

                  {/* Members List in this Group */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
                      <span>اعضای این گروه:</span>
                      {members.length === 0 && (
                        <span className="text-amber-600 font-normal">هنوز عضوی ثبت نشده</span>
                      )}
                    </div>

                    <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                      {members.map((st) => (
                        <div
                          key={st.id}
                          className="p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2 text-xs hover:border-slate-300 transition"
                        >
                          <div className="truncate flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-black flex items-center justify-center shrink-0">
                              {st.name.slice(0, 1)}
                            </span>
                            <div className="truncate">
                              <span className="font-black text-slate-900 dark:text-white block truncate">
                                {st.name}
                              </span>
                              <span className="text-[10px] text-slate-400 block truncate">
                                {st.role} {st.phone ? `• ${st.phone}` : ''}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {/* Quick Group Switcher */}
                            <select
                              value={st.groupId}
                              onChange={(e) => handleQuickMoveGroup(st.id, e.target.value)}
                              className="text-[10px] font-bold p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850"
                              title="انتقال سریع به گروه دیگر"
                            >
                              {rosterConfig.groups.map((g) => (
                                <option key={g.id} value={g.id}>
                                  انتقال به {g.name}
                                </option>
                              ))}
                            </select>

                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenStaffModal(st)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                              title="ویرایش اطلاعات پرسنل"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteStaffClick(st.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                              title="حذف پرسنل از گروه"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Inline Quick Add Input at bottom of Group Card */}
                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="نام پرسنل جدید..."
                        value={quickInput.name}
                        onChange={(e) => handleQuickStaffChange(group.id, 'name', e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickAddStaffSubmit(group.id);
                          }
                        }}
                        className="flex-1 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        placeholder="سمت (مثلاً اپراتور)"
                        value={quickInput.role}
                        onChange={(e) => handleQuickStaffChange(group.id, 'role', e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickAddStaffSubmit(group.id);
                          }
                        }}
                        className="w-28 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 hidden sm:block"
                      />
                      <button
                        type="button"
                        onClick={() => handleQuickAddStaffSubmit(group.id)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-xs shrink-0"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>افزودن</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: PATTERN DESIGNER & QUICK LIBRARY                                 */}
      {/* ========================================================================= */}
      {isPatternModalOpen && patternTargetGroup && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>تنظیم الگوی نوبت‌کاری برای «{patternTargetGroup.name}»</span>
              </h3>
              <button
                onClick={() => setIsPatternModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option A: Quick Pre-set Patterns */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                ۱. انتخاب سریع از الگوهای رایج صنعتی:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {allPatterns.slice(0, 4).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyPatternToTargetGroup(p.id, p.sequence, p.name)}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-purple-400 bg-slate-50 dark:bg-slate-800 text-right text-xs transition cursor-pointer flex flex-col justify-between"
                  >
                    <span className="font-black text-slate-900 dark:text-white">{p.name}</span>
                    <span className="text-[10px] text-slate-500 mt-1">چرخه {toPersianDigits(p.cycleLength)} روزه</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Option B: Interactive Pattern Builder with Shift Buttons */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  ۲. یا طراحی الگوی اختصاصی با کلیک روی شیفت‌ها:
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setBuilderSequence((prev) => prev.slice(0, -1))}
                    disabled={builderSequence.length === 0}
                    className="px-2 py-1 text-[11px] rounded-lg border border-slate-300 dark:border-slate-700 font-bold hover:bg-slate-100 cursor-pointer disabled:opacity-40"
                  >
                    حذف آخرین
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuilderSequence([])}
                    disabled={builderSequence.length === 0}
                    className="px-2 py-1 text-[11px] rounded-lg border border-rose-200 text-rose-600 font-bold hover:bg-rose-50 cursor-pointer disabled:opacity-40"
                  >
                    پاک‌کردن
                  </button>
                </div>
              </div>

              {/* Click Buttons */}
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('DAY_12H')}
                  className="p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1"
                >
                  <Sun className="w-4 h-4 text-amber-600" />
                  <span>+ روزکار (۱۲س)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('NIGHT_12H')}
                  className="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 border border-sky-300 text-sky-900 dark:text-sky-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1"
                >
                  <Moon className="w-4 h-4 text-sky-600" />
                  <span>+ شب‌کار (۱۲س)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('OFF')}
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 border border-slate-300 text-slate-800 dark:text-slate-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1"
                >
                  <Coffee className="w-4 h-4 text-slate-600" />
                  <span>+ استراحت (OFF)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('SHIFT_24H')}
                  className="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-300 text-emerald-900 dark:text-emerald-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1"
                >
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>+ شیفت ۲۴س</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('EVENING_8H')}
                  className="p-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 border border-indigo-300 text-indigo-900 dark:text-indigo-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1"
                >
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span>+ عصرکار (۸س)</span>
                </button>
              </div>

              {/* Sequence Display */}
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold text-slate-500 mb-1.5 flex items-center justify-between">
                  <span>توالی شیفت‌ها (روی هر کدام برای حذف کلیک کنید):</span>
                  <span className="text-purple-600 font-black">
                    طول چرخه: {toPersianDigits(builderSequence.length)} روز
                  </span>
                </div>
                {builderSequence.length === 0 ? (
                  <div className="text-xs text-slate-400 py-3 text-center">
                    هیچ شیفتی انتخاب نشده است.
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {builderSequence.map((k, idx) => {
                      const isDay = k === 'DAY_12H';
                      const isNight = k === 'NIGHT_12H';
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleRemoveShiftFromSequence(idx)}
                          className={`px-2 py-1 rounded-lg text-xs font-black border transition cursor-pointer ${
                            isDay
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : isNight
                              ? 'bg-sky-100 text-sky-900 border-sky-300'
                              : 'bg-slate-200 text-slate-800 border-slate-300'
                          }`}
                          title="حذف این روز"
                        >
                          {toPersianDigits(idx + 1)}: {isDay ? 'روز' : isNight ? 'شب' : 'آف'}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Error Message */}
              {builderError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{builderError}</span>
                </div>
              )}

              {/* Name and Apply */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <input
                  type="text"
                  value={builderName}
                  onChange={(e) => {
                    setBuilderName(e.target.value);
                    setBuilderError(null);
                  }}
                  placeholder="نام الگو (مثلاً: الگوی ۳ روز ۳ شب)"
                  className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={handleSaveCustomPatternAndApply}
                  className="p-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-md"
                >
                  اعمال این الگو به {patternTargetGroup.name}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: WORKSHOP FORM (CREATE / EDIT)                                    */}
      {/* ========================================================================= */}
      {isWorkshopModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>{editingWorkshop ? 'ویرایش مشخصات کارگاه' : 'تعریف کارگاه جدید'}</span>
              </h3>
              <button
                onClick={() => setIsWorkshopModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveWorkshopSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام کارگاه یا ایستگاه: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  placeholder="مثلاً: ایستگاه شماره ۱ (واحد فرآیند)"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  سرپرست یا مدیر کارگاه:
                </label>
                <input
                  type="text"
                  value={wsManager}
                  onChange={(e) => setWsManager(e.target.value)}
                  placeholder="مهندس حسینی"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  توضیحات یا ماموریت:
                </label>
                <textarea
                  rows={2}
                  value={wsDesc}
                  onChange={(e) => setWsDesc(e.target.value)}
                  placeholder="خطوط اصلی تولید و بهره‌برداری..."
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  رنگ نشانگر کارگاه:
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setWsColor(c)}
                      className={`w-7 h-7 rounded-xl transition cursor-pointer flex items-center justify-center ${
                        wsColor === c ? 'ring-2 ring-slate-900 dark:ring-white scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {wsColor === c && <Check className="w-4 h-4 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsWorkshopModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black cursor-pointer shadow-md"
                >
                  ذخیره کارگاه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: GROUP FORM (CREATE / EDIT)                                       */}
      {/* ========================================================================= */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>{editingGroup ? 'ویرایش گروه کاری' : 'تعریف گروه کاری جدید'}</span>
              </h3>
              <button
                onClick={() => setIsGroupModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGroupSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام گروه کاری: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={grpName}
                  onChange={(e) => setGrpName(e.target.value)}
                  placeholder="گروه الف، گروه ب..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  آفست چرخه شیفت (تعداد روزها):
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={grpOffset}
                  onChange={(e) => setGrpOffset(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  جهت همپوشانی و گردش بین گروه‌ها (مثلاً گروه الف: ۰، گروه ب: ۶، گروه ج: ۴، گروه د: ۲)
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  رنگ گروه:
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setGrpColor(c)}
                      className={`w-7 h-7 rounded-xl transition cursor-pointer flex items-center justify-center ${
                        grpColor === c ? 'ring-2 ring-slate-900 dark:ring-white scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {grpColor === c && <Check className="w-4 h-4 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black cursor-pointer shadow-md"
                >
                  ذخیره گروه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: STAFF EDIT FORM (NAME, ROLE, PHONE, GROUP)                       */}
      {/* ========================================================================= */}
      {isStaffModalOpen && editingStaff && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-blue-600" />
                <span>ویرایش اطلاعات پرسنل</span>
              </h3>
              <button
                onClick={() => setIsStaffModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStaffSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام و نام خانوادگی: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    سمت سازمانی:
                  </label>
                  <input
                    type="text"
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value)}
                    placeholder="اپراتور، تکنسین..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    شماره تماس:
                  </label>
                  <input
                    type="text"
                    value={staffPhone}
                    onChange={(e) => setStaffPhone(e.target.value)}
                    placeholder="0912..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  گروه کاری منتسب:
                </label>
                <select
                  value={staffGroupId}
                  onChange={(e) => setStaffGroupId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  {rosterConfig.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      گروه {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsStaffModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black cursor-pointer shadow-md"
                >
                  ذخیره تغییرات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CONFIRMATION DIALOG (FOR SAFE DELETION OF WORKSHOPS, GROUPS & STAFF)       */}
      {/* ========================================================================= */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-sm border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <h3
              className={`text-sm font-black flex items-center gap-2 ${
                confirmDialog.danger ? 'text-rose-600' : 'text-slate-900 dark:text-white'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              <span>{confirmDialog.title}</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {confirmDialog.message}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className={`px-5 py-2 rounded-xl text-xs font-black cursor-pointer shadow-sm ${
                  confirmDialog.danger
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {confirmDialog.confirmText || 'تایید و حذف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
