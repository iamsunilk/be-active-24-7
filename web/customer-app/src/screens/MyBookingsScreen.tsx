
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import DriverMap from "../components/DriverMap";
import api from "../services/api";

type Booking = {
  id: string;
  bookingCode?: string;
  status: number | string;
  type: number | string;
  estimatedFare: number;
  finalFare?: number | null;
  pickupAddress: string;
  dropAddress?: string | null;
  scheduledAt: string;
  tripOtp?: string;
};

type TrackingData = {
  id: string;
  bookingCode?: string;
  status: string;
  driverAssigned: boolean;
  driver?: {
    id: string;
    ratingAverage: number;
    totalRides: number;
    latitude: number | null;
    longitude: number | null;
    lastLocationAt?: string | null;
  } | null;
};

const statusNames = [
  "Requested",
  "Finding a driver",
  "Driver assigned",
  "Driver arrived",
  "Trip started",
  "Completed",
  "Cancelled by customer",
  "Cancelled by driver",
  "Cancelled by admin",
  "No driver found",
];

const typeNames = [
  "Hourly",
  "One-way drop",
  "Round trip",
  "Outstation",
  "Daily",
];

function getName(value: number | string, names: string[]) {
  if (typeof value === "number") {
    return names[value] || "Unknown";
  }

  const normalized = value.replace(/[^a-z]/gi, "").toLowerCase();

  const aliases: Record<string, string> = {
    requested: "Requested",
    searching: "Finding a driver",
    findingadriver: "Finding a driver",
    assigned: "Driver assigned",
    driverassigned: "Driver assigned",
    driverarrived: "Driver arrived",
    started: "Trip started",
    tripstarted: "Trip started",
    completed: "Completed",
    cancelledbycustomer: "Cancelled by customer",
    cancelledbydriver: "Cancelled by driver",
    cancelledbyadmin: "Cancelled by admin",
    nodriverfound: "No driver found",
  };

  return (
    aliases[normalized] ||
    names.find((name) => name.toLowerCase() === value.toLowerCase()) ||
    value
  );
}

function getStatusIndex(status: number | string) {
  if (typeof status === "number") return status;

  const normalized = status.replace(/[^a-z]/gi, "").toLowerCase();

  const statusMap: Record<string, number> = {
    requested: 0,
    searching: 1,
    findingadriver: 1,
    assigned: 2,
    driverassigned: 2,
    driverarrived: 3,
    started: 4,
    tripstarted: 4,
    completed: 5,
    cancelledbycustomer: 6,
    cancelledbydriver: 7,
    cancelledbyadmin: 8,
    nodriverfound: 9,
  };

  return statusMap[normalized] ?? -1;
}

function getRows(data: any): Booking[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.bookings)) return data.bookings;
  return [];
}

