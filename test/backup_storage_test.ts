import assert from 'node:assert/strict';
import { backupToStorage, collectBackupStorage, recoverInterruptedRestore, restoreBackupStorage } from '../src/utils/backupStorage';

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
storage.setItem('shiftyar_salary_estimator_config_v4', '{"salary":100}');
storage.setItem('water_1405_1_1', '4');
storage.setItem('shiftyar_license_info_v1', 'license');
const captured = collectBackupStorage(storage);
assert.equal(captured.water_1405_1_1, '4');
assert.equal(captured.shiftyar_salary_estimator_config_v4, '{"salary":100}');
assert.equal(captured.shiftyar_license_info_v1, undefined);

const backup = { app: 'ShiftYar', shifts: [{ id: 'new' }], profiles: [], dayOverrides: [], rosterConfig: {}, settings: {}, storage: captured };
assert.throws(() => backupToStorage({ app: 'Other', shifts: [] }));
assert.throws(() => backupToStorage({ ...backup, shifts: 'invalid' }));
assert.throws(() => backupToStorage({ ...backup, profiles: [{}] }));
assert.throws(() => backupToStorage({ ...backup, dayOverrides: [{}] }));
assert.throws(() => backupToStorage({ ...backup, storage: { shiftyar_license_info_v1: 'pro' } }));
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
const quotaStorage = new TestStorage();
quotaStorage.setItem('shiftyar_new', 'x'.repeat(100));
quotaStorage.setItem('shiftyar_shifts_v1', 'short');
const journal = JSON.stringify({ shiftyar_shifts_v1: 'o'.repeat(100), shiftyar_new: null });
quotaStorage.setItem('shiftyar_restore_journal_v1', journal);
quotaStorage.maxSize = journal.length + 105;
recoverInterruptedRestore(quotaStorage);
assert.equal(quotaStorage.getItem('shiftyar_shifts_v1'), 'o'.repeat(100));
assert.equal(quotaStorage.getItem('shiftyar_new'), null);
console.log('Backup validation, rollback and recovery tests passed');

