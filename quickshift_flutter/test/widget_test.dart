import 'package:flutter_test/flutter_test.dart';
import 'package:quickshift_uganda/main.dart';

void main() {
  testWidgets('shows QuickShift shift listings and navigation', (tester) async {
    await tester.pumpWidget(const QuickShiftApp());

    expect(find.text('QuickShift'), findsOneWidget);
    expect(find.text('Find a shift that\nworks for you.'), findsOneWidget);
    expect(find.text('Restaurant Service Assistant'), findsOneWidget);

    await tester.tap(find.text('Applications'));
    await tester.pumpAndSettle();

    expect(find.text('No applications yet'), findsOneWidget);
  });
}