export default function MyBookingsScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [ratingId, setRatingId] = useState<string | null>(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);

  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [trackingBookingId, setTrackingBookingId] =
    useState<string | null>(null);
  const [trackingData, setTrackingData] =
    useState<TrackingData | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");

  const requestInFlight = useRef(false);
  const mounted = useRef(true);

  // LOAD BOOKINGS
  const loadBookings = useCallback(async (showLoader = false) => {
    if (requestInFlight.current) return;

    requestInFlight.current = true;

    if (showLoader && mounted.current) {
      setLoading(true);
    }

    try {
      const response = await api.get("/bookings/my", {
        params: { page: 1, pageSize: 50 },
      });

      if (mounted.current) {
        setBookings(getRows(response.data));
      }
    } catch (error: any) {
      if (showLoader && mounted.current) {
        Alert.alert(
          "Could not load bookings",
          error?.response?.data?.message ||
            error?.message ||
            "Please try again."
        );
      }
    } finally {
      requestInFlight.current = false;

      if (mounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // INITIAL LOAD AND AUTOMATIC REFRESH
  useEffect(() => {
    mounted.current = true;

    loadBookings(true);

    const timer = setInterval(() => {
      loadBookings(false);
    }, 5000);

    return () => {
      mounted.current = false;
      clearInterval(timer);
    };
  }, [loadBookings]);

  const refresh = () => {
    setRefreshing(true);
    loadBookings(false);
  };

  // LIVE DRIVER LOCATION
  useEffect(() => {
    if (!trackingBookingId) {
      setTrackingData(null);
      setTrackingError("");
      return;
    }

    let active = true;

    const loadTracking = async () => {
      try {
        const response = await api.get(
          `/bookings/${trackingBookingId}/tracking`
        );

        if (active) {
          setTrackingData(response.data);
          setTrackingError("");
        }
      } catch (error: any) {
        if (active) {
          setTrackingError(
            error?.response?.data?.message ||
              error?.message ||
              "Unable to load driver location."
          );
        }
      } finally {
        if (active) {
          setTrackingLoading(false);
        }
      }
    };

    setTrackingLoading(true);
    loadTracking();

    const timer = setInterval(loadTracking, 5000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [trackingBookingId]);

  // CANCEL BOOKING
  const cancelBooking = (booking: Booking) => {
    Alert.alert(
      "Cancel booking?",
      "Are you sure you want to cancel this ride?",
      [
        { text: "Keep booking", style: "cancel" },
        {
          text: "Cancel ride",
          style: "destructive",
          onPress: async () => {
            setCancellingId(booking.id);

            try {
              await api.post(
                `/bookings/${booking.id}/cancel`,
                "Customer cancelled"
              );

              Alert.alert(
                "Booking cancelled",
                "Your booking has been cancelled."
              );

              await loadBookings(false);
            } catch (error: any) {
              Alert.alert(
                "Cancellation failed",
                error?.response?.data?.message ||
                  error?.message ||
                  "Please try again."
              );
            } finally {
              if (mounted.current) {
                setCancellingId(null);
              }
            }
          },
        },
      ]
    );
  };

  // SUBMIT RATING
  const submitRating = async (bookingId: string) => {
    setSubmittingRating(true);

    try {
      await api.post(`/bookings/${bookingId}/rate`, {
        stars,
        comment: comment.trim() || null,
      });

      Alert.alert("Thank you!", "Your rating has been submitted.");

      setRatingId(null);
      setStars(5);
      setComment("");

      await loadBookings(false);
    } catch (error: any) {
      Alert.alert(
        "Rating failed",
        error?.response?.data?.message ||
          error?.message ||
          "Please try again."
      );
    } finally {
      if (mounted.current) {
        setSubmittingRating(false);
      }
    }
  };

  // MANUAL TRACKING REFRESH
  const refreshTracking = async () => {
    if (!trackingBookingId) return;

    setTrackingLoading(true);
    setTrackingError("");

    try {
      const response = await api.get(
        `/bookings/${trackingBookingId}/tracking`
      );

      setTrackingData(response.data);
    } catch (error: any) {
      setTrackingError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to refresh driver location."
      );
    } finally {
      setTrackingLoading(false);
    }
  };

  // TRACKING SCREEN
  if (trackingBookingId) {
    const latitude = trackingData?.driver?.latitude;
    const longitude = trackingData?.driver?.longitude;

    const hasLocation =
      trackingData?.driverAssigned === true &&
      typeof latitude === "number" &&
      typeof longitude === "number" &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180;

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setTrackingBookingId(null)}>
            <Text style={styles.backText}>‹ Back</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Track Driver</Text>

          <TouchableOpacity
            onPress={refreshTracking}
            disabled={trackingLoading}
          >
            <Text style={styles.refreshText}>
              {trackingLoading ? "Loading..." : "Refresh"}
            </Text>
          </TouchableOpacity>
        </View>

        {hasLocation ? (
          <DriverMap
            latitude={latitude!}
            longitude={longitude!}
          />
        ) : (
          <View style={styles.center}>
            {trackingLoading ? (
              <ActivityIndicator size="large" color="#0b9b70" />
            ) : null}

            <Text style={styles.emptyTitle}>
              {trackingData?.driverAssigned
                ? "Waiting for driver location"
                : "Waiting for driver assignment"}
            </Text>

            <Text style={styles.mutedText}>
              {trackingError ||
                "The driver's location will appear here when available."}
            </Text>

            {!trackingLoading && trackingError ? (
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={refreshTracking}
              >
                <Text style={styles.primaryButtonText}>Try again</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        <View style={styles.trackingInfo}>
          <Text style={styles.bookingCode}>
            {trackingData?.bookingCode || "Your booking"}
          </Text>

          <Text style={styles.bookingType}>
            Status:{" "}
            {trackingData?.status
              ? getName(trackingData.status, statusNames)
              : "Loading..."}
          </Text>

          {trackingData?.driver ? (
            <>
              <Text style={styles.fareLabel}>
                Driver rating: {trackingData.driver.ratingAverage ?? 0}
              </Text>

              <Text style={styles.fareLabel}>
                Completed rides: {trackingData.driver.totalRides ?? 0}
              </Text>
            </>
          ) : null}

          <Text style={styles.mutedText}>
            Location refreshes every 5 seconds while this screen is open.
          </Text>

          {trackingError ? (
            <Text style={styles.errorText}>{trackingError}</Text>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  // BOOKING CARD
  const renderBooking = ({ item }: { item: Booking }) => {
    const statusIndex = getStatusIndex(item.status);
    const isCompleted = statusIndex === 5;
    const isCancellable = [0, 1, 2, 3].includes(statusIndex);
    const canTrack = [2, 3, 4].includes(statusIndex);

    return (
      <View style={styles.bookingCard}>
        <View style={styles.cardTop}>
          <View>
            <Text style={styles.bookingCode}>
              {item.bookingCode || "Your booking"}
            </Text>

            <Text style={styles.bookingType}>
              {getName(item.type, typeNames)}
            </Text>
          </View>

          <View style={styles.statusPill}>
            <Text style={styles.statusText}>
              {getName(item.status, statusNames)}
            </Text>
          </View>
        </View>

        <View style={styles.routeBlock}>
          <Text style={styles.routeLabel}>PICKUP</Text>
          <Text style={styles.address}>{item.pickupAddress}</Text>

          {item.dropAddress ? (
            <>
              <Text style={styles.routeLabel}>DROP</Text>
              <Text style={styles.address}>{item.dropAddress}</Text>
            </>
          ) : null}
        </View>

        <Text style={styles.dateText}>
          {item.scheduledAt
            ? new Date(item.scheduledAt).toLocaleString()
            : "Schedule not available"}
        </Text>

        <View style={styles.fareRow}>
          <Text style={styles.fareLabel}>Estimated fare</Text>
          <Text style={styles.fareValue}>
            ₹{Number(item.estimatedFare || 0).toFixed(2)}
          </Text>
        </View>

        {item.finalFare != null ? (
          <View style={styles.fareRow}>
            <Text style={styles.fareLabel}>Final fare</Text>
            <Text style={styles.fareValue}>
              ₹{Number(item.finalFare).toFixed(2)}
            </Text>
          </View>
        ) : null}

        {canTrack ? (
          <TouchableOpacity
            style={styles.trackButton}
            onPress={() => {
              setTrackingBookingId(item.id);
              setTrackingData(null);
              setTrackingError("");
            }}
          >
            <Text style={styles.trackButtonText}>
              📍 Track Driver
            </Text>
          </TouchableOpacity>
        ) : null}

        {item.tripOtp &&
        !isCompleted &&
        statusIndex >= 2 &&
        statusIndex <= 4 ? (
          <View style={styles.otpBox}>
            <Text style={styles.otpLabel}>YOUR TRIP OTP</Text>
            <Text style={styles.otpValue}>{item.tripOtp}</Text>
            <Text style={styles.otpHint}>
              Share this OTP with your driver when starting the trip.
            </Text>
          </View>
        ) : null}

        {isCancellable ? (
          <TouchableOpacity
            style={styles.cancelButton}
            disabled={cancellingId === item.id}
            onPress={() => cancelBooking(item)}
          >
            <Text style={styles.cancelButtonText}>
              {cancellingId === item.id
                ? "Cancelling..."
                : "Cancel booking"}
            </Text>
          </TouchableOpacity>
        ) : null}

        {isCompleted ? (
          <View style={styles.ratingSection}>
            {ratingId === item.id ? (
              <>
                <Text style={styles.ratingTitle}>Rate your ride</Text>

                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <TouchableOpacity
                      key={value}
                      onPress={() => setStars(value)}
                    >
                      <Text style={styles.star}>
                        {value <= stars ? "★" : "☆"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TextInput
                  style={styles.commentInput}
                  placeholder="Write a comment (optional)"
                  value={comment}
                  onChangeText={setComment}
                  multiline
                />

                <View style={styles.ratingActions}>
                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => setRatingId(null)}
                  >
                    <Text style={styles.secondaryButtonText}>Back</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.primaryButton}
                    disabled={submittingRating}
                    onPress={() => submitRating(item.id)}
                  >
                    <Text style={styles.primaryButtonText}>
                      {submittingRating ? "Submitting..." : "Submit rating"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => {
                  setRatingId(item.id);
                  setStars(5);
                  setComment("");
                }}
              >
                <Text style={styles.primaryButtonText}>
                  Rate this ride
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}
      </View>
    );
  };

  // MAIN SCREEN
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>My Bookings</Text>

        <TouchableOpacity onPress={refresh}>
          <Text style={styles.refreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading && bookings.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0b9b70" />
          <Text style={styles.mutedText}>
            Loading your bookings...
          </Text>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          renderItem={renderBooking}
          contentContainerStyle={
            bookings.length === 0
              ? styles.emptyList
              : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>No bookings yet</Text>
              <Text style={styles.mutedText}>
                Your rides will appear here after you book a driver.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f7f6",
  },
  header: {
    minHeight: 58,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5eae8",
  },
  backText: {
    color: "#0b9b70",
    fontSize: 16,
    fontWeight: "600",
  },
  title: {
    color: "#17231f",
    fontSize: 19,
    fontWeight: "800",
  },
  refreshText: {
    color: "#0b9b70",
    fontSize: 14,
    fontWeight: "700",
  },
  listContent: {
    padding: 14,
    paddingBottom: 30,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  mutedText: {
    color: "#718078",
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#26352e",
    textAlign: "center",
  },
  bookingCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#e8eeeb",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  bookingCode: {
    color: "#17231f",
    fontSize: 16,
    fontWeight: "800",
  },
  bookingType: {
    color: "#718078",
    marginTop: 4,
    fontSize: 13,
  },
  statusPill: {
    backgroundColor: "#e8f7f1",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
    maxWidth: "52%",
  },
  statusText: {
    color: "#087b57",
    fontSize: 12,
    fontWeight: "700",
  },
  routeBlock: {
    borderLeftWidth: 2,
    borderLeftColor: "#b9dfd0",
    paddingLeft: 12,
    marginTop: 18,
  },
  routeLabel: {
    color: "#829088",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 5,
  },
  address: {
    color: "#293a32",
    fontSize: 14,
    marginTop: 4,
    marginBottom: 8,
  },
  dateText: {
    color: "#718078",
    fontSize: 12,
    marginTop: 8,
  },
  fareRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  fareLabel: {
    color: "#718078",
    fontSize: 13,
  },
  fareValue: {
    color: "#17231f",
    fontSize: 14,
    fontWeight: "800",
  },
  trackButton: {
    backgroundColor: "#0b9b70",
    borderRadius: 9,
    padding: 13,
    alignItems: "center",
    marginTop: 15,
  },
  trackButtonText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 14,
  },
  trackingInfo: {
    backgroundColor: "#ffffff",
    padding: 18,
    borderTopWidth: 1,
    borderTopColor: "#e5eae8",
    gap: 8,
  },
  errorText: {
    color: "#c63b3b",
    fontSize: 12,
    marginTop: 5,
  },
  otpBox: {
    backgroundColor: "#f0faf5",
    borderRadius: 10,
    padding: 13,
    alignItems: "center",
    marginTop: 15,
  },
  otpLabel: {
    color: "#57816e",
    fontSize: 10,
    fontWeight: "800",
  },
  otpValue: {
    color: "#087b57",
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 5,
    marginTop: 4,
  },
  otpHint: {
    color: "#718078",
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#d94b4b",
    borderRadius: 9,
    padding: 12,
    alignItems: "center",
    marginTop: 16,
  },
  cancelButtonText: {
    color: "#c63b3b",
    fontWeight: "700",
  },
  ratingSection: {
    marginTop: 15,
  },
  ratingTitle: {
    color: "#26352e",
    fontSize: 15,
    fontWeight: "800",
    textAlign: "center",
  },
  starsRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 8,
  },
  star: {
    color: "#e4a526",
    fontSize: 34,
    marginHorizontal: 5,
  },
  commentInput: {
    minHeight: 75,
    borderWidth: 1,
    borderColor: "#dce5e0",
    borderRadius: 9,
    padding: 10,
    textAlignVertical: "top",
    color: "#26352e",
  },
  ratingActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 10,
  },
  primaryButton: {
    backgroundColor: "#0b9b70",
    borderRadius: 9,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    marginTop: 12,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontWeight: "800",
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#cbd8d1",
    borderRadius: 9,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: "#52645a",
    fontWeight: "700",
  },
});
