import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/shift.dart';
import '../models/shift_status.dart';
import '../models/shift_type.dart';
import '../providers/shift_provider.dart';
import '../services/jalali_date_helper.dart';
import '../widgets/shift_card.dart';
import 'shift_form_screen.dart';

class ShiftsListScreen extends StatefulWidget {
  const ShiftsListScreen({super.key});

  @override
  State<ShiftsListScreen> createState() => _ShiftsListScreenState();
}

class _ShiftsListScreenState extends State<ShiftsListScreen> {
  final TextEditingController _searchController = TextEditingController();
  ShiftType? _selectedType;
  ShiftStatus? _selectedStatus;
  bool _sortAscending = true;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final shiftProvider = Provider.of<ShiftProvider>(context);

    // Apply filtering
    List<Shift> filtered = shiftProvider.filterShifts(
      query: _searchController.text.trim(),
      type: _selectedType,
      status: _selectedStatus,
    );

    // Sort order
    if (!_sortAscending) {
      filtered = filtered.reversed.toList();
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('همه شیفت‌ها'),
        actions: [
          IconButton(
            icon: Icon(_sortAscending ? Icons.arrow_downward_rounded : Icons.arrow_upward_rounded),
            tooltip: _sortAscending ? 'مرتب‌سازی: صعودی' : 'مرتب‌سازی: نزولی',
            onPressed: () {
              setState(() {
                _sortAscending = !_sortAscending;
              });
            },
          ),
          IconButton(
            icon: const Icon(Icons.add_rounded),
            tooltip: 'افزودن شیفت جدید',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const ShiftFormScreen()),
              );
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // Search & Filters Box
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF1E293B) : Colors.white,
              border: Border(
                bottom: BorderSide(
                  color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                ),
              ),
            ),
            child: Column(
              children: [
                // Search Input
                TextField(
                  controller: _searchController,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    hintText: 'جستجو در عنوان، محل کار، تاریخ...',
                    prefixIcon: const Icon(Icons.search_rounded, size: 20),
                    suffixIcon: _searchController.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear, size: 18),
                            onPressed: () {
                              _searchController.clear();
                              setState(() {});
                            },
                          )
                        : null,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
                    filled: true,
                    fillColor: isDark ? const Color(0xFF0F172A) : const Color(0xFFF1F5F9),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
                const SizedBox(height: 8),

                // Type Filter Chips
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      Padding(
                        padding: const EdgeInsets.only(left: 6),
                        child: FilterChip(
                          label: const Text('همه انواع'),
                          selected: _selectedType == null,
                          onSelected: (selected) {
                            if (selected) setState(() => _selectedType = null);
                          },
                        ),
                      ),
                      ...ShiftType.values.map(
                        (type) => Padding(
                          padding: const EdgeInsets.only(left: 6),
                          child: FilterChip(
                            avatar: Icon(type.icon, size: 14, color: type.color),
                            label: Text(type.labelFa),
                            selected: _selectedType == type,
                            onSelected: (selected) {
                              setState(() => _selectedType = selected ? type : null);
                            },
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 4),

                // Status Filter Chips
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      Padding(
                        padding: const EdgeInsets.only(left: 6),
                        child: ChoiceChip(
                          label: const Text('همه وضعیت‌ها'),
                          selected: _selectedStatus == null,
                          onSelected: (selected) {
                            if (selected) setState(() => _selectedStatus = null);
                          },
                        ),
                      ),
                      ...ShiftStatus.values.map(
                        (status) => Padding(
                          padding: const EdgeInsets.only(left: 6),
                          child: ChoiceChip(
                            avatar: Icon(status.icon, size: 14, color: status.color),
                            label: Text(status.labelFa),
                            selected: _selectedStatus == status,
                            onSelected: (selected) {
                              setState(() => _selectedStatus = selected ? status : null);
                            },
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Count Bar
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'تعداد شیفت‌ها: ${JalaliDateHelper.toPersianDigits(filtered.length)}',
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                    fontWeight: FontWeight.w600,
                  ),
                ),
                if (_selectedType != null || _selectedStatus != null || _searchController.text.isNotEmpty)
                  InkWell(
                    onTap: () {
                      setState(() {
                        _searchController.clear();
                        _selectedType = null;
                        _selectedStatus = null;
                      });
                    },
                    child: Text(
                      'پاک کردن فیلترها',
                      style: TextStyle(
                        fontSize: 12,
                        color: theme.colorScheme.primary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
              ],
            ),
          ),

          // Shifts List
          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24.0),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.search_off_rounded,
                            size: 56,
                            color: isDark ? const Color(0xFF64748B) : const Color(0xFF94A3B8),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'هیچ شیفتی یافت نشد',
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'فیلترها را تغییر دهید یا شیفت جدید اضافه کنید.',
                            textAlign: TextAlign.center,
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    itemCount: filtered.length,
                    itemBuilder: (context, index) {
                      final shift = filtered[index];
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
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const ShiftFormScreen()),
          );
        },
        tooltip: 'افزودن شیفت',
        child: const Icon(Icons.add_rounded),
      ),
    );
  }
}
