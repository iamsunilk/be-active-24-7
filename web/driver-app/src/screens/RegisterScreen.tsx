
import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ScrollView, Switch
} from "react-native";
import api from "../services/api";

export default function RegisterScreen({ onRegistered }: { onRegistered: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [experienceYears, setExperienceYears] = useState("0");
  const [canDriveManual, setCanDriveManual] = useState(false);
  const [canDriveAutomatic, setCanDriveAutomatic] = useState(true);
  const [loading, setLoading] = useState(false);

 
const register = async () => {
  if (!fullName || !email || !phone || !password || !licenseNumber) {
    Alert.alert("Required", "Please complete all required fields.");
    return;
  }

  if (!canDriveManual && !canDriveAutomatic) {
    Alert.alert("Required", "Select at least one transmission type.");
    return;
  }

  try {
    setLoading(true);

    const payload = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      licenseNumber: licenseNumber.trim(),
      experienceYears: Number(experienceYears),
      canDriveManual,
      canDriveAutomatic
    };

    const response = await api.post("/auth/register/driver", payload);

    console.log("Registration response:", response.data);

    Alert.alert(
  "Application Submitted!",
  "Your driver registration was successful. Your account is now waiting for admin approval. You can log in after approval.",
  [
    {
      text: "OK",
      onPress: onRegistered
    }
  ]
);

  } catch (error: any) {
    console.log("Registration error:", error.response?.data || error.message);

    const message =
      typeof error.response?.data === "string"
        ? error.response.data
        : error.response?.data?.message ||
          error.response?.data?.title ||
          error.message ||
          "Registration failed.";

    Alert.alert("Registration Failed", message);

  } finally {
    setLoading(false);
  }
};

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Driver Registration</Text>

      <TextInput style={styles.input} placeholder="Full name" value={fullName} onChangeText={setFullName} />
      <TextInput style={styles.input} placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
      <TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
      <TextInput style={styles.input} placeholder="Driving license number" value={licenseNumber} onChangeText={setLicenseNumber} />
      <TextInput style={styles.input} placeholder="Experience in years" keyboardType="numeric" value={experienceYears} onChangeText={setExperienceYears} />

      <View style={styles.switchRow}>
        <Text>Can drive manual</Text>
        <Switch value={canDriveManual} onValueChange={setCanDriveManual} />
      </View>

      <View style={styles.switchRow}>
        <Text>Can drive automatic</Text>
        <Switch value={canDriveAutomatic} onValueChange={setCanDriveAutomatic} />
      </View>

      <TouchableOpacity style={styles.button} onPress={register} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? "Registering..." : "Register"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 25, backgroundColor: "#f5f7f6" },
  heading: { fontSize: 24, fontWeight: "bold", textAlign: "center", marginBottom: 25 },
  input: { backgroundColor: "#fff", padding: 14, borderRadius: 10, marginBottom: 13, borderWidth: 1, borderColor: "#ddd" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15 },
  button: { backgroundColor: "#0b9b70", padding: 16, borderRadius: 10, alignItems: "center", marginTop: 10 },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 16 }
});
