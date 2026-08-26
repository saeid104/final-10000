import 'package:flutter/foundation.dart';
import '../models/shift.dart';
import '../models/shift_status.dart';
import '../models/shift_type.dart';
import '../services/jalali_date_helper.dart';
import '../services/storage_service.dart';

/// Shift state management provider
class ShiftProvider extends ChangeNotifier {
  List<Shift> _shifts = [];
  bool _isLoading = true;

  List<Shift> get shifts => _shifts;
  bool get isLoading => _isLoading;

  ShiftProvider() {
    _init();
  }

  Future<void> _init() async {
    _isLoading = true;
    notifyListeners();

    _shifts = await StorageService.loadShifts();
    
    // Sort initially by date & time
    _sortShifts();
    _isLoading = false;
    notifyListeners();
  }

  void _sortShifts() {
    _shifts.sort((a, b) {
      final dateComp = a.date.compareTo(b.date);
      if (dateComp != 0) return dateComp;
      return a.startTime.compareTo(b.startTime);
    });
  }

  /// Add a new shift
  Future<bool> addShift(Shift shift) async {
    _shifts.add(shift);
    _sortShifts();
    notifyListeners();
    return await StorageService.saveShifts(_shifts);
  }

  /// Update an existing shift
  Future<bool> updateShift(Shift shift) async {
    final index = _shifts.indexWhere((s) => s.id == shift.id);
    if (index != -1) {
      _shifts[index] = shift;
      _sortShifts();
      notifyListeners();
      return await StorageService.saveShifts(_shifts);
    }
    return false;
  }

  /// Delete shift by ID
  Future<bool> deleteShift(String id) async {
    _shifts.removeWhere((s) => s.id == id);
    notifyListeners();
    return await StorageService.saveShifts(_shifts);
  }

  /// Clear all shifts
  Future<bool> clearAllShifts() async {
    _shifts.clear();
    notifyListeners();
    return await StorageService.clearAllShifts();
  }

  /// Get shift by ID
  Shift? getShiftById(String id) {
    try {
      return _shifts.firstWhere((s) => s.id == id);
    } catch (_) {
      return null;
    }
  }

  /// Shifts scheduled for today
  List<Shift> get todayShifts {
    final now = DateTime.now();
    return _shifts.where((s) {
      return s.date.year == now.year && s.date.month == now.month && s.date.day == now.day;
    }).toList();
  }

  /// Shifts scheduled for this current week
  List<Shift> get thisWeekShifts {
    final now = DateTime.now();
    // In Persian calendar, week starts from Saturday
    final todayJalali = JalaliDateHelper.gregorianToJalali(now);
    final dayOfWeek = todayJalali.weekdayIndex; // 0=Sat, 6=Fri

    final startOfWeek = now.subtract(Duration(days: dayOfWeek));
    final startDay = DateTime(startOfWeek.year, startOfWeek.month, startOfWeek.day);
    final endDay = startDay.add(const Duration(days: 7));

    return _shifts.where((s) {
      final sDate = DateTime(s.date.year, s.date.month, s.date.day);
      return !sDate.isBefore(startDay) && sDate.isBefore(endDay);
    }).toList();
  }

  /// Next nearest upcoming shift
  Shift? get nextUpcomingShift {
    final now = DateTime.now();
    final todayStart = DateTime(now.year, now.month, now.day);
    final currentTimeStr = "${now.hour.toString().padLeft(2, '0')}:${now.minute.toString().padLeft(2, '0')}";

    for (final shift in _shifts) {
      final sDate = DateTime(shift.date.year, shift.date.month, shift.date.day);
      if (sDate.isAfter(todayStart)) {
        return shift;
      } else if (sDate.isAtSameMomentAs(todayStart)) {
        if (shift.endTime.compareTo(currentTimeStr) >= 0 && shift.status != ShiftStatus.cancelled) {
          return shift;
        }
      }
    }
    return null;
  }

  /// Get shifts for a specific Jalali Date
  List<Shift> getShiftsForJalaliDate(JalaliDate jDate) {
    return _shifts.where((s) {
      return s.jalaliYear == jDate.year && s.jalaliMonth == jDate.month && s.jalaliDay == jDate.day;
    }).toList();
  }

  /// Filter shifts
  List<Shift> filterShifts({
    String query = '',
    ShiftType? type,
    ShiftStatus? status,
  }) {
    return _shifts.where((s) {
      final matchesQuery = query.isEmpty ||
          s.title.contains(query) ||
          s.workplace.contains(query) ||
          s.notes.contains(query) ||
          s.formattedJalaliDate.contains(query);

      final matchesType = type == null || s.type == type;
      final matchesStatus = status == null || s.status == status;

      return matchesQuery && matchesType && matchesStatus;
    }).toList();
  }

  /// Seeds sample data for testing
  Future<void> loadSampleData() async {
    final now = DateTime.now();
    final jToday = JalaliDateHelper.gregorianToJalali(now);

    final samples = [
      Shift(
        title: 'شیفت بخش اورژانس',
        date: now,
        startTime: '08:00',
        endTime: '16:00',
        type: ShiftType.morning,
        workplace: 'بیمارستان امام خمینی',
        notes: 'تحویل گزارش بخش و پرونده بیماران',
        status: ShiftStatus.planned,
      ),
      Shift(
        title: 'نگهبانی و مانیتورینگ شبکه',
        date: now.add(const Duration(days: 1)),
        startTime: '16:00',
        endTime: '23:30',
        type: ShiftType.evening,
        workplace: 'مرکز داده اصلی',
        notes: 'بررسی لاگ‌های امنیتی سرورها',
        status: ShiftStatus.planned,
      ),
      Shift(
        title: 'شیفت شب کنترل کیفیت',
        date: now.add(const Duration(days: 3)),
        startTime: '23:00',
        endTime: '07:00',
        type: ShiftType.night,
        workplace: 'خط تولید کارخانه',
        notes: 'نظارت بر خط بسته‌بندی شبانه',
        status: ShiftStatus.planned,
      ),
      Shift(
        title: 'پشتیبانی آنلاین مشتریان',
        date: now.subtract(const Duration(days: 2)),
        startTime: '09:00',
        endTime: '17:00',
        type: ShiftType.custom,
        workplace: 'دفتر مرکزی شرکت',
        notes: 'پاسخگویی به تیکت‌های پشتیبانی با موفقیت انجام شد',
        status: ShiftStatus.completed,
      ),
    ];

    _shifts = samples;
    _sortShifts();
    notifyListeners();
    await StorageService.saveShifts(_shifts);
  }
}
