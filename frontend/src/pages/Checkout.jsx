
import React, { useState } from "react";
import { Link } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import { useCart } from "../context/CartContext.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

function Checkout() {
  const { cartItems = [], cartTotal = 0, clearCart } = useCart();

  const [customer, setCustomer] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    paymentMethod: "Cash on Delivery"
  });

  const [placedOrder, setPlacedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const shipping = cartTotal >= 999 || cartTotal === 0 ? 0 : 99;
  const finalTotal = Number(cartTotal) + shipping;

  // =====================================================
  // GET CSRF TOKEN FROM DJANGO
  // =====================================================

  const getCsrfToken = async () => {
    const response = await fetch(`${API_URL}/auth/csrf/`, {
      method: "GET",
      headers: {
        Accept: "application/json"
      },
      credentials: "include",
      cache: "no-store"
    });

    const data = await response.json().catch(() => ({}));

    console.log("Checkout CSRF response:", {
      status: response.status,
      success: data.success,
      tokenReceived: Boolean(data.csrfToken),
      tokenLength: data.csrfToken?.length
    });

    if (!response.ok) {
      throw new Error(
        data.error || "Unable to obtain CSRF token from server."
      );
    }

    if (!data.csrfToken) {
      throw new Error(
        "CSRF token missing. Check the backend /api/auth/csrf/ endpoint."
      );
    }

    return data.csrfToken;
  };

  // =====================================================
  // HANDLE FORM INPUTS
  // =====================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setCustomer((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // =====================================================
  // PLACE ORDER
  // =====================================================

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    if (!API_URL) {
      setError("API URL is missing. Check your frontend .env file.");
      return;
    }

    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    // Validate delivery details

    if (!customer.fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(customer.phone.trim())) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (
      !customer.address.trim() ||
      !customer.city.trim() ||
      !customer.state.trim()
    ) {
      setError("Please complete your delivery address.");
      return;
    }

    if (!/^\d{6}$/.test(customer.pincode.trim())) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    // Prepare cart items

    const orderItems = cartItems.map((item) => ({
      id: String(item.id || item._id || ""),
      quantity: Number(item.quantity),
      ...(item.size ? { size: item.size } : {})
    }));

    // Validate MongoDB ObjectIds

    const invalidItem = orderItems.find(
      (item) =>
        !/^[a-fA-F0-9]{24}$/.test(item.id) ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
    );

    if (invalidItem) {
      console.error("Invalid cart item:", invalidItem);

      setError(
        "A product in your cart has an invalid ID or quantity. Please remove it and add the product again."
      );

      return;
    }

    setLoading(true);

    try {
      // First obtain the CSRF token and cookie.

      const csrfToken = await getCsrfToken();

      const orderData = {
        customer: {
          fullName: customer.fullName.trim(),
          email: customer.email.trim(),
          phone: customer.phone.trim(),
          address: customer.address.trim(),
          city: customer.city.trim(),
          state: customer.state.trim(),
          pincode: customer.pincode.trim(),
          paymentMethod: customer.paymentMethod
        },
        items: orderItems,
        paymentMethod: customer.paymentMethod
      };

      console.log("NovaMart order request:", orderData);

      // Submit order with CSRF token.

      const response = await fetch(`${API_URL}/orders/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRFToken": csrfToken
        },
        credentials: "include",
        body: JSON.stringify(orderData)
      });

      const data = await response.json().catch(() => ({}));

      console.log("NovaMart order response:", data);

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          data.detail ||
          `Order failed with status ${response.status}.`
        );
      }

      const order = data.order || data;

      if (!order.orderId) {
        throw new Error(
          "Order response is missing the order ID. Please check your orders before trying again."
        );
      }

      setPlacedOrder(order);
      clearCart();

    } catch (err) {
      console.error("Checkout error:", err);

      setError(
        err.message || "Unable to place your order. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // ORDER CONFIRMATION SCREEN
  // =====================================================

  if (placedOrder) {
    const orderCustomer = placedOrder.customer || {};

    return (
      <>
        <Navbar />

        <section className="checkout-page">
          <div className="container">
            <div className="order-success">
              <div className="success-icon">✓</div>

              <span className="success-label">
                NOVAMART ORDER CONFIRMATION
              </span>

              <h1>Thank you for your order!</h1>

              <p>Your order has been placed successfully.</p>

              <div className="order-confirmation-details">
                <div>
                  <span>Order ID</span>
                  <strong>{placedOrder.orderId}</strong>
                </div>

                <div>
                  <span>Order Amount</span>
                  <strong>
                    ₹{Number(placedOrder.total || 0).toLocaleString("en-IN")}
                  </strong>
                </div>

                <div>
                  <span>Payment Method</span>
                  <strong>
                    {placedOrder.paymentMethod || customer.paymentMethod}
                  </strong>
                </div>

                <div>
                  <span>Order Status</span>
                  <strong>{placedOrder.status || "Pending"}</strong>
                </div>
              </div>

              <p className="success-address">
                Delivery to:{" "}
                {orderCustomer.fullName || customer.fullName},{" "}
                {orderCustomer.address || customer.address},{" "}
                {orderCustomer.city || customer.city},{" "}
                {orderCustomer.state || customer.state} -{" "}
                {orderCustomer.pincode || customer.pincode}
              </p>

              <Link to="/shop" className="btn btn-primary">
                Continue Shopping
              </Link>
            </div>
          </div>
        </section>

        <Footer />
      </>
    );
  }

  // =====================================================
  // CHECKOUT PAGE
  // =====================================================

  return (
    <>
      <Navbar />

      <section className="checkout-page">
        <div className="container">

          <div className="checkout-heading">
            <span>ALMOST THERE</span>
            <h1>Checkout</h1>
            <p>
              Complete your delivery information and place your order.
            </p>
          </div>

          {cartItems.length === 0 ? (
            <div className="empty-cart">
              <div className="empty-cart-icon">🛒</div>

              <h2>Your cart is empty</h2>

              <p>
                Add some products before proceeding to checkout.
              </p>

              <Link to="/shop" className="btn btn-primary">
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="row g-4">

              {/* DELIVERY INFORMATION */}

              <div className="col-12 col-lg-7">
                <div className="checkout-form-card">

                  <h3>Delivery Information</h3>

                  <p className="checkout-subtitle">
                    Enter the details where you want your order delivered.
                  </p>

                  <form onSubmit={handlePlaceOrder}>

                    <div className="checkout-field">
                      <label htmlFor="fullName">Full Name *</label>

                      <input
                        id="fullName"
                        type="text"
                        name="fullName"
                        placeholder="Enter your full name"
                        value={customer.fullName}
                        onChange={handleChange}
                        maxLength={80}
                        required
                      />
                    </div>

                    <div className="row">
                      <div className="col-12 col-md-6">
                        <div className="checkout-field">
                          <label htmlFor="email">Email Address *</label>

                          <input
                            id="email"
                            type="email"
                            name="email"
                            placeholder="example@email.com"
                            value={customer.email}
                            onChange={handleChange}
                            required
                          />
                        </div>
                      </div>

                      <div className="col-12 col-md-6">
                        <div className="checkout-field">
                          <label htmlFor="phone">Phone Number *</label>

                          <input
                            id="phone"
                            type="tel"
                            name="phone"
                            placeholder="10-digit mobile number"
                            value={customer.phone}
                            onChange={handleChange}
                            pattern="[6-9][0-9]{9}"
                            maxLength={10}
                            title="Enter a valid 10-digit Indian mobile number"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="checkout-field">
                      <label htmlFor="address">Full Address *</label>

                      <textarea
                        id="address"
                        name="address"
                        placeholder="House number, street, area..."
                        value={customer.address}
                        onChange={handleChange}
                        rows="3"
                        maxLength={300}
                        required
                      />
                    </div>

                    <div className="row">
                      <div className="col-12 col-md-6">
                        <div className="checkout-field">
                          <label htmlFor="city">City *</label>

                          <input
                            id="city"
                            type="text"
                            name="city"
                            placeholder="Enter city"
                            value={customer.city}
                            onChange={handleChange}
                            required
                          />
                        </div>
                      </div>

                      <div className="col-12 col-md-6">
                        <div className="checkout-field">
                          <label htmlFor="state">State *</label>

                          <input
                            id="state"
                            type="text"
                            name="state"
                            placeholder="Enter state"
                            value={customer.state}
                            onChange={handleChange}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="checkout-field">
                      <label htmlFor="pincode">PIN Code *</label>

                      <input
                        id="pincode"
                        type="text"
                        name="pincode"
                        placeholder="6-digit PIN code"
                        value={customer.pincode}
                        onChange={handleChange}
                        pattern="[0-9]{6}"
                        maxLength={6}
                        title="Enter a valid 6-digit PIN code"
                        required
                      />
                    </div>

                    <div className="checkout-field">
                      <label htmlFor="paymentMethod">
                        Payment Method
                      </label>

                      <select
                        id="paymentMethod"
                        name="paymentMethod"
                        value={customer.paymentMethod}
                        onChange={handleChange}
                      >
                        <option value="Cash on Delivery">
                          Cash on Delivery
                        </option>
                      </select>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        style={{
                          color: "red",
                          marginBottom: "15px"
                        }}
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="btn btn-primary place-order-btn"
                      disabled={loading}
                    >
                      {loading
                        ? "Placing Order..."
                        : `Place Order · ₹${finalTotal.toLocaleString("en-IN")}`}
                    </button>

                    <p className="checkout-security">
                      🔒 Your order details are securely sent to NovaMart.
                    </p>

                  </form>
                </div>
              </div>

              {/* ORDER SUMMARY */}

              <div className="col-12 col-lg-5">
                <div className="checkout-summary">

                  <h3>Your Order</h3>

                  {cartItems.map((item) => (
                    <div
                      className="checkout-product"
                      key={`${item.id || item._id}-${item.size || "default"}`}
                    >
                      <img
                        src={
                          item.image ||
                          "https://placehold.co/100x100?text=Product"
                        }
                        alt={item.name || "Product"}
                      />

                      <div className="checkout-product-info">
                        <h5>{item.name || "Product"}</h5>

                        {item.size && <p>Size: {item.size}</p>}

                        <p>Quantity: {item.quantity}</p>

                        <strong>
                          ₹
                          {(
                            Number(item.price || 0) *
                            Number(item.quantity || 0)
                          ).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    </div>
                  ))}

                  <div className="checkout-total-row">
                    <span>Subtotal</span>
                    <strong>
                      ₹{Number(cartTotal).toLocaleString("en-IN")}
                    </strong>
                  </div>

                  <div className="checkout-total-row">
                    <span>Shipping</span>
                    <strong>
                      {shipping === 0 ? "FREE" : `₹${shipping}`}
                    </strong>
                  </div>

                  <div className="checkout-grand-total">
                    <span>Total Amount</span>
                    <strong>
                      ₹{finalTotal.toLocaleString("en-IN")}
                    </strong>
                  </div>

                  <Link to="/cart" className="edit-cart-link">
                    ← Edit Shopping Cart
                  </Link>

                </div>
              </div>

            </div>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}

export default Checkout;
