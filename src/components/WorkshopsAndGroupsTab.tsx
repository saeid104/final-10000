import React, { useState, useMemo, useEffect } from 'react';
import {
  Factory,
  Users,
  Plus,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Sunset,
  Clock,
  Palmtree,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft,
  Phone,
  UserPlus,
  UserCheck,
  UserX,
  FileSpreadsheet,
  Check,
  X,
  Sliders,
  Building2,
  ShieldCheck,
  RotateCcw,
  BookOpen,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Search,
  Star,
} from 'lucide-react';
import {
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
  GroupShiftKind,
  GroupRosterConfig,
  ShiftGroup,
} from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  toPersianDigits,
  toEnglishDigits,
  getWeekdayIndex,
} from '../utils/jalali';
import {
  getGroupShiftForDate,
  getShiftKindMeta,
  getAllShiftPatterns,
  DEFAULT_ROSTER_CONFIG,
  resolveDayAttendanceForGroup,
} from '../utils/rosterCalculator';
import { getLicenseInfo, FREE_LIMITS, LicenseInfo } from '../utils/licenseManager';
import { VipUpgradeModal } from './VipUpgradeModal';
import { ShiftPatternLibraryModal } from './ShiftPatternLibraryModal';
import { DailyDutyAttendanceModal } from './DailyDutyAttendanceModal';
import { IranMobileInput, validateIranMobile } from './IranMobileInput';

interface WorkshopsAndGroupsTabProps {
  workshops: Workshop[];
  staffList: WorkshopStaffMember[];
  workshopOverrides?: WorkshopDayOverride[];
  overrides?: WorkshopDayOverride[];
  rosterConfig?: GroupRosterConfig;
  onSaveWorkshop: (workshop: Workshop) => void;
  onDeleteWorkshop: (id: string) => void;
  onSaveStaff: (staff: WorkshopStaffMember) => void;
  onDeleteStaff: (id: string) => void;
  onSaveOverride: (override: WorkshopDayOverride) => void;
  onDeleteOverride: (id: string) => void;
  onUpdateRosterConfig?: (config: GroupRosterConfig) => void;
  onOpenOfficialReport?: (workshopId?: string) => void;
}

