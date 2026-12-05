
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { MapPin } from "lucide-react";

type Vehicle = {
  id: string;
  brand: string;
  model: string;
  plateNumber: string;
  transmission: "Manual" | "Automatic";
  isDefault: boolean;
};

type BookingType =
  | "Hourly"
  | "OneWayDrop"
  | "RoundTrip"
  | "Outstation"
  | "Daily";

type FareEstimate = {
  distanceKm: number;
  baseFare: number;
  nightCharge: number;
  estimatedFare: number;
  commissionEstimate: number;
  driverEarningEstimate: number;
};

type BookingResponse = {
  id: string;
  bookingCode: string;
  status: string;
  estimatedFare: number;
  tripOtp: string;
};


type GeoResult = { lat: string; lon: string; display_name: string };
type LocationFieldProps = {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onSelect: (location: GeoResult) => void;
};

function LocationField({ label, value, placeholder, onChange, onSelect }: LocationFieldProps) {
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedValue, setSelectedValue] = useState("");

  useEffect(() => {
    const query = value.trim();
    if (query.length < 3 || query === selectedValue) { setResults([]); setOpen(false); return; }
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        setSearching(true);
        const response = await api.get<GeoResult[]>("/geo/search", { params: { q: query } });
        if (active) { setResults(response.data || []); setOpen(true); }
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 450);
    return () => { active = false; window.clearTimeout(timer); };
  }, [value, selectedValue]);

  return (
    <div className="location-field">
      <label>{label}</label>
      <div className="location-input-wrap">
        <MapPin size={17} />
        <input
          value={value}
          onChange={(event) => { setSelectedValue(""); onChange(event.target.value); setOpen(false); }}
          onFocus={() => { if (results.length) setOpen(true); }}
          placeholder={placeholder}
          autoComplete="off"
          required
        />
        {searching && <span className="location-searching">Searching</span>}
      </div>
      {open && results.length > 0 && (
        <div className="location-suggestions" role="listbox">
          {results.map((result, index) => (
            <button type="button" key={`${result.lat}-${result.lon}-${index}`} onClick={() => { setSelectedValue(result.display_name); onSelect(result); setOpen(false); }}>
              <MapPin size={15} /><span>{result.display_name}</span>
            </button>
          ))}
        </div>
      )}
      {value.trim().length >= 3 && !searching && open && results.length === 0 && (
        <div className="location-empty">No matching locations. Try a nearby landmark or area.</div>
      )}
    </div>
  );
}

