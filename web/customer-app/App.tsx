import React, { useEffect, useState } from "react";
import {
  View,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import * as SecureStore from "expo-secure-store";

import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import HomeScreen from "./src/screens/HomeScreen";
import VehiclesScreen from "./src/screens/VehiclesScreen";
import BookRideScreen from "./src/screens/BookRideScreen";
import MyBookingsScreen from "./src/screens/MyBookingsScreen";

type Screen =
  | "loading"
  | "login"
  | "register"
  | "home"
  | "vehicles"
  | "bookRide"
  | "bookings";

const removeToken = async () => {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("customer_token");
  } else {
    await SecureStore.deleteItemAsync("customer_token");
  }
};

export default function App() {
  const [screen, setScreen] = useState<Screen>("loading");

  useEffect(() => {
    checkLogin();
  }, []);

  const checkLogin = async () => {
    try {
      const token =
        typeof window !== "undefined"
          ? window.localStorage.getItem("customer_token")
          : await SecureStore.getItemAsync("customer_token");

      setScreen(token ? "home" : "login");
    } catch (error) {
      console.log("Login check error:", error);
      setScreen("login");
    }
  };

  const logout = async () => {
    await removeToken();
    setScreen("login");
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
      <LoginScreen
        onLogin={() => setScreen("home")}
        onRegister={() => setScreen("register")}
      />
    );
  }

  if (screen === "register") {
    return (
      <RegisterScreen
        onRegistered={() => setScreen("login")}
      />
    );
  }

  if (screen === "vehicles") {
    return <VehiclesScreen onBack={() => setScreen("home")} />;
  }

  if (screen === "bookRide") {
    return <BookRideScreen onBack={() => setScreen("home")} />;
  }

  if (screen === "bookings") {
    return <MyBookingsScreen onBack={() => setScreen("home")} />;
  }

  return (
    <HomeScreen
      onBookRide={() => setScreen("bookRide")}
      onVehicles={() => setScreen("vehicles")}
      onBookings={() => {
        console.log("Navigating to My Bookings");
        setScreen("bookings");
      }}
      onLogout={logout}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
});