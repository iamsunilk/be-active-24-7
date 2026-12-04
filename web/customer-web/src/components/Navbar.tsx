
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu, X, User, CalendarDays, Car, Headset, LogOut
} from "lucide-react";

export default function Navbar() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const isLoggedIn = Boolean(localStorage.getItem("token"));

  const logout = () => {
    localStorage.removeItem("token");
    setMenuOpen(false);
    navigate("/login");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand" onClick={closeMenu}>
        <span className="brand-icon"><Car size={23} /></span>
        <span>BeActive <strong>24/7</strong></span>
      </Link>

      <button
        className="mobile-menu-button"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <nav className={`navbar-links ${menuOpen ? "open" : ""}`}>
        <Link to="/" onClick={closeMenu}>Home</Link>
        <Link to="/book-ride" onClick={closeMenu}>Book a Driver</Link>

        {isLoggedIn ? (
          <>
            <Link to="/my-bookings" onClick={closeMenu}>
              <CalendarDays size={16} /> My Bookings
            </Link>
            <Link to="/profile" onClick={closeMenu}>
              <User size={16} /> Profile
            </Link>
            <Link to="/support" onClick={closeMenu}>
              <Headset size={16} /> Support
            </Link>
            <button className="navbar-logout" onClick={logout}>
              <LogOut size={16} /> Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/support" onClick={closeMenu}>Support</Link>
            <Link to="/login" onClick={closeMenu}>Login</Link>
            <Link to="/register" className="navbar-register" onClick={closeMenu}>
              Get Started
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
