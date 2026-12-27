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

export type GroupShiftKind = 'DAY_12H' | 'EVENING_8H' | 'NIGHT_12H' | 'SHIFT_24H' | 'OFF';

export interface ShiftGroup {
  id: string;
  name: string;
  color: string;
  members: string[];
  patternOffset: number; // initial cycle offset in days (روز شروع در چرخه الگو)
  startDayInCycle?: number; // روز شروع شیفت این گروه در چرخه الگو (۱-indexed: روز ۱، ۲، ...)
  startOffsetDays?: number; // آفست فاز شروع شیفت به روز
  customSequence?: GroupShiftKind[]; // الگوی اختصاصی مستقل برای این گروه
  patternId?: string; // شناسه الگوی اختصاصی گروه
  workshopId?: string; // کارگاه منتسب به این گروه کاری
  startDate?: { year: number; month: number; day: number }; // تاریخ شمسی مبنای شروع نوبت کاری این گروه
  startShiftKind?: GroupShiftKind; // نوع شیفت در روز اول تاریخ شروع (مثلاً روزکار یا شب‌کار)
}

export interface DetailedGroupOverride {
  id: string;
  groupId: string;
  jalaliYear: number;
  jalaliMonth: number;
  jalaliDay: number;
  member?: string;
  type: 'leave' | 'swap' | 'overtime' | 'shift_change';
  shiftKind: GroupShiftKind;
  leaveType?: 'annual' | 'sick' | 'unpaid' | 'hourly';
  hourlyLeaveHours?: number;
  swapPerson?: string;
  overtimeHours?: number;
  notes?: string;
  createdAt: string;
}

export interface GroupRosterConfig {
  patternId: '2D_2N_4OFF' | '2D_2N_2OFF' | '3D_3N_3OFF' | '1D_1N_2OFF' | '4D_4N_4OFF' | '24_48' | '24_72' | '12_24_12_48' | 'DAY_ONLY' | 'CUSTOM' | string;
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
  detailedOverrides?: Record<string, DetailedGroupOverride>;
}

// ----------------------------------------------------
// Custom Pattern Engine & Multi-Profile System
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
  name: string; // e.g. "شیفت من"
  personName: string; // "شیفت من"
  companyName: string; // e.g. "شرکت نفت / پتروشیمی"
  workshop?: string; // کارگاه یا واحد مثلاً "کارگاه مونتاژ"، "کارگاه پتروشیمی"، "واحد بهره‌برداری"
  isSelf: boolean;
  color: string;
  startYear: number;
  startMonth: number;
  startDay: number;
  patternSteps: ShiftPatternStep[];
  patternHistory?: ShiftPatternVersion[];
  updatedAt: string;
}

export interface ShiftPatternVersion {
  effectiveDate: { year: number; month: number; day: number } | null;
  startYear: number;
  startMonth: number;
  startDay: number;
  patternSteps: ShiftPatternStep[];
}

export interface DayOverride {
  id: string;
  profileId: string;
  jalaliYear: number;
  jalaliMonth: number;
  jalaliDay: number;
  type: 'leave' | 'swap' | 'custom_shift' | 'note' | 'overtime' | 'hourly_work' | 'mission';
  leaveType?: 'annual' | 'sick' | 'unpaid' | 'hourly'; // مرخصی استحقاقی، استعلاجی، بدون حقوق، ساعتی
  hourlyLeaveHours?: number; // تعداد ساعت مرخصی ساعتی
  hasSubstitute?: boolean; // آیا مرخصی با تعیین جانشین است یا بدون جانشین
  substituteName?: string; // نام همکار جانشین برای مرخصی
  substituteProfileId?: string; // آیدی پروفایل همکار جانشین
  substituteForProfileId?: string; // آیدی پروفایل همکار صاحب مرخصی که این شیفت برای پوشش اوست
  substituteOvertimeCalculated?: boolean; // آیا برای جانشین اضافه کار منظور شده است
  swapPerson?: string; // نام همکار جابجاشونده
  swapPartnerProfileId?: string; // آیدی پروفایل همکار در صورت انتخاب از لیست
  swapDirection?: 'give_shift' | 'take_shift' | 'give_and_take'; // من بجای همکار رفتم یا همکار بجای من یا تبادل دوطرفه
  swapTargetShiftTitle?: string; // شیفت جدیدی که دریافت شده (مثلا شب‌کار)
  swapOriginShiftTitle?: string; // شیفت اولیه قبل از جابجایی (مثلا روزکار)
  targetWorkshop?: string; // کارگاه مقصد در جابجایی بین کارگاهی
  sourceWorkshop?: string; // کارگاه مبدا
  shiftTitle?: string;
  startTime?: string;
  endTime?: string;
  overtimeHours?: number; // ساعت اضافه‌کاری انجام شده
  overtimeNoteText?: string;
  neutralWorkHours?: number; // ساعت کاری دلخواه موظف طبق قانون کار (نه مرخصی و نه اضافه کار)
  hourlyWorkReason?: string; // دلیل کارکرد ساعتی (پاس اداری، ماموریت، کارگاه)
  missionType?: 'daily' | 'hourly'; // نوع مأموریت کاری: روزانه کامل یا ساعتی
  missionHours?: number; // ساعت مأموریت ساعتی
  missionDestination?: string; // مقصد مأموریت (مثلا دفتر تهران، عسلویه، اداره گاز)
  missionOrderNumber?: string; // شماره حکم یا دستور مأموریت
  hasMissionAllowance?: boolean; // آیا شامل فوق‌العاده حق مأموریت است
  noteText?: string;
  dailyNoteText?: string; // یادداشت مستقل کاری یا شخصی این روز
  customColor?: string;
  createdAt: string;
}

