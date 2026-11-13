import 'package:flutter/material.dart';

void main() {
  runApp(const QuickShiftApp());
}

const Color ink = Color(0xFF263746);
const Color teal = Color(0xFF287C78);
const Color canvas = Color(0xFFF7F7F3);

class QuickShiftApp extends StatelessWidget {
  const QuickShiftApp({super.key});

  @override
  Widget build(BuildContext context) {
    final scheme = ColorScheme.fromSeed(
      seedColor: teal,
      brightness: Brightness.light,
      surface: Colors.white,
    );
    return MaterialApp(
      title: 'QuickShift Uganda',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: scheme,
        scaffoldBackgroundColor: canvas,
        appBarTheme: const AppBarTheme(
          backgroundColor: canvas,
          foregroundColor: ink,
          centerTitle: false,
          elevation: 0,
        ),
        textTheme: const TextTheme(
          headlineSmall: TextStyle(
            color: ink,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.5,
          ),
          titleMedium: TextStyle(color: ink, fontWeight: FontWeight.w700),
          bodyMedium: TextStyle(color: Color(0xFF596873), height: 1.4),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 14,
          ),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFE4E9E7)),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFE4E9E7)),
          ),
        ),
      ),
      home: const HomeShell(),
    );
  }
}

class ShiftJob {
  const ShiftJob({
    required this.id,
    required this.title,
    required this.business,
    required this.location,
    required this.category,
    required this.shift,
    required this.pay,
    required this.date,
    required this.start,
    required this.end,
    required this.description,
    required this.skills,
  });

  final String id;
  final String title;
  final String business;
  final String location;
  final String category;
  final String shift;
  final int pay;
  final String date;
  final String start;
  final String end;
  final String description;
  final List<String> skills;
}

const demoJobs = <ShiftJob>[
  ShiftJob(
    id: 'QS-001',
    title: 'Restaurant Service Assistant',
    business: 'Lake View Restaurant',
    location: 'Mbarara City Centre',
    category: 'Hospitality',
    shift: 'Evening',
    pay: 35000,
    date: 'Today',
    start: '4:00 PM',
    end: '10:00 PM',
    description:
        'Help the restaurant team welcome guests, serve meals and keep the dining area organised during the evening shift.',
    skills: ['Customer care', 'Communication', 'Teamwork'],
  ),
  ShiftJob(
    id: 'QS-002',
    title: 'Shop Attendant',
    business: 'Mbarara Fresh Mart',
    location: 'Kakoba, Mbarara',
    category: 'Retail',
    shift: 'Day',
    pay: 25000,
    date: 'Tomorrow',
    start: '8:00 AM',
    end: '2:00 PM',
    description:
        'Assist customers, arrange products on shelves and help keep the shop clean and organised.',
    skills: ['Customer care', 'Basic numeracy', 'Reliability'],
  ),
  ShiftJob(
    id: 'QS-003',
    title: 'Event Support Assistant',
    business: 'Pearl Events',
    location: 'Boma, Mbarara',
    category: 'Events',
    shift: 'Night',
    pay: 45000,
    date: 'Saturday',
    start: '5:00 PM',
    end: '11:00 PM',
    description:
        'Support event setup, guide guests and help the event team before and during the programme.',
    skills: ['Teamwork', 'Communication', 'Organisation'],
  ),
];

