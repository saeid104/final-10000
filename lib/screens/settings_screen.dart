import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/settings_provider.dart';
import '../providers/shift_provider.dart';
import '../services/jalali_date_helper.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  void _showClearAllConfirmation(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('پاکسازی همه اطلاعات'),
        content: const Text(
          'آیا از حذف تمام شیفت‌های ثبت‌شده مطمئن هستید؟ این عملیات غیرقابل بازگشت است.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('انصراف'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
            ),
            onPressed: () async {
              Navigator.of(ctx).pop();
              final shiftProvider = Provider.of<ShiftProvider>(context, listen: false);
              await shiftProvider.clearAllShifts();
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('همه اطلاعات شیفت‌ها با موفقیت حذف شدند.'),
                    backgroundColor: Color(0xFF16A34A),
                  ),
                );
              }
            },
            child: const Text('حذف همه'),
          ),
        ],
      ),
    );
  }

  void _showLoadSampleConfirmation(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('بارگذاری داده‌های نمونه'),
        content: const Text(
          'چند شیفت نمونه برای بررسی عملکرد برنامه اضافه خواهد شد. آیا ادامه می‌دهید؟',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('انصراف'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.of(ctx).pop();
              final shiftProvider = Provider.of<ShiftProvider>(context, listen: false);
              await shiftProvider.loadSampleData();
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('داده‌های نمونه با موفقیت بارگذاری شدند.'),
                    backgroundColor: Color(0xFF16A34A),
                  ),
                );
              }
            },
            child: const Text('بارگذاری'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final settings = Provider.of<SettingsProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('تنظیمات'),
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        children: [
          // Section: Appearance
          _buildSectionHeader(context, 'ظاهر و تم'),
          Container(
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF1E293B) : Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
              ),
            ),
            child: SwitchListTile(
              secondary: Icon(
                settings.isDarkMode ? Icons.dark_mode_rounded : Icons.light_mode_rounded,
                color: theme.colorScheme.primary,
              ),
              title: const Text('حالت تاریک (Dark Mode)'),
              subtitle: const Text('تغییر رنگ‌بندی پوسته به حالت شب'),
              value: settings.isDarkMode,
              onChanged: (val) => settings.toggleDarkMode(val),
            ),
          ),

          const SizedBox(height: 20),

          // Section: Calendar Settings
          _buildSectionHeader(context, 'تنظیمات تقویم و هفته'),
          Container(
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF1E293B) : Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
              ),
            ),
            child: ListTile(
              leading: Icon(Icons.date_range_rounded, color: theme.colorScheme.primary),
              title: const Text('اولین روز هفته'),
              subtitle: Text(settings.firstDayOfWeek == 0 ? 'شنبه' : 'یکشنبه'),
              trailing: DropdownButton<int>(
                value: settings.firstDayOfWeek,
                underline: const SizedBox(),
                items: const [
                  DropdownMenuItem(value: 0, child: Text('شنبه')),
                  DropdownMenuItem(value: 1, child: Text('یکشنبه')),
                ],
                onChanged: (val) {
                  if (val != null) settings.setFirstDayOfWeek(val);
                },
              ),
            ),
          ),

          const SizedBox(height: 20),

          // Section: Data Management
          _buildSectionHeader(context, 'مدیریت داده‌ها'),
          Container(
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF1E293B) : Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
              ),
            ),
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.dataset_rounded, color: Color(0xFF0284C7)),
                  title: const Text('بارگذاری شیفت‌های نمونه'),
                  subtitle: const Text('ایجاد چند شیفت فرضی جهت آزمایش بخش‌های مختلف'),
                  trailing: const Icon(Icons.chevron_left_rounded),
                  onTap: () => _showLoadSampleConfirmation(context),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.delete_forever_rounded, color: Color(0xFFDC2626)),
                  title: const Text(
                    'حذف تمام شیفت‌ها',
                    style: TextStyle(color: Color(0xFFDC2626), fontWeight: FontWeight.bold),
                  ),
                  subtitle: const Text('پاکسازی کامل دیتابیس محلی برنامه'),
                  trailing: const Icon(Icons.chevron_left_rounded),
                  onTap: () => _showClearAllConfirmation(context),
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // Section: About App
          _buildSectionHeader(context, 'درباره شیفتیار'),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF1E293B) : Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E3A8A).withOpacity(0.12),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.schedule_rounded, color: Color(0xFF1E3A8A), size: 28),
                    ),
                    const SizedBox(width: 12),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'شیفتیار',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                        ),
                        Text(
                          'نسخه ${JalaliDateHelper.toPersianDigits(settings.appVersion)}',
                          style: TextStyle(
                            color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                const Text(
                  'نرم‌افزار هوشمند «شیفتیار»، دستیار تخصصی نوبت‌کاران صنایع نفت، گاز، پتروشیمی، فولاد و کادر درمان جهت برنامه‌ریزی تقویم، مدیریت جابجایی شیفت و مرخصی‌ها است.',
                  style: TextStyle(fontSize: 13, height: 1.6),
                ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF0F172A) : const Color(0xFFF0F9FF),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: isDark ? const Color(0xFF1E293B) : const Color(0xFFBAE6FD),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'ارتباط با توسعه‌دهنده جهت پیشنهادات و انتقادات:',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 4),
                      SelectableText(
                        'saeid.eskandary@gmail.com',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: theme.colorScheme.primary,
                          fontFamily: 'monospace',
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 30),
        ],
      ),
    );
  }

  Widget _buildSectionHeader(BuildContext context, String title) {
    return Padding(
      padding: const EdgeInsets.only(right: 4, bottom: 8),
      child: Text(
        title,
        style: Theme.of(context).textTheme.labelLarge?.copyWith(
              fontWeight: FontWeight.bold,
              color: Theme.of(context).colorScheme.primary,
            ),
      ),
    );
  }
}
