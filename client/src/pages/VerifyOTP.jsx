
import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import API_URL from "../services/api";

function VerifyOTP() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email) {
      setError("Email not found. Please register again.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "OTP verification failed.");
      }

      setMessage("Email verified successfully! Redirecting to login...");

      setTimeout(() => {
        navigate("/login", {
          state: { message: "Your account has been verified. Please login." },
        });
      }, 1200);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");

    if (!email) {
      setError("Email not found. Please register again.");
      return;
    }

    try {
      setResending(true);

      const response = await fetch(`${API_URL}/auth/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to resend OTP.");
      }

      setMessage(data.message || "A new OTP has been sent to your email.");
    } catch (err) {
      setError(err.message || "Unable to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  if (!email) {
    return (
      <div className="auth-page">
        <div className="login-card">
          <h2>Email not found</h2>
          <p>Please register again to receive your verification OTP.</p>
          <Link to="/register">Go to Register</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="login-card">
        <div className="login-intro">
          <h1>Verify Your Email</h1>
          <p>Enter the 6-digit OTP sent to your email address.</p>
        </div>

        <p><strong>{email}</strong></p>

        <form onSubmit={handleVerify}>
          <div className="login-form-group">
            <label htmlFor="otp">Enter OTP</label>
            <div className="input-wrapper">
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength="6"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                required
              />
            </div>
          </div>

          {error && <p className="error-message">{error}</p>}
          {message && <p className="success-message">{message}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <p>
          Didn't receive the OTP?{" "}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
          >
            {resending ? "Sending..." : "Resend OTP"}
          </button>
        </p>

        <p>
          <Link to="/register">Back to Register</Link>
        </p>
      </div>
    </div>
  );
}

export default VerifyOTP;
