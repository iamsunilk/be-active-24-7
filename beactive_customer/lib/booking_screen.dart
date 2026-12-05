
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';

import 'api_service.dart';

class BookingScreen extends StatefulWidget {
  const BookingScreen({super.key});

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  final _formKey = GlobalKey<FormState>();

  final TextEditingController _pickupController =
      TextEditingController();

  final TextEditingController _dropController =
      TextEditingController();

  List<dynamic> vehicles = [];

  Map<String, dynamic>? selectedVehicle;
  Map<String, dynamic>? pickupLocation;
  Map<String, dynamic>? dropLocation;

  String bookingType = 'Hourly';

  DateTime scheduledDate =
      DateTime.now().add(const Duration(hours: 2));

  TimeOfDay scheduledTime = TimeOfDay.fromDateTime(
    DateTime.now().add(const Duration(hours: 2)),
  );

  int bookedHours = 2;
  int bookedDays = 1;

  Map<String, dynamic>? fareEstimate;

  bool isLoading = true;
  bool isEstimating = false;
  bool isBooking = false;

  String? errorMessage;

  @override
  void initState() {
    super.initState();
    loadVehicles();
  }

  @override
  void dispose() {
    _pickupController.dispose();
    _dropController.dispose();
    super.dispose();
  }

  DateTime get bookingDateTime {
    return DateTime(
      scheduledDate.year,
      scheduledDate.month,
      scheduledDate.day,
      scheduledTime.hour,
      scheduledTime.minute,
    );
  }

  bool get needsDropLocation {
    return bookingType == 'OneWayDrop' ||
        bookingType == 'RoundTrip' ||
        bookingType == 'Outstation';
  }

  bool get needsHours {
    return bookingType == 'Hourly' ||
        bookingType == 'RoundTrip';
  }

  bool get needsDays {
    return bookingType == 'Daily' ||
        bookingType == 'Outstation';
  }

  // --------------------------------------------------
  // LOAD CUSTOMER VEHICLES
  // --------------------------------------------------

