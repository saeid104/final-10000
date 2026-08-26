import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/shift.dart';

/// Offline local storage service for Shifts and Settings
class StorageService {
  static const String _shiftsKey = 'shiftyar_shifts_data';
  static const String _darkModeKey = 'shiftyar_dark_mode';
  static const String _firstDayOfWeekKey = 'shiftyar_first_day_of_week';

  /// Saves the list of shifts to persistent local storage
  static Future<bool> saveShifts(List<Shift> shifts) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final listJson = shifts.map((s) => s.toJson()).toList();
      return await prefs.setString(_shiftsKey, jsonEncode(listJson));
    } catch (e) {
      return false;
    }
  }

  /// Loads all stored shifts from persistent local storage
  static Future<List<Shift>> loadShifts() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final dataStr = prefs.getString(_shiftsKey);
      if (dataStr == null || dataStr.isEmpty) {
        return [];
      }
      final decoded = jsonDecode(dataStr) as List<dynamic>;
      return decoded.map((item) => Shift.fromJson(item as Map<String, dynamic>)).toList();
    } catch (e) {
      return [];
    }
  }

  /// Clears all stored shifts from local database
  static Future<bool> clearAllShifts() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      return await prefs.remove(_shiftsKey);
    } catch (e) {
      return false;
    }
  }

  /// Saves dark mode preference
  static Future<bool> saveDarkMode(bool isDark) async {
    final prefs = await SharedPreferences.getInstance();
    return await prefs.setBool(_darkModeKey, isDark);
  }

  /// Loads dark mode preference
  static Future<bool> loadDarkMode() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_darkModeKey) ?? false;
  }

  /// Saves first day of week (0 = Shanbeh, 1 = Yekshanbeh, etc.)
  static Future<bool> saveFirstDayOfWeek(int dayIndex) async {
    final prefs = await SharedPreferences.getInstance();
    return await prefs.setInt(_firstDayOfWeekKey, dayIndex);
  }

  /// Loads first day of week
  static Future<int> loadFirstDayOfWeek() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getInt(_firstDayOfWeekKey) ?? 0; // Default: Shanbeh
  }
}
