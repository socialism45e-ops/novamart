
import React, { useCallback, useEffect, useState } from "react";

import Products from "./products.jsx";
import Categories from "./Categories.jsx";
import Orders from "./Orders.jsx";
import Customers from "./Customers.jsx";

import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Tags,
  Warehouse,
  Users,
  Settings,
  Search,
  Bell,
  Menu,
  TrendingUp,
  IndianRupee,
  Truck,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import "./App.css";

// ======================================================
// API CONFIGURATION
// ======================================================

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

// ======================================================
// RESPONSE HELPERS
// ======================================================

async function parseResponse(response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return {
      detail: text || "Invalid server response.",
    };
  }
}

function getErrorMessage(data, fallback) {
  if (typeof data?.error === "string") {
    return data.error;
  }

  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (data && typeof data === "object") {
    return (
      Object.entries(data)
        .map(([key, value]) => {
          const message = Array.isArray(value)
            ? value.join(", ")
            : String(value);

          return `${key}: ${message}`;
        })
        .join(" | ") || fallback
    );
  }

  return fallback;
}

// ======================================================
// CSRF TOKEN
// ======================================================

function getCookie(name) {
  const cookies = document.cookie.split(";");

  for (const cookie of cookies) {
    const trimmed = cookie.trim();

    if (trimmed.startsWith(`${name}=`)) {
      return decodeURIComponent(
        trimmed.substring(name.length + 1)
      );
    }
  }

  return "";
}

async function getCSRFToken() {
  const response = await fetch(`${API_URL}/auth/csrf/`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(
      getErrorMessage(data, "Unable to obtain CSRF token.")
    );
  }

  const token =
    data?.csrfToken ||
    data?.csrf_token ||
    getCookie("csrftoken");

  if (!token) {
    throw new Error(
      "CSRF token not found. Check your Django CSRF endpoint."
    );
  }

  return token;
}

// ======================================================
// EMPTY DASHBOARD DATA
// ======================================================

const emptyStats = {
  totalRevenue: 0,
  totalOrders: 0,
  totalProducts: 0,
  totalCustomers: 0,
};

