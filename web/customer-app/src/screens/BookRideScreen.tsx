
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from "react-native";
import * as Location from "expo-location";
import api from "../services/api";

type Vehicle = {
  id: string;
  brand: string;
  model: string;
  plateNumber: string;
  transmission: string;
  isDefault: boolean;
};

type Coordinates = {
  latitude: number;
  longitude: number;
};

type FareEstimate = {
  distanceKm: number;
  baseFare: number;
  nightCharge: number;
  estimatedFare: number;
  commissionEstimate: number;
  driverEarningEstimate: number;
};

type BookingResult = {
  id: string;
  bookingCode: string;
  status: string;
  estimatedFare: number;
  tripOtp: string;
};

const BOOKING_TYPES = [
  { label: "Hourly", value: 0 },
  { label: "One Way Drop", value: 1 },
  { label: "Round Trip", value: 2 },
  { label: "Outstation", value: 3 },
  { label: "Daily", value: 4 },
];

const needsDestination = (type: number) =>
  type === 1 || type === 2 || type === 3;

export default function BookRideScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState("");

  const [bookingType, setBookingType] = useState(0);
  const [pickupAddress, setPickupAddress] = useState("");
  const [dropAddress, setDropAddress] = useState("");

  const [pickupCoordinates, setPickupCoordinates] =
    useState<Coordinates | null>(null);

  const [dropCoordinates, setDropCoordinates] =
    useState<Coordinates | null>(null);

  const [bookedHours, setBookedHours] = useState("2");
  const [bookedDays, setBookedDays] = useState("1");

  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [estimating, setEstimating] = useState(false);
  const [booking, setBooking] = useState(false);

  const [estimate, setEstimate] = useState<FareEstimate | null>(null);
  const [bookingResult, setBookingResult] =
    useState<BookingResult | null>(null);

  useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    try {
      const response = await api.get("/vehicles");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.items ||
          response.data?.data ||
          response.data?.vehicles ||
          [];

      setVehicles(data);

      const defaultVehicle = data.find(
        (v: Vehicle) => v.isDefault
      );

      if (defaultVehicle) {
        setSelectedVehicle(defaultVehicle.id);
      } else if (data.length > 0) {
        setSelectedVehicle(data[0].id);
      }
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Could not load your saved vehicles."
      );
    } finally {
      setLoadingVehicles(false);
    }
  };

  // Get GPS pickup coordinates without deprecated geocoding APIs.
  const getCurrentLocation = async () => {
    try {
      setGettingLocation(true);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Location permission",
          "Please allow location access to use your current location."
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      setPickupCoordinates({
        latitude,
        longitude,
      });

      setPickupAddress(
        `Current location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`
      );

      setEstimate(null);
      setDropCoordinates(null);
    } catch {
      Alert.alert(
        "Location error",
        "Unable to get your current location. Please try again."
      );
    } finally {
      setGettingLocation(false);
    }
  };

  // Convert destination address into coordinates using OpenStreetMap.
  const findDestinationCoordinates = async () => {
    if (!dropAddress.trim()) {
      Alert.alert("Destination required", "Enter your destination.");
      return false;
    }

    try {
      setGeocoding(true);

      const url =
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(dropAddress.trim())}`;

      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Location search failed");
      }

      const results = await response.json();

      if (!results || results.length === 0) {
        Alert.alert(
          "Destination not found",
          "Please enter a more detailed destination address."
        );
        return false;
      }

      setDropCoordinates({
        latitude: Number(results[0].lat),
        longitude: Number(results[0].lon),
      });

      return true;
    } catch {
      Alert.alert(
        "Destination error",
        "Could not find this address. Please try again."
      );
      return false;
    } finally {
      setGeocoding(false);
    }
  };

  const prepareCoordinates = async () => {
    if (!pickupCoordinates) {
      Alert.alert(
        "Pickup required",
        "Please select your current GPS pickup location first."
      );
      return false;
    }

    if (needsDestination(bookingType)) {
      if (!dropAddress.trim()) {
        Alert.alert("Destination required", "Enter your destination.");
        return false;
      }

      if (!dropCoordinates) {
        return await findDestinationCoordinates();
      }
    }

    return true;
  };

  const getBookingPayload = () => {
    const hours =
      bookingType === 0 || bookingType === 2
        ? Number(bookedHours)
        : null;

    const days =
      bookingType === 3 || bookingType === 4
        ? Number(bookedDays)
        : null;

    return {
      type: bookingType,
      pickupAddress: pickupAddress.trim(),
      pickupLat: pickupCoordinates!.latitude,
      pickupLng: pickupCoordinates!.longitude,
      dropAddress: needsDestination(bookingType)
        ? dropAddress.trim()
        : null,
      dropLat: needsDestination(bookingType)
        ? dropCoordinates?.latitude ?? null
        : null,
      dropLng: needsDestination(bookingType)
        ? dropCoordinates?.longitude ?? null
        : null,
      bookedHours: hours,
      bookedDays: days,
      scheduledAt: new Date().toISOString(),
    };
  };

  const estimateFare = async () => {
    if (!selectedVehicle) {
      Alert.alert(
        "Vehicle required",
        "Please add and select a vehicle first."
      );
      return;
    }

    if (!(await prepareCoordinates())) return;

    if (
      (bookingType === 0 || bookingType === 2) &&
      (!Number.isInteger(Number(bookedHours)) ||
        Number(bookedHours) < 1)
    ) {
      Alert.alert("Invalid hours", "Enter at least 1 hour.");
      return;
    }

    if (
      (bookingType === 3 || bookingType === 4) &&
      (!Number.isInteger(Number(bookedDays)) ||
        Number(bookedDays) < 1)
    ) {
      Alert.alert("Invalid days", "Enter at least 1 day.");
      return;
    }

    try {
      setEstimating(true);
      setEstimate(null);

      const payload = getBookingPayload();

      const response = await api.post("/bookings/estimate", {
        type: payload.type,
        pickupLat: payload.pickupLat,
        pickupLng: payload.pickupLng,
        dropLat: payload.dropLat,
        dropLng: payload.dropLng,
        dropAddress: payload.dropAddress,
        bookedHours: payload.bookedHours,
        bookedDays: payload.bookedDays,
        scheduledAt: payload.scheduledAt,
      });

      setEstimate(response.data);
    } catch (error: any) {
      const message =
        typeof error.response?.data === "string"
          ? error.response.data
          : error.response?.data?.message ||
            error.response?.data?.title ||
            "Could not calculate the fare. Please try again.";

      Alert.alert("Fare estimation failed", message);
    } finally {
      setEstimating(false);
    }
  };

  const createBooking = async () => {
    if (!estimate) {
      Alert.alert(
        "Fare estimate required",
        "Please calculate the fare before booking."
      );
      return;
    }

    if (!selectedVehicle) return;

    if (!(await prepareCoordinates())) return;

    try {
      setBooking(true);

      const payload = getBookingPayload();

      const response = await api.post("/bookings", {
        vehicleId: selectedVehicle,
        ...payload,
      });

      setBookingResult(response.data);
      setEstimate(null);
    } catch (error: any) {
      const message =
        typeof error.response?.data === "string"
          ? error.response.data
          : error.response?.data?.message ||
            error.response?.data?.title ||
            "Could not create your booking. Please try again.";

      Alert.alert("Booking failed", message);
    } finally {
      setBooking(false);
    }
  };

  if (loadingVehicles) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0b9b70" />
        <Text style={styles.muted}>Loading your vehicles...</Text>
      </View>
    );
  }

  if (bookingResult) {
    return (
      <View style={styles.successContainer}>
        <Text style={styles.successIcon}>✓</Text>

        <Text style={styles.successTitle}>
          Booking Created!
        </Text>

        <Text style={styles.muted}>
          Your booking has been submitted successfully.
        </Text>

        <View style={styles.resultCard}>
          <Text style={styles.resultLabel}>Booking code</Text>
          <Text style={styles.resultValue}>
            {bookingResult.bookingCode}
          </Text>

          <Text style={styles.resultLabel}>Estimated fare</Text>
          <Text style={styles.resultValue}>
            ₹{bookingResult.estimatedFare}
          </Text>

          <Text style={styles.resultLabel}>Trip OTP</Text>
          <Text style={styles.otp}>
            {bookingResult.tripOtp}
          </Text>

          <Text style={styles.muted}>
            Share the OTP with your driver when starting the trip.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={onBack}
        >
          <Text style={styles.primaryButtonText}>
            Back to Home
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity onPress={onBack}>
        <Text style={styles.back}>‹ Back to Home</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>Book a Driver</Text>

      <Text style={styles.subtitle}>
        Book a professional driver for your own vehicle.
      </Text>

      <Text style={styles.sectionTitle}>
        1. Select your vehicle
      </Text>

      {vehicles.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.muted}>
            You haven't added a vehicle yet. Add one before booking.
          </Text>
        </View>
      ) : (
        vehicles.map((vehicle) => (
          <TouchableOpacity
            key={vehicle.id}
            style={[
              styles.vehicleCard,
              selectedVehicle === vehicle.id &&
                styles.selectedCard,
            ]}
            onPress={() => {
              setSelectedVehicle(vehicle.id);
              setEstimate(null);
            }}
          >
            <View style={styles.radio}>
              {selectedVehicle === vehicle.id && (
                <View style={styles.radioInner} />
              )}
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.vehicleName}>
                {vehicle.brand} {vehicle.model}
              </Text>

              <Text style={styles.muted}>
                {vehicle.plateNumber} · {vehicle.transmission}
              </Text>
            </View>
          </TouchableOpacity>
        ))
      )}

      <Text style={styles.sectionTitle}>
        2. Choose booking type
      </Text>

      <View style={styles.typeContainer}>
        {BOOKING_TYPES.map((item) => (
          <TouchableOpacity
            key={item.value}
            style={[
              styles.typeButton,
              bookingType === item.value &&
                styles.typeButtonActive,
            ]}
            onPress={() => {
              setBookingType(item.value);
              setEstimate(null);
              setDropCoordinates(null);
            }}
          >
            <Text
              style={[
                styles.typeText,
                bookingType === item.value &&
                  styles.typeTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {(bookingType === 0 || bookingType === 2) && (
        <>
          <Text style={styles.label}>Number of hours</Text>

          <TextInput
            style={styles.input}
            value={bookedHours}
            onChangeText={(value) => {
              setBookedHours(value);
              setEstimate(null);
            }}
            keyboardType="number-pad"
            placeholder="Enter hours"
          />
        </>
      )}

      {(bookingType === 3 || bookingType === 4) && (
        <>
          <Text style={styles.label}>Number of days</Text>

          <TextInput
            style={styles.input}
            value={bookedDays}
            onChangeText={(value) => {
              setBookedDays(value);
              setEstimate(null);
            }}
            keyboardType="number-pad"
            placeholder="Enter days"
          />
        </>
      )}

      <Text style={styles.sectionTitle}>
        3. Pickup location
      </Text>

      <TouchableOpacity
        style={styles.locationButton}
        onPress={getCurrentLocation}
        disabled={gettingLocation}
      >
        {gettingLocation ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.locationButtonText}>
            ◎ Use My Current Location
          </Text>
        )}
      </TouchableOpacity>

      <TextInput
        style={[styles.input, styles.multiline]}
        value={pickupAddress}
        onChangeText={(value) => {
          setPickupAddress(value);
          setEstimate(null);
        }}
        placeholder="Pickup address"
        multiline
      />

      {pickupCoordinates && (
        <Text style={styles.coordinateText}>
          GPS pickup coordinates captured ✓
        </Text>
      )}

      <Text style={styles.sectionTitle}>
        4. Destination
      </Text>

      <TextInput
        style={[styles.input, styles.multiline]}
        value={dropAddress}
        onChangeText={(value) => {
          setDropAddress(value);
          setDropCoordinates(null);
          setEstimate(null);
        }}
        placeholder="Enter destination address"
        multiline
      />

      {needsDestination(bookingType) && (
        <Text style={styles.hint}>
          A destination is required for this booking type.
        </Text>
      )}

      <TouchableOpacity
        style={styles.estimateButton}
        onPress={estimateFare}
        disabled={
          estimating ||
          booking ||
          geocoding ||
          vehicles.length === 0
        }
      >
        {estimating || geocoding ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryButtonText}>
            Calculate Fare Estimate
          </Text>
        )}
      </TouchableOpacity>

      {estimate && (
        <View style={styles.fareCard}>
          <Text style={styles.fareHeading}>
            Fare Estimate
          </Text>

          <View style={styles.fareRow}>
            <Text style={styles.fareLabel}>Distance</Text>
            <Text style={styles.fareValue}>
              {estimate.distanceKm} km
            </Text>
          </View>

          <View style={styles.fareRow}>
            <Text style={styles.fareLabel}>Base fare</Text>
            <Text style={styles.fareValue}>
              ₹{estimate.baseFare}
            </Text>
          </View>

          <View style={styles.fareRow}>
            <Text style={styles.fareLabel}>Night charge</Text>
            <Text style={styles.fareValue}>
              ₹{estimate.nightCharge}
            </Text>
          </View>

          <View style={styles.fareDivider} />

          <View style={styles.fareRow}>
            <Text style={styles.totalLabel}>
              Estimated total
            </Text>

            <Text style={styles.totalValue}>
              ₹{estimate.estimatedFare}
            </Text>
          </View>

          <Text style={styles.hint}>
            Final fare may vary according to the actual trip.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={createBooking}
            disabled={booking}
          >
            {booking ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Confirm Booking
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.attribution}>
        Destination search powered by © OpenStreetMap contributors.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f7f6",
  },
  content: {
    padding: 20,
    paddingBottom: 50,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  back: {
    color: "#0b9b70",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 20,
  },
  heading: {
    fontSize: 28,
    fontWeight: "800",
    color: "#172b25",
  },
  subtitle: {
    color: "#738078",
    marginTop: 6,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#172b25",
    marginTop: 22,
    marginBottom: 12,
  },
  vehicleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e0e8e3",
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
  },
  selectedCard: {
    borderColor: "#0b9b70",
    borderWidth: 2,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#0b9b70",
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#0b9b70",
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#172b25",
  },
  muted: {
    color: "#78857e",
    marginTop: 5,
  },
  card: {
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
  },
  typeContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  typeButton: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#d7e2dc",
    backgroundColor: "#fff",
  },
  typeButtonActive: {
    backgroundColor: "#0b9b70",
    borderColor: "#0b9b70",
  },
  typeText: {
    color: "#35453d",
    fontWeight: "600",
  },
  typeTextActive: {
    color: "#fff",
  },
  label: {
    fontWeight: "700",
    color: "#35453d",
    marginTop: 15,
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dce5df",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: "#172b25",
    marginTop: 8,
  },
  multiline: {
    minHeight: 65,
    textAlignVertical: "top",
  },
  locationButton: {
    backgroundColor: "#0b9b70",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
  },
  locationButtonText: {
    color: "#fff",
    fontWeight: "800",
  },
  coordinateText: {
    color: "#0b9b70",
    marginTop: 7,
    fontWeight: "600",
  },
  hint: {
    color: "#78857e",
    fontSize: 12,
    marginTop: 9,
  },
  estimateButton: {
    backgroundColor: "#176caa",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: "#0b9b70",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 18,
  },
  primaryButtonText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 16,
  },
  fareCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 18,
    marginTop: 22,
    borderWidth: 1,
    borderColor: "#dce8e1",
  },
  fareHeading: {
    fontSize: 21,
    fontWeight: "800",
    color: "#172b25",
    marginBottom: 15,
  },
  fareRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 7,
  },
  fareLabel: {
    color: "#78857e",
  },
  fareValue: {
    color: "#35453d",
    fontWeight: "700",
  },
  fareDivider: {
    height: 1,
    backgroundColor: "#e4ebe6",
    marginVertical: 12,
  },
  totalLabel: {
    fontWeight: "800",
    fontSize: 16,
    color: "#172b25",
  },
  totalValue: {
    fontWeight: "900",
    fontSize: 22,
    color: "#0b9b70",
  },
  successContainer: {
    flex: 1,
    justifyContent: "center",
    padding: 22,
    backgroundColor: "#f5f7f6",
  },
  successIcon: {
    fontSize: 48,
    color: "#0b9b70",
    textAlign: "center",
    fontWeight: "900",
  },
  successTitle: {
    fontSize: 27,
    fontWeight: "900",
    textAlign: "center",
    color: "#172b25",
    marginTop: 12,
  },
  resultCard: {
    backgroundColor: "#fff",
    padding: 22,
    borderRadius: 14,
    marginTop: 25,
  },
  resultLabel: {
    color: "#78857e",
    marginTop: 12,
  },
  resultValue: {
    color: "#172b25",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 4,
  },
  otp: {
    color: "#0b9b70",
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: 7,
    marginTop: 5,
  },
  attribution: {
    color: "#78857e",
    fontSize: 11,
    textAlign: "center",
    marginTop: 25,
  },
});
