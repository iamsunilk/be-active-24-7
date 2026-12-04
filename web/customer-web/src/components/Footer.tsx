
import { Link } from "react-router-dom";
import { Car, Mail, Headset } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            <Car size={23} /> BeActive 24/7
          </Link>
          <p>
            Your car, your journey, our professional drivers.
            Drive with confidence, whenever you need.
          </p>
        </div>

        <div className="footer-links">
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <Link to="/book-ride">Book a Driver</Link>
          <Link to="/my-bookings">My Bookings</Link>
          <Link to="/profile">My Profile</Link>
        </div>

        <div className="footer-links">
          <h3>Help</h3>
          <Link to="/support"><Headset size={15} /> Customer Support</Link>
          <a href="mailto:support@beactive247.com">
            <Mail size={15} /> Email Support
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} BeActive 24/7. All rights reserved.
      </div>
    </footer>
  );
}
