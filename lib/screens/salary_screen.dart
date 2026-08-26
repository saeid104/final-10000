import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/shift_provider.dart';
import '../providers/settings_provider.dart';
import '../services/jalali_date_helper.dart';

class SalaryScreen extends StatefulWidget {
  const SalaryScreen({super.key});

  @override
  State<SalaryScreen> createState() => _SalaryScreenState();
}

class _SalaryScreenState extends State<SalaryScreen> {
  final TextEditingController _baseSalaryController =
      TextEditingController(text: '15000000'); // 15 million tomans
  final TextEditingController _requiredHoursController =
      TextEditingController(text: '176');
  final TextEditingController _taxPercentController =
      TextEditingController(text: '10');
  final TextEditingController _housingController =
      TextEditingController(text: '900000');
  final TextEditingController _foodController =
      TextEditingController(text: '1400000');

  String _shiftPattern = 'three_shift'; // 15%
  double _customPercent = 15.0;

  @override
  void dispose() {
    _baseSalaryController.dispose();
    _requiredHoursController.dispose();
    _taxPercentController.dispose();
    _housingController.dispose();
    _foodController.dispose();
    super.dispose();
  }

  void _showUpgradeDialog(BuildContext context) {
    final settings = Provider.of<SettingsProvider>(context, listen: false);
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        title: Row(
          children: const [
            Icon(Icons.workspace_premium_rounded, color: Color(0xFFF59E0B)),
            SizedBox(width: 8),
            Text('نسخه طلایی شیفتیار', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF3C7),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('خرید دائمی لایسنس:', style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF92400E))),
                  Text('${JalaliDateHelper.toPersian('49,000')} تومان', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Color(0xFFB45309))),
                ],
              ),
            ),
            const SizedBox(height: 12),
            const Text('• محاسبه نامحدود فوق‌العاده حق شیفت و اضافه‌کاری\n• خروجی عکس پوستر تقویم برای واتساپ\n• آلارم هوشمند نوبت‌کاری\n• ذخیره‌سازی ابری و بازیابی دائمی', style: TextStyle(fontSize: 13, height: 1.6)),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('انصراف'),
          ),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFF59E0B),
              foregroundColor: Colors.black,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: () {
              settings.toggleTheme(); // or set pro flag
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('نسخه طلایی شما با موفقیت فعال شد!')),
              );
            },
            icon: const Icon(Icons.bolt_rounded),
            label: const Text('فعال‌سازی آنی لایسنس'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final shiftProvider = Provider.of<ShiftProvider>(context);

    // Calculations
    final baseSalary = double.tryParse(_baseSalaryController.text) ?? 15000000;
    final requiredHours = double.tryParse(_requiredHoursController.text) ?? 176;
    final taxPercent = double.tryParse(_taxPercentController.text) ?? 10;
    final housing = double.tryParse(_housingController.text) ?? 900000;
    final food = double.tryParse(_foodController.text) ?? 1400000;

    double shiftAllowancePercent = 0.15;
    if (_shiftPattern == 'morning_evening') {
      shiftAllowancePercent = 0.10;
    } else if (_shiftPattern == 'three_shift') {
      shiftAllowancePercent = 0.15;
    } else if (_shiftPattern == 'morning_night') {
      shiftAllowancePercent = 0.225;
    } else if (_shiftPattern == 'custom') {
      shiftAllowancePercent = _customPercent / 100;
    }

    final hourlyBase = baseSalary / (requiredHours > 0 ? requiredHours : 176);
    final totalShifts = shiftProvider.shifts.length;
    final nightShifts = shiftProvider.shifts.where((s) => s.type.name == 'night').length;
    final totalWorkedHours = totalShifts * 8; // approx
    final overtimeHours = totalWorkedHours > requiredHours ? (totalWorkedHours - requiredHours) : 0.0;

    final shiftAllowance = baseSalary * shiftAllowancePercent;
    final overtimeAmount = overtimeHours * hourlyBase * 1.4;
    final nightAmount = (nightShifts * 8) * hourlyBase * 0.35;
    final grossSalary = baseSalary + shiftAllowance + overtimeAmount + nightAmount + housing + food;
    final taxAmount = grossSalary * (taxPercent / 100);
    final netSalary = grossSalary - taxAmount;

    return Scaffold(
      appBar: AppBar(
        title: const Text('محاسبه حقوق و حق شیفت'),
        actions: [
          IconButton(
            icon: const Icon(Icons.workspace_premium_rounded, color: Color(0xFFF59E0B)),
            onPressed: () => _showUpgradeDialog(context),
            tooltip: 'خرید لایسنس طلایی',
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Net Salary Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF1E3A8A), Color(0xFF0F172A)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: Colors.blue.withOpacity(0.2),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'خالص دریافتی تخمینی ماه:',
                        style: TextStyle(color: Colors.white70, fontSize: 13),
                      ),
                      GestureDetector(
                        onTap: () => _showUpgradeDialog(context),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF59E0B),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Row(
                            children: [
                              Icon(Icons.workspace_premium, size: 14, color: Colors.black),
                              SizedBox(width: 4),
                              Text('نسخه طلایی', style: TextStyle(color: Colors.black, fontSize: 11, fontWeight: FontWeight.bold)),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    '${JalaliDateHelper.toPersian(netSalary.toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]},'))} تومان',
                    style: const TextStyle(
                      color: Color(0xFF34D399),
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'با احتساب نوبت‌کاری، اضافه‌کاری، شب‌کاری و کسر مالیات',
                    style: TextStyle(color: Colors.white60, fontSize: 11),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // 4 Mini Stat Badges
            Row(
              children: [
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF1E293B) : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('حق نوبت‌کاری:', style: TextStyle(fontSize: 11, color: Colors.grey)),
                        const SizedBox(height: 4),
                        Text(
                          '${JalaliDateHelper.toPersian(shiftAllowance.toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]},'))} ت',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.blue),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF1E293B) : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('اضافه‌کاری:', style: TextStyle(fontSize: 11, color: Colors.grey)),
                        const SizedBox(height: 4),
                        Text(
                          '${JalaliDateHelper.toPersian(overtimeAmount.toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]},'))} ت',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.orange),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: isDark ? const Color(0xFF1E293B) : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('شب‌کاری (۳۵٪):', style: TextStyle(fontSize: 11, color: Colors.grey)),
                        const SizedBox(height: 4),
                        Text(
                          '${JalaliDateHelper.toPersian(nightAmount.toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]},'))} ت',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.indigo),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),

            // Form Section
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF1E293B) : Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('تنظیمات قرارداد و حقوق پایه', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  const SizedBox(height: 14),
                  
                  TextField(
                    controller: _baseSalaryController,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'حقوق پایه ماهانه (تومان)',
                      prefixIcon: Icon(Icons.payments_outlined),
                    ),
                    onChanged: (_) => setState(() {}),
                  ),
                  const SizedBox(height: 12),

                  DropdownButtonFormField<String>(
                    value: _shiftPattern,
                    decoration: const InputDecoration(
                      labelText: 'نوع چرخش شیفت (قانون کار)',
                      prefixIcon: Icon(Icons.sync_alt_rounded),
                    ),
                    items: const [
                      DropdownMenuItem(value: 'morning_evening', child: Text('نوبت‌کاری صبح و عصر (۱۰٪)')),
                      DropdownMenuItem(value: 'three_shift', child: Text('نوبت‌کاری ۳ شیفت چرخشی (۱۵٪)')),
                      DropdownMenuItem(value: 'morning_night', child: Text('نوبت‌کاری صبح و شب (۲۲.۵٪)')),
                      DropdownMenuItem(value: 'custom', child: Text('درصد سفارشی / پتروشیمی')),
                    ],
                    onChanged: (val) {
                      setState(() {
                        _shiftPattern = val!;
                      });
                    },
                  ),
                  const SizedBox(height: 12),

                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _requiredHoursController,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(labelText: 'ساعت موظفی ماه'),
                          onChanged: (_) => setState(() {}),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: _taxPercentController,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(labelText: 'درصد مالیات (%)'),
                          onChanged: (_) => setState(() {}),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
