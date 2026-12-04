import { useEffect, useState } from "react";
import {
  RefreshCw,
  MapPin,
  Calendar,
  Car,
  Copy,
  ShieldCheck,
} from "lucide-react";
import api from "../services/api";

interface Booking {
  id: string;
  bookingCode: string;
  status: string;
  type: string;
  estimatedFare: number;
  finalFare: number | null;
  pickupAddress: string;
  dropAddress: string;
  scheduledAt: string;
  tripOtp?: string | null;
}

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadBookings() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/bookings/my", {
        params: { page: 1, pageSize: 50 },
      });

      const data = response.data;
      const rows = Array.isArray(data)
        ? data
        : data.items || data.data || data.results || [];

      setBookings(rows);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load your bookings."
      );
    } finally {
      setLoading(false);
    }
  }

  async function cancelBooking(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    try {
      await api.post(
        `/bookings/${id}/cancel`,
        "Cancelled by customer",
        {
          headers: { "Content-Type": "application/json" },
        }
      );

      await loadBookings();
    } catch (err: any) {
      alert(
        err.response?.data?.message ||
          "Unable to cancel this booking."
      );
    }
  }

  async function copyOtp(otp: string) {
    try {
      await navigator.clipboard.writeText(otp);
      alert("Ride OTP copied!");
    } catch {
      alert(`Your Ride OTP is ${otp}`);
    }
  }

  useEffect(() => {
  loadBookings();

  const interval = setInterval(() => {
    loadBookings();
  }, 5000);

  return () => clearInterval(interval);
}, []);

  const canCancel = (status: string) =>
    ["Requested", "Searching", "Assigned", "DriverArrived"].includes(
      status
    );

  const normalizeStatus = (status: string) =>
    String(status).replace(/[^a-z]/gi, "").toLowerCase();

  return (
    <main className="bookings-page">
      <div className="page-heading">
        <div>
          <span className="tag">BEACTIVE 24/7</span>
          <h1>My Bookings</h1>
          <p>Manage and track your driver bookings.</p>
        </div>

        <button className="refresh-btn" onClick={loadBookings}>
          <RefreshCw size={18} /> Refresh
        </button>
      </div>

      {loading && <p>Loading your bookings...</p>}

      {error && <div className="error">{error}</div>}

      {!loading && !error && bookings.length === 0 && (
        <div className="empty-state">
          <Car size={45} />
          <h2>No bookings yet</h2>
          <p>Your bookings will appear here.</p>
        </div>
      )}

      <div className="booking-list">
        {bookings.map((booking) => {
          const status = normalizeStatus(booking.status);
          const showOtp = Boolean(booking.tripOtp) &&
            !["completed", "cancelledbycustomer", "cancelledbydriver"].includes(status);

          return (
            <article className="booking-item" key={booking.id}>
              <div className="booking-top">
                <div>
                  <h3>{booking.bookingCode}</h3>
                  <span>{booking.type}</span>
                </div>

                <span className="status">{booking.status}</span>
              </div>

              <div className="booking-route">
                <p>
                  <MapPin size={17} /> {booking.pickupAddress}
                </p>
                <p>
                  <MapPin size={17} /> {booking.dropAddress}
                </p>
              </div>

              <p className="booking-date">
                <Calendar size={17} />
                {new Date(booking.scheduledAt).toLocaleString()}
              </p>

              {showOtp && (
                <div
                  style={{
                    margin: "18px 0",
                    padding: "18px",
                    borderRadius: "12px",
                    background: "#eaf8f1",
                    border: "1px solid #a7dfc1",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      color: "#087747",
                      fontWeight: 700,
                    }}
                  >
                    <ShieldCheck size={20} />
                    Your Ride OTP
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      marginTop: "12px",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "30px",
                        letterSpacing: "8px",
                        color: "#075c39",
                      }}
                    >
                      {booking.tripOtp}
                    </strong>

                    <button
                      type="button"
                      onClick={() => copyOtp(booking.tripOtp!)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "10px 14px",
                        border: "none",
                        borderRadius: "8px",
                        background: "#087747",
                        color: "white",
                        cursor: "pointer",
                      }}
                    >
                      <Copy size={16} /> Copy
                    </button>
                  </div>

                  <p style={{ marginBottom: 0, color: "#276448" }}>
                    Share this OTP with your assigned driver only
                    when you are ready to start your ride.
                  </p>
                </div>
              )}

              <div className="booking-bottom">
                <strong>
                  ₹{booking.finalFare ?? booking.estimatedFare}
                </strong>

                {canCancel(booking.status) && (
                  <button
                    className="cancel-btn"
                    onClick={() => cancelBooking(booking.id)}
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
