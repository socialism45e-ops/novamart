
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  Map,
  Building2,
  Hash,
  Package,
  Heart,
  ShoppingCart,
  Edit3,
  Save,
  X,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ArrowRight
} from "lucide-react";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

const EMPTY_PROFILE = {
  fullName: "",
  email: "",
  mobile: "",
  address: "",
  city: "",
  state: "",
  pincode: ""
};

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

async function getCSRFToken() {
  const response = await fetch(`${API_URL}/auth/csrf/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" }
  });

  const data = await readResponse(response);

  if (!response.ok) {
    throw new Error(data.error || "Unable to initialize security verification.");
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

function formatInitials(name) {
  return (
    String(name || "Customer")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "C"
  );
}

function Profile() {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [originalProfile, setOriginalProfile] = useState(EMPTY_PROFILE);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/auth/customer-status/`,
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" }
        }
      );

      const data = await readResponse(response);

      if (!response.ok || !data.authenticated) {
        throw new Error(
          data.error || "Please log in to view your profile."
        );
      }

      const customer = data.customer || {};

      const loadedProfile = {
        fullName: customer.fullName || customer.name || "",
        email: customer.email || "",
        mobile: customer.mobile || customer.phone || "",
        address: customer.address || "",
        city: customer.city || "",
        state: customer.state || "",
        pincode: customer.pincode || ""
      };

      setProfile(loadedProfile);
      setOriginalProfile(loadedProfile);
    } catch (err) {
      console.error("Profile loading error:", err);
      setError(err.message || "Unable to load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value
    }));

    setMessage("");
    setError("");
  };

  const validateProfile = () => {
    if (!profile.fullName.trim()) {
      return "Please enter your full name.";
    }

    if (!profile.email.trim()) {
      return "Please enter your email address.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) {
      return "Please enter a valid email address.";
    }

    if (!/^[6-9]\d{9}$/.test(profile.mobile.trim())) {
      return "Please enter a valid 10-digit Indian mobile number.";
    }

    if (
      profile.pincode.trim() &&
      !/^\d{6}$/.test(profile.pincode.trim())
    ) {
      return "Please enter a valid 6-digit PIN code.";
    }

    return "";
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");

    const validationError = validateProfile();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);

      const csrfToken = await getCSRFToken();

      const payload = {
        fullName: profile.fullName.trim(),
        email: profile.email.trim().toLowerCase(),
        mobile: profile.mobile.trim(),
        address: profile.address.trim(),
        city: profile.city.trim(),
        state: profile.state.trim(),
        pincode: profile.pincode.trim()
      };

      const response = await fetch(
        `${API_URL}/auth/customer-profile-update/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "X-CSRFToken": csrfToken
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Unable to update your profile."
        );
      }

      // Use the submitted values as the fallback if the API
      // returns only a partial customer object.
      const updatedProfile = {
        ...payload,
        ...(data.customer || {})
      };

      setProfile(updatedProfile);
      setOriginalProfile(updatedProfile);
      setIsEditing(false);

      setMessage(
        data.message || "Your profile has been updated successfully!"
      );
    } catch (err) {
      console.error("Profile update error:", err);
      setError(err.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setProfile(originalProfile);
    setIsEditing(false);
    setMessage("");
    setError("");
  };

  const inputFields = [
    {
      name: "fullName",
      label: "Full Name",
      placeholder: "Enter your full name",
      icon: UserRound,
      type: "text",
      required: true
    },
    {
      name: "email",
      label: "Email Address",
      placeholder: "Enter your email",
      icon: Mail,
      type: "email",
      required: true
    },
    {
      name: "mobile",
      label: "Mobile Number",
      placeholder: "10-digit mobile number",
      icon: Phone,
      type: "tel",
      maxLength: 10,
      required: true
    },
    {
      name: "pincode",
      label: "PIN Code",
      placeholder: "6-digit PIN code",
      icon: Hash,
      type: "text",
      maxLength: 6
    },
    {
      name: "city",
      label: "City",
      placeholder: "Enter your city",
      icon: Building2,
      type: "text"
    },
    {
      name: "state",
      label: "State",
      placeholder: "Enter your state",
      icon: Map,
      type: "text"
    }
  ];

  return (
    <>
      <Navbar />

      <main className="nm-profile">
        <section className="nm-profile-hero">
          <div className="container nm-profile-hero-inner">
            <div>
              <span className="nm-eyebrow">
                NOVAMART ACCOUNT
              </span>

              <h1>My Profile</h1>

              <p>
                Manage your personal details and delivery information
                from one convenient place.
              </p>
            </div>

            <div className="nm-hero-icon">
              <UserRound size={48} strokeWidth={1.4} />
            </div>
          </div>
        </section>

        <section className="container nm-profile-content">
          {loading ? (
            <div className="nm-state-card">
              <RefreshCw className="nm-spin" size={30} />
              <h3>Loading your profile</h3>
              <p>Please wait while we retrieve your account information.</p>
            </div>
          ) : error && !profile.fullName ? (
            <div className="nm-state-card nm-error-state">
              <AlertCircle size={38} />
              <h3>Unable to load your profile</h3>
              <p>{error}</p>

              <button
                type="button"
                className="nm-primary-btn"
                onClick={loadProfile}
              >
                <RefreshCw size={17} />
                Try Again
              </button>

              <Link to="/login" className="nm-secondary-link">
                Go to Login <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="row g-4">
              {/* PROFILE SIDEBAR */}
              <div className="col-lg-4">
                <aside className="nm-profile-sidebar">
                  <div className="nm-user-card">
                    <div className="nm-avatar">
                      {formatInitials(profile.fullName)}
                    </div>

                    <h2>{profile.fullName || "Customer"}</h2>

                    <p>
                      <Mail size={15} />
                      {profile.email}
                    </p>

                    <span className="nm-member-badge">
                      <ShieldCheck size={15} />
                      NovaMart Member
                    </span>
                  </div>

                  <div className="nm-sidebar-links">
                    <Link to="/profile" className="nm-side-link active">
                      <UserRound size={19} />
                      <span>My Profile</span>
                      <ArrowRight size={16} className="nm-link-arrow" />
                    </Link>

                    <Link to="/orders" className="nm-side-link">
                      <Package size={19} />
                      <span>My Orders</span>
                      <ArrowRight size={16} className="nm-link-arrow" />
                    </Link>

                    <Link to="/wishlist" className="nm-side-link">
                      <Heart size={19} />
                      <span>My Wishlist</span>
                      <ArrowRight size={16} className="nm-link-arrow" />
                    </Link>

                    <Link to="/cart" className="nm-side-link">
                      <ShoppingCart size={19} />
                      <span>My Cart</span>
                      <ArrowRight size={16} className="nm-link-arrow" />
                    </Link>
                  </div>

                  <div className="nm-sidebar-help">
                    <ShieldCheck size={23} />
                    <div>
                      <strong>Your details are secure</strong>
                      <p>Your account information is protected.</p>
                    </div>
                  </div>
                </aside>
              </div>

              {/* PROFILE FORM */}
              <div className="col-lg-8">
                <section className="nm-profile-panel">
                  <div className="nm-panel-heading">
                    <div>
                      <span className="nm-panel-eyebrow">
                        ACCOUNT SETTINGS
                      </span>

                      <h2>Personal Information</h2>

                      <p>
                        Keep your information accurate for a smoother
                        shopping and delivery experience.
                      </p>
                    </div>

                    {!isEditing && (
                      <button
                        type="button"
                        className="nm-edit-btn"
                        onClick={() => {
                          setIsEditing(true);
                          setMessage("");
                          setError("");
                        }}
                      >
                        <Edit3 size={17} />
                        Edit Profile
                      </button>
                    )}
                  </div>

                  <div className="nm-panel-divider" />

                  {message && (
                    <div className="nm-alert nm-success">
                      <CheckCircle2 size={19} />
                      {message}
                    </div>
                  )}

                  {error && (
                    <div className="nm-alert nm-danger">
                      <AlertCircle size={19} />
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSave}>
                    <div className="row g-4">
                      {inputFields.map((field) => {
                        const Icon = field.icon;

                        return (
                          <div className="col-md-6" key={field.name}>
                            <label
                              className="nm-field-label"
                              htmlFor={`profile-${field.name}`}
                            >
                              {field.label}
                              {field.required && (
                                <span className="nm-required"> *</span>
                              )}
                            </label>

                            <div className="nm-input-wrap">
                              <Icon size={18} />

                              <input
                                id={`profile-${field.name}`}
                                type={field.type}
                                name={field.name}
                                value={profile[field.name]}
                                placeholder={field.placeholder}
                                maxLength={field.maxLength}
                                onChange={handleChange}
                                disabled={!isEditing || saving}
                                required={field.required}
                                autoComplete={
                                  field.name === "fullName"
                                    ? "name"
                                    : field.name === "email"
                                    ? "email"
                                    : field.name === "mobile"
                                    ? "tel"
                                    : "off"
                                }
                              />
                            </div>
                          </div>
                        );
                      })}

                      <div className="col-12">
                        <label
                          className="nm-field-label"
                          htmlFor="profile-address"
                        >
                          Delivery Address
                        </label>

                        <div className="nm-input-wrap nm-textarea-wrap">
                          <MapPin size={18} />

                          <textarea
                            id="profile-address"
                            name="address"
                            rows="4"
                            value={profile.address}
                            onChange={handleChange}
                            placeholder="Enter your complete delivery address"
                            disabled={!isEditing || saving}
                          />
                        </div>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="nm-form-actions">
                        <button
                          type="submit"
                          className="nm-primary-btn"
                          disabled={saving}
                        >
                          {saving ? (
                            <>
                              <RefreshCw className="nm-spin" size={17} />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save size={17} />
                              Save Changes
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          className="nm-cancel-btn"
                          onClick={handleCancel}
                          disabled={saving}
                        >
                          <X size={17} />
                          Cancel
                        </button>
                      </div>
                    )}
                  </form>

                  {!isEditing && (
                    <div className="nm-form-footer">
                      <ShieldCheck size={18} />
                      Your personal information is used to manage
                      your NovaMart orders.
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Profile;
