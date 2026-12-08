import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/$/, "");

const NAV_LINKS = [
  { name: "Home", path: "/" },
  { name: "Shop", path: "/shop" },
  { name: "Shoes", path: "/category/shoes" },
  { name: "Wishlist", path: "/wishlist" },
  { name: "My Orders", path: "/orders" },
];

function getCookie(name) {
  const cookies = document.cookie ? document.cookie.split(";") : [];

  for (const cookie of cookies) {
    const trimmedCookie = cookie.trim();

    if (trimmedCookie.startsWith(`${name}=`)) {
      return decodeURIComponent(
        trimmedCookie.substring(name.length + 1)
      );
    }
  }

  return "";
}

async function getCsrfToken() {
  const response = await fetch(`${API_URL}/auth/csrf/`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  let data = {};

  try {
    data = await response.json();
  } catch {
    // Django may provide the token through the csrftoken cookie.
  }

  if (!response.ok) {
    throw new Error(
      data.error || data.detail || "Unable to obtain CSRF token."
    );
  }

  const token = data.csrfToken || data.csrf_token || getCookie("csrftoken");

  if (!token) {
    throw new Error(
      "CSRF token was not received. Check the Django CSRF endpoint."
    );
  }

  return token;
}

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const { cartCount = 0 } = useCart();

  const [search, setSearch] = useState("");
  const [customer, setCustomer] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const checkCustomer = async () => {
      try {
        const response = await fetch(
          `${API_URL}/auth/customer-status/`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ||
              data.detail ||
              "Unable to check customer authentication."
          );
        }

        if (data.authenticated && data.customer) {
          setCustomer(data.customer);
        } else {
          setCustomer(null);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Customer authentication error:", error);
          setCustomer(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setAuthChecked(true);
        }
      }
    };

    checkCustomer();

    return () => controller.abort();
  }, [location.pathname]);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    navigate(`/shop?search=${encodeURIComponent(query)}`);
    setSearch("");
    closeMenu();
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const csrfToken = await getCsrfToken();

      const response = await fetch(
        `${API_URL}/auth/customer-logout/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken,
          },
          body: JSON.stringify({}),
        }
      );

      let data = {};

      try {
        data = await response.json();
      } catch {
        // A successful logout may return an empty response.
      }

      if (!response.ok) {
        throw new Error(
          data.error || data.message || data.detail || "Logout failed."
        );
      }

      setCustomer(null);
      closeMenu();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Customer logout error:", error);
      setLogoutError(
        error.message || "Unable to logout. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  };

  const isActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    );
  };

  const firstName =
    customer?.fullName?.trim().split(/\s+/)[0] ||
    customer?.name?.trim().split(/\s+/)[0] ||
    "Customer";

  return (
    <nav className="navbar navbar-expand-lg novamart-navbar sticky-top">
      <div className="container">
        <Link
          className="navbar-brand novamart-logo"
          to="/"
          onClick={closeMenu}
        >
          NovaMart<span>.</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-controls="novamartNavbar"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div
          className={`collapse navbar-collapse ${menuOpen ? "show" : ""}`}
          id="novamartNavbar"
        >
          <ul className="navbar-nav mx-auto novamart-nav-links">
            {NAV_LINKS.map((item) => (
              <li className="nav-item" key={item.path}>
                <Link
                  className={`nav-link ${isActive(item.path) ? "active" : ""}`}
                  to={item.path}
                  onClick={closeMenu}
                  aria-current={isActive(item.path) ? "page" : undefined}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>

          <form
            className="navbar-search"
            onSubmit={handleSearch}
            role="search"
          >
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search products"
            />

            <button type="submit">
              <span aria-hidden="true">⌕</span> Search
            </button>
          </form>

          <div className="navbar-actions">
            {!authChecked ? (
              <span className="small text-muted">Checking...</span>
            ) : customer ? (
              <>
                <Link
                  to="/profile"
                  className="navbar-login"
                  onClick={closeMenu}
                >
                  Hi, {firstName}
                </Link>

                <button
                  type="button"
                  className="navbar-login"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  {loggingOut ? "Logging out..." : "Logout"}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="navbar-login"
                  onClick={closeMenu}
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="navbar-login"
                  onClick={closeMenu}
                >
                  Register
                </Link>
              </>
            )}

            <Link
              to="/cart"
              className="navbar-cart"
              onClick={closeMenu}
              aria-label={`Shopping cart with ${cartCount} items`}
            >
              <span>🛒 Cart</span>
              <span className="cart-count">{cartCount}</span>
            </Link>
          </div>
        </div>
      </div>

      {logoutError && (
        <div
          className="alert alert-danger position-absolute top-100 end-0 m-2"
          role="alert"
        >
          {logoutError}

          <button
            type="button"
            className="btn-close ms-2"
            aria-label="Close"
            onClick={() => setLogoutError("")}
          />
        </div>
      )}
    </nav>
  );
}

export default Navbar;