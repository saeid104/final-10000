import 'package:flutter_test/flutter_test.dart';
import 'package:shiftyar/services/jalali_date_helper.dart';

void main() {
  group('JalaliDateHelper Tests', () {
    test('Converts Gregorian to Jalali correctly', () {
      // 2025-03-21 is 1404-01-01 (Nowruz)
      final gDate = DateTime(2025, 3, 21);
      final jDate = JalaliDateHelper.gregorianToJalali(gDate);

      expect(jDate.year, 1404);
      expect(jDate.month, 1);
      expect(jDate.day, 1);
    });

    test('Converts Jalali to Gregorian and back consistently', () {
      final origJalali = JalaliDate(1404, 6, 3);
      final greg = origJalali.toGregorian();
      final roundTrip = JalaliDateHelper.gregorianToJalali(greg);

      expect(roundTrip.year, origJalali.year);
      expect(roundTrip.month, origJalali.month);
      expect(roundTrip.day, origJalali.day);
    });

    test('Persian digits conversion works', () {
      expect(JalaliDateHelper.toPersianDigits('1234567890'), '۱۲۳۴۵۶۷۸۹۰');
      expect(JalaliDateHelper.toPersianDigits('Shift 1404'), 'Shift ۱۴۰۴');
    });

    test('Calculates days in Jalali months', () {
      expect(JalaliDateHelper.getDaysInJalaliMonth(1404, 1), 31);
      expect(JalaliDateHelper.getDaysInJalaliMonth(1404, 7), 30);
    });
  });
}
