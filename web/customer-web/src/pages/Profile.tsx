
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { User, Mail, Phone, Shield, LogOut } from "lucide-react";

interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
}

export default function Profile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    api.get("/auth/me")
      .then((response) => setProfile(response.data))
      .catch((err) => {
        setError(
          err.response?.data?.message ||
          "Unable to load your profile. Please sign in again."
        );
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  if (loading) {
    return <div className="page-container">Loading profile...</div>;
  }

  if (error || !profile) {
    return (
      <div className="page-container">
        <h2>Profile unavailable</h2>
        <p>{error || "Please sign in to continue."}</p>
        <button onClick={() => navigate("/login")}>Go to Login</button>
      </div>
    );
  }

  const details = [
    { label: "Full Name", value: profile.fullName, icon: User },
    { label: "Email Address", value: profile.email, icon: Mail },
    { label: "Phone Number", value: profile.phone, icon: Phone },
    { label: "Account Role", value: profile.role, icon: Shield },
  ];

  return (
    <main className="page-container profile-page">
      <div className="profile-heading">
        <div>
          <p className="eyebrow">MY ACCOUNT</p>
          <h1>My Profile</h1>
          <p>Manage and view your BeActive 24/7 account details.</p>
        </div>
        <div className="profile-avatar">
          <User size={34} />
        </div>
      </div>

      <section className="profile-card">
        <h2>Personal Information</h2>

        {details.map(({ label, value, icon: Icon }) => (
          <div className="profile-detail" key={label}>
            <div className="profile-detail-icon">
              <Icon size={20} />
            </div>
            <div>
              <span>{label}</span>
              <strong>{value || "Not provided"}</strong>
            </div>
          </div>
        ))}

        <div className="profile-actions">
          <button className="logout-button" onClick={logout}>
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </section>
    </main>
  );
}
