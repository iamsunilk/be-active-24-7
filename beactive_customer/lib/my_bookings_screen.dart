
import 'package:flutter/material.dart';

import 'api_service.dart';

class MyBookingsScreen extends StatefulWidget {
  const MyBookingsScreen({super.key});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends State<MyBookingsScreen> {
  List<dynamic> bookings = [];

  bool isLoading = true;
  String? errorMessage;

  String selectedFilter = 'All';

  final List<String> filters = [
    'All',
    'Requested',
    'Assigned',
    'Started',
    'Completed',
    'Cancelled',
  ];

  @override
  void initState() {
    super.initState();
    loadBookings();
  }

  // --------------------------------------------------
  // LOAD BOOKINGS FROM BACKEND
  // --------------------------------------------------

  Future<void> loadBookings() async {
    setState(() {
      isLoading = true;
      errorMessage = null;
    });

    try {
      final result = await ApiService.getMyBookings(
        page: 1,
        pageSize: 100,
      );

      if (!mounted) return;

      setState(() {
        bookings = List<dynamic>.from(result);
        isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;

      setState(() {
        errorMessage = e.toString();
        isLoading = false;
      });
    }
  }

  // --------------------------------------------------
  // FILTER BOOKINGS
  // --------------------------------------------------

  List<dynamic> get filteredBookings {
    if (selectedFilter == 'All') {
      return bookings;
    }

    if (selectedFilter == 'Cancelled') {
      return bookings.where((booking) {
        final status =
            booking['status']?.toString().toLowerCase() ?? '';

        return status.contains('cancelled');
      }).toList();
    }

    return bookings.where((booking) {
      final status =
          booking['status']?.toString().toLowerCase() ?? '';

      return status == selectedFilter.toLowerCase();
    }).toList();
  }

  // --------------------------------------------------
  // STATUS DETAILS
  // --------------------------------------------------

  String statusLabel(String? status) {
    switch (status) {
      case 'Requested':
        return 'Requested';
      case 'Searching':
        return 'Finding Driver';
      case 'Assigned':
        return 'Driver Assigned';
      case 'DriverArrived':
        return 'Driver Arrived';
      case 'Started':
        return 'Trip Started';
      case 'Completed':
        return 'Completed';
      case 'CancelledByCustomer':
        return 'Cancelled';
      case 'CancelledByDriver':
        return 'Cancelled';
      case 'CancelledByAdmin':
        return 'Cancelled';
      case 'NoDriverFound':
        return 'No Driver Found';
      default:
        return status ?? 'Unknown';
    }
  }

  Color statusColor(String? status) {
    switch (status) {
      case 'Requested':
      case 'Searching':
        return Colors.orange;
      case 'Assigned':
      case 'DriverArrived':
        return Colors.blue;
      case 'Started':
        return Colors.green;
      case 'Completed':
        return Colors.teal;
      case 'CancelledByCustomer':
      case 'CancelledByDriver':
      case 'CancelledByAdmin':
      case 'NoDriverFound':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  IconData statusIcon(String? status) {
    switch (status) {
      case 'Requested':
      case 'Searching':
        return Icons.hourglass_top;
      case 'Assigned':
        return Icons.person_pin_circle;
      case 'DriverArrived':
        return Icons.directions_car;
      case 'Started':
        return Icons.route;
      case 'Completed':
        return Icons.check_circle;
      case 'CancelledByCustomer':
      case 'CancelledByDriver':
      case 'CancelledByAdmin':
        return Icons.cancel;
      case 'NoDriverFound':
        return Icons.person_search;
      default:
        return Icons.info_outline;
    }
  }

  // --------------------------------------------------
  // FORMAT DATE
  // --------------------------------------------------

  String formatDate(dynamic value) {
    if (value == null) return '-';

    final date = DateTime.tryParse(value.toString());

    if (date == null) return value.toString();

    final localDate = date.toLocal();

    final day = localDate.day.toString().padLeft(2, '0');
    final month = localDate.month.toString().padLeft(2, '0');
    final year = localDate.year;

    final hour = localDate.hour % 12 == 0
        ? 12
        : localDate.hour % 12;

    final minute = localDate.minute.toString().padLeft(2, '0');
    final period = localDate.hour >= 12 ? 'PM' : 'AM';

    return '$day/$month/$year • $hour:$minute $period';
  }

  // --------------------------------------------------
  // OPEN BOOKING DETAILS
  // --------------------------------------------------

  void openBookingDetails(Map<String, dynamic> booking) {
    final bookingId = booking['id']?.toString();

    if (bookingId == null || bookingId.isEmpty) {
      showMessage('Booking ID is unavailable.');
      return;
    }

    Navigator.pushNamed(
      context,
      '/booking-details',
      arguments: bookingId,
    );
  }

  // --------------------------------------------------
  // MESSAGE
  // --------------------------------------------------

  void showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  // --------------------------------------------------
  // BOOKING CARD
  // --------------------------------------------------

  Widget bookingCard(Map<String, dynamic> booking) {
    final status = booking['status']?.toString();

    final color = statusColor(status);

    final bookingCode =
        booking['bookingCode']?.toString() ?? '-';

    final bookingType =
        booking['type']?.toString() ?? '-';

    final pickup =
        booking['pickupAddress']?.toString() ?? '-';

    final drop =
        booking['dropAddress']?.toString();

    final scheduledAt = formatDate(booking['scheduledAt']);

    final estimatedFare =
        booking['estimatedFare']?.toString() ?? '0';

    final finalFare = booking['finalFare'];

    final fare = finalFare != null
        ? finalFare.toString()
        : estimatedFare;

    return Card(
      margin: const EdgeInsets.only(bottom: 15),
      elevation: 2,
      color: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(15),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(15),
        onTap: () => openBookingDetails(booking),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // BOOKING CODE AND STATUS

              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment:
                          CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'BOOKING ID',
                          style: TextStyle(
                            fontSize: 11,
                            color: Colors.grey,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          bookingCode,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ),

                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 7,
                    ),
                    decoration: BoxDecoration(
                      color: color.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          statusIcon(status),
                          size: 14,
                          color: color,
                        ),
                        const SizedBox(width: 5),
                        Text(
                          statusLabel(status),
                          style: TextStyle(
                            color: color,
                            fontWeight: FontWeight.bold,
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              const Divider(height: 25),

              // BOOKING TYPE

              Row(
                children: [
                  const Icon(
                    Icons.directions_car,
                    color: Color(0xFF174EA6),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      bookingType,
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 15),

              // PICKUP

              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.radio_button_checked,
                    color: Colors.green,
                    size: 19,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment:
                          CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Pickup Location',
                          style: TextStyle(
                            fontSize: 11,
                            color: Colors.grey,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          pickup,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 13),
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              // DROP

              if (drop != null && drop.isNotEmpty) ...[
                const SizedBox(height: 13),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(
                      Icons.location_on,
                      color: Colors.red,
                      size: 19,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment:
                            CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Drop Location',
                            style: TextStyle(
                              fontSize: 11,
                              color: Colors.grey,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            drop,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 13),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],

              const Divider(height: 25),

              // DATE AND FARE

              Row(
                children: [
                  const Icon(
                    Icons.calendar_month,
                    color: Colors.grey,
                    size: 18,
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: Text(
                      scheduledAt,
                      style: const TextStyle(fontSize: 12),
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      const Text(
                        'FARE',
                        style: TextStyle(
                          color: Colors.grey,
                          fontSize: 10,
                        ),
                      ),
                      Text(
                        '₹$fare',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 19,
                          color: Color(0xFF174EA6),
                        ),
                      ),
                    ],
                  ),
                ],
              ),

              const SizedBox(height: 12),

              const Align(
                alignment: Alignment.centerRight,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'View Details',
                      style: TextStyle(
                        color: Color(0xFF174EA6),
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    SizedBox(width: 5),
                    Icon(
                      Icons.arrow_forward,
                      size: 16,
                      color: Color(0xFF174EA6),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // --------------------------------------------------
  // FILTER BUTTONS
  // --------------------------------------------------

  Widget buildFilters() {
    return SizedBox(
      height: 45,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: filters.length,
        separatorBuilder: (_, __) =>
            const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final filter = filters[index];

          final selected = selectedFilter == filter;

          return ChoiceChip(
            label: Text(filter),
            selected: selected,
            selectedColor: const Color(0xFF174EA6),
            backgroundColor: Colors.white,
            labelStyle: TextStyle(
              color: selected ? Colors.white : Colors.black87,
              fontWeight: FontWeight.w600,
            ),
            onSelected: (_) {
              setState(() {
                selectedFilter = filter;
              });
            },
          );
        },
      ),
    );
  }

  // --------------------------------------------------
  // EMPTY SCREEN
  // --------------------------------------------------

  Widget buildEmptyScreen() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(25),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.event_busy,
              size: 75,
              color: Colors.grey,
            ),
            const SizedBox(height: 15),
            const Text(
              'No Bookings Found',
              style: TextStyle(
                fontSize: 19,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              selectedFilter == 'All'
                  ? 'Your bookings will appear here.'
                  : 'There are no $selectedFilter bookings.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.grey),
            ),
          ],
        ),
      ),
    );
  }

  // --------------------------------------------------
  // MAIN SCREEN
  // --------------------------------------------------

  @override
  Widget build(BuildContext context) {
    final displayedBookings = filteredBookings;

    return Scaffold(
      backgroundColor: const Color(0xFFF5F6FA),

      appBar: AppBar(
        title: const Text(
          'My Bookings',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
        actions: [
          IconButton(
            onPressed: loadBookings,
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh bookings',
          ),
        ],
      ),

      body: isLoading
          ? const Center(
              child: CircularProgressIndicator(),
            )
          : errorMessage != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(25),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.error_outline,
                          size: 55,
                          color: Colors.red,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          errorMessage!,
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 15),
                        ElevatedButton.icon(
                          onPressed: loadBookings,
                          icon: const Icon(Icons.refresh),
                          label: const Text('Try Again'),
                        ),
                      ],
                    ),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: loadBookings,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      // SUMMARY

                      Container(
                        padding: const EdgeInsets.all(18),
                        decoration: BoxDecoration(
                          color: const Color(0xFF174EA6),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Row(
                          children: [
                            const Expanded(
                              child: Column(
                                crossAxisAlignment:
                                    CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Your Trips',
                                    style: TextStyle(
                                      color: Colors.white70,
                                      fontSize: 13,
                                    ),
                                  ),
                                  SizedBox(height: 5),
                                  Text(
                                    'Booking History',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 20,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Column(
                              crossAxisAlignment:
                                  CrossAxisAlignment.end,
                              children: [
                                const Text(
                                  'TOTAL BOOKINGS',
                                  style: TextStyle(
                                    color: Colors.white70,
                                    fontSize: 10,
                                  ),
                                ),
                                Text(
                                  '${bookings.length}',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 28,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(height: 22),

                      // FILTERS

                      const Text(
                        'Filter Bookings',
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                        ),
                      ),

                      const SizedBox(height: 12),

                      buildFilters(),

                      const SizedBox(height: 20),

                      // BOOKINGS

                      if (displayedBookings.isEmpty)
                        SizedBox(
                          height: 300,
                          child: buildEmptyScreen(),
                        )
                      else ...[
                        Text(
                          '${displayedBookings.length} booking(s)',
                          style: const TextStyle(
                            color: Colors.grey,
                            fontWeight: FontWeight.w600,
                          ),
                        ),

                        const SizedBox(height: 12),

                        ...displayedBookings.map((item) {
                          final booking =
                              Map<String, dynamic>.from(item as Map);

                          return bookingCard(booking);
                        }),
                      ],
                    ],
                  ),
                ),
    );
  }
}
