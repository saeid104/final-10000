import 'package:flutter/material.dart';

/// Shift types supported in Shiftyar
enum ShiftType {
  morning,
  evening,
  night,
  shift24h,
  off,
  custom;

  String get labelFa {
    switch (this) {
      case ShiftType.morning:
        return 'صبح';
      case ShiftType.evening:
        return 'عصر';
      case ShiftType.night:
        return 'شب';
      case ShiftType.shift24h:
        return '۲۴ ساعته';
      case ShiftType.off:
        return 'استراحت';
      case ShiftType.custom:
        return 'سفارشی';
    }
  }

  IconData get icon {
    switch (this) {
      case ShiftType.morning:
        return Icons.wb_sunny_rounded;
      case ShiftType.evening:
        return Icons.wb_twilight_rounded;
      case ShiftType.night:
        return Icons.nightlight_round;
      case ShiftType.shift24h:
        return Icons.access_time_filled_rounded;
      case ShiftType.off:
        return Icons.hotel_rounded;
      case ShiftType.custom:
        return Icons.tune_rounded;
    }
  }

  Color get color {
    switch (this) {
      case ShiftType.morning:
        return const Color(0xFF10B981); // Emerald Green
      case ShiftType.evening:
        return const Color(0xFFF59E0B); // Amber Orange
      case ShiftType.night:
        return const Color(0xFF4F46E5); // Indigo Blue
      case ShiftType.shift24h:
        return const Color(0xFF8B5CF6); // Violet Purple
      case ShiftType.off:
        return const Color(0xFF06B6D4); // Cyan Blue
      case ShiftType.custom:
        return const Color(0xFF0D9488); // Teal
    }
  }

  static ShiftType fromString(String? val) {
    if (val == null) return ShiftType.morning;
    final normalized = val.toLowerCase().replaceAll('-', '').replaceAll('_', '');
    if (normalized == '24h' || normalized == 'shift24h') return ShiftType.shift24h;
    if (normalized == 'off' || normalized == 'rest') return ShiftType.off;
    return ShiftType.values.firstWhere(
      (e) => e.name.toLowerCase() == val.toLowerCase(),
      orElse: () => ShiftType.morning,
    );
  }
}
