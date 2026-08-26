/**
 * Official Iranian Holidays and Calendar Events
 */

export interface CalendarEvent {
  day: number;
  month: number;
  title: string;
  isHoliday: boolean;
}

export const IRAN_HOLIDAYS_AND_EVENTS: CalendarEvent[] = [
  // فروردین (Month 1)
  { month: 1, day: 1, title: 'جشن نوروز / سال نو خورشیدی', isHoliday: true },
  { month: 1, day: 2, title: 'عید نوروز (روز دوم)', isHoliday: true },
  { month: 1, day: 3, title: 'عید نوروز (روز سوم)', isHoliday: true },
  { month: 1, day: 4, title: 'عید نوروز (روز چهارم)', isHoliday: true },
  { month: 1, day: 12, title: 'روز جمهوری اسلامی ایران', isHoliday: true },
  { month: 1, day: 13, title: 'جشن سیزده‌بدر (روز طبیعت)', isHoliday: true },

  // اردیبهشت (Month 2)
  { month: 2, day: 1, title: 'بزرگداشت سعدی / روز نثر فارسی', isHoliday: false },
  { month: 2, day: 11, title: 'روز جهانی کارگر', isHoliday: false },
  { month: 2, day: 12, title: 'شهادت استاد مطهری / روز معلم', isHoliday: false },
  { month: 2, day: 25, title: 'بزرگداشت فردوسی و زبان فارسی', isHoliday: false },
  { month: 2, day: 28, title: 'بزرگداشت حکیم عمر خیام', isHoliday: false },

  // خرداد (Month 3)
  { month: 3, day: 14, title: 'رحلت امام خمینی (ره)', isHoliday: true },
  { month: 3, day: 15, title: 'قیام خونین ۱۵ خرداد', isHoliday: true },
  { month: 3, day: 26, title: 'عید سعید قربان', isHoliday: true },

  // تیر (Month 4)
  { month: 4, day: 5, title: 'عید سعید غدیر خم', isHoliday: true },
  { month: 4, day: 10, title: 'روز صنعت و معدن', isHoliday: false },
  { month: 4, day: 14, title: 'روز قلم', isHoliday: false },
  { month: 4, day: 25, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true },
  { month: 4, day: 26, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true },

  // مرداد (Month 5)
  { month: 5, day: 8, title: 'بزرگداشت شیخ شهاب‌الدین سهروردی', isHoliday: false },
  { month: 5, day: 17, title: 'روز خبرنگار', isHoliday: false },
  { month: 5, day: 28, title: 'کودتای ۲۸ مرداد / سالروز فاجعه سینما رکس', isHoliday: false },

  // شهریور (Month 6)
  { month: 6, day: 1, title: 'روز پزشک (بزرگداشت بوعلی‌سینا)', isHoliday: false },
  { month: 6, day: 4, title: 'اربعین حسینی', isHoliday: true },
  { month: 6, day: 5, title: 'روز داروسازی (بزرگداشت زکریای رازی)', isHoliday: false },
  { month: 6, day: 12, title: 'رحلت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع)', isHoliday: true },
  { month: 6, day: 14, title: 'شهادت امام رضا (ع)', isHoliday: true },
  { month: 6, day: 22, title: 'شهادت امام حسن عسکری (ع) و آغاز امامت امام زمان (عج)', isHoliday: true },
  { month: 6, day: 31, title: 'میلاد رسول اکرم (ص) و امام جعفر صادق (ع)', isHoliday: true },

  // مهر (Month 7)
  { month: 7, day: 8, title: 'بزرگداشت مولوی بلخی', isHoliday: false },
  { month: 7, day: 15, title: 'روز روستا و عشایر', isHoliday: false },
  { month: 7, day: 20, title: 'بزرگداشت حافظ شیرازی', isHoliday: false },

  // آبان (Month 8)
  { month: 8, day: 7, title: 'روز بزرگداشت کوروش بزرگ', isHoliday: false },
  { month: 8, day: 8, title: 'روز نوجوان و پدافند غیرعامل', isHoliday: false },
  { month: 8, day: 24, title: 'روز کتاب و کتاب‌خوانی', isHoliday: false },

  // آذر (Month 9)
  { month: 9, day: 15, title: 'شهادت حضرت فاطمه زهرا (س)', isHoliday: true },
  { month: 9, day: 16, title: 'روز دانشجو', isHoliday: false },
  { month: 9, day: 30, title: 'جشن شب یلدا (شب چله)', isHoliday: false },

  // دی (Month 10)
  { month: 10, day: 1, title: 'جشن خرم‌روز / آغاز فصل زمستان', isHoliday: false },
  { month: 10, day: 13, title: 'ولادت حضرت فاطمه زهرا (س) و روز مادر', isHoliday: false },
  { month: 10, day: 23, title: 'ولادت امام علی (ع) و روز پدر', isHoliday: true },

  // بهمن (Month 11)
  { month: 11, day: 7, title: 'مبعث حضرت رسول اکرم (ص)', isHoliday: true },
  { month: 11, day: 22, title: 'پیروزی انقلاب اسلامی ایران', isHoliday: true },
  { month: 11, day: 25, title: 'ولادت حضرت قائم عجل‌الله تعالی فرجه (نیمه شعبان)', isHoliday: true },

  // اسفند (Month 12)
  { month: 12, day: 5, title: 'روز مهندس (بزرگداشت خواجه نصیرالدین طوسی)', isHoliday: false },
  { month: 12, day: 21, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true },
  { month: 12, day: 29, title: 'روز ملی شدن صنعت نفت ایران', isHoliday: true },
  { month: 12, day: 30, title: 'آخرین روز سال / روز عید سعید فطر', isHoliday: true },
];

/**
 * Returns all holidays and events for a given Jalali month
 */
export function getEventsForMonth(month: number): CalendarEvent[] {
  return IRAN_HOLIDAYS_AND_EVENTS.filter((e) => e.month === month).sort(
    (a, b) => a.day - b.day
  );
}

/**
 * Checks if a specific Jalali day is an official Iranian public holiday
 */
export function getHolidayForDay(month: number, day: number): CalendarEvent | undefined {
  return IRAN_HOLIDAYS_AND_EVENTS.find((e) => e.month === month && e.day === day && e.isHoliday);
}

/**
 * Gets any event (holiday or commemoration) for a specific day
 */
export function getEventForDay(month: number, day: number): CalendarEvent | undefined {
  return IRAN_HOLIDAYS_AND_EVENTS.find((e) => e.month === month && e.day === day);
}
