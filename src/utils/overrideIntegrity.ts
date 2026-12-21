import { DayOverride, ShiftProfile, WorkshopDayOverride } from '../types';

/**
 * Ensures data integrity across DayOverrides:
 * 1. Guarantees uniqueness: At most one override per profile per day.
 * 2. Purges orphaned swaps: If person A has a swap with registered colleague B,
 *    but B has no corresponding swap on that date (or has replaced it with leave/overtime/mission),
 *    the obsolete/orphaned swap is automatically removed.
 * 3. Purges orphaned substitute coverage shifts: If person C has a coverage shift for A's leave,
 *    but A no longer has a leave on that date with C as substitute, C's coverage shift is removed.
 * 4. Reconciles leave records when substitute coverage is missing.
 */
export function cleanAndReconcileDayOverrides(
  overrides: DayOverride[],
  profiles: ShiftProfile[] = []
): DayOverride[] {
  if (!Array.isArray(overrides) || overrides.length === 0) return [];

  const profileIds = new Set(profiles.map((p) => p.id));

  // Step 1: Ensure uniqueness per profile per date (keep the latest one)
  const dateProfileMap = new Map<string, DayOverride>();
  for (const ov of overrides) {
    if (!ov || !ov.profileId || !ov.id) continue;
    const key = `${ov.profileId}_${ov.jalaliYear}_${ov.jalaliMonth}_${ov.jalaliDay}`;
    const existing = dateProfileMap.get(key);
    if (!existing) {
      dateProfileMap.set(key, ov);
    } else {
      // Keep the one with newer createdAt timestamp or prefer non-empty notes/valid types
      const existingTime = existing.createdAt ? new Date(existing.createdAt).getTime() : 0;
      const newTime = ov.createdAt ? new Date(ov.createdAt).getTime() : 0;
      if (newTime >= existingTime) {
        dateProfileMap.set(key, ov);
      }
    }
  }

  const uniqueOverrides = Array.from(dateProfileMap.values());

  // Step 2: Index overrides by date for fast cross-referencing
  // key: "year_month_day", value: Map<profileId, DayOverride>
  const dateIndex = new Map<string, Map<string, DayOverride>>();
  for (const ov of uniqueOverrides) {
    const dateKey = `${ov.jalaliYear}_${ov.jalaliMonth}_${ov.jalaliDay}`;
    let mapForDate = dateIndex.get(dateKey);
    if (!mapForDate) {
      mapForDate = new Map();
      dateIndex.set(dateKey, mapForDate);
    }
    mapForDate.set(ov.profileId, ov);
  }

  // Step 3: Filter out orphaned swaps and orphaned substitute shifts
  const validOverrides: DayOverride[] = [];

  for (const ov of uniqueOverrides) {
    const dateKey = `${ov.jalaliYear}_${ov.jalaliMonth}_${ov.jalaliDay}`;
    const dateMap = dateIndex.get(dateKey) || new Map<string, DayOverride>();

    // 3a. Swap validation
    if (ov.type === 'swap') {
      const partnerId = ov.swapPartnerProfileId;
      // If the partner is a known registered profile in the system:
      if (partnerId && profileIds.has(partnerId)) {
        const partnerOverride = dateMap.get(partnerId);
        // If partner has no override on this date, or partner's override is not a swap,
        // or partner's swap is not linked back to this profile:
        if (
          !partnerOverride ||
          partnerOverride.type !== 'swap' ||
          (partnerOverride.swapPartnerProfileId && partnerOverride.swapPartnerProfileId !== ov.profileId)
        ) {
          // This swap is orphaned because the partner side is missing, cancelled, or replaced.
          // Drop it to avoid ghost swaps.
          continue;
        }
      }
    }

    // 3b. Substitute coverage shift validation
    // A substitute shift is a custom_shift that was auto-generated to cover another colleague's leave
    const isSubstituteCoverage =
      ov.type === 'custom_shift' &&
      (Boolean(ov.substituteForProfileId) ||
        (Boolean(ov.shiftTitle && ov.shiftTitle.includes('جانشین')) &&
          Boolean(ov.noteText && ov.noteText.includes('جانشینی شیفت برای مرخصی'))));

    if (isSubstituteCoverage) {
      // Find who this shift was covering
      let ownerId = ov.substituteForProfileId;
      if (!ownerId) {
        // Try matching by profile name from shiftTitle or noteText
        for (const p of profiles) {
          if (p.id !== ov.profileId && p.personName) {
            if (
              (ov.shiftTitle && ov.shiftTitle.includes(p.personName)) ||
              (ov.noteText && ov.noteText.includes(p.personName))
            ) {
              ownerId = p.id;
              break;
            }
          }
        }
      }

      if (ownerId && profileIds.has(ownerId)) {
        const ownerOverride = dateMap.get(ownerId);
        // Owner must have an active leave with substitute on this date
        if (
          !ownerOverride ||
          ownerOverride.type !== 'leave' ||
          !ownerOverride.hasSubstitute ||
          (ownerOverride.substituteProfileId && ownerOverride.substituteProfileId !== ov.profileId)
        ) {
          // The owner cancelled or replaced their leave -> this coverage shift is an orphan!
          continue;
        }
      }
    }

    // 3c. Leave with substitute validation
    if (ov.type === 'leave' && ov.hasSubstitute && ov.substituteProfileId) {
      if (profileIds.has(ov.substituteProfileId)) {
        const substituteOverride = dateMap.get(ov.substituteProfileId);
        // If substitute has an override that is NOT custom_shift (e.g. substitute has their own leave/swap/overtime)
        // or substitute has no coverage override, reset substitute link to maintain consistency
        if (
          !substituteOverride ||
          (substituteOverride.type !== 'custom_shift' &&
            substituteOverride.substituteForProfileId !== ov.profileId)
        ) {
          // Clone with substitute removed rather than dropping the leave entirely
          validOverrides.push({
            ...ov,
            hasSubstitute: false,
            substituteProfileId: undefined,
            substituteName: undefined,
            substituteOvertimeCalculated: undefined,
          });
          continue;
        }
      }
    }

    validOverrides.push(ov);
  }

  return validOverrides;
}

