import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Switch,
  ScrollView,
} from "react-native";

import * as SecureStore from "expo-secure-store";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import DocumentUploadScreen from "./src/screens/DocumentUploadScreen";
import api from "./src/services/api";

const storage = {
  getItem: async (key: string): Promise<string | null> => {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
  },
  removeItem: async (key: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(key);
    } else {
      await SecureStore.deleteItemAsync(key);
    }
  },
};

type Tab = "Home" | "Rides" | "Earnings" | "Alerts" | "Profile";

type EarningsData = {
  totalRides: number;
  totalFare: number;
  commissionDue: number;
  netEarnings: number;
};

const emptyEarnings: EarningsData = {
  totalRides: 0,
  totalFare: 0,
  commissionDue: 0,
  netEarnings: 0,
};

function getErrorMessage(error: any, fallback: string) {
  const data = error?.response?.data;
  return typeof data === "string"
    ? data
    : data?.message || data?.title || error?.message || fallback;
}

export default function App() {
  const [screen, setScreen] = useState("loading");
  const [activeTab, setActiveTab] = useState<Tab>("Home");

  const [isOnline, setIsOnline] = useState(false);
  const [approvalStatus, setApprovalStatus] = useState("Loading");

  const [profileLoading, setProfileLoading] = useState(false);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  const [currentRides, setCurrentRides] = useState<any[]>([]);
  const [rideHistory, setRideHistory] = useState<any[]>([]);
  const [ridesLoading, setRidesLoading] = useState(false);

  const [earnings, setEarnings] = useState<EarningsData>(emptyEarnings);
  const [earningsLoading, setEarningsLoading] = useState(false);

  const [offers, setOffers] = useState<any[]>([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [offerActionId, setOfferActionId] = useState<string | null>(null);

  const [otpValues, setOtpValues] = useState<Record<string, string>>({});
  const [rideActionId, setRideActionId] = useState<string | null>(null);
  const [cashReceivedIds, setCashReceivedIds] = useState<string[]>([]);

  const ridesRequestInFlight = useRef(false);
  const offersRequestInFlight = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    checkLogin();

    return () => {
      isMounted.current = false;
    };
  }, []);

  const checkLogin = async () => {
    try {
      const token = await storage.getItem("driver_token");
      if (isMounted.current) {
        setScreen(token ? "dashboard" : "login");
      }
    } catch {
      if (isMounted.current) setScreen("login");
    }
  };

  // LOAD DRIVER PROFILE
  const loadDriverProfile = useCallback(async () => {
    try {
      setProfileLoading(true);
      const response = await api.get("/driver/profile");

      if (!isMounted.current) return;

      setIsOnline(Boolean(response.data.isOnline));
      setApprovalStatus(String(response.data.approvalStatus ?? "Unknown"));
    } catch (error: any) {
      if (isMounted.current) {
        Alert.alert(
          "Profile Error",
          getErrorMessage(error, "Could not load driver profile.")
        );
      }
    } finally {
      if (isMounted.current) setProfileLoading(false);
    }
  }, []);

  // LOAD CURRENT RIDES AND HISTORY
  const loadRides = useCallback(async (showLoader = false) => {
    if (ridesRequestInFlight.current) return;

    ridesRequestInFlight.current = true;

    if (showLoader && isMounted.current) {
      setRidesLoading(true);
    }

    try {
      const [currentResponse, historyResponse] = await Promise.all([
        api.get("/driver/bookings/current"),
        api.get("/driver/bookings/history?page=1&pageSize=50"),
      ]);

      if (!isMounted.current) return;

      setCurrentRides(
        Array.isArray(currentResponse.data) ? currentResponse.data : []
      );

      setRideHistory(
        Array.isArray(historyResponse.data) ? historyResponse.data : []
      );
    } catch (error: any) {
      console.log(
        "Rides refresh failed:",
        getErrorMessage(error, "Unable to refresh rides.")
      );

      if (showLoader && isMounted.current) {
        Alert.alert(
          "Rides Error",
          getErrorMessage(error, "Unable to load rides.")
        );
      }
    } finally {
      ridesRequestInFlight.current = false;

      if (showLoader && isMounted.current) {
        setRidesLoading(false);
      }
    }
  }, []);

  // LOAD EARNINGS
  const loadEarnings = useCallback(async () => {
    try {
      setEarningsLoading(true);

      const response = await api.get("/driver/earnings");
      const data = response.data;

      if (!isMounted.current) return;

      setEarnings({
        totalRides: Number(data.totalRides ?? 0),
        totalFare: Number(data.totalFare ?? 0),
        commissionDue: Number(data.commissionDue ?? 0),
        netEarnings: Number(data.netEarnings ?? 0),
      });
    } catch (error: any) {
      if (isMounted.current) {
        Alert.alert(
          "Earnings Error",
          getErrorMessage(error, "Unable to load earnings.")
        );
      }
    } finally {
      if (isMounted.current) setEarningsLoading(false);
    }
  }, []);

  // LOAD INCOMING OFFERS
  const loadOffers = useCallback(async () => {
    if (offersRequestInFlight.current) return;

    offersRequestInFlight.current = true;

    try {
      const response = await api.get("/driver/offers");

      if (!isMounted.current) return;

      setOffers(Array.isArray(response.data) ? response.data : []);
    } catch (error: any) {
      console.log(
        "Offers refresh failed:",
        getErrorMessage(error, "Unable to load ride offers.")
      );
    } finally {
      offersRequestInFlight.current = false;
    }
  }, []);

  // ACCEPT OR REJECT OFFER
  const handleOffer = async (
    bookingId: string,
    action: "accept" | "reject"
  ) => {
    if (offerActionId) return;

    try {
      setOfferActionId(bookingId);

      await api.post(`/driver/offers/${bookingId}/${action}`);

      setOffers((previous) =>
        previous.filter((offer) => offer.id !== bookingId)
      );

      if (action === "accept") {
        Alert.alert("Ride Accepted", "The ride has been assigned to you.");
        await loadRides(true);
      } else {
        Alert.alert("Offer Rejected", "You have rejected this ride offer.");
      }

      await loadOffers();
    } catch (error: any) {
      Alert.alert(
        "Offer Error",
        getErrorMessage(error, `Could not ${action} offer.`)
      );
      await loadOffers();
    } finally {
      setOfferActionId(null);
    }
  };

  // MARK DRIVER ARRIVED
  const markArrived = async (rideId: string) => {
    if (rideActionId) return;

    try {
      setRideActionId(rideId);

      await api.post(`/driver/bookings/${rideId}/arrived`);

      Alert.alert("Success", "You have marked yourself as arrived.");
      await loadRides(true);
    } catch (error: any) {
      Alert.alert(
        "Arrival Failed",
        getErrorMessage(error, "Could not update arrival.")
      );
    } finally {
      setRideActionId(null);
    }
  };

  // START TRIP USING CUSTOMER OTP
  const startTrip = async (rideId: string) => {
    const otp = otpValues[rideId]?.trim();

    if (!otp) {
      Alert.alert("OTP Required", "Enter the customer's trip OTP.");
      return;
    }

    if (rideActionId) return;

    try {
      setRideActionId(rideId);

      await api.post(`/driver/bookings/${rideId}/start`, { otp });

      setOtpValues((previous) => ({
        ...previous,
        [rideId]: "",
      }));

      Alert.alert("Trip Started", "The trip has started successfully.");
      await loadRides(true);
    } catch (error: any) {
      Alert.alert(
        "OTP Verification Failed",
        getErrorMessage(error, "Could not start trip.")
      );
    } finally {
      setRideActionId(null);
    }
  };

  // COMPLETE TRIP
  const completeTrip = async (rideId: string) => {
    if (rideActionId) return;

    try {
      setRideActionId(rideId);

      const response = await api.post(
        `/driver/bookings/${rideId}/complete`
      );

      const result = response.data;

      Alert.alert(
        "Trip Completed",
        `Final fare: ₹${result.finalFare ?? 0}\nYour earnings: ₹${result.driverEarning ?? 0}\n\nRemember to collect cash from the customer.`
      );

      await Promise.all([loadRides(true), loadEarnings()]);
    } catch (error: any) {
      Alert.alert(
        "Completion Failed",
        getErrorMessage(error, "Could not complete trip.")
      );
    } finally {
      setRideActionId(null);
    }
  };

  // CONFIRM CASH RECEIVED
  const markCashReceived = async (rideId: string) => {
    if (rideActionId) return;

    try {
      setRideActionId(rideId);

      await api.post(`/driver/bookings/${rideId}/cash-received`);

      setCashReceivedIds((previous) =>
        previous.includes(rideId) ? previous : [...previous, rideId]
      );

      Alert.alert("Success", "Cash receipt has been recorded.");

      await loadRides(true);
    } catch (error: any) {
      Alert.alert(
        "Payment Error",
        getErrorMessage(error, "Could not record cash receipt.")
      );
    } finally {
      setRideActionId(null);
    }
  };

  // LOAD DATA AFTER LOGIN
  useEffect(() => {
    if (screen === "dashboard") {
      loadDriverProfile();
    }
  }, [screen, loadDriverProfile]);

  // LOAD DATA WHEN OPENING TABS
  useEffect(() => {
    if (screen !== "dashboard") return;

    if (activeTab === "Rides") {
      loadRides(true);
    }

    if (activeTab === "Earnings") {
      loadEarnings();
    }

    if (activeTab === "Home") {
      loadOffers();
    }
  }, [screen, activeTab, loadRides, loadEarnings, loadOffers]);

  // AUTOMATIC REFRESH EVERY 5 SECONDS
  useEffect(() => {
    if (screen !== "dashboard") return;

    const interval = setInterval(() => {
      if (activeTab === "Home" && isOnline) {
        loadOffers();
      }

      if (activeTab === "Rides") {
        loadRides(false);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [screen, activeTab, isOnline, loadOffers, loadRides]);

  // ONLINE / OFFLINE
  const handleAvailabilityChange = async (value: boolean) => {
    if (availabilityLoading || profileLoading) return;

    try {
      setAvailabilityLoading(true);

      if (value) {
        await api.post("/driver/online");
      } else {
        await api.post("/driver/offline");
      }

      setIsOnline(value);
      await loadDriverProfile();

      Alert.alert(
        "Success",
        value ? "You are now online and available." : "You are now offline."
      );

      if (value) {
        await loadOffers();
      }
    } catch (error: any) {
      Alert.alert(
        "Availability Update Failed",
        getErrorMessage(error, "Could not update availability.")
      );
      await loadDriverProfile();
    } finally {
      setAvailabilityLoading(false);
    }
  };

  // LOGOUT
  const logout = async () => {
    try {
      await api.post("/driver/offline").catch(() => {});
      await storage.removeItem("driver_token");

      setIsOnline(false);
      setApprovalStatus("Unknown");
      setCurrentRides([]);
      setRideHistory([]);
      setEarnings(emptyEarnings);
      setOffers([]);
      setOtpValues({});
      setCashReceivedIds([]);
      setActiveTab("Home");
      setScreen("login");
    } catch {
      Alert.alert("Error", "Unable to log out.");
    }
  };

  if (screen === "loading") {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#0b9b70" />
      </View>
    );
  }

  if (screen === "login") {
    return (
      <View style={styles.authContainer}>
        <View style={{ flex: 1 }}>
          <LoginScreen
            onLogin={() => {
              setActiveTab("Home");
              setScreen("dashboard");
            }}
          />
        </View>

        <TouchableOpacity
          style={styles.authLink}
          onPress={() => setScreen("register")}
        >
          <Text style={styles.linkText}>New driver? Register here</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (screen === "register") {
    return (
      <View style={styles.authContainer}>
        <View style={{ flex: 1 }}>
          <RegisterScreen onRegistered={() => setScreen("login")} />
        </View>

        <TouchableOpacity
          style={styles.authLink}
          onPress={() => setScreen("login")}
        >
          <Text style={styles.linkText}>Already registered? Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // DRIVER DOCUMENT UPLOAD SCREEN
  if (screen === "documents") {
    return (
      <DocumentUploadScreen
        onBack={() => setScreen("dashboard")}
      />
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case "Home":
        return (
          <>
            <Text style={styles.heading}>Driver Dashboard</Text>
            <Text style={styles.subtitle}>Welcome to BeActive 24/7</Text>

            <View style={styles.onlineCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Driver availability</Text>
                <Text style={styles.smallText}>
                  {profileLoading
                    ? "Loading status..."
                    : isOnline
                      ? "You are online"
                      : "You are offline"}
                </Text>
                {availabilityLoading && (
                  <Text style={styles.loadingText}>
                    Updating availability...
                  </Text>
                )}
              </View>

              <Switch
                value={isOnline}
                onValueChange={handleAvailabilityChange}
                disabled={profileLoading || availabilityLoading}
                trackColor={{ false: "#ccc", true: "#0b9b70" }}
              />
            </View>

            <View style={styles.notice}>
              <Text style={styles.noticeTitle}>Account verification</Text>
              <Text style={styles.smallText}>
                Approval status: {approvalStatus}
              </Text>
              {approvalStatus.toLowerCase() !== "approved" && (
                <Text style={styles.smallText}>
                  Your account must be approved by the admin before you can go
                  online and receive ride requests.
                </Text>
              )}
            </View>

            <View style={styles.offerSection}>
              <Text style={styles.sectionTitle}>Incoming Ride Offers</Text>

              <TouchableOpacity
                style={styles.refreshButton}
                onPress={loadOffers}
                disabled={offersLoading}
              >
                <Text style={styles.refreshText}>
                  {offersLoading ? "Loading..." : "↻ Refresh Offers"}
                </Text>
              </TouchableOpacity>

              {offers.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyIcon}>🚗</Text>
                  <Text style={styles.cardTitle}>No incoming offers</Text>
                  <Text style={styles.smallText}>
                    New ride requests will appear here when available.
                  </Text>
                </View>
              ) : (
                offers.map((offer) => (
                  <View style={styles.rideCard} key={offer.id}>
                    <Text style={styles.cardTitle}>
                      Ride: {offer.bookingCode || offer.id}
                    </Text>
                    <Text style={styles.smallText}>
                      Pickup: {offer.pickupAddress || "Not available"}
                    </Text>
                    <Text style={styles.smallText}>
                      Destination: {offer.dropAddress || "Not available"}
                    </Text>
                    <Text style={styles.smallText}>
                      Estimated fare: ₹{offer.estimatedFare ?? 0}
                    </Text>

                    <View style={styles.offerButtons}>
                      <TouchableOpacity
                        style={styles.acceptButton}
                        disabled={offerActionId !== null}
                        onPress={() => handleOffer(offer.id, "accept")}
                      >
                        <Text style={styles.buttonText}>
                          {offerActionId === offer.id
                            ? "Please wait..."
                            : "Accept"}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.rejectButton}
                        disabled={offerActionId !== null}
                        onPress={() => handleOffer(offer.id, "reject")}
                      >
                        <Text style={styles.buttonText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{earnings.totalRides}</Text>
                <Text style={styles.smallText}>Completed rides</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>
                  ₹{earnings.netEarnings.toFixed(0)}
                </Text>
                <Text style={styles.smallText}>Net earnings</Text>
              </View>
            </View>
          </>
        );

      case "Rides":
        return (
          <>
            <Text style={styles.heading}>My Rides</Text>

            <TouchableOpacity
              style={styles.refreshButton}
              onPress={() => loadRides(true)}
              disabled={ridesLoading}
            >
              <Text style={styles.refreshText}>
                {ridesLoading ? "Loading..." : "↻ Refresh Rides"}
              </Text>
            </TouchableOpacity>

            {ridesLoading &&
            currentRides.length === 0 &&
            rideHistory.length === 0 ? (
              <ActivityIndicator size="large" color="#0b9b70" />
            ) : (
              <>
                <Text style={styles.sectionTitle}>Current Rides</Text>

                {currentRides.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyIcon}>🚗</Text>
                    <Text style={styles.cardTitle}>No active rides</Text>
                    <Text style={styles.smallText}>
                      Your active bookings will appear here.
                    </Text>
                  </View>
                ) : (
                  currentRides.map((ride, index) => {
                    const status = String(ride.status)
                      .replace(/[^a-z]/gi, "")
                      .toLowerCase();

                    const busy = rideActionId === ride.id;

                    return (
                      <View style={styles.rideCard} key={ride.id || index}>
                        <Text style={styles.cardTitle}>
                          Ride: {ride.bookingCode || ride.id}
                        </Text>
                        <Text style={styles.smallText}>
                          Status: {ride.status}
                        </Text>
                        <Text style={styles.smallText}>
                          Pickup: {ride.pickupAddress || "Not available"}
                        </Text>
                        <Text style={styles.smallText}>
                          Destination: {ride.dropAddress || "Not available"}
                        </Text>
                        <Text style={styles.smallText}>
                          Fare: ₹{ride.finalFare ?? ride.estimatedFare ?? 0}
                        </Text>

                        {status === "assigned" && (
                          <TouchableOpacity
                            style={styles.actionButton}
                            disabled={busy || rideActionId !== null}
                            onPress={() => markArrived(ride.id)}
                          >
                            <Text style={styles.buttonText}>
                              {busy ? "Please wait..." : "I Have Arrived"}
                            </Text>
                          </TouchableOpacity>
                        )}

                        {status === "driverarrived" && (
                          <View style={{ marginTop: 12 }}>
                            <Text style={styles.smallText}>
                              Enter customer's OTP
                            </Text>
                            <TextInput
                              style={styles.otpInput}
                              placeholder="Enter trip OTP"
                              keyboardType="number-pad"
                              value={otpValues[ride.id] || ""}
                              onChangeText={(value) =>
                                setOtpValues((previous) => ({
                                  ...previous,
                                  [ride.id]: value,
                                }))
                              }
                            />
                            <TouchableOpacity
                              style={styles.actionButton}
                              disabled={busy || rideActionId !== null}
                              onPress={() => startTrip(ride.id)}
                            >
                              <Text style={styles.buttonText}>
                                {busy
                                  ? "Please wait..."
                                  : "Verify OTP & Start Trip"}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}

                        {status === "started" && (
                          <TouchableOpacity
                            style={styles.completeButton}
                            disabled={busy || rideActionId !== null}
                            onPress={() => completeTrip(ride.id)}
                          >
                            <Text style={styles.buttonText}>
                              {busy ? "Please wait..." : "Complete Trip"}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })
                )}

                <Text style={styles.sectionTitle}>Completed Rides</Text>

                {rideHistory.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.smallText}>
                      No completed rides yet.
                    </Text>
                  </View>
                ) : (
                  rideHistory.map((ride, index) => {
                    const cashReceived =
                      ride.cashReceived === true ||
                      cashReceivedIds.includes(ride.id);

                    const busy = rideActionId === ride.id;

                    return (
                      <View style={styles.rideCard} key={ride.id || index}>
                        <Text style={styles.cardTitle}>
                          Ride: {ride.bookingCode || ride.id}
                        </Text>
                        <Text style={styles.smallText}>
                          Status: {ride.status}
                        </Text>
                        <Text style={styles.smallText}>
                          Pickup: {ride.pickupAddress || "Not available"}
                        </Text>
                        <Text style={styles.smallText}>
                          Destination: {ride.dropAddress || "Not available"}
                        </Text>
                        <Text style={styles.smallText}>
                          Earnings: ₹{ride.driverEarning ?? 0}
                        </Text>

                        {cashReceived ? (
                          <Text style={styles.cashReceivedText}>
                            ✓ Cash received
                          </Text>
                        ) : (
                          <TouchableOpacity
                            style={styles.actionButton}
                            disabled={busy || rideActionId !== null}
                            onPress={() => markCashReceived(ride.id)}
                          >
                            <Text style={styles.buttonText}>
                              {busy
                                ? "Please wait..."
                                : "Confirm Cash Received"}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })
                )}
              </>
            )}
          </>
        );

      case "Earnings":
        return (
          <>
            <Text style={styles.heading}>My Earnings</Text>
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={loadEarnings}
              disabled={earningsLoading}
            >
              <Text style={styles.refreshText}>
                {earningsLoading ? "Loading..." : "↻ Refresh Earnings"}
              </Text>
            </TouchableOpacity>

            {earningsLoading ? (
              <ActivityIndicator size="large" color="#0b9b70" />
            ) : (
              <>
                <View style={styles.earningCard}>
                  <Text style={styles.smallText}>Net earnings</Text>
                  <Text style={styles.earningAmount}>
                    ₹{earnings.netEarnings.toFixed(2)}
                  </Text>
                  <Text style={styles.smallText}>
                    Your earnings from completed rides
                  </Text>
                </View>
                <View style={styles.earningCard}>
                  <Text style={styles.cardTitle}>Earnings Summary</Text>
                  <Text style={styles.smallText}>
                    Completed rides: {earnings.totalRides}
                  </Text>
                  <Text style={styles.smallText}>
                    Total customer fares: ₹{earnings.totalFare.toFixed(2)}
                  </Text>
                  <Text style={styles.smallText}>
                    Commission due: ₹{earnings.commissionDue.toFixed(2)}
                  </Text>
                  <Text style={styles.smallText}>
                    Net earnings: ₹{earnings.netEarnings.toFixed(2)}
                  </Text>
                </View>
              </>
            )}
          </>
        );

      case "Alerts":
        return (
          <>
            <Text style={styles.heading}>Notifications</Text>
            <View style={styles.notice}>
              <Text style={styles.cardTitle}>Welcome to BeActive 24/7</Text>
              <Text style={styles.smallText}>
                Your driver notifications will appear here.
              </Text>
            </View>
          </>
        );

      case "Profile":
        return (
          <>
            <Text style={styles.heading}>My Profile</Text>
            <View style={styles.profileCard}>
              <Text style={styles.profileIcon}>👤</Text>
              <Text style={styles.cardTitle}>Driver Account</Text>
              <Text style={styles.smallText}>
                Approval status: {approvalStatus}
              </Text>
              <Text style={styles.smallText}>
                Availability: {isOnline ? "Online" : "Offline"}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setScreen("documents")}
            >
              <Text style={styles.buttonText}>📄 My Documents</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.logoutButton} onPress={logout}>
              <Text style={styles.buttonText}>Logout</Text>
            </TouchableOpacity>
          </>
        );
    }
  };

  const tabs: Tab[] = ["Home", "Rides", "Earnings", "Alerts", "Profile"];

  return (
    <View style={styles.dashboard}>
      <View style={styles.header}>
        <Text style={styles.logo}>BeActive 24/7</Text>
        <Text style={styles.headerLabel}>DRIVER APP</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
      >
        {renderContent()}
      </ScrollView>

      <View style={styles.bottomNav}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={styles.tab}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab && styles.activeTabText,
              ]}
            >
              {tab === "Home"
                ? "⌂"
                : tab === "Rides"
                  ? "🚗"
                  : tab === "Earnings"
                    ? "₹"
                    : tab === "Alerts"
                      ? "🔔"
                      : "👤"}
            </Text>
            <Text
              style={[
                styles.tabLabel,
                activeTab === tab && styles.activeTabText,
              ]}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  authContainer: {
    flex: 1,
    backgroundColor: "#f5f7f6",
  },
  authLink: {
    padding: 18,
    alignItems: "center",
  },
  linkText: {
    color: "#087c59",
    fontWeight: "bold",
  },
  dashboard: {
    flex: 1,
    backgroundColor: "#f5f7f6",
  },
  header: {
    backgroundColor: "#0b9b70",
    paddingTop: 48,
    paddingBottom: 18,
    paddingHorizontal: 20,
  },
  logo: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#fff",
  },
  headerLabel: {
    color: "#e0fff3",
    fontSize: 11,
    marginTop: 4,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
  },
  heading: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#14232d",
    marginBottom: 8,
  },
  subtitle: {
    color: "#68777d",
    marginBottom: 22,
  },
  onlineCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#14232d",
    marginBottom: 6,
  },
  smallText: {
    color: "#68777d",
    fontSize: 13,
    lineHeight: 20,
  },
  loadingText: {
    color: "#0b9b70",
    fontSize: 12,
    marginTop: 5,
  },
  notice: {
    backgroundColor: "#fff3cd",
    padding: 18,
    borderRadius: 14,
    marginBottom: 18,
  },
  noticeTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#856404",
    marginBottom: 7,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 18,
  },
  emptyCard: {
    backgroundColor: "#fff",
    padding: 25,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 15,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 15,
  },
  earningCard: {
    backgroundColor: "#fff",
    padding: 25,
    borderRadius: 14,
    marginTop: 15,
  },
  earningAmount: {
    fontSize: 35,
    fontWeight: "bold",
    color: "#0b9b70",
    marginVertical: 12,
  },
  profileCard: {
    backgroundColor: "#fff",
    padding: 25,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 15,
  },
  profileIcon: {
    fontSize: 45,
    marginBottom: 15,
  },
  logoutButton: {
    backgroundColor: "#d94141",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 15,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#14232d",
    marginTop: 20,
    marginBottom: 12,
  },
  rideCard: {
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 14,
    marginBottom: 12,
  },
  refreshButton: {
    backgroundColor: "#0b9b70",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginVertical: 12,
  },
  refreshText: {
    color: "#fff",
    fontWeight: "bold",
  },
  offerSection: {
    marginBottom: 18,
  },
  offerButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 15,
  },
  acceptButton: {
    flex: 1,
    backgroundColor: "#0b9b70",
    padding: 13,
    borderRadius: 9,
    alignItems: "center",
  },
  rejectButton: {
    flex: 1,
    backgroundColor: "#d94141",
    padding: 13,
    borderRadius: 9,
    alignItems: "center",
  },
  actionButton: {
    backgroundColor: "#0b9b70",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15,
  },
  completeButton: {
    backgroundColor: "#1769aa",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15,
  },
  otpInput: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d5ded9",
    borderRadius: 10,
    padding: 14,
    fontSize: 18,
    marginTop: 8,
    marginBottom: 5,
  },
  cashReceivedText: {
    color: "#0b9b70",
    fontWeight: "bold",
    marginTop: 15,
  },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e5e9e7",
    paddingVertical: 10,
    paddingBottom: 16,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tabText: {
    fontSize: 20,
    color: "#68777d",
  },
  tabLabel: {
    fontSize: 10,
    color: "#68777d",
    marginTop: 4,
  },
  activeTabText: {
    color: "#0b9b70",
    fontWeight: "bold",
  },
});