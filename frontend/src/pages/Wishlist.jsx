
import React, { useState } from "react";
import { Link } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import { useWishlist } from "../context/WishlistContext.jsx";
import { useCart } from "../context/CartContext.jsx";

const FALLBACK_IMAGE =
  "https://placehold.co/500x400?text=NovaMart+Product";

function Wishlist() {
  const {
    wishlist = [],
    removeFromWishlist,
    clearWishlist,
  } = useWishlist();

  const { addToCart } = useCart();
  const [message, setMessage] = useState("");

  const getProductId = (product) =>
    product?.id ?? product?._id;

  const getProductName = (product) =>
    product?.name || product?.title || "Product";

  const getProductImage = (product) =>
    product?.image ||
    product?.thumbnail ||
    product?.images?.[0] ||
    FALLBACK_IMAGE;

  const getProductPrice = (product) => {
    const price = Number(product?.price ?? product?.displayed_price ?? 0);
    return Number.isFinite(price) ? price : 0;
  };

  const handleAddToCart = (product) => {
    setMessage("");

    try {
      if (typeof addToCart !== "function") {
        throw new Error("Cart function is unavailable");
      }

      addToCart(product, 1, null);
      setMessage(`${getProductName(product)} added to your cart.`);
    } catch (error) {
      console.error("Add to cart failed:", error);
      setMessage("Unable to add this product to your cart.");
    }
  };

  const handleRemove = (product) => {
    const productId = getProductId(product);

    if (productId === undefined || productId === null) {
      setMessage("Unable to remove this product.");
      return;
    }

    removeFromWishlist(productId);
    setMessage(`${getProductName(product)} removed from wishlist.`);
  };

  const handleClearWishlist = () => {
    clearWishlist();
    setMessage("Your wishlist has been cleared.");
  };

  return (
    <>
      <Navbar />

      <main className="nm-wishlist-page">
        <section className="nm-wishlist-hero">
          <div className="container">
            <span className="nm-wishlist-eyebrow">
              YOUR PERSONAL COLLECTION
            </span>

            <h1>
              My Wishlist <span>♥</span>
            </h1>

            <p>
              Keep the products you love together and find them
              whenever you're ready to shop.
            </p>

            <div className="nm-wishlist-count">
              <strong>{wishlist.length}</strong>
              <span>
                {wishlist.length === 1
                  ? "Saved product"
                  : "Saved products"}
              </span>
            </div>
          </div>
        </section>

        <section className="nm-wishlist-content">
          <div className="container">
            <div className="nm-wishlist-toolbar">
              <div>
                <h2>Saved Products</h2>
                <p>Your favourite NovaMart finds.</p>
              </div>

              {wishlist.length > 0 && (
                <button
                  type="button"
                  className="nm-wishlist-clear"
                  onClick={handleClearWishlist}
                >
                  Clear Wishlist
                </button>
              )}
            </div>

            {message && (
              <div
                className="nm-wishlist-message"
                role="status"
                aria-live="polite"
              >
                <span>{message}</span>

                <button
                  type="button"
                  onClick={() => setMessage("")}
                  aria-label="Dismiss message"
                >
                  ×
                </button>
              </div>
            )}

            {wishlist.length === 0 ? (
              <div className="nm-wishlist-empty">
                <div className="nm-wishlist-empty-icon">♡</div>

                <span className="nm-wishlist-empty-label">
                  NOTHING SAVED YET
                </span>

                <h3>Your wishlist is waiting for favourites</h3>

                <p>
                  Explore NovaMart and save products you love.
                  They'll appear here for easy access.
                </p>

                <Link
                  to="/shop"
                  className="nm-wishlist-shop-btn"
                >
                  Explore Products <span>→</span>
                </Link>
              </div>
            ) : (
              <div className="row g-4">
                {wishlist.map((product, index) => {
                  const productId = getProductId(product);
                  const productName = getProductName(product);
                  const price = getProductPrice(product);

                  return (
                    <div
                      className="col-12 col-sm-6 col-lg-4"
                      key={String(productId ?? `${productName}-${index}`)}
                    >
                      <article className="nm-wishlist-card">
                        <div className="nm-wishlist-image-wrap">
                          <Link
                            to={`/product/${productId}`}
                            className="nm-wishlist-image-link"
                            aria-label={`View ${productName}`}
                          >
                            <img
                              src={getProductImage(product)}
                              alt={productName}
                              className="nm-wishlist-image"
                              loading="lazy"
                              onError={(event) => {
                                if (
                                  event.currentTarget.src !== FALLBACK_IMAGE
                                ) {
                                  event.currentTarget.src = FALLBACK_IMAGE;
                                }
                              }}
                            />
                          </Link>

                          <button
                            type="button"
                            className="nm-wishlist-remove-icon"
                            onClick={() => handleRemove(product)}
                            aria-label={`Remove ${productName} from wishlist`}
                            title="Remove from wishlist"
                          >
                            ×
                          </button>
                        </div>

                        <div className="nm-wishlist-info">
                          {product.category && (
                            <span className="nm-wishlist-category">
                              {product.category}
                            </span>
                          )}

                          <Link
                            to={`/product/${productId}`}
                            className="nm-wishlist-product-link"
                          >
                            <h3>{productName}</h3>
                          </Link>

                          <p className="nm-wishlist-description">
                            {product.description ||
                              "Discover this product at NovaMart."}
                          </p>

                          <div className="nm-wishlist-price">
                            ₹{price.toLocaleString("en-IN")}
                          </div>

                          <div className="nm-wishlist-actions">
                            <button
                              type="button"
                              className="nm-wishlist-cart-btn"
                              onClick={() => handleAddToCart(product)}
                            >
                              Add to Cart
                            </button>

                            <button
                              type="button"
                              className="nm-wishlist-remove-btn"
                              onClick={() => handleRemove(product)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Wishlist;