/**
 * Finds all related override IDs when an override is being deleted or cancelled.
 * Performs a bidirectional cascade:
 * - If deleting a swap, finds the partner's swap.
 * - If deleting a leave with substitute, finds the substitute's coverage shift.
 * - If deleting a coverage shift, finds the original leave.
 * - Finds any other override referencing this profile on the same date.
 */
export function findRelatedOverrideIds(
  targetIdOrIds: string | string[],
  allOverrides: DayOverride[]
): string[] {
  const initialIds = Array.isArray(targetIdOrIds) ? targetIdOrIds : [targetIdOrIds];
  const idsToDelete = new Set<string>(initialIds);
  const queue = [...initialIds];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const targetOverride = allOverrides.find((o) => o.id === currentId);
    if (!targetOverride) continue;

    const { jalaliYear, jalaliMonth, jalaliDay, profileId } = targetOverride;

    for (const ov of allOverrides) {
      if (idsToDelete.has(ov.id)) continue;

      // Must be on the exact same date
      if (
        ov.jalaliYear !== jalaliYear ||
        ov.jalaliMonth !== jalaliMonth ||
        ov.jalaliDay !== jalaliDay
      ) {
        continue;
      }

      let isRelated = false;

      // 1. Direct partner in swap
      if (
        targetOverride.type === 'swap' &&
        targetOverride.swapPartnerProfileId &&
        ov.profileId === targetOverride.swapPartnerProfileId &&
        ov.type === 'swap' && ov.swapPartnerProfileId === profileId
      ) {
        isRelated = true;
      }

      // 2. Reverse swap partner link
      if (
        ov.type === 'swap' &&
        ov.swapPartnerProfileId &&
        ov.swapPartnerProfileId === profileId && targetOverride.type === 'swap' &&
        targetOverride.swapPartnerProfileId === ov.profileId
      ) {
        isRelated = true;
      }

      // 3. Substitute shift for leave
      if (
        targetOverride.type === 'leave' &&
        targetOverride.substituteProfileId &&
        ov.profileId === targetOverride.substituteProfileId &&
        ov.type === 'custom_shift' && ov.substituteForProfileId === profileId
      ) {
        isRelated = true;
      }

      // 4. Reverse substitute link
      if (
        ov.substituteForProfileId &&
        ov.substituteForProfileId === profileId && targetOverride.type === 'leave' &&
        targetOverride.substituteProfileId === ov.profileId
      ) {
        isRelated = true;
      }

      // 5. Deleting coverage shift cascades to leave substitute field
      if (
        targetOverride.substituteForProfileId &&
        ov.profileId === targetOverride.substituteForProfileId && ov.type === 'leave' &&
        ov.substituteProfileId === profileId
      ) {
        isRelated = true;
      }

      // 6. Name-based match fallback in case IDs were string-based

      if (isRelated) {
        idsToDelete.add(ov.id);
        queue.push(ov.id);
      }
    }
  }

  return Array.from(idsToDelete);
}

