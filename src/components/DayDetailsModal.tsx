import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  ArrowRightLeft,
  Sun,
  Moon,
  Coffee,
  HeartHandshake,
  FileText,
  Trash2,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  Users,
  User,
  Layers,
  Building2,
  Search,
  RotateCcw,
} from 'lucide-react';
import { ShiftProfile, DayOverride, ShiftPatternStep } from '../types';
import {
  formatJalaliReadable,
  toPersianDigits,
  toEnglishDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
} from '../utils/jalali';
import { getHolidayForDay, getEventForDay } from '../utils/holidays';
import {
  resolveShiftForDate,
  arePatternsEqual,
  getPatternSummaryLabel,
} from '../utils/patternEngine';
import { useModalBackButton } from '../utils/backButtonManager';
import { resolveSwapPersonName, resolveSubstituteName } from '../utils/profileNameResolver';

interface DayDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  month: number;
  day: number;
  activeProfile: ShiftProfile;
  allProfiles: ShiftProfile[];
  currentOverride?: DayOverride;
  dayOverrides?: DayOverride[];
  initialAction?: 'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'note';
  onSaveOverride: (override: DayOverride) => void;
  onSaveMultipleOverrides?: (overrides: DayOverride[]) => void;
  onDeleteOverride: (overrideId: string | string[]) => void;
  onSelectProfile: (profileId: string) => void;
}

