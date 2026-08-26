/// Helper class for Solar Hijri (Jalali / Shamsi) date calculations and conversions.
class JalaliDateHelper {
  static const List<String> monthNamesFa = [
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

  static const List<String> weekDayNamesFa = [
    'شنبه',
    'یکشنبه',
    'دوشنبه',
    'سه‌شنبه',
    'چهارشنبه',
    'پنج‌شنبه',
    'جمعه',
  ];

  static const List<String> weekDayShortNamesFa = [
    'ش',
    'ی',
    'د',
    'س',
    'چ',
    'پ',
    'ج',
  ];

  /// Converts Gregorian DateTime to Solar Hijri [year, month, day]
  static JalaliDate gregorianToJalali(DateTime date) {
    return JalaliDate.fromGregorian(date.year, date.month, date.day);
  }

  /// Converts Solar Hijri (year, month, day) to Gregorian DateTime
  static DateTime jalaliToGregorian(int year, int month, int day, [int hour = 0, int minute = 0]) {
    return JalaliDate(year, month, day).toGregorian(hour, minute);
  }

  /// Returns Persian representation of a number digits (e.g. 123 -> ۱۲۳)
  static String toPersianDigits(dynamic input) {
    if (input == null) return '';
    const english = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    String result = input.toString();
    for (int i = 0; i < english.length; i++) {
      result = result.replaceAll(english[i], persian[i]);
    }
    return result;
  }

  /// Formats a Solar Hijri date into standard format (e.g., ۱۴۰۴/۰۶/۰۳)
  static String formatJalaliDate(JalaliDate jDate, {bool persianDigits = true}) {
    final y = jDate.year.toString().padLeft(4, '0');
    final m = jDate.month.toString().padLeft(2, '0');
    final d = jDate.day.toString().padLeft(2, '0');
    final str = '$y/$m/$d';
    return persianDigits ? toPersianDigits(str) : str;
  }

  /// Formats a Solar Hijri date into human readable Persian text (e.g., دوشنبه ۳ شهریور ۱۴۰۴)
  static String formatJalaliReadable(JalaliDate jDate) {
    final weekDayName = jDate.weekdayName;
    final monthName = monthNamesFa[jDate.month - 1];
    final dayStr = toPersianDigits(jDate.day);
    final yearStr = toPersianDigits(jDate.year);
    return '$weekDayName $dayStr $monthName $yearStr';
  }

  /// Returns today in Solar Hijri
  static JalaliDate today() {
    return gregorianToJalali(DateTime.now());
  }

  /// Calculates number of days in a Jalali month
  static int getDaysInJalaliMonth(int year, int month) {
    if (month <= 6) return 31;
    if (month <= 11) return 30;
    // Esfand leap year check
    return isJalaliLeapYear(year) ? 30 : 29;
  }

  /// Check if a Jalali year is leap year
  static bool isJalaliLeapYear(int year) {
    final r = (year - ((year > 0) ? 474 : 473)) % 2820;
    return (((r + 38) * 682) % 2816) < 682;
  }
}

/// Represents a Solar Hijri Date with year, month, day
class JalaliDate {
  final int year;
  final int month;
  final int day;

  const JalaliDate(this.year, this.month, this.day);

  /// 0: Shanbeh (Saturday), 1: Yekshanbeh (Sunday), ..., 6: Jomeh (Friday)
  int get weekdayIndex {
    final greg = toGregorian();
    // DateTime.weekday: Monday=1, ..., Saturday=6, Sunday=7
    // We map Saturday to 0, Sunday to 1, ..., Friday to 6
    final w = greg.weekday;
    if (w == DateTime.saturday) return 0;
    if (w == DateTime.sunday) return 1;
    return w + 1;
  }

  String get weekdayName => JalaliDateHelper.weekDayNamesFa[weekdayIndex];
  String get weekdayShortName => JalaliDateHelper.weekDayShortNamesFa[weekdayIndex];
  String get monthName => JalaliDateHelper.monthNamesFa[month - 1];

  /// Standard conversion from Gregorian
  factory JalaliDate.fromGregorian(int gY, int gM, int gD) {
    final gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    final isLeap = (gY % 4 == 0 && gY % 100 != 0) || (gY % 400 == 0);
    if (isLeap) gDaysInMonth[1] = 29;

    int gy = gY - 1600;
    int gm = gM - 1;
    int gd = gD - 1;

    int gDayNo = 365 * gy + ((gy + 3) ~/ 4) - ((gy + 99) ~/ 100) + ((gy + 399) ~/ 400);
    for (int i = 0; i < gm; ++i) {
      gDayNo += gDaysInMonth[i];
    }
    gDayNo += gd;

    int jDayNo = gDayNo - 79;
    int jNp = jDayNo ~/ 12053;
    jDayNo %= 12053;

    int jy = 979 + 33 * jNp + 4 * (jDayNo ~/ 1461);
    jDayNo %= 1461;

    if (jDayNo >= 366) {
      jy += (jDayNo - 1) ~/ 365;
      jDayNo = (jDayNo - 1) % 365;
    }

    int jm;
    int jd;
    if (jDayNo < 186) {
      jm = 1 + (jDayNo ~/ 31);
      jd = 1 + (jDayNo % 31);
    } else {
      jm = 7 + ((jDayNo - 186) ~/ 30);
      jd = 1 + ((jDayNo - 186) % 30);
    }

    return JalaliDate(jy, jm, jd);
  }

  /// Converts back to Gregorian
  DateTime toGregorian([int hour = 0, int minute = 0]) {
    int jy = year - 979;
    int jm = month - 1;
    int jd = day - 1;

    int jDayNo = 365 * jy + (jy ~/ 33) * 8 + (((jy % 33) + 3) ~/ 4);
    for (int i = 0; i < jm; ++i) {
      jDayNo += (i < 6) ? 31 : 30;
    }
    jDayNo += jd;

    int gDayNo = jDayNo + 79;
    int gy = 1600 + 400 * (gDayNo ~/ 146097);
    gDayNo %= 146097;

    bool leap = true;
    if (gDayNo >= 36525) {
      gDayNo--;
      gy += 100 * (gDayNo ~/ 36524);
      gDayNo %= 36524;

      if (gDayNo >= 365) {
        gDayNo++;
      } else {
        leap = false;
      }
    }

    gy += 4 * (gDayNo ~/ 1461);
    gDayNo %= 1461;

    if (gDayNo >= 366) {
      leap = false;
      gDayNo--;
      gy += gDayNo ~/ 365;
      gDayNo %= 365;
    }

    final gDaysInMonth = [31, (leap ? 29 : 28), 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    int gm = 0;
    while (gm < 12 && gDayNo >= gDaysInMonth[gm]) {
      gDayNo -= gDaysInMonth[gm];
      gm++;
    }
    int gd = gDayNo + 1;

    return DateTime(gy, gm + 1, gd, hour, minute);
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is JalaliDate &&
          runtimeType == other.runtimeType &&
          year == other.year &&
          month == other.month &&
          day == other.day;

  @override
  int get hashCode => year.hashCode ^ month.hashCode ^ day.hashCode;

  @override
  String toString() => '$year/${month.toString().padLeft(2, '0')}/${day.toString().padLeft(2, '0')}';
}