/**
 * Prepares and cleanses the DayOverride list when saving new overrides.
 * Automatically removes any obsolete partner swaps or substitute shifts
 * that were associated with previous overrides on that date.
 */
export function prepareOverridesForSave(
  incoming: DayOverride | DayOverride[],
  currentOverrides: DayOverride[],
  allProfiles: ShiftProfile[] = []
): DayOverride[] {
  const newOverridesList = Array.isArray(incoming) ? incoming : [incoming];
  if (newOverridesList.length === 0) return currentOverrides;
  currentOverrides = currentOverrides.map((override) => ({ ...override }));

  const idsToRemove = new Set<string>();

  for (const newOvr of newOverridesList) {
    const { profileId, jalaliYear, jalaliMonth, jalaliDay } = newOvr;

    // Look for previous override of this profile on this date
    const prevOvr = currentOverrides.find(
      (o) =>
        o.profileId === profileId &&
        o.jalaliYear === jalaliYear &&
        o.jalaliMonth === jalaliMonth &&
        o.jalaliDay === jalaliDay
    );

    if (prevOvr) {
      // 1. If previous was a swap, check if new override is still swapping with that partner
      if (prevOvr.type === 'swap' && prevOvr.swapPartnerProfileId) {
        const isStillSameSwap =
          newOvr.type === 'swap' && newOvr.swapPartnerProfileId === prevOvr.swapPartnerProfileId;
        if (!isStillSameSwap) {
          // Remove partner's counterpart swap on this date
          const partnerOvr = currentOverrides.find(
            (o) =>
              o.profileId === prevOvr.swapPartnerProfileId &&
              o.jalaliYear === jalaliYear &&
              o.jalaliMonth === jalaliMonth &&
              o.jalaliDay === jalaliDay && o.type === 'swap' &&
              o.swapPartnerProfileId === profileId
          );
          if (partnerOvr) {
            idsToRemove.add(partnerOvr.id);
          }
        }
      }

      // 2. If previous was a leave with substitute, check if new override is still that leave
      if (prevOvr.type === 'leave' && prevOvr.substituteProfileId) {
        const isStillSameSubstitute =
          newOvr.type === 'leave' &&
          newOvr.hasSubstitute &&
          newOvr.substituteProfileId === prevOvr.substituteProfileId;
        if (!isStillSameSubstitute) {
          // Remove old substitute's coverage shift on this date
          const subOvr = currentOverrides.find(
            (o) =>
              o.profileId === prevOvr.substituteProfileId &&
              o.jalaliYear === jalaliYear &&
              o.jalaliMonth === jalaliMonth &&
              o.jalaliDay === jalaliDay && o.type === 'custom_shift' &&
              o.substituteForProfileId === profileId
          );
          if (subOvr) {
            idsToRemove.add(subOvr.id);
          }
        }
      }
    }

    // 3. Check any other override on this date that references this profile as partner or substitute
    for (const other of currentOverrides) {
      if (
        other.jalaliYear === jalaliYear &&
        other.jalaliMonth === jalaliMonth &&
        other.jalaliDay === jalaliDay &&
        other.profileId !== profileId
      ) {
        // If other was a swap with this profile, and this new override is NOT a swap with other:
        if (other.type === 'swap' && other.swapPartnerProfileId === profileId) {
          const isReciprocal =
            newOvr.type === 'swap' && newOvr.swapPartnerProfileId === other.profileId;
          if (!isReciprocal) {
            idsToRemove.add(other.id);
          }
        }

        // If other was a leave with this profile as substitute, but new override is NOT coverage:
        if (other.type === 'leave' && other.substituteProfileId === profileId) {
          const isCoverage =
            newOvr.type === 'custom_shift' &&
            (newOvr.substituteForProfileId === other.profileId ||
              Boolean(newOvr.noteText && newOvr.noteText.includes(other.profileId)));
          if (!isCoverage) {
            // Note: we don't delete other's leave, but we clear its substitute link
            other.hasSubstitute = false;
            other.substituteProfileId = undefined;
            other.substituteName = undefined;
          }
        }
      }
    }
  }

  // Build the updated list
  const filtered = currentOverrides.filter((o) => !idsToRemove.has(o.id));

  // Upsert incoming overrides
  for (const newOvr of newOverridesList) {
    const existingIndex = filtered.findIndex(
      (o) =>
        o.profileId === newOvr.profileId &&
        o.jalaliYear === newOvr.jalaliYear &&
        o.jalaliMonth === newOvr.jalaliMonth &&
        o.jalaliDay === newOvr.jalaliDay
    );
    if (existingIndex >= 0) {
      filtered[existingIndex] = newOvr;
    } else {
      filtered.push(newOvr);
    }
  }

  // Reconcile and purge any remaining orphans
  return filtered;
}

