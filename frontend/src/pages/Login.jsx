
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
      `The server returned an invalid response (${response.status}).`
    );
  }
}

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ====================================================
  // CUSTOMER LOGIN
  // ====================================================

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      // STEP 1: GET CSRF TOKEN

      const csrfResponse = await fetch(`${API_URL}/auth/csrf/`, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json"
        }
      });

      const csrfData = await readResponse(csrfResponse);

      if (!csrfResponse.ok) {
        throw new Error(
          csrfData.error ||
          csrfData.message ||
          `Unable to initialize secure login (${csrfResponse.status}).`
        );
      }

      const csrfToken =
        csrfData.csrfToken ||
        csrfData.csrf_token ||
        getCookie("csrftoken");

      if (!csrfToken || typeof csrfToken !== "string") {
        throw new Error(
          "Security token unavailable. Please refresh the page and try again."
        );
      }

      // STEP 2: CUSTOMER LOGIN

      const response = await fetch(`${API_URL}/auth/customer-login/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRFToken": csrfToken
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          rememberMe
        })
      });

      const data = await readResponse(response);

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error(
            data.error ||
            "Security verification failed. Please refresh and try again."
          );
        }

        throw new Error(
          data.error ||
          data.message ||
          `Login failed (${response.status}).`
        );
      }

      // STEP 3: VERIFY CUSTOMER

      if (!data.customer) {
        throw new Error(
          data.error ||
          data.message ||
          "Login succeeded, but customer information was not returned."
        );
      }

      // STEP 4: LOGIN SUCCESS

      navigate("/", { replace: true });

    } catch (err) {
      console.error("NovaMart customer login error:", err);

      setError(
        err.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ====================================================
  // PAGE
  // ====================================================

  return (
    <>
      <Navbar />

      <main className="nm-login-page">

        <div className="nm-login-decoration nm-login-decoration-one" />
        <div className="nm-login-decoration nm-login-decoration-two" />

        <div className="nm-login-layout">

          {/* LEFT INFORMATION PANEL */}

          <section className="nm-login-intro">

            <div className="nm-login-brand">
              NovaMart<span>.</span>
            </div>

            <span className="nm-login-eyebrow">
              YOUR EVERYDAY SHOPPING DESTINATION
            </span>

            <h1>
              Everything you need,
              <span> just a login away.</span>
            </h1>

            <p>
              Sign in to discover your favourite products, manage your
              orders and enjoy a convenient shopping experience.
            </p>

            <div className="nm-login-features">
              <div>
                <span>🛍️</span>
                <p>
                  <strong>Explore products</strong>
                  <small>Discover products across categories</small>
                </p>
              </div>

              <div>
                <span>📦</span>
                <p>
                  <strong>Track your orders</strong>
                  <small>Keep your shopping organised</small>
                </p>
              </div>

              <div>
                <span>❤️</span>
                <p>
                  <strong>Your shopping account</strong>
                  <small>Access your account and wishlist</small>
                </p>
              </div>
            </div>

            <div className="nm-login-bottom-note">
              A better way to shop, every day.
            </div>

          </section>

          {/* LOGIN FORM */}

          <section className="nm-login-form-panel">

            <div className="nm-login-card">

              <div className="nm-login-card-heading">
                <div className="nm-login-icon">👋</div>

                <span className="nm-login-small-label">
                  WELCOME BACK
                </span>

                <h2>Sign in to NovaMart</h2>

                <p>
                  Enter your details to access your account.
                </p>
              </div>

              <form onSubmit={handleLogin}>

                {/* EMAIL */}

                <div className="nm-form-group">
                  <label htmlFor="login-email">
                    Email Address
                  </label>

                  <div className="nm-input-wrapper">
                    <span className="nm-input-icon">✉</span>

                    <input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                {/* PASSWORD */}

                <div className="nm-form-group">
                  <div className="nm-password-heading">
                    <label htmlFor="login-password">
                      Password
                    </label>

                    <Link to="/forgot-password">
                      Forgot password?
                    </Link>
                  </div>

                  <div className="nm-input-wrapper">
                    <span className="nm-input-icon">🔒</span>

                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />

                    <button
                      type="button"
                      className="nm-password-toggle"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {/* REMEMBER ME */}

                <div className="nm-login-options">
                  <label className="nm-remember-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />

                    <span>Remember me</span>
                  </label>
                </div>

                {/* ERROR */}

                {error && (
                  <div className="nm-login-error" role="alert">
                    <span>!</span>
                    <p>{error}</p>
                  </div>
                )}

                {/* SUBMIT */}

                <button
                  type="submit"
                  className="nm-login-submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="nm-login-spinner" />
                      Signing you in...
                    </>
                  ) : (
                    <>
                      Sign In <span>→</span>
                    </>
                  )}
                </button>

              </form>

              {/* REGISTER */}

              <div className="nm-register-prompt">
                Don't have an account?

                <Link to="/register">
                  Create Account
                </Link>
              </div>

              <div className="nm-login-divider">
                <span>SECURE CUSTOMER ACCESS</span>
              </div>

              <p className="nm-login-privacy">
                Your account information is protected by secure login
                verification.
              </p>

            </div>

          </section>

        </div>
      </main>

      <Footer />
    </>
  );
}

export default Login;
