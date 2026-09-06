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
  // Navigation: 4 Steps Workflow
  // 1: patterns, 2: groups, 3: staff, 4: workshops
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);

  // Notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Confirmation Modal
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Selected Workshop State
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>(
    workshops[0]?.id || 'ws-1'
  );
  const selectedWorkshop =
    workshops.find((w) => w.id === selectedWorkshopId) || workshops[0];

  // ==========================================
  // STEP 1: PATTERN BUILDER & LIBRARY STATE
  // ==========================================
  const [patternsRevision, setPatternsRevision] = useState(0);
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
  const [builderDesc, setBuilderDesc] = useState('');
  const [builderError, setBuilderError] = useState<string | null>(null);

  // Shift Buttons to add to sequence
  const handleAddShiftToSequence = (kind: GroupShiftKind) => {
    setBuilderSequence((prev) => [...prev, kind]);
    setBuilderError(null);
  };

  const handleRemoveShiftFromSequence = (index: number) => {
    setBuilderSequence((prev) => prev.filter((_, i) => i !== index));
    setBuilderError(null);
  };

  const handleUndoSequence = () => {
    setBuilderSequence((prev) => prev.slice(0, -1));
    setBuilderError(null);
  };

  const handleClearSequence = () => {
    setBuilderSequence([]);
    setBuilderError(null);
  };

  // Save new custom pattern
  const handleSavePatternToLibrary = () => {
    setBuilderError(null);

    if (builderSequence.length === 0) {
      setBuilderError('لطفاً حداقل یک روز شیفت (روزکار، شب‌کار یا استراحت) به الگو اضافه کنید.');
      return;
    }

    const trimmedName = builderName.trim();
    if (!trimmedName) {
      setBuilderError('لطفاً یک نام مشخص برای این الگو وارد نمایید.');
      return;
    }

    const allPatterns = getAllShiftPatterns();

    // Check duplicate by name
    const duplicateName = allPatterns.find(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicateName) {
      setBuilderError(`الگویی با نام «${duplicateName.name}» از قبل در سیستم وجود دارد. لطفاً نام متفاوتی برگزینید.`);
      return;
    }

    // Check duplicate by sequence
    const duplicateSequence = allPatterns.find(
      (p) =>
        p.sequence.length === builderSequence.length &&
        p.sequence.every((kind, idx) => kind === builderSequence[idx])
    );
    if (duplicateSequence) {
      setBuilderError(`این توالی شیفت دقیقاً با الگوی موجود «${duplicateSequence.name}» یکسان است و نیازی به ثبت مجدد ندارد.`);
      return;
    }

    const newPattern: CustomShiftPattern = {
      id: `pat-${Date.now()}`,
      name: trimmedName,
      description: builderDesc.trim() || `الگوی سفارشی ${toPersianDigits(builderSequence.length)} روزه`,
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
    setBuilderName('');
    setBuilderDesc('');
    showToast(`الگوی «${newPattern.name}» با موفقیت به کتابخانه الگوهای سریع افزوده شد.`);
  };

  const handleDeleteCustomPattern = (patternId: string, patternName: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'حذف الگوی سفارشی',
      message: `آیا از حذف الگوی «${patternName}» از کتابخانه اطمینان دارید؟`,
      confirmText: 'حذف الگو',
      danger: true,
      onConfirm: () => {
        deleteCustomShiftPattern(patternId);
        setPatternsRevision((r) => r + 1);
        showToast('الگو با موفقیت از کتابخانه حذف شد.');
      },
    });
  };

  // Quick action: Assign pattern to group and advance to Step 2
  const handleAssignPatternToGroupAndNavigate = (pattern: CustomShiftPattern, targetGroupId?: string) => {
    const groupId = targetGroupId || rosterConfig.groups[0]?.id || 'group-a';
    const updatedGroups = rosterConfig.groups.map((g) => {
      if (g.id === groupId) {
        return {
          ...g,
          patternId: pattern.id,
          customSequence: [...pattern.sequence],
        };
      }
      return g;
    });

    onUpdateRosterConfig({
      ...rosterConfig,
      groups: updatedGroups,
    });

    showToast(`الگوی «${pattern.name}» به گروه کاری اختصاص یافت.`);
    setActiveStep(2);
  };

  // ==========================================
  // STEP 2: GROUP CRUD STATE
  // ==========================================
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ShiftGroup | null>(null);
  const [grpName, setGrpName] = useState('');
  const [grpWorkshopId, setGrpWorkshopId] = useState('');
  const [grpColor, setGrpColor] = useState('#2563eb');
  const [grpPatternId, setGrpPatternId] = useState('2D_2N_4OFF');
  const [grpOffset, setGrpOffset] = useState<number>(0);

  const handleOpenGroupModal = (group?: ShiftGroup) => {
    if (group) {
      setEditingGroup(group);
      setGrpName(group.name);
      setGrpWorkshopId(group.workshopId || selectedWorkshop?.id || workshops[0]?.id || '');
      setGrpColor(group.color || '#2563eb');
      setGrpPatternId(group.patternId || '2D_2N_4OFF');
      setGrpOffset(group.startOffsetDays || group.patternOffset || 0);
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

    const allPatterns = getAllShiftPatterns();
    const selectedPattern = allPatterns.find((p) => p.id === grpPatternId);

    if (editingGroup) {
      const updatedGroups = rosterConfig.groups.map((g) => {
        if (g.id === editingGroup.id) {
          return {
            ...g,
            name: grpName.trim(),
            workshopId: grpWorkshopId || selectedWorkshop?.id,
            color: grpColor,
            patternId: grpPatternId,
            customSequence: selectedPattern ? [...selectedPattern.sequence] : g.customSequence,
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
      const newGroup: ShiftGroup = {
        id: `grp-${Date.now()}`,
        name: grpName.trim(),
        color: grpColor,
        members: [],
        workshopId: grpWorkshopId || selectedWorkshop?.id,
        patternId: grpPatternId,
        customSequence: selectedPattern ? [...selectedPattern.sequence] : undefined,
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

  // Quick 4-Group Generator
  const handleAutoCreate4Groups = () => {
    const defaultPattern = '2D_2N_4OFF';
    const newGroups: ShiftGroup[] = [
      {
        id: `grp-${selectedWorkshop.id}-a-${Date.now()}`,
        name: `گروه الف (${selectedWorkshop.name.slice(0, 10)})`,
        color: '#2563eb',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 0,
        startOffsetDays: 0,
      },
      {
        id: `grp-${selectedWorkshop.id}-b-${Date.now()}`,
        name: `گروه ب (${selectedWorkshop.name.slice(0, 10)})`,
        color: '#0d9488',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 6,
        startOffsetDays: 6,
      },
      {
        id: `grp-${selectedWorkshop.id}-c-${Date.now()}`,
        name: `گروه ج (${selectedWorkshop.name.slice(0, 10)})`,
        color: '#d97706',
        members: [],
        workshopId: selectedWorkshop.id,
        patternId: defaultPattern,
        patternOffset: 4,
        startOffsetDays: 4,
      },
      {
        id: `grp-${selectedWorkshop.id}-d-${Date.now()}`,
        name: `گروه د (${selectedWorkshop.name.slice(0, 10)})`,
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
    showToast('۴ گروه کاری استاندارد (الف، ب، ج، د) برای کارگاه ایجاد شدند.');
  };

  // ==========================================
  // STEP 3: STAFF CRUD STATE
  // ==========================================
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<WorkshopStaffMember | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('اپراتور');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffWorkshopId, setStaffWorkshopId] = useState('');
  const [staffGroupId, setStaffGroupId] = useState('');
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const [staffFilterGroup, setStaffFilterGroup] = useState('all');

  const handleOpenStaffModal = (staff?: WorkshopStaffMember) => {
    const initialWsId = staff?.workshopId || selectedWorkshop?.id || workshops[0]?.id || '';
    setStaffWorkshopId(initialWsId);

    const fallbackGroup = rosterConfig.groups[0]?.id || 'group-a';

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
    showToast(isEdit ? `مشخصات «${newStaff.name}» ویرایش شد.` : `پرسنل «${newStaff.name}» به گروه اضافه شد.`);
  };

  const handleDeleteStaffClick = (stId: string) => {
    const st = staffList.find((s) => s.id === stId);
    setConfirmDialog({
      isOpen: true,
      title: 'حذف پرسنل',
      message: `آیا از حذف «${st?.name || 'این پرسنل'}» از لیست نوبت‌کاری اطمینان دارید؟`,
      confirmText: 'حذف پرسنل',
      danger: true,
      onConfirm: () => {
        onDeleteStaff(stId);
        showToast('پرسنل با موفقیت حذف شد.');
      },
    });
  };

  // Quick change staff group
  const handleQuickChangeStaffGroup = (staffId: string, newGroupId: string) => {
    const target = staffList.find((s) => s.id === staffId);
    if (!target) return;
    const updated: WorkshopStaffMember = { ...target, groupId: newGroupId };
    onSaveStaff(updated);
    showToast(`گروه کاری «${target.name}» تغییر یافت.`);
  };

  // ==========================================
  // STEP 4: WORKSHOP CRUD STATE
  // ==========================================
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

    const targetWs = workshops.find((w) => w.id === wsId);
    const assignedStaffCount = staffList.filter((s) => s.workshopId === wsId).length;

    setConfirmDialog({
      isOpen: true,
      title: 'حذف کارگاه',
      message: `آیا از حذف کامل «${targetWs?.name || ''}» اطمینان دارید؟ (تمام ${toPersianDigits(assignedStaffCount)} پرسنل و تغییرات این کارگاه نیز حذف خواهند شد)`,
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

  // Filtered staff for Step 3
  const filteredStaffForList = staffList.filter((s) => {
    if (staffFilterGroup !== 'all' && s.groupId !== staffFilterGroup) return false;
    if (staffSearchQuery.trim()) {
      const q = staffSearchQuery.trim().toLowerCase();
      const matchName = s.name.toLowerCase().includes(q);
      const matchRole = s.role.toLowerCase().includes(q);
      if (!matchName && !matchRole) return false;
    }
    return true;
  });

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
      {/* TOP WORKFLOW STEPS NAVIGATION                                             */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-600" />
              <span>فرآیند ۴ مرحله‌ای تعریف و تنظیم ساختار نوبت‌کاری</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ترتیب پیشنهادی: تعریف الگو ◀ تعیین گروه‌ها ◀ تعریف و انداختن پرسنل در گروه ◀ انتساب به کارگاه
            </p>
          </div>
        </div>

        {/* 4 Step Buttons */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {/* Step 1 */}
          <button
            onClick={() => setActiveStep(1)}
            className={`p-3 rounded-2xl text-right transition cursor-pointer border flex items-center gap-3 ${
              activeStep === 1
                ? 'bg-purple-50 dark:bg-purple-950/50 border-purple-500 ring-2 ring-purple-400/40 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-purple-300'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                activeStep === 1
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              ۱
            </span>
            <div className="truncate">
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                الگوهای شیفت
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                طراحی با کلیک و ثبت الگوهای سریع
              </div>
            </div>
          </button>

          {/* Step 2 */}
          <button
            onClick={() => setActiveStep(2)}
            className={`p-3 rounded-2xl text-right transition cursor-pointer border flex items-center gap-3 ${
              activeStep === 2
                ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 ring-2 ring-blue-400/40 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-blue-300'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                activeStep === 2
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              ۲
            </span>
            <div className="truncate">
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                گروه‌های کاری
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                اختصاص الگو و شروع چرخه
              </div>
            </div>
          </button>

          {/* Step 3 */}
          <button
            onClick={() => setActiveStep(3)}
            className={`p-3 rounded-2xl text-right transition cursor-pointer border flex items-center gap-3 ${
              activeStep === 3
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-500 ring-2 ring-amber-400/40 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-amber-300'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                activeStep === 3
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              ۳
            </span>
            <div className="truncate">
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                اعضای پرسنل
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                تعریف پرسنل و انداختن در گروه
              </div>
            </div>
          </button>

          {/* Step 4 */}
          <button
            onClick={() => setActiveStep(4)}
            className={`p-3 rounded-2xl text-right transition cursor-pointer border flex items-center gap-3 ${
              activeStep === 4
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 ring-2 ring-emerald-400/40 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-emerald-300'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                activeStep === 4
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              ۴
            </span>
            <div className="truncate">
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                کارگاه‌ها و ایستگاه‌ها
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                تخصیص گروه‌ها به کارگاه
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* STEP 1: SHIFT PATTERN DESIGNER & LIBRARY                                  */}
      {/* ========================================================================= */}
      {activeStep === 1 && (
        <div className="space-y-5 animate-in fade-in">
          {/* Builder Section */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    سازنده سریع الگو با کلیک روی روزکاری و شب‌کاری
                  </h3>
                  <p className="text-xs text-slate-500">
                    با زدن روی کلیدهای زیر شیفت‌ها را به ترتیب به چرخه اضافه نمایید و سپس آن را در کتابخانه الگوهای سریع ذخیره کنید.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndoSequence}
                  disabled={builderSequence.length === 0}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition flex items-center gap-1 cursor-pointer"
                >
                  <Undo className="w-3.5 h-3.5" />
                  <span>حذف آخرین روز</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearSequence}
                  disabled={builderSequence.length === 0}
                  className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 transition flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>پاک‌کردن چرخه</span>
                </button>
              </div>
            </div>

            {/* Shift Kind Click Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleAddShiftToSequence('DAY_12H')}
                className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 transition cursor-pointer flex flex-col items-center justify-center gap-1 shadow-2xs group"
              >
                <Sun className="w-5 h-5 text-amber-600 group-hover:scale-110 transition" />
                <span className="font-black text-xs">+ روزکار (۱۲س)</span>
                <span className="text-[10px] text-amber-700 dark:text-amber-300">۰۷:۰۰ تا ۱۹:۰۰</span>
              </button>

              <button
                type="button"
                onClick={() => handleAddShiftToSequence('NIGHT_12H')}
                className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-300 dark:border-sky-800 text-sky-900 dark:text-sky-200 transition cursor-pointer flex flex-col items-center justify-center gap-1 shadow-2xs group"
              >
                <Moon className="w-5 h-5 text-sky-600 group-hover:scale-110 transition" />
                <span className="font-black text-xs">+ شب‌کار (۱۲س)</span>
                <span className="text-[10px] text-sky-700 dark:text-sky-300">۱۹:۰۰ تا ۰۷:۰۰</span>
              </button>

              <button
                type="button"
                onClick={() => handleAddShiftToSequence('OFF')}
                className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 transition cursor-pointer flex flex-col items-center justify-center gap-1 shadow-2xs group"
              >
                <Coffee className="w-5 h-5 text-slate-600 dark:text-slate-300 group-hover:scale-110 transition" />
                <span className="font-black text-xs">+ استراحت (OFF)</span>
                <span className="text-[10px] text-slate-500">آف ۲۴ ساعته</span>
              </button>

              <button
                type="button"
                onClick={() => handleAddShiftToSequence('SHIFT_24H')}
                className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 transition cursor-pointer flex flex-col items-center justify-center gap-1 shadow-2xs group"
              >
                <Clock className="w-5 h-5 text-emerald-600 group-hover:scale-110 transition" />
                <span className="font-black text-xs">+ شیفت ۲۴ ساعته</span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-300">شبکه‌کار ۲۴س</span>
              </button>

              <button
                type="button"
                onClick={() => handleAddShiftToSequence('EVENING_8H')}
                className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-300 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 transition cursor-pointer flex flex-col items-center justify-center gap-1 shadow-2xs group"
              >
                <Clock className="w-5 h-5 text-indigo-600 group-hover:scale-110 transition" />
                <span className="font-black text-xs">+ عصرکار (۸س)</span>
                <span className="text-[10px] text-indigo-700 dark:text-indigo-300">۱۵:۳۰ تا ۲۳:۳۰</span>
              </button>
            </div>

            {/* Visual Sequence Strip */}
            <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                <span>پیش‌نمایش توالی چرخه (برای حذف روی هر خانه کلیک کنید):</span>
                <span className="text-purple-600 dark:text-purple-400 font-black">
                  طول چرخه: {toPersianDigits(builderSequence.length)} روز
                </span>
              </div>

              {builderSequence.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 font-bold border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                  هنوز شیفتی اضافه نشده است. روی دکمه‌های بالا (روزکار، شب‌کار، استراحت) کلیک کنید.
                </div>
              ) : (
                <div className="flex items-center gap-1.5 flex-wrap overflow-x-auto p-1">
                  {builderSequence.map((kind, idx) => {
                    const meta = getShiftKindMeta(kind);
                    const isDay = kind === 'DAY_12H';
                    const isNight = kind === 'NIGHT_12H';

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleRemoveShiftFromSequence(idx)}
                        className={`p-2 rounded-xl border text-center transition cursor-pointer hover:scale-95 shadow-2xs ${
                          isDay
                            ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                            : isNight
                            ? 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700'
                            : 'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                        }`}
                        title="جهت حذف کلیک کنید"
                      >
                        <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                          روز {toPersianDigits(idx + 1)}
                        </div>
                        <div className="font-black text-xs">{meta.label}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Error Message if Duplicate or Invalid */}
            {builderError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{builderError}</span>
              </div>
            )}

            {/* Name & Save Form */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام الگوی شیفت: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={builderName}
                  onChange={(e) => {
                    setBuilderName(e.target.value);
                    setBuilderError(null);
                  }}
                  placeholder="مثلاً: ۲ روزکار / ۲ شب‌کار / ۴ استراحت"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  توضیحات و کاربرد (اختیاری):
                </label>
                <input
                  type="text"
                  value={builderDesc}
                  onChange={(e) => setBuilderDesc(e.target.value)}
                  placeholder="مثلاً: شیفت ۴ گروهی صنایع فولاد..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleSavePatternToLibrary}
                  className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>ثبت و ذخیره در الگوهای سریع</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quick Patterns Library Grid */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-purple-600" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  کتابخانه الگوهای سریع موجود ({toPersianDigits(allPatterns.length)} الگو)
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-bold">
                (جهت اختصاص به گروه، روی دکمه آبی رنگ کلیک کنید)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {allPatterns.map((pat) => {
                return (
                  <div
                    key={pat.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3 hover:border-purple-300 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            {pat.name}
                          </h4>
                          {pat.isBuiltIn ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                              سیستمی
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                              سفارشی
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {pat.description || `چرخه ${toPersianDigits(pat.cycleLength)} روزه`}
                        </p>
                      </div>

                      {!pat.isBuiltIn && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomPattern(pat.id, pat.name)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="حذف این الگوی سفارشی"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Sequence Badges */}
                    <div className="flex items-center gap-1 flex-wrap">
                      {pat.sequence.map((kind, sIdx) => {
                        const isDay = kind === 'DAY_12H';
                        const isNight = kind === 'NIGHT_12H';
                        return (
                          <span
                            key={sIdx}
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              isDay
                                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                                : isNight
                                ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {isDay ? 'روز' : isNight ? 'شب' : 'آف'}
                          </span>
                        );
                      })}
                    </div>

                    {/* Action: Assign to Group & Advance */}
                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-bold">
                        طول چرخه: {toPersianDigits(pat.cycleLength)} روز
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAssignPatternToGroupAndNavigate(pat)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-xs"
                      >
                        <span>اختصاص به گروه (گام ۲)</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STEP 2: WORK GROUPS SETUP                                                 */}
      {/* ========================================================================= */}
      {activeStep === 2 && (
        <div className="space-y-5 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    ۲. تعیین گروه‌های کاری و اختصاص الگوی شیفت
                  </h3>
                  <p className="text-xs text-slate-500">
                    گروه‌های کاری نوبت‌کاری (مانند گروه الف، ب، ج، د) را تنظیم نمایید و الگوی شیفت و آفست شروع هر گروه را مشخص کنید.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAutoCreate4Groups}
                  className="px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-bold transition cursor-pointer"
                >
                  ایجاد خودکار ۴ گروه (الف، ب، ج، د)
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenGroupModal()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ گروه کاری جدید</span>
                </button>
              </div>
            </div>

            {/* Groups Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
              {rosterConfig.groups.map((group) => {
                const pat = allPatterns.find((p) => p.id === group.patternId) || allPatterns[0];
                const groupStaff = staffList.filter((s) => s.groupId === group.id);
                const assignedWs = workshops.find((w) => w.id === group.workshopId);

                return (
                  <div
                    key={group.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: group.color || '#2563eb' }}
                        />
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            گروه {group.name}
                          </h4>
                          <span className="text-[10px] text-slate-400">
                            {assignedWs ? assignedWs.name.split('(')[0] : 'اختصاص به کل کارگاه‌ها'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenGroupModal(group)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                          title="ویرایش گروه"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {rosterConfig.groups.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteGroupClick(group.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                            title="حذف گروه"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Assigned Pattern & Offset Info */}
                    <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-bold">الگوی منتسب:</span>
                        <span className="font-black text-purple-700 dark:text-purple-300">
                          {pat.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-bold">آفست فاز چرخه:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {toPersianDigits(group.startOffsetDays || group.patternOffset || 0)} روز
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-bold">تعداد اعضای گروه:</span>
                        <span className="font-black text-blue-600">
                          {toPersianDigits(groupStaff.length)} نفر
                        </span>
                      </div>
                    </div>

                    {/* Advance to Step 3 */}
                    <div className="pt-1 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        {groupStaff.map((s) => s.name).join('، ') || 'بدون عضو'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStaffFilterGroup(group.id);
                          setActiveStep(3);
                        }}
                        className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-blue-600 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        <span>افزودن اعضا (گام ۳)</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STEP 3: STAFF MEMBERS & GROUP ASSIGNMENT                                  */}
      {/* ========================================================================= */}
      {activeStep === 3 && (
        <div className="space-y-5 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    ۳. اعضای پرسنل و انداختن در گروه‌های کاری
                  </h3>
                  <p className="text-xs text-slate-500">
                    پرسنل را تعریف نمایید، مشخصات و نام آن‌ها را ویرایش یا حذف کنید و به سادگی به گروه کاری مورد نظر منتسب سازید.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleOpenStaffModal()}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>+ افزودن پرسنل جدید</span>
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="relative">
                <input
                  type="text"
                  value={staffSearchQuery}
                  onChange={(e) => setStaffSearchQuery(e.target.value)}
                  placeholder="جستجوی پرسنل بر اساس نام یا سمت..."
                  className="w-full p-2.5 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
                <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-3" />
              </div>

              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-500 shrink-0">فیلتر گروه:</span>
                <select
                  value={staffFilterGroup}
                  onChange={(e) => setStaffFilterGroup(e.target.value)}
                  className="flex-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  <option value="all">👥 تمام گروه‌های کاری</option>
                  {rosterConfig.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      گروه {g.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Staff List Table */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-black">
                    <th className="p-3">نام و سمت</th>
                    <th className="p-3">گروه کاری منتسب</th>
                    <th className="p-3">کارگاه / ایستگاه</th>
                    <th className="p-3">شماره تماس</th>
                    <th className="p-3 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStaffForList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-400 font-bold">
                        پرسنلی یافت نشد. با کلیک روی «+ افزودن پرسنل جدید» عضو جدید اضافه کنید.
                      </td>
                    </tr>
                  ) : (
                    filteredStaffForList.map((st) => {
                      const grp = rosterConfig.groups.find((g) => g.id === st.groupId);
                      const ws = workshops.find((w) => w.id === st.workshopId);

                      return (
                        <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-slate-850 transition">
                          <td className="p-3">
                            <div className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: grp?.color || '#3b82f6' }}
                              />
                              <span>{st.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{st.role}</div>
                          </td>

                          <td className="p-3">
                            <select
                              value={st.groupId}
                              onChange={(e) => handleQuickChangeStaffGroup(st.id, e.target.value)}
                              className="p-1.5 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-xs"
                            >
                              {rosterConfig.groups.map((g) => (
                                <option key={g.id} value={g.id}>
                                  گروه {g.name}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="p-3 text-slate-600 dark:text-slate-300 font-bold">
                            {ws?.name?.split('(')[0] || 'کارگاه'}
                          </td>

                          <td className="p-3 text-slate-500 font-mono text-[11px]">
                            {st.phone || '-'}
                          </td>

                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenStaffModal(st)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                                title="ویرایش پرسنل"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStaffClick(st.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                                title="حذف پرسنل"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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

            {/* Advance to Step 4 */}
            <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500">
                مجموع کل پرسنل ثبت شده: <strong>{toPersianDigits(staffList.length)} نفر</strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveStep(4)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <span>ادامه به کارگاه‌ها (گام ۴)</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STEP 4: WORKSHOPS & STATIONS SETUP                                        */}
      {/* ========================================================================= */}
      {activeStep === 4 && (
        <div className="space-y-5 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  <Building2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    ۴. کارگاه‌ها و ایستگاه‌های عملیاتی
                  </h3>
                  <p className="text-xs text-slate-500">
                    ایستگاه‌ها، واحدها و کارگاه‌های تولیدی را تنظیم کنید و گروه‌های کاری را در کارگاه مربوطه قرار دهید.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleOpenWorkshopModal()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>+ کارگاه جدید</span>
              </button>
            </div>

            {/* Workshop Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
              {workshops.map((ws) => {
                const wsStaff = staffList.filter((s) => s.workshopId === ws.id);
                const wsGroups = rosterConfig.groups.filter(
                  (g) => g.workshopId === ws.id || (!g.workshopId && ws.id === workshops[0]?.id)
                );

                return (
                  <div
                    key={ws.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3 hover:border-emerald-300 transition"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: ws.color || '#2563eb' }}
                        />
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            {ws.name}
                          </h4>
                          {ws.managerName && (
                            <span className="text-[10px] text-slate-500">
                              مدیر: {ws.managerName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenWorkshopModal(ws)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                          title="ویرایش کارگاه"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {workshops.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteWorkshopClick(ws.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                            title="حذف کارگاه"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed">
                      {ws.description || 'واحد عملیاتی و تولید پیوسته'}
                    </p>

                    <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-bold">گروه‌های فعال در کارگاه:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {toPersianDigits(wsGroups.length)} گروه
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-bold">پرسنل حاضر در کارگاه:</span>
                        <span className="font-black text-emerald-600">
                          {toPersianDigits(wsStaff.length)} نفر
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALS                                                                    */}
      {/* ========================================================================= */}

      {/* Workshop Modal */}
      {isWorkshopModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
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
                  نام کارگاه / ایستگاه: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  placeholder="مثلاً: ایستگاه شماره ۱ (واحد فرآیند و تولید)"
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
                  placeholder="مثلاً: مهندس رضایی"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  توضیحات و ماموریت کارگاه:
                </label>
                <textarea
                  rows={2}
                  value={wsDesc}
                  onChange={(e) => setWsDesc(e.target.value)}
                  placeholder="مثلاً: خطوط اصلی تولید و بهره‌برداری پیوسته..."
                  className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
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
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer shadow-md"
                >
                  ذخیره کارگاه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Group Modal */}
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
                  placeholder="مثلاً: گروه الف، گروه ب..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  انتساب به کارگاه:
                </label>
                <select
                  value={grpWorkshopId}
                  onChange={(e) => setGrpWorkshopId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  <option value="">-- کل کارگاه‌ها --</option>
                  {workshops.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الگوی شیفت این گروه:
                </label>
                <select
                  value={grpPatternId}
                  onChange={(e) => setGrpPatternId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  {allPatterns.map((pat) => (
                    <option key={pat.id} value={pat.id}>
                      {pat.name} ({toPersianDigits(pat.cycleLength)} روزه)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  آفست شروع چرخه (تعداد روزها):
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={grpOffset}
                  onChange={(e) => setGrpOffset(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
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

      {/* Staff Modal */}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-600" />
                <span>{editingStaff ? 'ویرایش مشخصات پرسنل' : 'تعریف پرسنل جدید'}</span>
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
                  نام و نام خانوادگی پرسنل: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="مثلاً: احمدی، رضایی..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    سمت یا نقش:
                  </label>
                  <input
                    type="text"
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value)}
                    placeholder="اپراتور، سرشیفت..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    تلفن تماس:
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
                  کارگاه محل خدمت:
                </label>
                <select
                  value={staffWorkshopId}
                  onChange={(e) => setStaffWorkshopId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  {workshops.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  گروه کاری منتسب (انداختن در گروه):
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
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black cursor-pointer shadow-md"
                >
                  ذخیره پرسنل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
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
                {confirmDialog.confirmText || 'تایید'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
