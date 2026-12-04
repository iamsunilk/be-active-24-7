
import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert
} from "react-native";
import api from "../services/api";
import * as SecureStore from "expo-secure-store";

export default function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!email || !password) {
      Alert.alert("Required", "Enter email and password");
      return;
    }

    try {
      setLoading(true);
      const response = await api.post("/auth/login", { email, password });
      const data = response.data;

      if (data.role?.toLowerCase() !== "driver") {
        Alert.alert("Access denied", "This account is not a driver account.");
        return;
      }

      if (!data.token) {
        Alert.alert("Login failed", "Server did not return an access token.");
        return;
      }

      if (typeof window !== "undefined") {
        window.localStorage.setItem("driver_token", data.token);
      } else {
        await SecureStore.setItemAsync("driver_token", data.token);
      }

      onLogin();
    } catch (error: any) {
      Alert.alert(
        "Login failed",
        error.response?.data?.message || "Please check your details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>BeActive 24/7</Text>
      <Text style={styles.heading}>Driver Login</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={login}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Logging in..." : "Login"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 25,
    backgroundColor: "#f5f7f6"
  },
  logo: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#0b9b70",
    textAlign: "center",
    marginBottom: 15
  },
  heading: {
    fontSize: 23,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 25
  },
  input: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ddd"
  },
  button: {
    backgroundColor: "#0b9b70",
    padding: 16,
    borderRadius: 10,
    alignItems: "center"
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16
  }
});
