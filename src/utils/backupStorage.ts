const ARCHIVE_KEY = 'shiftyar_saved_backups_archive';
const JOURNAL_KEY = 'shiftyar_restore_journal_v1';
const LAST_SAFETY_BACKUP_KEY = 'shiftyar_last_pre_update_backup';

type StorageValues = Record<string, string>;

function allowedKey(key: string): boolean {
  return (key.startsWith('shiftyar_') || key.startsWith('water_') || key.startsWith('caffeine_log_')) &&
    key !== ARCHIVE_KEY && key !== JOURNAL_KEY && key !== LAST_SAFETY_BACKUP_KEY &&
    key !== 'shiftyar_license_info_v1' && key !== 'shiftyar_bazaar_purchases_v1';
}

export function collectBackupStorage(storage: Storage): StorageValues {
  const values: StorageValues = {};
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key && allowedKey(key)) {
      const value = storage.getItem(key);
      if (value !== null) values[key] = value;
    }
  }
  return values;
}

export function backupToStorage(data: any): StorageValues {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.app !== 'ShiftYar') {
    throw new Error('فایل پشتیبان شیفت‌یار معتبر نیست.');
  }
  if (data.storageScope !== undefined && (data.storageScope !== 'full-v1' || !data.storage || typeof data.storage !== 'object' || Array.isArray(data.storage))) {
    throw new Error('نوع اطلاعات فایل پشتیبان معتبر نیست.');
  }
  const fields: Record<string, string> = {
    shifts: 'shiftyar_shifts_v1', profiles: 'shiftyar_profiles_v1',
    dayOverrides: 'shiftyar_overrides_v1', rosterConfig: 'shiftyar_roster_config_v1',
    settings: 'shiftyar_settings_v1', transitExpenses: 'shiftyar_transit_expenses_v1',
    workshops: 'shiftyar_workshops_list', workshopStaff: 'shiftyar_workshop_staff_list',
    workshopOverrides: 'shiftyar_workshop_overrides_v2', customPresetPatterns: 'shiftyar_custom_preset_patterns',
  };
  for (const field of ['shifts', 'profiles', 'dayOverrides', 'transitExpenses', 'workshops', 'workshopStaff', 'workshopOverrides', 'customPresetPatterns']) {
    if (data[field] !== undefined && (!Array.isArray(data[field]) || data[field].some((item: unknown) => !item || typeof item !== 'object' || Array.isArray(item)))) {
      throw new Error('ساختار اطلاعات فایل پشتیبان معتبر نیست.');
    }
  }
  if (!Array.isArray(data.shifts) || !Array.isArray(data.profiles) || !Array.isArray(data.dayOverrides) ||
      !data.rosterConfig || typeof data.rosterConfig !== 'object' || Array.isArray(data.rosterConfig) ||
      !data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) {
    throw new Error('اطلاعات اصلی فایل پشتیبان کامل نیست.');
  }
  if (data.shifts.some((item: any) => typeof item.id !== 'string') ||
      data.profiles.some((item: any) => typeof item.id !== 'string' || !Array.isArray(item.patternSteps)) ||
      data.dayOverrides.some((item: any) => typeof item.id !== 'string' || typeof item.profileId !== 'string' ||
        !Number.isFinite(Number(item.jalaliYear)) || !Number.isFinite(Number(item.jalaliMonth)) ||
        !Number.isFinite(Number(item.jalaliDay)) || typeof item.type !== 'string')) {
    throw new Error('اطلاعات شیفت یا پروفایل فایل پشتیبان معتبر نیست.');
  }
  const result: StorageValues = {};
  if (data.storage !== undefined) {
    if (!data.storage || typeof data.storage !== 'object' || Array.isArray(data.storage)) throw new Error('اطلاعات ذخیره‌شده نامعتبر است.');
    for (const [key, value] of Object.entries(data.storage)) {
      if (key === LAST_SAFETY_BACKUP_KEY && typeof value === 'string') continue;
      if (!allowedKey(key) || typeof value !== 'string') throw new Error('کلید یا مقدار پشتیبان نامعتبر است.');
      result[key] = value;
    }
  }
  for (const [field, key] of Object.entries(fields)) {
    if (data[field] !== undefined) result[key] = JSON.stringify(data[field]);
  }
  if (data.workshopOverrides !== undefined) result.shiftyar_workshop_overrides_list = JSON.stringify(data.workshopOverrides);
  if (typeof data.workshopMinQuorum === 'number' && Number.isFinite(data.workshopMinQuorum)) result.shiftyar_workshop_min_quorum = String(data.workshopMinQuorum);
  if (data.officialReport !== undefined && data.officialReport !== null) {
    if (typeof data.officialReport !== 'object' || Array.isArray(data.officialReport)) throw new Error('گزارش پشتیبان نامعتبر است.');
    for (const field of ['stations', 'drivers', 'contacts', 'manualShifts']) {
      if (data.officialReport[field] != null && !Array.isArray(data.officialReport[field])) throw new Error('گزارش پشتیبان نامعتبر است.');
      if (data.officialReport[field] != null) result[`shiftyar_official_report_${field === 'manualShifts' ? 'manual_shifts' : field}`] = JSON.stringify(data.officialReport[field]);
    }
    for (const field of ['year', 'month', 'title']) {
      if (data.officialReport[field] != null) result[`shiftyar_official_report_${field}`] = String(data.officialReport[field]);
    }
  }
  return result;
}

export function recoverInterruptedRestore(storage: Storage): void {
  const journal = storage.getItem(JOURNAL_KEY);
  if (!journal) return;
  const previous: Record<string, string | null> = JSON.parse(journal);
  if (!previous || typeof previous !== 'object' || Array.isArray(previous)) throw new Error('Restore journal is invalid');
  for (const [key, value] of Object.entries(previous)) {
    if ((key !== LAST_SAFETY_BACKUP_KEY && !allowedKey(key)) || (value !== null && typeof value !== 'string')) throw new Error('Restore journal is invalid');
  }
  for (const key of Object.keys(previous)) storage.removeItem(key);
  for (const [key, value] of Object.entries(previous)) if (value !== null) storage.setItem(key, value);
  storage.removeItem(JOURNAL_KEY);
}

export function writeStorageTransaction(storage: Storage, values: StorageValues, keysToRemove: string[] = []): void {
  if ([...Object.keys(values), ...keysToRemove].some(key => !allowedKey(key))) throw new Error('Storage key is invalid');
  recoverInterruptedRestore(storage);
  const previous: Record<string, string | null> = {};
  for (const key of Object.keys(values)) previous[key] = storage.getItem(key);
  for (const key of keysToRemove) previous[key] = storage.getItem(key);
  storage.setItem(JOURNAL_KEY, JSON.stringify(previous));
  try {
    for (const key of keysToRemove) storage.removeItem(key);
    for (const [key, value] of Object.entries(values)) storage.setItem(key, value);
    storage.removeItem(JOURNAL_KEY);
  } catch (error) {
    recoverInterruptedRestore(storage);
    throw error;
  }
}

export function restoreBackupStorage(storage: Storage, data: unknown): void {
  const values = backupToStorage(data);
  recoverInterruptedRestore(storage);
  const isFullSnapshot = (data as { storageScope?: unknown }).storageScope === 'full-v1';
  const keysToRemove = isFullSnapshot
    ? Object.keys(collectBackupStorage(storage)).filter(key => !(key in values))
    : [];
  writeStorageTransaction(storage, values, keysToRemove);
}