export const DayDetailsModal: React.FC<DayDetailsModalProps> = ({
  isOpen,
  onClose,
  year,
  month,
  day,
  activeProfile,
  allProfiles,
  currentOverride,
  dayOverrides = [],
  initialAction,
  onSaveOverride,
  onSaveMultipleOverrides,
  onDeleteOverride,
  onSelectProfile,
}) => {
  // Mobile Back Button Support
  useModalBackButton(isOpen, onClose);

  // Active sub-form
  const [activeAction, setActiveAction] = useState<
    'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'note'
  >('view');

  // Form states
  const [selectedTargetProfileId, setSelectedTargetProfileId] = useState<string>(activeProfile.id);
  const [leaveType, setLeaveType] = useState<DayOverride['leaveType']>('annual');
  const [hourlyLeaveHours, setHourlyLeaveHours] = useState<number>(2);
  const [hasSubstitute, setHasSubstitute] = useState<boolean>(false);
  const [substituteName, setSubstituteName] = useState<string>('');
  const [selectedSubstituteProfileId, setSelectedSubstituteProfileId] = useState<string | null>(null);
  const [substituteSearchFilter, setSubstituteSearchFilter] = useState('');

  const [swapPerson, setSwapPerson] = useState<string>('');
  const [selectedColleagueProfileId, setSelectedColleagueProfileId] = useState<string | null>(null);
  const [swapDirection, setSwapDirection] = useState<'give_and_take' | 'give_shift' | 'take_shift'>('give_and_take');
  const [manualShiftType, setManualShiftType] = useState<'night' | 'day' | 'evening' | '24h' | 'custom'>('night');
  const [customShiftTitle, setCustomShiftTitle] = useState<string>('شب‌کار (۱۲س)');
  const [swapStartTime, setSwapStartTime] = useState<string>('07:00');
  const [swapEndTime, setSwapEndTime] = useState<string>('19:00');
  const [colleagueSearchFilter, setColleagueSearchFilter] = useState('');

  const [overtimeHours, setOvertimeHours] = useState<number>(4);
  const [neutralWorkHours, setNeutralWorkHours] = useState<number>(2);
  const [hourlyWorkReason, setHourlyWorkReason] = useState<string>('پاس ساعتی / ماموریت اداری');

  // Dedicated independent note states to prevent cross-contamination between tabs
  const [dailyNoteText, setDailyNoteText] = useState<string>('');
  const [swapNoteText, setSwapNoteText] = useState<string>('');
  const [leaveNoteText, setLeaveNoteText] = useState<string>('');
  const [overtimeNoteText, setOvertimeNoteText] = useState<string>('');
  const [hourlyWorkNoteText, setHourlyWorkNoteText] = useState<string>('');

  // Synchronize state when modal opens or props change
  useEffect(() => {
    if (!isOpen) return;

    if (initialAction) {
      setActiveAction(initialAction);
    } else if (currentOverride) {
      setActiveAction(currentOverride.type as any);
    } else {
      setActiveAction('view');
    }

    setSelectedTargetProfileId(activeProfile.id);

    // Leave values
    setLeaveType(currentOverride?.leaveType || 'annual');
    setHourlyLeaveHours(currentOverride?.hourlyLeaveHours || 2);
    setHasSubstitute(currentOverride?.hasSubstitute ?? false);

    // Dynamically resolve substitute name and profile ID from allProfiles
    let initialSubName = currentOverride?.substituteName || '';
    let initialSubProfileId = currentOverride?.substituteProfileId || null;
    if (initialSubProfileId) {
      const p = allProfiles.find((x) => x.id === initialSubProfileId);
      if (p) initialSubName = p.personName?.trim() || p.name?.trim() || '';
    } else if (initialSubName) {
      const p = allProfiles.find(
        (x) =>
          x.id === initialSubName ||
          (x.personName && x.personName.trim() === initialSubName.trim()) ||
          (x.name && x.name.trim() === initialSubName.trim())
      );
      if (p) {
        initialSubProfileId = p.id;
        initialSubName = p.personName?.trim() || p.name?.trim() || initialSubName;
      }
    }
    setSubstituteName(initialSubName);
    setSelectedSubstituteProfileId(initialSubProfileId);

    // Swap values - Dynamically resolve partner colleague name and profile ID
    let initialSwapName = currentOverride?.swapPerson || '';
    let initialSwapProfileId = currentOverride?.swapPartnerProfileId || null;
    if (initialSwapProfileId) {
      const p = allProfiles.find((x) => x.id === initialSwapProfileId);
      if (p) initialSwapName = p.personName?.trim() || p.name?.trim() || '';
    } else if (initialSwapName) {
      const p = allProfiles.find(
        (x) =>
          x.id === initialSwapName ||
          (x.personName && x.personName.trim() === initialSwapName.trim()) ||
          (x.name && x.name.trim() === initialSwapName.trim())
      );
      if (p) {
        initialSwapProfileId = p.id;
        initialSwapName = p.personName?.trim() || p.name?.trim() || initialSwapName;
      }
    }
    setSwapPerson(initialSwapName);
    setSelectedColleagueProfileId(initialSwapProfileId);
    setSwapStartTime(currentOverride?.startTime || '07:00');
    setSwapEndTime(currentOverride?.endTime || '19:00');

    const initialDir = currentOverride?.swapDirection || 'give_and_take';
    setSwapDirection(initialDir);
    if (currentOverride?.shiftTitle?.includes('روز')) {
      setManualShiftType('day');
      setCustomShiftTitle(currentOverride.shiftTitle);
    } else if (currentOverride?.shiftTitle?.includes('شب')) {
      setManualShiftType('night');
      setCustomShiftTitle(currentOverride.shiftTitle);
    } else if (currentOverride?.shiftTitle?.includes('عصر')) {
      setManualShiftType('evening');
      setCustomShiftTitle(currentOverride.shiftTitle);
    } else if (currentOverride?.shiftTitle?.includes('۲۴')) {
      setManualShiftType('24h');
      setCustomShiftTitle(currentOverride.shiftTitle);
    } else if (currentOverride?.shiftTitle) {
      setManualShiftType('custom');
      setCustomShiftTitle(currentOverride.shiftTitle);
    } else {
      setManualShiftType('night');
      setCustomShiftTitle('شب‌کار (۱۲س)');
    }

    // Other values
    setOvertimeHours(currentOverride?.overtimeHours || 4);
    setNeutralWorkHours(currentOverride?.neutralWorkHours || 2);
    setHourlyWorkReason(currentOverride?.hourlyWorkReason || 'پاس ساعتی / ماموریت اداری');

    // Separate notes according to override type so daily notes do NOT bleed into leave/swap/overtime
    const initialDaily = currentOverride?.type === 'note'
      ? (currentOverride.noteText || '')
      : (currentOverride?.dailyNoteText || '');
    setDailyNoteText(initialDaily);

    setSwapNoteText(currentOverride?.type === 'swap' ? currentOverride.noteText || '' : '');
    setLeaveNoteText(currentOverride?.type === 'leave' ? currentOverride.noteText || '' : '');
    setOvertimeNoteText(currentOverride?.type === 'overtime' ? currentOverride.noteText || '' : '');
    setHourlyWorkNoteText(currentOverride?.type === 'hourly_work' ? currentOverride.noteText || '' : '');

    setColleagueSearchFilter('');
    setSubstituteSearchFilter('');
  }, [isOpen, currentOverride, initialAction, activeProfile.id, year, month, day]);

  if (!isOpen) return null;

  const targetDate = { year, month, day };
  const weekdayIdx = getWeekdayIndex(targetDate);
  const weekdayName = WEEKDAY_NAMES_FA[weekdayIdx];
  const holiday = getHolidayForDay(month, day, year);
  const event = getEventForDay(month, day, year);

  const targetProfile =
    allProfiles.find((p) => p.id === selectedTargetProfileId) || activeProfile;

  // Existing override specifically registered for this targetProfile on this day
  const existingOverride =
    currentOverride ||
    dayOverrides.find(
      (o) =>
        o.profileId === targetProfile.id &&
        o.jalaliYear === year &&
        o.jalaliMonth === month &&
        o.jalaliDay === day
    );

  const resolved = resolveShiftForDate(
    targetProfile,
    targetDate,
    existingOverride ? [existingOverride] : []
  );

  // Helper to clear/cancel overrides for this date (handles both sides of a swap or replacement)
  const handleClearOverride = () => {
    const idsToDelete: string[] = [];

    if (existingOverride) {
      idsToDelete.push(existingOverride.id);
      if (existingOverride.swapPartnerProfileId) {
        idsToDelete.push(`override-${existingOverride.swapPartnerProfileId}-${year}-${month}-${day}`);
      }
      if (existingOverride.substituteProfileId) {
        idsToDelete.push(`override-${existingOverride.substituteProfileId}-${year}-${month}-${day}`);
      }
    }

    if (currentOverride && !idsToDelete.includes(currentOverride.id)) {
      idsToDelete.push(currentOverride.id);
      if (currentOverride.swapPartnerProfileId) {
        idsToDelete.push(`override-${currentOverride.swapPartnerProfileId}-${year}-${month}-${day}`);
      }
      if (currentOverride.substituteProfileId) {
        idsToDelete.push(`override-${currentOverride.substituteProfileId}-${year}-${month}-${day}`);
      }
    }

    // Also look through dayOverrides for any partner override linked to targetProfile on this exact date
    dayOverrides.forEach((ov) => {
      if (
        ov.jalaliYear === year &&
        ov.jalaliMonth === month &&
        ov.jalaliDay === day &&
        (ov.swapPartnerProfileId === targetProfile.id || ov.substituteProfileId === targetProfile.id)
      ) {
        if (!idsToDelete.includes(ov.id)) {
          idsToDelete.push(ov.id);
        }
      }
    });

    if (idsToDelete.length > 0) {
      onDeleteOverride(idsToDelete.length === 1 ? idsToDelete[0] : idsToDelete);
    }
    onClose();
  };

  // Other colleagues split into same-pattern and different-pattern
  const targetPatternLabel = getPatternSummaryLabel(targetProfile.patternSteps);
  const samePatternColleagues = allProfiles.filter(
    (p) => p.id !== targetProfile.id && arePatternsEqual(p.patternSteps, targetProfile.patternSteps)
  );
  const differentPatternColleagues = allProfiles.filter(
    (p) => p.id !== targetProfile.id && !arePatternsEqual(p.patternSteps, targetProfile.patternSteps)
  );

  // --- SAVE LEAVE HANDLER ---
  const handleSaveLeave = (e: React.FormEvent) => {
    e.preventDefault();

    // Match substitute profile if chosen
    const substituteMatchedProfile = hasSubstitute
      ? allProfiles.find(
          (p) =>
            p.id !== targetProfile.id &&
            (p.id === selectedSubstituteProfileId ||
              p.personName.trim().toLowerCase() === substituteName.trim().toLowerCase())
        )
      : null;

    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'leave',
      leaveType,
      hourlyLeaveHours: leaveType === 'hourly' ? Number(hourlyLeaveHours) || 2 : undefined,
      hasSubstitute,
      substituteName: hasSubstitute
        ? substituteMatchedProfile
          ? substituteMatchedProfile.personName
          : substituteName.trim() || undefined
        : undefined,
      substituteProfileId: hasSubstitute ? substituteMatchedProfile?.id : undefined,
      noteText: leaveNoteText.trim() || undefined,
      dailyNoteText: dailyNoteText.trim() || currentOverride?.dailyNoteText || undefined,
      createdAt: new Date().toISOString(),
    };

    // If a substitute colleague is selected, create a coverage shift for them on this day
    if (hasSubstitute && substituteMatchedProfile) {
      const myScheduledShift = resolveShiftForDate(targetProfile, targetDate, []);
      const partnerCoverageOverride: DayOverride = {
        id: `override-${substituteMatchedProfile.id}-${year}-${month}-${day}`,
        profileId: substituteMatchedProfile.id,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        type: 'custom_shift',
        shiftTitle: `جانشین ${targetProfile.personName} (${myScheduledShift.step.title})`,
        startTime: myScheduledShift.step.startTime,
        endTime: myScheduledShift.step.endTime,
        customColor: '#059669', // Emerald
        noteText: `جانشینی شیفت برای مرخصی ${targetProfile.personName}`,
        createdAt: new Date().toISOString(),
      };

      if (onSaveMultipleOverrides) {
        onSaveMultipleOverrides([newOverride, partnerCoverageOverride]);
      } else {
        onSaveOverride(newOverride);
        onSaveOverride(partnerCoverageOverride);
      }
    } else {
      // If user had an old substitute profile and now switched to without substitute, remove old substitute coverage
      if (currentOverride?.substituteProfileId && currentOverride.substituteProfileId !== substituteMatchedProfile?.id) {
        onDeleteOverride(`override-${currentOverride.substituteProfileId}-${year}-${month}-${day}`);
      }
      onSaveOverride(newOverride);
    }

    onClose();
  };

  // --- SAVE SWAP HANDLER ---
  const handleSaveSwap = (e: React.FormEvent) => {
    e.preventDefault();

    const enteredName = swapPerson.trim();
    if (!enteredName) {
      alert('لطفاً نام همکار طرف جابجایی را انتخاب یا وارد فرمایید.');
      return;
    }

    // Match profile by selected ID or entered name
    const matchedProfile = allProfiles.find(
      (p) =>
        p.id !== targetProfile.id &&
        (p.id === selectedColleagueProfileId ||
          p.personName.trim().toLowerCase() === enteredName.toLowerCase() ||
          p.name.trim().toLowerCase() === enteredName.toLowerCase())
    );

    // Current shift of targetProfile on this day
    const myCurrentShift = resolveShiftForDate(targetProfile, targetDate, []);

    // Current scheduled shift of colleague on this day
    const colleagueShift = matchedProfile
      ? resolveShiftForDate(matchedProfile, targetDate, dayOverrides || [])
      : null;

    // Determine shift attributes based on manual selection or colleague shift
    let chosenShiftTitle = customShiftTitle.trim() || 'شیفت کاری';
    let chosenShiftColor = '#4f46e5';
    let chosenStartTime = swapStartTime;
    let chosenEndTime = swapEndTime;

    if (manualShiftType === 'day') {
      chosenShiftTitle = 'روزکار (۱۲س)';
      chosenShiftColor = '#10b981';
      chosenStartTime = '07:00';
      chosenEndTime = '19:00';
    } else if (manualShiftType === 'night') {
      chosenShiftTitle = 'شب‌کار (۱۲س)';
      chosenShiftColor = '#4f46e5';
      chosenStartTime = '19:00';
      chosenEndTime = '07:00';
    } else if (manualShiftType === 'evening') {
      chosenShiftTitle = 'عصرکار (۸س)';
      chosenShiftColor = '#f59e0b';
      chosenStartTime = '15:00';
      chosenEndTime = '23:00';
    } else if (manualShiftType === '24h') {
      chosenShiftTitle = 'شیفت ۲۴ ساعته';
      chosenShiftColor = '#8b5cf6';
      chosenStartTime = '07:00';
      chosenEndTime = '07:00';
    }

    let targetShiftTitle = chosenShiftTitle;
    let targetShiftColor = chosenShiftColor;
    let targetStartTime: string | undefined = chosenStartTime;
    let targetEndTime: string | undefined = chosenEndTime;
    let defaultNoteText = '';

    if (swapDirection === 'give_shift') {
      // User is giving away their shift -> user becomes Off
      targetShiftTitle = 'استراحت / آف';
      targetShiftColor = '#06b6d4';
      targetStartTime = undefined;
      targetEndTime = undefined;
      defaultNoteText = `واگذاری شیفت به ${matchedProfile ? matchedProfile.personName : enteredName}`;
    } else if (swapDirection === 'take_shift') {
      // User is taking colleague's shift -> user works
      if (colleagueShift && colleagueShift.step.type !== 'off') {
        targetShiftTitle = colleagueShift.step.title;
        targetShiftColor = colleagueShift.step.color;
        targetStartTime = colleagueShift.step.startTime || targetStartTime;
        targetEndTime = colleagueShift.step.endTime || targetEndTime;
      }
      defaultNoteText = `پوشش شیفت بجای ${matchedProfile ? matchedProfile.personName : enteredName}`;
    } else {
      // give_and_take
      if (colleagueShift) {
        targetShiftTitle = colleagueShift.step.title;
        targetShiftColor = colleagueShift.step.color;
        targetStartTime = colleagueShift.step.startTime || targetStartTime;
        targetEndTime = colleagueShift.step.endTime || targetEndTime;
      }
      defaultNoteText = `تبادل شیفت با ${matchedProfile ? matchedProfile.personName : enteredName}`;
    }

    const targetOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'swap',
      swapPerson: matchedProfile ? matchedProfile.personName : enteredName,
      swapPartnerProfileId: matchedProfile?.id,
      swapDirection,
      shiftTitle: targetShiftTitle,
      startTime: targetStartTime,
      endTime: targetEndTime,
      customColor: targetShiftColor,
      swapTargetShiftTitle: targetShiftTitle,
      swapOriginShiftTitle: myCurrentShift.step.title,
      noteText: swapNoteText.trim() || defaultNoteText,
      dailyNoteText: dailyNoteText.trim() || currentOverride?.dailyNoteText || undefined,
      createdAt: new Date().toISOString(),
    };

    // If colleague is a registered profile, create their counterpart swap override
    if (matchedProfile) {
      let partnerShiftTitle = myCurrentShift.step.title;
      let partnerShiftColor = myCurrentShift.step.color;
      let partnerStartTime: string | undefined = myCurrentShift.step.startTime;
      let partnerEndTime: string | undefined = myCurrentShift.step.endTime;
      let partnerDirection: DayOverride['swapDirection'] = 'give_and_take';
      let partnerNote = `جابجایی شیفت با ${targetProfile.personName}`;

      if (swapDirection === 'give_shift') {
        // Partner covers the user's shift
        partnerDirection = 'take_shift';
        partnerShiftTitle = myCurrentShift.step.title;
        partnerShiftColor = myCurrentShift.step.color;
        partnerStartTime = myCurrentShift.step.startTime;
        partnerEndTime = myCurrentShift.step.endTime;
        partnerNote = `پوشش شیفت بجای ${targetProfile.personName}`;
      } else if (swapDirection === 'take_shift') {
        // Partner is relieved and gets Off
        partnerDirection = 'give_shift';
        partnerShiftTitle = 'استراحت / آف';
        partnerShiftColor = '#06b6d4';
        partnerStartTime = undefined;
        partnerEndTime = undefined;
        partnerNote = `واگذاری شیفت به ${targetProfile.personName}`;
      } else {
        // Partner takes user's original shift
        partnerDirection = 'give_and_take';
        partnerShiftTitle = myCurrentShift.step.title;
        partnerShiftColor = myCurrentShift.step.color;
        partnerStartTime = myCurrentShift.step.startTime;
        partnerEndTime = myCurrentShift.step.endTime;
        partnerNote = `تبادل شیفت با ${targetProfile.personName}`;
      }

      const partnerOverride: DayOverride = {
        id: `override-${matchedProfile.id}-${year}-${month}-${day}`,
        profileId: matchedProfile.id,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        type: 'swap',
        swapPerson: targetProfile.personName,
        swapPartnerProfileId: targetProfile.id,
        swapDirection: partnerDirection,
        shiftTitle: partnerShiftTitle,
        startTime: partnerStartTime,
        endTime: partnerEndTime,
        customColor: partnerShiftColor,
        swapTargetShiftTitle: partnerShiftTitle,
        swapOriginShiftTitle: colleagueShift?.step.title,
        noteText: partnerNote,
        createdAt: new Date().toISOString(),
      };

      // If user had a different partner previously, clean up old partner override
      if (currentOverride?.swapPartnerProfileId && currentOverride.swapPartnerProfileId !== matchedProfile.id) {
        onDeleteOverride(`override-${currentOverride.swapPartnerProfileId}-${year}-${month}-${day}`);
      }

      if (onSaveMultipleOverrides) {
        onSaveMultipleOverrides([targetOverride, partnerOverride]);
      } else {
        onSaveOverride(targetOverride);
        onSaveOverride(partnerOverride);
      }
    } else {
      onSaveOverride(targetOverride);
    }

    onClose();
  };

  // --- SAVE OVERTIME HANDLER ---
  const handleSaveOvertime = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'overtime',
      overtimeHours: Number(overtimeHours) || 4,
      startTime: swapStartTime,
      endTime: swapEndTime,
      noteText: overtimeNoteText.trim() || undefined,
      dailyNoteText: dailyNoteText.trim() || currentOverride?.dailyNoteText || undefined,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  // --- SAVE HOURLY WORK HANDLER ---
  const handleSaveHourlyWork = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'hourly_work',
      neutralWorkHours: Number(neutralWorkHours) || 2,
      hourlyWorkReason: hourlyWorkReason.trim() || 'پاس ساعتی / ماموریت',
      noteText: hourlyWorkNoteText.trim() || undefined,
      dailyNoteText: dailyNoteText.trim() || currentOverride?.dailyNoteText || undefined,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  // --- SAVE NOTE HANDLER ---
  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDailyNote = dailyNoteText.trim();
    if (!cleanDailyNote) {
      if (currentOverride?.type === 'note') {
        handleClearOverride();
      } else if (currentOverride) {
        // Just clear dailyNoteText from existing override
        const updated: DayOverride = {
          ...currentOverride,
          dailyNoteText: undefined,
        };
        onSaveOverride(updated);
        onClose();
      }
      return;
    }

    if (currentOverride && currentOverride.type !== 'note') {
      // Keep existing override (swap/leave/overtime) and attach this daily note to it!
      const updated: DayOverride = {
        ...currentOverride,
        dailyNoteText: cleanDailyNote,
      };
      onSaveOverride(updated);
      onClose();
      return;
    }

    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'note',
      noteText: cleanDailyNote,
      dailyNoteText: cleanDailyNote,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col text-slate-800 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-sm shadow-2xs">
              {toPersianDigits(day)}
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>{weekdayName}</span>
                <span>{toPersianDigits(day)}</span>
                <span>{MONTH_NAMES_FA[month - 1]}</span>
                <span>{toPersianDigits(year)}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                همکار فعال: <strong className="text-slate-700 dark:text-slate-200">{targetProfile.personName}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200/50 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {/* Holiday / Event notices */}
          {holiday ? (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center gap-2 text-rose-800 dark:text-rose-300">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span className="font-bold text-xs">{holiday.title} (تعطیل رسمی)</span>
            </div>
          ) : event ? (
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="text-[10px] font-bold text-slate-500">مناسبت:</span>
              <span className="text-xs">{event.title}</span>
            </div>
          ) : null}

          {/* Current Day Shift Status Summary Card */}
          <div
            className="p-4 rounded-2xl border text-white shadow-xs space-y-2 relative overflow-hidden"
            style={{
              backgroundColor: resolved.displayColor,
              borderColor: resolved.displayColor,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black bg-black/20 backdrop-blur-xs px-2.5 py-1 rounded-xl flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center text-[10px] font-black shadow-xs">
                  {resolved.shortCode}
                </span>
                <span>{resolved.displayTitle}</span>
              </span>
              <span className="text-xs font-mono font-bold">
                {resolved.displayTime}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/90 pt-1 border-t border-white/20">
              <span>کارگاه / شرکت: {targetProfile.companyName || 'مشخص نشده'}</span>
              <span>
                {resolved.isOff ? 'روز استراحت' : 'روز کاری'}
              </span>
            </div>

            {resolved.override && (
              <div className="text-[11px] bg-white/20 p-2.5 rounded-xl text-white font-medium space-y-1">
                {resolved.override.type === 'leave' && (
                  <div>
                    ✈️ مرخصی {resolved.override.leaveType === 'sick' ? 'استعلاجی' : 'استحقاقی'} ثبت شده است.
                    {resolved.override.hasSubstitute && (
                      <span className="block text-[10px] opacity-95">
                        جانشین: {resolveSubstituteName(resolved.override, allProfiles)}
                      </span>
                    )}
                  </div>
                )}
                {resolved.override.type === 'swap' && (
                  <div>
                    🔄 جابجایی شیفت با <strong>{resolveSwapPersonName(resolved.override, allProfiles)}</strong> ثبت شده است.
                  </div>
                )}
                {resolved.override.type === 'overtime' && (
                  <div>⚡ اضافه‌کاری ({resolved.override.overtimeHours || 0} ساعت)</div>
                )}
                {resolved.override.noteText && (
                  <p className="text-[10px] opacity-95">
                    {resolved.override.type === 'note' ? '📝 یادداشت:' : 'توضیحات:'} {resolved.override.noteText}
                  </p>
                )}
                {resolved.override.dailyNoteText && resolved.override.dailyNoteText !== resolved.override.noteText && (
                  <p className="text-[10px] opacity-95 text-amber-200">
                    📝 یادداشت روزانه: {resolved.override.dailyNoteText}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Action Tabs for this day */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white">
                ثبت جابجایی، مرخصی یا یادداشت کاری:
              </label>
              {existingOverride && (
                <span className="text-[10px] px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-800">
                  تغییر فعال در این روز
                </span>
              )}
            </div>

            <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setActiveAction('swap')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'swap'
                    ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>🔄</span>
                <span>جابجایی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('leave')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'leave'
                    ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>✈️</span>
                <span>مرخصی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('overtime')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'overtime'
                    ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>⚡</span>
                <span>اضافه‌کار</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('hourly_work')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'hourly_work'
                    ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>⏱️</span>
                <span>ساعتی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('note')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'note'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>📝</span>
                <span>یادداشت</span>
              </button>
            </div>

            {/* Sub-form: SHIFT SWAP (جابجایی شیفت) */}
            {activeAction === 'swap' && (
              <form
                onSubmit={handleSaveSwap}
                className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-4 animate-in fade-in"
              >
                {/* Active Swap Status Banner */}
                {existingOverride && existingOverride.type === 'swap' && (
                  <div className="p-3 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700/80 rounded-xl flex items-center justify-between gap-2 shadow-2xs">
                    <div className="text-xs text-amber-950 dark:text-amber-200">
                      <strong className="block font-black text-amber-700 dark:text-amber-300">
                        جابجایی فعال با {existingOverride.swapPerson || 'همکار'}:
                      </strong>
                      <span className="text-[11px] opacity-90">
                        شیفت در این روز تغییر یافته است. برای بازگشت به نوبت اصلی الگو، از دکمه لغو جابجایی در پایین فرم استفاده کنید.
                      </span>
                    </div>
                  </div>
                )}

                {/* Colleague Selection */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                      انتخاب همکار طرف جابجایی شیفت در این روز:
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold">
                      ({toPersianDigits(samePatternColleagues.length + differentPatternColleagues.length)} همکار ثبت‌شده)
                    </span>
                  </div>

                  {/* Colleague Search Input */}
                  {(samePatternColleagues.length + differentPatternColleagues.length) > 2 && (
                    <div className="relative">
                      <input
                        type="text"
                        value={colleagueSearchFilter}
                        onChange={(e) => setColleagueSearchFilter(e.target.value)}
                        placeholder="جستجوی نام همکار..."
                        className="w-full pl-3 pr-8 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                    </div>
                  )}

                  {/* Same-pattern colleagues list */}
                  {samePatternColleagues.filter((c) =>
                    !colleagueSearchFilter.trim()
                      ? true
                      : (c.personName || '').toLowerCase().includes(colleagueSearchFilter.trim().toLowerCase())
                  ).length > 0 && (
                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-emerald-800 dark:text-emerald-300 font-bold">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span>همکاران با الگوی یکسان ({targetPatternLabel}):</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                          هم‌الگو
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 max-h-40 overflow-y-auto p-0.5">
                        {samePatternColleagues
                          .filter((c) =>
                            !colleagueSearchFilter.trim()
                              ? true
                              : (c.personName || '').toLowerCase().includes(colleagueSearchFilter.trim().toLowerCase())
                          )
                          .map((colleague) => {
                            const colShift = resolveShiftForDate(
                              colleague,
                              targetDate,
                              dayOverrides
                            );
                            const isSelected =
                              selectedColleagueProfileId === colleague.id ||
                              swapPerson === colleague.personName;
                            return (
                              <button
                                key={colleague.id}
                                type="button"
                                onClick={() => {
                                  setSwapPerson(colleague.personName);
                                  setSelectedColleagueProfileId(colleague.id);
                                  if (colShift.step.startTime && colShift.step.endTime) {
                                    setSwapStartTime(colShift.step.startTime);
                                    setSwapEndTime(colShift.step.endTime);
                                  }
                                }}
                                className={`p-2 rounded-xl text-right transition border text-xs cursor-pointer flex items-center justify-between ${
                                  isSelected
                                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-900 dark:text-amber-200 font-bold shadow-xs'
                                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-300'
                                }`}
                              >
                                <div>
                                  <div className="font-bold flex items-center gap-1">
                                    {isSelected && <Check className="w-3.5 h-3.5 text-amber-600" />}
                                    <span>{colleague.personName}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                    شیفت او: <strong>{colShift.step.title}</strong>
                                  </div>
                                </div>
                                <span
                                  className="w-3 h-3 rounded-full shrink-0"
                                  style={{ backgroundColor: colShift.step.color }}
                                />
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Different-pattern colleagues */}
                  {differentPatternColleagues.filter((c) =>
                    !colleagueSearchFilter.trim()
                      ? true
                      : (c.personName || '').toLowerCase().includes(colleagueSearchFilter.trim().toLowerCase())
                  ).length > 0 && (
                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 font-bold">
                        سایر همکاران ثبت‌شده:
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-0.5">
                        {differentPatternColleagues
                          .filter((c) =>
                            !colleagueSearchFilter.trim()
                              ? true
                              : (c.personName || '').toLowerCase().includes(colleagueSearchFilter.trim().toLowerCase())
                          )
                          .map((colleague) => {
                            const colShift = resolveShiftForDate(
                              colleague,
                              targetDate,
                              dayOverrides
                            );
                            const isSelected =
                              selectedColleagueProfileId === colleague.id ||
                              swapPerson === colleague.personName;
                            return (
                              <button
                                key={colleague.id}
                                type="button"
                                onClick={() => {
                                  setSwapPerson(colleague.personName);
                                  setSelectedColleagueProfileId(colleague.id);
                                  if (colShift.step.startTime && colShift.step.endTime) {
                                    setSwapStartTime(colShift.step.startTime);
                                    setSwapEndTime(colShift.step.endTime);
                                  }
                                }}
                                className={`p-2 rounded-xl text-right transition border text-xs cursor-pointer flex items-center justify-between ${
                                  isSelected
                                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-900 dark:text-amber-200 font-bold shadow-xs'
                                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-300'
                                }`}
                              >
                                <div>
                                  <div className="font-bold flex items-center gap-1">
                                    {isSelected && <Check className="w-3.5 h-3.5 text-amber-600" />}
                                    <span>{colleague.personName}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                    شیفت او: <strong>{colShift.step.title}</strong>
                                  </div>
                                </div>
                                <span
                                  className="w-3 h-3 rounded-full shrink-0"
                                  style={{ backgroundColor: colShift.step.color }}
                                />
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Manual Colleague Name Input */}
                  <div>
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 block mb-1">
                      یا نام همکار طرف جابجایی را بنویسید:
                    </span>
                    <input
                      type="text"
                      value={swapPerson}
                      onChange={(e) => {
                        setSwapPerson(e.target.value);
                        setSelectedColleagueProfileId(null);
                      }}
                      placeholder="مثلاً: محمد رضایی"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Swap Preview summary */}
                {swapPerson && (
                  <div className="p-3 rounded-xl bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-[11px] space-y-1 text-amber-950 dark:text-amber-200">
                    <strong className="block font-black text-amber-900 dark:text-amber-300">
                      نتیجه جابجایی دوطرفه:
                    </strong>
                    <div>
                      • شما شیفت <strong>{swapPerson}</strong> را در این روز تحویل می‌گیرید.
                    </div>
                    <div>
                      • <strong>{swapPerson}</strong> شیفت اولیه شما ({resolved.displayTitle}) را تحویل خواهد گرفت.
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    توضیحات تکمیلی جابجایی (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={swapNoteText}
                    onChange={(e) => setSwapNoteText(e.target.value)}
                    placeholder="مثلاً: با هماهنگی سرپرست نوبت"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  {existingOverride && existingOverride.type === 'swap' ? (
                    <button
                      type="button"
                      onClick={handleClearOverride}
                      className="px-3.5 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>لغو این جابجایی</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl shadow-xs cursor-pointer active:scale-98 transition"
                  >
                    {existingOverride && existingOverride.type === 'swap'
                      ? 'بروزرسانی جابجایی شیفت'
                      : 'ثبت جابجایی شیفت در تقویم'}
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: LEAVE (مرخصی با جانشین یا بدون جانشین) */}
            {activeAction === 'leave' && (
              <form
                onSubmit={handleSaveLeave}
                className="p-4 rounded-2xl bg-pink-50/70 dark:bg-pink-950/20 border border-pink-200 dark:border-pink-900/50 space-y-4 animate-in fade-in"
              >
                {/* Active Leave Status Banner */}
                {existingOverride && existingOverride.type === 'leave' && (
                  <div className="p-3 bg-white dark:bg-slate-900 border border-pink-300 dark:border-pink-700/80 rounded-xl flex items-center justify-between gap-2 shadow-2xs">
                    <div className="text-xs text-pink-950 dark:text-pink-200">
                      <strong className="block font-black text-pink-700 dark:text-pink-300">
                        مرخصی فعال در روز {toPersianDigits(day)} {MONTH_NAMES_FA[month - 1]}:
                      </strong>
                      <span className="text-[11px] opacity-90">
                        {existingOverride.hasSubstitute && existingOverride.substituteName
                          ? `با تعیین جانشین: ${existingOverride.substituteName}`
                          : 'مرخصی بدون جانشین'}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[11px] font-bold text-pink-900 dark:text-pink-300 block mb-1">
                    نوع مرخصی:
                  </span>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 rounded-xl font-bold"
                  >
                    <option value="annual">مرخصی استحقاقی (روزانه ۲۶ روزه)</option>
                    <option value="hourly">مرخصی ساعتی (کسر ساعتی)</option>
                    <option value="sick">مرخصی استعلاجی (پزشکی / بیمارستان)</option>
                    <option value="unpaid">مرخصی بدون حقوق</option>
                  </select>
                </div>

                {leaveType === 'hourly' && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-pink-900 dark:text-pink-300">
                        مدت زمان مرخصی ساعتی (دستی یا انتخاب سریع):
                      </span>
                      <span className="text-xs font-mono font-bold text-pink-600 dark:text-pink-400">
                        {toPersianDigits(hourlyLeaveHours)} ساعت
                      </span>
                    </div>

                    <div className="relative">
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="12"
                        inputMode="decimal"
                        value={hourlyLeaveHours || ''}
                        onChange={(e) => {
                          const raw = toEnglishDigits(e.target.value);
                          const val = parseFloat(raw);
                          setHourlyLeaveHours(isNaN(val) ? 0 : val);
                        }}
                        placeholder="مثال: ۲.۵ یا ۳ ساعت"
                        className="w-full px-3 py-2 bg-pink-50/50 dark:bg-slate-800 border border-pink-300 dark:border-pink-700 rounded-xl text-xs font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
                      />
                      <span className="absolute left-3 top-2 text-[11px] font-bold text-slate-400 pointer-events-none">
                        ساعت
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {[1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8].map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setHourlyLeaveHours(h)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                            hourlyLeaveHours === h
                              ? 'bg-pink-600 text-white shadow-xs'
                              : 'bg-pink-50 dark:bg-pink-950/50 text-pink-700 dark:text-pink-300 hover:bg-pink-100'
                          }`}
                        >
                          {toPersianDigits(h)} س
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Substitute Choice: With replacement or Without replacement */}
                <div className="space-y-2 pt-1 border-t border-pink-200/70 dark:border-pink-900/40">
                  <span className="text-[11px] font-bold text-pink-900 dark:text-pink-300 block">
                    تعیین وضعیت جانشین برای این مرخصی:
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setHasSubstitute(false)}
                      className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        !hasSubstitute
                          ? 'bg-pink-600 text-white border-pink-700 shadow-xs font-bold'
                          : 'bg-white dark:bg-slate-900 border-pink-200 dark:border-pink-800 text-slate-700 dark:text-slate-300 hover:bg-pink-50/50'
                      }`}
                    >
                      <span className="text-xs font-black">🏖️ مرخصی بدون جانشین</span>
                      <span className="text-[10px] opacity-85 leading-tight">
                        (بدون حضور همکار جایگزین)
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHasSubstitute(true)}
                      className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        hasSubstitute
                          ? 'bg-pink-600 text-white border-pink-700 shadow-xs font-bold'
                          : 'bg-white dark:bg-slate-900 border-pink-200 dark:border-pink-800 text-slate-700 dark:text-slate-300 hover:bg-pink-50/50'
                      }`}
                    >
                      <span className="text-xs font-black">🤝 مرخصی با تعیین جانشین</span>
                      <span className="text-[10px] opacity-85 leading-tight">
                        (همکار جایگزین شیفت)
                      </span>
                    </button>
                  </div>
                </div>

                {/* Substitute Selector Form (when hasSubstitute === true) */}
                {hasSubstitute && (
                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-pink-300 dark:border-pink-800 space-y-2.5 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-pink-900 dark:text-pink-300">
                        انتخاب همکار به عنوان جانشین شما:
                      </span>
                      {selectedSubstituteProfileId && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                          <Check className="w-3 h-3" /> انتخاب شده
                        </span>
                      )}
                    </div>

                    {/* Search substitute colleagues */}
                    {allProfiles.filter((p) => p.id !== targetProfile.id).length > 2 && (
                      <div className="relative">
                        <input
                          type="text"
                          value={substituteSearchFilter}
                          onChange={(e) => setSubstituteSearchFilter(e.target.value)}
                          placeholder="جستجوی نام همکار جانشین..."
                          className="w-full pl-3 pr-8 py-1.5 bg-pink-50/40 dark:bg-slate-800 border border-pink-200 dark:border-pink-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-pink-500"
                        />
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                      </div>
                    )}

                    {/* Quick select list */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-0.5">
                      {allProfiles
                        .filter((p) => p.id !== targetProfile.id)
                        .filter((c) =>
                          !substituteSearchFilter.trim()
                            ? true
                            : (c.personName || '').toLowerCase().includes(substituteSearchFilter.trim().toLowerCase())
                        )
                        .map((colleague) => {
                          const colShift = resolveShiftForDate(
                            colleague,
                            targetDate,
                            dayOverrides
                          );
                          const isSelected =
                            selectedSubstituteProfileId === colleague.id ||
                            substituteName === colleague.personName;
                          return (
                            <button
                              key={colleague.id}
                              type="button"
                              onClick={() => {
                                setSubstituteName(colleague.personName);
                                setSelectedSubstituteProfileId(colleague.id);
                              }}
                              className={`p-2 rounded-xl text-right transition border text-xs cursor-pointer flex items-center justify-between ${
                                isSelected
                                  ? 'bg-pink-50 dark:bg-pink-950/60 border-pink-500 text-pink-900 dark:text-pink-200 font-bold shadow-xs'
                                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-pink-300'
                              }`}
                            >
                              <div>
                                <div className="font-bold flex items-center gap-1">
                                  {isSelected && <Check className="w-3.5 h-3.5 text-pink-600" />}
                                  <span>{colleague.personName}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                  نوبت او: {colShift.step.title}
                                </div>
                              </div>
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: colShift.step.color }}
                              />
                            </button>
                          );
                        })}
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-500 block mb-1">
                        یا نام همکار جانشین را دستی بنویسید:
                      </span>
                      <input
                        type="text"
                        value={substituteName}
                        onChange={(e) => {
                          setSubstituteName(e.target.value);
                          setSelectedSubstituteProfileId(null);
                        }}
                        placeholder="نام همکار جانشین..."
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 rounded-xl font-bold focus:outline-none focus:border-pink-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    توضیحات مرخصی (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={leaveNoteText}
                    onChange={(e) => setLeaveNoteText(e.target.value)}
                    placeholder="مثلاً: هماهنگ‌شده با سرپرست نوبت"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  {existingOverride && existingOverride.type === 'leave' ? (
                    <button
                      type="button"
                      onClick={handleClearOverride}
                      className="px-3.5 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>لغو این مرخصی</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl shadow-xs cursor-pointer active:scale-98 transition"
                  >
                    {existingOverride && existingOverride.type === 'leave'
                      ? 'بروزرسانی مرخصی'
                      : 'ثبت مرخصی در تقویم'}
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Overtime (اضافه کاری) */}
            {activeAction === 'overtime' && (
              <form
                onSubmit={handleSaveOvertime}
                className="p-4 rounded-2xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50 space-y-3 animate-in fade-in"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-orange-900 dark:text-orange-300">
                      میزان ساعت اضافه‌کاری (دستی یا انتخاب سریع):
                    </span>
                    <span className="text-xs font-mono font-bold text-orange-600 dark:text-orange-400">
                      {toPersianDigits(overtimeHours)} ساعت
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="24"
                      inputMode="decimal"
                      value={overtimeHours || ''}
                      onChange={(e) => {
                        const raw = toEnglishDigits(e.target.value);
                        const val = parseFloat(raw);
                        setOvertimeHours(isNaN(val) ? 0 : val);
                      }}
                      placeholder="مثال: ۳.۵ یا ۵"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-700 rounded-xl text-xs font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <span className="absolute left-3 top-2 text-[11px] font-bold text-slate-400 pointer-events-none">
                      ساعت
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {[1, 2, 3, 3.5, 4, 5, 6, 8, 10, 12, 16].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setOvertimeHours(h)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                          overtimeHours === h
                            ? 'bg-orange-600 text-white shadow-xs'
                            : 'bg-orange-100 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 hover:bg-orange-200'
                        }`}
                      >
                        {toPersianDigits(h)} س
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    توضیحات اضافه‌کار (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={overtimeNoteText}
                    onChange={(e) => setOvertimeNoteText(e.target.value)}
                    placeholder="توضیحات..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800 rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  {existingOverride && existingOverride.type === 'overtime' ? (
                    <button
                      type="button"
                      onClick={handleClearOverride}
                      className="px-3.5 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>لغو اضافه‌کاری</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl shadow-xs cursor-pointer active:scale-98 transition"
                  >
                    ثبت اضافه‌کاری
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Hourly Work (کارکرد ساعتی قانون کار) */}
            {activeAction === 'hourly_work' && (
              <form
                onSubmit={handleSaveHourlyWork}
                className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900/50 space-y-3 animate-in fade-in"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-sky-900 dark:text-sky-300">
                      میزان کارکرد ساعتی (دستی یا انتخاب سریع):
                    </span>
                    <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400">
                      {toPersianDigits(neutralWorkHours)} ساعت
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="24"
                      inputMode="decimal"
                      value={neutralWorkHours || ''}
                      onChange={(e) => {
                        const raw = toEnglishDigits(e.target.value);
                        const val = parseFloat(raw);
                        setNeutralWorkHours(isNaN(val) ? 0 : val);
                      }}
                      placeholder="مثال: ۳.۵ یا ۸"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 rounded-xl text-xs font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <span className="absolute left-3 top-2 text-[11px] font-bold text-slate-400 pointer-events-none">
                      ساعت
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {[1, 2, 3, 3.5, 4, 5, 6, 7, 7.33, 8, 12].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setNeutralWorkHours(h)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                          neutralWorkHours === h
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'bg-sky-100 dark:bg-sky-900/40 text-sky-800 dark:text-sky-200 hover:bg-sky-200'
                        }`}
                      >
                        {toPersianDigits(h)} س
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-sky-900 dark:text-sky-300 block mb-1">
                    عنوان / دلیل کارکرد ساعتی:
                  </span>
                  <input
                    type="text"
                    value={hourlyWorkReason}
                    onChange={(e) => setHourlyWorkReason(e.target.value)}
                    placeholder="مثلاً: پاس اداری، ماموریت ساعتی بیرون شرکت..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl font-bold"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    توضیحات تکمیلی (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={hourlyWorkNoteText}
                    onChange={(e) => setHourlyWorkNoteText(e.target.value)}
                    placeholder="توضیحات..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl"
                  />
                </div>
              
                <div className="flex items-center justify-between pt-1">
                  {existingOverride && existingOverride.type === 'hourly_work' ? (
                    <button
                      type="button"
                      onClick={handleClearOverride}
                      className="px-3.5 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>لغو کارکرد ساعتی</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl shadow-xs cursor-pointer active:scale-98 transition"
                  >
                    ثبت کارکرد ساعتی
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Note (یادداشت) */}
            {activeAction === 'note' && (
              <form
                onSubmit={handleSaveNote}
                className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 space-y-3 animate-in fade-in"
              >
                <div>
                  <span className="text-[11px] font-bold text-indigo-900 dark:text-indigo-300 block mb-1">
                    یادداشت کاری یا شخصی برای این روز:
                  </span>
                  <textarea
                    rows={3}
                    value={dailyNoteText}
                    onChange={(e) => setDailyNoteText(e.target.value)}
                    placeholder="نکات مهم، تغییرات شیفت یا گزارش کاری این روز..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  {existingOverride && existingOverride.type === 'note' ? (
                    <button
                      type="button"
                      onClick={handleClearOverride}
                      className="px-3.5 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف یادداشت</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-xs cursor-pointer active:scale-98 transition"
                  >
                    ثبت یادداشت
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
