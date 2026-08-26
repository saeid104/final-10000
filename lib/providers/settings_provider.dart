import 'package:flutter/material.dart';
import '../services/storage_service.dart';

/// Settings and preferences state management
class SettingsProvider extends ChangeNotifier {
  bool _isDarkMode = false;
  int _firstDayOfWeek = 0; // 0 = Shanbeh (Saturday), 1 = Yekshanbeh (Sunday)
  final String _appVersion = '1.0.0';

  bool get isDarkMode => _isDarkMode;
  int get firstDayOfWeek => _firstDayOfWeek;
  String get appVersion => _appVersion;

  ThemeMode get themeMode => _isDarkMode ? ThemeMode.dark : ThemeMode.light;

  SettingsProvider() {
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    _isDarkMode = await StorageService.loadDarkMode();
    _firstDayOfWeek = await StorageService.loadFirstDayOfWeek();
    notifyListeners();
  }

  Future<void> toggleDarkMode(bool value) async {
    _isDarkMode = value;
    notifyListeners();
    await StorageService.saveDarkMode(value);
  }

  Future<void> setFirstDayOfWeek(int value) async {
    _firstDayOfWeek = value;
    notifyListeners();
    await StorageService.saveFirstDayOfWeek(value);
  }
}
