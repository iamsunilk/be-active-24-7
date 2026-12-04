
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Switch,
} from "react-native";

import api from "../services/api";

type Vehicle = {
  id: string;
  brand: string;
  model: string;
  plateNumber: string;
  transmission: string;
  isDefault: boolean;
};

type Props = {
  onBack: () => void;
};

export default function VehiclesScreen({ onBack }: Props) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [transmission, setTransmission] = useState("Manual");
  const [isDefault, setIsDefault] = useState(false);

  const loadVehicles = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("/vehicles");

      const data = response.data;
      setVehicles(
        Array.isArray(data)
          ? data
          : data.items || data.data || data.results || []
      );
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Unable to load vehicles."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const resetForm = () => {
    setEditingId(null);
    setBrand("");
    setModel("");
    setPlateNumber("");
    setTransmission("Manual");
    setIsDefault(false);
  };

  const saveVehicle = async () => {
    if (!brand.trim() || !model.trim() || !plateNumber.trim()) {
      Alert.alert("Required", "Please complete all vehicle details.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        brand: brand.trim(),
        model: model.trim(),
        plateNumber: plateNumber.trim().toUpperCase(),
        transmission,
        isDefault,
      };

      if (editingId) {
        await api.put(`/vehicles/${editingId}`, payload);
      } else {
        await api.post("/vehicles", payload);
      }

      Alert.alert(
        "Success",
        editingId ? "Vehicle updated." : "Vehicle added."
      );

      resetForm();
      await loadVehicles();
    } catch (error: any) {
      Alert.alert(
        "Save failed",
        error.response?.data?.message ||
          error.response?.data?.title ||
          "Unable to save vehicle."
      );
    } finally {
      setSaving(false);
    }
  };

  const editVehicle = (vehicle: Vehicle) => {
    setEditingId(vehicle.id);
    setBrand(vehicle.brand || "");
    setModel(vehicle.model || "");
    setPlateNumber(vehicle.plateNumber || "");
    setTransmission(vehicle.transmission || "Manual");
    setIsDefault(Boolean(vehicle.isDefault));
  };

  const deleteVehicle = (vehicleId: string) => {
    Alert.alert(
      "Delete Vehicle",
      "Are you sure you want to delete this vehicle?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/vehicles/${vehicleId}`);
              await loadVehicles();
            } catch (error: any) {
              Alert.alert(
                "Delete failed",
                error.response?.data?.message ||
                  "Unable to delete vehicle."
              );
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={onBack}>
        <Text style={styles.back}>← Back to Home</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>My Vehicles</Text>
      <Text style={styles.subtitle}>
        Manage the vehicles you want our drivers to drive.
      </Text>

      <View style={styles.form}>
        <Text style={styles.formTitle}>
          {editingId ? "Edit Vehicle" : "Add New Vehicle"}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Car brand (e.g. Hyundai)"
          value={brand}
          onChangeText={setBrand}
        />

        <TextInput
          style={styles.input}
          placeholder="Car model (e.g. Creta)"
          value={model}
          onChangeText={setModel}
        />

        <TextInput
          style={styles.input}
          placeholder="Registration number"
          autoCapitalize="characters"
          value={plateNumber}
          onChangeText={setPlateNumber}
        />

        <Text style={styles.label}>Transmission</Text>

        <View style={styles.options}>
          {["Manual", "Automatic"].map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.option,
                transmission === item && styles.selectedOption,
              ]}
              onPress={() => setTransmission(item)}
            >
              <Text
                style={[
                  styles.optionText,
                  transmission === item && styles.selectedOptionText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.defaultRow}>
          <Text style={styles.label}>Set as default vehicle</Text>
          <Switch
            value={isDefault}
            onValueChange={setIsDefault}
            trackColor={{ false: "#ccc", true: "#0b9b70" }}
          />
        </View>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={saveVehicle}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {editingId ? "Update Vehicle" : "Save Vehicle"}
            </Text>
          )}
        </TouchableOpacity>

        {editingId && (
          <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
            <Text style={styles.cancelText}>Cancel Editing</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.sectionTitle}>Saved Vehicles</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#0b9b70" />
      ) : vehicles.length === 0 ? (
        <View style={styles.empty}>
          <Text style={{ fontSize: 40 }}>🚗</Text>
          <Text style={styles.vehicleTitle}>No vehicles added yet</Text>
        </View>
      ) : (
        vehicles.map((vehicle) => (
          <View key={vehicle.id} style={styles.vehicleCard}>
            <Text style={styles.carIcon}>🚘</Text>

            <View style={{ flex: 1 }}>
              <Text style={styles.vehicleTitle}>
                {vehicle.brand} {vehicle.model}
              </Text>
              <Text style={styles.vehicleText}>
                {vehicle.plateNumber}
              </Text>
              <Text style={styles.vehicleText}>
                {vehicle.transmission}
              </Text>

              {vehicle.isDefault && (
                <Text style={styles.defaultBadge}>Default Vehicle</Text>
              )}
            </View>

            <View style={styles.actions}>
              <TouchableOpacity onPress={() => editVehicle(vehicle)}>
                <Text style={styles.edit}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => deleteVehicle(vehicle.id)}>
                <Text style={styles.delete}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7f6" },
  content: { padding: 20, paddingBottom: 40 },
  back: { color: "#0b9b70", fontWeight: "bold", marginBottom: 20 },
  heading: { fontSize: 27, fontWeight: "bold", color: "#14232d" },
  subtitle: { color: "#68777d", marginTop: 7, marginBottom: 20 },
  form: { backgroundColor: "#fff", padding: 18, borderRadius: 15 },
  formTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 15 },
  input: {
    backgroundColor: "#f5f7f6",
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e0e5e2",
  },
  label: { fontWeight: "600", color: "#14232d" },
  options: { flexDirection: "row", gap: 10, marginTop: 10 },
  option: {
    flex: 1,
    padding: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
  },
  selectedOption: { backgroundColor: "#0b9b70", borderColor: "#0b9b70" },
  optionText: { color: "#14232d" },
  selectedOptionText: { color: "#fff", fontWeight: "bold" },
  defaultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
  },
  saveButton: {
    backgroundColor: "#0b9b70",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
  },
  buttonText: { color: "#fff", fontWeight: "bold" },
  cancelButton: { padding: 13, alignItems: "center" },
  cancelText: { color: "#d94141", fontWeight: "bold" },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 25,
    marginBottom: 12,
    color: "#14232d",
  },
  empty: {
    backgroundColor: "#fff",
    padding: 25,
    borderRadius: 14,
    alignItems: "center",
  },
  vehicleCard: {
    backgroundColor: "#fff",
    padding: 17,
    borderRadius: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  carIcon: { fontSize: 32 },
  vehicleTitle: { fontSize: 16, fontWeight: "bold", color: "#14232d" },
  vehicleText: { color: "#68777d", marginTop: 4 },
  defaultBadge: {
    color: "#0b9b70",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 5,
  },
  actions: { gap: 12 },
  edit: { color: "#1769aa", fontWeight: "bold" },
  delete: { color: "#d94141", fontWeight: "bold" },
});
