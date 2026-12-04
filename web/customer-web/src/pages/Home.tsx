
import { Link } from "react-router-dom";
import { Car, Clock, ShieldCheck, MapPin } from "lucide-react";

export default function Home() {
  return (
    <main className="home">
      <section className="hero">
        <div className="hero-content">
          <span className="tag">BEACTIVE 24/7</span>
          <h1>Your Car. Your Driver. Your Convenience.</h1>
          <p>
            Need someone to drive your own car?
            Book a trusted driver whenever you need one.
          </p>

          <div className="hero-actions">
            <Link to="/book-ride" className="primary-btn">
              Book a Driver
            </Link>
            <Link to="/register" className="secondary-btn">
              Get Started
            </Link>
          </div>
        </div>
        <div className="hero-icon">
          <Car size={150} />
        </div>
      </section>

      <section className="features">
        <h2>Why Choose BeActive?</h2>
        <div className="feature-grid">
          <article>
            <ShieldCheck size={35} />
            <h3>Trusted Drivers</h3>
            <p>Driver approval and verification process.</p>
          </article>
          <article>
            <Clock size={35} />
            <h3>Available 24/7</h3>
            <p>Book a driver whenever you need one.</p>
          </article>
          <article>
            <MapPin size={35} />
            <h3>Convenient Pickup</h3>
            <p>Tell us where you need your driver.</p>
          </article>
        </div>
      </section>

      <section className="cta">
        <h2>Ready for your next ride?</h2>
        <Link to="/book-ride" className="primary-btn">
          Book Now
        </Link>
      </section>
    </main>
  );
}
