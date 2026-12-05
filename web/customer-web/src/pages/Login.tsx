
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      const data = response.data;
      const token = data.token || data.accessToken;

      if (!token) {
        throw new Error(
          "Login response did not contain an access token."
        );
      }

      // Save token using both keys for compatibility.
      localStorage.setItem("beactive_token", token);
      localStorage.setItem("token", token);

      // Update Navbar immediately.
      window.dispatchEvent(new Event("authChanged"));

      navigate("/");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Login failed. Please check your details."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleLogin}>
        <h1>Welcome Back</h1>

        <p>Sign in to your BeActive account</p>

        {error && (
          <div className="error">
            {error}
          </div>
        )}

        <label>Email Address</label>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="you@example.com"
        />

        <label>Password</label>

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Enter password"
        />

        <button
          type="submit"
          className="beactive-primary-btn"
          disabled={loading}
        >
          {loading ? "Signing in..." : "Login"}
        </button>

        <p>
          Don't have an account?{" "}
          <Link to="/register">Register</Link>
        </p>
      </form>
    </main>
  );
}