export interface CustomShiftPattern {
  id: string;
  name: string;
  description?: string;
  sequence: GroupShiftKind[];
  cycleLength: number; // تعداد روزهای چرخه
  dayShiftStart?: string;
  dayShiftEnd?: string;
  nightShiftStart?: string;
  nightShiftEnd?: string;
  isBuiltIn?: boolean;
}

export interface WorkshopGroup {
  id: string;
  workshopId: string;
  name: string; // مثلا: گروه A، گروه B، گروه نوبت الف، شیفت مکانیک ۱
  color: string;
  patternId?: string; // شناسه الگوی کاری متصل
  customSequence?: GroupShiftKind[]; // الگوی سفارشی مستقیم
  startOffsetDays?: number; // شروع نوبت در چرخه
  startDate?: { year: number; month: number; day: number }; // تاریخ شمسی مبنای شروع چرخه
  startShiftKind?: GroupShiftKind; // نوع شیفت در تاریخ شروع
}

export interface Workshop {
  id: string;
  name: string;
  description?: string;
  managerName?: string;
  color?: string;
  defaultPatternId?: string;
  customGroups?: WorkshopGroup[];
  minStaffRequired?: number; // حداقل پرسنل مورد نیاز برای شیفت فعال این کارگاه (هشدار کمبود نیرو)
}

export interface WorkshopStaffMember {
  id: string;
  workshopId: string;
  name: string;
  role: string; // مثلا: سرشیفت، اپراتور، تکنسین، مهندس
  groupId: string; // گروه نوبت کاری منتسب مثلا: group-a, group-b
  phone?: string;
  nationalCode?: string;
}

export interface WorkshopDayOverride {
  id: string;
  workshopId: string;
  staffId: string;
  staffName: string;
  jalaliYear: number;
  jalaliMonth: number;
  jalaliDay: number;
  type: 'leave' | 'swap' | 'overtime' | 'repair';
  repairType?: 'preventive' | 'overhaul' | 'emergency' | 'on_call'; // نوع تعمیرات: دوره‌ای، اورهال، اضطراری، آماده‌باش
  repairHours?: number; // ساعات کار تعمیرات (مثلاً ۸، ۱۲، ۲۴)
  repairShiftKind?: GroupShiftKind; // نوع شیفت تعمیرات
  leaveType?: 'annual' | 'sick' | 'unpaid' | 'hourly';
  hourlyLeaveHours?: number;
  hasSubstitute?: boolean; // آیا برای مرخصی یا جابه‌جایی جانشین تعیین شده است
  substituteStaffId?: string;
  substituteStaffName?: string;
  swapWithStaffId?: string;
  swapWithStaffName?: string;
  swapTargetGroup?: string;
  swapShiftKind?: GroupShiftKind;
  swapDirection?: 'requester' | 'substitute'; // مشخص‌کننده درخواست‌دهنده جابه‌جایی یا همکار جانشین
  linkedOverrideId?: string; // شناسه رکورد متقابل جهت همگام‌سازی دوطرفه
  overtimeHours?: number;
  overtimeShiftKind?: 'DAY_12H' | 'NIGHT_12H';
  notes?: string;
  createdAt: string;
}

export interface StationPersonnelGroup {
  stationName: string;
  shiftA: string[];
  shiftB: string[];
  shiftC: string[];
  shiftD: string[];
}

export interface DriverContactItem {
  id: string;
  name: string;
  role: string;
  phone: string;
}

