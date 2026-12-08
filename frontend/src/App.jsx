
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from "react-router-dom";

import { CartProvider } from "./context/CartContext.jsx";

// Main pages
import Home from "./pages/Home.jsx";
import Shop from "./pages/Shop.jsx";
import CategoryProducts from "./pages/CategoryProducts.jsx";
import ProductDetails from "./pages/ProductDetails.jsx";

// Collection pages
import Shoes from "./pages/shoes.jsx";
import Shirts from "./pages/shirts.jsx";
import Pants from "./pages/pants.jsx";
import Electronics from "./pages/electronics.jsx";

// Shopping pages
import Cart from "./pages/Cart.jsx";
import Wishlist from "./pages/Wishlist.jsx";

// Account pages
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Checkout from "./pages/Checkout.jsx";
import Profile from "./pages/Profile.jsx";
import Orders from "./pages/Orders.jsx";

// 404 Page
function NotFound() {
  return (
    <main
      style={{
        minHeight: "75vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "30px",
        background: "#f4f6fb",
      }}
    >
      <div>
        <h1
          style={{
            fontSize: "72px",
            fontWeight: 900,
            color: "#2546a8",
          }}
        >
          404
        </h1>

        <h2>Page Not Found</h2>

        <p style={{ color: "#64748b" }}>
          Sorry, the page you are looking for does not exist.
        </p>

        <Link
          to="/"
          style={{
            display: "inline-block",
            marginTop: "15px",
            padding: "12px 25px",
            background: "#2546a8",
            color: "#ffffff",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: 700,
          }}
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}

function App() {
  return (
    <CartProvider>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Routes>
          {/* Main pages */}
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />

          {/* Categories */}
          <Route
            path="/category/:category"
            element={<CategoryProducts />}
          />

          {/* Collections */}
          <Route path="/shoes" element={<Shoes />} />
          <Route path="/shirts" element={<Shirts />} />
          <Route path="/pants" element={<Pants />} />
          <Route path="/electronics" element={<Electronics />} />

          {/* Product details */}
          <Route
            path="/product/:id"
            element={<ProductDetails />}
          />

          {/* Shopping */}
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/checkout" element={<Checkout />} />

          {/* Account */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/account" element={<Profile />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/orders" element={<Orders />} />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
