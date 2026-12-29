import type { AppSettings } from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  isDarkMode: false,
  firstDayOfWeek: 0,
  appVersion: '2.0.0',
  myGroupId: 'group-a',
  activeProfileId: 'profile-self',
  serviceInfo: {
    driverName: '',
    driverPhone: '',
    pickupStation: '',
    pickupTime: '05:45',
    returnStation: '',
    returnTime: '19:15',
    vehicleModel: '',
    licensePlate: '',
  },
  alarmConfig: {
    isEnabled: true,
    morningWakeupMinutesBefore: 60,
    eveningWakeupMinutesBefore: 45,
    nightWakeupMinutesBefore: 60,
    transitReminderMinutesBefore: 15,
    sound: 'gentle_piano',
    vibrate: true,
  },
};
