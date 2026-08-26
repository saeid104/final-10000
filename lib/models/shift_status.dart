import 'package:flutter/material.dart';

/// Shift status supported in Shiftyar
enum ShiftStatus {
  planned,
  completed,
  cancelled;

  String get labelFa {
    switch (this) {
      case ShiftStatus.planned:
        return 'برنامه‌ریزی‌شده';
      case ShiftStatus.completed:
        return 'انجام‌شده';
      case ShiftStatus.cancelled:
        return 'لغوشده';
    }
  }

  IconData get icon {
    switch (this) {
      case ShiftStatus.planned:
        return Icons.schedule_rounded;
      case ShiftStatus.completed:
        return Icons.check_circle_rounded;
      case ShiftStatus.cancelled:
        return Icons.cancel_rounded;
    }
  }

  Color get color {
    switch (this) {
      case ShiftStatus.planned:
        return const Color(0xFF0284C7); // Sky Blue
      case ShiftStatus.completed:
        return const Color(0xFF16A34A); // Green
      case ShiftStatus.cancelled:
        return const Color(0xFFDC2626); // Red
    }
  }

  static ShiftStatus fromString(String? val) {
    if (val == null) return ShiftStatus.planned;
    return ShiftStatus.values.firstWhere(
      (e) => e.name.toLowerCase() == val.toLowerCase(),
      orElse: () => ShiftStatus.planned,
    );
  }
}
