
import 'dart:async';
import 'package:flutter/material.dart';

import 'api_service.dart';

class TrackingScreen extends StatefulWidget {
  final String bookingId;

  const TrackingScreen({
    super.key,
    required this.bookingId,
  });

  @override
  State<TrackingScreen> createState() => _TrackingScreenState();
}

class _TrackingScreenState extends State<TrackingScreen> {
  Map<String, dynamic>? trackingData;

  bool isLoading = true;
  bool isRefreshing = false;
  String? errorMessage;

  Timer? refreshTimer;

  @override
  void initState() {
    super.initState();
    loadTracking();

    refreshTimer = Timer.periodic(
      const Duration(seconds: 10),
      (_) => loadTracking(background: true),
    );
  }

  @override
  void dispose() {
    refreshTimer?.cancel();
    super.dispose();
  }

  // --------------------------------------------------
  // LOAD TRACKING DATA
  // --------------------------------------------------

  Future<void> loadTracking({bool background = false}) async {
    if (!background && mounted) {
      setState(() {
        isLoading = true;
        errorMessage = null;
      });
    } else if (mounted) {
      setState(() {
        isRefreshing = true;
      });
    }

    try {
      final result = await ApiService.getTracking(widget.bookingId);

      if (!mounted) return;

      setState(() {
        trackingData = Map<String, dynamic>.from(result);
        isLoading = false;
        isRefreshing = false;
        errorMessage = null;
      });
    } catch (e) {
      if (!mounted) return;

      setState(() {
        isLoading = false;
        isRefreshing = false;

        if (trackingData == null) {
          errorMessage = e.toString();
        }
      });
    }
  }

  // --------------------------------------------------
  // STATUS
  // --------------------------------------------------

  String get status =>
      trackingData?['status']?.toString() ?? 'Unknown';

  bool get driverAssigned =>
      trackingData?['driverAssigned'] == true;

  Map<String, dynamic>? get driver {
    final value = trackingData?['driver'];

    if (value is Map) {
      return Map<String, dynamic>.from(value);
    }

    return null;
  }

  String get statusText {
    switch (status) {
      case 'Searching':
      case 'Requested':
        return 'Finding your driver';
      case 'Assigned':
        return 'Driver assigned';
      case 'DriverArrived':
        return 'Driver has arrived';
      case 'Started':
        return 'Your trip is in progress';
      case 'Completed':
        return 'Trip completed';
      case 'CancelledByCustomer':
      case 'CancelledByDriver':
      case 'CancelledByAdmin':
        return 'Booking cancelled';
      case 'NoDriverFound':
        return 'No driver found';
      default:
        return status;
    }
  }

