import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

// ====================================================
// HELPERS
// ====================================================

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
      `Invalid server response (${response.status}). Please try again.`
    );
  }
}

function getOrderId(order) {
  const id = order?.orderId ?? order?._id ?? order?.id;

  if (id && typeof id === "object") {
    return String(id.$oid ?? id.toString?.() ?? "");
  }

  return id == null ? "" : String(id);
}

function normalizeStatus(status) {
  return String(status || "Pending").trim().toLowerCase();
}

// ====================================================
// ORDERS COMPONENT
// ====================================================

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  // ==================================================
  // LOAD ORDERS
  // ==================================================

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setActionError("");
      setActionMessage("");

      const response = await fetch(`${API_URL}/customer/orders/`, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json"
        }
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          "Unable to load your orders."
        );
      }

      const orderList = Array.isArray(data)
        ? data
        : Array.isArray(data.orders)
          ? data.orders
          : [];

      setOrders(orderList);

    } catch (err) {
      console.error("NovaMart orders error:", err);
      setError(err.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // ==================================================
  // CANCEL ORDER
  // ==================================================

  const handleCancel = async (order) => {
    const orderId = getOrderId(order);

    if (!orderId) {
      setActionError("Order ID is missing. Please refresh your orders.");
      return;
    }

    const status = normalizeStatus(order.status);

    if (!["pending", "confirmed"].includes(status)) {
      setActionError("This order can no longer be cancelled.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel order ${orderId}?`
    );

    if (!confirmed) return;

    try {
      setCancellingId(orderId);
      setActionError("");
      setActionMessage("");

      // Get CSRF token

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
          "Unable to initialize security verification."
        );
      }

      const csrfToken =
        csrfData.csrfToken ||
        csrfData.csrf_token ||
        getCookie("csrftoken");

      if (!csrfToken) {
        throw new Error(
          "Security token unavailable. Please refresh and try again."
        );
      }

      // Send cancellation request

      const response = await fetch(
        `${API_URL}/customer/orders/${encodeURIComponent(orderId)}/cancel/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken
          },
          body: JSON.stringify({})
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          "Unable to cancel this order."
        );
      }

      // Update local order status

      setOrders((previousOrders) =>
        previousOrders.map((item) =>
          getOrderId(item) === orderId
            ? { ...item, status: "Cancelled" }
            : item
        )
      );

      setActionMessage(
        data.message || "Your order has been cancelled successfully."
      );

    } catch (err) {
      console.error("Order cancellation error:", err);

      setActionError(
        err.message || "Something went wrong while cancelling the order."
      );
    } finally {
      setCancellingId(null);
    }
  };

  // ==================================================
  // FORMATTERS
  // ==================================================

  const formatPrice = (price) => {
    const amount = Number(price ?? 0);

    return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString(
      "en-IN",
      {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }
    )}`;
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // ==================================================
  // ORDER STATUS
  // ==================================================

  const trackingStages = [
    "Order Placed",
    "Confirmed",
    "Shipped",
    "Delivered"
  ];

  const getTrackingStage = (status) => {
    const statusMap = {
      pending: "Order Placed",
      confirmed: "Confirmed",
      shipped: "Shipped",
      delivered: "Delivered"
    };

    return statusMap[normalizeStatus(status)] || "";
  };

  const getStatusClass = (status) => {
    const normalized = normalizeStatus(status);

    if (normalized === "cancelled") return "nm-status-cancelled";
    if (normalized === "delivered") return "nm-status-delivered";
    if (normalized === "shipped") return "nm-status-shipped";
    if (normalized === "confirmed") return "nm-status-confirmed";

    return "nm-status-pending";
  };

  const canCancelOrder = (status) =>
    ["pending", "confirmed"].includes(normalizeStatus(status));

  // ==================================================
  // TRACKING TIMELINE
  // ==================================================

  const renderTracking = (status) => {
    const currentStage = getTrackingStage(status);
    const activeStage = trackingStages.indexOf(currentStage);

    return (
      <div className="nm-order-tracking">
        <div className="nm-order-section-title">
          <span className="nm-section-icon">🚚</span>
          <h3>Delivery Progress</h3>
        </div>

        {activeStage === -1 ? (
          <p className="nm-tracking-unavailable">
            Tracking information is not available for this order status.
          </p>
        ) : (
          <div className="nm-tracking-steps">
            {trackingStages.map((stage, index) => (
              <div
                className={`nm-tracking-step ${
                  index <= activeStage ? "is-completed" : ""
                } ${index === activeStage ? "is-current" : ""}`}
                key={stage}
              >
                <div className="nm-tracking-marker">
                  {index < activeStage ? "✓" : index + 1}
                </div>

                <span>{stage}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ==================================================
  // PAGE
  // ==================================================

  return (
    <>
      <Navbar />

      <main className="nm-orders-page">

        {/* PAGE INTRO */}

        <section className="nm-orders-hero">
          <div className="container">
            <span className="nm-orders-eyebrow">
              NOVAMART / MY ACCOUNT
            </span>

            <h1>My Orders<span>.</span></h1>

            <p>
              Your shopping journey, all in one place.
              Track deliveries and manage your purchases.
            </p>
          </div>
        </section>

        <div className="container nm-orders-container">

          {/* LOADING */}

          {loading && (
            <div className="nm-orders-state">
              <div className="nm-orders-spinner" />
              <h3>Loading your orders</h3>
              <p>Getting your latest shopping activity...</p>
            </div>
          )}

          {/* PAGE ERROR */}

          {!loading && error && (
            <div className="nm-orders-state nm-orders-error-state">
              <div className="nm-state-icon">!</div>
              <h2>Unable to load orders</h2>
              <p>{error}</p>

              <button
                type="button"
                className="nm-primary-button"
                onClick={loadOrders}
              >
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && (
            <>
              {/* ORDER SUMMARY */}

              <div className="nm-orders-summary">
                <div>
                  <span className="nm-summary-label">
                    YOUR PURCHASES
                  </span>

                  <h2>{orders.length}</h2>
                  <p>Total Orders</p>
                </div>

                <div className="nm-summary-icon">📦</div>
              </div>

              {/* ACTION FEEDBACK */}

              {actionMessage && (
                <div className="nm-action-message" role="status">
                  <span>✓</span>
                  {actionMessage}
                </div>
              )}

              {actionError && (
                <div className="nm-action-error" role="alert">
                  <span>!</span>
                  {actionError}
                </div>
              )}

              {/* EMPTY ORDERS */}

              {orders.length === 0 ? (
                <div className="nm-orders-state nm-empty-orders">
                  <div className="nm-empty-icon">🛍️</div>

                  <span className="nm-orders-eyebrow">
                    YOUR SHOPPING JOURNEY STARTS HERE
                  </span>

                  <h2>No orders yet</h2>

                  <p>
                    You haven't placed an order yet.
                    Explore NovaMart and find something you love.
                  </p>

                  <Link to="/shop" className="nm-primary-button">
                    Start Shopping <span>→</span>
                  </Link>
                </div>
              ) : (

                /* ORDER LIST */

                <div className="nm-orders-list">
                  {orders.map((order) => {
                    const orderId = getOrderId(order);
                    const status = order.status || "Pending";
                    const normalizedStatus = normalizeStatus(status);

                    const isCancelled = normalizedStatus === "cancelled";
                    const canCancel = canCancelOrder(status);

                    const items = Array.isArray(order.items)
                      ? order.items
                      : [];

                    const customer = order.customer || {};

                    return (
                      <article
                        className={`nm-order-card ${
                          isCancelled ? "nm-order-is-cancelled" : ""
                        }`}
                        key={orderId || `${order.createdAt}-${order.total}`}
                      >

                        {/* CARD HEADER */}

                        <div className="nm-order-header">
                          <div>
                            <span className="nm-order-label">
                              ORDER REFERENCE
                            </span>

                            <h2>{orderId || "Order ID unavailable"}</h2>

                            <span className="nm-order-date">
                              Placed on {formatDate(
                                order.createdAt || order.created_at
                              )}
                            </span>
                          </div>

                          <div className={`nm-order-status ${getStatusClass(status)}`}>
                            <span className="nm-status-dot" />
                            {status}
                          </div>
                        </div>

                        {/* ORDER DETAILS */}

                        <div className="nm-order-meta">
                          <div>
                            <span>Payment Method</span>
                            <strong>
                              {order.paymentMethod || "Not specified"}
                            </strong>
                          </div>

                          <div>
                            <span>Items</span>
                            <strong>{items.length} products</strong>
                          </div>

                          <div>
                            <span>Order Total</span>
                            <strong className="nm-order-total">
                              {formatPrice(order.total ?? order.totalAmount)}
                            </strong>
                          </div>
                        </div>

                        {/* PRODUCTS */}

                        <div className="nm-ordered-products">
                          <div className="nm-order-section-title">
                            <span className="nm-section-icon">🛍️</span>
                            <h3>Items in this order</h3>
                          </div>

                          {items.length > 0 ? (
                            items.map((item, index) => {
                              const quantity = Number(item.quantity || 1);
                              const price = Number(item.price || 0);

                              return (
                                <div
                                  className="nm-ordered-product"
                                  key={`${item.productId || item.name || "item"}-${index}`}
                                >
                                  <img
                                    src={
                                      item.image ||
                                      item.image_url ||
                                      "https://placehold.co/100x100?text=Product"
                                    }
                                    alt={item.name || "Product"}
                                    loading="lazy"
                                  />

                                  <div className="nm-ordered-product-info">
                                    <h4>{item.name || "Product"}</h4>

                                    {item.size && (
                                      <p>Size: {item.size}</p>
                                    )}

                                    <p>Quantity: {quantity}</p>
                                  </div>

                                  <strong>
                                    {formatPrice(price * quantity)}
                                  </strong>
                                </div>
                              );
                            })
                          ) : (
                            <p className="nm-no-items">
                              Product details are unavailable for this order.
                            </p>
                          )}
                        </div>

                        {/* TRACKING */}

                        {!isCancelled && renderTracking(status)}

                        {isCancelled && (
                          <div className="nm-cancelled-notice">
                            <span>✕</span>
                            This order has been cancelled.
                          </div>
                        )}

                        {/* DELIVERY ADDRESS */}

                        <div className="nm-order-delivery">
                          <div className="nm-order-section-title">
                            <span className="nm-section-icon">📍</span>
                            <h3>Delivery Address</h3>
                          </div>

                          <p>
                            {customer.fullName || customer.name || "Customer"}
                            <br />

                            {customer.address || "Address not available"}

                            {(customer.city || customer.state || customer.pincode) && (
                              <>
                                <br />
                                {[customer.city, customer.state]
                                  .filter(Boolean)
                                  .join(", ")}

                                {customer.pincode
                                  ? ` - ${customer.pincode}`
                                  : ""}
                              </>
                            )}

                            {customer.phone && (
                              <>
                                <br />
                                Phone: {customer.phone}
                              </>
                            )}
                          </p>
                        </div>

                        {/* FOOTER */}

                        <div className="nm-order-footer">
                          <div className="nm-shipping-info">
                            <span>Shipping</span>

                            <strong>
                              {Number(order.shipping || 0) === 0
                                ? "FREE"
                                : formatPrice(order.shipping)}
                            </strong>
                          </div>

                          <div className="nm-order-actions">
                            <Link to="/shop" className="nm-continue-link">
                              Continue Shopping →
                            </Link>

                            {canCancel && (
                              <button
                                type="button"
                                className="nm-cancel-button"
                                disabled={cancellingId === orderId}
                                onClick={() => handleCancel(order)}
                              >
                                {cancellingId === orderId ? (
                                  <>
                                    <span className="nm-button-spinner" />
                                    Cancelling...
                                  </>
                                ) : (
                                  "Cancel Order"
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Orders;
