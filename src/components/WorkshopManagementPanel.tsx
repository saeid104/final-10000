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
  Sunset,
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
import { toPersianDigits, toEnglishDigits, MONTH_NAMES_FA } from '../utils/jalali';
import {
  getAllShiftPatterns,
  getShiftKindMeta,
  saveCustomShiftPattern,
  deleteCustomShiftPattern,
} from '../utils/rosterCalculator';
import { IranMobileInput, validateIranMobile } from './IranMobileInput';
import { getLicenseInfo, FREE_LIMITS, LicenseInfo } from '../utils/licenseManager';
import { VipUpgradeModal } from './VipUpgradeModal';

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
    workshops[0]?.id || ''
  );
  const selectedWorkshop =
    workshops.find((w) => w.id === selectedWorkshopId) || workshops[0] || null;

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

  // VIP License state & modal
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo>(getLicenseInfo());
  const [isVipUpgradeOpen, setIsVipUpgradeOpen] = useState(false);
  const [vipReason, setVipReason] = useState<string>('');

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

    if (licenseInfo.tier !== 'pro' && staffList.length >= FREE_LIMITS.maxStaff) {
      setVipReason(`در نسخه پایه حداکثر ${toPersianDigits(FREE_LIMITS.maxStaff)} پرسنل پشتیبانی می‌شود. برای افزودن پرسنل نامحدود، ارتقا به نسخه طلایی از کافه‌بازار لازم است.`);
      setIsVipUpgradeOpen(true);
      return;
    }

    const newStaff: WorkshopStaffMember = {
      id: `st-${Date.now()}`,
      workshopId: selectedWorkshop?.id || '',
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
      if (licenseInfo.tier !== 'pro' && workshops.length >= FREE_LIMITS.maxWorkshops) {
        setVipReason(`در نسخه رایگان حداکثر ${toPersianDigits(FREE_LIMITS.maxWorkshops)} کارگاه قابل تعریف است. برای ایجاد کارگاه‌ها و ایستگاه‌های نامحدود، ارتقا از طریق کافه‌بازار لازم است.`);
        setIsVipUpgradeOpen(true);
        return;
      }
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
    const targetWs = workshops.find((w) => w.id === wsId);
    const assignedCount = staffList.filter((s) => s.workshopId === wsId).length;

    setConfirmDialog({
      isOpen: true,
      title: 'حذف کارگاه',
      message: `آیا از حذف کامل «${targetWs?.name || ''}» اطمینان دارید؟ ${
        assignedCount > 0
          ? `تمام ${toPersianDigits(assignedCount)} نفر پرسنل و سوابق این کارگاه نیز حذف خواهند شد.`
          : ''
      }`,
      confirmText: 'حذف کارگاه',
      danger: true,
      onConfirm: () => {
        onDeleteWorkshop(wsId);
        // Also clean up groups specifically assigned to this workshop
        const updatedGroups = rosterConfig.groups.filter((g) => g.workshopId !== wsId);
        if (updatedGroups.length !== rosterConfig.groups.length) {
          onUpdateRosterConfig({
            ...rosterConfig,
            groups: updatedGroups,
          });
        }
        const remaining = workshops.filter((w) => w.id !== wsId);
        setSelectedWorkshopId(remaining.length > 0 ? remaining[0].id : '');
        showToast(
          remaining.length > 0
            ? 'کارگاه با موفقیت حذف شد.'
            : 'کارگاه حذف شد. اکنون هیچ کارگاهی در سیستم تعریف نشده است.'
        );
      },
    });
  };

  const handleDeleteAllWorkshops = () => {
    if (workshops.length === 0) return;
    setConfirmDialog({
      isOpen: true,
      title: 'حذف تمام کارگاه‌ها',
      message: `آیا از حذف کامل تمام ${toPersianDigits(workshops.length)} کارگاه اطمینان دارید؟ تمام کارگاه‌ها حذف شده و حتی یک کارگاه هم باقی نخواهد ماند.`,
      confirmText: 'حذف تمام کارگاه‌ها',
      danger: true,
      onConfirm: () => {
        workshops.forEach((w) => onDeleteWorkshop(w.id));
        setSelectedWorkshopId('');
        showToast('تمام کارگاه‌ها با موفقیت حذف شدند (هیچ کارگاهی باقی نماند).');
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
  const [grpOffsetStr, setGrpOffsetStr] = useState<string>('0');
  const [grpWorkshopId, setGrpWorkshopId] = useState<string>('all');
  const [grpStartMode, setGrpStartMode] = useState<'calendar' | 'offset'>('offset');
  const [grpStartYear, setGrpStartYear] = useState<number>(1404);
  const [grpStartMonth, setGrpStartMonth] = useState<number>(1);
  const [grpStartDay, setGrpStartDay] = useState<number>(1);
  const [grpStartShiftKind, setGrpStartShiftKind] = useState<GroupShiftKind>('DAY_12H');

  const handleOpenGroupModal = (group?: ShiftGroup) => {
    if (group) {
      setEditingGroup(group);
      setGrpName(group.name);
      setGrpColor(group.color || '#2563eb');
      const offsetVal = group.startOffsetDays !== undefined ? group.startOffsetDays : (group.patternOffset || 0);
      setGrpOffset(offsetVal);
      setGrpOffsetStr(String(offsetVal));
      setGrpWorkshopId(group.workshopId || 'all');
      if (group.startDate) {
        setGrpStartMode('calendar');
        setGrpStartYear(group.startDate.year || 1404);
        setGrpStartMonth(group.startDate.month || 1);
        setGrpStartDay(group.startDate.day || 1);
        setGrpStartShiftKind(group.startShiftKind || 'DAY_12H');
      } else {
        setGrpStartMode('offset');
        setGrpStartYear(1404);
        setGrpStartMonth(1);
        setGrpStartDay(1);
        setGrpStartShiftKind('DAY_12H');
      }
    } else {
      setEditingGroup(null);
      setGrpName('');
      setGrpColor(PRESET_COLORS[rosterConfig.groups.length % PRESET_COLORS.length]);
      setGrpOffset(0);
      setGrpOffsetStr('0');
      setGrpWorkshopId('all');
      setGrpStartMode('offset');
      setGrpStartYear(1404);
      setGrpStartMonth(1);
      setGrpStartDay(1);
      setGrpStartShiftKind('DAY_12H');
    }
    setIsGroupModalOpen(true);
  };

  const handleSaveGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grpName.trim()) {
      showToast('لطفاً نام گروه کاری را وارد کنید.');
      return;
    }

    const safeOffset = Math.max(0, isNaN(grpOffset) ? 0 : grpOffset);

    const startDateObj = grpStartMode === 'calendar'
      ? { year: grpStartYear, month: grpStartMonth, day: grpStartDay }
      : undefined;

    if (editingGroup) {
      const updatedGroups = rosterConfig.groups.map((g) => {
        if (g.id === editingGroup.id) {
          return {
            ...g,
            name: grpName.trim(),
            color: grpColor,
            workshopId: grpWorkshopId === 'all' ? undefined : grpWorkshopId,
            startOffsetDays: safeOffset,
            patternOffset: safeOffset,
            startDate: startDateObj,
            startShiftKind: grpStartMode === 'calendar' ? grpStartShiftKind : undefined,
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
        workshopId: grpWorkshopId === 'all' ? undefined : grpWorkshopId,
        patternId: '2D_2N_4OFF',
        patternOffset: safeOffset,
        startOffsetDays: safeOffset,
        startDate: startDateObj,
        startShiftKind: grpStartMode === 'calendar' ? grpStartShiftKind : undefined,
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
        showToast(
          updated.length > 0
            ? 'گروه کاری با موفقیت حذف شد.'
            : 'گروه کاری حذف شد. اکنون هیچ گروه کاری در سامانه وجود ندارد.'
        );
      },
    });
  };

  const handleDeleteAllGroups = () => {
    if (rosterConfig.groups.length === 0) return;
    setConfirmDialog({
      isOpen: true,
      title: 'حذف تمام گروه‌های کاری',
      message: `آیا از حذف کامل تمام ${toPersianDigits(rosterConfig.groups.length)} گروه کاری اطمینان دارید؟ تمام گروه‌ها حذف شده و حتی یک گروه کاری باقی نخواهد ماند.`,
      confirmText: 'حذف تمام گروه‌ها',
      danger: true,
      onConfirm: () => {
        onUpdateRosterConfig({
          ...rosterConfig,
          groups: [],
        });
        showToast('تمام گروه‌های کاری با موفقیت حذف شدند (هیچ گروهی باقی نماند).');
      },
    });
  };

  // ----------------------------------------------------
  // FULL STAFF EDIT MODAL
  // ----------------------------------------------------
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<WorkshopStaffMember | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('اپراتور');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffWorkshopId, setStaffWorkshopId] = useState('');
  const [staffGroupId, setStaffGroupId] = useState('');

  const handleOpenStaffModal = (staff: WorkshopStaffMember) => {
    setEditingStaff(staff);
    setStaffName(staff.name);
    setStaffRole(staff.role);
    setStaffPhone(staff.phone || '');
    setStaffWorkshopId(staff.workshopId || selectedWorkshop.id);
    setStaffGroupId(staff.groupId || rosterConfig.groups[0]?.id || 'group-a');
    setIsStaffModalOpen(true);
  };

  const handleSaveStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) {
      showToast('لطفاً نام پرسنل را وارد کنید.');
      return;
    }

    if (staffPhone.trim()) {
      const phoneCheck = validateIranMobile(staffPhone);
      if (!phoneCheck.isValid) {
        showToast(phoneCheck.message);
        return;
      }
    }

    if (editingStaff) {
      const updated: WorkshopStaffMember = {
        ...editingStaff,
        name: staffName.trim(),
        role: staffRole.trim() || 'پرسنل',
        workshopId: staffWorkshopId || selectedWorkshop?.id || '',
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

  const handleOpenPatternModal = (group?: ShiftGroup) => {
    setPatternTargetGroup(group || null);
    setBuilderError(null);

    // If group already has custom sequence or pattern
    if (group && group.customSequence && group.customSequence.length > 0) {
      setBuilderSequence([...group.customSequence]);
      setBuilderName(group.name ? `الگوی شیفت ${group.name}` : '');
    } else if (group && group.patternId) {
      const allP = getAllShiftPatterns();
      const match = allP.find((p) => p.id === group.patternId);
      setBuilderSequence(match ? [...match.sequence] : ['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF']);
      setBuilderName(`الگوی شیفت ${group.name}`);
    } else {
      // Start with blank clean state so user taps create their exact desired pattern
      setBuilderSequence([]);
      setBuilderName('');
    }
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

  const handleDirectApplySequenceToGroup = () => {
    if (!patternTargetGroup) return;
    if (builderSequence.length === 0) {
      setBuilderError('لطفاً با کلیک روی دکمه‌های شیفت، حداقل یک نوبت کاری یا استراحت اضافه کنید.');
      return;
    }

    const updatedGroups = rosterConfig.groups.map((g) => {
      if (g.id === patternTargetGroup.id) {
        return {
          ...g,
          customSequence: [...builderSequence],
        };
      }
      return g;
    });

    onUpdateRosterConfig({
      ...rosterConfig,
      groups: updatedGroups,
    });

    setIsPatternModalOpen(false);
    showToast(`توالی انتخابی (${toPersianDigits(builderSequence.length)} روزه) به «${patternTargetGroup.name}» اختصاص یافت.`);
  };

  const handleSaveCustomPattern = (applyToGroup: boolean = false) => {
    const trimmedName = builderName.trim();
    if (!trimmedName) {
      setBuilderError('لطفاً یک نام مشخص برای این الگو وارد کنید.');
      return;
    }

    if (builderSequence.length === 0) {
      setBuilderError('لطفاً با کلیک روی دکمه‌های شیفت، حداقل یک روز کاری یا استراحت به الگو اضافه کنید.');
      return;
    }

    const allP = getAllShiftPatterns();

    // 1. Check duplicate by exact sequence
    const duplicateSequence = allP.find(
      (p) =>
        p.sequence.length === builderSequence.length &&
        p.sequence.every((kind, idx) => kind === builderSequence[idx])
    );

    if (duplicateSequence) {
      if (applyToGroup && patternTargetGroup) {
        handleApplyPatternToTargetGroup(duplicateSequence.id, duplicateSequence.sequence, duplicateSequence.name);
        return;
      }
      const msg = `الگوی تکراری: این توالی شیفت قبلاً با نام «${duplicateSequence.name}» در الگوهای سریع ذخیره شده است.`;
      setBuilderError(msg);
      showToast(`الگوی تکراری! این توالی قبلاً در «${duplicateSequence.name}» ثبت شده است.`);
      return;
    }

    // 2. Check duplicate by name
    const duplicateName = allP.find(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );

    if (duplicateName) {
      const msg = `نام تکراری: الگویی با نام «${trimmedName}» از قبل در الگوهای سریع وجود دارد. لطفاً نام متفاوتی انتخاب کنید.`;
      setBuilderError(msg);
      showToast(`نام «${trimmedName}» قبلاً ثبت شده است. لطفاً نام دیگری بنویسید.`);
      return;
    }

    // Save as new custom pattern
    const newPatternId = `pat-custom-${Date.now()}`;
    const newPattern: CustomShiftPattern = {
      id: newPatternId,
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
    setBuilderError(null);
    showToast(`الگوی جدید «${trimmedName}» با موفقیت در الگوهای سریع ذخیره شد.`);

    if (applyToGroup && patternTargetGroup) {
      handleApplyPatternToTargetGroup(newPatternId, builderSequence, trimmedName);
    }
  };

  const handleDeleteCustomPattern = (patternId: string, patternName: string) => {
    deleteCustomShiftPattern(patternId);
    setPatternsRevision((r) => r + 1);
    showToast(`الگوی «${patternName}» از الگوهای سریع حذف شد.`);
  };

  const handleLoadPatternIntoBuilder = (p: CustomShiftPattern) => {
    setBuilderSequence([...p.sequence]);
    setBuilderName(`${p.name} (ویرایش شده)`);
    setBuilderError(null);
    showToast(`توالی الگوی «${p.name}» در طراح الگو بارگذاری شد.`);
  };

  // ----------------------------------------------------
  // DERIVED DATA FOR ACTIVE WORKSHOP
  // ----------------------------------------------------
  // Determines if a group belongs to/operates in a workshop
  const isGroupInWorkshop = (group: ShiftGroup, wsId: string) => {
    if (!group.workshopId || group.workshopId === 'all') return true;
    if (['group-a', 'group-b', 'group-c', 'group-d'].includes(group.id)) return true;
    return group.workshopId === wsId;
  };

  // Groups operating in currently selected workshop
  const currentWorkshopGroups = selectedWorkshop
    ? rosterConfig.groups.filter((g) => isGroupInWorkshop(g, selectedWorkshop.id))
    : rosterConfig.groups;

  // Unassigned staff in current workshop (staff without group or whose group was deleted)
  const unassignedStaffInWorkshop = selectedWorkshop
    ? staffList.filter(
        (s) =>
          s.workshopId === selectedWorkshop.id &&
          (!s.groupId || !rosterConfig.groups.some((g) => g.id === s.groupId))
      )
    : staffList.filter((s) => !s.groupId || !rosterConfig.groups.some((g) => g.id === s.groupId));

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

          <div className="flex items-center gap-2">
            {workshops.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteAllWorkshops}
                className="px-3 py-2 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                title="حذف کامل تمام کارگاه‌ها"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف تمام کارگاه‌ها</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleOpenWorkshopModal()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ کارگاه جدید</span>
            </button>
          </div>
        </div>

        {/* Workshop Pill Tabs Grid or Empty State */}
        {workshops.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
            <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
            <h4 className="text-sm font-black text-slate-800 dark:text-slate-200">
              هیچ کارگاهی در سیستم وجود ندارد
            </h4>
            <p className="text-xs font-bold text-slate-500 max-w-md mx-auto">
              تمام کارگاه‌ها حذف شده‌اند. برای شروع، کارگاه کاری مورد نظر خود را تعریف کنید.
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
              <button
                type="button"
                onClick={() => handleOpenWorkshopModal()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>+ تعریف اولین کارگاه</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {workshops.map((ws) => {
              const isSelected = selectedWorkshop && ws.id === selectedWorkshop.id;
              const wsStaffCount = staffList.filter((s) => s.workshopId === ws.id).length;
              const wsGroupsCount = rosterConfig.groups.filter((g) => isGroupInWorkshop(g, ws.id)).length;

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
                      <button
                        type="button"
                        onClick={() => handleDeleteWorkshopClick(ws.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                        title="حذف این کارگاه"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
        )}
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
              style={{ backgroundColor: selectedWorkshop?.color || '#2563eb' }}
            />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>
                  {selectedWorkshop
                    ? `گروه‌های کاری و اعضای مستقر در «${selectedWorkshop.name}»`
                    : 'گروه‌های کاری و اعضای پرسنل'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                برای هر گروه می‌توانید الگوی شیفت را تنظیم کرده، اعضا را اضافه، ویرایش یا حذف کنید.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleOpenPatternModal()}
              className="px-3.5 py-1.5 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-xs font-bold transition cursor-pointer hover:bg-purple-100 flex items-center gap-1.5"
              title="طراحی الگوی اختصاصی جدید و ثبت در الگوهای سریع"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>طراحی و ذخیره الگوی جدید</span>
            </button>

            {rosterConfig.groups.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteAllGroups}
                className="px-3 py-1.5 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                title="حذف کامل تمام گروه‌های کاری"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف تمام گروه‌ها</span>
              </button>
            )}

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
              هنوز گروه کاری برای این بخش تعریف نشده است.
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
              <button
                type="button"
                onClick={() => handleOpenGroupModal()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>+ تعریف گروه کاری</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {currentWorkshopGroups.map((group) => {
              const pat = allPatterns.find((p) => p.id === group.patternId) || allPatterns[0];
              const members = staffList.filter(
                (s) => s.groupId === group.id && (selectedWorkshop ? s.workshopId === selectedWorkshop.id : true)
              );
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
                        {group.startDate ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-900" title="تاریخ شمسی مبنای شروع نوبت">
                            شروع: {toPersianDigits(group.startDate.day)} {MONTH_NAMES_FA[(group.startDate.month || 1) - 1]} {toPersianDigits(group.startDate.year)}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            آفست: {toPersianDigits(group.startOffsetDays !== undefined ? group.startOffsetDays : (group.patternOffset || 0))} روز
                          </span>
                        )}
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
                        <button
                          type="button"
                          onClick={() => handleDeleteGroupClick(group.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                          title="حذف این گروه کاری"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Assigned Pattern Strip & Change Pattern Button */}
                    {(() => {
                      const hasCustomSeq = group.customSequence && group.customSequence.length > 0;
                      const activeSeq = hasCustomSeq ? group.customSequence! : pat.sequence;
                      const patternTitle = hasCustomSeq
                        ? `الگوی سفارشی (${toPersianDigits(activeSeq.length)} روزه)`
                        : pat?.name || '۲ روزکار / ۲ شب‌کار / ۴ استراحت';

                      return (
                        <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <div className="truncate">
                              <span className="text-[11px] text-slate-500 font-bold block">
                                الگوی شیفت نوبت‌کاری:
                              </span>
                              <span className="font-black text-purple-700 dark:text-purple-300 truncate block mt-0.5">
                                {patternTitle}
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

                          {/* Mini Sequence Preview */}
                          <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-700">
                            {activeSeq.slice(0, 14).map((kind, sIdx) => {
                              const isD = kind === 'DAY_12H';
                              const isE = kind === 'EVENING_8H';
                              const isN = kind === 'NIGHT_12H';
                              const is24 = kind === 'SHIFT_24H';
                              return (
                                <span
                                  key={sIdx}
                                  className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                                    isD
                                      ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                                      : isE
                                      ? 'bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-300'
                                      : isN
                                      ? 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300'
                                      : is24
                                      ? 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-300'
                                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {isD ? 'روز' : isE ? 'عصر' : isN ? 'شب' : is24 ? '۲۴س' : 'آف'}
                                </span>
                              );
                            })}
                            {activeSeq.length > 14 && (
                              <span className="text-[9px] text-slate-400">...</span>
                            )}
                          </div>
                        </div>
                      );
                    })()}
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
                            {/* Quick Group Switcher (within current workshop's groups) */}
                            <select
                              value={st.groupId}
                              onChange={(e) => handleQuickMoveGroup(st.id, e.target.value)}
                              className="text-[10px] font-bold p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 cursor-pointer"
                              title="انتقال سریع به گروه دیگر"
                            >
                              {currentWorkshopGroups.map((g) => (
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

        {/* Unassigned Staff Box (if any staff in this workshop have no valid group) */}
        {unassignedStaffInWorkshop.length > 0 && (
          <div className="mt-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-600" />
                پرسنل بدون گروه کاری در «{selectedWorkshop?.name || 'کارگاه'}» ({toPersianDigits(unassignedStaffInWorkshop.length)} نفر):
              </span>
              <span className="text-[11px] text-amber-700 dark:text-amber-300">
                لطفاً این افراد را به یکی از گروه‌های کاری منتسب کنید:
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {unassignedStaffInWorkshop.map((st) => (
                <div
                  key={st.id}
                  className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="truncate">
                    <span className="font-black text-slate-900 dark:text-white block truncate">{st.name}</span>
                    <span className="text-[10px] text-slate-400 block truncate">{st.role}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {currentWorkshopGroups.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) handleQuickMoveGroup(st.id, e.target.value);
                        }}
                        className="text-[10px] font-bold p-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-slate-700 text-amber-900 dark:text-amber-100"
                      >
                        <option value="" disabled>تخصیص به گروه...</option>
                        {currentWorkshopGroups.map((g) => (
                          <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenStaffModal(st)}
                      className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStaffClick(st.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: PATTERN DESIGNER & QUICK LIBRARY                                 */}
      {/* ========================================================================= */}
      {isPatternModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>
                  {patternTargetGroup
                    ? `تنظیم و طراحی الگوی نوبت‌کاری برای «${patternTargetGroup.name}»`
                    : 'مدیریت و طراحی الگوهای نوبت‌کاری (الگوهای سریع)'}
                </span>
              </h3>
              <button
                onClick={() => setIsPatternModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option A: Quick Pre-set & Saved Patterns */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  ۱. کتابخانه الگوهای سریع و ذخیره‌شده (انتخاب یا بارگذاری):
                </span>
                <span className="text-[11px] text-slate-400">
                  {toPersianDigits(allPatterns.length)} الگو در دسترس
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto p-1">
                {allPatterns.map((p) => {
                  const isCurrentTarget = patternTargetGroup && patternTargetGroup.patternId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border transition flex flex-col justify-between gap-2 text-xs ${
                        isCurrentTarget
                          ? 'border-purple-500 bg-purple-50/60 dark:bg-purple-950/40 ring-1 ring-purple-500/40'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-black text-slate-900 dark:text-white truncate">
                            {p.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {p.isBuiltIn ? (
                              <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold">
                                استاندارد
                              </span>
                            ) : (
                              <>
                                <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold">
                                  سفارشی
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteCustomPattern(p.id, p.name);
                                  }}
                                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                  title="حذف این الگو از الگوهای سریع"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Sequence Preview Mini Badges */}
                        <div className="flex items-center gap-1 mt-2 flex-wrap">
                          {p.sequence.slice(0, 12).map((kind, sIdx) => {
                            const isD = kind === 'DAY_12H';
                            const isE = kind === 'EVENING_8H';
                            const isN = kind === 'NIGHT_12H';
                            const is24 = kind === 'SHIFT_24H';
                            return (
                              <span
                                key={sIdx}
                                className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                                  isD
                                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                                    : isE
                                    ? 'bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-300'
                                    : isN
                                    ? 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300'
                                    : is24
                                    ? 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-300'
                                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {isD ? 'روز' : isE ? 'عصر' : isN ? 'شب' : is24 ? '۲۴س' : 'آف'}
                              </span>
                            );
                          })}
                          {p.sequence.length > 12 && (
                            <span className="text-[9px] text-slate-400">...</span>
                          )}
                          <span className="text-[10px] text-slate-400 font-medium mr-auto">
                            (چرخه {toPersianDigits(p.cycleLength)} روزه)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-200/60 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => handleLoadPatternIntoBuilder(p)}
                          className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 text-[11px] font-bold transition cursor-pointer"
                        >
                          بارگذاری در طراح
                        </button>
                        {patternTargetGroup && (
                          <button
                            type="button"
                            onClick={() => handleApplyPatternToTargetGroup(p.id, p.sequence, p.name)}
                            className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold transition cursor-pointer shadow-xs"
                          >
                            تخصیص به {patternTargetGroup.name}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Option B: Interactive Pattern Builder with Shift Buttons */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    ۲. طراحی الگوی نوبت‌کاری جدید با ضربه روی شیفت‌ها:
                  </span>
                  <span className="text-[11px] text-slate-400">
                    با ضربه زدن روی دکمه‌های زیر (روزکار، عصرکار، شب‌کار، ۲۴ساعته یا استراحت)، شیفت‌ها به ترتیب به چرخه اضافه می‌شوند.
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setBuilderSequence((prev) => prev.slice(0, -1))}
                    disabled={builderSequence.length === 0}
                    className="px-2.5 py-1 text-[11px] rounded-lg border border-slate-300 dark:border-slate-700 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
                  >
                    حذف آخرین
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuilderSequence([])}
                    disabled={builderSequence.length === 0}
                    className="px-2.5 py-1 text-[11px] rounded-lg border border-rose-200 text-rose-600 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-40"
                  >
                    پاک‌کردن کامل
                  </button>
                </div>
              </div>

              {/* Quick Template Starters */}
              <div className="flex items-center gap-1.5 flex-wrap p-2 bg-slate-100 dark:bg-slate-800/60 rounded-xl">
                <span className="text-[11px] text-slate-500 font-bold ml-1">پیش‌فرض سریع:</span>
                <button
                  type="button"
                  onClick={() => setBuilderSequence(['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF'])}
                  className="px-2 py-1 bg-white dark:bg-slate-700 rounded-lg text-[10px] font-bold border border-slate-200 dark:border-slate-600 hover:border-purple-400 cursor-pointer"
                >
                  ۲ روز / ۲ شب / ۴ آف
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderSequence(['DAY_12H', 'DAY_12H', 'EVENING_8H', 'EVENING_8H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF', 'OFF', 'OFF'])}
                  className="px-2 py-1 bg-white dark:bg-slate-700 rounded-lg text-[10px] font-bold border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300 hover:border-orange-400 cursor-pointer"
                >
                  ۲ صبح / ۲ عصر / ۲ شب / ۴ آف
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderSequence(['SHIFT_24H', 'OFF', 'OFF'])}
                  className="px-2 py-1 bg-white dark:bg-slate-700 rounded-lg text-[10px] font-bold border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:border-purple-400 cursor-pointer"
                >
                  ۲۴س کار / ۴۸س آف
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderSequence(['DAY_12H', 'DAY_12H', 'NIGHT_12H', 'NIGHT_12H', 'OFF', 'OFF'])}
                  className="px-2 py-1 bg-white dark:bg-slate-700 rounded-lg text-[10px] font-bold border border-slate-200 dark:border-slate-600 hover:border-purple-400 cursor-pointer"
                >
                  ۲ روز / ۲ شب / ۲ آف
                </button>
              </div>

              {/* Click Shift Kind Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('DAY_12H')}
                  className="p-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 border-2 border-amber-300 hover:border-amber-400 text-amber-900 dark:text-amber-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1.5 shadow-xs active:scale-95"
                >
                  <Sun className="w-5 h-5 text-amber-600" />
                  <span>+ روزکار (۱۲س)</span>
                  <span className="text-[10px] text-amber-700 font-normal">شیفت روز</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('EVENING_8H')}
                  className="p-3 rounded-xl bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 border-2 border-orange-300 hover:border-orange-400 text-orange-900 dark:text-orange-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1.5 shadow-xs active:scale-95"
                >
                  <Sunset className="w-5 h-5 text-orange-600" />
                  <span>+ عصرکار (۸س)</span>
                  <span className="text-[10px] text-orange-700 font-normal">شیفت عصر</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('NIGHT_12H')}
                  className="p-3 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 border-2 border-sky-300 hover:border-sky-400 text-sky-900 dark:text-sky-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1.5 shadow-xs active:scale-95"
                >
                  <Moon className="w-5 h-5 text-sky-600" />
                  <span>+ شب‌کار (۱۲س)</span>
                  <span className="text-[10px] text-sky-700 font-normal">شیفت شب</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('SHIFT_24H')}
                  className="p-3 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 border-2 border-purple-300 hover:border-purple-400 text-purple-900 dark:text-purple-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1.5 shadow-xs active:scale-95"
                >
                  <Clock className="w-5 h-5 text-purple-600" />
                  <span>+ شیفت ۲۴س</span>
                  <span className="text-[10px] text-purple-700 font-normal">شبانه روزی</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddShiftToSequence('OFF')}
                  className="p-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 border-2 border-slate-300 hover:border-slate-400 text-slate-800 dark:text-slate-200 text-xs font-black transition cursor-pointer flex flex-col items-center gap-1.5 shadow-xs active:scale-95"
                >
                  <Coffee className="w-5 h-5 text-slate-600" />
                  <span>+ استراحت (آف)</span>
                  <span className="text-[10px] text-slate-500 font-normal">روز تعطیل</span>
                </button>
              </div>

              {/* Sequence Display Box */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
                  <span>توالی ایجاد شده (برای حذف هر شیفت روی آن کلیک کنید):</span>
                  <span className="text-purple-600 dark:text-purple-400 font-black">
                    طول چرخه: {toPersianDigits(builderSequence.length)} روز
                  </span>
                </div>

                {builderSequence.length === 0 ? (
                  <div className="text-xs text-slate-400 py-3 text-center">
                    هنوز هیچ شیفتی انتخاب نشده است. با کلیک روی دکمه‌های بالا روزهای چرخه را بچینید.
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {builderSequence.map((k, idx) => {
                      const isDay = k === 'DAY_12H';
                      const isNight = k === 'NIGHT_12H';
                      const is24 = k === 'SHIFT_24H';
                      const isEve = k === 'EVENING_8H';

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleRemoveShiftFromSequence(idx)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-black border-2 transition cursor-pointer flex items-center gap-1 shadow-xs hover:scale-105 active:scale-95 ${
                            isDay
                              ? 'bg-amber-100 text-amber-900 border-amber-300 hover:border-rose-400'
                              : isNight
                              ? 'bg-sky-100 text-sky-900 border-sky-300 hover:border-rose-400'
                              : is24
                              ? 'bg-purple-100 text-purple-900 border-purple-300 hover:border-rose-400'
                              : isEve
                              ? 'bg-orange-100 text-orange-900 border-orange-300 hover:border-rose-400'
                              : 'bg-slate-200 text-slate-800 border-slate-300 hover:border-rose-400'
                          }`}
                          title="کلیک برای حذف این روز"
                        >
                          <span className="text-[10px] opacity-70">{toPersianDigits(idx + 1)}:</span>
                          <span>
                            {isDay ? 'روزکار' : isEve ? 'عصرکار' : isNight ? 'شب‌کار' : is24 ? '۲۴س' : 'استراحت'}
                          </span>
                          <span className="text-[10px] text-rose-500 font-bold mr-0.5">×</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Error / Feedback Message */}
              {builderError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{builderError}</span>
                </div>
              )}

              {/* Direct Apply or Save Custom Pattern */}
              <div className="space-y-3 pt-2">
                {patternTargetGroup && (
                  <div className="p-3 bg-purple-50/80 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-800 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-black text-purple-900 dark:text-purple-200 block">
                        اختصاص مستقیم همین توالی به «{patternTargetGroup.name}»
                      </span>
                      <span className="text-[11px] text-purple-700 dark:text-purple-400">
                        توالی {toPersianDigits(builderSequence.length)} روزه فوراً به این گروه اعمال شده و در تقویم و کارنامه محاسبه می‌شود.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleDirectApplySequenceToGroup}
                      disabled={builderSequence.length === 0}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-md shrink-0 disabled:opacity-40"
                    >
                      اعمال مستقیم به گروه
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    یا ذخیره با نام اختصاصی در لیست الگوهای سریع:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-7">
                      <input
                        type="text"
                        value={builderName}
                        onChange={(e) => {
                          setBuilderName(e.target.value);
                          setBuilderError(null);
                        }}
                        placeholder="مثال: الگوی ۲ صبح ۲ عصر ۲ شب ۴ آف"
                        className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800"
                      />
                    </div>

                    <div className="sm:col-span-5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveCustomPattern(false)}
                        className="flex-1 p-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition cursor-pointer text-center"
                      >
                        ذخیره در الگوها
                      </button>

                      {patternTargetGroup && (
                        <button
                          type="button"
                          onClick={() => handleSaveCustomPattern(true)}
                          className="flex-1 p-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition cursor-pointer shadow-md text-center"
                        >
                          ذخیره و اعمال
                        </button>
                      )}
                    </div>
                  </div>
                </div>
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
                  دامنه کاربری گروه:
                </label>
                <select
                  value={grpWorkshopId}
                  onChange={(e) => setGrpWorkshopId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  <option value="all">مشترک در تمام کارگاه‌ها (مانند شیفت‌های سراسری الف، ب، ج، د)</option>
                  {workshops.map((w) => (
                    <option key={w.id} value={w.id}>
                      فقط مختص کارگاه «{w.name}»
                    </option>
                  ))}
                </select>
              </div>

              {/* Group Roster Start Mode (Calendar Date vs Offset) */}
              <div className="space-y-2 p-3 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/50">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>روش تعیین شروع نوبت این گروه:</span>
                  </label>
                  <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setGrpStartMode('calendar')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                        grpStartMode === 'calendar'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      بر اساس تاریخ تقویم
                    </button>
                    <button
                      type="button"
                      onClick={() => setGrpStartMode('offset')}
                      className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                        grpStartMode === 'offset'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      آفست عددی
                    </button>
                  </div>
                </div>

                {grpStartMode === 'calendar' ? (
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] text-slate-500">
                      تاریخ شمسی که این گروه شیفت را از آن روز شروع می‌کند:
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">روز:</label>
                        <select
                          value={grpStartDay}
                          onChange={(e) => setGrpStartDay(Number(e.target.value))}
                          className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850 font-bold"
                        >
                          {Array.from({ length: 31 }).map((_, i) => (
                            <option key={i + 1} value={i + 1}>
                              {toPersianDigits(i + 1)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">ماه:</label>
                        <select
                          value={grpStartMonth}
                          onChange={(e) => setGrpStartMonth(Number(e.target.value))}
                          className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-855 font-bold"
                        >
                          {MONTH_NAMES_FA.map((m, idx) => (
                            <option key={idx + 1} value={idx + 1}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">سال:</label>
                        <select
                          value={grpStartYear}
                          onChange={(e) => setGrpStartYear(Number(e.target.value))}
                          className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850 font-bold"
                        >
                          {[1402, 1403, 1404, 1405, 1406, 1407].map((yr) => (
                            <option key={yr} value={yr}>
                              {toPersianDigits(yr)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="pt-1">
                      <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-0.5">
                        شیفت در تاریخ شروع:
                      </label>
                      <select
                        value={grpStartShiftKind}
                        onChange={(e) => setGrpStartShiftKind(e.target.value as GroupShiftKind)}
                        className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850 font-bold text-xs"
                      >
                        <option value="DAY_12H">روزکار (۱۲ ساعت)</option>
                        <option value="NIGHT_12H">شب‌کار (۱۲ ساعت)</option>
                        <option value="OFF">استراحت (OFF)</option>
                      </select>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block font-bold">
                        نوبت‌کاری به صورت خودکار از این تاریخ تقویمی با شیفت انتخابی چرخش می‌یابد.
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        آفست چرخه شیفت (تعداد روزها):
                      </label>
                      <span className="text-xs font-black text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-lg border border-blue-200 dark:border-blue-900">
                        {toPersianDigits(grpOffset)} روز
                      </span>
                    </div>

                    {/* Quick presets for standard rotating patterns */}
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '۰ روز (گروه الف)', val: 0 },
                        { label: '۲ روز (گروه د)', val: 2 },
                        { label: '۴ روز (گروه ج)', val: 4 },
                        { label: '۶ روز (گروه ب)', val: 6 },
                      ].map((preset) => (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() => {
                            setGrpOffset(preset.val);
                            setGrpOffsetStr(String(preset.val));
                          }}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition cursor-pointer ${
                            grpOffset === preset.val
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = Math.max(0, grpOffset - 1);
                          setGrpOffset(next);
                          setGrpOffsetStr(String(next));
                        }}
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-black text-lg border border-slate-300 dark:border-slate-700 cursor-pointer shadow-xs active:scale-95 transition"
                        title="کاهش یک روز"
                      >
                        -
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        value={grpOffsetStr}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const english = toEnglishDigits(raw).replace(/[^0-9]/g, '');
                          setGrpOffsetStr(english);
                          const parsed = parseInt(english, 10);
                          setGrpOffset(isNaN(parsed) ? 0 : Math.min(60, parsed));
                        }}
                        onBlur={() => {
                          setGrpOffsetStr(String(grpOffset));
                        }}
                        placeholder="0"
                        className="flex-1 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850 font-black text-center text-base text-slate-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = Math.min(60, grpOffset + 1);
                          setGrpOffset(next);
                          setGrpOffsetStr(String(next));
                        }}
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-black text-lg border border-slate-300 dark:border-slate-700 cursor-pointer shadow-xs active:scale-95 transition"
                        title="افزایش یک روز"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-relaxed">
                      جهت همپوشانی و گردش بین ۴ گروه (مثلاً گروه اول: ۰، گروه دوم: ۶، گروه سوم: ۴، گروه چهارم: ۲)
                    </span>
                  </div>
                )}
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
      {/* MODAL 4: STAFF EDIT FORM (NAME, ROLE, PHONE, WORKSHOP, GROUP)             */}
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

                <IranMobileInput
                  value={staffPhone}
                  onChange={setStaffPhone}
                  label="شماره تماس:"
                  placeholder="مثال: 09121234567"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    کارگاه محل خدمت:
                  </label>
                  <select
                    value={staffWorkshopId}
                    onChange={(e) => setStaffWorkshopId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold cursor-pointer"
                  >
                    {workshops.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    گروه کاری منتسب:
                  </label>
                  <select
                    value={staffGroupId}
                    onChange={(e) => setStaffGroupId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold cursor-pointer"
                  >
                    {rosterConfig.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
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

      {/* Bazaar VIP Upgrade Modal */}
      <VipUpgradeModal
        isOpen={isVipUpgradeOpen}
        onClose={() => setIsVipUpgradeOpen(false)}
        reasonMessage={vipReason}
        onLicenseChanged={() => setLicenseInfo(getLicenseInfo())}
      />
    </div>
  );
};