export const WorkshopsAndGroupsTab: React.FC<WorkshopsAndGroupsTabProps> = ({
  workshops,
  staffList,
  workshopOverrides: propOverrides,
  overrides: propOverridesAlias,
  rosterConfig = DEFAULT_ROSTER_CONFIG,
  onSaveWorkshop,
  onDeleteWorkshop,
  onSaveStaff,
  onDeleteStaff,
  onSaveOverride,
  onDeleteOverride,
  onUpdateRosterConfig,
  onOpenOfficialReport,
}) => {
  const workshopOverrides = propOverrides || propOverridesAlias || [];
  const today = getTodayJalali();

  // Collapsible Accordion State
  const [expandedWorkshops, setExpandedWorkshops] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (workshops.length > 0) initial[workshops[0].id] = true;
    return initial;
  });

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'group-a': true,
    'group-b': true,
    'group-c': true,
    'group-d': true,
  });

  // Staff Quick Search & Self Highlight
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const [myStaffId, setMyStaffId] = useState<string>(() => {
    return localStorage.getItem('shiftyar_my_staff_id') || '';
  });

  const handleToggleMyProfile = (staffId: string) => {
    setMyStaffId((prev) => {
      const next = prev === staffId ? '' : staffId;
      if (next) {
        localStorage.setItem('shiftyar_my_staff_id', next);
      } else {
        localStorage.removeItem('shiftyar_my_staff_id');
      }
      return next;
    });
  };

  // Modal Triggers
  const [isPatternLibraryOpen, setIsPatternLibraryOpen] = useState(false);
  const [isDailyDutyModalOpen, setIsDailyDutyModalOpen] = useState(false);
  const [patternLibraryTargetWs, setPatternLibraryTargetWs] = useState<string>('');
  const [patternLibraryTargetGrp, setPatternLibraryTargetGrp] = useState<string>('');

  // Modals & Editing states
  const [editingWorkshop, setEditingWorkshop] = useState<Workshop | null>(null);
  const [isAddWorkshopOpen, setIsAddWorkshopOpen] = useState(false);
  const [workshopNameInput, setWorkshopNameInput] = useState('');
  const [workshopManagerInput, setWorkshopManagerInput] = useState('');
  const [workshopDescInput, setWorkshopDescInput] = useState('');
  const [workshopPatternInput, setWorkshopPatternInput] = useState('2D_2N_4OFF');
  const [workshopMinStaffInput, setWorkshopMinStaffInput] = useState<number | ''>('');
  const [selectedWorkshopFilter, setSelectedWorkshopFilter] = useState<string>('all');

  // Work Group Modal (Add / Edit Group)
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ShiftGroup | null>(null);
  const [groupNameInput, setGroupNameInput] = useState('');
  const [groupColorInput, setGroupColorInput] = useState('#2563eb');
  const [groupPatternIdInput, setGroupPatternIdInput] = useState('2D_2N_4OFF');
  const [groupOffsetInput, setGroupOffsetInput] = useState<number>(0);
  const [groupOffsetInputStr, setGroupOffsetInputStr] = useState<string>('0');

  // Staff Modal
  const [editingStaff, setEditingStaff] = useState<WorkshopStaffMember | null>(null);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [targetWorkshopForStaff, setTargetWorkshopForStaff] = useState<string>('');
  const [targetGroupForStaff, setTargetGroupForStaff] = useState<string>('group-a');
  const [staffNameInput, setStaffNameInput] = useState('');
  const [staffRoleInput, setStaffRoleInput] = useState('');
  const [staffPhoneInput, setStaffPhoneInput] = useState('');

  // Quick Pattern Editor Modal for a specific group (Clickable Steps)
  const [editingPatternGroup, setEditingPatternGroup] = useState<string | null>(null);
  const [tempPatternSequence, setTempPatternSequence] = useState<GroupShiftKind[]>([]);

  // Individual Swap / Leave Modal
  const [isSwapLeaveModalOpen, setIsSwapLeaveModalOpen] = useState(false);
  const [selectedStaffForAction, setSelectedStaffForAction] = useState<WorkshopStaffMember | null>(null);
  const [actionType, setActionType] = useState<'leave' | 'swap' | 'overtime'>('leave');
  const [actionLeaveType, setActionLeaveType] = useState<'annual' | 'sick' | 'unpaid' | 'hourly'>('annual');
  const [actionHourlyHours, setActionHourlyHours] = useState<number>(2);
  const [actionOvertimeHours, setActionOvertimeHours] = useState<number>(12);
  const [actionSwapWithStaffId, setActionSwapWithStaffId] = useState<string>('');
  const [actionDay, setActionDay] = useState<number>(today.day);
  const [actionMonth, setActionMonth] = useState<number>(today.month);
  const [actionYear, setActionYear] = useState<number>(today.year);
  const [actionNotes, setActionNotes] = useState<string>('');

  // VIP License handling & limits
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo>(getLicenseInfo());
  const [isVipUpgradeOpen, setIsVipUpgradeOpen] = useState(false);
  const [vipReason, setVipReason] = useState<string>('');

  useEffect(() => {
    const onLicenseUpdate = () => {
      setLicenseInfo(getLicenseInfo());
    };
    window.addEventListener('shiftyar_license_changed', onLicenseUpdate);
    return () => window.removeEventListener('shiftyar_license_changed', onLicenseUpdate);
  }, []);

  // Close modals safely on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSwapLeaveModalOpen) {
          setIsSwapLeaveModalOpen(false);
          setSelectedStaffForAction(null);
        }
        if (editingPatternGroup) setEditingPatternGroup(null);
        if (isAddStaffOpen) setIsAddStaffOpen(false);
        if (isAddWorkshopOpen) setIsAddWorkshopOpen(false);
        if (isGroupModalOpen) setIsGroupModalOpen(false);
        if (isDailyDutyModalOpen) setIsDailyDutyModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isSwapLeaveModalOpen,
    editingPatternGroup,
    isAddStaffOpen,
    isAddWorkshopOpen,
    isGroupModalOpen,
    isDailyDutyModalOpen,
  ]);

  const allPatterns = useMemo(() => getAllShiftPatterns(), [isPatternLibraryOpen]);

  // Toggle workshop accordion
  const toggleWorkshop = (wsId: string) => {
    setExpandedWorkshops((prev) => ({ ...prev, [wsId]: !prev[wsId] }));
  };

  // Toggle group accordion
  const toggleGroup = (grpKey: string) => {
    setExpandedGroups((prev) => ({ ...prev, [grpKey]: !prev[grpKey] }));
  };

  const handleExpandAll = (expand: boolean) => {
    const nextWs: Record<string, boolean> = {};
    const nextGrps: Record<string, boolean> = {};
    workshops.forEach((ws) => {
      nextWs[ws.id] = expand;
      rosterConfig.groups.forEach((g) => {
        nextGrps[`${ws.id}_${g.id}`] = expand;
      });
    });
    setExpandedWorkshops(nextWs);
    setExpandedGroups(nextGrps);
  };

  // Open Add Workshop
  const handleOpenAddWorkshop = () => {
    if (licenseInfo.tier !== 'pro' && workshops.length >= FREE_LIMITS.maxWorkshops) {
      setVipReason(`در نسخه رایگان حداکثر ${toPersianDigits(FREE_LIMITS.maxWorkshops)} کارگاه قابل تعریف است. برای ایجاد کارگاه‌های نامحدود و چندگانه، به نسخه طلایی (کافه بازار) ارتقا دهید.`);
      setIsVipUpgradeOpen(true);
      return;
    }
    setEditingWorkshop(null);
    setWorkshopNameInput('');
    setWorkshopManagerInput('');
    setWorkshopDescInput('');
    setWorkshopPatternInput('2D_2N_4OFF');
    setWorkshopMinStaffInput('');
    setIsAddWorkshopOpen(true);
  };

  // Open Edit Workshop
  const handleOpenEditWorkshop = (ws: Workshop, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingWorkshop(ws);
    setWorkshopNameInput(ws.name);
    setWorkshopManagerInput(ws.managerName || '');
    setWorkshopDescInput(ws.description || '');
    setWorkshopPatternInput(ws.defaultPatternId || '2D_2N_4OFF');
    setWorkshopMinStaffInput(ws.minStaffRequired !== undefined ? ws.minStaffRequired : '');
    setIsAddWorkshopOpen(true);
  };

  // Save Workshop
  const handleSaveWorkshopSubmit = () => {
    if (!workshopNameInput.trim()) return;

    const ws: Workshop = {
      id: editingWorkshop ? editingWorkshop.id : `ws-${Date.now()}`,
      name: workshopNameInput.trim(),
      managerName: workshopManagerInput.trim() || undefined,
      description: workshopDescInput.trim() || undefined,
      color: editingWorkshop?.color || '#2563eb',
      defaultPatternId: workshopPatternInput || '2D_2N_4OFF',
      minStaffRequired:
        workshopMinStaffInput !== '' && !isNaN(Number(workshopMinStaffInput)) && Number(workshopMinStaffInput) > 0
          ? Number(workshopMinStaffInput)
          : undefined,
    };

    onSaveWorkshop(ws);
    setIsAddWorkshopOpen(false);
    setEditingWorkshop(null);
  };

  // Open Add / Edit Work Group
  const handleOpenAddGroup = () => {
    setEditingGroup(null);
    setGroupNameInput(`گروه ${String.fromCharCode(65 + rosterConfig.groups.length)}`);
    setGroupColorInput('#3b82f6');
    setGroupPatternIdInput(rosterConfig.patternId || '2D_2N_4OFF');
    setGroupOffsetInput(0);
    setGroupOffsetInputStr('0');
    setIsGroupModalOpen(true);
  };

  const handleOpenEditGroup = (group: ShiftGroup, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingGroup(group);
    setGroupNameInput(group.name);
    setGroupColorInput(group.color || '#3b82f6');
    setGroupPatternIdInput(group.patternId || rosterConfig.patternId || '2D_2N_4OFF');
    const initialOff = group.startOffsetDays !== undefined ? group.startOffsetDays : (group.patternOffset || 0);
    setGroupOffsetInput(initialOff);
    setGroupOffsetInputStr(String(initialOff));
    setIsGroupModalOpen(true);
  };

  const handleSaveGroupSubmit = () => {
    if (!groupNameInput.trim()) return;

    const patternFound = allPatterns.find((p) => p.id === groupPatternIdInput);
    const patternSeq = patternFound?.sequence || rosterConfig.patternSequence;
    const safeOffset = Math.max(0, isNaN(groupOffsetInput) ? 0 : groupOffsetInput);

    if (editingGroup) {
      const updatedGroups = rosterConfig.groups.map((g) => {
        if (g.id === editingGroup.id) {
          return {
            ...g,
            name: groupNameInput.trim(),
            color: groupColorInput,
            patternId: groupPatternIdInput,
            customSequence: [...patternSeq],
            patternOffset: safeOffset,
            startOffsetDays: safeOffset,
            startDate: undefined,
          };
        }
        return g;
      });

      onUpdateRosterConfig({
        ...rosterConfig,
        groups: updatedGroups,
      });
    } else {
      const newGroup: ShiftGroup = {
        id: `grp-${Date.now()}`,
        name: groupNameInput.trim(),
        color: groupColorInput,
        members: [],
        patternId: groupPatternIdInput,
        customSequence: [...patternSeq],
        patternOffset: safeOffset,
        startOffsetDays: safeOffset,
      };

      onUpdateRosterConfig({
        ...rosterConfig,
        groups: [...rosterConfig.groups, newGroup],
      });
    }

    setIsGroupModalOpen(false);
    setEditingGroup(null);
  };

  const handleDeleteGroup = (groupId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const grp = rosterConfig.groups.find((g) => g.id === groupId);
    if (confirm(`آیا از حذف گروه کاری «${grp?.name || 'انتخاب‌شده'}» اطمینان دارید؟`)) {
      const updated = rosterConfig.groups.filter((g) => g.id !== groupId);
      onUpdateRosterConfig({
        ...rosterConfig,
        groups: updated,
      });
    }
  };

  // Open Add Staff
  const handleOpenAddStaff = (workshopId: string, groupId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (licenseInfo.tier !== 'pro' && staffList.length >= FREE_LIMITS.maxStaff) {
      setVipReason(`در نسخه رایگان حداکثر ${toPersianDigits(FREE_LIMITS.maxStaff)} پرسنل در گروه‌ها ثبت می‌شود. برای ثبت پرسنل و اعضای نامحدود، ارتقا به نسخه طلایی از کافه‌بازار الزامی است.`);
      setIsVipUpgradeOpen(true);
      return;
    }
    setEditingStaff(null);
    setTargetWorkshopForStaff(workshopId);
    setTargetGroupForStaff(groupId);
    setStaffNameInput('');
    setStaffRoleInput('اپراتور نوبت‌کار');
    setStaffPhoneInput('');
    setIsAddStaffOpen(true);
  };

  // Open Edit Staff
  const handleOpenEditStaff = (staff: WorkshopStaffMember, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingStaff(staff);
    setTargetWorkshopForStaff(staff.workshopId);
    setTargetGroupForStaff(staff.groupId);
    setStaffNameInput(staff.name);
    setStaffRoleInput(staff.role || '');
    setStaffPhoneInput(staff.phone || '');
    setIsAddStaffOpen(true);
  };

  // Save Staff
  const handleSaveStaffSubmit = () => {
    if (!staffNameInput.trim()) return;

    if (staffPhoneInput.trim()) {
      const phoneCheck = validateIranMobile(staffPhoneInput);
      if (!phoneCheck.isValid) {
        alert(phoneCheck.message);
        return;
      }
    }

    const staff: WorkshopStaffMember = {
      id: editingStaff ? editingStaff.id : `st-${Date.now()}`,
      workshopId: targetWorkshopForStaff || workshops[0]?.id || 'ws-default',
      groupId: targetGroupForStaff || rosterConfig.groups[0]?.id || 'group-a',
      name: staffNameInput.trim(),
      role: staffRoleInput.trim() || 'پرسنل نوبت‌کار',
      phone: staffPhoneInput.trim() || undefined,
    };

    onSaveStaff(staff);
    setIsAddStaffOpen(false);
    setEditingStaff(null);
  };

  // Open Pattern Library for assignment
  const handleOpenPatternLibrary = (wsId?: string, grpId?: string) => {
    setPatternLibraryTargetWs(wsId || workshops[0]?.id || '');
    setPatternLibraryTargetGrp(grpId || 'all');
    setIsPatternLibraryOpen(true);
  };

  // Group Pattern Quick Click Editor
  const handleOpenPatternEditor = (groupId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingPatternGroup(groupId);
    const grp = rosterConfig.groups.find((g) => g.id === groupId);
    const currentSeq = grp?.customSequence || rosterConfig.patternSequence;
    setTempPatternSequence([...currentSeq]);
  };

  const handleToggleStepKind = (index: number) => {
    const kinds: GroupShiftKind[] = ['DAY_12H', 'NIGHT_12H', 'OFF'];
    setTempPatternSequence((prev) => {
      const next = [...prev];
      const current = next[index];
      const nextIdx = (kinds.indexOf(current) + 1) % kinds.length;
      next[index] = kinds[nextIdx];
      return next;
    });
  };

  const handleAddStepToPattern = (kind: GroupShiftKind) => {
    setTempPatternSequence((prev) => [...prev, kind]);
  };

  const handleRemoveStepFromPattern = (index: number) => {
    if (tempPatternSequence.length <= 1) return;
    setTempPatternSequence((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveGroupPattern = () => {
    if (!editingPatternGroup || tempPatternSequence.length === 0) return;

    const updatedGroups = rosterConfig.groups.map((g) => {
      if (g.id === editingPatternGroup) {
        return {
          ...g,
          customSequence: [...tempPatternSequence],
        };
      }
      return g;
    });

    onUpdateRosterConfig({
      ...rosterConfig,
      groups: updatedGroups,
    });

    setEditingPatternGroup(null);
  };

  // Open Individual Swap / Leave Modal
  const handleOpenSwapLeave = (
    staff: WorkshopStaffMember,
    e?: React.MouseEvent,
    defaultDate?: { year: number; month: number; day: number }
  ) => {
    if (e) e.stopPropagation();
    setSelectedStaffForAction(staff);
    setActionType('leave');
    setActionLeaveType('annual');
    setActionHourlyHours(2);
    setActionOvertimeHours(12);
    setActionSwapWithStaffId('');
    setActionDay(defaultDate ? defaultDate.day : today.day);
    setActionMonth(defaultDate ? defaultDate.month : today.month);
    setActionYear(defaultDate ? defaultDate.year : today.year);
    setActionNotes('');
    setIsSwapLeaveModalOpen(true);
  };

  // Save Individual Swap / Leave
  const handleSaveActionSubmit = () => {
    if (!selectedStaffForAction) return;

    let swapPartnerName: string | undefined = undefined;
    if (actionSwapWithStaffId) {
      const partner = staffList.find((s) => s.id === actionSwapWithStaffId);
      if (partner) swapPartnerName = partner.name;
    }

    const override: WorkshopDayOverride = {
      id: `wov-${Date.now()}`,
      workshopId: selectedStaffForAction.workshopId,
      staffId: selectedStaffForAction.id,
      staffName: selectedStaffForAction.name,
      jalaliYear: Number(actionYear),
      jalaliMonth: Number(actionMonth),
      jalaliDay: Number(actionDay),
      type: actionType,
      leaveType: actionType === 'leave' ? actionLeaveType : undefined,
      hourlyLeaveHours: actionType === 'leave' && actionLeaveType === 'hourly' ? Number(actionHourlyHours) : undefined,
      overtimeHours: actionType === 'overtime' ? Number(actionOvertimeHours) : undefined,
      swapWithStaffId: actionSwapWithStaffId || undefined,
      swapWithStaffName: swapPartnerName,
      notes: actionNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onSaveOverride(override);
    setIsSwapLeaveModalOpen(false);
    setSelectedStaffForAction(null);
  };

  return (
    <div className="space-y-4 text-right">
      {/* Top Banner & Hub Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-sky-300">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                مدیریت کارگاه‌ها، گروه‌های کاری و اسامی نوبت‌کار
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تعریف کارگاه، گروه‌های کاری چندگانه، اختصاص الگوی شیفت و ثبت بلادرنگ مرخصی و جابجایی
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {/* Live Daily Duty Report Button */}
          <button
            onClick={() => setIsDailyDutyModalOpen(true)}
            className="px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>گزارش اسامی حاضرین سرکار</span>
          </button>

          {/* Pattern Library Modal Trigger */}
          <button
            onClick={() => handleOpenPatternLibrary()}
            className="px-3.5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
            <span>کتابخانه و سازنده الگوهای شیفت</span>
          </button>

          {/* Official Monthly Report Button */}
          {onOpenOfficialReport && (
            <button
              onClick={() => onOpenOfficialReport()}
              className="px-3.5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 text-white text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>تقویم ماتریسی ۳۱ روزه</span>
            </button>
          )}

          {/* Add Workshop Button */}
          <button
            onClick={handleOpenAddWorkshop}
            className="px-3.5 py-2.5 rounded-2xl bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-black shadow-md hover:opacity-90 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ کارگاه جدید</span>
          </button>
        </div>
      </div>

      {/* Global Status & Quick Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 text-xs px-1 text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold">
            🏢 کارگاه‌ها: {toPersianDigits(workshops.length)} | 👥 گروه‌ها: {toPersianDigits(rosterConfig.groups.length)} | 👤 کل پرسنل: {toPersianDigits(staffList.length)} نفر
          </span>
          {myStaffId && (
            <span className="inline-flex items-center gap-1 text-[11px] bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold border border-amber-300 dark:border-amber-800">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              پروفایل شما: {staffList.find((s) => s.id === myStaffId)?.name || 'نامشخص'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Staff Search Input */}
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={staffSearchQuery}
              onChange={(e) => setStaffSearchQuery(e.target.value)}
              placeholder="جستجوی همکار..."
              className="w-full pr-8 pl-7 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs focus:ring-1 focus:ring-blue-500 outline-none"
            />
            {staffSearchQuery && (
              <button
                onClick={() => setStaffSearchQuery('')}
                className="absolute left-2 top-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <button
            onClick={handleOpenAddGroup}
            className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>گروه جدید</span>
          </button>
          <span>•</span>
          <button
            onClick={() => handleExpandAll(true)}
            className="text-blue-600 dark:text-sky-400 hover:underline font-bold cursor-pointer shrink-0"
          >
            باز
          </button>
          <span>•</span>
          <button
            onClick={() => handleExpandAll(false)}
            className="text-slate-500 hover:underline cursor-pointer shrink-0"
          >
            بستن
          </button>
        </div>
      </div>

      {/* Workshop Filter & Switcher Bar */}
      {workshops.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          <span className="text-slate-400 font-bold shrink-0 text-[11px] ml-1">فیلتر کارگاه:</span>
          <button
            onClick={() => setSelectedWorkshopFilter('all')}
            className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer shrink-0 transition-all text-xs ${
              selectedWorkshopFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            همه کارگاه‌ها ({toPersianDigits(workshops.length)})
          </button>
          {workshops.map((ws) => {
            const isSelected = selectedWorkshopFilter === ws.id;
            const staffCount = staffList.filter((s) => s.workshopId === ws.id).length;
            return (
              <button
                key={ws.id}
                onClick={() => setSelectedWorkshopFilter(ws.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold cursor-pointer shrink-0 transition-all text-xs ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: ws.color || '#2563eb' }}
                />
                <span>{ws.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                  isSelected ? 'bg-blue-500/50 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}>
                  {toPersianDigits(staffCount)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Accordion List of Workshops */}
      <div className="space-y-3">
        {workshops
          .filter((w) => selectedWorkshopFilter === 'all' || w.id === selectedWorkshopFilter)
          .map((workshop) => {
          const isWsExpanded = expandedWorkshops[workshop.id] ?? false;
          const wsStaff = staffList.filter((s) => s.workshopId === workshop.id);

          // Calculate today's on-duty working personnel across all active shift groups in this workshop
          const targetDateObj = { year: today.year, month: today.month, day: today.day };
          let totalWorkingTodayCount = 0;
          let minStaffThreshold = workshop.minStaffRequired;
          let hasUnderstaffedGroup = false;

          rosterConfig.groups.forEach((grp) => {
            const att = resolveDayAttendanceForGroup(
              workshop.id,
              grp,
              targetDateObj,
              staffList,
              workshopOverrides,
              rosterConfig
            );
            // If group is working today (DAY, NIGHT, 24H, EVENING, etc. not OFF)
            if (att.scheduledShiftKind !== 'OFF') {
              totalWorkingTodayCount += att.workingStaff.length;
              if (minStaffThreshold && minStaffThreshold > 0 && att.workingStaff.length < minStaffThreshold) {
                hasUnderstaffedGroup = true;
              }
            }
          });

          const isUnderstaffedToday = hasUnderstaffedGroup;

          return (
            <div
              key={workshop.id}
              className={`bg-white dark:bg-slate-900 rounded-3xl border shadow-sm overflow-hidden transition-all duration-200 ${
                isUnderstaffedToday
                  ? 'border-amber-400/90 dark:border-amber-600/80 ring-1 ring-amber-400/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Workshop Accordion Header */}
              <div
                onClick={() => toggleWorkshop(workshop.id)}
                className={`p-4 sm:p-5 flex items-center justify-between cursor-pointer select-none transition-colors ${
                  isWsExpanded
                    ? 'bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/20'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-black shrink-0 shadow-sm"
                    style={{ backgroundColor: workshop.color || '#2563eb' }}
                  >
                    <Factory className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                        {workshop.name}
                      </h3>
                      {workshop.managerName && (
                        <span className="text-[11px] bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full font-bold">
                          سرپرست: {workshop.managerName}
                        </span>
                      )}
                      {(() => {
                        const pat = allPatterns.find((p) => p.id === workshop.defaultPatternId) || allPatterns[0];
                        return (
                          <span className="text-[10px] bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-sky-300 px-2 py-0.5 rounded-full font-bold border border-blue-200 dark:border-blue-800">
                            الگوی کارگاه: {pat ? pat.name.split('(')[0] : '۲ روزکار ۲ شب ۴ آف'}
                          </span>
                        );
                      })()}
                      {workshop.minStaffRequired !== undefined && workshop.minStaffRequired > 0 && (
                        <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full font-bold border border-indigo-200 dark:border-indigo-800">
                          نصاب شیفت: {toPersianDigits(workshop.minStaffRequired)} نفر
                        </span>
                      )}
                      {isUnderstaffedToday && (
                        <span className="inline-flex items-center gap-1 text-[11px] bg-amber-500 text-white font-black px-2.5 py-0.5 rounded-full shadow-sm animate-pulse">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>هشدار کسری شیفت (کمتر از حد نصاب {toPersianDigits(workshop.minStaffRequired!)} نفر)</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {workshop.description || 'واحد صنعتی و نوبت‌کاری'} • {toPersianDigits(wsStaff.length)} نفر پرسنل
                      {workshop.minStaffRequired !== undefined && workshop.minStaffRequired > 0 && (
                        <span> • حاضرین بر سر شیفت امروز: <strong className={isUnderstaffedToday ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>{toPersianDigits(totalWorkingTodayCount)} نفر</strong></span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Edit Workshop */}
                  <button
                    onClick={(e) => handleOpenEditWorkshop(workshop, e)}
                    className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    title="ویرایش نام کارگاه"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  {/* Delete Workshop */}
                  {workshops.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`آیا از حذف کارگاه «${workshop.name}» و پرسنل آن اطمینان دارید؟`)) {
                          onDeleteWorkshop(workshop.id);
                        }
                      }}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                      title="حذف کارگاه"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <div className="p-1 text-slate-400">
                    {isWsExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {/* Workshop Body (Work Groups & Staff) */}
              {isWsExpanded && (
                <div className="p-4 sm:p-5 space-y-4 bg-slate-50/40 dark:bg-slate-950/40">
                  {/* Workshop Sub-Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/60 dark:border-slate-800/60 text-xs">
                    <span className="font-black text-slate-700 dark:text-slate-300">
                      گروه‌های کاری و شیفت‌های زیرمجموعه {workshop.name}:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleOpenAddGroup}
                        className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ ایجاد گروه کاری جدید</span>
                      </button>
                      <span>•</span>
                      {onOpenOfficialReport && (
                        <button
                          onClick={() => onOpenOfficialReport(workshop.id)}
                          className="text-xs text-blue-600 dark:text-sky-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>گزارش ماهانه ۳۱ روزه این کارگاه</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Render Groups for this workshop */}
                  <div className="grid grid-cols-1 gap-3.5">
                    {rosterConfig.groups.length === 0 ? (
                      <div className="text-center py-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-slate-50/50 dark:bg-slate-800/30">
                        <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">هیچ گروه کاری در سامانه تعریف نشده است.</p>
                        <button
                          onClick={handleOpenAddGroup}
                          className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-sm"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ ایجاد اولین گروه کاری</span>
                        </button>
                      </div>
                    ) : (
                      rosterConfig.groups.map((group) => {
                      const groupKey = `${workshop.id}_${group.id}`;
                      const isGrpExpanded = expandedGroups[groupKey] ?? true;
                      const groupMembers = wsStaff.filter((s) => s.groupId === group.id);
                      const groupSequence = group.customSequence || rosterConfig.patternSequence;

                      const groupAtt = resolveDayAttendanceForGroup(
                        workshop.id,
                        group,
                        targetDateObj,
                        staffList,
                        workshopOverrides,
                        rosterConfig
                      );
                      const isGroupOnDutyToday = groupAtt.scheduledShiftKind !== 'OFF';
                      const isGroupUnderstaffed =
                        isGroupOnDutyToday &&
                        workshop.minStaffRequired !== undefined &&
                        workshop.minStaffRequired > 0 &&
                        groupAtt.workingStaff.length < workshop.minStaffRequired;

                      return (
                        <div
                          key={group.id}
                          className={`bg-white dark:bg-slate-900 rounded-2xl border shadow-xs overflow-hidden ${
                            isGroupUnderstaffed
                              ? 'border-rose-300 dark:border-rose-800/80 ring-1 ring-rose-400/30'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          {/* Group Header */}
                          <div
                            onClick={() => toggleGroup(groupKey)}
                            className="p-3.5 flex items-center justify-between cursor-pointer select-none bg-slate-50 dark:bg-slate-800/30 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition"
                          >
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                                style={{ backgroundColor: group.color || '#3b82f6' }}
                              />
                              <h4 className="text-xs sm:text-sm font-black text-slate-800 dark:text-white">
                                {group.name}
                              </h4>
                              <span className="text-[10px] bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full font-bold">
                                {toPersianDigits(groupMembers.length)} نفر
                              </span>
                              {isGroupOnDutyToday && (
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                  groupAtt.scheduledShiftKind === 'DAY_12H'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                                    : groupAtt.scheduledShiftKind === 'NIGHT_12H'
                                    ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300'
                                    : 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300'
                                }`}>
                                  شیفت امروز: {toPersianDigits(groupAtt.workingStaff.length)} حاضر
                                </span>
                              )}
                              {isGroupUnderstaffed && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 animate-pulse">
                                  <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                                  <span>کسری {toPersianDigits(workshop.minStaffRequired! - groupAtt.workingStaff.length)} نفر</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {/* Quick Pattern Config Button */}
                              <button
                                onClick={(e) => handleOpenPatternEditor(group.id, e)}
                                className="text-[11px] px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-800 dark:text-indigo-300 font-bold border border-indigo-200 dark:border-indigo-800 flex items-center gap-1 cursor-pointer"
                                title="تنظیم الگوی نوبت‌کاری با کلیک روی روزها"
                              >
                                <Sliders className="w-3 h-3" />
                                <span>الگوی شیفت ({toPersianDigits(groupSequence.length)} روزه)</span>
                              </button>

                              {/* Edit Group Info */}
                              <button
                                onClick={(e) => handleOpenEditGroup(group, e)}
                                className="p-1 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                                title="ویرایش گروه کاری"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete Group */}
                              <button
                                onClick={(e) => handleDeleteGroup(group.id, e)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                title="حذف گروه کاری"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Add Staff */}
                              <button
                                onClick={(e) => handleOpenAddStaff(workshop.id, group.id, e)}
                                className="text-[11px] px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800 flex items-center gap-1 cursor-pointer"
                              >
                                <UserPlus className="w-3 h-3" />
                                <span>+ پرسنل</span>
                              </button>

                              <div className="text-slate-400">
                                {isGrpExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </div>
                            </div>
                          </div>

                          {/* Group Content */}
                          {isGrpExpanded && (
                            <div className="p-3.5 space-y-3">
                              {/* Shift Pattern Mini Ribbon */}
                              <div className="bg-slate-100/70 dark:bg-slate-800/40 p-2 rounded-xl flex items-center justify-between text-xs">
                                <span className="text-[11px] text-slate-500 font-bold">
                                  چرخه نوبت‌کاری ({toPersianDigits(groupSequence.length)} روزه):
                                </span>
                                <div className="flex items-center gap-1 flex-wrap">
                                  {groupSequence.map((kind, idx) => {
                                    const meta = getShiftKindMeta(kind);
                                    return (
                                      <span
                                        key={idx}
                                        className="text-[10px] px-1.5 py-0.5 rounded-md font-black shadow-2xs flex items-center gap-1"
                                        style={{ backgroundColor: meta.bgColor, color: meta.textColor }}
                                      >
                                        {kind === 'DAY_12H' ? '☀️ روز' : kind === 'NIGHT_12H' ? '🌙 شب' : '🏖️ آف'}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Staff Members List */}
                              {groupMembers.length === 0 ? (
                                <div className="text-center py-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                                  <p className="text-xs text-slate-400">هنوز پرسنلی در این گروه ثبت نشده است.</p>
                                  <button
                                    onClick={() => handleOpenAddStaff(workshop.id, group.id)}
                                    className="mt-2 text-xs text-blue-600 dark:text-sky-400 font-bold hover:underline cursor-pointer"
                                  >
                                    + افزودن اولین فرد به {group.name}
                                  </button>
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {groupMembers
                                    .filter((staff) => {
                                      if (!staffSearchQuery.trim()) return true;
                                      const q = staffSearchQuery.trim().toLowerCase();
                                      return (
                                        staff.name.toLowerCase().includes(q) ||
                                        staff.role.toLowerCase().includes(q) ||
                                        (staff.phone && staff.phone.includes(q))
                                      );
                                    })
                                    .map((staff) => {
                                    // Check if staff has active override for today
                                    const staffOverrideToday = workshopOverrides.find(
                                      (o) =>
                                        o.staffId === staff.id &&
                                        o.jalaliYear === today.year &&
                                        o.jalaliMonth === today.month &&
                                        o.jalaliDay === today.day
                                    );

                                    const isMe = staff.id === myStaffId;

                                    return (
                                      <div
                                        key={staff.id}
                                        className={`p-2.5 rounded-xl border transition flex items-center justify-between gap-2 shadow-2xs ${
                                          isMe
                                            ? 'border-amber-400 dark:border-amber-600 bg-amber-50/70 dark:bg-amber-950/40 ring-1 ring-amber-400/50'
                                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 hover:border-blue-300 dark:hover:border-blue-700'
                                        }`}
                                      >
                                        <div className="min-w-0 flex items-center gap-2">
                                          {/* Star button to set/unset "My Profile" */}
                                          <button
                                            type="button"
                                            onClick={() => handleToggleMyProfile(staff.id)}
                                            className="p-1 text-slate-300 hover:text-amber-500 transition cursor-pointer"
                                            title={isMe ? 'حذف نشان من' : 'این حساب منه (علامت‌گذاری به عنوان پروفایل من)'}
                                          >
                                            <Star
                                              className={`w-3.5 h-3.5 ${
                                                isMe ? 'fill-amber-500 text-amber-500' : ''
                                              }`}
                                            />
                                          </button>
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className="text-xs font-black text-slate-800 dark:text-white truncate">
                                                {staff.name}
                                              </span>
                                              {isMe && (
                                                <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.2 rounded-md font-black shrink-0">
                                                  من
                                                </span>
                                              )}
                                              {staffOverrideToday && (
                                                <span className="text-[9px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 rounded-md font-bold shrink-0">
                                                  {staffOverrideToday.type === 'leave'
                                                    ? 'مرخصی امروز'
                                                    : staffOverrideToday.type === 'swap'
                                                    ? `جابجا (${staffOverrideToday.swapWithStaffName || 'همکار'})`
                                                    : 'اضافه‌کار'}
                                                </span>
                                              )}
                                            </div>
                                            <p className="text-[10px] text-slate-400 truncate">
                                              {staff.role} {staff.phone ? `• ${staff.phone}` : ''}
                                            </p>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                          {/* Direct Phone Call Button */}
                                          {staff.phone && (
                                            <a
                                              href={`tel:${staff.phone}`}
                                              className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition"
                                              title={`تماس مستقیم با ${staff.name}`}
                                            >
                                              <Phone className="w-3.5 h-3.5" />
                                            </a>
                                          )}

                                          {/* Individual Swap / Leave Button */}
                                          <button
                                            onClick={(e) => handleOpenSwapLeave(staff, e)}
                                            className="p-1.5 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition cursor-pointer"
                                            title="ثبت مرخصی، جابجایی یا اضافه‌کاری"
                                          >
                                            <ArrowRightLeft className="w-3.5 h-3.5" />
                                          </button>

                                          {/* Edit Staff Name */}
                                          <button
                                            onClick={(e) => handleOpenEditStaff(staff, e)}
                                            className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                                            title="ویرایش مشخصات"
                                          >
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>

                                          {/* Delete Staff */}
                                          <button
                                            onClick={() => {
                                              if (confirm(`آیا از حذف ${staff.name} اطمینان دارید؟`)) {
                                                onDeleteStaff(staff.id);
                                              }
                                            }}
                                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                            title="حذف فرد"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ----------------- MODALS ----------------- */}

      {/* Modal: Pattern Library & Builder */}
      <ShiftPatternLibraryModal
        isOpen={isPatternLibraryOpen}
        onClose={() => setIsPatternLibraryOpen(false)}
        workshops={workshops}
        rosterConfig={rosterConfig}
        onUpdateRosterConfig={onUpdateRosterConfig}
        preselectedWorkshopId={patternLibraryTargetWs}
        preselectedGroupId={patternLibraryTargetGrp}
      />

      {/* Modal: Live Attendance & Daily Duty Report */}
      <DailyDutyAttendanceModal
        isOpen={isDailyDutyModalOpen}
        onClose={() => setIsDailyDutyModalOpen(false)}
        workshops={workshops}
        staffList={staffList}
        workshopOverrides={workshopOverrides}
        rosterConfig={rosterConfig}
      />

      {/* Modal: Add/Edit Work Group */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingGroup ? `ویرایش گروه کاری «${editingGroup.name}»` : 'افزودن گروه کاری جدید'}
              </h3>
              <button
                onClick={() => setIsGroupModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  نام گروه کاری: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={groupNameInput}
                  onChange={(e) => setGroupNameInput(e.target.value)}
                  placeholder="مثال: گروه الف (A)، شیفت مکانیک ۱، نوبت الف"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                  autoFocus
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  رنگ اختصاصی گروه:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={groupColorInput}
                    onChange={(e) => setGroupColorInput(e.target.value)}
                    className="w-10 h-10 rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer p-1 bg-white dark:bg-slate-800"
                  />
                  <span className="text-xs text-slate-500 font-bold">{groupColorInput}</span>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  الگوی نوبت‌کاری منتسب به این گروه:
                </label>
                <select
                  value={groupPatternIdInput}
                  onChange={(e) => setGroupPatternIdInput(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                >
                  {allPatterns.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({toPersianDigits(p.cycleLength)} روزه)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 dark:text-slate-300 text-xs">
                    روز شروع در چرخه نوبت (Offset):
                  </label>
                  <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-lg border border-indigo-200 dark:border-indigo-900">
                    {toPersianDigits(groupOffsetInput)} روز
                  </span>
                </div>

                {/* Quick presets for 4-group shift cycles */}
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
                        setGroupOffsetInput(preset.val);
                        setGroupOffsetInputStr(String(preset.val));
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition cursor-pointer ${
                        groupOffsetInput === preset.val
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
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
                      const next = Math.max(0, groupOffsetInput - 1);
                      setGroupOffsetInput(next);
                      setGroupOffsetInputStr(String(next));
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
                    value={groupOffsetInputStr}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const english = toEnglishDigits(raw).replace(/[^0-9]/g, '');
                      setGroupOffsetInputStr(english);
                      const parsed = parseInt(english, 10);
                      setGroupOffsetInput(isNaN(parsed) ? 0 : Math.min(60, parsed));
                    }}
                    onBlur={() => {
                      setGroupOffsetInputStr(String(groupOffsetInput));
                    }}
                    placeholder="0"
                    className="flex-1 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850 font-black text-center text-base text-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.min(60, groupOffsetInput + 1);
                      setGroupOffsetInput(next);
                      setGroupOffsetInputStr(String(next));
                    }}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-black text-lg border border-slate-300 dark:border-slate-700 cursor-pointer shadow-xs active:scale-95 transition"
                    title="افزایش یک روز"
                  >
                    +
                  </button>
                </div>

                <p className="text-[10px] text-slate-400 mt-1">
                  برای شیفت‌های متناوب ۴ گروهی: گروه اول = ۰، گروه دوم = ۶، گروه سوم = ۴، گروه چهارم = ۲
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsGroupModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={handleSaveGroupSubmit}
                disabled={!groupNameInput.trim()}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black shadow-md hover:bg-indigo-500 transition disabled:opacity-50 cursor-pointer"
              >
                ذخیره گروه کاری
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Workshop */}
      {isAddWorkshopOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingWorkshop ? 'ویرایش نام و اطلاعات کارگاه' : 'افزودن کارگاه صنعتی / نوبت‌کاری جدید'}
              </h3>
              <button
                onClick={() => setIsAddWorkshopOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  نام کارگاه یا ایستگاه: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={workshopNameInput}
                  onChange={(e) => setWorkshopNameInput(e.target.value)}
                  placeholder="مثال: کارگاه شماره ۱ (واحد فرآیند و تولید)"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  نام سرپرست یا مدیر کارگاه (اختیاری):
                </label>
                <input
                  type="text"
                  value={workshopManagerInput}
                  onChange={(e) => setWorkshopManagerInput(e.target.value)}
                  placeholder="مثال: مهندس رضایی"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  توضیحات و حوزه فعالیت (اختیاری):
                </label>
                <input
                  type="text"
                  value={workshopDescInput}
                  onChange={(e) => setWorkshopDescInput(e.target.value)}
                  placeholder="مثال: خطوط اصلی تولید، تعمیرات مکانیک یا انبار قطعات"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  الگوی شیفت مبنای این کارگاه:
                </label>
                <select
                  value={workshopPatternInput}
                  onChange={(e) => setWorkshopPatternInput(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold cursor-pointer"
                >
                  {allPatterns.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.cycleLength} روزه)
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  گروه‌های این کارگاه طبق این الگوی شیفت نوبت‌بندی می‌شوند (امکان سفارشی‌سازی هر گروه نیز وجود دارد).
                </p>
              </div>

              <div className="bg-amber-50/60 dark:bg-amber-950/20 p-3 rounded-2xl border border-amber-200/80 dark:border-amber-900/50">
                <label className="font-bold text-amber-900 dark:text-amber-300 block mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  حداقل نیروی حاضر الزامی در هر شیفت (هشدار کمبود نفرات):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={workshopMinStaffInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWorkshopMinStaffInput(val === '' ? '' : Math.max(1, parseInt(val) || 1));
                    }}
                    placeholder="اختیاری - مثلاً ۲ نفر"
                    className="w-32 p-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold text-sm outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">نفر حاضر بر سر شیفت</span>
                </div>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-400/80 mt-1.5 leading-relaxed">
                  چنانچه به دلیل مرخصی یا غیبت تعداد نفرات حاضر گروه در هر شیفت کمتر از این عدد شود، نرم‌افزار به سرپرست هشدار می‌دهد.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsAddWorkshopOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={handleSaveWorkshopSubmit}
                disabled={!workshopNameInput.trim()}
                className="px-4 py-2 rounded-xl bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-black shadow-md hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
              >
                ذخیره کارگاه
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Staff */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingStaff ? 'ویرایش اطلاعات پرسنل' : 'افزودن فرد جدید به گروه کاری'}
              </h3>
              <button
                onClick={() => setIsAddStaffOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  نام و نام خانوادگی فرد: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={staffNameInput}
                  onChange={(e) => setStaffNameInput(e.target.value)}
                  placeholder="مثال: علیرضا رستمی"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    کارگاه منتسب:
                  </label>
                  <select
                    value={targetWorkshopForStaff}
                    onChange={(e) => setTargetWorkshopForStaff(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                  >
                    {workshops.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    گروه کاری (نوبت شیفت):
                  </label>
                  <select
                    value={targetGroupForStaff}
                    onChange={(e) => setTargetGroupForStaff(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                  >
                    {rosterConfig.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  سمت / نقش:
                </label>
                <input
                  type="text"
                  value={staffRoleInput}
                  onChange={(e) => setStaffRoleInput(e.target.value)}
                  placeholder="مثال: سرشیفت، اپراتور ارشد، تکنسین برق، کمک‌اپراتور"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                />
              </div>

              <IranMobileInput
                value={staffPhoneInput}
                onChange={setStaffPhoneInput}
                placeholder="مثال: 09121110001"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsAddStaffOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={handleSaveStaffSubmit}
                disabled={!staffNameInput.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black shadow-md hover:bg-emerald-500 transition disabled:opacity-50 cursor-pointer"
              >
                ذخیره پرسنل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Quick Pattern Editor by Clicking Shift Steps */}
      {editingPatternGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  تنظیم سریع الگوی نوبت‌کاری گروه {rosterConfig.groups.find((g) => g.id === editingPatternGroup)?.name}
                </h3>
                <p className="text-[11px] text-slate-400">
                  برای تغییر نوع نوبت، روی هر روز ضربه بزنید (روزکار ☀️ ⟵ شب‌کار 🌙 ⟵ استراحت 🏖️)
                </p>
              </div>
              <button
                onClick={() => setEditingPatternGroup(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Interactive Clickable Sequence */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                توالی نوبت‌های چرخه ({toPersianDigits(tempPatternSequence.length)} روزه):
              </label>

              <div className="flex flex-wrap gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 min-h-[70px] items-center">
                {tempPatternSequence.map((kind, idx) => {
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
                        {kind === 'DAY_12H' ? '☀️ روزکار' : kind === 'NIGHT_12H' ? '🌙 شب‌کار' : '🏖️ استراحت'}
                      </span>
                      {tempPatternSequence.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveStepFromPattern(idx);
                          }}
                          className="opacity-60 hover:opacity-100 hover:text-red-500 p-0.5"
                          title="حذف این روز"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add buttons */}
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-400">افزودن روز جدید:</span>
                <button
                  onClick={() => handleAddStepToPattern('DAY_12H')}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-xs font-bold cursor-pointer"
                >
                  + ☀️ روزکار
                </button>
                <button
                  onClick={() => handleAddStepToPattern('NIGHT_12H')}
                  className="px-2.5 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 text-xs font-bold cursor-pointer"
                >
                  + 🌙 شب‌کار
                </button>
                <button
                  onClick={() => handleAddStepToPattern('OFF')}
                  className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  + 🏖️ استراحت
                </button>
              </div>
            </div>

            {/* Standard Presets */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="text-[11px] font-bold text-slate-500 block">
                یا انتخاب سریع از الگوهای رایج کتابخانه:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs max-h-36 overflow-y-auto">
                {allPatterns.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => setTempPatternSequence([...preset.sequence])}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-right hover:border-blue-400 dark:hover:border-sky-500 font-bold transition text-[11px] cursor-pointer text-slate-800 dark:text-slate-200"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setEditingPatternGroup(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={handleSaveGroupPattern}
                className="px-4 py-2 rounded-xl bg-blue-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-black shadow-md hover:opacity-90 transition cursor-pointer"
              >
                ذخیره الگوی این گروه
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Individual Member Swap / Leave */}
      {isSwapLeaveModalOpen && selectedStaffForAction && (
        <div
          onClick={() => {
            setIsSwapLeaveModalOpen(false);
            setSelectedStaffForAction(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-3.5 text-right my-auto max-h-[92vh] flex flex-col"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 flex-shrink-0">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  ثبت مرخصی، جابجایی یا اضافه‌کاری برای «{selectedStaffForAction.name}»
                </h3>
                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                  ✓ تغییرات بدون به‌هم‌ریختن چرخه اصلی گروه کاری در تقویم و گزارش روزانه ثبت می‌شوند.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSwapLeaveModalOpen(false);
                  setSelectedStaffForAction(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition"
                title="بستن پنجره"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs flex-1 overflow-y-auto pr-1 pl-1">
              {/* Action Type: Leave / Swap / Overtime */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setActionType('leave')}
                  className={`py-2 rounded-xl font-black text-xs transition cursor-pointer ${
                    actionType === 'leave'
                      ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  مرخصی
                </button>
                <button
                  type="button"
                  onClick={() => setActionType('swap')}
                  className={`py-2 rounded-xl font-black text-xs transition cursor-pointer ${
                    actionType === 'swap'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-sky-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  جابجایی شیفت
                </button>
                <button
                  type="button"
                  onClick={() => setActionType('overtime')}
                  className={`py-2 rounded-xl font-black text-xs transition cursor-pointer ${
                    actionType === 'overtime'
                      ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  اضافه‌کاری
                </button>
              </div>

              {/* Target Date with Visual Monthly Calendar Grid & Shift status */}
              {(() => {
                const daysInActionM = getDaysInJalaliMonth(actionYear, actionMonth);
                const firstDayWd = getWeekdayIndex({ year: actionYear, month: actionMonth, day: 1 });
                const staffGroup = selectedStaffForAction
                  ? rosterConfig.groups.find((g) => g.id === selectedStaffForAction.groupId)
                  : undefined;
                const scheduledShiftOnActionDate =
                  selectedStaffForAction && staffGroup
                    ? getGroupShiftForDate(rosterConfig, staffGroup, {
                        year: Number(actionYear),
                        month: Number(actionMonth),
                        day: Number(actionDay),
                      })
                    : 'OFF';

                const existingOverrideOnActionDate = selectedStaffForAction
                  ? workshopOverrides.find(
                      (o) =>
                        o.staffId === selectedStaffForAction.id &&
                        Number(o.jalaliYear) === Number(actionYear) &&
                        Number(o.jalaliMonth) === Number(actionMonth) &&
                        Number(o.jalaliDay) === Number(actionDay)
                    )
                  : undefined;

                const staffAllRegisteredOverrides = selectedStaffForAction
                  ? workshopOverrides.filter((o) => o.staffId === selectedStaffForAction.id)
                  : [];

                return (
                  <div className="space-y-2.5">
                    {/* Visual Month Calendar Picker Box */}
                    <div className="bg-slate-50 dark:bg-slate-800/70 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                      {/* Calendar Header with navigation and selectors */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                          <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                            انتخاب تاریخ از تقویم:
                          </span>
                        </div>

                        {/* Month & Year Controls */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (actionMonth === 1) {
                                const newY = actionYear - 1;
                                const newM = 12;
                                setActionYear(newY);
                                setActionMonth(newM);
                                const maxD = getDaysInJalaliMonth(newY, newM);
                                if (actionDay > maxD) setActionDay(maxD);
                              } else {
                                const newM = actionMonth - 1;
                                setActionMonth(newM);
                                const maxD = getDaysInJalaliMonth(actionYear, newM);
                                if (actionDay > maxD) setActionDay(maxD);
                              }
                            }}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                            title="ماه قبل"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>

                          <select
                            value={actionMonth}
                            onChange={(e) => {
                              const m = parseInt(e.target.value, 10);
                              setActionMonth(m);
                              const maxD = getDaysInJalaliMonth(actionYear, m);
                              if (actionDay > maxD) setActionDay(maxD);
                            }}
                            className="p-1 text-[11px] font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 cursor-pointer"
                          >
                            {MONTH_NAMES_FA.map((m, idx) => (
                              <option key={idx} value={idx + 1}>
                                {m}
                              </option>
                            ))}
                          </select>

                          <select
                            value={actionYear}
                            onChange={(e) => {
                              const y = parseInt(e.target.value, 10);
                              setActionYear(y);
                              const maxD = getDaysInJalaliMonth(y, actionMonth);
                              if (actionDay > maxD) setActionDay(maxD);
                            }}
                            className="p-1 text-[11px] font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 cursor-pointer"
                          >
                            {[1403, 1404, 1405, 1406, 1407, 1408].map((y) => (
                              <option key={y} value={y}>
                                {toPersianDigits(y)}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              if (actionMonth === 12) {
                                const newY = actionYear + 1;
                                const newM = 1;
                                setActionYear(newY);
                                setActionMonth(newM);
                                const maxD = getDaysInJalaliMonth(newY, newM);
                                if (actionDay > maxD) setActionDay(maxD);
                              } else {
                                const newM = actionMonth + 1;
                                setActionMonth(newM);
                                const maxD = getDaysInJalaliMonth(actionYear, newM);
                                if (actionDay > maxD) setActionDay(maxD);
                              }
                            }}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                            title="ماه بعد"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Weekday headers */}
                      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 dark:text-slate-500">
                        {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map((w, idx) => (
                          <div key={idx} className="py-0.5">{w}</div>
                        ))}
                      </div>

                      {/* Day cells grid */}
                      <div className="grid grid-cols-7 gap-1">
                        {/* Empty padding cells for start of month */}
                        {Array.from({ length: firstDayWd }).map((_, idx) => (
                          <div key={`empty-${idx}`} className="h-9 rounded-lg bg-transparent pointer-events-none" />
                        ))}

                        {/* Month Days */}
                        {Array.from({ length: daysInActionM }).map((_, idx) => {
                          const d = idx + 1;
                          const isSelected = d === actionDay;
                          const isToday =
                            d === today.day &&
                            actionMonth === today.month &&
                            actionYear === today.year;

                          const dayShift = staffGroup
                            ? getGroupShiftForDate(rosterConfig, staffGroup, {
                                year: actionYear,
                                month: actionMonth,
                                day: d,
                              })
                            : 'OFF';

                          const dayOverride = selectedStaffForAction
                            ? workshopOverrides.find(
                                (o) =>
                                  o.staffId === selectedStaffForAction.id &&
                                  Number(o.jalaliYear) === Number(actionYear) &&
                                  Number(o.jalaliMonth) === Number(actionMonth) &&
                                  Number(o.jalaliDay) === Number(d)
                              )
                            : undefined;

                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setActionDay(d)}
                              className={`h-10 rounded-lg p-0.5 flex flex-col items-center justify-between text-center transition cursor-pointer relative border ${
                                isSelected
                                  ? 'border-blue-600 dark:border-sky-400 bg-blue-100/70 dark:bg-sky-950 text-blue-900 dark:text-sky-200 ring-2 ring-blue-500/40 shadow-xs'
                                  : isToday
                                  ? 'border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/20 text-slate-800 dark:text-slate-100'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-300'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full px-0.5 text-[10px]">
                                <span className={`font-black ${isSelected ? 'text-blue-900 dark:text-white' : ''}`}>
                                  {toPersianDigits(d)}
                                </span>
                                <span className="text-[8px]">
                                  {dayShift === 'DAY_12H' ? '☀️' : dayShift === 'NIGHT_12H' ? '🌙' : '🏖️'}
                                </span>
                              </div>

                              {/* Active override pill or shift mini label */}
                              {dayOverride ? (
                                <span
                                  className={`text-[7px] px-1 rounded font-black truncate w-full ${
                                    dayOverride.type === 'leave'
                                      ? 'bg-rose-500 text-white'
                                      : dayOverride.type === 'swap'
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-amber-500 text-white'
                                  }`}
                                >
                                  {dayOverride.type === 'leave' ? 'مرخصی' : dayOverride.type === 'swap' ? 'جابجا' : 'اضافه'}
                                </span>
                              ) : (
                                <span className="text-[7px] text-slate-400 font-bold truncate">
                                  {dayShift === 'DAY_12H' ? 'روزکار' : dayShift === 'NIGHT_12H' ? 'شب‌کار' : 'استراحت'}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Quick Shortcuts */}
                      <div className="flex items-center gap-1.5 pt-1 overflow-x-auto text-[11px]">
                        <span className="text-slate-400 font-bold text-[10px] shrink-0">میانبرها:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setActionYear(today.year);
                            setActionMonth(today.month);
                            setActionDay(today.day);
                          }}
                          className={`px-2 py-0.5 rounded-lg border font-bold transition cursor-pointer shrink-0 ${
                            actionDay === today.day && actionMonth === today.month && actionYear === today.year
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-sky-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          امروز ({WEEKDAY_NAMES_FA[getWeekdayIndex(today)]} {toPersianDigits(today.day)})
                        </button>
                        {/* Tomorrow shortcut */}
                        {(() => {
                          const daysInM = getDaysInJalaliMonth(today.year, today.month);
                          const tomorrowDay = today.day + 1 <= daysInM ? today.day + 1 : 1;
                          const tomorrowMonth =
                            today.day + 1 <= daysInM ? today.month : today.month === 12 ? 1 : today.month + 1;
                          const tomorrowYear =
                            today.day + 1 > daysInM && today.month === 12 ? today.year + 1 : today.year;
                          const tomorrowObj = { year: tomorrowYear, month: tomorrowMonth, day: tomorrowDay };
                          const tomorrowW = WEEKDAY_NAMES_FA[getWeekdayIndex(tomorrowObj)];

                          return (
                            <button
                              key="tomorrow"
                              type="button"
                              onClick={() => {
                                setActionYear(tomorrowYear);
                                setActionMonth(tomorrowMonth);
                                setActionDay(tomorrowDay);
                              }}
                              className={`px-2 py-0.5 rounded-lg border font-bold transition cursor-pointer shrink-0 ${
                                actionDay === tomorrowDay && actionMonth === tomorrowMonth && actionYear === tomorrowYear
                                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-sky-300'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              فردا ({tomorrowW} {toPersianDigits(tomorrowDay)})
                            </button>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Selected Day Status & Shift Card */}
                    <div
                      className={`p-3 rounded-2xl border transition ${
                        scheduledShiftOnActionDate === 'DAY_12H'
                          ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60'
                          : scheduledShiftOnActionDate === 'NIGHT_12H'
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-900/60'
                          : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">
                            {scheduledShiftOnActionDate === 'DAY_12H'
                              ? '☀️'
                              : scheduledShiftOnActionDate === 'NIGHT_12H'
                              ? '🌙'
                              : '🏖️'}
                          </span>
                          <div>
                            <div className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                              <span>
                                {WEEKDAY_NAMES_FA[getWeekdayIndex({ year: actionYear, month: actionMonth, day: actionDay })]}
                              </span>
                              <span>
                                {toPersianDigits(actionDay)} {MONTH_NAMES_FA[actionMonth - 1]} {toPersianDigits(actionYear)}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                ({staffGroup?.name || 'گروه'})
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                              شیفت رسمی گروه در این روز:{' '}
                              <strong className="font-black text-slate-900 dark:text-white">
                                {scheduledShiftOnActionDate === 'DAY_12H'
                                  ? 'روزکار (۱۲ ساعته ۰۷:۰۰ الی ۱۹:۰۰)'
                                  : scheduledShiftOnActionDate === 'NIGHT_12H'
                                  ? 'شب‌کار (۱۲ ساعته ۱۹:۰۰ الی ۰۷:۰۰)'
                                  : 'استراحت / آف'}
                              </strong>
                            </p>
                          </div>
                        </div>

                        {/* If an override already exists on this day, provide delete action */}
                        {existingOverrideOnActionDate && (
                          <button
                            type="button"
                            onClick={() => onDeleteOverride(existingOverrideOnActionDate.id)}
                            className="px-2 py-1 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 hover:bg-rose-200 dark:hover:bg-rose-900 rounded-xl font-black text-[10px] flex items-center gap-1 cursor-pointer shrink-0 transition"
                            title="حذف تغییر ثبت‌شده و بازگشت به روال عادی شیفت"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>حذف تغییر این روز</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Leave specific fields */}
              {actionType === 'leave' && (
                <div className="space-y-3">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">نوع مرخصی:</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'annual', label: 'استحقاقی' },
                        { id: 'sick', label: 'استعلاجی' },
                        { id: 'unpaid', label: 'بدون حقوق' },
                        { id: 'hourly', label: 'ساعتی' },
                      ].map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setActionLeaveType(l.id as any)}
                          className={`p-2 rounded-xl border font-bold transition cursor-pointer text-right ${
                            actionLeaveType === l.id
                              ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {actionLeaveType === 'hourly' && (
                    <div>
                      <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        مدت زمان مرخصی ساعتی (ساعت):
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={actionHourlyHours}
                        onChange={(e) => setActionHourlyHours(parseInt(e.target.value, 10) || 1)}
                        className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                      />
                    </div>
                  )}

                  {/* Substitute selection during Leave */}
                  <div className="bg-rose-50/60 dark:bg-rose-950/20 p-3 rounded-2xl border border-rose-200 dark:border-rose-900/50 space-y-1.5">
                    <label className="font-black text-rose-900 dark:text-rose-300 block">
                      تعیین همکار جانشین برای این روز مرخصی (پوشش شیفت):
                    </label>
                    <p className="text-[11px] text-rose-700 dark:text-rose-400">
                      چه کسی در این روز به جای {selectedStaffForAction.name} در شیفت حاضر می‌شود؟
                    </p>
                    <select
                      value={actionSwapWithStaffId}
                      onChange={(e) => setActionSwapWithStaffId(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                    >
                      <option value="">-- بدون جانشین (کسری شیفت / مرخصی عادی) --</option>
                      {staffList
                        .filter((s) => s.id !== selectedStaffForAction.id)
                        .map((s) => {
                          const grp = rosterConfig.groups.find((g) => g.id === s.groupId);
                          const targetDateShift = grp
                            ? getGroupShiftForDate(rosterConfig, grp, {
                                year: Number(actionYear),
                                month: Number(actionMonth),
                                day: Number(actionDay),
                              })
                            : 'OFF';
                          const isOff = targetDateShift === 'OFF';
                          const statusTag = isOff ? '🏖️ آف و استراحت (پیشنهادی)' : targetDateShift === 'DAY_12H' ? '☀️ روزکار' : '🌙 شب‌کار';

                          return (
                            <option key={s.id} value={s.id}>
                              {isOff ? '★ ' : ''}{s.name} ({s.role} - {grp?.name}) ⟵ {statusTag}
                            </option>
                          );
                        })}
                    </select>
                    {actionSwapWithStaffId && (
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                        ✓ همکار جانشین به جای {selectedStaffForAction.name} به عنوان حاضر در گزارش شیفت درج خواهد شد.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Swap specific fields: Select Substitute colleague */}
              {actionType === 'swap' && (
                <div className="space-y-2">
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    همکار جانشین (چه کسی در این روز به جای {selectedStaffForAction.name} می‌آید؟):
                  </label>
                  <select
                    value={actionSwapWithStaffId}
                    onChange={(e) => setActionSwapWithStaffId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                  >
                    <option value="">-- انتخاب همکار جانشین از پرسنل کارگاه --</option>
                    {staffList
                      .filter((s) => s.id !== selectedStaffForAction.id)
                      .map((s) => {
                        const grp = rosterConfig.groups.find((g) => g.id === s.groupId);
                        const targetDateShift = grp
                          ? getGroupShiftForDate(rosterConfig, grp, {
                              year: Number(actionYear),
                              month: Number(actionMonth),
                              day: Number(actionDay),
                            })
                          : 'OFF';
                        const isOff = targetDateShift === 'OFF';
                        const statusTag = isOff ? '🏖️ آف و استراحت (پیشنهادی)' : targetDateShift === 'DAY_12H' ? '☀️ روزکار' : '🌙 شب‌کار';

                        return (
                          <option key={s.id} value={s.id}>
                            {isOff ? '★ ' : ''}{s.name} ({s.role} - {grp?.name}) ⟵ {statusTag}
                          </option>
                        );
                      })}
                  </select>
                  <p className="text-[10px] text-blue-600 dark:text-sky-400">
                    💡 با انتخاب جانشین، نام این همکار به صورت خودکار به عنوان حاضر در گزارش شیفت ثبت شده و نیازی به تغییر الگوی گروه کاری نیست.
                  </p>
                </div>
              )}

              {/* Overtime specific fields */}
              {actionType === 'overtime' && (
                <div className="space-y-2">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      میزان ساعت اضافه‌کاری:
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { hours: 6, label: '۶ ساعت' },
                        { hours: 12, label: '۱۲ ساعت (شیفت کامل)' },
                        { hours: 4, label: '۴ ساعت' },
                      ].map((item) => (
                        <button
                          key={item.hours}
                          type="button"
                          onClick={() => setActionOvertimeHours(item.hours)}
                          className={`p-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                            actionOvertimeHours === item.hours
                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      تعداد ساعت دلخواه:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={actionOvertimeHours}
                      onChange={(e) => setActionOvertimeHours(parseInt(e.target.value, 10) || 1)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold"
                    />
                  </div>
                  <p className="text-[10px] text-amber-600 dark:text-amber-400">
                    💡 پرسنل به همراه برچسب «اضافه‌کار» در گزارش حاضرین امروز ثبت می‌شود.
                  </p>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  توضیحات و علت (اختیاری):
                </label>
                <input
                  type="text"
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  placeholder="مثال: هماهنگ شده با سرشیفت، امور پزشکی یا تعویض نوبت"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                />
              </div>

              {/* Registered Overrides History for this staff member */}
              {(() => {
                const staffOverrides = workshopOverrides.filter((o) => o.staffId === selectedStaffForAction.id);
                if (staffOverrides.length === 0) return null;

                return (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-black text-slate-700 dark:text-slate-300">
                      <span>تغییرات ثبت‌شده قبلی برای این پرسنل ({toPersianDigits(staffOverrides.length)} مورد):</span>
                    </div>
                    <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
                      {staffOverrides.map((ov) => (
                        <div
                          key={ov.id}
                          className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-[10px]"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-blue-700 dark:text-sky-300">
                              {toPersianDigits(ov.jalaliYear)}/{toPersianDigits(ov.jalaliMonth)}/{toPersianDigits(ov.jalaliDay)}
                            </span>
                            <span className="font-bold">
                              {ov.type === 'leave'
                                ? `مرخصی (${ov.swapWithStaffName ? `جانشین: ${ov.swapWithStaffName}` : 'عادی'})`
                                : ov.type === 'swap'
                                ? `جابجا با ${ov.swapWithStaffName || 'همکار'}`
                                : `اضافه‌کار (${ov.overtimeHours || 12}س)`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteOverride(ov.id)}
                            className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md cursor-pointer transition"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 flex-shrink-0 bg-white dark:bg-slate-900">
              <button
                type="button"
                onClick={() => {
                  setIsSwapLeaveModalOpen(false);
                  setSelectedStaffForAction(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition cursor-pointer"
              >
                انصراف و بازگشت
              </button>
              <button
                type="button"
                onClick={handleSaveActionSubmit}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md transition cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>ثبت و بازگشت به کارگاه</span>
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
