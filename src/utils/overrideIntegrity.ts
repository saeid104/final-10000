import { DayOverride, ShiftProfile } from '../types';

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
        ov.profileId === targetOverride.swapPartnerProfileId
      ) {
        isRelated = true;
      }

      // 2. Reverse swap partner link
      if (
        ov.type === 'swap' &&
        ov.swapPartnerProfileId &&
        ov.swapPartnerProfileId === profileId
      ) {
        isRelated = true;
      }

      // 3. Substitute shift for leave
      if (
        targetOverride.type === 'leave' &&
        targetOverride.substituteProfileId &&
        ov.profileId === targetOverride.substituteProfileId
      ) {
        isRelated = true;
      }

      // 4. Reverse substitute link
      if (
        ov.substituteForProfileId &&
        ov.substituteForProfileId === profileId
      ) {
        isRelated = true;
      }

      // 5. Deleting coverage shift cascades to leave substitute field
      if (
        targetOverride.substituteForProfileId &&
        ov.profileId === targetOverride.substituteForProfileId
      ) {
        isRelated = true;
      }

      // 6. Name-based match fallback in case IDs were string-based
      if (
        targetOverride.swapPerson &&
        (ov.swapPerson === profileId || ov.id.includes(targetOverride.swapPerson))
      ) {
        isRelated = true;
      }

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
              o.jalaliDay === jalaliDay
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
              o.jalaliDay === jalaliDay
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
  return cleanAndReconcileDayOverrides(filtered, allProfiles);
}
