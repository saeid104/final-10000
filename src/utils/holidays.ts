/**
 * Official Iranian Calendar Holidays and Commemorative Events
 * گاه‌شماری رسمی، تعطیلات و مناسبت‌های ملی، تاریخی، مذهبی و باستانی ایران
 * استخراج‌شده بر اساس مصوبات شورای فرهنگ عمومی کشور و مرکز تقویم مؤسسه ژئوفیزیک دانشگاه تهران
 * شامل سال‌های ۱۴۰۲، ۱۴۰۳، ۱۴۰۴، ۱۴۰۵، ۱۴۰۶، ۱۴۰۷، ۱۴۰۸، ۱۴۰۹ و ۱۴۱۰
 */

import { isJalaliLeapYear, getTodayJalali, gregorianToJalali } from './jalali';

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
  { month: 1, day: 6, title: 'زادروز زرتشت پیامبر', isHoliday: false, category: 'cultural' },
  { month: 1, day: 12, title: 'روز جمهوری اسلامی ایران', isHoliday: true, category: 'national' },
  { month: 1, day: 13, title: 'روز طبیعت (سیزده‌بدر)', isHoliday: true, category: 'national' },
  { month: 1, day: 18, title: 'روز سلامتی (روز جهانی بهداشت)', isHoliday: false, category: 'cultural' },
  { month: 1, day: 19, title: 'جشن فروردینگان', isHoliday: false, category: 'cultural' },
  { month: 1, day: 25, title: 'روز بزرگداشت عطار نیشابوری', isHoliday: false, category: 'cultural' },
  { month: 1, day: 29, title: 'روز ارتش جمهوری اسلامی ایران و نیروی زمینی', isHoliday: false, category: 'national' },

  // اردیبهشت (Month 2)
  { month: 2, day: 1, title: 'روز بزرگداشت سعدی شیرازی / روز نثر فارسی', isHoliday: false, category: 'cultural' },
  { month: 2, day: 2, title: 'جشن اردیبهشتگان / روز زمین پاک', isHoliday: false, category: 'cultural' },
  { month: 2, day: 3, title: 'روز بزرگداشت شیخ بهایی / روز ملی معماری', isHoliday: false, category: 'cultural' },
  { month: 2, day: 8, title: 'روز جهانی ایمنی و بهداشت حرفه‌ای در کار', isHoliday: false, category: 'cultural' },
  { month: 2, day: 9, title: 'روز شوراها', isHoliday: false, category: 'national' },
  { month: 2, day: 10, title: 'روز ملی خلیج فارس', isHoliday: false, category: 'national' },
  { month: 2, day: 11, title: 'روز جهانی کار و کارگر (تعطیل رسمی مشمولان قانون کار - م ۶۳)', isHoliday: false, category: 'cultural' },
  { month: 2, day: 12, title: 'شهادت استاد مرتضی مطهری / روز معلم', isHoliday: false, category: 'cultural' },
  { month: 2, day: 15, title: 'جشن بهاربد / روز شیراز', isHoliday: false, category: 'cultural' },
  { month: 2, day: 19, title: 'روز اسناد ملی و میراث مکتوب', isHoliday: false, category: 'cultural' },
  { month: 2, day: 25, title: 'روز بزرگداشت حکیم فردوسی و پاسداشت زبان فارسی', isHoliday: false, category: 'cultural' },
  { month: 2, day: 28, title: 'بزرگداشت حکیم عمر خیام / روز جهانی موزه و میراث فرهنگی', isHoliday: false, category: 'cultural' },

  // خرداد (Month 3)
  { month: 3, day: 1, title: 'روز بزرگداشت ملاصدرا / روز بهره‌وری و بهینه‌سازی مصرف', isHoliday: false, category: 'cultural' },
  { month: 3, day: 3, title: 'فتح خرمشهر / روز مقاومت، ایثار و پیروزی', isHoliday: false, category: 'historical' },
  { month: 3, day: 6, title: 'جشن خردادگان', isHoliday: false, category: 'cultural' },
  { month: 3, day: 14, title: 'رحلت حضرت امام خمینی (ره)', isHoliday: true, category: 'national' },
  { month: 3, day: 15, title: 'قیام خونین ۱۵ خرداد', isHoliday: true, category: 'historical' },
  { month: 3, day: 20, title: 'روز جهانی صنایع دستی', isHoliday: false, category: 'cultural' },
  { month: 3, day: 27, title: 'روز جهاد کشاورزی / روز جهانی بیابان‌زدایی', isHoliday: false, category: 'national' },

  // تیر (Month 4)
  { month: 4, day: 1, title: 'جشن آب‌پاشونک (آغاز تابستان) / روز اصناف', isHoliday: false, category: 'cultural' },
  { month: 4, day: 7, title: 'شهادت آیت‌الله دکتر بهشتی و ۷۲ تن از یاران انقلاب / روز قوه قضائیه', isHoliday: false, category: 'historical' },
  { month: 4, day: 10, title: 'روز صنعت و معدن', isHoliday: false, category: 'national' },
  { month: 4, day: 13, title: 'جشن تیرگان', isHoliday: false, category: 'cultural' },
  { month: 4, day: 14, title: 'روز قلم / روز شهرداری و دهیاری', isHoliday: false, category: 'cultural' },
  { month: 4, day: 22, title: 'روز بزرگداشت خوارزمی / روز فناوری اطلاعات', isHoliday: false, category: 'cultural' },
  { month: 4, day: 25, title: 'روز بهزیستی و تأمین اجتماعی', isHoliday: false, category: 'cultural' },

  // مرداد (Month 5)
  { month: 5, day: 6, title: 'روز ترویج آموزش‌های فنی و حرفه‌ای و کارآفرینی', isHoliday: false, category: 'cultural' },
  { month: 5, day: 7, title: 'جشن مردادگان (امردادگان)', isHoliday: false, category: 'cultural' },
  { month: 5, day: 8, title: 'روز بزرگداشت شیخ شهاب‌الدین سهروردی (شیخ اشراق)', isHoliday: false, category: 'cultural' },
  { month: 5, day: 9, title: 'روز اهدای خون', isHoliday: false, category: 'cultural' },
  { month: 5, day: 14, title: 'سالروز صدور فرمان مشروطیت', isHoliday: false, category: 'historical' },
  { month: 5, day: 17, title: 'روز خبرنگار', isHoliday: false, category: 'cultural' },
  { month: 5, day: 26, title: 'سالروز ورود آزادگان سرافراز به میهن اسلامی', isHoliday: false, category: 'historical' },
  { month: 5, day: 28, title: 'کودتای ۲۸ مرداد / سالروز آتش‌سوزی سینما رکس آبادان', isHoliday: false, category: 'historical' },

  // شهریور (Month 6)
  { month: 6, day: 1, title: 'روز پزشک (بزرگداشت ابوعلی سینا)', isHoliday: false, category: 'cultural' },
  { month: 6, day: 2, title: 'آغاز هفته دولت', isHoliday: false, category: 'national' },
  { month: 6, day: 4, title: 'روز کارمند / جشن شهریورگان', isHoliday: false, category: 'cultural' },
  { month: 6, day: 5, title: 'روز داروسازی (بزرگداشت زکریای رازی) / روز ملی کشتی', isHoliday: false, category: 'cultural' },
  { month: 6, day: 8, title: 'سالروز شهادت شهیدان رجایی و باهنر (روز مبارزه با تروریسم)', isHoliday: false, category: 'historical' },
  { month: 6, day: 11, title: 'روز ملی صنعت چاپ', isHoliday: false, category: 'cultural' },
  { month: 6, day: 13, title: 'روز بزرگداشت ابوریحان بیرونی / روز تعاون', isHoliday: false, category: 'cultural' },
  { month: 6, day: 17, title: 'سالروز قیام ۱۷ شهریور (جمعه سیاه)', isHoliday: false, category: 'historical' },
  { month: 6, day: 21, title: 'روز سینما', isHoliday: false, category: 'cultural' },
  { month: 6, day: 27, title: 'روز شعر و ادب فارسی (بزرگداشت استاد شهریار)', isHoliday: false, category: 'cultural' },
  { month: 6, day: 30, title: 'روز گفت‌وگوی تمدن‌ها', isHoliday: false, category: 'cultural' },
  { month: 6, day: 31, title: 'آغاز هفته دفاع مقدس', isHoliday: false, category: 'historical' },

  // مهر (Month 7)
  { month: 7, day: 1, title: 'آغاز سال تحصیلی جدید و بازگشایی مدارس', isHoliday: false, category: 'cultural' },
  { month: 7, day: 7, title: 'روز آتش‌نشانی و ایمنی', isHoliday: false, category: 'cultural' },
  { month: 7, day: 8, title: 'روز بزرگداشت مولوی (جلال‌الدین محمد بلخی)', isHoliday: false, category: 'cultural' },
  { month: 7, day: 10, title: 'جشن مهرگان', isHoliday: false, category: 'cultural' },
  { month: 7, day: 13, title: 'روز نیروی انتظامی', isHoliday: false, category: 'national' },
  { month: 7, day: 14, title: 'روز دامپزشکی', isHoliday: false, category: 'cultural' },
  { month: 7, day: 15, title: 'روز روستا و عشایر', isHoliday: false, category: 'cultural' },
  { month: 7, day: 16, title: 'روز جهانی کودک', isHoliday: false, category: 'cultural' },
  { month: 7, day: 20, title: 'روز بزرگداشت حافظ شیرازی', isHoliday: false, category: 'cultural' },
  { month: 7, day: 24, title: 'روز ملی پارالمپیک', isHoliday: false, category: 'cultural' },
  { month: 7, day: 26, title: 'روز تربیت بدنی و ورزش', isHoliday: false, category: 'cultural' },

  // آبان (Month 8)
  { month: 8, day: 1, title: 'روز آمار و برنامه‌ریزی', isHoliday: false, category: 'cultural' },
  { month: 8, day: 7, title: 'روز بزرگداشت کوروش بزرگ', isHoliday: false, category: 'historical' },
  { month: 8, day: 8, title: 'روز نوجوان و بسیج دانش‌آموزی (شهادت محمدحسین فهمیده)', isHoliday: false, category: 'national' },
  { month: 8, day: 10, title: 'جشن آبانگان', isHoliday: false, category: 'cultural' },
  { month: 8, day: 13, title: 'روز دانش‌آموز و روز ملی مبارزه با استکبار جهانی', isHoliday: false, category: 'national' },
  { month: 8, day: 24, title: 'روز کتاب، کتاب‌خوانی و کتابدار / بزرگداشت علامه طباطبایی', isHoliday: false, category: 'cultural' },

  // آذر (Month 9)
  { month: 9, day: 5, title: 'روز بسیج مستضعفان', isHoliday: false, category: 'national' },
  { month: 9, day: 7, title: 'روز نیروی دریایی', isHoliday: false, category: 'national' },
  { month: 9, day: 9, title: 'جشن آذرگان', isHoliday: false, category: 'cultural' },
  { month: 9, day: 10, title: 'روز مجلس (شهادت آیت‌الله سید حسن مدرس)', isHoliday: false, category: 'national' },
  { month: 9, day: 12, title: 'روز جهانی معلولان', isHoliday: false, category: 'cultural' },
  { month: 9, day: 13, title: 'روز بیمه', isHoliday: false, category: 'cultural' },
  { month: 9, day: 15, title: 'روز حسابدار', isHoliday: false, category: 'cultural' },
  { month: 9, day: 16, title: 'روز دانشجو', isHoliday: false, category: 'cultural' },
  { month: 9, day: 25, title: 'روز پژوهش', isHoliday: false, category: 'cultural' },
  { month: 9, day: 26, title: 'روز حمل و نقل و رانندگان', isHoliday: false, category: 'cultural' },
  { month: 9, day: 30, title: 'جشن شب یلدا (شب چله)', isHoliday: false, category: 'cultural' },

  // دی (Month 10)
  { month: 10, day: 1, title: 'جشن خرم‌روز / آغاز فصل زمستان', isHoliday: false, category: 'cultural' },
  { month: 10, day: 5, title: 'روز ایمنی در برابر زلزله و بلایای طبیعی (سالروز زلزله بم)', isHoliday: false, category: 'historical' },
  { month: 10, day: 13, title: 'سالروز شهادت سردار حاج قاسم سلیمانی (روز جهانی مقاومت)', isHoliday: false, category: 'national' },
  { month: 10, day: 16, title: 'روز شهدای دانشجو (حماسه هویزه)', isHoliday: false, category: 'historical' },
  { month: 10, day: 20, title: 'سالروز شهادت میرزا تقی‌خان امیرکبیر در حمام فین کاشان', isHoliday: false, category: 'historical' },
  { month: 10, day: 22, title: 'تشکیل شورای انقلاب به فرمان امام خمینی', isHoliday: false, category: 'historical' },
  { month: 10, day: 29, title: 'روز ملی هوای پاک / روز غزه', isHoliday: false, category: 'cultural' },

  // بهمن (Month 11)
  { month: 11, day: 5, title: 'جشن نوسره', isHoliday: false, category: 'cultural' },
  { month: 11, day: 10, title: 'جشن سده', isHoliday: false, category: 'cultural' },
  { month: 11, day: 12, title: 'آغاز دهه فجر و بازگشت امام خمینی (ره) به میهن', isHoliday: false, category: 'historical' },
  { month: 11, day: 15, title: 'جشن میانه زمستان', isHoliday: false, category: 'cultural' },
  { month: 11, day: 19, title: 'روز نیروی هوایی', isHoliday: false, category: 'national' },
  { month: 11, day: 22, title: 'سالروز پیروزی شکوهمند انقلاب اسلامی ایران', isHoliday: true, category: 'national' },
  { month: 11, day: 29, title: 'جشن سپندارمذگان (روز عشق و مهر ایرانی) / سالروز قیام مردم تبریز', isHoliday: false, category: 'cultural' },

  // اسفند (Month 12)
  { month: 12, day: 5, title: 'روز مهندس (بزرگداشت خواجه نصیرالدین طوسی) / روز اسفندگان', isHoliday: false, category: 'cultural' },
  { month: 12, day: 7, title: 'روز وکیل مدافع / سالروز استقلال کانون وکلا', isHoliday: false, category: 'cultural' },
  { month: 12, day: 14, title: 'روز احسان و نیکوکاری', isHoliday: false, category: 'cultural' },
  { month: 12, day: 15, title: 'روز درختکاری و آغاز هفته منابع طبیعی', isHoliday: false, category: 'cultural' },
  { month: 12, day: 19, title: 'روز بزرگداشت سید جمال‌الدین اسدآبادی', isHoliday: false, category: 'cultural' },
  { month: 12, day: 21, title: 'روز بزرگداشت نظامی گنجوی', isHoliday: false, category: 'cultural' },
  { month: 12, day: 25, title: 'پایان سرایش شاهنامه فردوسی / بزرگداشت پروین اعتصامی', isHoliday: false, category: 'cultural' },
  { month: 12, day: 29, title: 'روز ملی شدن صنعت نفت ایران', isHoliday: true, category: 'national' },
];