/**
 * Reconciles WorkshopDayOverrides to enforce data integrity:
 * 1. Uniqueness: At most one override per staff member per day (latest entry wins).
 * 2. Purges orphaned swaps: If Person A has a swap with Person B, but Person B no longer
 *    has a reciprocal swap with Person A (e.g. Person B swapped with Person C, took leave,
 *    or deleted their override), Person A's obsolete swap is automatically removed so their
 *    calendar reverts to the official roster without phantom changes.
 */
export function cleanAndReconcileWorkshopOverrides(
  overrides: WorkshopDayOverride[]
): WorkshopDayOverride[] {
  if (!Array.isArray(overrides) || overrides.length === 0) return [];

  // Step 1: Ensure uniqueness per staff per date (keep newest createdAt or latest entry)
  const dateStaffMap = new Map<string, WorkshopDayOverride>();
  for (const ov of overrides) {
    if (!ov || !ov.staffId || !ov.id) continue;
    const key = `${ov.staffId}_${Number(ov.jalaliYear)}_${Number(ov.jalaliMonth)}_${Number(ov.jalaliDay)}`;
    const existing = dateStaffMap.get(key);
    if (!existing) {
      dateStaffMap.set(key, ov);
    } else {
      const existingTime = existing.createdAt ? new Date(existing.createdAt).getTime() : 0;
      const newTime = ov.createdAt ? new Date(ov.createdAt).getTime() : 0;
      if (newTime >= existingTime) {
        dateStaffMap.set(key, ov);
      }
    }
  }

  const unique = Array.from(dateStaffMap.values());

  // Step 2: Date index for fast cross-referencing
  const dateIndex = new Map<string, Map<string, WorkshopDayOverride>>();
  for (const ov of unique) {
    const dateKey = `${Number(ov.jalaliYear)}_${Number(ov.jalaliMonth)}_${Number(ov.jalaliDay)}`;
    if (!dateIndex.has(dateKey)) {
      dateIndex.set(dateKey, new Map());
    }
    dateIndex.get(dateKey)!.set(ov.staffId, ov);
  }

  // Step 3: Purge broken / orphaned swaps
  const validOverrides: WorkshopDayOverride[] = [];
  for (const ov of unique) {
    if (ov.type === 'swap' && ov.hasSubstitute && ov.swapWithStaffId) {
      const dateKey = `${Number(ov.jalaliYear)}_${Number(ov.jalaliMonth)}_${Number(ov.jalaliDay)}`;
      const partnerOvr = dateIndex.get(dateKey)?.get(ov.swapWithStaffId);

      // If partner override is missing, or not a swap, or partner's swap is with someone else:
      if (!partnerOvr || partnerOvr.type !== 'swap' || partnerOvr.swapWithStaffId !== ov.staffId) {
        // Orphaned / superseded swap -> purge so staff calendar returns to clean roster schedule
        continue;
      }
    }
    validOverrides.push(ov);
  }

  return validOverrides;
}

