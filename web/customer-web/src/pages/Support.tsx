
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { Headphones, Send, ArrowLeft } from "lucide-react";

export default function Support() {
  const navigate = useNavigate();

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();

    setSuccess("");
    setError("");

    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        bookingId: bookingId.trim() || null,
        subject: subject.trim(),
        message: message.trim(),
      };

      await api.post("/support", payload);

      setSuccess("Your support request has been submitted successfully.");
      setSubject("");
      setMessage("");
      setBookingId("");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        "Unable to submit your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-container support-page">
      <button className="back-button" onClick={() => navigate("/")}>
        <ArrowLeft size={17} /> Back to Home
      </button>

      <div className="support-heading">
        <div className="support-icon">
          <Headphones size={32} />
        </div>
        <p className="eyebrow">WE ARE HERE TO HELP</p>
        <h1>Customer Support</h1>
        <p>Tell us what happened. Our support team will review your request.</p>
      </div>

      <form className="support-card" onSubmit={submitTicket}>
        <h2>Submit a Support Request</h2>

        <label htmlFor="subject">Subject</label>
        <input
          id="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="What do you need help with?"
          maxLength={150}
          required
        />

        <label htmlFor="bookingId">Booking ID (optional)</label>
        <input
          id="bookingId"
          value={bookingId}
          onChange={(e) => setBookingId(e.target.value)}
          placeholder="Enter your booking GUID"
        />

        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your issue..."
          rows={6}
          required
        />

        {success && <p className="success-message">{success}</p>}
        {error && <p className="error-message">{error}</p>}

        <button className="submit-button" type="submit" disabled={loading}>
          <Send size={18} />
          {loading ? "Submitting..." : "Submit Request"}
        </button>
      </form>
    </main>
  );
}
