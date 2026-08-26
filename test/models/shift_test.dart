import 'package:flutter_test/flutter_test.dart';
import 'package:shiftyar/models/shift.dart';
import 'package:shiftyar/models/shift_status.dart';
import 'package:shiftyar/models/shift_type.dart';

void main() {
  group('Shift Model Tests', () {
    test('Shift serialization and deserialization JSON works properly', () {
      final now = DateTime(2025, 8, 25, 8, 0);
      final shift = Shift(
        id: 'test-123',
        title: 'شیفت صبح بیمارستان',
        date: now,
        startTime: '08:00',
        endTime: '16:00',
        type: ShiftType.morning,
        workplace: 'بیمارستان امام',
        notes: 'یادداشت آزمایشی',
        status: ShiftStatus.planned,
      );

      final json = shift.toJson();
      expect(json['id'], 'test-123');
      expect(json['title'], 'شیفت صبح بیمارستان');
      expect(json['type'], 'morning');
      expect(json['status'], 'planned');

      final fromJson = Shift.fromJson(json);
      expect(fromJson.id, shift.id);
      expect(fromJson.title, shift.title);
      expect(fromJson.startTime, '08:00');
      expect(fromJson.endTime, '16:00');
      expect(fromJson.type, ShiftType.morning);
      expect(fromJson.status, ShiftStatus.planned);
    });

    test('Shift duration calculation handles regular and overnight shifts', () {
      final regular = Shift(
        title: 'Morning',
        date: DateTime.now(),
        startTime: '08:00',
        endTime: '16:30',
      );
      expect(regular.durationInHours, 8.5);

      final overnight = Shift(
        title: 'Night',
        date: DateTime.now(),
        startTime: '23:00',
        endTime: '07:00',
      );
      expect(overnight.durationInHours, 8.0);
    });

    test('Shift copyWith works correctly', () {
      final original = Shift(
        title: 'Title 1',
        date: DateTime(2025, 5, 10),
        startTime: '08:00',
        endTime: '16:00',
        status: ShiftStatus.planned,
      );

      final updated = original.copyWith(
        title: 'Title 2',
        status: ShiftStatus.completed,
      );

      expect(updated.id, original.id);
      expect(updated.title, 'Title 2');
      expect(updated.status, ShiftStatus.completed);
      expect(updated.startTime, '08:00');
    });
  });
}
