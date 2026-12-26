import { registerPlugin } from '@capacitor/core';

export interface ShiftAlarmPermissionStatus {
  exactAlarms: boolean;
  notifications: boolean;
}

export const nativeShiftAlarm = registerPlugin<{
  status(): Promise<ShiftAlarmPermissionStatus>;
  requestNotifications(): Promise<ShiftAlarmPermissionStatus>;
  openExactAlarmSettings(): Promise<void>;
  replace(options: { times: number[] }): Promise<void>;
  test(options: { minutes: 1 | 5 }): Promise<void>;
  stopRinging(): Promise<void>;
}>('ShiftAlarm');
