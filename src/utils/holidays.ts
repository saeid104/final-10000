/**
 * Official Iranian Calendar Holidays and Commemorative Events
 * شامل تمامی تعطیلات رسمی مصوب تقویم خورشیدی و قمری ایران برای سال‌های ۱۴۰۳، ۱۴۰۴، ۱۴۰۵، ۱۴۰۶، ۱۴۰۷
 */

export interface CalendarEvent {
  year?: number; // If undefined, applies to all solar years
  month: number;
  day: number;
  title: string;
  isHoliday: boolean;
  category?: 'national' | 'religious' | 'cultural' | 'historical';
}

// ۱. تعطیلات رسمی و مناسبت‌های ثابت خورشیدی ایران
export const SOLAR_FIXED_EVENTS: CalendarEvent[] = [
  // فروردین (Month 1)
  { month: 1, day: 1, title: 'جشن نوروز / آغاز سال نو خورشیدی', isHoliday: true, category: 'national' },
  { month: 1, day: 2, title: 'عید نوروز (روز دوم)', isHoliday: true, category: 'national' },
  { month: 1, day: 3, title: 'عید نوروز (روز سوم)', isHoliday: true, category: 'national' },
  { month: 1, day: 4, title: 'عید نوروز (روز چهارم)', isHoliday: true, category: 'national' },
  { month: 1, day: 12, title: 'روز جمهوری اسلامی ایران', isHoliday: true, category: 'national' },
  { month: 1, day: 13, title: 'روز طبیعت (سیزده‌بدر)', isHoliday: true, category: 'national' },
  { month: 1, day: 18, title: 'روز سلامتی (روز جهانی بهداشت)', isHoliday: false, category: 'cultural' },
  { month: 1, day: 25, title: 'بزرگداشت عطار نیشابوری', isHoliday: false, category: 'cultural' },
  { month: 1, day: 29, title: 'روز ارتش جمهوری اسلامی ایران', isHoliday: false, category: 'national' },

  // اردیبهشت (Month 2)
  { month: 2, day: 1, title: 'بزرگداشت سعدی / روز نثر فارسی', isHoliday: false, category: 'cultural' },
  { month: 2, day: 2, title: 'جشن اردیبهشتگان / روز زمین پاک', isHoliday: false, category: 'cultural' },
  { month: 2, day: 3, title: 'بزرگداشت شیخ بهایی / روز معماری', isHoliday: false, category: 'cultural' },
  { month: 2, day: 10, title: 'روز ملی خلیج فارس', isHoliday: false, category: 'national' },
  { month: 2, day: 11, title: 'روز جهانی کار و کارگر', isHoliday: false, category: 'cultural' },
  { month: 2, day: 12, title: 'شهادت استاد مطهری / روز معلم', isHoliday: false, category: 'cultural' },
  { month: 2, day: 15, title: 'جشن بهاربد / روز شیراز', isHoliday: false, category: 'cultural' },
  { month: 2, day: 25, title: 'بزرگداشت فردوسی و پاسداشت زبان فارسی', isHoliday: false, category: 'cultural' },
  { month: 2, day: 28, title: 'بزرگداشت حکیم عمر خیام / روز جهانی موزه', isHoliday: false, category: 'cultural' },

  // خرداد (Month 3)
  { month: 3, day: 1, title: 'بزرگداشت ملاصدرا / روز بهره‌وری', isHoliday: false, category: 'cultural' },
  { month: 3, day: 3, title: 'فتح خرمشهر / روز مقاومت و پیروزی', isHoliday: false, category: 'historical' },
  { month: 3, day: 14, title: 'رحلت حضرت امام خمینی (ره)', isHoliday: true, category: 'national' },
  { month: 3, day: 15, title: 'قیام خونین ۱۵ خرداد', isHoliday: true, category: 'historical' },
  { month: 3, day: 20, title: 'روز جهانی صنایع دستی', isHoliday: false, category: 'cultural' },
  { month: 3, day: 27, title: 'روز جهاد کشاورزی', isHoliday: false, category: 'national' },

  // تیر (Month 4)
  { month: 4, day: 1, title: 'جشن آب‌پاشونک / روز اصناف', isHoliday: false, category: 'cultural' },
  { month: 4, day: 7, title: 'شهادت آیت‌الله دکتر بهشتی و ۷۲ تن / روز قوه قضائیه', isHoliday: false, category: 'historical' },
  { month: 4, day: 10, title: 'روز صنعت و معدن', isHoliday: false, category: 'national' },
  { month: 4, day: 14, title: 'روز قلم / روز شهرداری و دهیاری', isHoliday: false, category: 'cultural' },
  { month: 4, day: 22, title: 'بزرگداشت خوارزمی / روز فناوری اطلاعات', isHoliday: false, category: 'cultural' },

  // مرداد (Month 5)
  { month: 5, day: 8, title: 'بزرگداشت شیخ شهاب‌الدین سهروردی', isHoliday: false, category: 'cultural' },
  { month: 5, day: 14, title: 'سالروز صدور فرمان مشروطیت', isHoliday: false, category: 'historical' },
  { month: 5, day: 17, title: 'روز خبرنگار', isHoliday: false, category: 'cultural' },
  { month: 5, day: 28, title: 'کودتای ۲۸ مرداد / سالروز آتش‌سوزی سینما رکس', isHoliday: false, category: 'historical' },

  // شهریور (Month 6)
  { month: 6, day: 1, title: 'روز پزشک (بزرگداشت ابوعلی سینا)', isHoliday: false, category: 'cultural' },
  { month: 6, day: 2, title: 'آغاز هفته دولت', isHoliday: false, category: 'national' },
  { month: 6, day: 4, title: 'روز کارمند / جشن شهریورگان', isHoliday: false, category: 'cultural' },
  { month: 6, day: 5, title: 'روز داروسازی (بزرگداشت زکریای رازی)', isHoliday: false, category: 'cultural' },
  { month: 6, day: 8, title: 'سالروز شهادت شهیدان رجایی و باهنر (روز مبارزه با تروریسم)', isHoliday: false, category: 'historical' },
  { month: 6, day: 13, title: 'روز بزرگداشت ابوریحان بیرونی / روز تعاون', isHoliday: false, category: 'cultural' },
  { month: 6, day: 21, title: 'روز سینما', isHoliday: false, category: 'cultural' },
  { month: 6, day: 27, title: 'روز شعر و ادب فارسی (بزرگداشت استاد شهریار)', isHoliday: false, category: 'cultural' },
  { month: 6, day: 31, title: 'آغاز هفته دفاع مقدس', isHoliday: false, category: 'historical' },

  // مهر (Month 7)
  { month: 7, day: 1, title: 'آغاز سال تحصیلی جدید', isHoliday: false, category: 'cultural' },
  { month: 7, day: 7, title: 'روز آتش‌نشانی و ایمنی', isHoliday: false, category: 'cultural' },
  { month: 7, day: 8, title: 'بزرگداشت مولوی بلخی', isHoliday: false, category: 'cultural' },
  { month: 7, day: 14, title: 'روز دامپزشکی', isHoliday: false, category: 'cultural' },
  { month: 7, day: 15, title: 'روز روستا و عشایر', isHoliday: false, category: 'cultural' },
  { month: 7, day: 16, title: 'جشن مهرگان / روز جهانی کودک', isHoliday: false, category: 'cultural' },
  { month: 7, day: 20, title: 'بزرگداشت حافظ شیرازی', isHoliday: false, category: 'cultural' },
  { month: 7, day: 26, title: 'روز تربیت بدنی و ورزش', isHoliday: false, category: 'cultural' },

  // آبان (Month 8)
  { month: 8, day: 7, title: 'روز بزرگداشت کوروش بزرگ', isHoliday: false, category: 'historical' },
  { month: 8, day: 8, title: 'روز نوجوان و بسیج دانش‌آموزی', isHoliday: false, category: 'national' },
  { month: 8, day: 13, title: 'روز دانش‌آموز و مبارزه با استکبار جهانی', isHoliday: false, category: 'national' },
  { month: 8, day: 24, title: 'روز کتاب، کتاب‌خوانی و کتابدار', isHoliday: false, category: 'cultural' },

  // آذر (Month 9)
  { month: 9, day: 5, title: 'روز بسیج مستضعفان', isHoliday: false, category: 'national' },
  { month: 9, day: 7, title: 'روز نیروی دریایی', isHoliday: false, category: 'national' },
  { month: 9, day: 9, title: 'جشن آذرگان', isHoliday: false, category: 'cultural' },
  { month: 9, day: 15, title: 'روز حسابدار', isHoliday: false, category: 'cultural' },
  { month: 9, day: 16, title: 'روز دانشجو', isHoliday: false, category: 'cultural' },
  { month: 9, day: 25, title: 'روز پژوهش', isHoliday: false, category: 'cultural' },
  { month: 9, day: 30, title: 'جشن شب یلدا (شب چله)', isHoliday: false, category: 'cultural' },

  // دی (Month 10)
  { month: 10, day: 1, title: 'جشن خرم‌روز / آغاز فصل زمستان', isHoliday: false, category: 'cultural' },
  { month: 10, day: 5, title: 'سالروز زلزله بم / روز ایمنی در برابر زلزله', isHoliday: false, category: 'historical' },
  { month: 10, day: 20, title: 'سالروز قتل امیرکبیر در حمام فین کاشان', isHoliday: false, category: 'historical' },
  { month: 10, day: 29, title: 'روز ملی هوای پاک', isHoliday: false, category: 'cultural' },

  // بهمن (Month 11)
  { month: 11, day: 10, title: 'جشن سده', isHoliday: false, category: 'cultural' },
  { month: 11, day: 12, title: 'آغاز دهه فجر و بازگشت امام خمینی (ره)', isHoliday: false, category: 'historical' },
  { month: 11, day: 15, title: 'جشن میانه زمستان', isHoliday: false, category: 'cultural' },
  { month: 11, day: 19, title: 'روز نیروی هوایی', isHoliday: false, category: 'national' },
  { month: 11, day: 22, title: 'سالروز پیروزی انقلاب اسلامی ایران', isHoliday: true, category: 'national' },
  { month: 11, day: 29, title: 'جشن سپندارمذگان (روز عشق و مهر ایرانی) / قیام مردم تبریز', isHoliday: false, category: 'cultural' },

  // اسفند (Month 12)
  { month: 12, day: 5, title: 'روز مهندس (بزرگداشت خواجه نصیرالدین طوسی)', isHoliday: false, category: 'cultural' },
  { month: 12, day: 14, title: 'روز احسان و نیکوکاری', isHoliday: false, category: 'cultural' },
  { month: 12, day: 15, title: 'روز درختکاری و آغاز هفته منابع طبیعی', isHoliday: false, category: 'cultural' },
  { month: 12, day: 25, title: 'پایان سرایش شاهنامه فردوسی', isHoliday: false, category: 'cultural' },
  { month: 12, day: 29, title: 'روز ملی شدن صنعت نفت ایران', isHoliday: true, category: 'national' },
  { month: 12, day: 30, title: 'آخرین روز سال (در سال‌های کبیسه تعطیل)', isHoliday: true, category: 'national' },
];

