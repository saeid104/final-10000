import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/shift.dart';
import '../providers/shift_provider.dart';
import '../services/jalali_date_helper.dart';
import '../widgets/shift_card.dart';
import 'shift_form_screen.dart';

class CalendarScreen extends StatefulWidget {
  const CalendarScreen({super.key});

  @override
  State<CalendarScreen> createState() => _CalendarScreenState();
}

class _CalendarScreenState extends State<CalendarScreen> {
  late int _currentYear;
  late int _currentMonth;
  late JalaliDate _selectedDate;

  @override
  void initState() {
    super.initState();
    final today = JalaliDateHelper.today();
    _currentYear = today.year;
    _currentMonth = today.month;
    _selectedDate = today;
  }

  void _nextMonth() {
    setState(() {
      if (_currentMonth == 12) {
        _currentYear++;
        _currentMonth = 1;
      } else {
        _currentMonth++;
      }
    });
  }

  void _prevMonth() {
    setState(() {
      if (_currentMonth == 1) {
        _currentYear--;
        _currentMonth = 12;
      } else {
        _currentMonth--;
      }
    });
  }

  void _goToToday() {
    final today = JalaliDateHelper.today();
    setState(() {
      _currentYear = today.year;
      _currentMonth = today.month;
      _selectedDate = today;
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final shiftProvider = Provider.of<ShiftProvider>(context);

    final today = JalaliDateHelper.today();
    final daysInMonth = JalaliDateHelper.getDaysInJalaliMonth(_currentYear, _currentMonth);
    final firstDayJalali = JalaliDate(_currentYear, _currentMonth, 1);
    final firstDayWeekdayIndex = firstDayJalali.weekdayIndex; // 0 = Sat, ..., 6 = Fri

    final selectedDayShifts = shiftProvider.getShiftsForJalaliDate(_selectedDate);

    return Scaffold(
      appBar: AppBar(
        title: const Text('تقویم شمسی شیفت‌ها'),
        actions: [
          IconButton(
            icon: const Icon(Icons.today_rounded),
            tooltip: 'امروز',
            onPressed: _goToToday,
          ),
          IconButton(
            icon: const Icon(Icons.add_rounded),
            tooltip: 'افزودن شیفت برای این روز',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => ShiftFormScreen(
                    shiftToEdit: Shift(
                      title: 'شیفت کاری',
                      date: _selectedDate.toGregorian(),
                      startTime: '08:00',
                      endTime: '16:00',
                    ),
                  ),
                ),
              );
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // Month navigation bar
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF1E293B) : Colors.white,
              border: Border(
                bottom: BorderSide(
                  color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                ),
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                IconButton(
                  icon: const Icon(Icons.chevron_right_rounded),
                  tooltip: 'ماه بعد',
                  onPressed: _nextMonth,
                ),
                Text(
                  '${JalaliDateHelper.monthNamesFa[_currentMonth - 1]} ${JalaliDateHelper.toPersianDigits(_currentYear)}',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.chevron_left_rounded),
                  tooltip: 'ماه قبل',
                  onPressed: _prevMonth,
                ),
              ],
            ),
          ),

          // Weekdays header (Shanbeh to Jomeh)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 8),
            color: isDark ? const Color(0xFF0F172A) : const Color(0xFFF8FAFC),
            child: Row(
              children: JalaliDateHelper.weekDayShortNamesFa.map((name) {
                final isFriday = name == 'ج';
                return Expanded(
                  child: Center(
                    child: Text(
                      name,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.bold,
                        color: isFriday
                            ? const Color(0xFFEF4444)
                            : (isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B)),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),

          // Calendar Grid
          Container(
            color: isDark ? const Color(0xFF1E293B) : Colors.white,
            padding: const EdgeInsets.all(8),
            child: GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: 42, // 6 weeks * 7 days
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 7,
                childAspectRatio: 1.1,
              ),
              itemBuilder: (context, index) {
                final dayNumber = index - firstDayWeekdayIndex + 1;
                if (dayNumber < 1 || dayNumber > daysInMonth) {
                  return const SizedBox.shrink();
                }

                final thisDate = JalaliDate(_currentYear, _currentMonth, dayNumber);
                final isSelected = thisDate == _selectedDate;
                final isToday = thisDate == today;
                final isFriday = (index % 7) == 6;

                final dayShifts = shiftProvider.getShiftsForJalaliDate(thisDate);
                final hasShifts = dayShifts.isNotEmpty;

                return InkWell(
                  onTap: () {
                    setState(() {
                      _selectedDate = thisDate;
                    });
                  },
                  borderRadius: BorderRadius.circular(10),
                  child: Container(
                    margin: const EdgeInsets.all(2),
                    decoration: BoxDecoration(
                      color: isSelected
                          ? theme.colorScheme.primary
                          : (isToday
                              ? theme.colorScheme.primary.withOpacity(0.12)
                              : Colors.transparent),
                      borderRadius: BorderRadius.circular(10),
                      border: isToday && !isSelected
                          ? Border.all(color: theme.colorScheme.primary, width: 1.5)
                          : null,
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          JalaliDateHelper.toPersianDigits(dayNumber),
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: isToday || isSelected ? FontWeight.bold : FontWeight.w500,
                            color: isSelected
                                ? Colors.white
                                : (isFriday
                                    ? const Color(0xFFEF4444)
                                    : (isDark ? Colors.white : const Color(0xFF1E293B))),
                          ),
                        ),
                        if (hasShifts) ...[
                          const SizedBox(height: 2),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: dayShifts.take(3).map((s) {
                              return Container(
                                width: 5,
                                height: 5,
                                margin: const EdgeInsets.symmetric(horizontal: 1),
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: isSelected ? Colors.white : s.type.color,
                                ),
                              );
                            }).toList(),
                          ),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ),

          const Divider(height: 1),

          // Selected Day Header & Shifts
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    const Icon(Icons.event_note_rounded, size: 20),
                    const SizedBox(width: 6),
                    Text(
                      JalaliDateHelper.formatJalaliReadable(_selectedDate),
                      style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                Text(
                  '${JalaliDateHelper.toPersianDigits(selectedDayShifts.length)} شیفت',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: theme.colorScheme.primary,
                  ),
                ),
              ],
            ),
          ),

          // List of shifts on the selected day
          Expanded(
            child: selectedDayShifts.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.event_busy_rounded,
                          size: 40,
                          color: isDark ? const Color(0xFF64748B) : const Color(0xFF94A3B8),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'در این روز شیفتی ثبت نشده است',
                          style: theme.textTheme.bodyMedium?.copyWith(
                            color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                          ),
                        ),
                        const SizedBox(height: 8),
                        TextButton.icon(
                          onPressed: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => ShiftFormScreen(
                                  shiftToEdit: Shift(
                                    title: 'شیفت کاری',
                                    date: _selectedDate.toGregorian(),
                                    startTime: '08:00',
                                    endTime: '16:00',
                                  ),
                                ),
                              ),
                            );
                          },
                          icon: const Icon(Icons.add_rounded, size: 18),
                          label: const Text('ثبت شیفت برای این روز'),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                    itemCount: selectedDayShifts.length,
                    itemBuilder: (context, index) {
                      final shift = selectedDayShifts[index];
                      return ShiftCard(
                        shift: shift,
                        onEdit: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ShiftFormScreen(shiftToEdit: shift),
                            ),
                          );
                        },
                        onDelete: () => shiftProvider.deleteShift(shift.id),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
