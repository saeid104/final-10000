import 'package:flutter/material.dart';
import 'package:uuid/uuid.dart';
import '../services/jalali_date_helper.dart';
import 'shift_status.dart';
import 'shift_type.dart';

/// Core Shift data model
class Shift {
  final String id;
  final String title;
  final DateTime date; // Gregorian date representing the shift day
  final int jalaliYear;
  final int jalaliMonth;
  final int jalaliDay;
  final String startTime; // "HH:mm" e.g. "08:00"
  final String endTime; // "HH:mm" e.g. "16:00"
  final ShiftType type;
  final String workplace;
  final String notes;
  final ShiftStatus status;
  final DateTime createdAt;
  final DateTime updatedAt;

  Shift({
    String? id,
    required this.title,
    required this.date,
    int? jalaliYear,
    int? jalaliMonth,
    int? jalaliDay,
    required this.startTime,
    required this.endTime,
    this.type = ShiftType.morning,
    this.workplace = '',
    this.notes = '',
    this.status = ShiftStatus.planned,
    DateTime? createdAt,
    DateTime? updatedAt,
  })  : id = id ?? const Uuid().v4(),
        jalaliYear = jalaliYear ?? JalaliDateHelper.gregorianToJalali(date).year,
        jalaliMonth = jalaliMonth ?? JalaliDateHelper.gregorianToJalali(date).month,
        jalaliDay = jalaliDay ?? JalaliDateHelper.gregorianToJalali(date).day,
        createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now();

  /// JalaliDate instance
  JalaliDate get jalaliDate => JalaliDate(jalaliYear, jalaliMonth, jalaliDay);

  /// Formatted Jalali date string e.g. "۱۴۰۴/۰۶/۰۳"
  String get formattedJalaliDate => JalaliDateHelper.formatJalaliDate(jalaliDate);

  /// Full readable date string e.g. "دوشنبه ۳ شهریور ۱۴۰۴"
  String get readableJalaliDate => JalaliDateHelper.formatJalaliReadable(jalaliDate);

  /// Formatted Persian time range e.g. "۰۸:۰۰ - ۱۶:۰۰"
  String get formattedTimeRange {
    final start = JalaliDateHelper.toPersianDigits(startTime);
    final end = JalaliDateHelper.toPersianDigits(endTime);
    return '$start تا $end';
  }

  /// Calculates shift duration in hours (handles overnight shifts)
  double get durationInHours {
    try {
      final startParts = startTime.split(':').map(int.parse).toList();
      final endParts = endTime.split(':').map(int.parse).toList();

      int startMinutes = startParts[0] * 60 + startParts[1];
      int endMinutes = endParts[0] * 60 + endParts[1];

      if (endMinutes <= startMinutes) {
        // Overnight shift (crosses midnight)
        endMinutes += 24 * 60;
      }
      return (endMinutes - startMinutes) / 60.0;
    } catch (_) {
      return 8.0;
    }
  }

  /// Checks if this shift is scheduled for today
  bool get isToday {
    final now = DateTime.now();
    return date.year == now.year && date.month == now.month && date.day == now.day;
  }

  /// Checks if this shift date is in the future
  bool get isUpcoming {
    final now = DateTime.now();
    final todayStart = DateTime(now.year, now.month, now.day);
    final shiftDay = DateTime(date.year, date.month, date.day);
    return shiftDay.isAfter(todayStart) || (shiftDay.isAtSameMomentAs(todayStart) && status == ShiftStatus.planned);
  }

  /// Converts model to Map / JSON
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'date': date.toIso8601String(),
      'jalaliYear': jalaliYear,
      'jalaliMonth': jalaliMonth,
      'jalaliDay': jalaliDay,
      'startTime': startTime,
      'endTime': endTime,
      'type': type.name,
      'workplace': workplace,
      'notes': notes,
      'status': status.name,
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
    };
  }

  /// Constructs model from JSON map
  factory Shift.fromJson(Map<String, dynamic> json) {
    final parsedDate = DateTime.parse(json['date'] as String);
    return Shift(
      id: json['id'] as String?,
      title: json['title'] as String,
      date: parsedDate,
      jalaliYear: json['jalaliYear'] as int?,
      jalaliMonth: json['jalaliMonth'] as int?,
      jalaliDay: json['jalaliDay'] as int?,
      startTime: json['startTime'] as String,
      endTime: json['endTime'] as String,
      type: ShiftType.fromString(json['type'] as String?),
      workplace: (json['workplace'] as String?) ?? '',
      notes: (json['notes'] as String?) ?? '',
      status: ShiftStatus.fromString(json['status'] as String?),
      createdAt: json['createdAt'] != null ? DateTime.parse(json['createdAt'] as String) : null,
      updatedAt: json['updatedAt'] != null ? DateTime.parse(json['updatedAt'] as String) : null,
    );
  }

  /// Clone with modifications
  Shift copyWith({
    String? id,
    String? title,
    DateTime? date,
    int? jalaliYear,
    int? jalaliMonth,
    int? jalaliDay,
    String? startTime,
    String? endTime,
    ShiftType? type,
    String? workplace,
    String? notes,
    ShiftStatus? status,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return Shift(
      id: id ?? this.id,
      title: title ?? this.title,
      date: date ?? this.date,
      jalaliYear: jalaliYear ?? this.jalaliYear,
      jalaliMonth: jalaliMonth ?? this.jalaliMonth,
      jalaliDay: jalaliDay ?? this.jalaliDay,
      startTime: startTime ?? this.startTime,
      endTime: endTime ?? this.endTime,
      type: type ?? this.type,
      workplace: workplace ?? this.workplace,
      notes: notes ?? this.notes,
      status: status ?? this.status,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? DateTime.now(),
    );
  }
}
