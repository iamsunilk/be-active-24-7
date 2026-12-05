
import 'package:flutter/material.dart';
import 'api_service.dart';

class VehiclesScreen extends StatefulWidget {
  const VehiclesScreen({super.key});

  @override
  State<VehiclesScreen> createState() => _VehiclesScreenState();
}

class _VehiclesScreenState extends State<VehiclesScreen> {
  List<dynamic> vehicles = [];
  bool isLoading = true;
  String? errorMessage;

  @override
  void initState() {
    super.initState();
    loadVehicles();
  }

  Future<void> loadVehicles() async {
    setState(() {
      isLoading = true;
      errorMessage = null;
    });

    try {
      final result = await ApiService.getVehicles();

      if (!mounted) return;

      setState(() {
        vehicles = result;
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

  Future<void> showVehicleForm({Map<String, dynamic>? vehicle}) async {
    final brandController = TextEditingController(
      text: vehicle?['brand']?.toString() ?? '',
    );

    final modelController = TextEditingController(
      text: vehicle?['model']?.toString() ?? '',
    );

    final plateController = TextEditingController(
      text: vehicle?['plateNumber']?.toString() ?? '',
    );

    String transmission =
        vehicle?['transmission']?.toString() ?? 'Manual';

    bool isDefault = vehicle?['isDefault'] == true;
    bool isSaving = false;

    final formKey = GlobalKey<FormState>();

    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dialogContext) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              title: Text(
                vehicle == null ? 'Add Vehicle' : 'Edit Vehicle',
              ),
              content: SingleChildScrollView(
                child: Form(
                  key: formKey,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      TextFormField(
                        controller: brandController,
                        decoration: const InputDecoration(
                          labelText: 'Vehicle Brand',
                          hintText: 'Example: Hyundai',
                          prefixIcon: Icon(Icons.directions_car),
                          border: OutlineInputBorder(),
                        ),
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return 'Enter vehicle brand';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 14),

                      TextFormField(
                        controller: modelController,
                        decoration: const InputDecoration(
                          labelText: 'Vehicle Model',
                          hintText: 'Example: Creta',
                          prefixIcon: Icon(Icons.car_rental),
                          border: OutlineInputBorder(),
                        ),
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return 'Enter vehicle model';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 14),

                      TextFormField(
                        controller: plateController,
                        textCapitalization: TextCapitalization.characters,
                        decoration: const InputDecoration(
                          labelText: 'Registration Number',
                          hintText: 'TN01AB1234',
                          prefixIcon: Icon(Icons.confirmation_number),
                          border: OutlineInputBorder(),
                        ),
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return 'Enter registration number';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 14),

                      DropdownButtonFormField<String>(
                        value: transmission,
                        decoration: const InputDecoration(
                          labelText: 'Transmission',
                          prefixIcon: Icon(Icons.settings),
                          border: OutlineInputBorder(),
                        ),
                        items: const [
                          DropdownMenuItem(
                            value: 'Manual',
                            child: Text('Manual'),
                          ),
                          DropdownMenuItem(
                            value: 'Automatic',
                            child: Text('Automatic'),
                          ),
                        ],
                        onChanged: (value) {
                          if (value != null) {
                            setDialogState(() {
                              transmission = value;
                            });
                          }
                        },
                      ),
                      const SizedBox(height: 8),

                      CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Set as default vehicle'),
                        value: isDefault,
                        onChanged: (value) {
                          setDialogState(() {
                            isDefault = value ?? false;
                          });
                        },
                      ),
                    ],
                  ),
                ),
              ),
              actions: [
                TextButton(
                  onPressed: isSaving
                      ? null
                      : () => Navigator.pop(dialogContext),
                  child: const Text('Cancel'),
                ),
                ElevatedButton(
                  onPressed: isSaving
                      ? null
                      : () async {
                          if (!formKey.currentState!.validate()) {
                            return;
                          }

                          setDialogState(() {
                            isSaving = true;
                          });

                          try {
                            if (vehicle == null) {
                              await ApiService.addVehicle(
                                brand: brandController.text.trim(),
                                model: modelController.text.trim(),
                                plateNumber:
                                    plateController.text.trim().toUpperCase(),
                                transmission: transmission,
                                isDefault: isDefault,
                              );
                            } else {
                              await ApiService.updateVehicle(
                                id: vehicle['id'].toString(),
                                brand: brandController.text.trim(),
                                model: modelController.text.trim(),
                                plateNumber:
                                    plateController.text.trim().toUpperCase(),
                                transmission: transmission,
                                isDefault: isDefault,
                              );
                            }

                            if (!dialogContext.mounted) return;

                            Navigator.pop(dialogContext);

                            await loadVehicles();

                            if (!mounted) return;

                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  vehicle == null
                                      ? 'Vehicle added successfully'
                                      : 'Vehicle updated successfully',
                                ),
                                backgroundColor: Colors.green,
                              ),
                            );
                          } catch (e) {
                            setDialogState(() {
                              isSaving = false;
                            });

                            if (!dialogContext.mounted) return;

                            ScaffoldMessenger.of(dialogContext).showSnackBar(
                              SnackBar(
                                content: Text(e.toString()),
                                backgroundColor: Colors.red,
                              ),
                            );
                          }
                        },
                  child: isSaving
                      ? const SizedBox(
                          height: 18,
                          width: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : Text(vehicle == null ? 'Add Vehicle' : 'Save'),
                ),
              ],
            );
          },
        );
      },
    );

    brandController.dispose();
    modelController.dispose();
    plateController.dispose();
  }

  Future<void> deleteVehicle(Map<String, dynamic> vehicle) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Delete Vehicle?'),
          content: Text(
            'Are you sure you want to delete '
            '${vehicle['brand']} ${vehicle['model']}?',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.red,
                foregroundColor: Colors.white,
              ),
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Delete'),
            ),
          ],
        );
      },
    );

    if (confirm != true) return;

    try {
      await ApiService.deleteVehicle(vehicle['id'].toString());

      await loadVehicles();

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Vehicle deleted successfully'),
          backgroundColor: Colors.green,
        ),
      );
    } catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  Widget vehicleCard(Map<String, dynamic> vehicle) {
    final brand = vehicle['brand']?.toString() ?? '';
    final model = vehicle['model']?.toString() ?? '';
    final plate = vehicle['plateNumber']?.toString() ?? '';
    final transmission = vehicle['transmission']?.toString() ?? '';
    final isDefault = vehicle['isDefault'] == true;

    return Card(
      margin: const EdgeInsets.only(bottom: 14),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            Row(
              children: [
                Container(
                  height: 54,
                  width: 54,
                  decoration: BoxDecoration(
                    color: const Color(0xFFE8F0FE),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(
                    Icons.directions_car,
                    color: Color(0xFF174EA6),
                    size: 30,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '$brand $model',
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        plate,
                        style: const TextStyle(
                          color: Colors.black54,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
                if (isDefault)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 9,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.green.shade50,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Text(
                      'DEFAULT',
                      style: TextStyle(
                        color: Colors.green,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
              ],
            ),
            const Divider(height: 26),
            Row(
              children: [
                const Icon(
                  Icons.settings,
                  size: 18,
                  color: Colors.grey,
                ),
                const SizedBox(width: 7),
                Text(
                  transmission,
                  style: const TextStyle(color: Colors.black54),
                ),
                const Spacer(),
                TextButton.icon(
                  onPressed: () => showVehicleForm(vehicle: vehicle),
                  icon: const Icon(Icons.edit, size: 17),
                  label: const Text('Edit'),
                ),
                TextButton.icon(
                  onPressed: () => deleteVehicle(vehicle),
                  icon: const Icon(
                    Icons.delete_outline,
                    size: 17,
                    color: Colors.red,
                  ),
                  label: const Text(
                    'Delete',
                    style: TextStyle(color: Colors.red),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF6F7FB),
      appBar: AppBar(
        title: const Text(
          'My Vehicles',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
        actions: [
          IconButton(
            onPressed: loadVehicles,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => showVehicleForm(),
        backgroundColor: const Color(0xFF174EA6),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add),
        label: const Text('Add Vehicle'),
      ),
      body: RefreshIndicator(
        onRefresh: loadVehicles,
        child: isLoading
            ? const Center(child: CircularProgressIndicator())
            : errorMessage != null
                ? ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    children: [
                      const SizedBox(height: 130),
                      const Icon(
                        Icons.error_outline,
                        color: Colors.red,
                        size: 55,
                      ),
                      const SizedBox(height: 12),
                      Center(
                        child: Text(
                          errorMessage!,
                          textAlign: TextAlign.center,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Center(
                        child: ElevatedButton(
                          onPressed: loadVehicles,
                          child: const Text('Try Again'),
                        ),
                      ),
                    ],
                  )
                : vehicles.isEmpty
                    ? ListView(
                        physics: const AlwaysScrollableScrollPhysics(),
                        children: [
                          const SizedBox(height: 110),
                          const Icon(
                            Icons.directions_car_outlined,
                            size: 75,
                            color: Colors.grey,
                          ),
                          const SizedBox(height: 18),
                          const Center(
                            child: Text(
                              'No vehicles added yet',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          const Center(
                            child: Text(
                              'Add your vehicle to book a driver.',
                              style: TextStyle(color: Colors.grey),
                            ),
                          ),
                        ],
                      )
                    : ListView(
                        padding: const EdgeInsets.fromLTRB(16, 18, 16, 100),
                        physics: const AlwaysScrollableScrollPhysics(),
                        children: [
                          Text(
                            '${vehicles.length} saved vehicle(s)',
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: Colors.black54,
                            ),
                          ),
                          const SizedBox(height: 14),
                          ...vehicles.map(
                            (item) => vehicleCard(
                              Map<String, dynamic>.from(item as Map),
                            ),
                          ),
                        ],
                      ),
      ),
    );
  }
}
