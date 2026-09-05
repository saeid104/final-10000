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
} from '../utils/rosterCalculator';
import { GroupPatternDesignerModal } from './GroupPatternDesignerModal';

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
  // Selected Workshop State
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>(
    workshops[0]?.id || 'ws-1'
  );
  const selectedWorkshop =
    workshops.find((w) => w.id === selectedWorkshopId) || workshops[0];

  // ==========================================
  // Workshop Modal State
  // ==========================================
  const [isWorkshopModalOpen, setIsWorkshopModalOpen] = useState(false);
  const [editingWorkshop, setEditingWorkshop] = useState<Workshop | null>(null);
  const [wsName, setWsName] = useState('');
  const [wsManager, setWsManager] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [wsColor, setWsColor] = useState('#2563eb');

  // ==========================================
  // Group CRUD Modal State
  // ==========================================
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ShiftGroup | null>(null);
  const [grpName, setGrpName] = useState('');
  const [grpWorkshopId, setGrpWorkshopId] = useState('');
  const [grpColor, setGrpColor] = useState('#2563eb');
  const [grpPatternId, setGrpPatternId] = useState('2D_2N_4OFF');
  const [grpOffset, setGrpOffset] = useState<number>(0);

  // Group Filter Mode: 'workshop' (فقط گروه‌های این کارگاه) | 'all' (همه گروه‌ها)
  const [groupFilterMode, setGroupFilterMode] = useState<'workshop' | 'all'>('workshop');

  // ==========================================
  // Pattern Designer Modal State
  // ==========================================
  const [isPatternDesignerOpen, setIsPatternDesignerOpen] = useState(false);
  const [targetGroupForPattern, setTargetGroupForPattern] = useState<ShiftGroup | null>(null);

  // ==========================================
  // Staff Modal State
  // ==========================================
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<WorkshopStaffMember | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffWorkshopId, setStaffWorkshopId] = useState('');
  const [staffGroupId, setStaffGroupId] = useState('');

  // Notification & Confirmation Modal State (No window.alert or window.confirm)
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const [patternsRevision, setPatternsRevision] = useState(0);

  // ----------------------------------------------------
  // WORKSHOP HANDLERS
  // ----------------------------------------------------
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
    showToast(isEdit ? `کارگاه «${newWs.name}» بروزرسانی شد.` : `کارگاه «${newWs.name}» با موفقیت افزوده شد.`);
  };

  const handleDeleteWorkshopClick = (wsId: string) => {
    if (workshops.length <= 1) {
      showToast('حداقل یک کارگاه باید در سیستم وجود داشته باشد.');
      return;
    }
    const ws = workshops.find((w) => w.id === wsId);
    setConfirmDialog({
      isOpen: true,
      title: 'حذف کارگاه',
      message: `آیا از حذف کارگاه «${ws?.name || ''}» و پرسنل منتسب به آن اطمینان دارید؟ این عملیات قابل بازگشت نیست.`,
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
  // GROUP CRUD HANDLERS
  // ----------------------------------------------------
  const handleOpenGroupModal = (group?: ShiftGroup) => {
    if (group) {
      setEditingGroup(group);
      setGrpName(group.name);
      setGrpWorkshopId(group.workshopId || selectedWorkshop?.id || workshops[0]?.id || '');
      setGrpColor(group.color || '#2563eb');
      setGrpPatternId(group.patternId || '2D_2N_4OFF');
      setGrpOffset(group.startOffsetDays !== undefined ? group.startOffsetDays : (group.patternOffset || 0));
    } else {
      setEditingGroup(null);
      setGrpName('');
      setGrpWorkshopId(selectedWorkshop?.id || workshops[0]?.id || '');
      setGrpColor(PRESET_COLORS[rosterConfig.groups.length % PRESET_COLORS.length]);
      setGrpPatternId('2D_2N_4OFF');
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

    const targetWsId = grpWorkshopId || selectedWorkshop?.id || workshops[0]?.id;

    if (editingGroup) {
      // Update existing group
      const updatedGroups = rosterConfig.groups.map((g) => {
        if (g.id === editingGroup.id) {
          return {
            ...g,
            name: grpName.trim(),
            workshopId: targetWsId,
            color: grpColor,
            patternId: grpPatternId,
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
      showToast(`گروه کاری «${grpName.trim()}» بروزرسانی شد.`);
    } else {
      // Add new group
      const newGroupId = `grp-${Date.now()}`;
      const newGroup: ShiftGroup = {
        id: newGroupId,
        name: grpName.trim(),
        color: grpColor,
        members: [],
        workshopId: targetWsId,
        patternId: grpPatternId,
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
    const assignedStaffCount = staffList.filter((s) => s.groupId === groupId).length;
    let message = `آیا از حذف گروه کاری «${targetGroup?.name || ''}» اطمینان دارید؟`;
    if (assignedStaffCount > 0) {
      message = `توجه: تعداد ${toPersianDigits(assignedStaffCount)} نفر پرسنل به این گروه منتسب هستند. آیا از حذف گروه اطمینان دارید؟`;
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

  // Quick Offset update
  const handleUpdateGroupOffset = (groupId: string, offset: number) => {
    const updatedGroups = rosterConfig.groups.map((g) => {
      if (g.id === groupId) {
        return {
          ...g,
          startOffsetDays: offset,
          patternOffset: offset,
        };
      }
      return g;
    });
    onUpdateRosterConfig({ ...rosterConfig, groups: updatedGroups });
  };

  // 1-Click Generator: 4 Standard Groups (A, B, C, D) for the currently selected workshop
  const handleCreateDefaultGroupsForWorkshop = () => {
    if (!selectedWorkshop) return;
    const defaultPattern = selectedWorkshop.defaultPatternId || '2D_2N_4OFF';
    const newGroups: ShiftGroup[] = [
      {
        id: `grp-${selectedWorkshop.id}-a-${Date.now()}`,
        name: `الف (${selectedWorkshop.name.length > 12 ? selectedWorkshop.name.slice(0, 12) + '...' : selectedWorkshop.name})`,
        color: '#2563eb',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 0,
        startOffsetDays: 0,
      },
      {
        id: `grp-${selectedWorkshop.id}-b-${Date.now()}`,
        name: `ب (${selectedWorkshop.name.length > 12 ? selectedWorkshop.name.slice(0, 12) + '...' : selectedWorkshop.name})`,
        color: '#0d9488',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 6,
        startOffsetDays: 6,
      },
      {
        id: `grp-${selectedWorkshop.id}-c-${Date.now()}`,
        name: `ج (${selectedWorkshop.name.length > 12 ? selectedWorkshop.name.slice(0, 12) + '...' : selectedWorkshop.name})`,
        color: '#d97706',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 4,
        startOffsetDays: 4,
      },
      {
        id: `grp-${selectedWorkshop.id}-d-${Date.now()}`,
        name: `د (${selectedWorkshop.name.length > 12 ? selectedWorkshop.name.slice(0, 12) + '...' : selectedWorkshop.name})`,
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
  };

  // ----------------------------------------------------
  // PATTERN DESIGNER HANDLERS
  // ----------------------------------------------------
  const handleOpenPatternDesigner = (group?: ShiftGroup) => {
    setTargetGroupForPattern(group || null);
    setIsPatternDesignerOpen(true);
  };

  const handleApplyPatternToGroup = (
    groupId: string,
    pattern: { id: string; name: string; sequence: GroupShiftKind[]; cycleLength: number },
    startOffsetDays: number = 0
  ) => {
    const updatedGroups = rosterConfig.groups.map((g) => {
      if (g.id === groupId) {
        return {
          ...g,
          patternId: pattern.id,
          customSequence: [...pattern.sequence],
          startOffsetDays: startOffsetDays,
          patternOffset: startOffsetDays,
        };
      }
      return g;
    });

    onUpdateRosterConfig({
      ...rosterConfig,
      groups: updatedGroups,
    });
  };

  const handleApplyPatternToAllWorkshopGroups = (
    wsId: string,
    pattern: { id: string; name: string; sequence: GroupShiftKind[]; cycleLength: number }
  ) => {
    const wsGroups = rosterConfig.groups.filter(
      (g) => g.workshopId === wsId || (!g.workshopId && wsId === workshops[0]?.id)
    );

    const updatedGroups = rosterConfig.groups.map((g) => {
      const belongs = g.workshopId === wsId || (!g.workshopId && wsId === workshops[0]?.id);
      if (belongs) {
        const groupIndexInWs = wsGroups.findIndex((wg) => wg.id === g.id);
        const autoOffset =
          (groupIndexInWs * Math.floor(pattern.cycleLength / Math.max(1, wsGroups.length))) %
          pattern.cycleLength;

        return {
          ...g,
          patternId: pattern.id,
          customSequence: [...pattern.sequence],
          startOffsetDays: autoOffset,
          patternOffset: autoOffset,
        };
      }
      return g;
    });

    onUpdateRosterConfig({
      ...rosterConfig,
      patternId: pattern.id,
      patternSequence: [...pattern.sequence],
      groups: updatedGroups,
    });
  };

  // ----------------------------------------------------
  // STAFF HANDLERS
  // ----------------------------------------------------
  const handleOpenStaffModal = (staff?: WorkshopStaffMember) => {
    const initialWsId = staff?.workshopId || selectedWorkshop?.id || workshops[0]?.id || '';
    setStaffWorkshopId(initialWsId);

    // Filter available groups for this workshop
    const wsGroups = rosterConfig.groups.filter(
      (g) => g.workshopId === initialWsId || (!g.workshopId && initialWsId === workshops[0]?.id)
    );
    const fallbackGroup = wsGroups[0]?.id || rosterConfig.groups[0]?.id || 'group-a';

    if (staff) {
      setEditingStaff(staff);
      setStaffName(staff.name);
      setStaffRole(staff.role);
      setStaffPhone(staff.phone || '');
      setStaffGroupId(staff.groupId || fallbackGroup);
    } else {
      setEditingStaff(null);
      setStaffName('');
      setStaffRole('اپراتور');
      setStaffPhone('');
      setStaffGroupId(fallbackGroup);
    }
    setIsStaffModalOpen(true);
  };

  const handleSaveStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) {
      showToast('لطفاً نام پرسنل را وارد کنید.');
      return;
    }

    const targetWsId = staffWorkshopId || selectedWorkshop?.id || workshops[0]?.id;
    const isEdit = !!editingStaff;

    const newStaff: WorkshopStaffMember = {
      id: editingStaff ? editingStaff.id : `st-${Date.now()}`,
      workshopId: targetWsId,
      name: staffName.trim(),
      role: staffRole.trim() || 'پرسنل',
      groupId: staffGroupId || rosterConfig.groups[0]?.id || 'group-a',
      phone: staffPhone.trim() || undefined,
    };

    onSaveStaff(newStaff);
    setIsStaffModalOpen(false);
    showToast(isEdit ? `اطلاعات «${newStaff.name}» بروزرسانی شد.` : `پرسنل «${newStaff.name}» به کارگاه اضافه شد.`);
  };

  const handleDeleteStaffClick = (stId: string) => {
    const st = staffList.find((s) => s.id === stId);
    setConfirmDialog({
      isOpen: true,
      title: 'حذف پرسنل',
      message: `آیا از حذف «${st?.name || 'این پرسنل'}» از لیست کارگاه اطمینان دارید؟`,
      confirmText: 'حذف پرسنل',
      danger: true,
      onConfirm: () => {
        onDeleteStaff(stId);
        showToast('پرسنل با موفقیت حذف شد.');
      },
    });
  };

  // ----------------------------------------------------
  // DERIVED DATA FOR ACTIVE VIEW
  // ----------------------------------------------------
  // Groups filtered by current workshop
  const workshopGroups = rosterConfig.groups.filter(
    (g) =>
      g.workshopId === selectedWorkshop?.id ||
      (!g.workshopId && selectedWorkshop?.id === workshops[0]?.id)
  );

  const displayedGroups =
    groupFilterMode === 'workshop' ? workshopGroups : rosterConfig.groups;

  // Staff in current workshop
  const workshopStaff = staffList.filter((s) => s.workshopId === selectedWorkshop?.id);

  // All patterns for lookups
  const allPatterns = getAllShiftPatterns();

  // Groups available for staff modal when staffWorkshopId changes
  const staffModalAvailableGroups = rosterConfig.groups.filter(
    (g) =>
      g.workshopId === staffWorkshopId ||
      (!g.workshopId && staffWorkshopId === workshops[0]?.id)
  );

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
                کارگاه مورد نظر را انتخاب کنید تا گروه‌های کاری و پرسنل آن نمایش داده شوند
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
            const wsGroupCount = rosterConfig.groups.filter(
              (g) => g.workshopId === ws.id || (!g.workshopId && ws.id === workshops[0]?.id)
            ).length;

            return (
              <div
                key={ws.id}
                onClick={() => setSelectedWorkshopId(ws.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative space-y-2.5 ${
                  isSelected
                    ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/30 shadow-md'
                    : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: ws.color || '#2563eb' }}
                    />
                    <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {ws.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenWorkshopModal(ws);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                      title="ویرایش مشخصات کارگاه"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {workshops.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteWorkshopClick(ws.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                        title="حذف کارگاه"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{ws.managerName ? `مدیر: ${ws.managerName}` : 'بدون سرپرست'}</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {toPersianDigits(wsGroupCount)} گروه / {toPersianDigits(staffCount)} پرسنل
                  </span>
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                <Layers className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>۲. گروه‌های کاری و الگوی شیفت</span>
                  <span className="text-xs font-normal text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-950/70 px-2 py-0.5 rounded-full">
                    {selectedWorkshop.name}
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  تعریف، ویرایش و اختصاص گروه‌های کاری به این کارگاه و تنظیم الگوی شیفت نوبت‌کاری
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Filter toggle */}
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setGroupFilterMode('workshop')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    groupFilterMode === 'workshop'
                      ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  گروه‌های این کارگاه ({toPersianDigits(workshopGroups.length)})
                </button>
                <button
                  type="button"
                  onClick={() => setGroupFilterMode('all')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    groupFilterMode === 'all'
                      ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  همه گروه‌ها ({toPersianDigits(rosterConfig.groups.length)})
                </button>
              </div>

              {/* Add Group Button */}
              <button
                onClick={() => handleOpenGroupModal()}
                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>+ گروه کاری جدید</span>
              </button>

              {/* Pattern Designer / Library Button */}
              <button
                onClick={() => handleOpenPatternDesigner()}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                title="طراحی الگوی دلخواه یا کتابخانه الگوها"
              >
                <Sparkles className="w-4 h-4 text-purple-300" />
                <span>طراحی / کتابخانه الگوها</span>
              </button>
            </div>
          </div>

          {/* Group Cards Grid */}
          {displayedGroups.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs text-slate-500 font-bold">
                هنوز گروه کاری اختصاصی برای کارگاه «{selectedWorkshop.name}» تعریف نشده است.
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => handleOpenGroupModal()}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ ایجاد گروه کاری دلخواه</span>
                </button>
                <button
                  onClick={handleCreateDefaultGroupsForWorkshop}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-purple-300" />
                  <span>+ ایجاد ۴ گروه استاندارد (الف، ب، ج، د) با ۱ کلیک</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {displayedGroups.map((group) => {
                const assignedWs = workshops.find((w) => w.id === group.workshopId);
                const matchedPattern =
                  allPatterns.find((p) => p.id === group.patternId) ||
                  allPatterns[0];

                const groupStaffCount = staffList.filter(
                  (s) => s.groupId === group.id && (s.workshopId === selectedWorkshop.id || groupFilterMode === 'all')
                ).length;

                const effectiveOffset =
                  group.startOffsetDays !== undefined
                    ? group.startOffsetDays
                    : (group.patternOffset || 0);

                return (
                  <div
                    key={group.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3 relative hover:border-purple-300 dark:hover:border-purple-700 transition"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 shadow-2xs"
                          style={{ backgroundColor: group.color || '#3b82f6' }}
                        />
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            گروه {group.name}
                          </h4>
                          {assignedWs && (
                            <span className="text-[10px] text-slate-400 font-bold">
                              کارگاه: {assignedWs.name}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Group Action Buttons: Edit, Delete */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenGroupModal(group);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                          title="ویرایش نام، رنگ و کارگاه گروه"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteGroupClick(group.id);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                          title="حذف گروه کاری"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Shift Pattern Card */}
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-purple-100 dark:border-purple-950 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-bold">الگوی نوبت‌کاری:</span>
                        <span className="text-purple-600 dark:text-purple-400 font-bold">
                          {toPersianDigits(matchedPattern?.cycleLength || 8)} روزه
                        </span>
                      </div>

                      <div className="text-xs font-black text-purple-700 dark:text-purple-300 truncate">
                        {matchedPattern?.name || '۲ روزکار، ۲ شب‌کار، ۴ استراحت'}
                      </div>

                      {/* Sequence Pills Mini Preview */}
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        {(group.customSequence && group.customSequence.length > 0
                          ? group.customSequence
                          : matchedPattern?.sequence || []
                        )
                          .slice(0, 8)
                          .map((k, sIdx) => {
                            const meta = getShiftKindMeta(k);
                            return (
                              <span
                                key={sIdx}
                                className={`text-[9px] font-bold px-1 py-0.5 rounded border ${meta.badgeBg} ${meta.badgeText} ${meta.borderColor}`}
                              >
                                {meta.shortLabel}
                              </span>
                            );
                          })}
                        {(matchedPattern?.cycleLength || 8) > 8 && (
                          <span className="text-[9px] text-slate-400">...</span>
                        )}
                      </div>

                      <button
                        onClick={() => handleOpenPatternDesigner(group)}
                        className="mt-1.5 w-full py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>تغییر / طراحی الگوی این گروه</span>
                      </button>
                    </div>

                    {/* Phase Offset & Member count */}
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60 dark:border-slate-800">
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <Users className="w-3.5 h-3.5" />
                        <span>{toPersianDigits(groupStaffCount)} پرسنل</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-400">آفست:</span>
                        <select
                          value={effectiveOffset}
                          onChange={(e) =>
                            handleUpdateGroupOffset(group.id, Number(e.target.value))
                          }
                          className="p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold"
                        >
                          {Array.from({ length: 12 }).map((_, i) => (
                            <option key={i} value={i}>
                              +{toPersianDigits(i)} روز
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
                  لیست پرسنل، سمت‌ها و انتساب به گروه‌های کاری نوبت‌کاری این کارگاه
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
                  <th className="p-3">کارگاه</th>
                  <th className="p-3">گروه نوبت‌کاری</th>
                  <th className="p-3">شماره تماس / پرسنلی</th>
                  <th className="p-3 text-center w-24">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {workshopStaff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-400">
                      هنوز پرسنلی در کارگاه «{selectedWorkshop.name}» ثبت نشده است. با زدن دکمه «+ افزودن پرسنل» نفرات گروه را تعیین کنید.
                    </td>
                  </tr>
                ) : (
                  workshopStaff.map((staff) => {
                    const grp = rosterConfig.groups.find((g) => g.id === staff.groupId);
                    const ws = workshops.find((w) => w.id === staff.workshopId);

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
                        <td className="p-3 text-slate-600 dark:text-slate-400">
                          {ws?.name || selectedWorkshop.name}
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
                              type="button"
                              onClick={() => handleOpenStaffModal(staff)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="ویرایش پرسنل"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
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
                  {PRESET_COLORS.slice(0, 6).map((c) => (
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
                  ))}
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
      {/* MODAL 2: ADD / EDIT WORK GROUP                                           */}
      {/* ========================================================================= */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveGroupSubmit}
            className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingGroup ? 'ویرایش اطلاعات گروه کاری' : 'افزودن گروه کاری جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setIsGroupModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام گروه کاری: *
                </label>
                <input
                  type="text"
                  required
                  value={grpName}
                  onChange={(e) => setGrpName(e.target.value)}
                  placeholder="مثلاً: گروه الف (A) یا شیفت شب یا نوبت ۱"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  اختصاص به کدام کارگاه؟ *
                </label>
                <select
                  value={grpWorkshopId}
                  onChange={(e) => setGrpWorkshopId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {workshops.map((w) => (
                    <option key={w.id} value={w.id}>
                      کارگاه {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700 dark:text-slate-300">
                    الگوی نوبت‌کاری گروه:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsGroupModalOpen(false);
                      handleOpenPatternDesigner(editingGroup || undefined);
                    }}
                    className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>+ طراحی الگوی دلخواه</span>
                  </button>
                </div>
                <select
                  value={grpPatternId}
                  onChange={(e) => setGrpPatternId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {allPatterns.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({toPersianDigits(p.cycleLength)} روزه)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  تغییر فاز (روز شروع در چرخه نوبت):
                </label>
                <select
                  value={grpOffset}
                  onChange={(e) => setGrpOffset(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i} value={i}>
                      {i === 0 ? 'بدون تاخیر (از روز ۱ چرخه)' : `+${toPersianDigits(i)} روز تاخیر فاز`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  رنگ شناسه گروه کاری:
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setGrpColor(c)}
                      className={`w-7 h-7 rounded-full transition cursor-pointer flex items-center justify-center ${
                        grpColor === c ? 'ring-2 ring-offset-2 ring-purple-600 scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {grpColor === c && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsGroupModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
              >
                ذخیره گروه کاری
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ADD / EDIT STAFF                                                */}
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
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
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

              {/* Workshop Selection */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  کارگاه منتسب: *
                </label>
                <select
                  value={staffWorkshopId}
                  onChange={(e) => {
                    const newWsId = e.target.value;
                    setStaffWorkshopId(newWsId);
                    // Filter groups for this workshop
                    const matching = rosterConfig.groups.filter(
                      (g) => g.workshopId === newWsId || (!g.workshopId && newWsId === workshops[0]?.id)
                    );
                    if (matching.length > 0) {
                      setStaffGroupId(matching[0].id);
                    }
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {workshops.map((w) => (
                    <option key={w.id} value={w.id}>
                      کارگاه {w.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Group Selection within this workshop */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  انتساب به گروه کاری نوبت‌کاری: *
                </label>
                <select
                  value={staffGroupId}
                  onChange={(e) => setStaffGroupId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {staffModalAvailableGroups.length === 0 ? (
                    <option value="">(هیچ گروهی در این کارگاه تعریف نشده است)</option>
                  ) : (
                    staffModalAvailableGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        گروه {g.name}
                      </option>
                    ))
                  )}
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
      {/* MODAL 4: GROUP PATTERN DESIGNER & LIBRARY MODAL                          */}
      {/* ========================================================================= */}
      <GroupPatternDesignerModal
        isOpen={isPatternDesignerOpen}
        onClose={() => {
          setIsPatternDesignerOpen(false);
          setPatternsRevision((r) => r + 1);
        }}
        targetGroup={targetGroupForPattern}
        selectedWorkshop={selectedWorkshop}
        workshops={workshops}
        allGroups={workshopGroups.length > 0 ? workshopGroups : rosterConfig.groups}
        onApplyPatternToGroup={handleApplyPatternToGroup}
        onApplyPatternToAllWorkshopGroups={handleApplyPatternToAllWorkshopGroups}
      />

      {/* In-App Confirmation Dialog (replaces window.confirm) */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center gap-3">
              <div
                className={`p-3 rounded-2xl ${
                  confirmDialog.danger
                    ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-400'
                    : 'bg-blue-100 text-blue-600 dark:bg-blue-950/80'
                }`}
              >
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  {confirmDialog.title}
                </h4>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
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
                  const cb = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  cb();
                }}
                className={`px-5 py-2 rounded-xl text-xs font-black text-white transition cursor-pointer shadow-sm ${
                  confirmDialog.danger
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {confirmDialog.confirmText || 'تایید'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-60 px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold rounded-2xl shadow-2xl flex items-center gap-2 animate-in slide-in-from-top-2 border border-slate-700 dark:border-slate-200">
          <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
