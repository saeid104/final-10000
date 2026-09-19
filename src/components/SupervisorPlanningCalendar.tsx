import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar,
  Users,
  Plus,
  ArrowRightLeft,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sparkles,
  UserCheck,
  UserX,
  FileSpreadsheet,
  Printer,
  X,
  Eye,
  Bus,
  Share2,
  Copy,
  Sliders,
  HelpCircle,
  Factory,
  Building2,
  Edit2,
  Trash2,
  PhoneCall,
  ShieldCheck,
  Palmtree,
  RefreshCw,
} from 'lucide-react';
import {
  ShiftProfile,
  DayOverride,
  GroupRosterConfig,
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
} from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  jalaliToGregorian,
  toPersianDigits,
} from '../utils/jalali';
import { getHolidayForDay } from '../utils/holidays';
import {
  prepareWorkshopOverridesForSave,
  cleanAndReconcileWorkshopOverrides,
  findRelatedWorkshopOverrideIdsToDelete,
} from '../utils/overrideIntegrity';
import { getGroupShiftForDate, getShiftKindMeta, DEFAULT_ROSTER_CONFIG } from '../utils/rosterCalculator';
import { OfficialMonthlyShiftReport } from './OfficialMonthlyShiftReport';
import { pushBackHandler } from '../utils/backButtonManager';
import { IranMobileInput, validateIranMobile } from './IranMobileInput';

interface SupervisorPlanningCalendarProps {
  profiles?: ShiftProfile[];
  dayOverrides?: DayOverride[];
  onSaveOverride?: (override: DayOverride) => void;
  onDeleteOverride?: (id: string) => void;
  rosterConfig?: GroupRosterConfig;
}

// Initial seed workshops for new users
const DEFAULT_WORKSHOPS: Workshop[] = [
  {
    id: 'ws-production',
    name: 'کارگاه شماره ۱ (واحد فرآیند و تولید)',
    description: 'خطوط اصلی تولید و بهره‌برداری پیوسته',
    managerName: 'مهندس رضایی',
    color: '#2563eb', // Blue
  },
  {
    id: 'ws-maintenance',
    name: 'کارگاه شماره ۲ (تعمیرات و نگهداری مکانیک و برق)',
    description: 'تعمیرات دوره‌ای، مکانیک، ابزار دقیق و برقی',
    managerName: 'مهندس حسینی',
    color: '#059669', // Emerald
  },
  {
    id: 'ws-warehouse',
    name: 'کارگاه شماره ۳ (انبار، بسته‌بندی و لجستیک)',
    description: 'تامین قطعات، تحویل مواد اولیه و ارسال محصول',
    managerName: 'آقای شریفی',
    color: '#d97706', // Amber
  },
];

// Initial seed workshop personnel (explicitly workshop staff, not personal friend profiles!)
const DEFAULT_WORKSHOP_STAFF: WorkshopStaffMember[] = [
  // Workshop 1 (Production)
  { id: 'st-101', workshopId: 'ws-production', name: 'علیرضا رستمی', role: 'سرشیفت تولید', groupId: 'group-a', phone: '09121110001' },
  { id: 'st-102', workshopId: 'ws-production', name: 'محمد علیزاده', role: 'اپراتور ارشد', groupId: 'group-a', phone: '09121110002' },
  { id: 'st-103', workshopId: 'ws-production', name: 'مهدی حسینی', role: 'اپراتور فرآیند', groupId: 'group-b', phone: '09121110003' },
  { id: 'st-104', workshopId: 'ws-production', name: 'کامران امیری', role: 'کمک‌اپراتور', groupId: 'group-b', phone: '09121110004' },
  { id: 'st-105', workshopId: 'ws-production', name: 'رضا کریمی', role: 'سرشیفت تولید', groupId: 'group-c', phone: '09121110005' },
  { id: 'st-106', workshopId: 'ws-production', name: 'بابک صادقی', role: 'اپراتور ارشد', groupId: 'group-c', phone: '09121110006' },
  { id: 'st-107', workshopId: 'ws-production', name: 'علی رحمانی', role: 'اپراتور فرآیند', groupId: 'group-d', phone: '09121110007' },
  { id: 'st-108', workshopId: 'ws-production', name: 'نوید مرادی', role: 'کمک‌اپراتور', groupId: 'group-d', phone: '09121110008' },

  // Workshop 2 (Maintenance)
  { id: 'st-201', workshopId: 'ws-maintenance', name: 'بهروز اسدی', role: 'سرشیفت مکانیک', groupId: 'group-a', phone: '09132220001' },
  { id: 'st-202', workshopId: 'ws-maintenance', name: 'فرشاد احمدی', role: 'تکنسین برق', groupId: 'group-b', phone: '09132220002' },
  { id: 'st-203', workshopId: 'ws-maintenance', name: 'سعید طاهری', role: 'تکنسین ابزاردقیق', groupId: 'group-c', phone: '09132220003' },
  { id: 'st-204', workshopId: 'ws-maintenance', name: 'مسعود شریفی', role: 'تکنسین هیدرولیک', groupId: 'group-d', phone: '09132220004' },

  // Workshop 3 (Warehouse)
  { id: 'st-301', workshopId: 'ws-warehouse', name: 'پیمان یوسفی', role: 'انباردار نوبت‌کار', groupId: 'group-a', phone: '09143330001' },
  { id: 'st-302', workshopId: 'ws-warehouse', name: 'امیر قاسمی', role: 'راننده لیفتراک', groupId: 'group-b', phone: '09143330002' },
  { id: 'st-303', workshopId: 'ws-warehouse', name: 'صادق معتمدی', role: 'انباردار نوبت‌کار', groupId: 'group-c', phone: '09143330003' },
  { id: 'st-304', workshopId: 'ws-warehouse', name: 'جواد رفیعی', role: 'راننده لیفتراک', groupId: 'group-d', phone: '09143330004' },
];