// ======================================================
// MAIN APP
// ======================================================

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Authentication
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [username, setUsername] = useState("");

  // Login
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Recovery
  const [recoveryMode, setRecoveryMode] = useState("");
  const [recoveryStep, setRecoveryStep] = useState("email");

  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryOTP, setRecoveryOTP] = useState("");

  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] =
    useState("");

  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const [recoveredUsername, setRecoveredUsername] = useState("");

  // Dashboard
  const [dashboardStats, setDashboardStats] = useState(emptyStats);
  const [recentOrders, setRecentOrders] = useState([]);

  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  // ====================================================
  // CHECK ADMIN SESSION
  // ====================================================

  const checkAuthentication = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/auth/status/`, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to verify admin session.")
        );
      }

      if (data.authenticated) {
        setAuthenticated(true);
        setUsername(data.username || "Administrator");
      } else {
        setAuthenticated(false);
        setUsername("");
      }
    } catch (error) {
      console.error("Authentication check failed:", error);
      setAuthenticated(false);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    checkAuthentication();
  }, [checkAuthentication]);

  // ====================================================
  // ADMIN LOGIN
  // ====================================================

  const handleLogin = async (event) => {
    event.preventDefault();

    setLoginError("");
    setLoginLoading(true);

    try {
      const csrfToken = await getCSRFToken();

      const response = await fetch(`${API_URL}/auth/login/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRFToken": csrfToken,
        },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Login failed.")
        );
      }

      setAuthenticated(true);
      setUsername(data.username || loginUsername.trim());

      setLoginPassword("");
      setLoginError("");
      setActivePage("Dashboard");
    } catch (error) {
      console.error("Admin login error:", error);
      setLoginError(error.message || "Unable to log in.");
    } finally {
      setLoginLoading(false);
    }
  };

  // ====================================================
  // ADMIN LOGOUT
  // ====================================================

  const handleLogout = async () => {
    try {
      const csrfToken = await getCSRFToken();

      const response = await fetch(`${API_URL}/auth/logout/`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-CSRFToken": csrfToken,
        },
      });

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to log out.")
        );
      }

      setAuthenticated(false);
      setUsername("");
      setActivePage("Dashboard");

      setDashboardStats(emptyStats);
      setRecentOrders([]);

      setLoginUsername("");
      setLoginPassword("");
      setLoginError("");
    } catch (error) {
      console.error("Logout error:", error);
      window.alert(error.message || "Logout failed.");
    }
  };

  // ====================================================
  // RECOVERY RESET
  // ====================================================

  const openRecovery = (type) => {
    setRecoveryMode(type);
    setRecoveryStep("email");

    setRecoveryEmail("");
    setRecoveryOTP("");
    setRecoveryNewPassword("");
    setRecoveryConfirmPassword("");

    setRecoveryMessage("");
    setRecoveryError("");
    setRecoveredUsername("");
  };

  const backToLogin = () => {
    setRecoveryMode("");
    setRecoveryStep("email");

    setRecoveryEmail("");
    setRecoveryOTP("");
    setRecoveryNewPassword("");
    setRecoveryConfirmPassword("");

    setRecoveryMessage("");
    setRecoveryError("");
    setRecoveredUsername("");
  };

  // ====================================================
  // SEND RECOVERY OTP
  // ====================================================

  const handleSendOTP = async (event) => {
    event.preventDefault();

    setRecoveryError("");
    setRecoveryMessage("");
    setRecoveryLoading(true);

    try {
      const csrfToken = await getCSRFToken();

      const response = await fetch(
        `${API_URL}/auth/recovery/send-otp/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "X-CSRFToken": csrfToken,
          },
          body: JSON.stringify({
            email: recoveryEmail.trim(),
            type: recoveryMode,
          }),
        }
      );

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to send OTP.")
        );
      }

      setRecoveryStep("otp");

      setRecoveryMessage(
        data.message ||
          "If an eligible account exists, an OTP will be sent."
      );
    } catch (error) {
      setRecoveryError(error.message || "Unable to send OTP.");
    } finally {
      setRecoveryLoading(false);
    }
  };

  // ====================================================
  // VERIFY USERNAME OTP
  // ====================================================

  const handleVerifyUsernameOTP = async (event) => {
    event.preventDefault();

    setRecoveryError("");
    setRecoveryMessage("");
    setRecoveryLoading(true);

    try {
      const csrfToken = await getCSRFToken();

      const response = await fetch(
        `${API_URL}/auth/recovery/verify-otp/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "X-CSRFToken": csrfToken,
          },
          body: JSON.stringify({
            email: recoveryEmail.trim(),
            otp: recoveryOTP.trim(),
          }),
        }
      );

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "OTP verification failed.")
        );
      }

      if (!data.username) {
        throw new Error(
          "The server did not return the recovered username."
        );
      }

      setRecoveredUsername(data.username);
      setRecoveryStep("success");
      setRecoveryMessage("Your username has been recovered.");
    } catch (error) {
      setRecoveryError(error.message || "OTP verification failed.");
    } finally {
      setRecoveryLoading(false);
    }
  };

  // ====================================================
  // RESET ADMIN PASSWORD
  // ====================================================

  const handleResetPassword = async (event) => {
    event.preventDefault();

    setRecoveryError("");
    setRecoveryMessage("");

    if (recoveryOTP.trim().length !== 6) {
      setRecoveryError("Please enter a valid 6-digit OTP.");
      return;
    }

    if (recoveryNewPassword.length < 8) {
      setRecoveryError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setRecoveryError("Passwords do not match.");
      return;
    }

    setRecoveryLoading(true);

    try {
      const csrfToken = await getCSRFToken();

      const response = await fetch(
        `${API_URL}/auth/recovery/reset-password/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "X-CSRFToken": csrfToken,
          },
          body: JSON.stringify({
            email: recoveryEmail.trim(),
            otp: recoveryOTP.trim(),
            new_password: recoveryNewPassword,
          }),
        }
      );

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Password reset failed.")
        );
      }

      setRecoveryStep("success");

      setRecoveryMessage(
        data.message || "Password reset successfully."
      );

      setRecoveryNewPassword("");
      setRecoveryConfirmPassword("");
    } catch (error) {
      setRecoveryError(error.message || "Password reset failed.");
    } finally {
      setRecoveryLoading(false);
    }
  };

  // ====================================================
  // LOAD DASHBOARD DATA
  // ====================================================

  const loadDashboardData = useCallback(async () => {
    if (!authenticated) return;

    setStatsLoading(true);
    setStatsError("");

    try {
      const response = await fetch(
        `${API_URL}/dashboard/stats/`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to load dashboard data.")
        );
      }

      setDashboardStats({
        totalRevenue: Number(data.totalRevenue ?? 0),
        totalOrders: Number(data.totalOrders ?? 0),
        totalProducts: Number(data.totalProducts ?? 0),
        totalCustomers: Number(data.totalCustomers ?? 0),
      });

      setRecentOrders(
        Array.isArray(data.recentOrders)
          ? data.recentOrders
          : []
      );
    } catch (error) {
      console.error("Dashboard error:", error);
      setStatsError(error.message || "Dashboard loading failed.");
    } finally {
      setStatsLoading(false);
    }
  }, [authenticated]);

  useEffect(() => {
    if (authenticated && activePage === "Dashboard") {
      loadDashboardData();
    }
  }, [authenticated, activePage, loadDashboardData]);

  // ====================================================
  // FORMATTERS
  // ====================================================

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // ====================================================
  // NAVIGATION
  // ====================================================

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Products", icon: Package },
    { name: "Categories", icon: Tags },
    { name: "Orders", icon: ShoppingCart },
    { name: "Inventory", icon: Warehouse },
    { name: "Customers", icon: Users },
  ];

  const stats = [
    {
      title: "Total Revenue",
      value: formatCurrency(dashboardStats.totalRevenue),
      change: "Delivered orders only",
      icon: IndianRupee,
    },
    {
      title: "Total Orders",
      value: dashboardStats.totalOrders,
      change: "Orders received",
      icon: ShoppingCart,
    },
    {
      title: "Total Products",
      value: dashboardStats.totalProducts,
      change: "Products listed",
      icon: Package,
    },
    {
      title: "Customers",
      value: dashboardStats.totalCustomers,
      change: "Unique customer emails",
      icon: Users,
    },
  ];

  // ====================================================
  // LOADING SCREEN
  // ====================================================

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <h2>Checking admin session...</h2>
      </div>
    );
  }

  // ====================================================
  // LOGIN AND RECOVERY
  // ====================================================

  if (!authenticated) {
    const inputStyle = {
      width: "100%",
      boxSizing: "border-box",
      padding: "12px",
      marginBottom: "18px",
      border: "1px solid #cbd5e1",
      borderRadius: "8px",
      outline: "none",
    };

    const buttonStyle = {
      width: "100%",
      padding: "13px",
      border: "none",
      borderRadius: "8px",
      background: "#2563eb",
      color: "#ffffff",
      fontSize: "16px",
      fontWeight: "bold",
      cursor: "pointer",
    };

    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "20px",
          background: "#f4f6fb",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            padding: "35px",
            background: "#ffffff",
            borderRadius: "16px",
            boxShadow: "0 10px 35px rgba(0,0,0,0.08)",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "25px" }}>
            <div
              style={{
                width: "55px",
                height: "55px",
                background: "#2563eb",
                color: "#ffffff",
                borderRadius: "14px",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                margin: "0 auto 15px",
                fontSize: "25px",
                fontWeight: "bold",
              }}
            >
              N
            </div>

            <h1 style={{ margin: "0 0 8px" }}>
              NovaMart Admin
            </h1>

            <p style={{ color: "#64748b" }}>
              {recoveryMode
                ? recoveryMode === "username"
                  ? "Recover your admin username"
                  : "Reset your admin password"
                : "Sign in to manage your store"}
            </p>
          </div>

          {/* LOGIN */}

          {!recoveryMode && (
            <>
              {loginError && (
                <div
                  style={{
                    background: "#fee2e2",
                    color: "#991b1b",
                    padding: "12px",
                    borderRadius: "8px",
                    marginBottom: "15px",
                  }}
                >
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin}>
                <label style={{ display: "block", marginBottom: "7px" }}>
                  Username
                </label>

                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Enter admin username"
                  autoComplete="username"
                  required
                  style={inputStyle}
                />

                <label style={{ display: "block", marginBottom: "7px" }}>
                  Password
                </label>

                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  required
                  style={inputStyle}
                />

                <button
                  type="submit"
                  disabled={loginLoading}
                  style={{
                    ...buttonStyle,
                    opacity: loginLoading ? 0.7 : 1,
                  }}
                >
                  {loginLoading ? "Signing in..." : "Sign In"}
                </button>
              </form>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  marginTop: "18px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  onClick={() => openRecovery("username")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#2563eb",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Forgot Username?
                </button>

                <button
                  type="button"
                  onClick={() => openRecovery("password")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#2563eb",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Forgot Password?
                </button>
              </div>
            </>
          )}

          {/* RECOVERY EMAIL */}

          {recoveryMode && recoveryStep === "email" && (
            <form onSubmit={handleSendOTP}>
              <label style={{ display: "block", marginBottom: "7px" }}>
                Registered Admin Email
              </label>

              <input
                type="email"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="Enter registered email"
                autoComplete="email"
                required
                style={inputStyle}
              />

              {recoveryError && (
                <div
                  style={{
                    background: "#fee2e2",
                    color: "#991b1b",
                    padding: "12px",
                    borderRadius: "8px",
                    marginBottom: "15px",
                  }}
                >
                  {recoveryError}
                </div>
              )}

              <button
                type="submit"
                disabled={recoveryLoading}
                style={buttonStyle}
              >
                {recoveryLoading ? "Sending OTP..." : "Send OTP"}
              </button>

              <button
                type="button"
                onClick={backToLogin}
                style={{
                  width: "100%",
                  marginTop: "15px",
                  padding: "10px",
                  border: "none",
                  background: "transparent",
                  color: "#64748b",
                  cursor: "pointer",
                }}
              >
                Back to Login
              </button>
            </form>
          )}

          {/* OTP */}

          {recoveryMode && recoveryStep === "otp" && (
            <form
              onSubmit={
                recoveryMode === "username"
                  ? handleVerifyUsernameOTP
                  : handleResetPassword
              }
            >
              <p style={{ color: "#64748b", marginBottom: "18px" }}>
                Enter the OTP sent to your registered email.
              </p>

              <label style={{ display: "block", marginBottom: "7px" }}>
                OTP
              </label>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={recoveryOTP}
                onChange={(e) =>
                  setRecoveryOTP(e.target.value.replace(/\D/g, ""))
                }
                placeholder="Enter 6-digit OTP"
                required
                style={inputStyle}
              />

              {recoveryMode === "password" && (
                <>
                  <label style={{ display: "block", marginBottom: "7px" }}>
                    New Password
                  </label>

                  <input
                    type="password"
                    value={recoveryNewPassword}
                    onChange={(e) =>
                      setRecoveryNewPassword(e.target.value)
                    }
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    required
                    style={inputStyle}
                  />

                  <label style={{ display: "block", marginBottom: "7px" }}>
                    Confirm New Password
                  </label>

                  <input
                    type="password"
                    value={recoveryConfirmPassword}
                    onChange={(e) =>
                      setRecoveryConfirmPassword(e.target.value)
                    }
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    required
                    style={inputStyle}
                  />
                </>
              )}

              {recoveryMessage && (
                <div
                  style={{
                    background: "#dbeafe",
                    color: "#1e40af",
                    padding: "12px",
                    borderRadius: "8px",
                    marginBottom: "15px",
                  }}
                >
                  {recoveryMessage}
                </div>
              )}

              {recoveryError && (
                <div
                  style={{
                    background: "#fee2e2",
                    color: "#991b1b",
                    padding: "12px",
                    borderRadius: "8px",
                    marginBottom: "15px",
                  }}
                >
                  {recoveryError}
                </div>
              )}

              <button
                type="submit"
                disabled={recoveryLoading}
                style={buttonStyle}
              >
                {recoveryLoading
                  ? "Please wait..."
                  : recoveryMode === "username"
                    ? "Verify OTP"
                    : "Reset Password"}
              </button>

              <button
                type="button"
                onClick={() => openRecovery(recoveryMode)}
                disabled={recoveryLoading}
                style={{
                  width: "100%",
                  marginTop: "12px",
                  padding: "10px",
                  border: "none",
                  background: "transparent",
                  color: "#2563eb",
                  cursor: "pointer",
                }}
              >
                Request a new OTP
              </button>

              <button
                type="button"
                onClick={backToLogin}
                style={{
                  width: "100%",
                  marginTop: "5px",
                  padding: "10px",
                  border: "none",
                  background: "transparent",
                  color: "#64748b",
                  cursor: "pointer",
                }}
              >
                Back to Login
              </button>
            </form>
          )}

          {/* SUCCESS */}

          {recoveryMode && recoveryStep === "success" && (
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "15px",
                  borderRadius: "10px",
                  marginBottom: "18px",
                }}
              >
                {recoveryMessage}
              </div>

              {recoveryMode === "username" && recoveredUsername && (
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    borderRadius: "10px",
                    padding: "18px",
                    marginBottom: "18px",
                  }}
                >
                  <p style={{ marginTop: 0, color: "#64748b" }}>
                    Your Admin Username
                  </p>

                  <h2 style={{ color: "#1d4ed8", marginBottom: 0 }}>
                    {recoveredUsername}
                  </h2>
                </div>
              )}

              <button
                type="button"
                onClick={backToLogin}
                style={buttonStyle}
              >
                Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ====================================================
  // ADMIN DASHBOARD
  // ====================================================

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}

      <aside
        className={`sidebar ${
          sidebarOpen ? "" : "sidebar-closed"
        }`}
      >
        <div className="brand">
          <div className="brand-icon">N</div>
          {sidebarOpen && <span>NovaMart</span>}
        </div>

        <p className="menu-label">
          {sidebarOpen ? "MAIN MENU" : ""}
        </p>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                type="button"
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => setActivePage(item.name)}
                title={item.name}
              >
                <Icon size={20} />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => setActivePage("Settings")}
          >
            <Settings size={20} />
            {sidebarOpen && <span>Settings</span>}
          </button>

          <div className="admin-profile">
            <div className="profile-avatar">
              {username.charAt(0).toUpperCase() || "A"}
            </div>

            {sidebarOpen && (
              <div>
                <strong>{username || "Administrator"}</strong>
                <small>Store Owner</small>
              </div>
            )}
          </div>

          <button
            type="button"
            className="nav-item"
            onClick={handleLogout}
            title="Logout"
          >
            {sidebarOpen ? <span>Logout</span> : <span>↪</span>}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle sidebar"
            >
              <Menu size={22} />
            </button>

            <div>
              <h2>{activePage}</h2>
              <p>Welcome back to NovaMart</p>
            </div>
          </div>

          <div className="topbar-right">
            <div className="search-box">
              <Search size={18} />
              <input placeholder="Search..." />
            </div>

            <button
              type="button"
              className="icon-button notification"
              aria-label="Notifications"
            >
              <Bell size={21} />
              <span></span>
            </button>
          </div>
        </header>

        {/* PAGE CONTAINER */}

        <div className="page-container">

          {/* DASHBOARD */}

          {activePage === "Dashboard" && (
            <>
              <section className="welcome-banner">
                <div>
                  <span>ADMINISTRATION</span>
                  <h1>Welcome to NovaMart 👋</h1>
                  <p>
                    Manage your store, products and orders from one place.
                  </p>
                </div>

                <div className="banner-icon">🛍️</div>
              </section>

              {statsError && (
                <p style={{ color: "red", margin: "12px 0" }}>
                  {statsError}
                </p>
              )}

              {/* STATISTICS */}

              <section className="stats-grid">
                {stats.map((stat) => {
                  const Icon = stat.icon;

                  return (
                    <div className="stat-card" key={stat.title}>
                      <div className="stat-top">
                        <div className="stat-icon">
                          <Icon size={22} />
                        </div>

                        <TrendingUp
                          size={19}
                          className="trend-icon"
                        />
                      </div>

                      <p>{stat.title}</p>

                      <h2>
                        {statsLoading ? "Loading..." : stat.value}
                      </h2>

                      <small>{stat.change}</small>
                    </div>
                  );
                })}
              </section>

              {/* RECENT ORDERS */}

              <section className="dashboard-grid">
                <div className="content-card">
                  <div className="card-heading">
                    <div>
                      <h3>Recent Orders</h3>
                      <p>Your latest customer orders</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActivePage("Orders")}
                    >
                      View All <ChevronRight size={16} />
                    </button>
                  </div>

                  {statsLoading ? (
                    <div className="empty-state">
                      <p>Loading recent orders...</p>
                    </div>
                  ) : recentOrders.length === 0 ? (
                    <div className="empty-state">
                      <ShoppingCart size={38} />
                      <h3>No orders yet</h3>
                      <p>
                        New customer orders will appear here.
                      </p>
                    </div>
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          textAlign: "left",
                        }}
                      >
                        <thead>
                          <tr>
                            <th style={{ padding: "12px" }}>Order ID</th>
                            <th style={{ padding: "12px" }}>Customer</th>
                            <th style={{ padding: "12px" }}>Amount</th>
                            <th style={{ padding: "12px" }}>Status</th>
                            <th style={{ padding: "12px" }}>Date</th>
                          </tr>
                        </thead>

                        <tbody>
                          {recentOrders.map((order, index) => (
                            <tr
                              key={
                                order.orderId ||
                                order._id ||
                                order.id ||
                                index
                              }
                            >
                              <td style={{ padding: "12px" }}>
                                {order.orderId ||
                                  order._id ||
                                  order.id ||
                                  "N/A"}
                              </td>

                              <td style={{ padding: "12px" }}>
                                {order.customerName ||
                                  order.customer?.name ||
                                  order.customer?.email ||
                                  "N/A"}
                              </td>

                              <td style={{ padding: "12px" }}>
                                {formatCurrency(
                                  order.total ?? order.totalAmount ?? 0
                                )}
                              </td>

                              <td style={{ padding: "12px" }}>
                                <span
                                  className={`status-badge status-${String(
                                    order.status || "pending"
                                  ).toLowerCase()}`}
                                >
                                  {order.status || "Pending"}
                                </span>
                              </td>

                              <td style={{ padding: "12px" }}>
                                {formatDate(
                                  order.createdAt || order.created_at
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* QUICK ACTIONS */}

                <div className="content-card quick-actions">
                  <h3>Quick Actions</h3>
                  <p>Manage your online store</p>

                  <button
                    type="button"
                    onClick={() => setActivePage("Products")}
                  >
                    <Package size={19} />
                    Manage Products
                    <ChevronRight size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePage("Categories")}
                  >
                    <Tags size={19} />
                    Manage Categories
                    <ChevronRight size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePage("Orders")}
                  >
                    <Truck size={19} />
                    View Orders
                    <ChevronRight size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePage("Customers")}
                  >
                    <Users size={19} />
                    Manage Customers
                    <ChevronRight size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={loadDashboardData}
                    disabled={statsLoading}
                  >
                    <RefreshCw size={19} />
                    Refresh Dashboard
                    <ChevronRight size={17} />
                  </button>
                </div>
              </section>
            </>
          )}

          {/* PRODUCTS */}

          {activePage === "Products" && <Products />}

          {/* CATEGORIES */}

          {activePage === "Categories" && <Categories />}

          {/* ORDERS */}

          {activePage === "Orders" && <Orders />}

          {/* CUSTOMERS */}

          {activePage === "Customers" && <Customers />}

          {/* INVENTORY / SETTINGS */}

          {activePage !== "Dashboard" &&
            activePage !== "Products" &&
            activePage !== "Categories" &&
            activePage !== "Orders" &&
            activePage !== "Customers" && (
              <section className="content-card empty-page">
                <div className="empty-state">
                  {activePage === "Settings" ? (
                    <Settings size={42} />
                  ) : (
                    <Warehouse size={42} />
                  )}

                  <h3>{activePage}</h3>

                  <p>
                    This section will be implemented in the next steps.
                  </p>
                </div>
              </section>
            )}

          <footer className="admin-footer">
            © 2026 NovaMart. Admin Dashboard.
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