  Future<void> loadVehicles() async {
    try {
      final result = await ApiService.getVehicles();

      if (!mounted) return;

      setState(() {
        vehicles = result;

        if (vehicles.isNotEmpty) {
          final defaultVehicles = vehicles.where(
            (v) => v['isDefault'] == true,
          );

          selectedVehicle = defaultVehicles.isNotEmpty
              ? Map<String, dynamic>.from(defaultVehicles.first)
              : Map<String, dynamic>.from(vehicles.first);
        }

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
  // LOCATION SEARCH API
  // --------------------------------------------------

  Future<List<dynamic>> searchLocations(String query) async {
    final uri = Uri.parse(
      '${ApiService.baseUrl}/geo/search',
    ).replace(
      queryParameters: {'q': query},
    );

    final response = await http.get(uri);

    if (response.statusCode != 200) {
      throw Exception('Unable to search locations.');
    }

    final data = jsonDecode(response.body);

    return List<dynamic>.from(data);
  }

  // --------------------------------------------------
  // LOCATION AUTOCOMPLETE
  // --------------------------------------------------

  Future<void> selectLocation({
    required bool isPickup,
  }) async {
    final controller = TextEditingController();

    List<dynamic> results = [];

    bool searching = false;
    String? searchError;

    Timer? debounce;
    int searchVersion = 0;

    await showDialog<void>(
      context: context,
      builder: (dialogContext) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            Future<void> search(String query) async {
              final version = ++searchVersion;

              if (query.trim().length < 3) {
                setDialogState(() {
                  results = [];
                  searching = false;
                  searchError = null;
                });
                return;
              }

              setDialogState(() {
                searching = true;
                searchError = null;
              });

              try {
                final found = await searchLocations(query.trim());

                if (!dialogContext.mounted ||
                    version != searchVersion) {
                  return;
                }

                setDialogState(() {
                  results = found;
                  searching = false;
                });
              } catch (e) {
                if (!dialogContext.mounted ||
                    version != searchVersion) {
                  return;
                }

                setDialogState(() {
                  searching = false;
                  searchError =
                      'Unable to search. Please try again.';
                });
              }
            }

            return AlertDialog(
              title: Text(
                isPickup
                    ? 'Search Pickup Location'
                    : 'Search Drop Location',
              ),
              content: SizedBox(
                width: 450,
                height: 400,
                child: Column(
                  children: [
                    TextField(
                      controller: controller,
                      autofocus: true,
                      decoration: const InputDecoration(
                        hintText: 'Enter area, street or landmark',
                        prefixIcon: Icon(Icons.search),
                        border: OutlineInputBorder(),
                      ),
                      onChanged: (value) {
                        debounce?.cancel();

                        debounce = Timer(
                          const Duration(milliseconds: 600),
                          () => search(value),
                        );
                      },
                    ),

                    const SizedBox(height: 12),

                    if (searching)
                      const LinearProgressIndicator(),

                    if (searchError != null)
                      Padding(
                        padding: const EdgeInsets.all(12),
                        child: Text(
                          searchError!,
                          style: const TextStyle(color: Colors.red),
                        ),
                      ),

                    Expanded(
                      child: results.isEmpty
                          ? Center(
                              child: Text(
                                controller.text.length < 3
                                    ? 'Type at least 3 characters'
                                    : searching
                                        ? 'Searching locations...'
                                        : 'No locations found',
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                  color: Colors.grey,
                                ),
                              ),
                            )
                          : ListView.separated(
                              itemCount: results.length,
                              separatorBuilder: (_, __) =>
                                  const Divider(height: 1),
                              itemBuilder: (context, index) {
                                final item =
                                    Map<String, dynamic>.from(
                                  results[index] as Map,
                                );

                                return ListTile(
                                  leading: const Icon(
                                    Icons.location_on,
                                    color: Color(0xFF174EA6),
                                  ),
                                  title: Text(
                                    item['display_name']?.toString() ??
                                        '',
                                    maxLines: 3,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  onTap: () {
                                    Navigator.pop(dialogContext);

                                    setState(() {
                                      if (isPickup) {
                                        pickupLocation = item;
                                        _pickupController.text =
                                            item['display_name'].toString();
                                      } else {
                                        dropLocation = item;
                                        _dropController.text =
                                            item['display_name'].toString();
                                      }

                                      fareEstimate = null;
                                    });
                                  },
                                );
                              },
                            ),
                    ),
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(dialogContext),
                  child: const Text('Close'),
                ),
              ],
            );
          },
        );
      },
    );

    debounce?.cancel();
    controller.dispose();
  }

  // --------------------------------------------------
  // DATE AND TIME
  // --------------------------------------------------

  Future<void> chooseDate() async {
    final selected = await showDatePicker(
      context: context,
      initialDate: scheduledDate,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(
        const Duration(days: 365),
      ),
    );

    if (selected != null) {
      setState(() {
        scheduledDate = selected;
        fareEstimate = null;
      });
    }
  }

  Future<void> chooseTime() async {
    final selected = await showTimePicker(
      context: context,
      initialTime: scheduledTime,
    );

    if (selected != null) {
      setState(() {
        scheduledTime = selected;
        fareEstimate = null;
      });
    }
  }

  // --------------------------------------------------
  // LOCATION COORDINATES
  // --------------------------------------------------

  double getLocationCoordinate(
    Map<String, dynamic>? location,
    String key,
  ) {
    return double.tryParse(
          location?[key]?.toString() ?? '',
        ) ??
        0;
  }

  // --------------------------------------------------
  // FARE ESTIMATE
  // --------------------------------------------------

  Future<void> estimateFare() async {
    if (!_formKey.currentState!.validate()) return;

    if (selectedVehicle == null) {
      showMessage('Please select a vehicle.');
      return;
    }

    if (pickupLocation == null) {
      showMessage('Please select a pickup location.');
      return;
    }

    if (needsDropLocation && dropLocation == null) {
      showMessage('Please select a drop location.');
      return;
    }

    if (bookingDateTime.isBefore(DateTime.now())) {
      showMessage('Please select a future booking time.');
      return;
    }

    setState(() {
      isEstimating = true;
      fareEstimate = null;
    });

    try {
      final result = await ApiService.estimateFare(
        type: bookingType,
        pickupLat: getLocationCoordinate(
          pickupLocation,
          'lat',
        ),
        pickupLng: getLocationCoordinate(
          pickupLocation,
          'lon',
        ),
        dropLat: needsDropLocation
            ? getLocationCoordinate(dropLocation, 'lat')
            : null,
        dropLng: needsDropLocation
            ? getLocationCoordinate(dropLocation, 'lon')
            : null,
        dropAddress: needsDropLocation
            ? _dropController.text.trim()
            : null,
        bookedHours: needsHours ? bookedHours : null,
        bookedDays: needsDays ? bookedDays : null,
        scheduledAt: bookingDateTime,
      );

      if (!mounted) return;

      setState(() {
        fareEstimate = result;
        isEstimating = false;
      });
    } catch (e) {
      if (!mounted) return;

      setState(() {
        isEstimating = false;
      });

      showMessage(e.toString());
    }
  }

  // --------------------------------------------------
  // CONFIRM BOOKING
  // --------------------------------------------------

  Future<void> confirmBooking() async {
    if (fareEstimate == null || selectedVehicle == null) return;

    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Confirm Booking'),
          content: Text(
            'Vehicle: ${selectedVehicle!['brand']} '
            '${selectedVehicle!['model']}\n\n'
            'Service: $bookingType\n\n'
            'Pickup: ${_pickupController.text}\n\n'
            'Estimated Fare: ₹${fareEstimate!['estimatedFare']}',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Go Back'),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Confirm'),
            ),
          ],
        );
      },
    );

    if (confirm != true) return;

    setState(() {
      isBooking = true;
    });

    try {
      final result = await ApiService.createBooking(
        vehicleId: selectedVehicle!['id'].toString(),
        type: bookingType,
        pickupAddress: _pickupController.text.trim(),
        pickupLat: getLocationCoordinate(pickupLocation, 'lat'),
        pickupLng: getLocationCoordinate(pickupLocation, 'lon'),
        dropAddress: needsDropLocation
            ? _dropController.text.trim()
            : null,
        dropLat: needsDropLocation
            ? getLocationCoordinate(dropLocation, 'lat')
            : null,
        dropLng: needsDropLocation
            ? getLocationCoordinate(dropLocation, 'lon')
            : null,
        scheduledAt: bookingDateTime,
        bookedHours: needsHours ? bookedHours : null,
        bookedDays: needsDays ? bookedDays : null,
      );

      if (!mounted) return;

      setState(() {
        isBooking = false;
      });

      await showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (context) {
          return AlertDialog(
            icon: const Icon(
              Icons.check_circle,
              color: Colors.green,
              size: 55,
            ),
            title: const Text('Booking Successful!'),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Your driver booking request has been created.',
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 14),
                Text(
                  'Booking Code: ${result['bookingCode'] ?? '-'}',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Trip OTP: ${result['tripOtp'] ?? '-'}',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF174EA6),
                    fontSize: 18,
                  ),
                ),
              ],
            ),
            actions: [
              ElevatedButton(
                onPressed: () {
                  Navigator.pop(context);
                  Navigator.pop(context, true);
                },
                child: const Text('Done'),
              ),
            ],
          );
        },
      );
    } catch (e) {
      if (!mounted) return;

      setState(() {
        isBooking = false;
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

  Widget sectionTitle(String title, IconData icon) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          Icon(icon, color: const Color(0xFF174EA6)),
          const SizedBox(width: 9),
          Text(
            title,
            style: const TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }

  Widget locationField({
    required String title,
    required TextEditingController controller,
    required bool isPickup,
  }) {
    return InkWell(
      onTap: () => selectLocation(isPickup: isPickup),
      child: InputDecorator(
        decoration: InputDecoration(
          labelText: title,
          prefixIcon: Icon(
            isPickup ? Icons.my_location : Icons.location_on,
          ),
          suffixIcon: const Icon(Icons.search),
          border: const OutlineInputBorder(),
        ),
        child: Text(
          controller.text.isEmpty
              ? 'Tap to search location'
              : controller.text,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            color: controller.text.isEmpty
                ? Colors.grey
                : Colors.black87,
          ),
        ),
      ),
    );
  }

  // --------------------------------------------------
  // FARE DISPLAY
  // --------------------------------------------------

  Widget buildFareCard() {
    if (fareEstimate == null) {
      return const SizedBox.shrink();
    }

    return Card(
      color: const Color(0xFFEAF2FF),
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(15),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Fare Estimate',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 17,
              ),
            ),
            const SizedBox(height: 15),

            fareRow(
              'Estimated Distance',
              '${fareEstimate!['distanceKm'] ?? 0} km',
            ),

            fareRow(
              'Base Fare',
              '₹${fareEstimate!['baseFare'] ?? 0}',
            ),

            fareRow(
              'Night Charge',
              '₹${fareEstimate!['nightCharge'] ?? 0}',
            ),

            const Divider(height: 24),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Estimated Total',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  '₹${fareEstimate!['estimatedFare'] ?? 0}',
                  style: const TextStyle(
                    color: Color(0xFF174EA6),
                    fontWeight: FontWeight.bold,
                    fontSize: 22,
                  ),
                ),
              ],
            ),

            const SizedBox(height: 8),

            const Text(
              'Final fare may change according to the actual trip.',
              style: TextStyle(
                color: Colors.black54,
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget fareRow(String title, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(title),
          Text(value),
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
      backgroundColor: const Color(0xFFF6F7FB),

      appBar: AppBar(
        title: const Text(
          'Book a Driver',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
      ),

      body: isLoading
          ? const Center(
              child: CircularProgressIndicator(),
            )
          : errorMessage != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(errorMessage!),
                        const SizedBox(height: 12),
                        ElevatedButton(
                          onPressed: loadVehicles,
                          child: const Text('Try Again'),
                        ),
                      ],
                    ),
                  ),
                )
              : vehicles.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.directions_car_outlined,
                              size: 65,
                              color: Colors.grey,
                            ),
                            const SizedBox(height: 15),
                            const Text(
                              'Add a vehicle before booking.',
                              style: TextStyle(fontSize: 17),
                            ),
                            const SizedBox(height: 15),
                            ElevatedButton(
                              onPressed: () async {
                                await Navigator.pushNamed(
                                  context,
                                  '/vehicles',
                                );
                                loadVehicles();
                              },
                              child: const Text('Manage Vehicles'),
                            ),
                          ],
                        ),
                      ),
                    )
                  : Form(
                      key: _formKey,
                      child: ListView(
                        padding: const EdgeInsets.all(16),
                        children: [
                          // VEHICLE

                          sectionTitle(
                            'Select Your Vehicle',
                            Icons.directions_car,
                          ),

                          DropdownButtonFormField<String>(
                            value: selectedVehicle?['id']?.toString(),
                            decoration: const InputDecoration(
                              border: OutlineInputBorder(),
                              prefixIcon: Icon(Icons.car_rental),
                            ),
                            items: vehicles.map((item) {
                              final vehicle =
                                  Map<String, dynamic>.from(item as Map);

                              return DropdownMenuItem<String>(
                                value: vehicle['id'].toString(),
                                child: Text(
                                  '${vehicle['brand']} '
                                  '${vehicle['model']} '
                                  '(${vehicle['plateNumber']})',
                                  overflow: TextOverflow.ellipsis,
                                ),
                              );
                            }).toList(),
                            onChanged: (value) {
                              setState(() {
                                selectedVehicle =
                                    Map<String, dynamic>.from(
                                  vehicles.firstWhere(
                                    (v) => v['id'].toString() == value,
                                  ) as Map,
                                );
                                fareEstimate = null;
                              });
                            },
                          ),

                          const SizedBox(height: 25),

                          // BOOKING TYPE

                          sectionTitle(
                            'Choose Service',
                            Icons.miscellaneous_services,
                          ),

                          DropdownButtonFormField<String>(
                            value: bookingType,
                            decoration: const InputDecoration(
                              border: OutlineInputBorder(),
                              prefixIcon: Icon(Icons.schedule),
                            ),
                            items: const [
                              DropdownMenuItem(
                                value: 'Hourly',
                                child: Text('Hourly'),
                              ),
                              DropdownMenuItem(
                                value: 'OneWayDrop',
                                child: Text('One Way Drop'),
                              ),
                              DropdownMenuItem(
                                value: 'RoundTrip',
                                child: Text('Round Trip'),
                              ),
                              DropdownMenuItem(
                                value: 'Outstation',
                                child: Text('Outstation'),
                              ),
                              DropdownMenuItem(
                                value: 'Daily',
                                child: Text('Daily'),
                              ),
                            ],
                            onChanged: (value) {
                              if (value == null) return;

                              setState(() {
                                bookingType = value;
                                fareEstimate = null;
                              });
                            },
                          ),

                          if (needsHours) ...[
                            const SizedBox(height: 15),
                            DropdownButtonFormField<int>(
                              value: bookedHours,
                              decoration: const InputDecoration(
                                labelText: 'Booking Hours',
                                border: OutlineInputBorder(),
                              ),
                              items: List.generate(12, (index) {
                                final hours = index + 1;

                                return DropdownMenuItem(
                                  value: hours,
                                  child: Text('$hours hour(s)'),
                                );
                              }),
                              onChanged: (value) {
                                if (value == null) return;

                                setState(() {
                                  bookedHours = value;
                                  fareEstimate = null;
                                });
                              },
                            ),
                          ],

                          if (needsDays) ...[
                            const SizedBox(height: 15),
                            DropdownButtonFormField<int>(
                              value: bookedDays,
                              decoration: const InputDecoration(
                                labelText: 'Booking Days',
                                border: OutlineInputBorder(),
                              ),
                              items: List.generate(30, (index) {
                                final days = index + 1;

                                return DropdownMenuItem(
                                  value: days,
                                  child: Text('$days day(s)'),
                                );
                              }),
                              onChanged: (value) {
                                if (value == null) return;

                                setState(() {
                                  bookedDays = value;
                                  fareEstimate = null;
                                });
                              },
                            ),
                          ],

                          const SizedBox(height: 25),

                          // LOCATIONS

                          sectionTitle(
                            'Pickup & Drop',
                            Icons.location_on,
                          ),

                          locationField(
                            title: 'Pickup Location',
                            controller: _pickupController,
                            isPickup: true,
                          ),

                          if (needsDropLocation) ...[
                            const SizedBox(height: 15),
                            locationField(
                              title: 'Drop Location',
                              controller: _dropController,
                              isPickup: false,
                            ),
                          ],

                          const SizedBox(height: 25),

                          // DATE AND TIME

                          sectionTitle(
                            'Schedule Your Driver',
                            Icons.calendar_month,
                          ),

                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: chooseDate,
                                  icon: const Icon(Icons.calendar_today),
                                  label: Text(
                                    '${scheduledDate.day}/'
                                    '${scheduledDate.month}/'
                                    '${scheduledDate.year}',
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: chooseTime,
                                  icon: const Icon(Icons.access_time),
                                  label: Text(
                                    scheduledTime.format(context),
                                  ),
                                ),
                              ),
                            ],
                          ),

                          const SizedBox(height: 25),

                          // FARE BUTTON

                          OutlinedButton.icon(
                            onPressed:
                                isEstimating ? null : estimateFare,
                            icon: isEstimating
                                ? const SizedBox(
                                    height: 18,
                                    width: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                : const Icon(Icons.calculate),
                            label: Text(
                              isEstimating
                                  ? 'Calculating Fare...'
                                  : 'Get Fare Estimate',
                            ),
                            style: OutlinedButton.styleFrom(
                              minimumSize: const Size.fromHeight(52),
                            ),
                          ),

                          const SizedBox(height: 18),

                          buildFareCard(),

                          // CONFIRM BUTTON

                          if (fareEstimate != null) ...[
                            const SizedBox(height: 18),

                            ElevatedButton.icon(
                              onPressed:
                                  isBooking ? null : confirmBooking,
                              icon: isBooking
                                  ? const SizedBox(
                                      height: 18,
                                      width: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: Colors.white,
                                      ),
                                    )
                                  : const Icon(Icons.check_circle),
                              label: Text(
                                isBooking
                                    ? 'Creating Booking...'
                                    : 'Confirm Booking',
                              ),
                              style: ElevatedButton.styleFrom(
                                backgroundColor:
                                    const Color(0xFF174EA6),
                                foregroundColor: Colors.white,
                                minimumSize: const Size.fromHeight(54),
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
