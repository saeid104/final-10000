export type ShiftType = 'morning' | 'evening' | 'night' | '24h' | 'custom' | 'off';
export type ShiftStatus = 'planned' | 'completed' | 'cancelled';

export interface Shift {
  id: string;
  title: string;
  date: string; // ISO string "YYYY-MM-DD"
  jalaliYear: number;
  jalaliMonth: number;
  jalaliDay: number;
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  type: ShiftType;
  workplace: string;
  notes: string;
  status: ShiftStatus;
  color?: string;
  createdAt: string;
  updatedAt: string;
}

export type GroupShiftKind = 'DAY_12H' | 'NIGHT_12H' | 'OFF';

export interface ShiftGroup {
  id: string;
  name: string;
  color: string;
  members: string[];
  patternOffset: number; // initial cycle offset in days
}

export interface GroupRosterConfig {
  patternId: '2D_2N_4OFF' | '2D_2N_2OFF' | '3D_3N_3OFF' | '1D_1N_2OFF' | 'CUSTOM';
  patternSequence: GroupShiftKind[];
  dayShiftStart: string;
  dayShiftEnd: string;
  nightShiftStart: string;
  nightShiftEnd: string;
  baseYear: number;
  baseMonth: number;
  baseDay: number;
  groups: ShiftGroup[];
  overrides: Record<string, GroupShiftKind>;
}

// ----------------------------------------------------
// NEW: Custom Pattern Engine & Multi-Profile System
// ----------------------------------------------------

export interface ShiftPatternStep {
  id: string;
  title: string;
  type: 'day' | 'night' | 'evening' | '24h' | 'off' | 'custom';
  durationDays: number; // number of consecutive days for this step
  startTime: string; // e.g. "07:00"
  endTime: string; // e.g. "19:00"
  color: string; // Hex color (e.g. "#10b981")
  textColor?: string;
  notes?: string;
}

export interface ShiftProfile {
  id: string;
  name: string; // e.g. "شیفت خودم (پتروشیمی)" or "شیفت علی (فولاد مبارکه)"
  personName: string; // "من", "علی محمدی"
  companyName: string; // "پتروشیمی زاگرس", "فولاد مبارکه"
  isSelf: boolean;
  color: string;
  startYear: number;
  startMonth: number;
  startDay: number;
  patternSteps: ShiftPatternStep[];
  updatedAt: string;
}

export interface DayOverride {
  id: string;
  profileId: string;
  jalaliYear: number;
  jalaliMonth: number;
  jalaliDay: number;
  type: 'leave' | 'swap' | 'custom_shift' | 'note';
  leaveType?: 'annual' | 'sick' | 'unpaid' | 'hourly'; // مرخصی استحقاقی، استعلاجی، بدون حقوق، ساعتی
  swapPerson?: string; // نام همکار جابجاشونده
  swapDirection?: 'give_shift' | 'take_shift'; // من بجای همکار رفتم یا همکار بجای من
  shiftTitle?: string;
  startTime?: string;
  endTime?: string;
  noteText?: string;
  customColor?: string;
  createdAt: string;
}

export type CustomItemType = 'addition' | 'deduction';

export interface CustomSalaryItem {
  id: string;
  title: string; // e.g. حق سختی کار، حق جذب، بیمه تکمیلی، وام، پایه سنوات، حق تخصص
  amount: number; // مبلغ به تومان
  type: CustomItemType; // addition (مزایا / اضافه) or deduction (کسورات)
  isMonthlyFixed: boolean; // آیتم ثابت ماهانه برای کل سال
  isTaxable: boolean; // آیا مشمول مالیات است
  category?: 'allowance' | 'bonus' | 'insurance' | 'loan' | 'other';
}

