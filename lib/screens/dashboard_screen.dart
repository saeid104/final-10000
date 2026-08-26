import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/shift.dart';
import '../providers/shift_provider.dart';
import '../services/jalali_date_helper.dart';
import '../widgets/shift_card.dart';
import '../widgets/stat_badge.dart';
import 'shift_form_screen.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final shiftProvider = Provider.of<ShiftProvider>(context);

    final todayJalali = JalaliDateHelper.today();
    final todayShifts = shiftProvider.todayShifts;
    final thisWeekShifts = shiftProvider.thisWeekShifts;
    final nextUpcoming = shiftProvider.nextUpcomingShift;
    final totalShifts = shiftProvider.shifts.length;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'شیفتیار',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_circle_outline_rounded),
            tooltip: 'افزودن شیفت جدید',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const ShiftFormScreen()),
              );
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          // Triggers provider rebuild
        },
        child: ListView(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          children: [
            // Welcome Header Card
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF1E3A8A), Color(0xFF0284C7)],
                  begin: Alignment.topRight,
                  end: Alignment.bottomLeft,
                ),
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF1E3A8A).withOpacity(0.3),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'امروز',
                            style: TextStyle(
                              color: Colors.white70,
                              fontSize: 14,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            JalaliDateHelper.formatJalaliReadable(todayJalali),
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.18),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.calendar_month_rounded,
                          color: Colors.white,
                          size: 26,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Text(
                    todayShifts.isNotEmpty
                      ? 'شما امروز ${JalaliDateHelper.toPersianDigits(todayShifts.length)} شیفت کاری دارید.'
                      : 'برای امروز هیچ شیفتی برنامه‌ریزی نشده است.',
                    style: const TextStyle(color: Colors.white, fontSize: 13),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // Quick Stats Grid
            Row(
              children: [
                Expanded(
                  child: StatBadge(
                    title: 'شیفت‌های این هفته',
                    value: thisWeekShifts.length.toString(),
                    icon: Icons.date_range_rounded,
                    color: const Color(0xFF0284C7),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: StatBadge(
                    title: 'کل شیفت‌های ثبت‌شده',
                    value: totalShifts.toString(),
                    icon: Icons.view_agenda_rounded,
                    color: const Color(0xFF10B981),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 24),

            // Section: Today's Shift
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'شیفت امروز',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                if (todayShifts.isNotEmpty)
                  Text(
                    '${JalaliDateHelper.toPersianDigits(todayShifts.length)} مورد',
                    style: TextStyle(
                      color: theme.colorScheme.primary,
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 10),

            if (todayShifts.isNotEmpty)
              ...todayShifts.map((shift) => ShiftCard(
                    shift: shift,
                    onEdit: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => ShiftFormScreen(shiftToEdit: shift),
                        ),
                      );
                    },
                    onDelete: () => shiftProvider.deleteShift(shift.id),
                  ))
            else
              _buildEmptyState(
                context,
                icon: Icons.beach_access_rounded,
                title: 'امروز شیفتی ندارید',
                subtitle: 'از استراحت و اوقات فراغت خود لذت ببرید یا شیفت جدید اضافه کنید.',
              ),

            const SizedBox(height: 24),

            // Section: Next Upcoming Shift
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'نزدیک‌ترین شیفت آینده',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),

            if (nextUpcoming != null)
              ShiftCard(
                shift: nextUpcoming,
                onEdit: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => ShiftFormScreen(shiftToEdit: nextUpcoming),
                    ),
                  );
                },
                onDelete: () => shiftProvider.deleteShift(nextUpcoming.id),
              )
            else
              _buildEmptyState(
                context,
                icon: Icons.event_available_rounded,
                title: 'هیچ شیفت آینده‌ای یافت نشد',
                subtitle: 'برای برنامه‌ریزی روزهای کاری آینده، روی دکمه افزودن شیفت بزنید.',
              ),

            const SizedBox(height: 40),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const ShiftFormScreen()),
          );
        },
        icon: const Icon(Icons.add_rounded),
        label: const Text('افزودن شیفت'),
      ),
    );
  }

  Widget _buildEmptyState(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String subtitle,
  }) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1E293B).withOpacity(0.5) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
        ),
      ),
      child: Column(
        children: [
          Icon(
            icon,
            size: 40,
            color: isDark ? const Color(0xFF64748B) : const Color(0xFF94A3B8),
          ),
          const SizedBox(height: 10),
          Text(
            title,
            style: theme.textTheme.bodyMedium?.copyWith(
              fontWeight: FontWeight.bold,
              color: isDark ? const Color(0xFFCBD5E1) : const Color(0xFF334155),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: theme.textTheme.bodySmall?.copyWith(
              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
            ),
          ),
        ],
      ),
    );
  }
}