export const SupervisorPlanningCalendar: React.FC<SupervisorPlanningCalendarProps> = ({
  rosterConfig = DEFAULT_ROSTER_CONFIG,
}) => {
  const today = getTodayJalali();
  const [selectedYear, setSelectedYear] = useState<number>(today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);

  // 1. Workshops Management (Multiple workshops)
  const [workshops, setWorkshops] = useState<Workshop[]>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_workshops_list');
      return saved ? JSON.parse(saved) : DEFAULT_WORKSHOPS;
    } catch {
      return DEFAULT_WORKSHOPS;
    }
  });

  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>(() => {
    return workshops[0]?.id || 'ws-production';
  });

  // 2. Workshop Staff Members (Decoupled from personal profiles!)
  const [staffList, setStaffList] = useState<WorkshopStaffMember[]>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_workshop_staff_list');
      return saved ? JSON.parse(saved) : DEFAULT_WORKSHOP_STAFF;
    } catch {
      return DEFAULT_WORKSHOP_STAFF;
    }
  });

  // 3. Workshop Overrides (Leaves, Swaps, Overtime)
  const [workshopOverrides, setWorkshopOverrides] = useState<WorkshopDayOverride[]>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_workshop_overrides_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return cleanAndReconcileWorkshopOverrides(parsed);
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('shiftyar_workshops_list', JSON.stringify(workshops));
  }, [workshops]);

  useEffect(() => {
    localStorage.setItem('shiftyar_workshop_staff_list', JSON.stringify(staffList));
  }, [staffList]);

  useEffect(() => {
    localStorage.setItem('shiftyar_workshop_overrides_v2', JSON.stringify(workshopOverrides));
  }, [workshopOverrides]);

  // Quorum & Filters
  const [minQuorumPerShift, setMinQuorumPerShift] = useState<number>(() => {
    const saved = localStorage.getItem('shiftyar_workshop_min_quorum');
    return saved ? parseInt(saved, 10) : 2;
  });
  const [showShortageOnly, setShowShortageOnly] = useState<boolean>(false);
  const [activeViewTab, setActiveViewTab] = useState<'calendar' | 'report' | 'staff' | 'workshops'>('calendar');

  // Modals
  const [isAddWorkshopOpen, setIsAddWorkshopOpen] = useState<boolean>(false);
  const [editingWorkshop, setEditingWorkshop] = useState<Workshop | null>(null);

  const [isAddStaffOpen, setIsAddStaffOpen] = useState<boolean>(false);
  const [editingStaff, setEditingStaff] = useState<WorkshopStaffMember | null>(null);
  const [staffPhoneInput, setStaffPhoneInput] = useState<string>('');

  const [activeDayDetail, setActiveDayDetail] = useState<number | null>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState<boolean>(false);
  const [actionStaffMember, setActionStaffMember] = useState<WorkshopStaffMember | null>(null);
  const [actionSelectedStaffId, setActionSelectedStaffId] = useState<string>('');
  const [actionSelectedDay, setActionSelectedDay] = useState<number>(1);
  const [actionType, setActionType] = useState<'leave' | 'swap' | 'overtime'>('leave');

  // Leave / Swap / Overtime Form state
  const [leaveCategory, setLeaveCategory] = useState<'annual' | 'sick' | 'unpaid' | 'hourly'>('annual');
  const [hourlyHours, setHourlyHours] = useState<number>(2);
  const [swapTargetStaffId, setSwapTargetStaffId] = useState<string>('');
  const [swapShiftKind, setSwapShiftKind] = useState<'DAY_12H' | 'NIGHT_12H' | 'OFF'>('DAY_12H');
  const [overtimeHoursInput, setOvertimeHoursInput] = useState<number>(4);
  const [overtimeShiftKind, setOvertimeShiftKind] = useState<'DAY_12H' | 'NIGHT_12H'>('DAY_12H');
  const [actionNote, setActionNote] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Android Back button handler for open modals in supervisor workspace
  useEffect(() => {
    if (isActionModalOpen) {
      return pushBackHandler(() => {
        setIsActionModalOpen(false);
        return true;
      });
    }
    if (activeDayDetail !== null) {
      return pushBackHandler(() => {
        setActiveDayDetail(null);
        return true;
      });
    }
    if (isAddStaffOpen) {
      return pushBackHandler(() => {
        setIsAddStaffOpen(false);
        return true;
      });
    }
    if (isAddWorkshopOpen) {
      return pushBackHandler(() => {
        setIsAddWorkshopOpen(false);
        return true;
      });
    }
  }, [isActionModalOpen, activeDayDetail, isAddStaffOpen, isAddWorkshopOpen]);

  // Sync listener from other tabs / backup restore
  const handleSyncAndRefresh = () => {
    try {
      const ws = localStorage.getItem('shiftyar_workshops_list');
      if (ws) setWorkshops(JSON.parse(ws));
      const st = localStorage.getItem('shiftyar_workshop_staff_list');
      if (st) setStaffList(JSON.parse(st));
      const ov = localStorage.getItem('shiftyar_workshop_overrides_v2');
      if (ov) setWorkshopOverrides(JSON.parse(ov));
      const q = localStorage.getItem('shiftyar_workshop_min_quorum');
      if (q) setMinQuorumPerShift(parseInt(q, 10));
      showToast('اطلاعات با موفقیت به‌روزرسانی و همگام شدند 🔄');
    } catch {
      showToast('خطا در همگام‌سازی اطلاعات.');
    }
  };

  useEffect(() => {
    const onSync = () => {
      try {
        const ws = localStorage.getItem('shiftyar_workshops_list');
        if (ws) setWorkshops(JSON.parse(ws));
        const st = localStorage.getItem('shiftyar_workshop_staff_list');
        if (st) setStaffList(JSON.parse(st));
        const ov = localStorage.getItem('shiftyar_workshop_overrides_v2');
        if (ov) setWorkshopOverrides(JSON.parse(ov));
      } catch {}
    };
    window.addEventListener('shiftyar_data_sync', onSync);
    return () => window.removeEventListener('shiftyar_data_sync', onSync);
  }, []);

  // Currently selected workshop
  const currentWorkshop = useMemo(() => {
    return workshops.find((w) => w.id === selectedWorkshopId) || workshops[0];
  }, [workshops, selectedWorkshopId]);

  // Filter staff by currently selected workshop
  const currentWorkshopStaff = useMemo(() => {
    return staffList.filter((s) => s.workshopId === currentWorkshop?.id);
  }, [staffList, currentWorkshop]);

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);
  const firstDayGregorian = jalaliToGregorian(selectedYear, selectedMonth, 1);
  const startingDayOfWeek = (firstDayGregorian.getDay() + 1) % 7;

  // Month navigation
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  // Helper to determine shift for a staff member on a date
  const getStaffShiftOnDate = (staff: WorkshopStaffMember, day: number) => {
    const targetDate = { year: selectedYear, month: selectedMonth, day };
    // Check override first
    const override = workshopOverrides.find(
      (o) =>
        o.staffId === staff.id &&
        o.jalaliYear === selectedYear &&
        o.jalaliMonth === selectedMonth &&
        o.jalaliDay === day
    );

    if (override) {
      if (override.type === 'leave') {
        const leaveLabel =
          override.leaveType === 'sick'
            ? 'استعلاجی'
            : override.leaveType === 'hourly'
            ? `ساعتی (${toPersianDigits(override.hourlyLeaveHours || 2)}س)`
            : override.leaveType === 'unpaid'
            ? 'بدون حقوق'
            : 'استحقاقی';
        return {
          kind: 'leave' as const,
          title: `مرخصی ${leaveLabel}`,
          isWork: false,
          isLeave: true,
          isSwap: false,
          isOvertime: false,
          color: '#ec4899',
          badgeText: 'مرخصی',
          override,
        };
      }
      if (override.type === 'swap') {
        const swapKind = override.swapShiftKind || 'DAY_12H';
        const shiftName = swapKind === 'DAY_12H' ? 'روزکار' : swapKind === 'NIGHT_12H' ? 'شب‌کار' : 'استراحت';
        return {
          kind: swapKind,
          title: `جابجایی با ${override.swapWithStaffName || 'همکار'} (${shiftName})`,
          isWork: swapKind === 'DAY_12H' || swapKind === 'NIGHT_12H',
          isLeave: false,
          isSwap: true,
          isOvertime: false,
          color: '#eab308',
          badgeText: 'جابجایی',
          override,
        };
      }
      if (override.type === 'overtime') {
        const otKind = override.overtimeShiftKind || 'DAY_12H';
        const shiftName = otKind === 'DAY_12H' ? 'روز' : 'شب';
        return {
          kind: otKind,
          title: `اضافه‌کار (${shiftName} - ${toPersianDigits(override.overtimeHours || 4)} ساعت)`,
          isWork: true,
          isLeave: false,
          isSwap: false,
          isOvertime: true,
          color: '#8b5cf6',
          badgeText: 'اضافه‌کار',
          override,
        };
      }
    }

    // Default scheduled shift from their shift group in rosterConfig
    const group = rosterConfig.groups.find((g) => g.id === staff.groupId) || rosterConfig.groups[0];
    const scheduledKind = getGroupShiftForDate(rosterConfig, group, targetDate);
    const meta = getShiftKindMeta(scheduledKind, rosterConfig);

    return {
      kind: scheduledKind,
      title: meta.label,
      isWork: scheduledKind === 'DAY_12H' || scheduledKind === 'NIGHT_12H',
      isLeave: false,
      isSwap: false,
      isOvertime: false,
      color: scheduledKind === 'DAY_12H' ? '#f59e0b' : scheduledKind === 'NIGHT_12H' ? '#6366f1' : '#64748b',
      badgeText: meta.shortLabel,
      override: undefined,
    };
  };

  // Matrix calculation for each day in selected month for the current workshop
  const dailyMatrix = useMemo(() => {
    const res: Record<
      number,
      {
        dayStaff: { staff: WorkshopStaffMember; shift: any }[];
        nightStaff: { staff: WorkshopStaffMember; shift: any }[];
        offStaff: { staff: WorkshopStaffMember; shift: any }[];
        leaveStaff: { staff: WorkshopStaffMember; shift: any }[];
        swapStaff: { staff: WorkshopStaffMember; shift: any }[];
        overtimeStaff: { staff: WorkshopStaffMember; shift: any }[];
        hasShortage: boolean;
        shortageMessage?: string;
      }
    > = {};

    for (let day = 1; day <= daysInMonth; day++) {
      const dayStaff: { staff: WorkshopStaffMember; shift: any }[] = [];
      const nightStaff: { staff: WorkshopStaffMember; shift: any }[] = [];
      const offStaff: { staff: WorkshopStaffMember; shift: any }[] = [];
      const leaveStaff: { staff: WorkshopStaffMember; shift: any }[] = [];
      const swapStaff: { staff: WorkshopStaffMember; shift: any }[] = [];
      const overtimeStaff: { staff: WorkshopStaffMember; shift: any }[] = [];

      for (const staff of currentWorkshopStaff) {
        const shift = getStaffShiftOnDate(staff, day);
        if (shift.isLeave) {
          leaveStaff.push({ staff, shift });
        } else {
          if (shift.isSwap) {
            swapStaff.push({ staff, shift });
          }
          if (shift.isOvertime) {
            overtimeStaff.push({ staff, shift });
          }

          if (shift.kind === 'NIGHT_12H') {
            nightStaff.push({ staff, shift });
          } else if (shift.kind === 'DAY_12H') {
            dayStaff.push({ staff, shift });
          } else {
            offStaff.push({ staff, shift });
          }
        }
      }

      let hasShortage = false;
      let shortageMessage = '';

      if (currentWorkshopStaff.length >= minQuorumPerShift * 2) {
        if (dayStaff.length < minQuorumPerShift) {
          hasShortage = true;
          shortageMessage = `کمبود شیفت روز (${toPersianDigits(dayStaff.length)} از ${toPersianDigits(minQuorumPerShift)})`;
        } else if (nightStaff.length < minQuorumPerShift) {
          hasShortage = true;
          shortageMessage = `کمبود شیفت شب (${toPersianDigits(nightStaff.length)} از ${toPersianDigits(minQuorumPerShift)})`;
        }
      }

      res[day] = {
        dayStaff,
        nightStaff,
        offStaff,
        leaveStaff,
        swapStaff,
        overtimeStaff,
        hasShortage,
        shortageMessage,
      };
    }

    return res;
  }, [selectedYear, selectedMonth, daysInMonth, currentWorkshopStaff, workshopOverrides, rosterConfig, minQuorumPerShift]);

  // Total shortage count in month
  const totalShortages = useMemo(() => {
    let count = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      if (dailyMatrix[day]?.hasShortage) count++;
    }
    return count;
  }, [dailyMatrix, daysInMonth]);

  // Handlers for Workshop CRUD
  const handleSaveWorkshop = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const name = (form.elements.namedItem('wsName') as HTMLInputElement).value.trim();
    const manager = (form.elements.namedItem('wsManager') as HTMLInputElement).value.trim();
    const color = (form.elements.namedItem('wsColor') as HTMLInputElement).value;
    const desc = (form.elements.namedItem('wsDesc') as HTMLInputElement).value.trim();

    if (!name) return;

    if (editingWorkshop) {
      setWorkshops((prev) =>
        prev.map((w) =>
          w.id === editingWorkshop.id
            ? { ...w, name, managerName: manager, color, description: desc }
            : w
        )
      );
      showToast('مشخصات کارگاه به‌روزرسانی شد.');
    } else {
      const newWs: Workshop = {
        id: `ws-${Date.now()}`,
        name,
        managerName: manager,
        color: color || '#2563eb',
        description: desc,
      };
      setWorkshops((prev) => [...prev, newWs]);
      setSelectedWorkshopId(newWs.id);
      showToast(`کارگاه «${name}» با موفقیت اضافه شد.`);
    }

    setIsAddWorkshopOpen(false);
    setEditingWorkshop(null);
  };

  const handleDeleteWorkshop = (wsId: string) => {
    if (workshops.length <= 1) {
      alert('حداقل یک کارگاه باید در سامانه تعریف شده باشد.');
      return;
    }
    if (confirm('آیا از حذف این کارگاه و انتقال پرسنل اطمینان دارید؟')) {
      setWorkshops((prev) => prev.filter((w) => w.id !== wsId));
      if (selectedWorkshopId === wsId) {
        setSelectedWorkshopId(workshops.find((w) => w.id !== wsId)?.id || '');
      }
      showToast('کارگاه حذف گردید.');
    }
  };

  // Handlers for Staff CRUD
  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const name = (form.elements.namedItem('stName') as HTMLInputElement).value.trim();
    const role = (form.elements.namedItem('stRole') as HTMLInputElement).value.trim();
    const groupId = (form.elements.namedItem('stGroup') as HTMLSelectElement).value;
    const phone = staffPhoneInput.trim();
    const workshopId = (form.elements.namedItem('stWorkshop') as HTMLSelectElement).value;

    if (!name) return;

    if (phone) {
      const phoneCheck = validateIranMobile(phone);
      if (!phoneCheck.isValid) {
        showToast(phoneCheck.message);
        return;
      }
    }

    if (editingStaff) {
      setStaffList((prev) =>
        prev.map((s) =>
          s.id === editingStaff.id
            ? { ...s, name, role, groupId, phone: phone || undefined, workshopId }
            : s
        )
      );
      showToast(`مشخصات «${name}» ویرایش شد.`);
    } else {
      const newStaff: WorkshopStaffMember = {
        id: `st-${Date.now()}`,
        workshopId: workshopId || selectedWorkshopId,
        name,
        role: role || 'اپراتور',
        groupId: groupId || 'group-a',
        phone: phone || undefined,
      };
      setStaffList((prev) => [...prev, newStaff]);
      showToast(`نیروی جدید «${name}» به کارگاه اضافه شد.`);
    }

    setIsAddStaffOpen(false);
    setEditingStaff(null);
    setStaffPhoneInput('');
  };

  const handleDeleteStaff = (stId: string) => {
    if (confirm('آیا از حذف این پرسنل از لیست کارگاه اطمینان دارید؟')) {
      setStaffList((prev) => prev.filter((s) => s.id !== stId));
      showToast('پرسنل از کارگاه حذف شد.');
    }
  };

  // Handler for Supervisor Action on staff (Leave, Swap, Overtime)
  const handleSaveSupervisorAction = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStaff = actionStaffMember || currentWorkshopStaff.find((s) => s.id === actionSelectedStaffId);
    const day = activeDayDetail !== null ? activeDayDetail : actionSelectedDay;

    if (!targetStaff || !day) {
      showToast('لطفاً پرسنل و روز مورد نظر را انتخاب فرمایید.');
      return;
    }

    const targetDate = { year: selectedYear, month: selectedMonth, day };

    const newOverride: WorkshopDayOverride = {
      id: `wov-${Date.now()}-${targetStaff.id}`,
      workshopId: currentWorkshop.id,
      staffId: targetStaff.id,
      staffName: targetStaff.name,
      jalaliYear: selectedYear,
      jalaliMonth: selectedMonth,
      jalaliDay: day,
      type: actionType,
      leaveType: actionType === 'leave' ? leaveCategory : undefined,
      hourlyLeaveHours: actionType === 'leave' && leaveCategory === 'hourly' ? Number(hourlyHours) : undefined,
      swapWithStaffId: actionType === 'swap' ? swapTargetStaffId : undefined,
      swapWithStaffName:
        actionType === 'swap'
          ? currentWorkshopStaff.find((s) => s.id === swapTargetStaffId)?.name || 'همکار'
          : undefined,
      swapShiftKind: actionType === 'swap' ? swapShiftKind : undefined,
      overtimeHours: actionType === 'overtime' ? Number(overtimeHoursInput) : undefined,
      overtimeShiftKind: actionType === 'overtime' ? overtimeShiftKind : undefined,
      notes: actionNote,
      createdAt: new Date().toISOString(),
    };

    let partnerOverride: WorkshopDayOverride | undefined = undefined;

    // If it's a two-way swap, also register reciprocal override for the partner
    if (actionType === 'swap' && swapTargetStaffId) {
      const partner = currentWorkshopStaff.find((s) => s.id === swapTargetStaffId);
      if (partner) {
        const partnerOverrideId = `wov-${Date.now() + 1}-${partner.id}`;
        // In reciprocal swap: if targetStaff is assigned DAY_12H, partner typically takes NIGHT_12H or vice versa
        const partnerReciprocalKind: 'DAY_12H' | 'NIGHT_12H' | 'OFF' =
          swapShiftKind === 'DAY_12H' ? 'NIGHT_12H' : swapShiftKind === 'NIGHT_12H' ? 'DAY_12H' : 'DAY_12H';

        partnerOverride = {
          id: partnerOverrideId,
          workshopId: currentWorkshop.id,
          staffId: partner.id,
          staffName: partner.name,
          jalaliYear: selectedYear,
          jalaliMonth: selectedMonth,
          jalaliDay: day,
          type: 'swap',
          swapWithStaffId: targetStaff.id,
          swapWithStaffName: targetStaff.name,
          swapShiftKind: partnerReciprocalKind,
          linkedOverrideId: newOverride.id,
          notes: `تعویض متقابل نوبت با ${targetStaff.name}`,
          createdAt: new Date().toISOString(),
        };
        newOverride.linkedOverrideId = partnerOverrideId;
      }
    }

    setWorkshopOverrides((prev) => {
      const incoming = partnerOverride ? [newOverride, partnerOverride] : [newOverride];
      return prepareWorkshopOverridesForSave(incoming, prev);
    });
    setIsActionModalOpen(false);
    setActionStaffMember(null);
    showToast(
      `دستور سرپرست (${actionType === 'leave' ? 'مرخصی' : actionType === 'swap' ? 'جابجایی' : 'اضافه‌کار'}) برای روز ${toPersianDigits(day)} ${MONTH_NAMES_FA[selectedMonth - 1]} با موفقیت اعمال گردید.`
    );
  };

  const handleRemoveOverride = (staffId: string, day: number) => {
    setWorkshopOverrides((prev) => {
      const existing = prev.find(
        (o) =>
          o.staffId === staffId &&
          Number(o.jalaliYear) === Number(selectedYear) &&
          Number(o.jalaliMonth) === Number(selectedMonth) &&
          Number(o.jalaliDay) === Number(day)
      );

      if (existing) {
        const relatedIds = findRelatedWorkshopOverrideIdsToDelete(existing.id, prev);
        const idsToDelete = new Set(relatedIds);
        const filtered = prev.filter((o) => !idsToDelete.has(o.id));
        return cleanAndReconcileWorkshopOverrides(filtered);
      }

      const filtered = prev.filter(
        (o) =>
          !(
            o.staffId === staffId &&
            Number(o.jalaliYear) === Number(selectedYear) &&
            Number(o.jalaliMonth) === Number(selectedMonth) &&
            Number(o.jalaliDay) === Number(day)
          )
      );
      return cleanAndReconcileWorkshopOverrides(filtered);
    });
    showToast('دستور ثبت‌شده حذف گردید و شیفت به برنامه پیش‌فرض بازگشت.');
  };

  // Generate Daily Transit & Roll Call message
  const handleCopyRollCall = (day: number) => {
    const data = dailyMatrix[day];
    if (!data) return;

    const text =
      `📋 گزارش حضور و غیاب و لیست سرویس کارگاه ${currentWorkshop.name}\n` +
      `📅 تاریخ: ${toPersianDigits(day)} ${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}\n` +
      `👤 سرپرست کارگاه: ${currentWorkshop.managerName || 'مسئول شیفت'}\n\n` +
      `☀️ شیفت روز (${toPersianDigits(data.dayStaff.length)} نفر):\n` +
      (data.dayStaff.length > 0
        ? data.dayStaff.map((s, i) => `${toPersianDigits(i + 1)}. ${s.staff.name} (${s.staff.role})`).join('\n')
        : '— بدون پرسنل روزکار —') +
      `\n\n🌙 شیفت شب (${toPersianDigits(data.nightStaff.length)} نفر):\n` +
      (data.nightStaff.length > 0
        ? data.nightStaff.map((s, i) => `${toPersianDigits(i + 1)}. ${s.staff.name} (${s.staff.role})`).join('\n')
        : '— بدون پرسنل شب‌کار —') +
      (data.leaveStaff.length > 0
        ? `\n\n🏖️ مرخصی (${toPersianDigits(data.leaveStaff.length)} نفر):\n` +
          data.leaveStaff.map((s) => `• ${s.staff.name}: ${s.shift.title}`).join('\n')
        : '') +
      `\n\n⚡ ثبت‌شده با سامانه هوشمند مدیریت شیفت شیفت‌یار`;

    navigator.clipboard.writeText(text);
    showToast('متن گزارش حضور و غیاب و سرویس در حافظه کپی شد.');
  };

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-300 text-right">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl border border-slate-700 text-xs font-bold animate-in fade-in slide-in-from-bottom-3">
          {toastMessage}
        </div>
      )}

      {/* Top Supervisor Header */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-900 text-white p-4 sm:p-5 rounded-3xl shadow-md border border-amber-500/40 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 text-white flex items-center justify-center font-black shrink-0 shadow-sm">
              <ShieldCheck className="w-7 h-7 text-amber-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white">
                  میز کار سرپرست شیفت (مدیریت کارگاه‌ها و نوبت‌کاری)
                </h3>
                <span className="bg-emerald-500/30 text-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-400/40">
                  ورود مستقیم و آزاد
                </span>
              </div>
              <p className="text-xs text-amber-100/90 mt-0.5">
                مدیریت پرسنل نوبت‌کار، ثبت مرخصی و جابجایی، رفع کسر نیرو و مدیریت چندکارگاهی
              </p>
            </div>
          </div>

          {/* Supervisor Action Tabs */}
          <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-2xl border border-white/10 self-stretch sm:self-auto justify-center flex-wrap">
            <button
              onClick={() => setActiveViewTab('calendar')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                activeViewTab === 'calendar'
                  ? 'bg-white text-amber-950 shadow-sm'
                  : 'text-amber-100 hover:bg-white/10'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>تقویم و شیفت‌ها</span>
            </button>
            <button
              onClick={() => setActiveViewTab('report')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeViewTab === 'report'
                  ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300'
                  : 'text-amber-100 hover:bg-white/10'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>فرم گزارش رسمی ماه (طرح اصفهان)</span>
            </button>
            <button
              onClick={() => setActiveViewTab('staff')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                activeViewTab === 'staff'
                  ? 'bg-white text-amber-950 shadow-sm'
                  : 'text-amber-100 hover:bg-white/10'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>پرسنل کارگاه ({toPersianDigits(currentWorkshopStaff.length)})</span>
            </button>
            <button
              onClick={() => setActiveViewTab('workshops')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                activeViewTab === 'workshops'
                  ? 'bg-white text-amber-950 shadow-sm'
                  : 'text-amber-100 hover:bg-white/10'
              }`}
            >
              <Factory className="w-3.5 h-3.5" />
              <span>کارگاه‌ها ({toPersianDigits(workshops.length)})</span>
            </button>
          </div>
        </div>

        {/* Multi-Workshop Selector Bar */}
        <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            <span className="text-xs font-bold text-amber-200 shrink-0 flex items-center gap-1">
              <Building2 className="w-4 h-4" />
              <span>کارگاه فعال:</span>
            </span>
            {workshops.map((ws) => (
              <button
                key={ws.id}
                onClick={() => setSelectedWorkshopId(ws.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  selectedWorkshopId === ws.id
                    ? 'bg-white text-slate-900 shadow-md ring-2 ring-amber-300'
                    : 'bg-white/10 text-amber-100 hover:bg-white/20'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: ws.color || '#38bdf8' }}
                />
                <span>{ws.name}</span>
                <span className="text-[10px] opacity-75">
                  ({toPersianDigits(staffList.filter((s) => s.workshopId === ws.id).length)} نفر)
                </span>
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setEditingWorkshop(null);
              setIsAddWorkshopOpen(true);
            }}
            className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black rounded-xl transition shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ افزودن کارگاه جدید</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: WORKSHOPS MANAGEMENT TAB */}
      {activeViewTab === 'workshops' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Factory className="w-4 h-4 text-amber-500" />
                <span>مدیریت کارگاه‌ها و واحدهای نوبت‌کاری ({toPersianDigits(workshops.length)} کارگاه)</span>
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                سرپرست شیفت می‌تواند چندین کارگاه با پرسنل و وظایف مستقل تعریف کند.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingWorkshop(null);
                setIsAddWorkshopOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-2xl text-xs font-black shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن کارگاه</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            {workshops.map((ws) => {
              const staffCount = staffList.filter((s) => s.workshopId === ws.id).length;
              return (
                <div
                  key={ws.id}
                  className={`p-4 rounded-2xl border transition space-y-3 ${
                    selectedWorkshopId === ws.id
                      ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-400 dark:border-amber-700 ring-2 ring-amber-400/40'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: ws.color || '#2563eb' }}
                      />
                      <div>
                        <h5 className="text-xs font-black text-slate-900 dark:text-white">{ws.name}</h5>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                          سرپرست: {ws.managerName || 'نامشخص'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingWorkshop(ws);
                          setIsAddWorkshopOpen(true);
                        }}
                        className="p-1 text-slate-400 hover:text-blue-500 rounded transition cursor-pointer"
                        title="ویرایش کارگاه"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteWorkshop(ws.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 rounded transition cursor-pointer"
                        title="حذف کارگاه"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {ws.description && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                      {ws.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="font-bold text-slate-500 dark:text-slate-400">
                      تعداد پرسنل: <strong className="text-slate-900 dark:text-white">{toPersianDigits(staffCount)} نفر</strong>
                    </span>
                    <button
                      onClick={() => {
                        setSelectedWorkshopId(ws.id);
                        setActiveViewTab('calendar');
                      }}
                      className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl font-bold text-[10px] transition cursor-pointer"
                    >
                      انتخاب و ورود به تقویم ➔
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: WORKSHOP STAFF MANAGEMENT TAB */}
      {activeViewTab === 'staff' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                <span>پرسنل اختصاصی {currentWorkshop.name} ({toPersianDigits(currentWorkshopStaff.length)} نفر)</span>
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                لیست نیروهای کارگاه که بر اساس گروه‌های الف، ب، ج، د نوبت‌کاری برنامه‌ریزی می‌شوند.
              </p>
            </div>

            <button
              onClick={() => {
                setEditingStaff(null);
                setStaffPhoneInput('');
                setIsAddStaffOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-2xl text-xs font-black shadow-sm transition cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>+ افزودن نیروی جدید به کارگاه</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-black text-slate-400">
                  <th className="pb-3 pr-2">ردیف</th>
                  <th className="pb-3">نام پرسنل</th>
                  <th className="pb-3">سمت / نقش</th>
                  <th className="pb-3">گروه شیفت منتسب</th>
                  <th className="pb-3">شماره تماس اضطراری</th>
                  <th className="pb-3 pl-2 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {currentWorkshopStaff.map((staff, idx) => {
                  const grp = rosterConfig.groups.find((g) => g.id === staff.groupId);
                  return (
                    <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 pr-2 font-mono text-slate-400">{toPersianDigits(idx + 1)}</td>
                      <td className="py-3 font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 flex items-center justify-center text-[10px] font-bold">
                          {staff.name.slice(0, 1)}
                        </div>
                        <span>{staff.name}</span>
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300 font-bold">{staff.role}</td>
                      <td className="py-3">
                        <span
                          className="px-2.5 py-1 rounded-xl text-[10px] font-black text-white inline-flex items-center gap-1 shadow-xs"
                          style={{ backgroundColor: grp?.color || '#3b82f6' }}
                        >
                          <span>{grp?.name || staff.groupId}</span>
                        </span>
                      </td>
                      <td className="py-3 font-mono text-slate-500 dark:text-slate-400">
                        {staff.phone ? (
                          <a href={`tel:${staff.phone}`} className="hover:text-blue-500 flex items-center gap-1">
                            <PhoneCall className="w-3 h-3 text-emerald-500" />
                            <span>{staff.phone}</span>
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 pl-2 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              setEditingStaff(staff);
                              setStaffPhoneInput(staff.phone || '');
                              setIsAddStaffOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                            title="ویرایش"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteStaff(staff.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 4: OFFICIAL MONTHLY SHIFT REPORT (ESFAHAN TEMPLATE) */}
      {activeViewTab === 'report' && (
        <div className="space-y-4">
          <OfficialMonthlyShiftReport
            rosterConfig={rosterConfig}
            initialYear={selectedYear}
            initialMonth={selectedMonth}
          />
        </div>
      )}

      {/* VIEW 3: MAIN CALENDAR & ROSTER OVERVIEW FOR THE ACTIVE WORKSHOP */}
      {activeViewTab === 'calendar' && (
        <div className="space-y-4">
          {/* Calendar Control & Month Nav */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                <button
                  onClick={handleNextMonth}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                  title="ماه بعد"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Direct Month & Year Pickers */}
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-black text-slate-900 dark:text-white cursor-pointer"
                  >
                    {MONTH_NAMES_FA.map((mName, idx) => (
                      <option key={idx + 1} value={idx + 1}>
                        {mName}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-black text-slate-900 dark:text-white cursor-pointer"
                  >
                    {[1403, 1404, 1405, 1406, 1407, 1408].map((yr) => (
                      <option key={yr} value={yr}>
                        {toPersianDigits(yr)}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handlePrevMonth}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                  title="ماه قبل"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Quick month jumps */}
                <div className="flex items-center gap-1 mr-2 flex-wrap">
                  <button
                    onClick={() => {
                      const today = getTodayJalali();
                      setSelectedYear(today.year);
                      setSelectedMonth(today.month);
                    }}
                    className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                  >
                    امروز
                  </button>
                  <button
                    onClick={() => {
                      setSelectedYear(1405);
                      setSelectedMonth(5); // Mordad 1405
                    }}
                    className="px-2.5 py-1 rounded-xl text-[11px] font-black bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 hover:bg-amber-200 transition cursor-pointer"
                    title="ماه مطابق فرم عکس سند مجتمع اصفهان"
                  >
                    مرداد ۱۴۰۵ (عکس شرکت)
                  </button>
                  <button
                    onClick={handleNextMonth}
                    className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-300 hover:bg-blue-100 transition cursor-pointer"
                  >
                    برنامه‌ریزی ماه بعد ➔
                  </button>
                </div>
              </div>

              {/* Action Buttons: Quick Action Modal & Quorum Alert */}
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <button
                  onClick={() => {
                    setActionStaffMember(null);
                    setActionSelectedDay(1);
                    setActionSelectedStaffId(currentWorkshopStaff[0]?.id || '');
                    setActiveDayDetail(1);
                    setIsActionModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black rounded-xl shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ ثبت مرخصی / جابجایی / اضافه‌کار</span>
                </button>

                <button
                  onClick={() => setActiveViewTab('report')}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
                  <span>گزارش رسمی ماهانه</span>
                </button>
              </div>
            </div>

            {/* Quorum alert setting & Shortage toggle */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 flex-wrap gap-2">
              <span className="text-xs font-black text-slate-700 dark:text-slate-300">
                تقویم نوبت‌کاری {currentWorkshop.name} — {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
              </span>

              <div className="flex items-center gap-3 flex-wrap">
                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 font-bold">
                  <span>حدنصاب هر شیفت:</span>
                  <select
                    value={minQuorumPerShift}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setMinQuorumPerShift(val);
                      localStorage.setItem('shiftyar_workshop_min_quorum', val.toString());
                    }}
                    className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1 text-xs font-black cursor-pointer"
                  >
                    <option value={1}>۱ نفر</option>
                    <option value={2}>۲ نفر</option>
                    <option value={3}>۳ نفر</option>
                    <option value={4}>۴ نفر</option>
                    <option value={5}>۵ نفر</option>
                  </select>
                </label>

                <button
                  onClick={() => setShowShortageOnly((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                    showShortageOnly
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                  <span>فقط روزهای کمبود نیرو ({toPersianDigits(totalShortages)})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Monthly Shift Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 block">پرسنل نوبت‌کار کارگاه</span>
              <strong className="text-base font-black text-blue-900 dark:text-sky-400">
                {toPersianDigits(currentWorkshopStaff.length)} نفر
              </strong>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 block">تعداد روزهای کمبود نیرو</span>
              <strong className={`text-base font-black ${totalShortages > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {toPersianDigits(totalShortages)} روز
              </strong>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 block">مرخصی‌های ثبت‌شده ماه</span>
              <strong className="text-base font-black text-pink-600">
                {toPersianDigits(
                  workshopOverrides.filter(
                    (o) =>
                      o.workshopId === currentWorkshop.id &&
                      o.jalaliYear === selectedYear &&
                      o.jalaliMonth === selectedMonth &&
                      o.type === 'leave'
                  ).length
                )}{' '}
                نوبت
              </strong>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 block">جابجایی‌های تأییدشده</span>
              <strong className="text-base font-black text-amber-600">
                {toPersianDigits(
                  workshopOverrides.filter(
                    (o) =>
                      o.workshopId === currentWorkshop.id &&
                      o.jalaliYear === selectedYear &&
                      o.jalaliMonth === selectedMonth &&
                      o.type === 'swap'
                  ).length
                )}{' '}
                مورد
              </strong>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500" />
                <span>تقویم نوبت‌کاری و برنامه‌ریزی ماه — جهت ثبت مرخصی یا جابجایی روی هر روز کلیک کنید:</span>
              </h4>
              <span className="text-[11px] text-slate-400">راهنما: روزکار ☀️ | شب‌کار 🌙 | مرخصی 🏖️ | جابجایی 🔄</span>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1">
              {WEEKDAY_NAMES_FA.map((dName, idx) => (
                <div key={idx} className={idx === 6 ? 'text-rose-500 font-black' : ''}>
                  {dName.slice(0, 2)}
                </div>
              ))}
            </div>

            {/* Days Matrix */}
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: startingDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[90px] rounded-2xl bg-slate-50 dark:bg-slate-800/20" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const isFriday = (startingDayOfWeek + day - 1) % 7 === 6;
                const holiday = getHolidayForDay(selectedMonth, day, selectedYear);
                const dayData = dailyMatrix[day];

                if (showShortageOnly && !dayData?.hasShortage) {
                  return (
                    <div
                      key={day}
                      className="min-h-[90px] p-2 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800/50 opacity-30 flex items-center justify-center text-xs text-slate-400"
                    >
                      {toPersianDigits(day)}
                    </div>
                  );
                }

                return (
                  <div
                    key={day}
                    onClick={() => setActiveDayDetail(day)}
                    className={`min-h-[90px] p-2 rounded-2xl border flex flex-col justify-between transition cursor-pointer hover:border-amber-500 hover:shadow-md ${
                      dayData?.hasShortage
                        ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 shadow-xs'
                        : holiday
                        ? 'bg-rose-50/30 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-black ${
                          dayData?.hasShortage
                            ? 'text-rose-700 dark:text-rose-300'
                            : isFriday || holiday
                            ? 'text-rose-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {toPersianDigits(day)}
                      </span>

                      {dayData?.hasShortage ? (
                        <span className="text-[8px] font-black bg-rose-600 text-white px-1.5 py-0.5 rounded-full shadow-xs">
                          ⚠️ کمبود نیرو
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold text-slate-400">
                          ☀️{toPersianDigits(dayData?.dayStaff.length || 0)} 🌙{toPersianDigits(dayData?.nightStaff.length || 0)}
                        </span>
                      )}
                    </div>

                    {/* Staff and Overrides badges in cell */}
                    <div className="space-y-1 my-1">
                      {/* Priority 1: Registered Leaves */}
                      {dayData?.leaveStaff.map((s, sIdx) => (
                        <div
                          key={`leave-${sIdx}`}
                          className="text-[9px] font-black px-1 py-0.5 rounded bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 truncate flex items-center gap-1 border border-pink-200 dark:border-pink-800"
                          title={`${s.staff.name}: ${s.shift.title}`}
                        >
                          <span>🏖️</span>
                          <span className="truncate">{s.staff.name}</span>
                        </div>
                      ))}

                      {/* Priority 2: Registered Swaps */}
                      {dayData?.swapStaff.map((s, sIdx) => (
                        <div
                          key={`swap-${sIdx}`}
                          className="text-[9px] font-black px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 truncate flex items-center gap-1 border border-amber-200 dark:border-amber-800"
                          title={`${s.staff.name}: ${s.shift.title}`}
                        >
                          <span>🔄</span>
                          <span className="truncate">{s.staff.name}</span>
                        </div>
                      ))}

                      {/* Priority 3: Registered Overtime */}
                      {dayData?.overtimeStaff.map((s, sIdx) => (
                        <div
                          key={`ot-${sIdx}`}
                          className="text-[9px] font-black px-1 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 truncate flex items-center gap-1 border border-purple-200 dark:border-purple-800"
                          title={`${s.staff.name}: ${s.shift.title}`}
                        >
                          <span>⏱️</span>
                          <span className="truncate">{s.staff.name}</span>
                        </div>
                      ))}

                      {/* Scheduled Working Staff */}
                      {dayData?.dayStaff.filter(s => !s.shift.isSwap && !s.shift.isOvertime).slice(0, 2).map((s, sIdx) => (
                        <div
                          key={`day-${sIdx}`}
                          className="text-[9px] font-bold px-1 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 truncate"
                        >
                          ☀️ {s.staff.name}
                        </div>
                      ))}

                      {dayData?.nightStaff.filter(s => !s.shift.isSwap && !s.shift.isOvertime).slice(0, 1).map((s, sIdx) => (
                        <div
                          key={`night-${sIdx}`}
                          className="text-[9px] font-bold px-1 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300 truncate"
                        >
                          🌙 {s.staff.name}
                        </div>
                      ))}

                      {dayData && (dayData.dayStaff.length + dayData.nightStaff.length + dayData.leaveStaff.length > 4) && (
                        <span className="text-[8px] text-slate-400 font-bold block">
                          +{toPersianDigits(dayData.dayStaff.length + dayData.nightStaff.length + dayData.leaveStaff.length - 4)} نفر دیگر
                        </span>
                      )}
                    </div>

                    {/* Footer micro actions & badges */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActionStaffMember(null);
                          setActiveDayDetail(day);
                          setActionSelectedDay(day);
                          setActionSelectedStaffId(currentWorkshopStaff[0]?.id || '');
                          setIsActionModalOpen(true);
                        }}
                        className="text-[9px] font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded-md hover:bg-amber-100 transition"
                      >
                        + اقدام
                      </button>

                      <div className="flex items-center gap-1">
                        {dayData?.leaveStaff.length ? (
                          <span className="text-[8px] font-bold bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 px-1 rounded">
                            🏖️ {toPersianDigits(dayData.leaveStaff.length)}
                          </span>
                        ) : null}
                        {dayData?.swapStaff.length ? (
                          <span className="text-[8px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-1 rounded">
                            🔄 {toPersianDigits(dayData.swapStaff.length)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DAILY WORKSHOP DETAIL & ACTION POPUP */}
      {activeDayDetail !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    برنامه شیفت روز {toPersianDigits(activeDayDetail)} {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {currentWorkshop.name} — مدیریت حضور، ثبت مرخصی و جابجایی
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopyRollCall(activeDayDetail)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-sky-300 hover:bg-blue-100 rounded-xl text-xs font-bold transition cursor-pointer"
                  title="کپی لیست سرویس و حضور غیاب"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی لیست سرویس</span>
                </button>
                <button
                  onClick={() => setActiveDayDetail(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Shortage notice if any */}
            {dailyMatrix[activeDayDetail]?.hasShortage && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl flex items-center justify-between text-xs text-rose-800 dark:text-rose-300">
                <div className="flex items-center gap-2 font-black">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>{dailyMatrix[activeDayDetail].shortageMessage}</span>
                </div>
                <span className="text-[11px] font-bold">جهت پوشش کسری، از پرسنل آف در جدول زیر اضافه‌کار ثبت کنید</span>
              </div>
            )}

            {/* Personnel List on this day */}
            <div className="space-y-2">
              <span className="text-xs font-black text-slate-700 dark:text-slate-300 block">
                وضعیت پرسنل کارگاه در این روز ({toPersianDigits(currentWorkshopStaff.length)} نفر):
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentWorkshopStaff.map((staff) => {
                  const shift = getStaffShiftOnDate(staff, activeDayDetail);
                  return (
                    <div
                      key={staff.id}
                      className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-slate-900 dark:text-white">{staff.name}</span>
                          <span className="text-[10px] text-slate-500 font-bold">({staff.role})</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span
                            className="text-[10px] font-black px-2 py-0.5 rounded-lg text-white"
                            style={{ backgroundColor: shift.color }}
                          >
                            {shift.title}
                          </span>
                          {shift.override && (
                            <button
                              onClick={() => handleRemoveOverride(staff.id, activeDayDetail)}
                              className="text-[9px] text-rose-500 hover:underline font-bold"
                            >
                              لغو دستور
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Action buttons on this staff */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setActionStaffMember(staff);
                            setActionType('leave');
                            setIsActionModalOpen(true);
                          }}
                          className="px-2 py-1 bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 hover:bg-pink-200 rounded-lg text-[10px] font-bold cursor-pointer transition"
                        >
                          مرخصی
                        </button>
                        <button
                          onClick={() => {
                            setActionStaffMember(staff);
                            setActionType('swap');
                            setIsActionModalOpen(true);
                          }}
                          className="px-2 py-1 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 hover:bg-amber-200 rounded-lg text-[10px] font-bold cursor-pointer transition"
                        >
                          جابجایی
                        </button>
                        <button
                          onClick={() => {
                            setActionStaffMember(staff);
                            setActionType('overtime');
                            setIsActionModalOpen(true);
                          }}
                          className="px-2 py-1 bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 hover:bg-blue-200 rounded-lg text-[10px] font-bold cursor-pointer transition"
                        >
                          اضافه‌کار
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setActiveDayDetail(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl text-xs font-black transition cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ACTION FORM (LEAVE / SWAP / OVERTIME) FOR STAFF */}
      {isActionModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-500" />
                <span>
                  {actionStaffMember
                    ? `ثبت دستور سرپرست برای «${actionStaffMember.name}»`
                    : 'ثبت دستور سرپرست در تقویم نوبت‌کاری'}
                </span>
              </h4>
              <button
                onClick={() => setIsActionModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSupervisorAction} className="space-y-4">
              {/* Day & Staff Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-850 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    روز مورد نظر:
                  </label>
                  <select
                    value={activeDayDetail !== null ? activeDayDetail : actionSelectedDay}
                    onChange={(e) => {
                      const d = parseInt(e.target.value, 10);
                      setActionSelectedDay(d);
                      if (activeDayDetail !== null) setActiveDayDetail(d);
                    }}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                  >
                    {Array.from({ length: daysInMonth }).map((_, idx) => (
                      <option key={idx + 1} value={idx + 1}>
                        روز {toPersianDigits(idx + 1)} {MONTH_NAMES_FA[selectedMonth - 1]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    پرسنل نوبت‌کار:
                  </label>
                  {actionStaffMember ? (
                    <div className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-black text-slate-900 dark:text-white flex items-center justify-between">
                      <span className="truncate">{actionStaffMember.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setActionSelectedStaffId(actionStaffMember.id);
                          setActionStaffMember(null);
                        }}
                        className="text-[10px] text-blue-600 dark:text-sky-400 hover:underline font-bold"
                      >
                        تغییر
                      </button>
                    </div>
                  ) : (
                    <select
                      value={actionSelectedStaffId}
                      onChange={(e) => setActionSelectedStaffId(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                    >
                      <option value="">-- انتخاب پرسنل --</option>
                      {currentWorkshopStaff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.role} - گروه {s.groupId})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Type Switcher */}
              <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setActionType('leave')}
                  className={`py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                    actionType === 'leave' ? 'bg-pink-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  🏖️ مرخصی
                </button>
                <button
                  type="button"
                  onClick={() => setActionType('swap')}
                  className={`py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                    actionType === 'swap' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  🔄 جابجایی
                </button>
                <button
                  type="button"
                  onClick={() => setActionType('overtime')}
                  className={`py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                    actionType === 'overtime' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  ⏱️ اضافه‌کار
                </button>
              </div>

              {/* LEAVE OPTIONS */}
              {actionType === 'leave' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">نوع مرخصی:</label>
                  <select
                    value={leaveCategory}
                    onChange={(e) => setLeaveCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="annual">مرخصی استحقاقی (روزانه)</option>
                    <option value="sick">مرخصی استعلاجی (پزشکی)</option>
                    <option value="hourly">مرخصی ساعتی</option>
                    <option value="unpaid">مرخصی بدون حقوق</option>
                  </select>

                  {leaveCategory === 'hourly' && (
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        تعداد ساعت مرخصی:
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={hourlyHours}
                        onChange={(e) => setHourlyHours(parseInt(e.target.value, 10))}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* SWAP OPTIONS */}
              {actionType === 'swap' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      انتخاب همکار جهت جابجایی دوطرفه شیفت:
                    </label>
                    <select
                      value={swapTargetStaffId}
                      onChange={(e) => setSwapTargetStaffId(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                    >
                      <option value="">-- انتخاب پرسنل همکار --</option>
                      {currentWorkshopStaff
                        .filter(
                          (s) =>
                            s.id !==
                            (actionStaffMember ? actionStaffMember.id : actionSelectedStaffId)
                        )
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.role} - گروه {s.groupId})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      نوبت کاری محول‌شده به این فرد در این روز:
                    </label>
                    <select
                      value={swapShiftKind}
                      onChange={(e) => setSwapShiftKind(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                    >
                      <option value="DAY_12H">☀️ روزکار (شیفت ۱۲ ساعته روز)</option>
                      <option value="NIGHT_12H">🌙 شب‌کار (شیفت ۱۲ ساعته شب)</option>
                      <option value="OFF">🏖️ استراحت / آف (تبادل آف)</option>
                    </select>
                  </div>

                  <p className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-xl border border-amber-200 dark:border-amber-800">
                    💡 با تایید جابجایی، شیفت این دو همکار در این تاریخ به صورت دوطرفه و خودکار جابجا شده و در جدول ماهانه درج می‌شود.
                  </p>
                </div>
              )}

              {/* OVERTIME OPTIONS */}
              {actionType === 'overtime' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      شیفت اختصاص‌یافته برای اضافه‌کاری:
                    </label>
                    <select
                      value={overtimeShiftKind}
                      onChange={(e) => setOvertimeShiftKind(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                    >
                      <option value="DAY_12H">☀️ نوبت روزکار (شیفت روز ۱۲ ساعته)</option>
                      <option value="NIGHT_12H">🌙 نوبت شب‌کار (شیفت شب ۱۲ ساعته)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      میزان ساعت اضافه‌کاری:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={overtimeHoursInput}
                      onChange={(e) => setOvertimeHoursInput(parseInt(e.target.value, 10))}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      جهت پوشش کسری شیفت در روز استراحت پرسنل یا تمدید شیفت توسط سرپرست
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  توضیحات و دستور سرپرست:
                </label>
                <input
                  type="text"
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder="مثال: پوشش کسری نفرات شیفت شب با دستور سرپرست"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsActionModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black bg-blue-900 hover:bg-blue-800 text-white shadow-md cursor-pointer transition"
                >
                  تایید و ذخیره در برنامه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT WORKSHOP */}
      {isAddWorkshopOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Factory className="w-4 h-4 text-amber-500" />
                <span>{editingWorkshop ? 'ویرایش مشخصات کارگاه' : 'افزودن کارگاه جدید به سامانه'}</span>
              </h4>
              <button
                onClick={() => setIsAddWorkshopOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWorkshop} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  نام کارگاه یا واحد نوبت‌کاری:
                </label>
                <input
                  name="wsName"
                  required
                  defaultValue={editingWorkshop?.name || ''}
                  placeholder="مثال: کارگاه شماره ۴ (پالایش و تقطیر)"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  نام سرپرست کارگاه:
                </label>
                <input
                  name="wsManager"
                  defaultValue={editingWorkshop?.managerName || ''}
                  placeholder="مثال: مهندس احمدی"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  رنگ شناسه کارگاه:
                </label>
                <input
                  name="wsColor"
                  type="color"
                  defaultValue={editingWorkshop?.color || '#2563eb'}
                  className="w-full h-10 rounded-xl cursor-pointer bg-transparent border-0"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  شرح و جزئیات فعالیت:
                </label>
                <input
                  name="wsDesc"
                  defaultValue={editingWorkshop?.description || ''}
                  placeholder="مثال: عملیات نوبت‌کاری پیوسته ۲۴ ساعته"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddWorkshopOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md cursor-pointer transition"
                >
                  ذخیره کارگاه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT WORKSHOP STAFF MEMBER */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                <span>{editingStaff ? 'ویرایش پرسنل کارگاه' : 'افزودن نیروی جدید به کارگاه'}</span>
              </h4>
              <button
                onClick={() => setIsAddStaffOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  نام و نام خانوادگی نیرو:
                </label>
                <input
                  name="stName"
                  required
                  defaultValue={editingStaff?.name || ''}
                  placeholder="مثال: رضا مرادی"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  نقش / سمت کاری:
                </label>
                <input
                  name="stRole"
                  required
                  defaultValue={editingStaff?.role || 'اپراتور'}
                  placeholder="مثال: سرشیفت، تکنسین، راننده، بازرس"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  انتساب به کارگاه:
                </label>
                <select
                  name="stWorkshop"
                  defaultValue={editingStaff?.workshopId || selectedWorkshopId}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                >
                  {workshops.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  گروه شیفت کاری منتسب:
                </label>
                <select
                  name="stGroup"
                  defaultValue={editingStaff?.groupId || 'group-a'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                >
                  {rosterConfig.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <IranMobileInput
                value={staffPhoneInput}
                onChange={setStaffPhoneInput}
                label="شماره تماس جهت جایگزینی و سرویس:"
                placeholder="مثال: 09121234567"
              />

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddStaffOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black bg-blue-900 hover:bg-blue-800 text-white shadow-md cursor-pointer transition"
                >
                  ذخیره پرسنل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
