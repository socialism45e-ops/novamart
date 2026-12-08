
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import { useCart } from "../context/CartContext.jsx";



const CATEGORIES = [
  { category: "mens-shoes", gender: "Men" },
  { category: "womens-shoes", gender: "Women" }
];

const FALLBACK_IMAGE =
  "https://placehold.co/600x600?text=Shoes";

function Shoes() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("all");
  const [sort, setSort] = useState("default");
  const [cartMessage, setCartMessage] = useState("");

  const { addToCart } = useCart();

  // Fetch products
  const loadShoes = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError("");

      const results = await Promise.all(
        CATEGORIES.map(async (item) => {
          const response = await fetch(
            `https://dummyjson.com/products/category/${item.category}`,
            { signal }
          );

          if (!response.ok) {
            throw new Error("Unable to load shoes.");
          }

          const data = await response.json();

          return (Array.isArray(data.products) ? data.products : [])
            .map((shoe) => ({
              ...shoe,
              gender: item.gender,
              name: shoe.title,
              image: shoe.thumbnail,
              price: Math.round(Number(shoe.price || 0) * 85)
            }));
        })
      );

      setProducts(results.flat());

    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Shoes loading error:", err);
        setError("Unable to load shoes. Please try again.");
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadShoes(controller.signal);

    return () => controller.abort();
  }, [loadShoes]);

  // Search, gender and sorting
  const filteredShoes = useMemo(() => {
    let result = [...products];

    const searchValue = search.trim().toLowerCase();

    if (searchValue) {
      result = result.filter((shoe) =>
        `${shoe.title || ""} ${shoe.brand || ""} ${shoe.category || ""}`
          .toLowerCase()
          .includes(searchValue)
      );
    }

    if (gender !== "all") {
      result = result.filter(
        (shoe) => shoe.gender.toLowerCase() === gender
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
  }, [products, search, gender, sort]);

  // Normalize product for details and cart
  const getProductData = (shoe) => ({
    ...shoe,
    id: shoe.id,
    name: shoe.title || "Shoes",
    image: shoe.thumbnail || FALLBACK_IMAGE,
    price: shoe.price
  });

  // Add to cart
  const handleAddToCart = (shoe) => {
    if (typeof addToCart !== "function") {
      setCartMessage("Cart is currently unavailable.");
      return;
    }

    addToCart(getProductData(shoe));
    setCartMessage(`${shoe.title} added to your cart.`);
  };

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setGender("all");
    setSort("default");
  };

  return (
    <>
      <Navbar />

      {/* HERO SECTION */}
      <section className="shoes-hero">
        <div className="container shoes-hero-content">

          <span className="shoes-hero-badge">
            NOVAMART FOOTWEAR COLLECTION
          </span>

          <h1>
            Step Into
            <span> Your Style</span>
          </h1>

          <p>
            Explore stylish, comfortable and versatile footwear
            for every step of your journey.
          </p>

          <a href="#shoes-products" className="shoes-hero-btn">
            Explore Collection
            <span>→</span>
          </a>

        </div>

        <div className="shoes-hero-decoration" aria-hidden="true">
          👟
        </div>
      </section>

      <main className="container shoes-page" id="shoes-products">

        {/* PAGE HEADING */}
        <div className="shoes-heading">
          <div>
            <span className="shoes-section-label">
              FIND YOUR PERFECT FIT
            </span>

            <h2>Explore Shoes</h2>

            <p>
              Discover footwear that matches your everyday style.
            </p>
          </div>

          <span className="shoes-product-count">
            {filteredShoes.length} Products
          </span>
        </div>

        {/* FILTERS */}
        <div className="shoes-filters">

          <div className="shoes-search">
            <span aria-hidden="true">⌕</span>

            <input
              type="search"
              placeholder="Search shoes, brands..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCartMessage("");
              }}
              aria-label="Search shoes"
            />
          </div>

          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            aria-label="Filter shoes by gender"
          >
            <option value="all">All Shoes</option>
            <option value="men">Men's Shoes</option>
            <option value="women">Women's Shoes</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort shoes"
          >
            <option value="default">Sort By</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>

        </div>

        {/* CART MESSAGE */}
        {cartMessage && (
          <div className="shoes-cart-message" role="status">
            <span>✓</span>
            {cartMessage}
            <Link to="/cart">View Cart →</Link>
          </div>
        )}

        {/* LOADING */}
        {loading && (
          <div className="shoes-loading">
            <div className="shoes-loader"></div>
            <h3>Finding your perfect pair...</h3>
            <p>Please wait while we load the collection.</p>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="shoes-error">
            <span>!</span>
            <h3>Unable to load shoes</h3>
            <p>{error}</p>

            <button
              type="button"
              onClick={() => {
                const controller = new AbortController();
                loadShoes(controller.signal);
              }}
            >
              Try Again
            </button>
          </div>
        )}

        {/* PRODUCTS */}
        {!loading && !error && filteredShoes.length > 0 && (
          <div className="row g-4">

            {filteredShoes.map((shoe) => {
              const product = getProductData(shoe);

              return (
                <div
                  className="col-6 col-md-4 col-lg-3"
                  key={shoe.id}
                >
                  <article className="shoes-product-card">

                    <Link
                      to={`/product/${shoe.id}`}
                      state={{ product }}
                      className="shoes-image-link"
                    >
                      <div className="shoes-image-wrapper">

                        <img
                          src={shoe.thumbnail || FALLBACK_IMAGE}
                          alt={shoe.title || "Shoes"}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.src = FALLBACK_IMAGE;
                          }}
                        />

                        <span className="shoes-gender-badge">
                          {shoe.gender}
                        </span>

                      </div>
                    </Link>

                    <div className="shoes-product-info">

                      <span className="shoes-brand">
                        {shoe.brand || "NovaMart Footwear"}
                      </span>

                      <h5>{shoe.title}</h5>

                      <div className="shoes-rating">
                        <span>★</span>
                        {Number(shoe.rating || 0).toFixed(1)}
                        <small>/ 5</small>
                      </div>

                      <h4 className="shoes-price">
                        ₹{shoe.price.toLocaleString("en-IN")}
                      </h4>

                      <div className="shoes-card-buttons">

                        <Link
                          to={`/product/${shoe.id}`}
                          state={{ product }}
                          className="shoes-view-btn"
                        >
                          View Details
                        </Link>

                        <button
                          type="button"
                          className="shoes-cart-btn"
                          onClick={() => handleAddToCart(shoe)}
                        >
                          Add to Cart
                        </button>

                      </div>

                    </div>
                  </article>
                </div>
              );
            })}

          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && filteredShoes.length === 0 && (
          <div className="shoes-empty">
            <div className="shoes-empty-icon">👟</div>

            <h3>No Shoes Found</h3>

            <p>
              We couldn't find any shoes matching your search.
              Try changing your filters.
            </p>

            <button
              type="button"
              className="shoes-reset-btn"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>
        )}

      </main>

      <Footer />
    </>
  );
}

export default Shoes;
