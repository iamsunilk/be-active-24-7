
import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function DriverMap() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Live driver map
      </Text>

      <Text style={styles.message}>
        Open BeActive 24/7 in Expo Go on your Android phone to view your driver's live location.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 250,
    backgroundColor: "#e8f7f1",
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#087b57",
    textAlign: "center",
  },
  message: {
    marginTop: 10,
    color: "#52645a",
    textAlign: "center",
  },
});
