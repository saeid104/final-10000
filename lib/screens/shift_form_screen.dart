import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/shift.dart';
import '../models/shift_status.dart';
import '../models/shift_type.dart';
import '../providers/shift_provider.dart';
import '../services/jalali_date_helper.dart';

class ShiftFormScreen extends StatefulWidget {
  final Shift? shiftToEdit;

  const ShiftFormScreen({super.key, this.shiftToEdit});

  @override
  State<ShiftFormScreen> createState() => _ShiftFormScreenState();
}

class _ShiftFormScreenState extends State<ShiftFormScreen> {
  final _formKey = GlobalKey<FormState>();

  late TextEditingController _titleController;
  late TextEditingController _workplaceController;
  late TextEditingController _notesController;

  late JalaliDate _selectedJalaliDate;
  late TimeOfDay _startTime;
  late TimeOfDay _endTime;
  late ShiftType _selectedType;
  late ShiftStatus _selectedStatus;

  bool get isEditing => widget.shiftToEdit != null;

  @override
  void initState() {
    super.initState();
    final edit = widget.shiftToEdit;

    _titleController = TextEditingController(text: edit?.title ?? '');
    _workplaceController = TextEditingController(text: edit?.workplace ?? '');
    _notesController = TextEditingController(text: edit?.notes ?? '');

    if (edit != null) {
      _selectedJalaliDate = edit.jalaliDate;
      final startParts = edit.startTime.split(':').map(int.parse).toList();
      final endParts = edit.endTime.split(':').map(int.parse).toList();
      _startTime = TimeOfDay(hour: startParts[0], minute: startParts[1]);
      _endTime = TimeOfDay(hour: endParts[0], minute: endParts[1]);
      _selectedType = edit.type;
      _selectedStatus = edit.status;
    } else {
      _selectedJalaliDate = JalaliDateHelper.today();
      _startTime = const TimeOfDay(hour: 8, minute: 0);
      _endTime = const TimeOfDay(hour: 16, minute: 0);
      _selectedType = ShiftType.morning;
      _selectedStatus = ShiftStatus.planned;
    }
  }

