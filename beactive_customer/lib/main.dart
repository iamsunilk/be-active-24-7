
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api_service.dart';
import 'login_screen.dart';
import 'register_screen.dart';
import 'vehicles_screen.dart';
import 'booking_screen.dart';
import 'my_bookings_screen.dart';
import 'booking_details_screen.dart';
import 'tracking_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BeActiveApp());
}

class BeActiveApp extends StatelessWidget {
  const BeActiveApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BeActive 24/7',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        primaryColor: const Color(0xFF174EA6),
        scaffoldBackgroundColor: const Color(0xFFF5F6FA),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF174EA6),
        ),
        useMaterial3: true,
      ),
      home: const StartupScreen(),
      onGenerateRoute: (settings) {
        switch (settings.name) {
          case '/login':
            return MaterialPageRoute(
              builder: (_) => const LoginScreen(),
            );

          case '/register':
            return MaterialPageRoute(
              builder: (_) => const RegisterScreen(),
            );

          case '/vehicles':
            return MaterialPageRoute(
              builder: (_) => const VehiclesScreen(),
            );

          case '/booking':
            return MaterialPageRoute(
              builder: (_) => const BookingScreen(),
            );

          case '/bookings':
            return MaterialPageRoute(
              builder: (_) => const MyBookingsScreen(),
            );

          case '/booking-details':
            final bookingId = settings.arguments as String;
            return MaterialPageRoute(
              builder: (_) => BookingDetailsScreen(
                bookingId: bookingId,
              ),
            );

          case '/tracking':
            final bookingId = settings.arguments as String;
            return MaterialPageRoute(
              builder: (_) => TrackingScreen(
                bookingId: bookingId,
              ),
            );

          default:
            return MaterialPageRoute(
              builder: (_) => const StartupScreen(),
            );
        }
      },
    );
  }
}

// --------------------------------------------------
// STARTUP SCREEN
// --------------------------------------------------

class StartupScreen extends StatefulWidget {
  const StartupScreen({super.key});

  @override
  State<StartupScreen> createState() => _StartupScreenState();
}

class _StartupScreenState extends State<StartupScreen> {
  bool loading = true;
  bool loggedIn = false;

  @override
  void initState() {
    super.initState();
    checkLogin();
  }

  Future<void> checkLogin() async {
    final token = await ApiService.getToken();

    if (!mounted) return;

    setState(() {
      loggedIn = token != null && token.isNotEmpty;
      loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return const Scaffold(
        body: Center(
          child: CircularProgressIndicator(),
        ),
      );
    }

    return loggedIn
        ? const CustomerHomePage()
        : const LoginScreen();
  }
}

// --------------------------------------------------
// CUSTOMER HOME
// --------------------------------------------------

class CustomerHomePage extends StatefulWidget {
  const CustomerHomePage({super.key});

  @override
  State<CustomerHomePage> createState() =>
      _CustomerHomePageState();
}

class _CustomerHomePageState extends State<CustomerHomePage> {
  int selectedIndex = 0;
  String customerName = 'Customer';
  bool loading = true;

  @override
  void initState() {
    super.initState();
    loadCustomer();
  }

  Future<void> loadCustomer() async {
    final prefs = await SharedPreferences.getInstance();

    if (!mounted) return;

    setState(() {
      customerName =
          prefs.getString('full_name') ?? 'Customer';
      loading = false;
    });
  }

  Future<void> logout() async {
    await ApiService.logout();

    if (!mounted) return;

    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(
        builder: (_) => const LoginScreen(),
      ),
      (route) => false,
    );
  }

  void openBooking() {
    Navigator.pushNamed(context, '/booking');
  }

  void openVehicles() {
    Navigator.pushNamed(context, '/vehicles');
  }

  void openBookings() {
    Navigator.pushNamed(context, '/bookings');
  }