// ۲. تعطیلات رسمی مذهبی/قمری بر اساس سال شمسی رسمی
export const LUNAR_HOLIDAYS_BY_YEAR: Record<number, CalendarEvent[]> = {
  // سال ۱۴۰۳
  1403: [
    { year: 1403, month: 1, day: 23, title: 'عید سعید فطر', isHoliday: true, category: 'religious' },
    { year: 1403, month: 1, day: 24, title: 'تعطیلی دوم عید سعید فطر', isHoliday: true, category: 'religious' },
    { year: 1403, month: 2, day: 15, title: 'شهادت امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 3, day: 28, title: 'عید سعید قربان', isHoliday: true, category: 'religious' },
    { year: 1403, month: 4, day: 5, title: 'عید سعید غدیر خم', isHoliday: true, category: 'religious' },
    { year: 1403, month: 4, day: 25, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 4, day: 26, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 4, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 12, title: 'رحلت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 14, title: 'شهادت امام رضا (ع)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 22, title: 'شهادت امام حسن عسکری (ع)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 31, title: 'میلاد رسول اکرم (ص) و امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 9, day: 15, title: 'شهادت حضرت فاطمه زهرا (س)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 10, day: 25, title: 'ولادت امام علی (ع) و روز پدر', isHoliday: true, category: 'religious' },
    { year: 1403, month: 11, day: 9, title: 'مبعث حضرت رسول اکرم (ص)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 11, day: 26, title: 'ولادت حضرت قائم (عج) (نیمه شعبان)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 12, day: 29, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۴
  1404: [
    { year: 1404, month: 1, day: 11, title: 'عید سعید فطر', isHoliday: true, category: 'religious' },
    { year: 1404, month: 1, day: 12, title: 'تعطیلی دوم عید فطر / روز جمهوری اسلامی', isHoliday: true, category: 'religious' },
    { year: 1404, month: 2, day: 4, title: 'شهادت امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 3, day: 16, title: 'عید سعید قربان', isHoliday: true, category: 'religious' },
    { year: 1404, month: 3, day: 24, title: 'عید سعید غدیر خم', isHoliday: true, category: 'religious' },
    { year: 1404, month: 4, day: 14, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 4, day: 15, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 5, day: 24, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 6, day: 1, title: 'رحلت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 6, day: 3, title: 'شهادت امام رضا (ع)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 6, day: 11, title: 'شهادت امام حسن عسکری (ع)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 6, day: 20, title: 'میلاد رسول اکرم (ص) و امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 9, day: 3, title: 'شهادت حضرت فاطمه زهرا (س)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 10, day: 13, title: 'ولادت امام علی (ع) و روز پدر', isHoliday: true, category: 'religious' },
    { year: 1404, month: 10, day: 27, title: 'مبعث حضرت رسول اکرم (ص)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 11, day: 15, title: 'ولادت حضرت قائم (عج) (نیمه شعبان)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 12, day: 20, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 12, day: 30, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۵
  1405: [
    { year: 1405, month: 1, day: 1, title: 'دومین روز عید فطر / آغاز نوروز', isHoliday: true, category: 'religious' },
    { year: 1405, month: 1, day: 23, title: 'شهادت امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 3, day: 6, title: 'عید سعید قربان', isHoliday: true, category: 'religious' },
    { year: 1405, month: 3, day: 14, title: 'عید سعید غدیر خم / رحلت امام خمینی', isHoliday: true, category: 'religious' },
    { year: 1405, month: 4, day: 3, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 4, day: 4, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 5, day: 13, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 5, day: 21, title: 'رحلت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 5, day: 23, title: 'شهادت امام رضا (ع)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 5, day: 31, title: 'شهادت امام حسن عسکری (ع)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 6, day: 8, title: 'میلاد رسول اکرم (ص) و امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 8, day: 23, title: 'شهادت حضرت فاطمه زهرا (س)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 10, day: 3, title: 'ولادت امام علی (ع) و روز پدر', isHoliday: true, category: 'religious' },
    { year: 1405, month: 10, day: 17, title: 'مبعث حضرت رسول اکرم (ص)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 11, day: 4, title: 'ولادت حضرت قائم (عج) (نیمه شعبان)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 12, day: 10, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 12, day: 20, title: 'عید سعید فطر', isHoliday: true, category: 'religious' },
    { year: 1405, month: 12, day: 21, title: 'دومین روز عید سعید فطر', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۶
  1406: [
    { year: 1406, month: 1, day: 12, title: 'شهادت امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 2, day: 26, title: 'عید سعید قربان', isHoliday: true, category: 'religious' },
    { year: 1406, month: 3, day: 3, title: 'عید سعید غدیر خم', isHoliday: true, category: 'religious' },
    { year: 1406, month: 3, day: 23, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 3, day: 24, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 2, title: 'اربعین حسینی', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 10, title: 'رحلت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 12, title: 'شهادت امام رضا (ع)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 20, title: 'شهادت امام حسن عسکری (ع)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 29, title: 'میلاد رسول اکرم (ص) و امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 8, day: 12, title: 'شهادت حضرت فاطمه زهرا (س)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 9, day: 23, title: 'ولادت امام علی (ع) و روز پدر', isHoliday: true, category: 'religious' },
    { year: 1406, month: 10, day: 7, title: 'مبعث حضرت رسول اکرم (ص)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 10, day: 24, title: 'ولادت حضرت قائم (عج) (نیمه شعبان)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 11, day: 29, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 12, day: 9, title: 'عید سعید فطر', isHoliday: true, category: 'religious' },
    { year: 1406, month: 12, day: 10, title: 'دومین روز عید سعید فطر', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۷
  1407: [
    { year: 1407, month: 1, day: 2, title: 'شهادت امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 2, day: 15, title: 'عید سعید قربان', isHoliday: true, category: 'religious' },
    { year: 1407, month: 2, day: 23, title: 'عید سعید غدیر خم', isHoliday: true, category: 'religious' },
    { year: 1407, month: 3, day: 12, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 3, day: 13, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 4, day: 22, title: 'اربعین حسینی', isHoliday: true, category: 'religious' },
    { year: 1407, month: 4, day: 30, title: 'رحلت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 5, day: 1, title: 'شهادت امام رضا (ع)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 5, day: 9, title: 'شهادت امام حسن عسکری (ع)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 5, day: 18, title: 'میلاد رسول اکرم (ص) و امام جعفر صادق (ع)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 8, day: 2, title: 'شهادت حضرت فاطمه زهرا (س)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 9, day: 12, title: 'ولادت امام علی (ع) و روز پدر', isHoliday: true, category: 'religious' },
    { year: 1407, month: 9, day: 26, title: 'مبعث حضرت رسول اکرم (ص)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 10, day: 13, title: 'ولادت حضرت قائم (عج) (نیمه شعبان)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 11, day: 18, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 11, day: 28, title: 'عید سعید فطر', isHoliday: true, category: 'religious' },
    { year: 1407, month: 11, day: 29, title: 'دومین روز عید سعید فطر', isHoliday: true, category: 'religious' },
  ],
};

/**
 * Returns all holidays and events for a given Jalali month and year
 */
export function getEventsForMonth(month: number, year: number = 1404): CalendarEvent[] {
  const solarEvents = SOLAR_FIXED_EVENTS.filter((e) => e.month === month);
  const lunarEvents = (LUNAR_HOLIDAYS_BY_YEAR[year] || LUNAR_HOLIDAYS_BY_YEAR[1404] || []).filter(
    (e) => e.month === month
  );

  const combinedMap = new Map<number, CalendarEvent>();

  // Add solar events
  for (const ev of solarEvents) {
    combinedMap.set(ev.day, ev);
  }

  // Add or merge lunar holidays (holidays take precedence)
  for (const ev of lunarEvents) {
    const existing = combinedMap.get(ev.day);
    if (existing) {
      combinedMap.set(ev.day, {
        ...existing,
        title: `${existing.title} / ${ev.title}`,
        isHoliday: existing.isHoliday || ev.isHoliday,
        category: ev.isHoliday ? 'religious' : existing.category,
      });
    } else {
      combinedMap.set(ev.day, ev);
    }
  }

  return Array.from(combinedMap.values()).sort((a, b) => a.day - b.day);
}

/**
 * Checks if a specific Jalali day is an official Iranian public holiday
 */
export function getHolidayForDay(
  month: number,
  day: number,
  year: number = 1404
): CalendarEvent | undefined {
  // Check solar holiday
  const solarH = SOLAR_FIXED_EVENTS.find((e) => e.month === month && e.day === day && e.isHoliday);
  if (solarH) return solarH;

  // Check lunar holiday for the year
  const yearLunar = LUNAR_HOLIDAYS_BY_YEAR[year] || LUNAR_HOLIDAYS_BY_YEAR[1404] || [];
  const lunarH = yearLunar.find((e) => e.month === month && e.day === day && e.isHoliday);
  return lunarH;
}

/**
 * Gets any event (holiday or commemoration) for a specific day
 */
export function getEventForDay(
  month: number,
  day: number,
  year: number = 1404
): CalendarEvent | undefined {
  const monthEvents = getEventsForMonth(month, year);
  return monthEvents.find((e) => e.day === day);
}

/**
 * Export a static combined list for legacy components
 */
export const IRAN_HOLIDAYS_AND_EVENTS: CalendarEvent[] = [
  ...SOLAR_FIXED_EVENTS,
  ...(LUNAR_HOLIDAYS_BY_YEAR[1404] || []),
];

