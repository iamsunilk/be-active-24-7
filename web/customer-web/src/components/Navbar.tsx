
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useLocation
} from "react-router-dom";

import {
  Menu,
  X,
  User,
  CalendarDays,
  Car,
  Headset,
  LogOut
} from "lucide-react";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(localStorage.getItem("beactive_token"))
  );

  useEffect(() => {
    const checkLogin = () => {
      setIsLoggedIn(
        Boolean(localStorage.getItem("beactive_token"))
      );
    };

    window.addEventListener("authChanged", checkLogin);
    window.addEventListener("storage", checkLogin);

    return () => {
      window.removeEventListener("authChanged", checkLogin);
      window.removeEventListener("storage", checkLogin);
    };
  }, []);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  const logout = () => {
    localStorage.removeItem("beactive_token");
    localStorage.removeItem("token");

    setIsLoggedIn(false);

    window.dispatchEvent(new Event("authChanged"));

    closeMenu();
    navigate("/login");
  };

  const goToSection = (section: string) => {
    closeMenu();

    if (location.pathname === "/") {
      document.getElementById(section)?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      if (location.hash !== `#${section}`) {
        window.history.replaceState(
          null,
          "",
          `/#${section}`
        );
      }
    } else {
      navigate(`/#${section}`);
    }
  };

  return (
    <header className="navbar">

      <Link
        to="/"
        className="navbar-brand"
        onClick={closeMenu}
      >
        <span className="brand-icon">
          <Car size={23} />
        </span>

        <span>
          BeActive <strong>24/7</strong>
        </span>
      </Link>

      <button
        type="button"
        className="mobile-menu-button"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <nav className={`navbar-links ${menuOpen ? "open" : ""}`}>

        <Link to="/" onClick={closeMenu}>
          Home
        </Link>

        <button
          type="button"
          className="navbar-section-link"
          onClick={() => goToSection("services")}
        >
          Services
        </button>

        <button
          type="button"
          className="navbar-section-link"
          onClick={() => goToSection("how-it-works")}
        >
          How it works
        </button>

        <Link to="/book-ride" onClick={closeMenu}>
          Book a Driver
        </Link>

        {isLoggedIn ? (
          <>
            <Link to="/my-bookings" onClick={closeMenu}>
              <CalendarDays size={16} />
              My Bookings
            </Link>

            <Link to="/profile" onClick={closeMenu}>
              <User size={16} />
              Profile
            </Link>

            <Link to="/support" onClick={closeMenu}>
              <Headset size={16} />
              Support
            </Link>

            <button
              type="button"
              className="navbar-logout"
              onClick={logout}
            >
              <LogOut size={16} />
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/support" onClick={closeMenu}>
              Support
            </Link>

            <Link to="/login" onClick={closeMenu}>
              Login
            </Link>

            <Link
              to="/register"
              className="navbar-register"
              onClick={closeMenu}
            >
              Get Started
            </Link>
          </>
        )}

      </nav>
    </header>
  );
}