String money(int amount) {
  final digits = amount.toString();
  final result = StringBuffer();
  for (var i = 0; i < digits.length; i++) {
    result.write(digits[i]);
    final remaining = digits.length - i - 1;
    if (remaining > 0 && remaining % 3 == 0) result.write(',');
  }
  return 'UGX $result';
}

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int selectedIndex = 0;
  String search = '';
  String shiftFilter = 'All';
  final Set<String> appliedJobs = {};

  List<ShiftJob> get visibleJobs {
    return demoJobs.where((job) {
      final query = search.toLowerCase();
      final matchesSearch = query.isEmpty ||
          job.title.toLowerCase().contains(query) ||
          job.business.toLowerCase().contains(query) ||
          job.location.toLowerCase().contains(query) ||
          job.category.toLowerCase().contains(query);
      final matchesShift = shiftFilter == 'All' || job.shift == shiftFilter;
      return matchesSearch && matchesShift;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      _buildExplore(),
      _buildApplications(),
      _buildProfile(),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: teal,
                borderRadius: BorderRadius.circular(11),
              ),
              child: const Icon(Icons.bolt_rounded, color: Colors.white),
            ),
            const SizedBox(width: 10),
            const Text(
              'QuickShift',
              style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: -0.4),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Notifications',
            onPressed: () => _showMessage('Notifications will be connected in a later stage.'),
            icon: const Icon(Icons.notifications_none_rounded),
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: SafeArea(child: pages[selectedIndex]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: selectedIndex,
        onDestinationSelected: (index) => setState(() => selectedIndex = index),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.search_rounded),
            label: 'Find shifts',
          ),
          NavigationDestination(
            icon: Icon(Icons.assignment_outlined),
            label: 'Applications',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            label: 'Profile',
          ),
        ],
      ),
    );
  }

  Widget _buildExplore() {
    final jobs = visibleJobs;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
      children: [
        const Text('Find a shift that\nworks for you.', style: TextStyle(
          color: ink, fontSize: 29, height: 1.15, fontWeight: FontWeight.w800,
          letterSpacing: -0.8,
        )),
        const SizedBox(height: 8),
        const Text('Temporary work opportunities around Mbarara.'),
        const SizedBox(height: 20),
        TextField(
          onChanged: (value) => setState(() => search = value),
          decoration: const InputDecoration(
            hintText: 'Search jobs, skills or location',
            prefixIcon: Icon(Icons.search_rounded),
          ),
        ),
        const SizedBox(height: 18),
        const Text('Shift type', style: TextStyle(
          color: ink, fontWeight: FontWeight.w700,
        )),
        const SizedBox(height: 9),
        Wrap(
          spacing: 8,
          children: ['All', 'Day', 'Evening', 'Night'].map((shift) {
            return ChoiceChip(
              label: Text(shift),
              selected: shiftFilter == shift,
              onSelected: (_) => setState(() => shiftFilter = shift),
              selectedColor: const Color(0xFFDCEDEA),
              side: BorderSide(
                color: shiftFilter == shift ? teal : const Color(0xFFE1E7E4),
              ),
            );
          }).toList(),
        ),
        const SizedBox(height: 22),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('Available shifts', style: TextStyle(
              color: ink, fontSize: 19, fontWeight: FontWeight.w800,
            )),
            Text('${jobs.length} found', style: const TextStyle(color: teal)),
          ],
        ),
        const SizedBox(height: 12),
        if (jobs.isEmpty)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 40),
            child: Center(child: Text('No shifts match your search. Try another filter.')),
          )
        else
          ...jobs.map((job) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: JobCard(
              job: job,
              applied: appliedJobs.contains(job.id),
              onTap: () => _openJob(job),
            ),
          )),
      ],
    );
  }

  Widget _buildApplications() {
    final jobs = demoJobs.where((job) => appliedJobs.contains(job.id)).toList();
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('My applications', style: TextStyle(
          color: ink, fontSize: 25, fontWeight: FontWeight.w800,
        )),
        const SizedBox(height: 8),
        const Text('Keep track of the shifts you have applied for.'),
        const SizedBox(height: 18),
        if (jobs.isEmpty)
          const EmptyState(
            icon: Icons.assignment_outlined,
            title: 'No applications yet',
            message: 'When you apply for a shift, it will appear here.',
          )
        else
          ...jobs.map((job) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: JobCard(job: job, applied: true, onTap: () => _openJob(job)),
          )),
      ],
    );
  }

  Widget _buildProfile() {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('My profile', style: TextStyle(
          color: ink, fontSize: 25, fontWeight: FontWeight.w800,
        )),
        const SizedBox(height: 20),
        const CircleAvatar(
          radius: 38,
          backgroundColor: Color(0xFFDCEDEA),
          child: Icon(Icons.person_rounded, color: teal, size: 38),
        ),
        const SizedBox(height: 12),
        const Text('Guest worker', textAlign: TextAlign.center,
          style: TextStyle(color: ink, fontSize: 19, fontWeight: FontWeight.w800)),
        const Text('Mbarara, Uganda', textAlign: TextAlign.center),
        const SizedBox(height: 24),
        const _ProfileItem(icon: Icons.edit_outlined, title: 'Edit profile'),
        const _ProfileItem(icon: Icons.work_outline, title: 'My skills'),
        const _ProfileItem(icon: Icons.schedule_outlined, title: 'Availability'),
        const _ProfileItem(icon: Icons.settings_outlined, title: 'Settings'),
        const SizedBox(height: 12),
        const Text(
          'Demo mode: account registration and profile storage will be added in the authentication and database stage.',
          style: TextStyle(fontSize: 12, color: Color(0xFF78858D)),
        ),
      ],
    );
  }

  void _openJob(ShiftJob job) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: canvas,
      builder: (sheetContext) => Padding(
        padding: EdgeInsets.fromLTRB(
          20, 12, 20, 24 + MediaQuery.of(sheetContext).viewInsets.bottom,
        ),
        child: SafeArea(
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Center(child: Container(
                  width: 42, height: 4,
                  decoration: BoxDecoration(
                    color: const Color(0xFFD4DCDA),
                    borderRadius: BorderRadius.circular(4),
                  ),
                )),
                const SizedBox(height: 22),
                Text(job.title, style: const TextStyle(
                  color: ink, fontSize: 23, fontWeight: FontWeight.w800,
                )),
                const SizedBox(height: 6),
                Text(job.business, style: const TextStyle(color: teal, fontWeight: FontWeight.w700)),
                const SizedBox(height: 18),
                _DetailLine(icon: Icons.location_on_outlined, text: job.location),
                _DetailLine(icon: Icons.calendar_today_outlined, text: job.date),
                _DetailLine(icon: Icons.access_time_rounded, text: '${job.shift} shift · ${job.start} – ${job.end}'),
                _DetailLine(icon: Icons.payments_outlined, text: money(job.pay)),
                const SizedBox(height: 16),
                const Text('About this shift', style: TextStyle(color: ink, fontWeight: FontWeight.w800)),
                const SizedBox(height: 6),
                Text(job.description),
                const SizedBox(height: 16),
                const Text('Skills needed', style: TextStyle(color: ink, fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: job.skills.map((skill) => Chip(label: Text(skill))).toList(),
                ),
                const SizedBox(height: 20),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: appliedJobs.contains(job.id)
                        ? null
                        : () {
                            setState(() => appliedJobs.add(job.id));
                            Navigator.pop(sheetContext);
                            _showMessage('Your demo application has been recorded.');
                          },
                    style: FilledButton.styleFrom(
                      backgroundColor: teal,
                      minimumSize: const Size.fromHeight(52),
                    ),
                    child: Text(appliedJobs.contains(job.id) ? 'Already applied' : 'Apply for this shift'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }
}

class JobCard extends StatelessWidget {
  const JobCard({
    required this.job,
    required this.applied,
    required this.onTap,
    super.key,
  });

  final ShiftJob job;
  final bool applied;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: const BorderSide(color: Color(0xFFE7ECE9)),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(job.title, style: const TextStyle(
                        color: ink, fontSize: 16, fontWeight: FontWeight.w800,
                      )),
                      const SizedBox(height: 4),
                      Text(job.business, style: const TextStyle(color: teal, fontWeight: FontWeight.w600)),
                    ],
                  )),
                  const SizedBox(width: 8),
                  if (applied)
                    const Icon(Icons.check_circle, color: teal)
                  else
                    const Icon(Icons.arrow_forward_ios_rounded, size: 15, color: Color(0xFF84918E)),
                ],
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 12,
                runSpacing: 8,
                children: [
                  _SmallInfo(icon: Icons.location_on_outlined, text: job.location),
                  _SmallInfo(icon: Icons.schedule_outlined, text: '${job.shift} shift'),
                  _SmallInfo(icon: Icons.calendar_today_outlined, text: job.date),
                ],
              ),
              const Divider(height: 24, color: Color(0xFFEDF0EE)),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(money(job.pay), style: const TextStyle(
                    color: ink, fontSize: 16, fontWeight: FontWeight.w800,
                  )),
                  Text(applied ? 'Applied' : 'View details',
                    style: const TextStyle(color: teal, fontWeight: FontWeight.w700)),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SmallInfo extends StatelessWidget {
  const _SmallInfo({required this.icon, required this.text});
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Icon(icon, size: 15, color: const Color(0xFF78858D)),
      const SizedBox(width: 4),
      Text(text, style: const TextStyle(fontSize: 12, color: Color(0xFF66747D))),
    ],
  );
}

class _DetailLine extends StatelessWidget {
  const _DetailLine({required this.icon, required this.text});
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 10),
    child: Row(
      children: [
        Icon(icon, size: 18, color: teal),
        const SizedBox(width: 10),
        Expanded(child: Text(text)),
      ],
    ),
  );
}

class _ProfileItem extends StatelessWidget {
  const _ProfileItem({required this.icon, required this.title});
  final IconData icon;
  final String title;

  @override
  Widget build(BuildContext context) => ListTile(
    contentPadding: EdgeInsets.zero,
    leading: Icon(icon, color: teal),
    title: Text(title, style: const TextStyle(color: ink, fontWeight: FontWeight.w600)),
    trailing: const Icon(Icons.chevron_right_rounded),
    onTap: () {},
  );
}

class EmptyState extends StatelessWidget {
  const EmptyState({
    required this.icon,
    required this.title,
    required this.message,
    super.key,
  });

  final IconData icon;
  final String title;
  final String message;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 44),
    child: Column(
      children: [
        Icon(icon, size: 42, color: teal),
        const SizedBox(height: 12),
        Text(title, style: const TextStyle(color: ink, fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Text(message, textAlign: TextAlign.center),
      ],
    ),
  );
}
