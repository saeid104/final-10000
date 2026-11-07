import { getTodayJalali, toPersianDigits } from './jalali';
import { StoredBackupRecord } from '../components/BackupRestoreModal';

const STORAGE_KEY_BACKUPS_ARCHIVE = 'shiftyar_saved_backups_archive';
const STORAGE_KEY_LAST_SAFETY_BACKUP = 'shiftyar_last_pre_update_backup';

/**
 * Creates an automated safety backup of all user data in localStorage
 * before any app updates, version changes, or critical operations.
 */
export function createAutoSafetyBackupBeforeUpdate(reason: string = 'بروزرسانی نسخه نرم‌افزار'): StoredBackupRecord | null {
  try {
    // 1. Gather all current state from localStorage
    const shiftsRaw = localStorage.getItem('shiftyar_shifts_v1');
    const profilesRaw = localStorage.getItem('shiftyar_profiles_v1');
    const overridesRaw = localStorage.getItem('shiftyar_overrides_v1');
    const rosterRaw = localStorage.getItem('shiftyar_roster_config_v1');
    const settingsRaw = localStorage.getItem('shiftyar_settings_v1');
    const transitRaw = localStorage.getItem('shiftyar_transit_expenses_v1');
    const workshopsRaw = localStorage.getItem('shiftyar_workshops_list');
    const staffRaw = localStorage.getItem('shiftyar_workshop_staff_list');
    const workshopOverridesRaw = localStorage.getItem('shiftyar_workshop_overrides_v2');

    const shifts = shiftsRaw ? JSON.parse(shiftsRaw) : [];
    const profiles = profilesRaw ? JSON.parse(profilesRaw) : [];
    const overrides = overridesRaw ? JSON.parse(overridesRaw) : [];
    const roster = rosterRaw ? JSON.parse(rosterRaw) : null;
    const settings = settingsRaw ? JSON.parse(settingsRaw) : null;
    const transit = transitRaw ? JSON.parse(transitRaw) : [];
    const workshops = workshopsRaw ? JSON.parse(workshopsRaw) : [];
    const staff = staffRaw ? JSON.parse(staffRaw) : [];
    const workshopOverrides = workshopOverridesRaw ? JSON.parse(workshopOverridesRaw) : [];

    // Check if there is meaningful data to back up
    const hasData =
      (Array.isArray(shifts) && shifts.length > 0) ||
      (Array.isArray(overrides) && overrides.length > 0) ||
      (Array.isArray(workshops) && workshops.length > 0) ||
      (Array.isArray(staff) && staff.length > 0) ||
      (Array.isArray(transit) && transit.length > 0) ||
      (Array.isArray(profiles) && profiles.length > 1);

    if (!hasData) {
      return null;
    }

    const now = new Date();
    const jalali = getTodayJalali();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const payload = {
      app: 'ShiftYar',
      version: settings?.appVersion || '2.0.0',
      exportDate: now.toISOString(),
      backupReason: reason,
      shifts,
      profiles,
      dayOverrides: overrides,
      rosterConfig: roster,
      settings,
      transitExpenses: transit,
      workshops,
      workshopStaff: staff,
      workshopOverrides,
    };

    const record: StoredBackupRecord = {
      id: `safety-backup-${now.getTime()}`,
      createdAt: now.toISOString(),
      jalaliDate: `${toPersianDigits(jalali.year)}/${toPersianDigits(String(jalali.month).padStart(2, '0'))}/${toPersianDigits(String(jalali.day).padStart(2, '0'))}`,
      jalaliTime: toPersianDigits(timeStr),
      fileName: `پشتیبان خودکار قبل از ${reason} (${toPersianDigits(jalali.year)}-${toPersianDigits(jalali.month)}-${toPersianDigits(jalali.day)})`,
      data: payload,
      stats: {
        shiftsCount: Array.isArray(shifts) ? shifts.length : 0,
        profilesCount: Array.isArray(profiles) ? profiles.length : 0,
        overridesCount: Array.isArray(overrides) ? overrides.length : 0,
        workshopsCount: Array.isArray(workshops) ? workshops.length : 0,
        staffCount: Array.isArray(staff) ? staff.length : 0,
        expensesCount: Array.isArray(transit) ? transit.length : 0,
        hasReportConfig: false,
      },
    };

    // Save to rolling archive
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEY_BACKUPS_ARCHIVE);
      const existing: StoredBackupRecord[] = existingRaw ? JSON.parse(existingRaw) : [];
      // Prevent duplicate backup within 2 minutes
      if (existing.length > 0) {
        const lastCreated = new Date(existing[0].createdAt).getTime();
        if (now.getTime() - lastCreated < 120000) {
          return existing[0];
        }
      }
      existing.unshift(record);
      // Keep up to 15 backups
      localStorage.setItem(STORAGE_KEY_BACKUPS_ARCHIVE, JSON.stringify(existing.slice(0, 15)));
      localStorage.setItem(STORAGE_KEY_LAST_SAFETY_BACKUP, JSON.stringify(record));
    } catch (e) {
      console.warn('Could not save safety backup to archive:', e);
    }

    return record;
  } catch (err) {
    console.error('Error during auto safety backup:', err);
    return null;
  }
}