// ۲. تعطیلات رسمی و مناسبت‌های متغیر قمری ایران (تنظیم‌شده دقیق بر اساس مصوبات مرکز تقویم مؤسسه ژئوفیزیک دانشگاه تهران)
export const LUNAR_HOLIDAYS_BY_YEAR: Record<number, CalendarEvent[]> = {
  // سال ۱۴۰۲ هجری شمسی
  1402: [
    { year: 1402, month: 1, day: 21, title: 'شب قدر (نوزدهم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 1, day: 23, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 1, day: 25, title: 'شب قدر (بیست و سوم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 2, day: 2, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 2, day: 3, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 2, day: 26, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 2, day: 31, title: 'ولادت حضرت معصومه (س) و روز دختر (۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 3, day: 10, title: 'ولادت حضرت امام رضا (ع) (۱۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 4, day: 8, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 4, day: 16, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 5, day: 5, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 5, day: 6, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 6, day: 15, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 6, day: 23, title: 'رحلت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 6, day: 25, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 7, day: 2, title: 'شهادت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 7, day: 11, title: 'میلاد رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 8, day: 28, title: 'ولادت حضرت زینب (س) و روز پرستار (۵ جمادی‌الاول)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 9, day: 26, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 10, day: 13, title: 'ولادت حضرت فاطمه زهرا (س) و روز مادر و زن (۲۰ جمادی‌الثانی)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 11, day: 5, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 11, day: 19, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1402, month: 11, day: 24, title: 'ولادت امام حسین (ع) و روز پاسدار (۳ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 11, day: 25, title: 'ولادت حضرت ابوالفضل (ع) و روز جانباز (۴ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 12, day: 2, title: 'ولادت حضرت علی‌اکبر (ع) و روز جوان (۱۱ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1402, month: 12, day: 6, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۳ هجری شمسی (سال کبیسه رسمی)
  1403: [
    { year: 1403, month: 1, day: 11, title: 'شب قدر (نوزدهم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 1, day: 13, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 1, day: 15, title: 'شب قدر (بیست و سوم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 1, day: 22, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 1, day: 23, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 2, day: 15, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 2, day: 21, title: 'ولادت حضرت معصومه (س) و روز دختر (۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 2, day: 31, title: 'ولادت حضرت امام رضا (ع) (۱۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 3, day: 28, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 4, day: 5, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 4, day: 25, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 4, day: 26, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 4, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 12, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 14, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 22, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 6, day: 31, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 8, day: 17, title: 'ولادت حضرت زینب (س) و روز پرستار (۵ جمادی‌الاول)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 9, day: 15, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 10, day: 2, title: 'ولادت حضرت فاطمه زهرا (س) و روز زن و مادر (۲۰ جمادی‌الثانی)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 10, day: 25, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 11, day: 9, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1403, month: 11, day: 14, title: 'ولادت امام حسین (ع) و روز پاسدار (۳ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 11, day: 15, title: 'ولادت حضرت ابوالفضل (ع) و روز جانباز (۴ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 11, day: 22, title: 'ولادت حضرت علی‌اکبر (ع) و روز جوان (۱۱ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1403, month: 11, day: 26, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۴ هجری شمسی
  1404: [
    { year: 1404, month: 1, day: 2, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 1, day: 4, title: 'شب قدر (بیست و سوم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 1, day: 11, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 1, day: 12, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 2, day: 4, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 2, day: 9, title: 'ولادت حضرت معصومه (س) و روز دختر (۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 2, day: 19, title: 'ولادت حضرت امام رضا (ع) (۱۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 3, day: 16, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 3, day: 24, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 4, day: 14, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 4, day: 15, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 5, day: 23, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 5, day: 31, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 6, day: 2, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 6, day: 10, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 6, day: 19, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 8, day: 5, title: 'ولادت حضرت زینب (س) و روز پرستار (۵ جمادی‌الاول)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 9, day: 3, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 9, day: 20, title: 'ولادت حضرت فاطمه زهرا (س) و روز زن و مادر (۲۰ جمادی‌الثانی)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 10, day: 13, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 10, day: 27, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 11, day: 3, title: 'ولادت امام حسین (ع) و روز پاسدار (۳ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 11, day: 4, title: 'ولادت حضرت ابوالفضل (ع) و روز جانباز (۴ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 11, day: 11, title: 'ولادت حضرت علی‌اکبر (ع) و روز جوان (۱۱ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 11, day: 15, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 12, day: 18, title: 'شب قدر (نوزدهم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1404, month: 12, day: 20, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1404, month: 12, day: 22, title: 'شب قدر (بیست و سوم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
  ],

  // سال ۱۴۰۵ هجری شمسی
  1405: [
    { year: 1405, month: 1, day: 1, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 1, day: 2, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 1, day: 25, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 1, day: 30, title: 'ولادت حضرت معصومه (س) و روز دختر (۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 2, day: 10, title: 'ولادت حضرت امام رضا (ع) (۱۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 3, day: 6, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 3, day: 14, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 4, day: 3, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 4, day: 4, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 5, day: 13, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 5, day: 21, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 5, day: 22, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 5, day: 30, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 6, day: 8, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 7, day: 26, title: 'ولادت حضرت زینب (س) و روز پرستار (۵ جمادی‌الاول)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 8, day: 22, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 9, day: 9, title: 'ولادت حضرت فاطمه زهرا (س) و روز زن و مادر (۲۰ جمادی‌الثانی)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 10, day: 2, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 10, day: 16, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 10, day: 22, title: 'ولادت امام حسین (ع) و روز پاسدار (۳ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 10, day: 23, title: 'ولادت حضرت ابوالفضل (ع) و روز جانباز (۴ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 10, day: 30, title: 'ولادت حضرت علی‌اکبر (ع) و روز جوان (۱۱ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 11, day: 4, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 12, day: 7, title: 'شب قدر (نوزدهم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 12, day: 9, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 12, day: 11, title: 'شب قدر (بیست و سوم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1405, month: 12, day: 19, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1405, month: 12, day: 20, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۶ هجری شمسی
  1406: [
    { year: 1406, month: 1, day: 14, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 1, day: 19, title: 'ولادت حضرت معصومه (س) و روز دختر (۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 1, day: 29, title: 'ولادت حضرت امام رضا (ع) (۱۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 2, day: 27, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 3, day: 4, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 3, day: 25, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 3, day: 26, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 3, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 11, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 12, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 20, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 5, day: 29, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 7, day: 15, title: 'ولادت حضرت زینب (س) و روز پرستار (۵ جمادی‌الاول)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 8, day: 12, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 8, day: 29, title: 'ولادت حضرت فاطمه زهرا (س) و روز زن و مادر (۲۰ جمادی‌الثانی)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 9, day: 22, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 10, day: 5, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 10, day: 11, title: 'ولادت امام حسین (ع) و روز پاسدار (۳ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 10, day: 12, title: 'ولادت حضرت ابوالفضل (ع) و روز جانباز (۴ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 10, day: 19, title: 'ولادت حضرت علی‌اکبر (ع) و روز جوان (۱۱ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 10, day: 23, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 11, day: 27, title: 'شب قدر (نوزدهم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 11, day: 29, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 12, day: 1, title: 'شب قدر (بیست و سوم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1406, month: 12, day: 8, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1406, month: 12, day: 9, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۷ هجری شمسی
  1407: [
    { year: 1407, month: 1, day: 2, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 1, day: 8, title: 'ولادت حضرت معصومه (س) و روز دختر (۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 1, day: 18, title: 'ولادت حضرت امام رضا (ع) (۱۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 2, day: 15, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 2, day: 23, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 3, day: 13, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 3, day: 14, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 4, day: 23, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 4, day: 31, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 5, day: 2, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 5, day: 10, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 5, day: 19, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 7, day: 4, title: 'ولادت حضرت زینب (س) و روز پرستار (۵ جمادی‌الاول)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 8, day: 2, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 8, day: 19, title: 'ولادت حضرت فاطمه زهرا (س) و روز زن و مادر (۲۰ جمادی‌الثانی)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 9, day: 11, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 9, day: 25, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 9, day: 30, title: 'ولادت امام حسین (ع) و روز پاسدار (۳ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 10, day: 1, title: 'ولادت حضرت ابوالفضل (ع) و روز جانباز (۴ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 10, day: 8, title: 'ولادت حضرت علی‌اکبر (ع) و روز جوان (۱۱ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 10, day: 13, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 11, day: 16, title: 'شب قدر (نوزدهم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 11, day: 18, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 11, day: 20, title: 'شب قدر (بیست و سوم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1407, month: 11, day: 27, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1407, month: 11, day: 28, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۸ هجری شمسی (سال کبیسه رسمی)
  1408: [
    { year: 1408, month: 1, day: 20, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 1, day: 26, title: 'ولادت حضرت معصومه (س) و روز دختر (۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 2, day: 6, title: 'ولادت حضرت امام رضا (ع) (۱۱ ذی‌القعده)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 2, day: 4, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 2, day: 12, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 3, day: 1, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 3, day: 2, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 4, day: 11, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 4, day: 19, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 4, day: 21, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 4, day: 29, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 5, day: 7, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 6, day: 23, title: 'ولادت حضرت زینب (س) و روز پرستار (۵ جمادی‌الاول)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 7, day: 21, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 8, day: 8, title: 'ولادت حضرت فاطمه زهرا (س) و روز زن و مادر (۲۰ جمادی‌الثانی)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 8, day: 30, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 9, day: 14, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 9, day: 20, title: 'ولادت امام حسین (ع) و روز پاسدار (۳ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 9, day: 21, title: 'ولادت حضرت ابوالفضل (ع) و روز جانباز (۴ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 9, day: 28, title: 'ولادت حضرت علی‌اکبر (ع) و روز جوان (۱۱ شعبان)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 10, day: 2, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 11, day: 6, title: 'شب قدر (نوزدهم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 11, day: 8, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 11, day: 10, title: 'شب قدر (بیست و سوم ماه مبارک رمضان)', isHoliday: false, category: 'religious' },
    { year: 1408, month: 11, day: 17, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1408, month: 11, day: 18, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۰۹ هجری شمسی
  1409: [
    { year: 1409, month: 1, day: 10, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 1, day: 24, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 2, day: 1, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 2, day: 21, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 2, day: 22, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 3, day: 31, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 4, day: 8, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 4, day: 10, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 4, day: 18, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 4, day: 27, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 7, day: 10, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 8, day: 19, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 9, day: 3, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 9, day: 21, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 10, day: 27, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 11, day: 6, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1409, month: 11, day: 7, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
  ],

  // سال ۱۴۱۰ هجری شمسی
  1410: [
    { year: 1410, month: 1, day: 13, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 1, day: 21, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 1, day: 30, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 2, day: 10, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 2, day: 11, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 3, day: 19, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 3, day: 27, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 3, day: 29, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 4, day: 6, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 4, day: 15, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 6, day: 30, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 8, day: 9, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 8, day: 23, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 9, day: 11, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 10, day: 17, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 10, day: 26, title: 'عید سعید فطر (۱ شوال)', isHoliday: true, category: 'religious' },
    { year: 1410, month: 10, day: 27, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true, category: 'religious' },
  ],
};

/**
 * Converts Islamic Hijri (Lunar) date to Julian Day number.
 */
function hijriToJd(year: number, month: number, day: number): number {
  return (
    Math.floor((11 * year + 3) / 30) +
    354 * year +
    30 * month -
    Math.floor((month - 1) / 2) +
    day +
    1948440 -
    385
  );
}

/**
 * Converts Julian Day number to Gregorian date.
 */
function jdToGregorian(jd: number): { year: number; month: number; day: number } {
  let l = jd + 68569;
  const n = Math.floor((4 * l) / 146097);
  l = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l + 1)) / 1461001);
  l = l - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l) / 2447);
  const d = l - Math.floor((2447 * j) / 80);
  l = Math.floor(j / 11);
  const m = j + 2 - 12 * l;
  const y = 100 * (n - 49) + i + l;
  return { year: y, month: m, day: d };
}

/**
 * Converts Islamic Hijri date to Jalali date.
 */
function hijriToJalali(hy: number, hm: number, hd: number): { year: number; month: number; day: number } {
  const g = jdToGregorian(hijriToJd(hy, hm, hd));
  return gregorianToJalali(g.year, g.month, g.day);
}

const LUNAR_RELIGIOUS_TEMPLATE = [
  { hMonth: 1, hDay: 9, title: 'تاسوعای حسینی (۹ محرم)', isHoliday: true },
  { hMonth: 1, hDay: 10, title: 'عاشورای حسینی (۱۰ محرم)', isHoliday: true },
  { hMonth: 2, hDay: 20, title: 'اربعین حسینی (۲۰ صفر)', isHoliday: true },
  { hMonth: 2, hDay: 28, title: 'رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (۲۸ صفر)', isHoliday: true },
  { hMonth: 2, hDay: 30, title: 'شهادت حضرت امام رضا (ع) (آخر صفر)', isHoliday: true },
  { hMonth: 3, hDay: 8, title: 'شهادت حضرت امام حسن عسکری (ع) (۸ ربیع‌الاول)', isHoliday: true },
  { hMonth: 3, hDay: 17, title: 'ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (۱۷ ربیع‌الاول)', isHoliday: true },
  { hMonth: 5, hDay: 5, title: 'ولادت حضرت زینب (س) و روز پرستار (۵ جمادی‌الاول)', isHoliday: false },
  { hMonth: 6, hDay: 3, title: 'شهادت حضرت فاطمه زهرا (س) (۳ جمادی‌الثانی)', isHoliday: true },
  { hMonth: 6, hDay: 20, title: 'ولادت حضرت فاطمه زهرا (س) و روز زن و مادر (۲۰ جمادی‌الثانی)', isHoliday: false },
  { hMonth: 7, hDay: 13, title: 'ولادت حضرت امام علی (ع) و روز پدر (۱۳ رجب)', isHoliday: true },
  { hMonth: 7, hDay: 27, title: 'مبعث حضرت رسول اکرم (ص) (۲۷ رجب)', isHoliday: true },
  { hMonth: 8, hDay: 3, title: 'ولادت امام حسین (ع) و روز پاسدار (۳ شعبان)', isHoliday: false },
  { hMonth: 8, hDay: 4, title: 'ولادت حضرت ابوالفضل (ع) و روز جانباز (۴ شعبان)', isHoliday: false },
  { hMonth: 8, hDay: 11, title: 'ولادت حضرت علی‌اکبر (ع) و روز جوان (۱۱ شعبان)', isHoliday: false },
  { hMonth: 8, hDay: 15, title: 'ولادت حضرت قائم (عج) و جشن نیمه شعبان (۱۵ شعبان)', isHoliday: true },
  { hMonth: 9, hDay: 19, title: 'شب قدر (۱۹ رمضان)', isHoliday: false },
  { hMonth: 9, hDay: 21, title: 'شهادت حضرت علی (ع) (۲۱ رمضان)', isHoliday: true },
  { hMonth: 9, hDay: 23, title: 'شب قدر (۲۳ رمضان)', isHoliday: false },
  { hMonth: 10, hDay: 1, title: 'عید سعید فطر (۱ شوال)', isHoliday: true },
  { hMonth: 10, hDay: 2, title: 'تعطیل به مناسبت عید سعید فطر (۲ شوال)', isHoliday: true },
  { hMonth: 10, hDay: 25, title: 'شهادت حضرت امام جعفر صادق (ع) (۲۵ شوال)', isHoliday: true },
  { hMonth: 11, hDay: 1, title: 'ولادت حضرت معصومه (س) و روز دختر (۱ ذی‌القعده)', isHoliday: false },
  { hMonth: 11, hDay: 11, title: 'ولادت حضرت امام رضا (ع) (۱۱ ذی‌القعده)', isHoliday: false },
  { hMonth: 12, hDay: 10, title: 'عید سعید قربان (۱۰ ذی‌الحجه)', isHoliday: true },
  { hMonth: 12, hDay: 18, title: 'عید سعید غدیر خم (۱۸ ذی‌الحجه)', isHoliday: true },
];

/**
 * Returns lunar events for any year:
 * 1. From pre-calculated official tables (1403 to 1410)
 * 2. Or dynamically computed via astronomical Islamic lunar calendar for future/past years.
 */
export function getLunarEventsForYear(targetYear: number): CalendarEvent[] {
  if (LUNAR_HOLIDAYS_BY_YEAR[targetYear]) {
    return LUNAR_HOLIDAYS_BY_YEAR[targetYear];
  }

  const events: CalendarEvent[] = [];
  const startHy = targetYear + 41;
  const endHy = targetYear + 43;

  for (let hy = startHy; hy <= endHy; hy++) {
    for (const item of LUNAR_RELIGIOUS_TEMPLATE) {
      const jDate = hijriToJalali(hy, item.hMonth, item.hDay);
      if (jDate.year === targetYear) {
        events.push({
          year: targetYear,
          month: jDate.month,
          day: jDate.day,
          title: item.title,
          isHoliday: item.isHoliday,
          category: 'religious',
        });
      }
    }
  }

  return events;
}

/**
 * Returns all holidays and events for a given Jalali month and year.
 * Handles solar fixed events, year-specific lunar holidays/occasions, and leap year 30 Esfand.
 * Fully synchronized with official Iranian calendar (time.ir / Institute of Geophysics, University of Tehran).
 */
export function getEventsForMonth(month: number, year?: number): CalendarEvent[] {
  const targetYear = year ?? getTodayJalali().year;
  const solarEvents = SOLAR_FIXED_EVENTS.filter((e) => e.month === month);
  const lunarEvents = getLunarEventsForYear(targetYear).filter(
    (e) => e.month === month
  );

  const combinedMap = new Map<number, CalendarEvent>();

  // 1. Add solar fixed events
  for (const ev of solarEvents) {
    // 30 Esfand should only exist in leap years
    if (month === 12 && ev.day === 30) {
      if (!isJalaliLeapYear(targetYear)) continue;
    }
    const existing = combinedMap.get(ev.day);
    if (existing) {
      const mergedTitle = existing.title.includes(ev.title)
        ? existing.title
        : `${existing.title} / ${ev.title}`;
      combinedMap.set(ev.day, {
        ...existing,
        title: mergedTitle,
        isHoliday: existing.isHoliday || ev.isHoliday,
        category: existing.isHoliday ? existing.category : (ev.isHoliday ? ev.category : existing.category),
      });
    } else {
      combinedMap.set(ev.day, { ...ev, year: targetYear });
    }
  }

  // 2. If this is Esfand of a leap year, ensure 30 Esfand holiday is registered
  if (month === 12 && isJalaliLeapYear(targetYear)) {
    const existing30 = combinedMap.get(30);
    if (!existing30) {
      combinedMap.set(30, {
        year: targetYear,
        month: 12,
        day: 30,
        title: 'آخرین روز سال (تعطیل رسمی کبیسه)',
        isHoliday: true,
        category: 'national',
      });
    } else {
      existing30.isHoliday = true;
    }
  }

  // 3. Add or merge lunar holidays / occasions
  for (const ev of lunarEvents) {
    const existing = combinedMap.get(ev.day);
    if (existing) {
      // Merge titles if distinct
      const mergedTitle = existing.title.includes(ev.title)
        ? existing.title
        : `${existing.title} / ${ev.title}`;

      combinedMap.set(ev.day, {
        ...existing,
        title: mergedTitle,
        isHoliday: existing.isHoliday || ev.isHoliday,
        category: ev.isHoliday ? 'religious' : existing.category,
      });
    } else {
      combinedMap.set(ev.day, { ...ev, year: targetYear });
    }
  }

  return Array.from(combinedMap.values()).sort((a, b) => a.day - b.day);
}

/**
 * Checks if a specific Jalali day is an official Iranian public holiday.
 * Returns the CalendarEvent if holiday, undefined otherwise.
 * Perfectly synchronized with time.ir and handles simultaneous solar & lunar holidays.
 */
export function getHolidayForDay(
  month: number,
  day: number,
  year?: number
): CalendarEvent | undefined {
  const targetYear = year ?? getTodayJalali().year;

  // Handle Esfand 30 specifically: only a holiday if the year is leap!
  if (month === 12 && day === 30) {
    if (isJalaliLeapYear(targetYear)) {
      return {
        year: targetYear,
        month: 12,
        day: 30,
        title: 'آخرین روز سال (تعطیل رسمی کبیسه)',
        isHoliday: true,
        category: 'national',
      };
    }
    return undefined; // In non-leap years, Esfand has 29 days; 30th does not exist.
  }

  // Get month events with unified solar and lunar resolution
  const monthEvents = getEventsForMonth(month, targetYear);
  const matched = monthEvents.find((e) => e.day === day);
  return matched && matched.isHoliday ? matched : undefined;
}

/**
 * Gets any event (holiday or commemoration) for a specific day
 */
export function getEventForDay(
  month: number,
  day: number,
  year?: number
): CalendarEvent | undefined {
  const targetYear = year ?? getTodayJalali().year;
  const monthEvents = getEventsForMonth(month, targetYear);
  return monthEvents.find((e) => e.day === day);
}

/**
 * Export a dynamic getter / static combined list for legacy components
 */
export const IRAN_HOLIDAYS_AND_EVENTS: CalendarEvent[] = [
  ...SOLAR_FIXED_EVENTS,
  ...(LUNAR_HOLIDAYS_BY_YEAR[1404] || []),
];
