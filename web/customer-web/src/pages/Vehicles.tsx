
import { useEffect, useState } from "react";
import api from "../services/api";

type Vehicle = {
  id: string;
  brand: string;
  model: string;
  plateNumber: string;
  transmission: string;
  isDefault: boolean;
};

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [transmission, setTransmission] = useState("Manual");
  const [isDefault, setIsDefault] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadVehicles() {
    try {
      const response = await api.get("/vehicles");
      setVehicles(response.data);
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
        "Unable to load vehicles. Please log in as a customer."
      );
    }
  }

  useEffect(() => {
    loadVehicles();
  }, []);

  async function addVehicle(e: React.FormEvent) {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      await api.post("/vehicles", {
        brand,
        model,
        plateNumber,
        transmission,
        isDefault,
      });

      setBrand("");
      setModel("");
      setPlateNumber("");
      setTransmission("Manual");
      setIsDefault(false);

      setMessage("Vehicle added successfully!");
      await loadVehicles();
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
        error.response?.data?.title ||
        "Could not add vehicle."
      );
    } finally {
      setLoading(false);
    }
  }

  async function deleteVehicle(id: string) {
    if (!window.confirm("Are you sure you want to delete this vehicle?")) {
      return;
    }

    try {
      await api.delete(`/vehicles/${id}`);
      setMessage("Vehicle deleted successfully.");
      await loadVehicles();
    } catch (error: any) {
      setMessage(
        error.response?.data?.message || "Could not delete vehicle."
      );
    }
  }

  return (
    <main className="vehicles-page page-container">
      <section className="booking-form">
        <h1>My Vehicles</h1>
        <p>Register your own vehicle before booking a driver.</p>

        {message && <p className={`vehicle-message ${message.toLowerCase().includes("success") ? "success" : "error"}`} role="status">{message}</p>}

        <form className="vehicle-form" onSubmit={addVehicle}>
          <label>Vehicle brand</label>
          <input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Toyota"
            required
          />

          <label>Vehicle model</label>
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Innova"
            required
          />

          <label>Registration number</label>
          <input
            value={plateNumber}
            onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
            placeholder="TN00AB1234"
            required
          />

          <label>Transmission</label>
          <select
            value={transmission}
            onChange={(e) => setTransmission(e.target.value)}
          >
            <option value="Manual">Manual</option>
            <option value="Automatic">Automatic</option>
          </select>

          <label className="vehicle-default-option">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            Set as default vehicle
          </label>

          <button className="vehicle-submit-button" type="submit" disabled={loading}>
            {loading ? "Adding..." : "Add Vehicle"}
          </button>
        </form>
      </section>

      <section className="booking-list">
        <h2>Registered Vehicles</h2>

        {vehicles.length === 0 ? (
          <p>No vehicles registered yet.</p>
        ) : (
          vehicles.map((vehicle) => (
            <article className="booking-card" key={vehicle.id}>
              <h3>{vehicle.brand} {vehicle.model}</h3>
              <p>Registration: {vehicle.plateNumber}</p>
              <p>Transmission: {vehicle.transmission}</p>
              {vehicle.isDefault && <strong>Default Vehicle</strong>}

              <button
                className="vehicle-delete-button"
                type="button"
                onClick={() => deleteVehicle(vehicle.id)}
              >
                Delete
              </button>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