  Color get statusColor {
    switch (status) {
      case 'Searching':
      case 'Requested':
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

  IconData get statusIcon {
    switch (status) {
      case 'Searching':
      case 'Requested':
        return Icons.search;
      case 'Assigned':
        return Icons.person_pin_circle;
      case 'DriverArrived':
        return Icons.directions_car;
      case 'Started':
        return Icons.route;
      case 'Completed':
        return Icons.check_circle;
      default:
        return Icons.info_outline;
    }
  }

  // --------------------------------------------------
  // FORMAT LOCATION
  // --------------------------------------------------

  String coordinateText(dynamic value) {
    if (value == null) return 'Not available';

    final number = double.tryParse(value.toString());

    if (number == null) return 'Not available';

    return number.toStringAsFixed(6);
  }

  String formatLocationTime(dynamic value) {
    if (value == null) return 'Location not updated yet';

    final date = DateTime.tryParse(value.toString());

    if (date == null) return 'Location time unavailable';

    final local = date.toLocal();

    final hour = local.hour % 12 == 0 ? 12 : local.hour % 12;
    final minute = local.minute.toString().padLeft(2, '0');
    final period = local.hour >= 12 ? 'PM' : 'AM';

    return 'Last updated: ${local.day}/${local.month}/${local.year} '
        '$hour:$minute $period';
  }

  // --------------------------------------------------
  // COMMON WIDGETS
  // --------------------------------------------------

  Widget statusCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: statusColor,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            statusIcon,
            color: Colors.white,
            size: 35,
          ),
          const SizedBox(height: 14),
          Text(
            statusText,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 21,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Booking: ${trackingData?['bookingCode'] ?? '-'}',
            style: const TextStyle(color: Colors.white),
          ),
        ],
      ),
    );
  }

  Widget informationCard({
    required Widget child,
  }) {
    return Card(
      elevation: 1,
      color: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(15),
      ),
      child: Padding(
        padding: const EdgeInsets.all(17),
        child: child,
      ),
    );
  }

  Widget detailRow(
    String label,
    String value, {
    IconData? icon,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (icon != null) ...[
            Icon(
              icon,
              size: 20,
              color: const Color(0xFF174EA6),
            ),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    color: Colors.grey,
                    fontSize: 12,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // --------------------------------------------------
  // DRIVER INFORMATION
  // --------------------------------------------------

  Widget driverCard() {
    if (!driverAssigned || driver == null) {
      return informationCard(
        child: Column(
          children: [
            const Icon(
              Icons.person_search,
              size: 55,
              color: Colors.orange,
            ),
            const SizedBox(height: 12),
            const Text(
              'Looking for a Driver',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 17,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'We are searching for an available driver. '
              'Driver information will appear here once assigned.',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey),
            ),
            const SizedBox(height: 15),
            OutlinedButton.icon(
              onPressed: () => loadTracking(),
              icon: const Icon(Icons.refresh),
              label: const Text('Check Again'),
            ),
          ],
        ),
      );
    }

    final rating = driver!['ratingAverage'] ?? 0;
    final totalRides = driver!['totalRides'] ?? 0;

    return informationCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(
                Icons.verified_user,
                color: Colors.green,
              ),
              SizedBox(width: 9),
              Text(
                'Driver Assigned',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const Divider(height: 25),
          detailRow(
            'Driver Rating',
            '$rating / 5',
            icon: Icons.star,
          ),
          detailRow(
            'Completed Rides',
            '$totalRides',
            icon: Icons.directions_car,
          ),
        ],
      ),
    );
  }

  // --------------------------------------------------
  // DRIVER LOCATION
  // --------------------------------------------------

  Widget locationCard() {
    if (!driverAssigned || driver == null) {
      return const SizedBox.shrink();
    }

    final latitude = driver!['latitude'];
    final longitude = driver!['longitude'];

    final hasLocation = latitude != null && longitude != null;

    return informationCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(
                Icons.location_on,
                color: Color(0xFF174EA6),
              ),
              SizedBox(width: 9),
              Text(
                'Driver Location',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const Divider(height: 25),

          if (!hasLocation)
            const Text(
              'Driver location is not available yet.',
              style: TextStyle(color: Colors.grey),
            )
          else ...[
            detailRow(
              'Latitude',
              coordinateText(latitude),
            ),
            detailRow(
              'Longitude',
              coordinateText(longitude),
            ),
          ],

          Text(
            formatLocationTime(driver!['lastLocationAt']),
            style: const TextStyle(
              color: Colors.grey,
              fontSize: 12,
            ),
          ),

          const SizedBox(height: 12),

          const Text(
            'Location updates are checked automatically every 10 seconds.',
            style: TextStyle(
              color: Colors.grey,
              fontSize: 12,
            ),
          ),
        ],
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
          'Live Driver Tracking',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
        actions: [
          IconButton(
            onPressed: () => loadTracking(),
            icon: const Icon(Icons.refresh),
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
                          color: Colors.red,
                          size: 50,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          errorMessage!,
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 15),
                        ElevatedButton(
                          onPressed: () => loadTracking(),
                          child: const Text('Try Again'),
                        ),
                      ],
                    ),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: loadTracking,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      statusCard(),

                      const SizedBox(height: 22),

                      const Text(
                        'Driver Information',
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                        ),
                      ),

                      const SizedBox(height: 10),

                      driverCard(),

                      if (driverAssigned) ...[
                        const SizedBox(height: 18),
                        const Text(
                          'Live Location',
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 10),
                        locationCard(),
                      ],

                      const SizedBox(height: 18),

                      if (isRefreshing)
                        const Center(
                          child: Padding(
                            padding: EdgeInsets.all(8),
                            child: Text(
                              'Updating tracking information...',
                              style: TextStyle(
                                color: Colors.grey,
                                fontSize: 12,
                              ),
                            ),
                          ),
                        ),

                      const SizedBox(height: 20),
                    ],
                  ),
                ),
    );
  }
}