  Widget homeContent() {
    return RefreshIndicator(
      onRefresh: loadCustomer,
      child: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          // HEADER

          Row(
            children: [
              const CircleAvatar(
                radius: 25,
                backgroundColor: Color(0xFFE4ECFA),
                child: Icon(
                  Icons.person,
                  color: Color(0xFF174EA6),
                  size: 30,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Welcome back,',
                      style: TextStyle(color: Colors.grey),
                    ),
                    Text(
                      loading ? 'Customer' : customerName,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: openBookings,
                icon: const Icon(Icons.notifications_none),
              ),
            ],
          ),

          const SizedBox(height: 25),

          // BOOKING BANNER

          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: const Color(0xFF174EA6),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Your Journey, Our Responsibility',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 21,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 10),
                const Text(
                  'Book a professional driver anytime, anywhere.',
                  style: TextStyle(
                    color: Colors.white70,
                    fontSize: 14,
                  ),
                ),
                const SizedBox(height: 20),
                ElevatedButton(
                  onPressed: openBooking,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: const Color(0xFF174EA6),
                    minimumSize: const Size.fromHeight(48),
                  ),
                  child: const Text(
                    'Book a Driver',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 25),

          const Text(
            'Our Services',
            style: TextStyle(
              fontSize: 19,
              fontWeight: FontWeight.bold,
            ),
          ),

          const SizedBox(height: 15),

          // SERVICES

          Row(
            children: [
              Expanded(
                child: serviceCard(
                  icon: Icons.access_time,
                  title: 'Hourly',
                  subtitle: 'Book by the hour',
                  onTap: openBooking,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: serviceCard(
                  icon: Icons.calendar_month,
                  title: 'Full Day',
                  subtitle: 'Daily driver service',
                  onTap: openBooking,
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),

          Row(
            children: [
              Expanded(
                child: serviceCard(
                  icon: Icons.directions_car,
                  title: 'My Vehicles',
                  subtitle: 'Manage your cars',
                  onTap: openVehicles,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: serviceCard(
                  icon: Icons.receipt_long,
                  title: 'My Bookings',
                  subtitle: 'View your trips',
                  onTap: openBookings,
                ),
              ),
            ],
          ),

          const SizedBox(height: 25),

          // QUICK BOOKING

          Card(
            elevation: 0,
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: Color(0xFFE4ECFA),
                child: Icon(
                  Icons.directions_car_filled,
                  color: Color(0xFF174EA6),
                ),
              ),
              title: const Text(
                'Need a driver now?',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              subtitle: const Text(
                'Schedule your next journey with us.',
              ),
              trailing: const Icon(Icons.arrow_forward_ios),
              onTap: openBooking,
            ),
          ),

          const SizedBox(height: 15),

          const Center(
            child: Text(
              'BeActive 24/7 • Safe journeys, anytime',
              style: TextStyle(
                color: Colors.grey,
                fontSize: 12,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget serviceCard({
    required IconData icon,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return Card(
      elevation: 0,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(15),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                icon,
                color: const Color(0xFF174EA6),
                size: 30,
              ),
              const SizedBox(height: 12),
              Text(
                title,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 15,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                subtitle,
                style: const TextStyle(
                  color: Colors.grey,
                  fontSize: 12,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget profileContent() {
    return ListView(
      padding: const EdgeInsets.all(18),
      children: [
        const SizedBox(height: 20),
        const CircleAvatar(
          radius: 45,
          backgroundColor: Color(0xFFE4ECFA),
          child: Icon(
            Icons.person,
            size: 55,
            color: Color(0xFF174EA6),
          ),
        ),
        const SizedBox(height: 15),
        Center(
          child: Text(
            customerName,
            style: const TextStyle(
              fontSize: 21,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        const SizedBox(height: 30),
        Card(
          elevation: 0,
          child: Column(
            children: [
              ListTile(
                leading: const Icon(Icons.directions_car),
                title: const Text('My Vehicles'),
                trailing: const Icon(Icons.chevron_right),
                onTap: openVehicles,
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.receipt_long),
                title: const Text('My Bookings'),
                trailing: const Icon(Icons.chevron_right),
                onTap: openBookings,
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.logout, color: Colors.red),
                title: const Text(
                  'Logout',
                  style: TextStyle(color: Colors.red),
                ),
                onTap: logout,
              ),
            ],
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      homeContent(),
      const MyBookingsScreen(),
      profileContent(),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'BeActive 24/7',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF174EA6),
        elevation: 0,
      ),

      body: IndexedStack(
        index: selectedIndex,
        children: pages,
      ),

      bottomNavigationBar: NavigationBar(
        selectedIndex: selectedIndex,
        onDestinationSelected: (index) {
          setState(() {
            selectedIndex = index;
          });
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long),
            label: 'Bookings',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}
