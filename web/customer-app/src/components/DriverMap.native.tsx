
import React from "react";
import MapView, { Marker } from "react-native-maps";
import { StyleSheet } from "react-native";

type Props = {
  latitude: number;
  longitude: number;
};

export default function DriverMap({ latitude, longitude }: Props) {
  return (
    <MapView
      style={styles.map}
      region={{
        latitude,
        longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      }}
    >
      <Marker
        coordinate={{ latitude, longitude }}
        title="Your Driver"
        description="Current driver location"
      />
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
    width: "100%",
  },
});