export interface OfficialMonthlyReportData {
  reportTitle: string;
  startYear: number;
  startMonth: number;
  stations: StationPersonnelGroup[];
  manualDailyShifts: Record<number, { A: string; B: string; C: string; D: string }>;
  drivers: string[];
  driverContacts: DriverContactItem[];
  notes?: string;
  supervisorName?: string;
}

export type CustomItemType = 'addition' | 'deduction';

export interface CustomSalaryItem {
  id: string;
  title: string;
  amount: number; // مبلغ به تومان
  type: CustomItemType;
  isMonthlyFixed: boolean;
  isTaxable: boolean;
  category?: 'allowance' | 'bonus' | 'insurance' | 'loan' | 'other';
}

export interface YearSalaryProfile {
  year: number;
  baseSalary: number;
  calculationMode: 'labor_law' | 'oil_petrochemical' | 'custom_formula';
  workingHoursPerMonth: number;
  shiftPatternType: 'none' | 'two_shift_morning_evening' | 'two_shift_morning_night' | 'three_shift' | 'custom_percent';
  customShiftPercent: number;
  overtimeRateMultiplier: number;
  nightWorkRateMultiplier: number;
  holidayRateMultiplier: number;
  fridayRateMultiplier: number;
  taxPercent: number;
  taxExemptionLimit: number;
  insuranceDeductionPercent: number;
  customItems: CustomSalaryItem[];
}

export interface SalarySettings {
  activeYear: number;
  yearlyProfiles: Record<number, YearSalaryProfile>;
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

export interface DriverServiceItem {
  id: string;
  driverName: string;
  driverPhone: string;
  routeTitle?: string; // مثلا مسیر غرب تهران، خط ۱، شیفت روز
  shiftTypeTag?: 'all' | 'morning' | 'evening' | 'night' | 'holiday';
  pickupStation: string;
  pickupTime: string; // e.g. "05:45"
  returnStation: string;
  returnTime: string; // e.g. "19:15"
  vehicleModel: string; // e.g. "مینی‌بوس هیوندای"
  licensePlate: string; // e.g. "۱۲ الف ۳۴۵ ایران ۶۸"
  isPrimary?: boolean;
  notes?: string;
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
  driversList?: DriverServiceItem[]; // پشتیبانی از چند راننده سرویس مختلف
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

export type AlarmSoundType =
  | 'gentle_piano_continuous'
  | 'alarm_standard_loud'
  | 'morning_zen'
  | 'digital_clock_pulse'
  | 'factory_horn_soft'
  | 'marimba_loop'
  | 'flute_melody'
  | 'morning_birds'
  | 'soft_bell_chime'
  | 'gentle_piano'
  | 'digital_bell'
  | 'marimba';

export interface ShiftAlarmConfig {
  isEnabled: boolean;
  nativeAlarmEnabled?: boolean;
  morningWakeupMinutesBefore: number; // مثلا 60 دقیقه قبل
  eveningWakeupMinutesBefore: number; // مثلا 45 دقیقه قبل
  nightWakeupMinutesBefore: number; // مثلا 60 دقیقه قبل
  transitReminderMinutesBefore: number; // مثلا 15 دقیقه قبل
  sound: AlarmSoundType;
  vibrate: boolean;
  snoozeEnabled?: boolean; // چرت مجدد (اسنوز)
  snoozeMinutes?: number; // فاصله تکرار زنگ (مثلا ۵ دقیقه)
}

export interface DailySleepLog {
  day: number;
  month: number;
  year: number;
  usefulHours: number; // ساعت خواب مفید / عمیق
  disturbedHours: number; // ساعت خواب مقطع یا غیرمفید
  qualityRating: number; // 1 to 5
  notes?: string;
  updatedAt: string;
  fatigueScore?: number; // نمره هوشیاری و ایمنی شیفت ۰ تا ۱۰۰
  hadPowerNap?: boolean; // آیا چرت استراتژیک ثبت شده است
  napMinutes?: number; // مدت چرت به دقیقه
  lightProtocolFollowed?: boolean; // رعایت عینک آفتابی و تاریکی ۱۰۰٪
  healthyNutrition?: boolean; // رعایت تغذیه سبک و بدون سوزش معده در شب
}

export interface AppSettings {
  isDarkMode: boolean;
  themeMode?: 'auto' | 'dark' | 'light';
  firstDayOfWeek: number; // 0 = Shanbeh, 1 = Yekshanbeh
  appVersion: string;
  myGroupId?: string;
  activeProfileId?: string;
  isPremium?: boolean;
  serviceInfo?: TransitServiceInfo;
  alarmConfig?: ShiftAlarmConfig;
  laborLawQuota?: {
    annualEntitlementDays: number;
    carriedOverDays: number;
  };
}
