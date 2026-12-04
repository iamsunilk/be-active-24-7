import React from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

type Props = {
  onBookRide: () => void;
  onVehicles: () => void;
  onBookings: () => void;
  onLogout: () => void;
};

export default function HomeScreen({
  onBookRide,
  onVehicles,
  onBookings,
  onLogout,
}: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>BeActive 24/7</Text>
            <Text style={styles.subtitle}>Your journey, our driver.</Text>
          </View>
          <TouchableOpacity onPress={onLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.welcome}>
          <Text style={styles.welcomeTitle}>Welcome!</Text>
          <Text style={styles.welcomeText}>
            Where would you like to go today?
          </Text>
        </View>

        <TouchableOpacity
          style={styles.bookCard}
          activeOpacity={0.8}
          onPress={onBookRide}
        >
          <Text style={styles.bookIcon}>🚗</Text>
          <Text style={styles.bookTitle}>Book a Driver</Text>
          <Text style={styles.bookDescription}>
            Get a professional driver for your own car.
          </Text>
          <Text style={styles.bookAction}>Book Now →</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Manage your account</Text>

        <TouchableOpacity
          style={styles.menuCard}
          activeOpacity={0.7}
          onPress={onVehicles}
        >
          <Text style={styles.menuIcon}>🚘</Text>
          <View style={styles.menuInfo}>
            <Text style={styles.menuTitle}>My Vehicles</Text>
            <Text style={styles.menuDescription}>
              Add, edit or remove your vehicles.
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuCard}
          activeOpacity={0.7}
          onPress={onBookings}
        >
          <Text style={styles.menuIcon}>📋</Text>
          <View style={styles.menuInfo}>
            <Text style={styles.menuTitle}>My Bookings</Text>
            <Text style={styles.menuDescription}>
              View rides, status, OTP and ratings.
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>BeActive 24/7</Text>
          <Text style={styles.footerSubtext}>
            Reliable drivers, whenever you need them.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f7f6",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  logo: {
    fontSize: 23,
    fontWeight: "900",
    color: "#087b57",
  },
  subtitle: {
    color: "#718078",
    fontSize: 13,
    marginTop: 3,
  },
  logoutButton: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e8e3",
  },
  logoutText: {
    color: "#c63b3b",
    fontWeight: "700",
  },
  welcome: {
    marginTop: 35,
    marginBottom: 20,
  },
  welcomeTitle: {
    fontSize: 27,
    fontWeight: "900",
    color: "#17231f",
  },
  welcomeText: {
    color: "#718078",
    fontSize: 15,
    marginTop: 7,
  },
  bookCard: {
    backgroundColor: "#087b57",
    padding: 22,
    borderRadius: 18,
    marginBottom: 30,
  },
  bookIcon: {
    fontSize: 35,
  },
  bookTitle: {
    color: "#ffffff",
    fontSize: 23,
    fontWeight: "900",
    marginTop: 12,
  },
  bookDescription: {
    color: "#e1f5eb",
    fontSize: 14,
    marginTop: 7,
    lineHeight: 21,
  },
  bookAction: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "900",
    marginTop: 18,
  },
  sectionTitle: {
    color: "#26352e",
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 13,
  },
  menuCard: {
    backgroundColor: "#ffffff",
    padding: 17,
    borderRadius: 13,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e8eeeb",
  },
  menuIcon: {
    fontSize: 27,
    marginRight: 14,
  },
  menuInfo: {
    flex: 1,
  },
  menuTitle: {
    color: "#26352e",
    fontSize: 15,
    fontWeight: "800",
  },
  menuDescription: {
    color: "#829088",
    fontSize: 12,
    marginTop: 4,
  },
  arrow: {
    fontSize: 27,
    color: "#0b9b70",
  },
  footer: {
    alignItems: "center",
    marginTop: 30,
  },
  footerText: {
    color: "#087b57",
    fontWeight: "900",
    fontSize: 15,
  },
  footerSubtext: {
    color: "#829088",
    fontSize: 12,
    marginTop: 5,
  },
});