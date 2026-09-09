import { ShiftProfile, DayOverride } from '../types';

/**
 * Resolves the latest display name of a swap partner colleague.
 * Prioritizes the live `ShiftProfile` referenced by `swapPartnerProfileId`.
 * Fallback searches by profile name / ID, or returns the stored string.
 */
export function resolveSwapPersonName(
  override: Partial<DayOverride> | undefined,
  allProfiles: ShiftProfile[] = []
): string {
  if (!override) return 'همکار';

  // 1. Check direct profile ID link
  if (override.swapPartnerProfileId) {
    const matched = allProfiles.find((p) => p.id === override.swapPartnerProfileId);
    if (matched) {
      return matched.personName?.trim() || matched.name?.trim() || 'همکار';
    }
  }

  // 2. Check if swapPerson matches an existing profile ID, personName, or name
  if (override.swapPerson) {
    const raw = override.swapPerson.trim();
    const matched = allProfiles.find(
      (p) =>
        p.id === raw ||
        (p.personName && p.personName.trim() === raw) ||
        (p.name && p.name.trim() === raw)
    );
    if (matched) {
      return matched.personName?.trim() || matched.name?.trim() || raw;
    }
    return raw;
  }

  return 'همکار';
}

/**
 * Resolves the latest display name of a substitute colleague for leaves.
 * Prioritizes the live `ShiftProfile` referenced by `substituteProfileId`.
 */
export function resolveSubstituteName(
  override: Partial<DayOverride> | undefined,
  allProfiles: ShiftProfile[] = []
): string {
  if (!override) return 'جانشین';

  // 1. Check direct substitute profile ID link
  if (override.substituteProfileId) {
    const matched = allProfiles.find((p) => p.id === override.substituteProfileId);
    if (matched) {
      return matched.personName?.trim() || matched.name?.trim() || 'جانشین';
    }
  }

  // 2. Check if substituteName matches an existing profile
  if (override.substituteName) {
    const raw = override.substituteName.trim();
    const matched = allProfiles.find(
      (p) =>
        p.id === raw ||
        (p.personName && p.personName.trim() === raw) ||
        (p.name && p.name.trim() === raw)
    );
    if (matched) {
      return matched.personName?.trim() || matched.name?.trim() || raw;
    }
    return raw;
  }

  return 'جانشین';
}

/**
 * Cascades profile rename to all DayOverride items in state and localStorage.
 * Updates swapPerson, substituteName, shiftTitle, and noteText.
 */
export function cascadeProfileRename(
  oldProfile: ShiftProfile,
  newProfile: ShiftProfile,
  overrides: DayOverride[]
): DayOverride[] {
  const oldPersonName = oldProfile.personName?.trim();
  const newPersonName = newProfile.personName?.trim();
  const oldProfileName = oldProfile.name?.trim();
  const newProfileName = newProfile.name?.trim();

  // If names didn't change, return as is
  if (oldPersonName === newPersonName && oldProfileName === newProfileName) {
    return overrides;
  }

  return overrides.map((ovr) => {
    let changed = false;
    const updated = { ...ovr };

    // 1. Swap partner matched by profile ID
    if (updated.swapPartnerProfileId === newProfile.id) {
      if (newPersonName && updated.swapPerson !== newPersonName) {
        updated.swapPerson = newPersonName;
        changed = true;
      }
    } else if (oldPersonName && updated.swapPerson === oldPersonName) {
      // Matched by legacy string name
      updated.swapPerson = newPersonName || updated.swapPerson;
      updated.swapPartnerProfileId = newProfile.id;
      changed = true;
    } else if (oldProfileName && updated.swapPerson === oldProfileName) {
      updated.swapPerson = newPersonName || newProfileName || updated.swapPerson;
      updated.swapPartnerProfileId = newProfile.id;
      changed = true;
    }

    // 2. Substitute matched by profile ID
    if (updated.substituteProfileId === newProfile.id) {
      if (newPersonName && updated.substituteName !== newPersonName) {
        updated.substituteName = newPersonName;
        changed = true;
      }
    } else if (oldPersonName && updated.substituteName === oldPersonName) {
      updated.substituteName = newPersonName || updated.substituteName;
      updated.substituteProfileId = newProfile.id;
      changed = true;
    } else if (oldProfileName && updated.substituteName === oldProfileName) {
      updated.substituteName = newPersonName || newProfileName || updated.substituteName;
      updated.substituteProfileId = newProfile.id;
      changed = true;
    }

    // 3. Shift Title replacement (e.g. "جانشین علی محمدی (روزکار)" -> "جانشین محسن رضایی (روزکار)")
    if (oldPersonName && newPersonName && updated.shiftTitle && updated.shiftTitle.includes(oldPersonName)) {
      updated.shiftTitle = updated.shiftTitle.replaceAll(oldPersonName, newPersonName);
      changed = true;
    }

    // 4. Note text replacement (e.g. "جابجایی با علی محمدی" -> "جابجایی با محسن رضایی")
    if (oldPersonName && newPersonName && updated.noteText && updated.noteText.includes(oldPersonName)) {
      updated.noteText = updated.noteText.replaceAll(oldPersonName, newPersonName);
      changed = true;
    }

    return changed ? updated : ovr;
  });
}

/**
 * Reconciles overrides against profiles on startup to ensure names are always fresh.
 */
export function reconcileOverridesWithProfiles(
  overrides: DayOverride[],
  profiles: ShiftProfile[]
): DayOverride[] {
  if (!overrides.length || !profiles.length) return overrides;

  let hasModifications = false;

  const result = overrides.map((ovr) => {
    let changed = false;
    const updated = { ...ovr };

    // Resolve swap partner
    if (updated.swapPartnerProfileId) {
      const p = profiles.find((x) => x.id === updated.swapPartnerProfileId);
      if (p && p.personName && updated.swapPerson !== p.personName) {
        updated.swapPerson = p.personName;
        changed = true;
      }
    } else if (updated.swapPerson) {
      // Find matching profile if possible
      const p = profiles.find(
        (x) =>
          x.personName === updated.swapPerson ||
          x.name === updated.swapPerson ||
          x.id === updated.swapPerson
      );
      if (p) {
        updated.swapPartnerProfileId = p.id;
        if (p.personName && updated.swapPerson !== p.personName) {
          updated.swapPerson = p.personName;
        }
        changed = true;
      }
    }

    // Resolve substitute
    if (updated.substituteProfileId) {
      const p = profiles.find((x) => x.id === updated.substituteProfileId);
      if (p && p.personName && updated.substituteName !== p.personName) {
        updated.substituteName = p.personName;
        changed = true;
      }
    } else if (updated.substituteName) {
      const p = profiles.find(
        (x) =>
          x.personName === updated.substituteName ||
          x.name === updated.substituteName ||
          x.id === updated.substituteName
      );
      if (p) {
        updated.substituteProfileId = p.id;
        if (p.personName && updated.substituteName !== p.personName) {
          updated.substituteName = p.personName;
        }
        changed = true;
      }
    }

    if (changed) {
      hasModifications = true;
      return updated;
    }
    return ovr;
  });

  return hasModifications ? result : overrides;
}
