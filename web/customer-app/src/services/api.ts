import axios from "axios";
import * as SecureStore from "expo-secure-store";

const getToken = async () => {
  if (typeof window !== "undefined") {
    return window.localStorage.getItem("customer_token");
  }

  return await SecureStore.getItemAsync("customer_token");
};

const api = axios.create({
  baseURL:
    process.env.EXPO_PUBLIC_API_URL ||
    "http://192.168.1.12:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  const token = await getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;