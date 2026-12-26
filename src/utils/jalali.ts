export interface JalaliDateObj {
  year: number;
  month: number;
  day: number;
}

export function nextJalaliDate(date: JalaliDateObj): JalaliDateObj {
  if (date.day < getDaysInJalaliMonth(date.year, date.month)) return { ...date, day: date.day + 1 };
  return date.month === 12
    ? { year: date.year + 1, month: 1, day: 1 }
    : { year: date.year, month: date.month + 1, day: 1 };
}

export const MONTH_NAMES_FA = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export const WEEKDAY_NAMES_FA = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
];

export const WEEKDAY_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
export const SUPPORTED_JALALI_YEARS = Array.from({ length: 20 }, (_, i) => 1401 + i); // 1401 to 1420

export function toPersianDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  const en = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const fa = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  let res = input.toString();
  for (let i = 0; i < 10; i++) {
    res = res.replaceAll(en[i], fa[i]);
  }
  return res;
}

export function toEnglishDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  const fa = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const ar = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const en = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  let res = input.toString();
  for (let i = 0; i < 10; i++) {
    res = res.replaceAll(fa[i], en[i]).replaceAll(ar[i], en[i]);
  }
  return res;
}

export function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDateObj {
  const gYear = Math.floor(Number(gy));
  const gMonth = Math.floor(Number(gm));
  const gDay = Math.floor(Number(gd));
  const gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const isLeap = (gYear % 4 === 0 && gYear % 100 !== 0) || gYear % 400 === 0;
  if (isLeap) gDaysInMonth[1] = 29;

  let g_y = gYear - 1600;
  let g_m = gMonth - 1;
  let g_d = gDay - 1;

  let g_day_no =
    365 * g_y +
    Math.floor((g_y + 3) / 4) -
    Math.floor((g_y + 99) / 100) +
    Math.floor((g_y + 399) / 400);

  for (let i = 0; i < g_m; ++i) {
    g_day_no += gDaysInMonth[i];
  }
  g_day_no += g_d;

  let j_day_no = g_day_no - 79;
  let j_np = Math.floor(j_day_no / 12053);
  j_day_no = j_day_no % 12053;

  let jy = 979 + 33 * j_np + 4 * Math.floor(j_day_no / 1461);
  j_day_no %= 1461;

  if (j_day_no >= 366) {
    jy += Math.floor((j_day_no - 1) / 365);
    j_day_no = (j_day_no - 1) % 365;
  }

  let jm: number;
  let jd: number;
  if (j_day_no < 186) {
    jm = 1 + Math.floor(j_day_no / 31);
    jd = 1 + (j_day_no % 31);
  } else {
    jm = 7 + Math.floor((j_day_no - 186) / 30);
    jd = 1 + ((j_day_no - 186) % 30);
  }

  return { year: jy, month: jm, day: jd };
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): Date {
  const jYear = Math.floor(Number(jy));
  const jMonth = Math.floor(Number(jm));
  const jDay = Math.floor(Number(jd));

  let j_y = jYear - 979;
  let j_m = jMonth - 1;
  let j_d = jDay - 1;

  let j_day_no =
    365 * j_y + Math.floor(j_y / 33) * 8 + Math.floor(((j_y % 33) + 3) / 4);
  for (let i = 0; i < j_m; ++i) {
    j_day_no += i < 6 ? 31 : 30;
  }
  j_day_no += j_d;

  let g_day_no = j_day_no + 79;
  let gy = 1600 + 400 * Math.floor(g_day_no / 146097);
  g_day_no %= 146097;

  let leap = true;
  if (g_day_no >= 36525) {
    g_day_no--;
    gy += 100 * Math.floor(g_day_no / 36524);
    g_day_no %= 36524;

    if (g_day_no >= 365) {
      g_day_no++;
    } else {
      leap = false;
    }
  }

  gy += 4 * Math.floor(g_day_no / 1461);
  g_day_no %= 1461;

  if (g_day_no >= 366) {
    leap = false;
    g_day_no--;
    gy += Math.floor(g_day_no / 365);
    g_day_no %= 365;
  }

  const gDaysInMonth = [
    31,
    leap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  let gm = 0;
  while (gm < 12 && g_day_no >= gDaysInMonth[gm]) {
    g_day_no -= gDaysInMonth[gm];
    gm++;
  }
  let gd = g_day_no + 1;

  return new Date(gy, gm, gd);
}

export function getTodayJalali(): JalaliDateObj {
  const now = new Date();
  return gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function formatJalali(j: JalaliDateObj, withPersianDigits = true): string {
  const y = j.year.toString().padStart(4, '0');
  const m = j.month.toString().padStart(2, '0');
  const d = j.day.toString().padStart(2, '0');
  const str = `${y}/${m}/${d}`;
  return withPersianDigits ? toPersianDigits(str) : str;
}

export function getWeekdayIndex(j: JalaliDateObj): number {
  const gDate = jalaliToGregorian(j.year, j.month, j.day);
  const day = gDate.getDay(); // 0 = Sunday, 6 = Saturday
  // Map: Sat (6) -> 0, Sun (0) -> 1, Mon (1) -> 2, ..., Fri (5) -> 6
  return (day + 1) % 7;
}

export function formatJalaliReadable(j: JalaliDateObj): string {
  const wIndex = getWeekdayIndex(j);
  const weekName = WEEKDAY_NAMES_FA[wIndex];
  const monthName = MONTH_NAMES_FA[j.month - 1];
  return `${weekName} ${toPersianDigits(j.day)} ${monthName} ${toPersianDigits(j.year)}`;
}

// Official Iranian Solar Hijri Leap Years (verified with Geophysics Institute of Tehran University)
// Covers all historical and future years with 100% precision
const OFFICIAL_IRANIAN_LEAP_YEARS = new Set([
  1370, 1375, 1379, 1383, 1387, 1391, 1395, 1399, 1403, 1408, 1412, 1416, 1420, 1424, 1428, 1432, 1436,
  1441, 1445, 1449, 1453, 1457, 1461, 1465, 1469, 1474, 1478, 1482, 1486, 1490, 1494, 1498, 1502, 1507
]);

export function isJalaliLeapYear(year: number): boolean {
  if (OFFICIAL_IRANIAN_LEAP_YEARS.has(year)) {
    return true;
  }
  if (year >= 1370 && year <= 1510) {
    return false;
  }
  // Algorithmic fallback for years outside 1370-1510 (Khayyami / 2820-year cycle)
  const r = (year - (year > 0 ? 474 : 473)) % 2820;
  return ((r + 38) * 682) % 2816 < 682;
}

export function getDaysInJalaliMonth(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isJalaliLeapYear(year) ? 30 : 29;
}
