
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import { useCart } from "../context/CartContext.jsx";



const PRODUCT_CATEGORIES = [
  { category: "mens-shirts", gender: "Men" },
  { category: "tops", gender: "Women" }
];

const FALLBACK_IMAGE =
  "https://placehold.co/600x600?text=Shirt";

function Shirts() {
  const [shirts, setShirts] = useState([]);
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("all");
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartMessage, setCartMessage] = useState("");

  const { addToCart } = useCart();

  const fetchShirts = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError("");

      const results = await Promise.all(
        PRODUCT_CATEGORIES.map(async (item) => {
          const response = await fetch(
            `https://dummyjson.com/products/category/${item.category}`,
            { signal }
          );

          if (!response.ok) {
            throw new Error("Unable to fetch the shirt collection.");
          }

          const data = await response.json();

          return (data.products || []).map((product) => ({
            ...product,
            gender: item.gender,
            name: product.title,
            image: product.thumbnail,
            price: Math.round(Number(product.price || 0) * 85)
          }));
        })
      );

      const allProducts = results.flat();

      setShirts(allProducts);
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Shirts loading error:", err);
        setError("Unable to load the collection. Please try again.");
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchShirts(controller.signal);

    return () => controller.abort();
  }, [fetchShirts]);

  const filteredShirts = useMemo(() => {
    let result = [...shirts];

    const searchTerm = search.trim().toLowerCase();

    if (searchTerm) {
      result = result.filter((shirt) =>
        `${shirt.title} ${shirt.brand || ""} ${shirt.category || ""}`
          .toLowerCase()
          .includes(searchTerm)
      );
    }

    if (gender !== "all") {
      result = result.filter(
        (shirt) => shirt.gender.toLowerCase() === gender
      );
    }

    if (sort === "low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sort === "rating") {
      result.sort(
        (a, b) => Number(b.rating || 0) - Number(a.rating || 0)
      );
    }

    return result;
  }, [shirts, search, gender, sort]);

  const handleAddToCart = (shirt) => {
    if (typeof addToCart !== "function") {
      setCartMessage("Cart service is currently unavailable.");
      return;
    }

    addToCart(shirt);
    setCartMessage(`${shirt.title} added to your cart.`);
  };

  const clearFilters = () => {
    setSearch("");
    setGender("all");
    setSort("default");
  };

  return (
    <>
      <Navbar />

      <main className="nm-shirts-page">

        {/* HERO */}
        <section className="nm-shirts-hero">
          <div className="nm-shirts-hero-content">
            <span className="nm-shirts-eyebrow">
              NOVAMART FASHION COLLECTION
            </span>

            <h1>
              Find Your
              <span> Everyday Style.</span>
            </h1>

            <p>
              Explore comfortable styles, modern designs and
              everyday essentials for your wardrobe.
            </p>

            <a href="#shirts-products" className="nm-shirts-hero-button">
              Explore Collection <span>→</span>
            </a>
          </div>

          <div className="nm-shirts-hero-art">
            <div className="nm-shirts-art-circle">
              <span>👕</span>
            </div>
            <span className="nm-shirts-art-label">
              STYLE YOUR WAY
            </span>
          </div>
        </section>

        {/* COLLECTION */}
        <section
          className="nm-shirts-collection container"
          id="shirts-products"
        >
          <div className="nm-shirts-heading">
            <div>
              <span className="nm-shirts-section-label">
                EXPLORE OUR COLLECTION
              </span>

              <h2>Shop Shirts & Tops</h2>

              <p>
                Discover styles that fit your everyday look.
              </p>
            </div>

            <div className="nm-shirts-count">
              <strong>{filteredShirts.length}</strong>
              <span>Products</span>
            </div>
          </div>

          {/* FILTERS */}
          <div className="nm-shirts-filter-panel">
            <div className="nm-shirts-search">
              <span>⌕</span>

              <input
                type="search"
                placeholder="Search shirts, tops or brands..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={gender}
              onChange={(event) => setGender(event.target.value)}
              aria-label="Filter by collection"
            >
              <option value="all">All Collections</option>
              <option value="men">Men's Shirts</option>
              <option value="women">Women's Tops</option>
            </select>

            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Sort products"
            >
              <option value="default">Sort By</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          {cartMessage && (
            <div className="nm-shirts-cart-message" role="status">
              <span>✓</span>
              {cartMessage}
              <button
                type="button"
                onClick={() => setCartMessage("")}
                aria-label="Dismiss message"
              >
                ×
              </button>
            </div>
          )}

          {/* LOADING */}
          {loading && (
            <div className="nm-shirts-loading">
              <div className="nm-shirts-spinner" />
              <h3>Loading your collection</h3>
              <p>Finding styles for you...</p>
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="nm-shirts-empty">
              <span>!</span>
              <h3>Something went wrong</h3>
              <p>{error}</p>

              <button
                type="button"
                onClick={() => {
                  const controller = new AbortController();
                  fetchShirts(controller.signal);
                }}
              >
                Try Again
              </button>
            </div>
          )}

          {/* PRODUCTS */}
          {!loading && !error && (
            <>
              {filteredShirts.length > 0 ? (
                <div className="nm-shirts-grid">
                  {filteredShirts.map((shirt) => (
                    <article
                      className="nm-shirt-card"
                      key={shirt.id}
                    >
                      <Link
                        to={`/product/${shirt.id}`}
                        state={{ product: shirt }}
                        className="nm-shirt-image-link"
                      >
                        <div className="nm-shirt-image">
                          <img
                            src={shirt.thumbnail || FALLBACK_IMAGE}
                            alt={shirt.title}
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.src = FALLBACK_IMAGE;
                            }}
                          />

                          <span className="nm-shirt-gender">
                            {shirt.gender}
                          </span>

                          <span className="nm-shirt-view">
                            View Product →
                          </span>
                        </div>
                      </Link>

                      <div className="nm-shirt-info">
                        <span className="nm-shirt-brand">
                          {shirt.brand || "NOVAMART"}
                        </span>

                        <h3>{shirt.title}</h3>

                        <div className="nm-shirt-rating">
                          <span>★</span>
                          {Number(shirt.rating || 0).toFixed(1)}
                        </div>

                        <div className="nm-shirt-price-row">
                          <strong>
                            ₹{shirt.price.toLocaleString("en-IN")}
                          </strong>
                        </div>

                        <div className="nm-shirt-actions">
                          <Link
                            to={`/product/${shirt.id}`}
                            state={{ product: shirt }}
                            className="nm-shirt-details-button"
                          >
                            Details
                          </Link>

                          <button
                            type="button"
                            className="nm-shirt-cart-button"
                            onClick={() => handleAddToCart(shirt)}
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="nm-shirts-empty">
                  <span>⌕</span>
                  <h3>No Products Found</h3>
                  <p>
                    Try changing your search or collection filters.
                  </p>

                  <button type="button" onClick={clearFilters}>
                    Clear Filters
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Shirts;
