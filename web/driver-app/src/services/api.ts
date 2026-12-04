
import axios from "axios";
import * as SecureStore from "expo-secure-store";

const getDriverToken = async () => {
  if (typeof window !== "undefined") {
    return window.localStorage.getItem("driver_token");
  }

  return await SecureStore.getItemAsync("driver_token");
};

const api = axios.create({
  baseURL:
    process.env.EXPO_PUBLIC_API_URL ||
    "http://192.168.1.12:5000/api",
});

api.interceptors.request.use(async (config) => {
  const token = await getDriverToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Do not force application/json for file uploads.
  if (
    typeof FormData !== "undefined" &&
    config.data instanceof FormData
  ) {
    config.headers.delete("Content-Type");
  } else {
    config.headers.set("Content-Type", "application/json");
  }

  return config;
});

export default api;
