import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

function getCookie(name) {
  const cookies = document.cookie.split(";");

  for (const cookie of cookies) {
    const [key, ...value] = cookie.trim().split("=");

    if (key === name) {
      return decodeURIComponent(value.join("="));
    }
  }

  return "";
}

async function readResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `Unexpected server response (${response.status}). Please try again.`
    );
  }
}

async function getCSRFToken() {
  const response = await fetch(`${API_URL}/auth/csrf/`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json"
    }
  });

  const data = await readResponse(response);

  if (!response.ok) {
    throw new Error(
      data.error || "Unable to initialize secure registration."
    );
  }

  const token =
    data.csrfToken ||
    data.csrf_token ||
    getCookie("csrftoken");

  if (!token) {
    throw new Error(
      "Security token missing. Please refresh the page and try again."
    );
  }

  return token;
}

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: ""
  });

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    const nextValue =
      name === "mobile"
        ? value.replace(/\D/g, "").slice(0, 10)
        : value;

    setFormData((previous) => ({
      ...previous,
      [name]: nextValue
    }));

    setError("");
    setSuccess("");
  };

  const validateForm = () => {
    const fullName = formData.fullName.trim();
    const email = formData.email.trim();
    const mobile = formData.mobile.trim();
    const password = formData.password;
    const confirmPassword = formData.confirmPassword;

    if (!fullName || !email || !mobile || !password || !confirmPassword) {
      return "Please fill in all fields.";
    }

    if (fullName.length < 2) {
      return "Please enter your full name.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Please enter a valid email address.";
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return "Please enter a valid 10-digit Indian mobile number.";
    }

    if (password.length < 8) {
      return "Password must contain at least 8 characters.";
    }

    if (password !== confirmPassword) {
      return "Passwords do not match.";
    }

    if (!agreeTerms) {
      return "Please accept the Terms and Conditions.";
    }

    return "";
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      const csrfToken = await getCSRFToken();

      const payload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        mobile: formData.mobile.trim(),
        password: formData.password
      };

      const response = await fetch(`${API_URL}/auth/register/`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRFToken": csrfToken
        },
        body: JSON.stringify(payload)
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          "Registration failed. Please try again."
        );
      }

      setSuccess(
        data.message ||
        "Your NovaMart account has been created successfully."
      );

      setFormData({
        fullName: "",
        email: "",
        mobile: "",
        password: "",
        confirmPassword: ""
      });

      // Allow the success message to be visible before navigating.
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1200);

    } catch (err) {
      console.error("Registration error:", err);

      setError(
        err.message || "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <main className="nm-register-page">
        <div className="nm-register-container">

          {/* LEFT BRAND PANEL */}
          <section className="nm-register-brand">
            <div className="nm-register-brand-content">
              <span className="nm-register-brand-tag">
                WELCOME TO NOVAMART
              </span>

              <h1>
                Shopping made
                <span> simple.</span>
              </h1>

              <p>
                Create your account and enjoy a convenient
                shopping experience with NovaMart.
              </p>

              <div className="nm-register-benefits">
                <div>
                  <span>✓</span>
                  <p>
                    <strong>One account, more convenience</strong>
                    <small>Manage your shopping in one place</small>
                  </p>
                </div>

                <div>
                  <span>✓</span>
                  <p>
                    <strong>Track your purchases</strong>
                    <small>Keep an eye on your orders</small>
                  </p>
                </div>

                <div>
                  <span>✓</span>
                  <p>
                    <strong>Your shopping, your way</strong>
                    <small>Save products and manage your profile</small>
                  </p>
                </div>
              </div>
            </div>

            <div className="nm-register-decoration">
              <div className="nm-register-circle">
                <span>🛍️</span>
              </div>
            </div>

            <div className="nm-register-brand-footer">
              NOVAMART · YOUR EVERYDAY SHOPPING DESTINATION
            </div>
          </section>

          {/* REGISTRATION FORM */}
          <section className="nm-register-form-section">
            <div className="nm-register-form-card">

              <div className="nm-register-heading">
                <span className="nm-register-eyebrow">
                  CREATE YOUR ACCOUNT
                </span>

                <h2>Join NovaMart</h2>

                <p>
                  Enter your details below to get started.
                </p>
              </div>

              <form onSubmit={handleRegister}>

                {/* FULL NAME */}
                <div className="nm-register-field">
                  <label htmlFor="register-fullName">
                    Full Name
                  </label>

                  <div className="nm-register-input-wrap">
                    <span className="nm-register-input-icon">♙</span>

                    <input
                      id="register-fullName"
                      type="text"
                      name="fullName"
                      placeholder="Enter your full name"
                      value={formData.fullName}
                      onChange={handleChange}
                      autoComplete="name"
                      maxLength={100}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* EMAIL */}
                <div className="nm-register-field">
                  <label htmlFor="register-email">
                    Email Address
                  </label>

                  <div className="nm-register-input-wrap">
                    <span className="nm-register-input-icon">✉</span>

                    <input
                      id="register-email"
                      type="email"
                      name="email"
                      placeholder="Enter your email address"
                      value={formData.email}
                      onChange={handleChange}
                      autoComplete="email"
                      maxLength={254}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* MOBILE */}
                <div className="nm-register-field">
                  <label htmlFor="register-mobile">
                    Mobile Number
                  </label>

                  <div className="nm-register-input-wrap">
                    <span className="nm-register-mobile-prefix">
                      +91
                    </span>

                    <input
                      id="register-mobile"
                      type="tel"
                      name="mobile"
                      placeholder="10-digit mobile number"
                      value={formData.mobile}
                      onChange={handleChange}
                      autoComplete="tel-national"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* PASSWORD */}
                <div className="nm-register-field">
                  <label htmlFor="register-password">
                    Password
                  </label>

                  <div className="nm-register-input-wrap">
                    <span className="nm-register-input-icon">▣</span>

                    <input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Create a password"
                      value={formData.password}
                      onChange={handleChange}
                      autoComplete="new-password"
                      minLength={8}
                      required
                      disabled={loading}
                    />

                    <button
                      type="button"
                      className="nm-register-toggle"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <small className="nm-register-hint">
                    Use at least 8 characters.
                  </small>
                </div>

                {/* CONFIRM PASSWORD */}
                <div className="nm-register-field">
                  <label htmlFor="register-confirmPassword">
                    Confirm Password
                  </label>

                  <div className="nm-register-input-wrap">
                    <span className="nm-register-input-icon">▣</span>

                    <input
                      id="register-confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      placeholder="Enter your password again"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      autoComplete="new-password"
                      required
                      disabled={loading}
                    />

                    <button
                      type="button"
                      className="nm-register-toggle"
                      onClick={() =>
                        setShowConfirmPassword((value) => !value)
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirm password"
                          : "Show confirm password"
                      }
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {/* TERMS */}
                <label className="nm-register-terms">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(event) =>
                      setAgreeTerms(event.target.checked)
                    }
                    disabled={loading}
                  />

                  <span>
                    I agree to the Terms and Conditions.
                  </span>
                </label>

                {/* FEEDBACK */}
                {error && (
                  <div className="nm-register-error" role="alert">
                    <span>!</span>
                    {error}
                  </div>
                )}

                {success && (
                  <div className="nm-register-success" role="status">
                    <span>✓</span>
                    {success}
                  </div>
                )}

                {/* SUBMIT */}
                <button
                  type="submit"
                  className="nm-register-submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="nm-register-spinner" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <span>→</span>
                    </>
                  )}
                </button>

              </form>

              <div className="nm-register-login">
                Already have an account?
                <Link to="/login">Sign in</Link>
              </div>

              <div className="nm-register-security">
                <span>♢</span>
                Your account information is protected.
              </div>

            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Register;
