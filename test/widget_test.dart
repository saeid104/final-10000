import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shiftyar/main.dart';
import 'package:shiftyar/models/shift.dart';
import 'package:shiftyar/widgets/shift_card.dart';

void main() {
  testWidgets('Renders Shiftyar main app', (WidgetTester tester) async {
    await tester.pumpWidget(const ShiftyarApp());
    await tester.pump();

    // Verify app title or main tabs exist
    expect(find.text('شیفتیار'), findsWidgets);
    expect(find.text('داشبورد'), findsOneWidget);
    expect(find.text('شیفت‌ها'), findsOneWidget);
    expect(find.text('تقویم'), findsOneWidget);
    expect(find.text('تنظیمات'), findsOneWidget);
  });

  testWidgets('ShiftCard displays title and workplace properly', (WidgetTester tester) async {
    final shift = Shift(
      title: 'شیفت نگهبانی شب',
      date: DateTime.now(),
      startTime: '20:00',
      endTime: '08:00',
      workplace: 'ساختمان اداری شماره ۱',
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ShiftCard(shift: shift),
        ),
      ),
    );

    expect(find.text('شیفت نگهبانی شب'), findsOneWidget);
    expect(find.text('ساختمان اداری شماره ۱'), findsOneWidget);
  });
}
