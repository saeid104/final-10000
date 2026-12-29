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
  Info,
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
  getPatternForDate,
  arePatternsEqual,
  getPatternSummaryLabel,
} from '../utils/patternEngine';
import { useModalBackButton } from '../utils/backButtonManager';
import { resolveSwapPersonName, resolveSubstituteName } from '../utils/profileNameResolver';
import { findDayOverrideForDate, findRelatedOverrideIds } from '../utils/overrideIntegrity';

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
  initialAction?: 'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'mission' | 'note';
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
  currentOverride: suggestedOverride,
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
    'view' | 'leave' | 'swap' | 'overtime' | 'hourly_work' | 'mission' | 'note'
  >('view');

  // Form states
  const [selectedTargetProfileId, setSelectedTargetProfileId] = useState<string>(activeProfile.id);
  const [leaveType, setLeaveType] = useState<DayOverride['leaveType']>('annual');
  const [hourlyLeaveHours, setHourlyLeaveHours] = useState<number>(2);
  const [hasSubstitute, setHasSubstitute] = useState<boolean>(false);
  const [substituteName, setSubstituteName] = useState<string>('');
  const [selectedSubstituteProfileId, setSelectedSubstituteProfileId] = useState<string | null>(null);
  const [substituteSearchFilter, setSubstituteSearchFilter] = useState('');
  const [substituteOvertimeCalculated, setSubstituteOvertimeCalculated] = useState<boolean>(true);

  // Mission states
  const [missionType, setMissionType] = useState<'daily' | 'hourly'>('daily');
  const [missionHours, setMissionHours] = useState<number>(4);
  const [missionDestination, setMissionDestination] = useState<string>('');
  const [missionOrderNumber, setMissionOrderNumber] = useState<string>('');
  const [hasMissionAllowance, setHasMissionAllowance] = useState<boolean>(true);
  const [missionNoteText, setMissionNoteText] = useState<string>('');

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
  const currentOverride = findDayOverrideForDate(activeProfile.id, year, month, day, dayOverrides, suggestedOverride);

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
    setSubstituteOvertimeCalculated(currentOverride?.substituteOvertimeCalculated ?? true);

    // Mission values
    setMissionType(currentOverride?.missionType || 'daily');
    setMissionHours(currentOverride?.missionHours || 4);
    setMissionDestination(currentOverride?.missionDestination || '');
    setMissionOrderNumber(currentOverride?.missionOrderNumber || '');
    setHasMissionAllowance(currentOverride?.hasMissionAllowance ?? true);
    setMissionNoteText(currentOverride?.type === 'mission' ? currentOverride.noteText || '' : '');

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
    setOvertimeNoteText(currentOverride?.type === 'overtime' ? currentOverride.noteText || '' : currentOverride?.overtimeNoteText || '');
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
  const existingOverride = currentOverride;

  const resolved = resolveShiftForDate(
    targetProfile,
    targetDate,
    existingOverride ? [existingOverride] : []
  );

  // Helper to clear/cancel overrides for this date (handles both sides of a swap or replacement)
  const handleClearOverride = () => {
    if (existingOverride && existingOverride.type !== 'note' && existingOverride.dailyNoteText?.trim()) {
      onSaveOverride({
        id: existingOverride.id,
        profileId: existingOverride.profileId,
        jalaliYear: existingOverride.jalaliYear,
        jalaliMonth: existingOverride.jalaliMonth,
        jalaliDay: existingOverride.jalaliDay,
        type: 'note',
        noteText: existingOverride.dailyNoteText,
        createdAt: new Date().toISOString(),
      });
      onClose();
      return;
    }
    const candidateIds: string[] = [];

    if (existingOverride) candidateIds.push(existingOverride.id);
    const allRelatedIds = findRelatedOverrideIds(candidateIds, dayOverrides);
    if (allRelatedIds.length > 0) {
      onDeleteOverride(allRelatedIds.length === 1 ? allRelatedIds[0] : allRelatedIds);
    }
    onClose();
  };

  // Other colleagues split into same-pattern and different-pattern
  const date = { year, month, day };
  const targetPattern = getPatternForDate(targetProfile, date).patternSteps;
  const targetPatternLabel = getPatternSummaryLabel(targetPattern);
  const confirmReplacement = (type: DayOverride['type'], compatible = false) => {
    if (!currentOverride || currentOverride.type === 'note' || currentOverride.type === type || compatible) return true;
    return window.confirm('برای این روز ثبت دیگری وجود دارد. با ثبت مورد جدید، ثبت قبلی جایگزین می‌شود. ادامه می‌دهید؟');
  };
  const confirmColleagueReplacement = (profile: ShiftProfile, type: 'swap' | 'custom_shift') => {
    const previous = findDayOverrideForDate(profile.id, year, month, day, dayOverrides);
    if (!previous || previous.type === 'note') return true;
    if (type === 'swap' && previous.type === 'swap' && previous.swapPartnerProfileId === targetProfile.id) return true;
    if (type === 'custom_shift' && previous.type === 'custom_shift' && previous.substituteForProfileId === targetProfile.id) return true;
    return window.confirm(`برای ${profile.personName || profile.name} در این روز ثبت دیگری وجود دارد. با جایگزینی آن، ثبت‌های مرتبط نیز ممکن است تغییر کنند. ادامه می‌دهید؟`);
  };
  const samePatternColleagues = allProfiles.filter(
    (p) => p.id !== targetProfile.id && arePatternsEqual(getPatternForDate(p, date).patternSteps, targetPattern)
  );
  const differentPatternColleagues = allProfiles.filter(
    (p) => p.id !== targetProfile.id && !arePatternsEqual(getPatternForDate(p, date).patternSteps, targetPattern)
  );

  // --- SAVE LEAVE HANDLER ---
  const handleSaveLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmReplacement('leave', leaveType === 'hourly' && currentOverride?.type === 'overtime')) return;
    if (leaveType !== 'hourly' && currentOverride?.type === 'leave' && currentOverride.overtimeHours &&
        !window.confirm('با تغییر نوع مرخصی، اضافه‌کاری این روز حذف می‌شود. ادامه می‌دهید؟')) return;

    // Match substitute profile if chosen
    const substituteMatchedProfile = hasSubstitute
      ? allProfiles.find(
          (p) =>
            p.id !== targetProfile.id &&
            (p.id === selectedSubstituteProfileId ||
              p.personName.trim().toLowerCase() === substituteName.trim().toLowerCase())
        )
      : null;
    if (substituteMatchedProfile && !confirmColleagueReplacement(substituteMatchedProfile, 'custom_shift')) return;

    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'leave',
      leaveType,
      hourlyLeaveHours: leaveType === 'hourly' ? Number(hourlyLeaveHours) || 2 : undefined,
      overtimeHours: leaveType === 'hourly' ? currentOverride?.overtimeHours : undefined,
      overtimeNoteText: leaveType === 'hourly'
        ? currentOverride?.type === 'overtime' ? currentOverride.noteText : currentOverride?.overtimeNoteText
        : undefined,
      hasSubstitute,
      substituteName: hasSubstitute
        ? substituteMatchedProfile
          ? substituteMatchedProfile.personName
          : substituteName.trim() || undefined
        : undefined,
      substituteProfileId: hasSubstitute ? substituteMatchedProfile?.id : undefined,
      substituteOvertimeCalculated: hasSubstitute ? substituteOvertimeCalculated : undefined,
      noteText: leaveNoteText.trim() || undefined,
      dailyNoteText: dailyNoteText.trim() || currentOverride?.dailyNoteText || undefined,
      createdAt: new Date().toISOString(),
    };

    // If a substitute colleague is selected, create a coverage shift for them on this day
    if (hasSubstitute && substituteMatchedProfile) {
      const myScheduledShift = resolveShiftForDate(targetProfile, targetDate, []);
      const previousSubstituteOverride = findDayOverrideForDate(substituteMatchedProfile.id, year, month, day, dayOverrides);
      const partnerCoverageOverride: DayOverride = {
        id: `override-${substituteMatchedProfile.id}-${year}-${month}-${day}`,
        profileId: substituteMatchedProfile.id,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        type: 'custom_shift',
        substituteForProfileId: targetProfile.id,
        dailyNoteText: previousSubstituteOverride?.type === 'note'
          ? previousSubstituteOverride.noteText : previousSubstituteOverride?.dailyNoteText,
        shiftTitle: substituteOvertimeCalculated
          ? `جانشین ${targetProfile.personName} (اضافه‌کار جانشینی)`
          : `جانشین ${targetProfile.personName} (${myScheduledShift.step.title})`,
        startTime: myScheduledShift.step.startTime,
        endTime: myScheduledShift.step.endTime,
        customColor: substituteOvertimeCalculated ? '#ea580c' : '#059669', // Orange for overtime or Emerald
        noteText: `جانشینی شیفت برای مرخصی ${targetProfile.personName}${substituteOvertimeCalculated ? ' (منظور به عنوان اضافه‌کار در روز استراحت)' : ''}`,
        createdAt: new Date().toISOString(),
      };

      if (onSaveMultipleOverrides) {
        onSaveMultipleOverrides([newOverride, partnerCoverageOverride]);
      } else {
        onSaveOverride(newOverride);
        onSaveOverride(partnerCoverageOverride);
      }
    } else {
      onSaveOverride(newOverride);
    }

    onClose();
  };

  // --- SAVE SWAP HANDLER ---
  const handleSaveSwap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmReplacement('swap')) return;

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
    if (matchedProfile && !confirmColleagueReplacement(matchedProfile, 'swap')) return;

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

      const previousPartnerOverride = findDayOverrideForDate(matchedProfile.id, year, month, day, dayOverrides);
      const partnerOverride: DayOverride = {
        id: `override-${matchedProfile.id}-${year}-${month}-${day}`,
        profileId: matchedProfile.id,
        jalaliYear: year,
        jalaliMonth: month,
        jalaliDay: day,
        type: 'swap',
        swapPerson: targetProfile.personName,
        swapPartnerProfileId: targetProfile.id,
        dailyNoteText: previousPartnerOverride?.type === 'note'
          ? previousPartnerOverride.noteText : previousPartnerOverride?.dailyNoteText,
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
    if (!confirmReplacement('overtime', currentOverride?.type === 'leave' && currentOverride.leaveType === 'hourly')) return;
    const newOverride: DayOverride = {
      ...(currentOverride?.type === 'leave' && currentOverride.leaveType === 'hourly' ? currentOverride : {}),
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: currentOverride?.type === 'leave' && currentOverride.leaveType === 'hourly' ? 'leave' : 'overtime',
      overtimeHours: Number(overtimeHours) || 4,
      noteText: currentOverride?.type === 'leave' && currentOverride.leaveType === 'hourly'
        ? currentOverride.noteText : overtimeNoteText.trim() || undefined,
      overtimeNoteText: currentOverride?.type === 'leave' && currentOverride.leaveType === 'hourly'
        ? overtimeNoteText.trim() || undefined : undefined,
      dailyNoteText: dailyNoteText.trim() || currentOverride?.dailyNoteText || undefined,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  // --- SAVE HOURLY WORK HANDLER ---
  const handleSaveHourlyWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmReplacement('hourly_work')) return;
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

  // --- SAVE MISSION HANDLER ---
  const handleSaveMission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmReplacement('mission')) return;
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'mission',
      missionType,
      missionHours: missionType === 'hourly' ? Number(missionHours) || 4 : undefined,
      missionDestination: missionDestination.trim() || undefined,
      missionOrderNumber: missionOrderNumber.trim() || undefined,
      hasMissionAllowance,
      noteText: missionNoteText.trim() || undefined,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col text-slate-800 dark:text-slate-100 my-auto text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Sticky & shrink-0 */}
        <div className="shrink-0 p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/95 dark:bg-slate-900/95 sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
              {toPersianDigits(day)}
            </div>
            <div>
              <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>{weekdayName}</span>
                <span>{toPersianDigits(day)}</span>
                <span>{MONTH_NAMES_FA[month - 1]}</span>
                <span>{toPersianDigits(year)}</span>
              </h3>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">
                همکار فعال: <strong className="text-slate-700 dark:text-slate-200">{targetProfile.personName}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200/50 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body - flex-1 min-h-0 prevents flexbox overflow */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs overscroll-contain">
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
                    ✈️ مرخصی {resolved.override.leaveType === 'sick' ? 'استعلاجی' : resolved.override.leaveType === 'hourly' ? `ساعتی (${resolved.override.hourlyLeaveHours || 0}س)` : 'استحقاقی'} ثبت شده است.
                    {resolved.override.hasSubstitute && (
                      <span className="block text-[10px] opacity-95">
                        جانشین: {resolveSubstituteName(resolved.override, allProfiles)} {resolved.override.substituteOvertimeCalculated ? '(با محاسبه اضافه‌کار جانشینی)' : ''}
                      </span>
                    )}
                  </div>
                )}
                {resolved.override.type === 'swap' && (
                  <div>
                    🔄 جابجایی شیفت با <strong>{resolveSwapPersonName(resolved.override, allProfiles)}</strong> ثبت شده است.
                  </div>
                )}
                {resolved.override.type === 'mission' && (
                  <div>
                    🏢 مأموریت کاری {resolved.override.missionType === 'hourly' ? `(ساعتی: ${resolved.override.missionHours}س)` : '(روزانه تمام‌وقت)'}
                    {resolved.override.missionDestination ? ` - مقصد: ${resolved.override.missionDestination}` : ''}
                  </div>
                )}
                {(resolved.override.type === 'overtime' || (resolved.override.type === 'leave' && resolved.override.overtimeHours)) && (
                  <div>⚡ اضافه‌کاری ({resolved.override.overtimeHours || 0} ساعت)</div>
                )}
                {resolved.override.type === 'hourly_work' && (
                  <div>⏱️ پاس ساعتی / کارکرد موظف ({resolved.override.neutralWorkHours || 0} ساعت - بدون کسر از مرخصی)</div>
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
                ثبت جابجایی، مرخصی، مأموریت یا تغییرات کاری:
              </label>
              {existingOverride && (
                <span className="text-[10px] px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-800">
                  تغییر فعال در این روز
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setActiveAction('swap')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeAction === 'swap'
                    ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
                title="تعویض دوطرفه شیفت با همکار - بدون کسر مرخصی"
              >
                <span>🔄</span>
                <span>جابجایی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('leave')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeAction === 'leave'
                    ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
                title="مرخصی روزانه یا ساعتی با کسر از سهمیه مرخصی"
              >
                <span>✈️</span>
                <span>مرخصی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('mission')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeAction === 'mission'
                    ? 'bg-white dark:bg-slate-900 text-rose-800 dark:text-rose-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
                title="مأموریت اداری و کاری روزانه یا ساعتی با حق مأموریت"
              >
                <span>🏢</span>
                <span>مأموریت</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('overtime')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeAction === 'overtime'
                    ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
                title="اضافه‌کاری مستقل شیفت"
              >
                <span>⚡</span>
                <span>اضافه‌کار</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('hourly_work')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeAction === 'hourly_work'
                    ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
                title="پاس اداری موظف - بدون کسر از مرخصی"
              >
                <span>⏱️</span>
                <span>پاس ساعتی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('note')}
                className={`py-2 rounded-xl font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeAction === 'note'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
                title="یادداشت وقایع روز"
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

                    {/* Explanatory Distinction: Leave with Substitute vs Swap */}
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed space-y-1">
                      <div className="font-bold flex items-center gap-1 text-amber-950 dark:text-amber-100">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>تفاوت حقوقی مرخصی جانشین‌دار با جابجایی دوطرفه:</span>
                      </div>
                      <p>
                        در <strong>مرخصی با جانشین</strong>، از سهمیه مرخصی استحقاقی شما کسر می‌گردد و نیازی نیست بعداً شیفتی را پس بدهید. اگر همکار در روز استراحت خود به جای شما بیاید، این حضور طبق ضوابط قانون کار، <strong>«اضافه‌کار جانشینی»</strong> محسوب می‌شود.
                      </p>
                      <p className="text-[10px] text-amber-800/80 dark:text-amber-300/80">
                        (اگر قصد تعویض نوبت دارید تا بعداً جبران کنید و مرخصی از شما کسر نشود، از تب «🔄 جابجایی» استفاده فرمایید).
                      </p>
                    </div>

                    {/* Substitute Overtime Checkbox */}
                    <label className="flex items-center gap-2 cursor-pointer p-2 rounded-xl bg-pink-100/50 dark:bg-pink-900/20 border border-pink-200 dark:border-pink-800/60">
                      <input
                        type="checkbox"
                        checked={substituteOvertimeCalculated}
                        onChange={(e) => setSubstituteOvertimeCalculated(e.target.checked)}
                        className="rounded text-pink-600 focus:ring-pink-500 w-4 h-4 cursor-pointer"
                      />
                      <div className="text-xs">
                        <span className="font-bold text-pink-950 dark:text-pink-100 block">
                          محاسبه به عنوان «اضافه‌کار جانشینی» برای همکار
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          ثبت شیفت جبرانی در کارنامه همکار با عنوان «جانشین (اضافه‌کار جانشینی)»
                        </span>
                      </div>
                    </label>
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
                      onClick={() => {
                        if (existingOverride.overtimeHours) {
                          onSaveOverride({
                            ...existingOverride,
                            type: 'overtime',
                            noteText: existingOverride.overtimeNoteText,
                            overtimeNoteText: undefined,
                            leaveType: undefined,
                            hourlyLeaveHours: undefined,
                            hasSubstitute: undefined,
                            substituteProfileId: undefined,
                            substituteName: undefined,
                          });
                          onClose();
                        } else {
                          handleClearOverride();
                        }
                      }}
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
                  {existingOverride && (existingOverride.type === 'overtime' || (existingOverride.type === 'leave' && existingOverride.overtimeHours)) ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (existingOverride.type === 'leave') {
                          onSaveOverride({ ...existingOverride, overtimeHours: undefined, overtimeNoteText: undefined });
                          onClose();
                        } else {
                          handleClearOverride();
                        }
                      }}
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
                {/* Clarity Notice for Hourly Work vs Hourly Leave */}
                <div className="p-2.5 rounded-xl bg-sky-100/70 dark:bg-sky-950/50 border border-sky-300 dark:border-sky-800 text-[11px] text-sky-900 dark:text-sky-200 leading-relaxed">
                  <div className="font-bold flex items-center gap-1 mb-0.5 text-sky-950 dark:text-sky-100">
                    <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>توضیح پاس ساعتی و کارکرد موظف:</span>
                  </div>
                  <p>
                    این گزینه برای ثبت <strong>پاس اداری یا کارکرد موظف ساعتی</strong> است و <strong>هیچ کسر سهمیه‌ای از مرخصی ماهانه شما ندارد</strong>.
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    اگر قصد ثبت «مرخصی ساعتی» (با کسر از ۲.۵ روز مرخصی استحقاقی) را دارید، لطفاً از تب <strong>«✈️ مرخصی»</strong> گزینه <strong>«مرخصی ساعتی»</strong> را انتخاب فرمایید.
                  </p>
                </div>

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
                    placeholder="مثلاً: پاس اداری، کارکرد موظف، کارگاه..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl font-bold text-xs"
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
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl text-xs"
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
                      <span>لغو پاس ساعتی</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl shadow-xs cursor-pointer active:scale-98 transition text-xs"
                  >
                    ثبت پاس ساعتی
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Mission (مأموریت اداری و کاری) */}
            {activeAction === 'mission' && (
              <form
                onSubmit={handleSaveMission}
                className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 space-y-3 animate-in fade-in"
              >
                {/* Mission Type: Daily vs Hourly */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-rose-900 dark:text-rose-300 block">
                    نوع مأموریت کاری:
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMissionType('daily')}
                      className={`py-2 px-3 rounded-xl font-bold text-xs transition border cursor-pointer ${
                        missionType === 'daily'
                          ? 'bg-rose-800 text-white border-rose-800 shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      مأموریت روزانه (تمام‌وقت)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMissionType('hourly')}
                      className={`py-2 px-3 rounded-xl font-bold text-xs transition border cursor-pointer ${
                        missionType === 'hourly'
                          ? 'bg-rose-800 text-white border-rose-800 shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      مأموریت ساعتی
                    </button>
                  </div>
                </div>

                {/* Hourly input if missionType === 'hourly' */}
                {missionType === 'hourly' && (
                  <div className="space-y-2 p-3 rounded-xl bg-rose-100/50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-rose-900 dark:text-rose-200">
                        تعداد ساعت مأموریت:
                      </span>
                      <span className="text-xs font-mono font-bold text-rose-800 dark:text-rose-300">
                        {toPersianDigits(missionHours)} ساعت
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="24"
                        inputMode="decimal"
                        value={missionHours || ''}
                        onChange={(e) => {
                          const val = parseFloat(toEnglishDigits(e.target.value));
                          setMissionHours(isNaN(val) ? 0 : val);
                        }}
                        placeholder="مثال: ۴"
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 rounded-xl text-xs font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                      <span className="absolute left-3 top-2 text-[11px] font-bold text-slate-400 pointer-events-none">
                        ساعت
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {[2, 3, 4, 5, 6, 8, 12].map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setMissionHours(h)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                            missionHours === h
                              ? 'bg-rose-800 text-white shadow-xs'
                              : 'bg-rose-100 dark:bg-rose-900/50 text-rose-900 dark:text-rose-200 hover:bg-rose-200'
                          }`}
                        >
                          {toPersianDigits(h)} س
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Destination */}
                <div>
                  <span className="text-[11px] font-bold text-rose-900 dark:text-rose-300 block mb-1">
                    مقصد / محل مأموریت:
                  </span>
                  <input
                    type="text"
                    value={missionDestination}
                    onChange={(e) => setMissionDestination(e.target.value)}
                    placeholder="مثلاً: دفتر تهران، پالایشگاه، شرکت گاز، کارگاه شماره ۲..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-xl font-bold text-xs"
                  />
                  <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                    {['دفتر مرکزی', 'سایت صنعتی', 'عسلویه', 'پالایشگاه', 'اداره گاز / آب', 'انبار مرکزی'].map((dest) => (
                      <button
                        key={dest}
                        type="button"
                        onClick={() => setMissionDestination(dest)}
                        className="px-2 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-900/40 text-[10px] font-bold text-rose-900 dark:text-rose-300 hover:bg-rose-200 cursor-pointer"
                      >
                        {dest}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mission Order Number */}
                <div>
                  <span className="text-[11px] font-bold text-rose-900 dark:text-rose-300 block mb-1">
                    شماره حکم یا دستور مأموریت (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={missionOrderNumber}
                    onChange={(e) => setMissionOrderNumber(e.target.value)}
                    placeholder="مثلاً: م/۱۴۰۳/۸۴۱"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-xl font-mono text-xs"
                  />
                </div>

                {/* Allowance checkbox */}
                <label className="flex items-center gap-2 cursor-pointer p-2 rounded-xl bg-rose-100/40 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800">
                  <input
                    type="checkbox"
                    checked={hasMissionAllowance}
                    onChange={(e) => setHasMissionAllowance(e.target.checked)}
                    className="rounded text-rose-800 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-rose-950 dark:text-rose-100 block">
                      شامل فوق‌العاده حق مأموریت
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      محاسبه در صورت‌وضعیت و فیش ماهانه طبق ضوابط قانون کار
                    </span>
                  </div>
                </label>

                {/* Note */}
                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    توضیحات تکمیلی مأموریت:
                  </span>
                  <input
                    type="text"
                    value={missionNoteText}
                    onChange={(e) => setMissionNoteText(e.target.value)}
                    placeholder="مثلاً: بازدید فنی، هماهنگی قرارداد، جلسه با کارفرما..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-xl text-xs"
                  />
                </div>

                {/* Action buttons */}
                <div className="flex items-center justify-between pt-1">
                  {existingOverride && existingOverride.type === 'mission' ? (
                    <button
                      type="button"
                      onClick={handleClearOverride}
                      className="px-3.5 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>لغو مأموریت</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 bg-rose-800 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs cursor-pointer active:scale-98 transition text-xs"
                  >
                    {existingOverride && existingOverride.type === 'mission'
                      ? 'بروزرسانی مأموریت'
                      : 'ثبت مأموریت کاری'}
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

        {/* Footer - Sticky & shrink-0 (Always Visible) */}
        <div className="shrink-0 p-3 sm:p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/95 sticky bottom-0 z-20 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
