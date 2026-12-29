import assert from 'node:assert/strict';
import { backupToStorage, collectBackupStorage, recoverInterruptedRestore, restoreBackupStorage, writeStorageTransaction } from '../src/utils/backupStorage';
import { createAutoSafetyBackupBeforeUpdate } from '../src/utils/autoBackupManager';
import { DEFAULT_SETTINGS } from '../src/utils/defaultSettings';
import { DEFAULT_ROSTER_CONFIG } from '../src/utils/rosterCalculator';
import { DEFAULT_PROFILES } from '../src/utils/patternEngine';

class TestStorage implements Storage {
  private values = new Map<string, string>();
  failKey = '';
  maxSize = Infinity;
  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  getItem(key: string) { return this.values.get(key) ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) {
    if (key === this.failKey) { this.failKey = ''; throw new Error('storage full'); }
    const size = [...this.values.entries()].reduce((total, [existingKey, existingValue]) => total + (existingKey === key ? 0 : existingValue.length), value.length);
    if (size > this.maxSize) throw new Error('storage full');
    this.values.set(key, value);
  }
}

const storage = new TestStorage();
const profileStorage = new TestStorage();
profileStorage.setItem('shiftyar_profiles_v1', 'old profiles');
profileStorage.setItem('shiftyar_settings_v1', 'old settings');
profileStorage.setItem('shiftyar_overrides_v1', 'old overrides');
profileStorage.failKey = 'shiftyar_overrides_v1';
assert.throws(() => writeStorageTransaction(profileStorage, {
  shiftyar_profiles_v1: 'new profiles',
  shiftyar_settings_v1: 'new settings',
  shiftyar_overrides_v1: 'new overrides',
}));
assert.equal(profileStorage.getItem('shiftyar_profiles_v1'), 'old profiles');
assert.equal(profileStorage.getItem('shiftyar_settings_v1'), 'old settings');
assert.equal(profileStorage.getItem('shiftyar_overrides_v1'), 'old overrides');
assert.equal(profileStorage.getItem('shiftyar_restore_journal_v1'), null);
writeStorageTransaction(profileStorage, { shiftyar_profiles_v1: 'new profiles', shiftyar_settings_v1: 'new settings' });
assert.equal(profileStorage.getItem('shiftyar_profiles_v1'), 'new profiles');
assert.equal(profileStorage.getItem('shiftyar_settings_v1'), 'new settings');
assert.throws(() => writeStorageTransaction(profileStorage, { unrelated_key: 'invalid' }));
storage.setItem('shiftyar_salary_estimator_config_v4', '{"salary":100}');
storage.setItem('water_1405_1_1', '4');
storage.setItem('shiftyar_license_info_v1', 'license');
storage.setItem('shiftyar_last_pre_update_backup', 'old nested backup');
const captured = collectBackupStorage(storage);
assert.equal(captured.water_1405_1_1, '4');
assert.equal(captured.shiftyar_salary_estimator_config_v4, '{"salary":100}');
assert.equal(captured.shiftyar_license_info_v1, undefined);
assert.equal(captured.shiftyar_last_pre_update_backup, undefined);

const originalData: Record<string, string> = {
  shiftyar_salary_estimator_config_v4: JSON.stringify({ baseSalary: 12000000 }),
  shiftyar_salary_custom_items_v4: JSON.stringify([{ name: 'sample allowance', amount: 500 }]),
  water_1405_1_1: '4',
  caffeine_log_1405_1_1: JSON.stringify([{ amount: 1 }]),
  shiftyar_workshops_list: JSON.stringify([{ id: 'workshop-1', name: 'sample workshop' }]),
  shiftyar_workshop_staff_list: JSON.stringify([{ id: 'staff-1', workshopId: 'workshop-1' }]),
  shiftyar_workshop_overrides_v2: JSON.stringify([{ id: 'workshop-change-1' }]),
  shiftyar_overrides_v1: JSON.stringify([{ id: 'change-1', profileId: 'profile-1', jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 1, type: 'leave' }]),
};
const roundTripStorage = new TestStorage();
for (const [key, value] of Object.entries(originalData)) roundTripStorage.setItem(key, value);
const roundTripBackup = {
  app: 'ShiftYar', shifts: [], profiles: [],
  dayOverrides: JSON.parse(originalData.shiftyar_overrides_v1), rosterConfig: {}, settings: {},
  workshops: JSON.parse(originalData.shiftyar_workshops_list),
  workshopStaff: JSON.parse(originalData.shiftyar_workshop_staff_list),
  workshopOverrides: JSON.parse(originalData.shiftyar_workshop_overrides_v2),
  storage: collectBackupStorage(roundTripStorage),
};
for (const key of Object.keys(originalData)) roundTripStorage.setItem(key, 'changed after backup');
restoreBackupStorage(roundTripStorage, roundTripBackup);
for (const [key, value] of Object.entries(originalData)) assert.equal(roundTripStorage.getItem(key), value, key);