  @override
  void dispose() {
    _titleController.dispose();
    _workplaceController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  String _formatTime(TimeOfDay t) {
    final h = t.hour.toString().padLeft(2, '0');
    final m = t.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }

  bool get _isOvernightShift {
    final startMinutes = _startTime.hour * 60 + _startTime.minute;
    final endMinutes = _endTime.hour * 60 + _endTime.minute;
    return endMinutes <= startMinutes;
  }

  void _applyTypePresets(ShiftType type) {
    setState(() {
      _selectedType = type;
      if (!isEditing || _titleController.text.isEmpty) {
        if (_titleController.text.isEmpty || _titleController.text.startsWith('شیفت')) {
          _titleController.text = 'شیفت ${type.labelFa}';
        }
      }
      switch (type) {
        case ShiftType.morning:
          _startTime = const TimeOfDay(hour: 8, minute: 0);
          _endTime = const TimeOfDay(hour: 16, minute: 0);
          break;
        case ShiftType.evening:
          _startTime = const TimeOfDay(hour: 16, minute: 0);
          _endTime = const TimeOfDay(hour: 23, minute: 30);
          break;
        case ShiftType.night:
          _startTime = const TimeOfDay(hour: 23, minute: 0);
          _endTime = const TimeOfDay(hour: 7, minute: 0);
          break;
        case ShiftType.custom:
          break;
      }
    });
  }

  Future<void> _selectDate() async {
    final currentGregorian = _selectedJalaliDate.toGregorian();
    final picked = await showDatePicker(
      context: context,
      initialDate: currentGregorian,
      firstDate: DateTime(2020),
      lastDate: DateTime(2035),
      locale: const Locale('fa', 'IR'),
      helpText: 'انتخاب تاریخ شیفت',
      cancelText: 'انصراف',
      confirmText: 'تأیید',
    );

    if (picked != null) {
      setState(() {
        _selectedJalaliDate = JalaliDateHelper.gregorianToJalali(picked);
      });
    }
  }

  Future<void> _selectTime(bool isStart) async {
    final picked = await showTimePicker(
      context: context,
      initialTime: isStart ? _startTime : _endTime,
      helpText: isStart ? 'انتخاب ساعت شروع' : 'انتخاب ساعت پایان',
      cancelText: 'انصراف',
      confirmText: 'تأیید',
    );

    if (picked != null) {
      setState(() {
        if (isStart) {
          _startTime = picked;
        } else {
          _endTime = picked;
        }
      });
    }
  }

  void _saveShift() async {
    if (!_formKey.currentState!.validate()) {
      return;
    }

    final shiftProvider = Provider.of<ShiftProvider>(context, listen: false);
    final gregorianDate = _selectedJalaliDate.toGregorian();
    final startTimeStr = _formatTime(_startTime);
    final endTimeStr = _formatTime(_endTime);

    if (isEditing) {
      final updated = widget.shiftToEdit!.copyWith(
        title: _titleController.text.trim(),
        date: gregorianDate,
        jalaliYear: _selectedJalaliDate.year,
        jalaliMonth: _selectedJalaliDate.month,
        jalaliDay: _selectedJalaliDate.day,
        startTime: startTimeStr,
        endTime: endTimeStr,
        type: _selectedType,
        workplace: _workplaceController.text.trim(),
        notes: _notesController.text.trim(),
        status: _selectedStatus,
      );
      await shiftProvider.updateShift(updated);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('شیفت کاری با موفقیت ویرایش شد.'),
            backgroundColor: Color(0xFF16A34A),
          ),
        );
        Navigator.of(context).pop();
      }
    } else {
      final newShift = Shift(
        title: _titleController.text.trim(),
        date: gregorianDate,
        jalaliYear: _selectedJalaliDate.year,
        jalaliMonth: _selectedJalaliDate.month,
        jalaliDay: _selectedJalaliDate.day,
        startTime: startTimeStr,
        endTime: endTimeStr,
        type: _selectedType,
        workplace: _workplaceController.text.trim(),
        notes: _notesController.text.trim(),
        status: _selectedStatus,
      );
      await shiftProvider.addShift(newShift);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('شیفت کاری جدید با موفقیت ذخیره شد.'),
            backgroundColor: Color(0xFF16A34A),
          ),
        );
        Navigator.of(context).pop();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Text(isEditing ? 'ویرایش شیفت' : 'افزودن شیفت جدید'),
        actions: [
          IconButton(
            icon: const Icon(Icons.check_rounded),
            tooltip: 'ذخیره',
            onPressed: _saveShift,
          ),
        ],
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // Shift Type Selector Card
            Text(
              'نوع شیفت',
              style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Row(
              children: ShiftType.values.map((type) {
                final isSelected = _selectedType == type;
                return Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 3),
                    child: InkWell(
                      onTap: () => _applyTypePresets(type),
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        decoration: BoxDecoration(
                          color: isSelected
                              ? type.color.withOpacity(0.18)
                              : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: isSelected ? type.color : Colors.transparent,
                            width: 1.5,
                          ),
                        ),
                        child: Column(
                          children: [
                            Icon(type.icon, size: 20, color: type.color),
                            const SizedBox(height: 4),
                            Text(
                              type.labelFa,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                                color: isSelected ? type.color : null,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),

            const SizedBox(height: 20),

            // Title Field
            TextFormField(
              controller: _titleController,
              decoration: const InputDecoration(
                labelText: 'عنوان شیفت *',
                hintText: 'مثلاً: شیفت صبح اورژانس یا نگهبانی',
                prefixIcon: Icon(Icons.title_rounded),
              ),
              validator: (val) {
                if (val == null || val.trim().isEmpty) {
                  return 'لطفاً عنوان شیفت را وارد کنید.';
                }
                return null;
              },
            ),

            const SizedBox(height: 16),

            // Date Picker Field
            InkWell(
              onTap: _selectDate,
              borderRadius: BorderRadius.circular(12),
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isDark ? const Color(0xFF334155) : const Color(0xFFCBD5E1),
                  ),
                ),
                child: Row(
                  children: [
                    Icon(Icons.calendar_today_rounded, color: theme.colorScheme.primary),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'تاریخ شیفت (شمسی) *',
                            style: TextStyle(fontSize: 12, color: Colors.grey),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            JalaliDateHelper.formatJalaliReadable(_selectedJalaliDate),
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                        ],
                      ),
                    ),
                    Text(
                      JalaliDateHelper.formatJalaliDate(_selectedJalaliDate),
                      style: TextStyle(
                        color: theme.colorScheme.primary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 16),

            // Time Row: Start and End
            Row(
              children: [
                // Start Time
                Expanded(
                  child: InkWell(
                    onTap: () => _selectTime(true),
                    borderRadius: BorderRadius.circular(12),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: isDark ? const Color(0xFF334155) : const Color(0xFFCBD5E1),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'ساعت شروع *',
                            style: TextStyle(fontSize: 12, color: Colors.grey),
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              const Icon(Icons.access_time_rounded, size: 18),
                              const SizedBox(width: 6),
                              Text(
                                JalaliDateHelper.toPersianDigits(_formatTime(_startTime)),
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                // End Time
                Expanded(
                  child: InkWell(
                    onTap: () => _selectTime(false),
                    borderRadius: BorderRadius.circular(12),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: isDark ? const Color(0xFF334155) : const Color(0xFFCBD5E1),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'ساعت پایان *',
                            style: TextStyle(fontSize: 12, color: Colors.grey),
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              const Icon(Icons.update_rounded, size: 18),
                              const SizedBox(width: 6),
                              Text(
                                JalaliDateHelper.toPersianDigits(_formatTime(_endTime)),
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),

            // Overnight Warning
            if (_isOvernightShift) ...[
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFFF59E0B)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.info_outline_rounded, size: 16, color: Color(0xFFB45309)),
                    SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        'توجه: ساعت پایان بعد از نیمه‌شب (روز بعد) محاسبه می‌شود.',
                        style: TextStyle(
                          fontSize: 12,
                          color: Color(0xFF92400E),
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],

            const SizedBox(height: 16),

            // Status Selector
            Text(
              'وضعیت شیفت',
              style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Row(
              children: ShiftStatus.values.map((status) {
                final isSelected = _selectedStatus == status;
                return Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 3),
                    child: ChoiceChip(
                      avatar: Icon(status.icon, size: 14, color: status.color),
                      label: Text(status.labelFa, style: const TextStyle(fontSize: 11)),
                      selected: isSelected,
                      onSelected: (selected) {
                        if (selected) setState(() => _selectedStatus = status);
                      },
                    ),
                  ),
                );
              }).toList(),
            ),

            const SizedBox(height: 16),

            // Workplace Field
            TextFormField(
              controller: _workplaceController,
              decoration: const InputDecoration(
                labelText: 'محل کار / بخش (اختیاری)',
                hintText: 'مثلاً: بیمارستان، شرکت یا شعبه مرکزی',
                prefixIcon: Icon(Icons.location_on_outlined),
              ),
            ),

            const SizedBox(height: 16),

            // Notes Field
            TextFormField(
              controller: _notesController,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'توضیحات و یادداشت‌ها (اختیاری)',
                hintText: 'نکات مربوط به شیفت، وظایف یا هماهنگی‌ها...',
                prefixIcon: Icon(Icons.notes_rounded),
                alignLabelWithHint: true,
              ),
            ),

            const SizedBox(height: 28),

            // Submit Button
            FilledButton.icon(
              onPressed: _saveShift,
              icon: const Icon(Icons.save_rounded),
              label: Text(
                isEditing ? 'ذخیره تغییرات' : 'ثبت شیفت کاری',
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
              style: FilledButton.styleFrom(
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
