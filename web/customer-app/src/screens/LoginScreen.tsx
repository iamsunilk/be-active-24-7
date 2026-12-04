
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import api from "../services/api";

type Props = {
  onLogin: () => void;
  onRegister: () => void;
};

export default function LoginScreen({ onLogin, onRegister }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Required", "Enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/login", {
        email: email.trim(),
        password,
      });

      const data = response.data;

      if (String(data.role).toLowerCase() !== "customer") {
        Alert.alert("Access denied", "Please use a customer account.");
        return;
      }

      const token = data.token;

      if (!token) {
        Alert.alert("Login failed", "Authentication token was not returned.");
        return;
      }

      if (typeof window !== "undefined") {
        window.localStorage.setItem("customer_token", token);
      } else {
        await SecureStore.setItemAsync("customer_token", token);
      }

      onLogin();
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.title ||
        "Please check your email and password.";

      Alert.alert("Login failed", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>BeActive 24/7</Text>
      <Text style={styles.heading}>Welcome Back!</Text>
      <Text style={styles.subtitle}>Login to book your personal driver</Text>

      <TextInput
        style={styles.input}
        placeholder="Email address"
        keyboardType="email-address"
        autoCapitalize="none"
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
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={onRegister}>
        <Text style={styles.link}>
          Don't have an account? Register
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
    backgroundColor: "#f5f7f6",
  },
  logo: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#0b9b70",
    textAlign: "center",
    marginBottom: 35,
  },
  heading: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#14232d",
    marginBottom: 8,
  },
  subtitle: {
    color: "#68777d",
    marginBottom: 25,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#0b9b70",
    padding: 17,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "bold",
  },
  link: {
    color: "#0b9b70",
    textAlign: "center",
    marginTop: 25,
    fontWeight: "bold",
  },
});
