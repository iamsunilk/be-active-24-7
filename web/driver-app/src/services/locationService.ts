import * as Location from "expo-location";
import api from "./api";

let subscription: Location.LocationSubscription | null = null;
let watchId: number | null = null;
let trackingRun = 0;

export async function startDriverLocationTracking(
  bookingId: string
): Promise<void> {
  const currentRun = ++trackingRun;

  stopCurrentTracking();

  // Chrome browser GPS
  if (
    typeof navigator !== "undefined" &&
    navigator.geolocation
  ) {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (currentRun !== trackingRun) return;

        await sendLocation(
          bookingId,
          position.coords.latitude,
          position.coords.longitude
        );

        if (currentRun !== trackingRun) return;

        watchId = navigator.geolocation.watchPosition(
          async (nextPosition) => {
            if (currentRun !== trackingRun) return;

            await sendLocation(
              bookingId,
              nextPosition.coords.latitude,
              nextPosition.coords.longitude
            );
          },
          (error) => console.log("Browser GPS error:", error.message),
          {
            enableHighAccuracy: true,
            maximumAge: 3000,
            timeout: 15000,
          }
        );
      },
      (error) => {
        console.log("Browser GPS permission/error:", error.message);
        throw new Error(error.message);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 15000,
      }
    );

    return;
  }

  // Android / native GPS
  const permission = await Location.requestForegroundPermissionsAsync();

  if (currentRun !== trackingRun) return;

  if (!permission.granted) {
    throw new Error("Location permission was not granted.");
  }

  const current = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  if (currentRun !== trackingRun) return;

  await sendLocation(
    bookingId,
    current.coords.latitude,
    current.coords.longitude
  );

  if (currentRun !== trackingRun) return;

  subscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: 5000,
      distanceInterval: 10,
    },
    async (position) => {
      if (currentRun !== trackingRun) return;

      await sendLocation(
        bookingId,
        position.coords.latitude,
        position.coords.longitude
      );
    }
  );
}

async function sendLocation(
  bookingId: string,
  lat: number,
  lng: number
) {
  try {
    await api.post("/driver/location", {
      bookingId,
      lat,
      lng,
    });
    console.log("Driver GPS sent:", lat, lng);
  } catch (error) {
    console.log("GPS API update failed:", error);
  }
}

function stopCurrentTracking() {
  if (subscription) {
    subscription.remove();
    subscription = null;
  }

  if (
    watchId !== null &&
    typeof navigator !== "undefined" &&
    navigator.geolocation
  ) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
}

export function stopDriverLocationTracking(): void {
  trackingRun++;
  stopCurrentTracking();
}