const backup = { app: 'ShiftYar', shifts: [{ id: 'new' }], profiles: [], dayOverrides: [], rosterConfig: {}, settings: {}, storage: captured };
const snapshotStorage = new TestStorage();
snapshotStorage.setItem('water_1405_1_2', '6');
snapshotStorage.setItem('caffeine_log_1405_1_2', '[]');
snapshotStorage.setItem('shiftyar_salary_estimator_config_v4', 'new salary');
snapshotStorage.setItem('shiftyar_license_info_v1', 'license');
snapshotStorage.setItem('shiftyar_saved_backups_archive', 'history');
snapshotStorage.setItem('unrelated_key', 'keep');
restoreBackupStorage(snapshotStorage, backup);
assert.equal(snapshotStorage.getItem('water_1405_1_2'), '6');
snapshotStorage.failKey = 'shiftyar_profiles_v1';
assert.throws(() => restoreBackupStorage(snapshotStorage, { ...backup, storageScope: 'full-v1' }));
assert.equal(snapshotStorage.getItem('water_1405_1_2'), '6');
assert.equal(snapshotStorage.getItem('caffeine_log_1405_1_2'), '[]');
assert.equal(snapshotStorage.getItem('shiftyar_restore_journal_v1'), null);
restoreBackupStorage(snapshotStorage, { ...backup, storageScope: 'full-v1' });
assert.equal(snapshotStorage.getItem('water_1405_1_2'), null);
assert.equal(snapshotStorage.getItem('caffeine_log_1405_1_2'), null);
assert.equal(snapshotStorage.getItem('shiftyar_salary_estimator_config_v4'), '{"salary":100}');
assert.equal(snapshotStorage.getItem('shiftyar_license_info_v1'), 'license');
assert.equal(snapshotStorage.getItem('shiftyar_saved_backups_archive'), 'history');
assert.equal(snapshotStorage.getItem('unrelated_key'), 'keep');
assert.throws(() => backupToStorage({ ...backup, storageScope: 'unknown' }));
assert.throws(() => backupToStorage({ ...backup, storageScope: 'full-v1', storage: undefined }));
assert.throws(() => backupToStorage({ app: 'Other', shifts: [] }));
assert.throws(() => backupToStorage({ ...backup, shifts: 'invalid' }));
assert.throws(() => backupToStorage({ ...backup, profiles: [{}] }));
assert.throws(() => backupToStorage({ ...backup, dayOverrides: [{}] }));
assert.throws(() => backupToStorage({ ...backup, storage: { shiftyar_license_info_v1: 'pro' } }));
assert.doesNotThrow(() => backupToStorage({ ...backup, storage: { ...captured, shiftyar_last_pre_update_backup: 'legacy backup' } }));
storage.setItem('shiftyar_shifts_v1', '[{"id":"old"}]');
storage.failKey = 'shiftyar_profiles_v1';
assert.throws(() => restoreBackupStorage(storage, backup));
assert.equal(storage.getItem('shiftyar_shifts_v1'), '[{"id":"old"}]');
assert.equal(storage.getItem('shiftyar_restore_journal_v1'), null);
restoreBackupStorage(storage, backup);
assert.equal(storage.getItem('shiftyar_shifts_v1'), '[{"id":"new"}]');
storage.setItem('shiftyar_restore_journal_v1', JSON.stringify({ shiftyar_shifts_v1: '[{"id":"old"}]' }));
recoverInterruptedRestore(storage);
assert.equal(storage.getItem('shiftyar_shifts_v1'), '[{"id":"old"}]');
storage.setItem('shiftyar_restore_journal_v1', JSON.stringify({ shiftyar_shifts_v1: '[{"id":"old"}]', shiftyar_new: null }));
storage.setItem('shiftyar_new', 'new');
recoverInterruptedRestore(storage);
assert.equal(storage.getItem('shiftyar_new'), null);
assert.equal(storage.getItem('shiftyar_shifts_v1'), '[{"id":"old"}]');
storage.setItem('shiftyar_restore_journal_v1', JSON.stringify({ shiftyar_last_pre_update_backup: 'legacy safety backup' }));
recoverInterruptedRestore(storage);
assert.equal(storage.getItem('shiftyar_last_pre_update_backup'), 'legacy safety backup');
const quotaStorage = new TestStorage();
quotaStorage.setItem('shiftyar_new', 'x'.repeat(100));
quotaStorage.setItem('shiftyar_shifts_v1', 'short');
const journal = JSON.stringify({ shiftyar_shifts_v1: 'o'.repeat(100), shiftyar_new: null });
quotaStorage.setItem('shiftyar_restore_journal_v1', journal);
quotaStorage.maxSize = journal.length + 105;
recoverInterruptedRestore(quotaStorage);
assert.equal(quotaStorage.getItem('shiftyar_shifts_v1'), 'o'.repeat(100));
assert.equal(quotaStorage.getItem('shiftyar_new'), null);
const autoStorage = new TestStorage();
Object.defineProperty(globalThis, 'localStorage', { value: autoStorage, configurable: true });
autoStorage.setItem('water_1405_1_1', '8');
const incompleteStorageBackup = createAutoSafetyBackupBeforeUpdate('test defaults');
assert.ok(incompleteStorageBackup);
assert.deepEqual(incompleteStorageBackup.data.settings, DEFAULT_SETTINGS);
assert.deepEqual(incompleteStorageBackup.data.rosterConfig, DEFAULT_ROSTER_CONFIG);
assert.deepEqual(incompleteStorageBackup.data.profiles, DEFAULT_PROFILES);
autoStorage.setItem('water_1405_1_1', '2');
restoreBackupStorage(autoStorage, incompleteStorageBackup.data);
assert.equal(autoStorage.getItem('water_1405_1_1'), '8');
assert.deepEqual(JSON.parse(autoStorage.getItem('shiftyar_settings_v1')!), DEFAULT_SETTINGS);
assert.deepEqual(JSON.parse(autoStorage.getItem('shiftyar_roster_config_v1')!), DEFAULT_ROSTER_CONFIG);
autoStorage.clear();
autoStorage.setItem('shiftyar_roster_config_v1', '{}');
autoStorage.setItem('shiftyar_settings_v1', '{}');
autoStorage.setItem('shiftyar_salary_estimator_config_v4', '{"salary":123}');
autoStorage.setItem('water_1405_1_1', '8');
autoStorage.setItem('shiftyar_workshop_overrides_list', '[{"id":"old-workshop-entry"}]');
autoStorage.setItem('shiftyar_last_pre_update_backup', 'old nested backup');
const automaticBackup = createAutoSafetyBackupBeforeUpdate('test');
assert.ok(automaticBackup);
assert.equal(automaticBackup.data.storageScope, 'full-v1');
assert.equal(automaticBackup.data.storage.water_1405_1_1, '8');
assert.equal(automaticBackup.data.storage.shiftyar_salary_estimator_config_v4, '{"salary":123}');
assert.equal(automaticBackup.data.storage.shiftyar_last_pre_update_backup, undefined);
autoStorage.setItem('water_1405_1_1', '2');
const secondAutomaticBackup = createAutoSafetyBackupBeforeUpdate('test');
assert.equal(secondAutomaticBackup?.data.storage.water_1405_1_1, '2');
autoStorage.setItem('water_1405_1_1', '10');
restoreBackupStorage(autoStorage, automaticBackup.data);
assert.equal(autoStorage.getItem('water_1405_1_1'), '8');
assert.equal(autoStorage.getItem('shiftyar_workshop_overrides_list'), '[{"id":"old-workshop-entry"}]');
assert.equal(autoStorage.getItem('shiftyar_last_pre_update_backup'), 'old nested backup');
autoStorage.failKey = 'shiftyar_saved_backups_archive';
assert.equal(createAutoSafetyBackupBeforeUpdate('test'), null);
console.log('Backup validation, rollback and recovery tests passed');

