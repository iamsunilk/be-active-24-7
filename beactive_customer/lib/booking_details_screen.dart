
import 'package:flutter/material.dart';
import 'api_service.dart';

class BookingDetailsScreen extends StatefulWidget {
  final String bookingId;

  const BookingDetailsScreen({
    super.key,
    required this.bookingId,
  });

  @override
  State<BookingDetailsScreen> createState() =>
      _BookingDetailsScreenState();
}

class _BookingDetailsScreenState
    extends State<BookingDetailsScreen> {
  Map<String, dynamic>? booking;

  bool isLoading = true;
  bool isCancelling = false;
  bool isRating = false;

  @override
  void initState() {
    super.initState();
    loadBooking();
  }

  // --------------------------------------------------
  // LOAD BOOKING DETAILS
  // --------------------------------------------------

  Future<void> loadBooking() async {
    setState(() {
      isLoading = true;
    });

    try {
      final result =
          await ApiService.getBookingDetails(widget.bookingId);

      if (!mounted) return;

      setState(() {
        booking = Map<String, dynamic>.from(result);
        isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;

      setState(() {
        isLoading = false;
      });

      showMessage(e.toString());
    }
  }

  // --------------------------------------------------
  // STATUS
  // --------------------------------------------------

  String get status =>
      booking?['status']?.toString() ?? 'Unknown';

  bool get canCancel {
    return ![
      'Started',
      'Completed',
      'CancelledByCustomer',
      'CancelledByDriver',
      'CancelledByAdmin',
      'NoDriverFound',
    ].contains(status);
  }

  bool get canRate => status == 'Completed';

  String get statusText {
    switch (status) {
      case 'Requested':
        return 'Booking Requested';
      case 'Searching':
        return 'Finding Driver';
      case 'Assigned':
        return 'Driver Assigned';
      case 'DriverArrived':
        return 'Driver Arrived';
      case 'Started':
        return 'Trip Started';
      case 'Completed':
        return 'Trip Completed';
      case 'CancelledByCustomer':
        return 'Cancelled by You';
      case 'CancelledByDriver':
        return 'Cancelled by Driver';
      case 'CancelledByAdmin':
        return 'Cancelled by Admin';
      case 'NoDriverFound':
        return 'No Driver Found';
      default:
        return status;
    }
  }

  Color get statusColor {
    switch (status) {
      case 'Requested':
      case 'Searching':
        return Colors.orange;
      case 'Assigned':
      case 'DriverArrived':
        return Colors.blue;
      case 'Started':
      case 'Completed':
        return Colors.green;
      case 'CancelledByCustomer':
      case 'CancelledByDriver':
      case 'CancelledByAdmin':
      case 'NoDriverFound':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  // --------------------------------------------------
  // CANCEL BOOKING
  // --------------------------------------------------

  Future<void> cancelBooking() async {
    final reasonController = TextEditingController();

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Cancel Booking'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'Are you sure you want to cancel this booking?',
              ),
              const SizedBox(height: 15),
              TextField(
                controller: reasonController,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Cancellation reason',
                  hintText: 'Enter your reason',
                  border: OutlineInputBorder(),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Keep Booking'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.red,
                foregroundColor: Colors.white,
              ),
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Cancel Booking'),
            ),
          ],
        );
      },
    );

    if (confirmed != true) {
      reasonController.dispose();
      return;
    }

    setState(() {
      isCancelling = true;
    });

    try {
      await ApiService.cancelBooking(
        widget.bookingId,
        reason: 'Cancelled by customer',
      );

      reasonController.dispose();

      if (!mounted) return;

      setState(() {
        isCancelling = false;
      });

      showMessage('Booking cancelled successfully.');

      await loadBooking();
    } catch (e) {
      reasonController.dispose();

      if (!mounted) return;

      setState(() {
        isCancelling = false;
      });

      showMessage(e.toString());
    }
  }

  // --------------------------------------------------
  // RATE DRIVER
  // --------------------------------------------------

  Future<void> rateDriver() async {
    int selectedStars = 5;

    final commentController = TextEditingController();

    final result = await showDialog<bool>(
      context: context,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              title: const Text('Rate Your Driver'),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text(
                    'How was your experience?',
                  ),
                  const SizedBox(height: 15),

                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(5, (index) {
                      final star = index + 1;

                      return IconButton(
                        onPressed: () {
                          setDialogState(() {
                            selectedStars = star;
                          });
                        },
                        icon: Icon(
                          star <= selectedStars
                              ? Icons.star
                              : Icons.star_border,
                          color: Colors.orange,
                          size: 32,
                        ),
                      );
                    }),
                  ),

                  TextField(
                    controller: commentController,
                    maxLines: 3,
                    decoration: const InputDecoration(
                      labelText: 'Comment (optional)',
                      border: OutlineInputBorder(),
                    ),
                  ),
                ],
              ),
              actions: [
                TextButton(
                  onPressed: () =>
                      Navigator.pop(context, false),
                  child: const Text('Later'),
                ),
                ElevatedButton(
                  onPressed: () =>
                      Navigator.pop(context, true),
                  child: const Text('Submit Rating'),
                ),
              ],
            );
          },
        );
      },
    );

    if (result != true) {
      commentController.dispose();
      return;
    }

    setState(() {
      isRating = true;
    });

    try {
      await ApiService.rateDriver(
        bookingId: widget.bookingId,
        stars: selectedStars,
        comment: commentController.text.trim(),
      );

      commentController.dispose();

      if (!mounted) return;

      setState(() {
        isRating = false;
      });

      showMessage('Thank you for rating your driver!');
    } catch (e) {
      commentController.dispose();

      if (!mounted) return;

      setState(() {
        isRating = false;
      });

      showMessage(e.toString());
    }
  }

  // --------------------------------------------------
  // COMMON WIDGETS
  // --------------------------------------------------

  void showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  Widget sectionTitle(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12, top: 12),
      child: Text(
        title,
        style: const TextStyle(
          fontSize: 17,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }

  Widget detailRow(
    String title,
    String value, {
    IconData? icon,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 15),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (icon != null) ...[
            Icon(
              icon,
              color: const Color(0xFF174EA6),
              size: 20,
            ),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: Colors.grey,
                    fontSize: 12,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String formatDate(dynamic value) {
    if (value == null) return '-';

    final date = DateTime.tryParse(value.toString());

    if (date == null) return value.toString();

    final local = date.toLocal();

    final day = local.day.toString().padLeft(2, '0');
    final month = local.month.toString().padLeft(2, '0');

    final hour = local.hour % 12 == 0
        ? 12
        : local.hour % 12;

    final minute = local.minute.toString().padLeft(2, '0');

    final period = local.hour >= 12 ? 'PM' : 'AM';

    return '$day/$month/${local.year} • $hour:$minute $period';
  }

  Widget informationCard({
    required Widget child,
  }) {
    return Card(
      color: Colors.white,
      elevation: 1,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: child,
      ),
    );
  }

  // --------------------------------------------------
  // MAIN SCREEN
  // --------------------------------------------------

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF5F6FA),

      appBar: AppBar(
        title: const Text(
          'Booking Details',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
        actions: [
          IconButton(
            onPressed: loadBooking,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),

      body: isLoading
          ? const Center(
              child: CircularProgressIndicator(),
            )
          : booking == null
              ? const Center(
                  child: Text('Booking details unavailable.'),
                )
              : RefreshIndicator(
                  onRefresh: loadBooking,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      // STATUS CARD

                      Container(
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          color: statusColor,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Column(
                          crossAxisAlignment:
                              CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'BOOKING STATUS',
                              style: TextStyle(
                                color: Colors.white70,
                                fontSize: 12,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              statusText,
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 22,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Booking Code: ${booking!['bookingCode'] ?? '-'}',
                              style: const TextStyle(
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                      ),

                      // TRIP DETAILS

                      sectionTitle('Trip Information'),

                      informationCard(
                        child: Column(
                          children: [
                            detailRow(
                              'Service Type',
                              booking!['type']?.toString() ?? '-',
                              icon: Icons.directions_car,
                            ),
                            detailRow(
                              'Scheduled Date & Time',
                              formatDate(booking!['scheduledAt']),
                              icon: Icons.calendar_month,
                            ),
                            detailRow(
                              'Pickup Location',
                              booking!['pickupAddress']?.toString() ?? '-',
                              icon: Icons.my_location,
                            ),
                            if (booking!['dropAddress'] != null)
                              detailRow(
                                'Drop Location',
                                booking!['dropAddress'].toString(),
                                icon: Icons.location_on,
                              ),
                          ],
                        ),
                      ),

                      // FARE DETAILS

                      sectionTitle('Fare Information'),

                      informationCard(
                        child: Column(
                          children: [
                            detailRow(
                              'Estimated Fare',
                              '₹${booking!['estimatedFare'] ?? 0}',
                              icon: Icons.calculate,
                            ),
                            detailRow(
                              'Final Fare',
                              booking!['finalFare'] == null
                                  ? 'Not available yet'
                                  : '₹${booking!['finalFare']}',
                              icon: Icons.currency_rupee,
                            ),
                          ],
                        ),
                      ),

                      // TRIP OTP

                      sectionTitle('Trip Verification'),

                      informationCard(
                        child: Column(
                          crossAxisAlignment:
                              CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Your Trip OTP',
                              style: TextStyle(
                                color: Colors.grey,
                                fontSize: 12,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              booking!['tripOtp']?.toString() ?? '------',
                              style: const TextStyle(
                                fontSize: 30,
                                fontWeight: FontWeight.bold,
                                letterSpacing: 5,
                                color: Color(0xFF174EA6),
                              ),
                            ),
                            const SizedBox(height: 8),
                            const Text(
                              'Share this OTP with your driver when starting the trip.',
                              style: TextStyle(
                                color: Colors.grey,
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ),

                      // CANCEL BUTTON

                      if (canCancel) ...[
                        const SizedBox(height: 20),
                        OutlinedButton.icon(
                          onPressed:
                              isCancelling ? null : cancelBooking,
                          icon: isCancelling
                              ? const SizedBox(
                                  height: 18,
                                  width: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                )
                              : const Icon(Icons.cancel),
                          label: Text(
                            isCancelling
                                ? 'Cancelling...'
                                : 'Cancel Booking',
                          ),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: Colors.red,
                            side: const BorderSide(color: Colors.red),
                            minimumSize: const Size.fromHeight(50),
                          ),
                        ),
                      ],

                      // RATE DRIVER

                      if (canRate) ...[
                        const SizedBox(height: 15),
                        ElevatedButton.icon(
                          onPressed: isRating ? null : rateDriver,
                          icon: const Icon(Icons.star),
                          label: Text(
                            isRating ? 'Submitting...' : 'Rate Driver',
                          ),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.orange,
                            foregroundColor: Colors.white,
                            minimumSize: const Size.fromHeight(50),
                          ),
                        ),
                      ],

                      const SizedBox(height: 30),
                    ],
                  ),
                ),
    );
  }
}