export default function BookRide() {
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");

  const [type, setType] = useState<BookingType>("Hourly");
  const [pickupAddress, setPickupAddress] = useState("");
  const [pickupLat, setPickupLat] = useState("");
  const [pickupLng, setPickupLng] = useState("");
  const [dropAddress, setDropAddress] = useState("");
  const [dropLat, setDropLat] = useState("");
  const [dropLng, setDropLng] = useState("");

  const [scheduledAt, setScheduledAt] = useState("");
  const [bookedHours, setBookedHours] = useState("2");
  const [bookedDays, setBookedDays] = useState("1");

  const [fare, setFare] = useState<FareEstimate | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingVehicles, setLoadingVehicles] = useState(true);

  useEffect(() => {
    loadVehicles();
  }, []);

  async function loadVehicles() {
    try {
      setLoadingVehicles(true);

      const response = await api.get("/vehicles");
      const list: Vehicle[] = response.data;

      setVehicles(list);

      const defaultVehicle = list.find((v) => v.isDefault);
      if (defaultVehicle) {
        setVehicleId(defaultVehicle.id);
      } else if (list.length > 0) {
        setVehicleId(list[0].id);
      }
    } catch (error: any) {
      setMessage(
        error.response?.status === 401
          ? "Please log in with your customer account."
          : error.response?.data?.message || "Could not load vehicles."
      );
    } finally {
      setLoadingVehicles(false);
    }
  }

  function buildRequest() {
    if (!vehicleId) throw new Error("Please select a vehicle.");
    if (!pickupAddress.trim()) throw new Error("Enter pickup address.");

    const lat = Number(pickupLat);
    const lng = Number(pickupLng);

    if (!pickupLat.trim() || !pickupLng.trim() ||
        !Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new Error("Enter valid pickup latitude and longitude.");
    }

    const hasDrop = type !== "Hourly" && type !== "Daily";

    if (hasDrop && !dropAddress.trim()) {
      throw new Error("Enter destination address.");
    }

    const dLat = dropLat.trim() ? Number(dropLat) : null;
    const dLng = dropLng.trim() ? Number(dropLng) : null;

    if (hasDrop && (
      dLat === null || dLng === null ||
      !Number.isFinite(dLat) || !Number.isFinite(dLng)
    )) {
      throw new Error("Enter valid destination latitude and longitude.");
    }

    if (!scheduledAt) throw new Error("Select date and time.");

    const hours = type === "Hourly" ? Number(bookedHours) : null;
    const days = type === "Daily" ? Number(bookedDays) : null;

    if (hours !== null && (!Number.isInteger(hours) || hours < 1)) {
      throw new Error("Booked hours must be at least 1.");
    }

    if (days !== null && (!Number.isInteger(days) || days < 1)) {
      throw new Error("Booked days must be at least 1.");
    }

    return {
      vehicleId,
      type,
      pickupAddress: pickupAddress.trim(),
      pickupLat: lat,
      pickupLng: lng,
      dropAddress: hasDrop ? dropAddress.trim() : null,
      dropLat: hasDrop ? dLat : null,
      dropLng: hasDrop ? dLng : null,
      scheduledAt: new Date(scheduledAt).toISOString(),
      bookedHours: hours,
      bookedDays: days,
    };
  }

  async function estimateFare() {
    try {
      setMessage("");
      setFare(null);

      const request = buildRequest();

      const response = await api.post("/bookings/estimate", {
        type: request.type,
        pickupLat: request.pickupLat,
        pickupLng: request.pickupLng,
        dropLat: request.dropLat,
        dropLng: request.dropLng,
        dropAddress: request.dropAddress,
        bookedHours: request.bookedHours,
        bookedDays: request.bookedDays,
        scheduledAt: request.scheduledAt,
      });

      setFare(response.data);
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
        error.response?.data?.title ||
        error.message ||
        "Fare estimation failed."
      );
    }
  }

  async function createBooking(e: React.FormEvent) {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      const request = buildRequest();

      const response = await api.post<BookingResponse>(
        "/bookings",
        request
      );

      setMessage(
        `Booking created! Booking code: ${response.data.bookingCode}`
      );

      setFare(null);
      setTimeout(() => navigate("/my-bookings"), 2000);
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
        error.response?.data?.title ||
        error.message ||
        "Booking could not be created."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="booking-page">
      <section className="booking-form">
        <h1>Book Your Driver</h1>
        <p>Hire a professional driver to drive your own vehicle.</p>

        {message && (
          <div className="form-message" role="alert">
            {message}
          </div>
        )}

        {loadingVehicles ? (
          <p>Loading your vehicles...</p>
        ) : vehicles.length === 0 ? (
          <div>
            <p>You haven't registered a vehicle yet.</p>
            <button type="button" onClick={() => navigate("/vehicles")}>
              Add Vehicle
            </button>
          </div>
        ) : (
          <form onSubmit={createBooking}>
            <label>Choose your vehicle</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              required
            >
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.brand} {vehicle.model} - {vehicle.plateNumber}
                  {vehicle.isDefault ? " (Default)" : ""}
                </option>
              ))}
            </select>

            <label>Booking type</label>
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value as BookingType);
                setFare(null);
              }}
            >
              <option value="Hourly">Hourly</option>
              <option value="OneWayDrop">One Way Drop</option>
              <option value="RoundTrip">Round Trip</option>
              <option value="Outstation">Outstation</option>
              <option value="Daily">Daily</option>
            </select>

            {type === "Hourly" && (
              <>
                <label>Number of hours</label>
                <input
                  type="number"
                  min="1"
                  value={bookedHours}
                  onChange={(e) => setBookedHours(e.target.value)}
                  required
                />
              </>
            )}

            {type === "Daily" && (
              <>
                <label>Number of days</label>
                <input
                  type="number"
                  min="1"
                  value={bookedDays}
                  onChange={(e) => setBookedDays(e.target.value)}
                  required
                />
              </>
            )}

            <LocationField
              label="Pickup location"
              value={pickupAddress}
              placeholder="Search area, street or landmark"
              onChange={(value) => { setPickupAddress(value); setPickupLat(""); setPickupLng(""); }}
              onSelect={(location) => { setPickupAddress(location.display_name); setPickupLat(location.lat); setPickupLng(location.lon); }}
            />

            {type !== "Hourly" && type !== "Daily" && (
              <LocationField
                label="Destination"
                value={dropAddress}
                placeholder="Search destination area or landmark"
                onChange={(value) => { setDropAddress(value); setDropLat(""); setDropLng(""); }}
                onSelect={(location) => { setDropAddress(location.display_name); setDropLat(location.lat); setDropLng(location.lon); }}
              />
            )}
            <p className="location-help">Choose a suggested location so we can calculate your fare accurately.</p>

            <label>Scheduled date and time</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                .toISOString().slice(0, 16)}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
            />

            <button
  type="button"
  className="beactive-secondary-btn"
  onClick={estimateFare}
>
  Estimate Fare
</button>

            {fare && (
              <div className="fare-result">
                <h3>Fare Estimate</h3>
                <p>Distance: {fare.distanceKm} km</p>
                <p>Base fare: ₹{fare.baseFare}</p>
                <p>Night charge: ₹{fare.nightCharge}</p>
                <h2>Estimated total: ₹{fare.estimatedFare}</h2>
              </div>
            )}

            <button
  type="submit"
  className="beactive-primary-btn"
  disabled={loading}
>
  {loading ? "Creating booking..." : "Confirm Booking"}
</button>
          </form>
        )}
      </section>
    </main>
  );
}