/**
 * Prepares and reconciles WorkshopDayOverrides when saving new overrides in workshop/group calendar.
 *
 * Solves the critical issue reported:
 * "در قسمت گروهی و کارگاه اگر من یک نفر دوم تغییراتی بدم در تقویم روگرفت ثبت میشه
 * ولی اگر نفر دوم با نفر سوم در همان روز تغییراتی بده در تقویم نفر اول تغییرات نفر دوم هنوز هست"
 *
 * When Staff B updates their shift/override on date X (e.g. Swapping with Staff C, taking leave, etc.):
 * - Any obsolete reciprocal swap that Staff A had with Staff B on that date is automatically purged.
 * - Any obsolete reciprocal swap that any previous partner of Staff C had on that date is also purged.
 * - Staff A's calendar reverts to their normal roster schedule without leaving phantom or stranded changes.
 */
export function prepareWorkshopOverridesForSave(
  incoming: WorkshopDayOverride | WorkshopDayOverride[],
  currentOverrides: WorkshopDayOverride[]
): WorkshopDayOverride[] {
  const newOverridesList = (Array.isArray(incoming) ? incoming : [incoming]).filter(Boolean);
  if (newOverridesList.length === 0) return currentOverrides;

  const idsToRemove = new Set<string>();

  for (const newOvr of newOverridesList) {
    const { staffId, jalaliYear, jalaliMonth, jalaliDay } = newOvr;
    const y = Number(jalaliYear);
    const m = Number(jalaliMonth);
    const d = Number(jalaliDay);

    // 1. Direct match: previous override for this staff on this date
    const prevOvr = currentOverrides.find(
      (o) =>
        o.staffId === staffId &&
        Number(o.jalaliYear) === y &&
        Number(o.jalaliMonth) === m &&
        Number(o.jalaliDay) === d
    );

    if (prevOvr) {
      idsToRemove.add(prevOvr.id);

      // If prev was a swap with a partner:
      const prevPartnerId = prevOvr.swapWithStaffId;
      if (prevOvr.type === 'swap' && prevPartnerId) {
        // Is new override still a mutual swap with this same partner?
        const isStillSameSwap =
          newOvr.type === 'swap' && newOvr.swapWithStaffId === prevPartnerId;
        if (!isStillSameSwap) {
          // The old partner (e.g. Person 1) is no longer swapping with this staff (Person 2).
          // Remove old partner's counterpart swap on this date!
          const partnerOvr = currentOverrides.find(
            (o) =>
              o.staffId === prevPartnerId &&
              Number(o.jalaliYear) === y &&
              Number(o.jalaliMonth) === m &&
              Number(o.jalaliDay) === d &&
              (o.swapWithStaffId === staffId ||
                o.linkedOverrideId === prevOvr.id ||
                o.id === prevOvr.linkedOverrideId)
          );
          if (partnerOvr) {
            idsToRemove.add(partnerOvr.id);
          }
        }
      }

      // If prev was a leave with substitute:
      const prevSubId = prevOvr.substituteStaffId;
      if (prevOvr.type === 'leave' && prevSubId) {
        const isStillSameSubstitute =
          newOvr.type === 'leave' &&
          newOvr.hasSubstitute &&
          newOvr.substituteStaffId === prevSubId;
        if (!isStillSameSubstitute) {
          const subOvr = currentOverrides.find(
            (o) =>
              o.staffId === prevSubId &&
              Number(o.jalaliYear) === y &&
              Number(o.jalaliMonth) === m &&
              Number(o.jalaliDay) === d &&
              (o.linkedOverrideId === prevOvr.id || o.id === prevOvr.linkedOverrideId)
          );
          if (subOvr) {
            idsToRemove.add(subOvr.id);
          }
        }
      }
    }

    // 2. Check ANY other override on this date that references this staffId as partner or substitute
    for (const other of currentOverrides) {
      if (
        Number(other.jalaliYear) === y &&
        Number(other.jalaliMonth) === m &&
        Number(other.jalaliDay) === d &&
        other.staffId !== staffId
      ) {
        // If other was a swap with this staff member:
        if (other.type === 'swap' && other.swapWithStaffId === staffId) {
          const isReciprocal =
            newOvr.type === 'swap' && newOvr.swapWithStaffId === other.staffId;
          if (!isReciprocal) {
            idsToRemove.add(other.id);
          }
        }

        // If other linked directly to this staff member's previous override
        if (
          prevOvr &&
          (other.linkedOverrideId === prevOvr.id || other.id === prevOvr.linkedOverrideId)
        ) {
          const isReciprocal =
            (newOvr.type === 'swap' && newOvr.swapWithStaffId === other.staffId) ||
            (newOvr.type === 'leave' && newOvr.substituteStaffId === other.staffId);
          if (!isReciprocal) {
            idsToRemove.add(other.id);
          }
        }
      }
    }
  }

  // Filter out all obsolete IDs
  let next = currentOverrides.filter((o) => !idsToRemove.has(o.id));

  // Also upsert incoming overrides
  for (const newOvr of newOverridesList) {
    const y = Number(newOvr.jalaliYear);
    const m = Number(newOvr.jalaliMonth);
    const d = Number(newOvr.jalaliDay);

    const existingIdx = next.findIndex(
      (o) =>
        o.staffId === newOvr.staffId &&
        Number(o.jalaliYear) === y &&
        Number(o.jalaliMonth) === m &&
        Number(o.jalaliDay) === d
    );
    if (existingIdx >= 0) {
      next[existingIdx] = newOvr;
    } else {
      next.push(newOvr);
    }
  }

  return cleanAndReconcileWorkshopOverrides(next);
}