export interface YearSalaryProfile {
  year: number; // مثلا 1403، 1404
  baseSalary: number; // حقوق پایه ماهانه به تومان
  calculationMode: 'labor_law' | 'oil_petrochemical' | 'custom_formula'; // روش محاسبه حقوق
  workingHoursPerMonth: number; // ساعت موظفی ماه (مثلا 176 یا 192)
  shiftPatternType: 'none' | 'two_shift_morning_evening' | 'two_shift_morning_night' | 'three_shift' | 'custom_percent';
  customShiftPercent: number; // درصد سفارشی حق شیفت (مثلا 20 یا 35)
  overtimeRateMultiplier: number; // ضریب اضافه کاری (مثلا 1.4 اداره کار یا 1.6 خاص)
  nightWorkRateMultiplier: number; // ضریب شب کاری (مثلا 1.35 اداره کار یا 1.5 خاص)
  holidayRateMultiplier: number; // ضریب تعطیل کاری (مثلا 1.4 یا 2.0)
  fridayRateMultiplier: number; // فوق العاده جمعه کاری (مثلا 1.4)
  taxPercent: number; // درصد مالیات بر حقوق
  taxExemptionLimit: number; // سقف معافیت مالیاتی ماهانه (تومان)
  insuranceDeductionPercent: number; // درصد بیمه سهم کارگر (معمولا 7%)
  customItems: CustomSalaryItem[]; // آیتم های سفارشی و سالانه (حق اولاد، حق مسکن، بن، سختی کار، ایاب ذهاب و...)
}

export interface SalarySettings {
  activeYear: number; // سال جاری انتخاب شده
  yearlyProfiles: Record<number, YearSalaryProfile>; // تنظیمات تفکیک شده بر اساس هر سال
  // Backward compatibility fields
  baseSalary: number;
  workingHoursPerMonth: number;
  shiftPatternType: 'none' | 'two_shift_morning_evening' | 'two_shift_morning_night' | 'three_shift' | 'custom_percent';
  customShiftPercent: number;
  overtimeRateMultiplier: number;
  nightWorkRateMultiplier: number;
  holidayRateMultiplier: number;
  childAllowance: number;
  housingAllowance: number;
  foodAllowance: number;
  taxPercent: number;
}

export interface UserSettings {
  userName: string;
  workplace: string;
  firstDayOfWeek: number;
  defaultShiftType: string;
  morningShiftTime: string;
  eveningShiftTime: string;
  nightShiftTime: string;
  darkMode: boolean;
  appVersion: string;
  isPremium: boolean;
  userTier: 'free' | 'pro';
  salarySettings: SalarySettings;
}

export interface TransitServiceInfo {
  driverName: string;
  driverPhone: string;
  pickupStation: string;
  pickupTime: string; // e.g. "05:45"
  returnStation: string;
  returnTime: string; // e.g. "19:15"
  vehicleModel: string; // e.g. "مینی‌بوس هیوندای"
  licensePlate: string; // e.g. "۱۲ الف ۳۴۵ ایران ۶۸"
  notes?: string;
}

export interface TransitExpense {
  id: string;
  jalaliYear: number;
  jalaliMonth: number;
  jalaliDay: number;
  amount: number; // مبلغ به تومان
  serviceType: 'snapp' | 'tapsi' | 'agency' | 'personal_car' | 'other';
  reason: 'service_missed' | 'no_service' | 'overtime' | 'emergency' | 'other';
  origin: string; // مبدا
  destination: string; // مقصد
  shiftTitle?: string;
  note?: string;
  receiptNumber?: string;
  createdAt: string;
}

export interface ShiftAlarmConfig {
  isEnabled: boolean;
  morningWakeupMinutesBefore: number; // مثلا 60 دقیقه قبل
  eveningWakeupMinutesBefore: number; // مثلا 45 دقیقه قبل
  nightWakeupMinutesBefore: number; // مثلا 60 دقیقه قبل
  transitReminderMinutesBefore: number; // مثلا 15 دقیقه قبل
  sound: 'gentle_piano' | 'digital_bell' | 'marimba' | 'classic';
  vibrate: boolean;
}

export interface AppSettings {
  isDarkMode: boolean;
  firstDayOfWeek: number; // 0 = Shanbeh, 1 = Yekshanbeh
  appVersion: string;
  myGroupId?: string;
  activeProfileId?: string;
  isPremium?: boolean;
  serviceInfo?: TransitServiceInfo;
  alarmConfig?: ShiftAlarmConfig;
}