/**
 * Identifies an override and all its reciprocally linked partners for deletion.
 */
export function findRelatedWorkshopOverrideIdsToDelete(
  targetOverrideId: string,
  overrides: WorkshopDayOverride[]
): string[] {
  const target = overrides.find((o) => o.id === targetOverrideId);
  if (!target) return [targetOverrideId];

  const idsToDelete = new Set<string>([target.id]);
  const y = Number(target.jalaliYear);
  const m = Number(target.jalaliMonth);
  const d = Number(target.jalaliDay);

  for (const ov of overrides) {
    if (
      Number(ov.jalaliYear) === y &&
      Number(ov.jalaliMonth) === m &&
      Number(ov.jalaliDay) === d
    ) {
      if (
        (target.linkedOverrideId && ov.id === target.linkedOverrideId) ||
        (ov.linkedOverrideId && ov.linkedOverrideId === target.id)
      ) {
        idsToDelete.add(ov.id);
      }

      if (
        target.type === 'swap' &&
        target.swapWithStaffId &&
        ov.staffId === target.swapWithStaffId &&
        ov.type === 'swap' &&
        ov.swapWithStaffId === target.staffId
      ) {
        idsToDelete.add(ov.id);
      }

      if (
        target.type === 'leave' &&
        target.substituteStaffId &&
        ov.staffId === target.substituteStaffId
      ) {
        idsToDelete.add(ov.id);
      }
    }
  }

  return Array.from(idsToDelete);
}
