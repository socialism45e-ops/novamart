
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { useCart } from "../context/CartContext.jsx";
import { getProducts } from "../api.js";


const normalizeText = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ");

const getProductId = (product) => {
  const id = product?._id ?? product?.id;

  if (typeof id === "string" || typeof id === "number") {
    return String(id);
  }

  if (id && typeof id === "object") {
    return String(id.$oid ?? id.toString?.() ?? "");
  }

  return "";
};

const getCategoryName = (product) => {
  const category =
    product?.categoryName ??
    product?.category_name ??
    product?.category ??
    "";

  if (typeof category === "object" && category !== null) {
    return category.name || category.title || category.categoryName || "";
  }

  if (Array.isArray(category)) {
    return category
      .map((item) =>
        typeof item === "object" ? item.name || item.title || "" : item
      )
      .join(" ");
  }

  return String(category);
};

const getProductList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.products)) return response.products;
  if (Array.isArray(response?.results)) return response.results;

  throw new Error(
    response?.error ||
      response?.detail ||
      "Invalid product data received from the server."
  );
};

const normalizeProduct = (product) => ({
  ...product,
  id: getProductId(product),
  name: product.name || product.title || "Unnamed Product",
  price: Number(product.price ?? 0),
  image:
    product.image ||
    product.image_url ||
    product.thumbnail ||
    "",
  category: getCategoryName(product),
  description: product.description || "",
  gender: normalizeText(
    product.gender || product.audience || product.targetGender || ""
  ),
  rating: Number(product.rating ?? 0),
});

const isPantsProduct = (product) => {
  const category = normalizeText(product.category);
  const name = normalizeText(product.name);

  const pantsTerms =
    /\b(pants?|trousers?|jeans?|leggings?|joggers?|shorts?|chinos?)\b/i;

  return (
    pantsTerms.test(category) ||
    pantsTerms.test(name)
  );
};

const getGender = (product) => {
  const gender = normalizeText(product.gender);
  const category = normalizeText(product.category);

  if (
    gender.includes("women") ||
    gender.includes("female") ||
    category.includes("women") ||
    category.includes("female")
  ) {
    return "women";
  }

  if (
    gender.includes("men") ||
    gender.includes("male") ||
    category.includes("men")
  ) {
    return "men";
  }

  return "unisex";
};

function Pants() {
  const { addToCart } = useCart();

  const [pants, setPants] = useState([]);
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("all");
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const fetchPants = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getProducts();
      const products = getProductList(response);

      const formattedProducts = products
        .filter((product) => product && typeof product === "object")
        .map(normalizeProduct)
        .filter((product) => product.id && isPantsProduct(product));

      setPants(formattedProducts);
    } catch (err) {
      console.error("NovaMart pants loading error:", err);
      setError(err.message || "Unable to load the pants collection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPants();
  }, [fetchPants, retryCount]);

  const filteredPants = useMemo(() => {
    let result = [...pants];
    const searchValue = normalizeText(search);

    if (searchValue) {
      result = result.filter((product) => {
        const searchableText = normalizeText(
          `${product.name} ${product.brand || ""} ${product.category} ${product.description}`
        );

        return searchableText.includes(searchValue);
      });
    }

    if (gender !== "all") {
      result = result.filter(
        (product) => getGender(product) === gender
      );
    }

    if (sort === "low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sort === "rating") {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sort === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === "newest") {
      result.sort(
        (a, b) =>
          new Date(b.createdAt || b.created_at || 0) -
          new Date(a.createdAt || a.created_at || 0)
      );
    }

    return result;
  }, [pants, search, gender, sort]);

  const clearFilters = () => {
    setSearch("");
    setGender("all");
    setSort("featured");
  };

  const handleAddToCart = (product) => {
    if (typeof addToCart === "function") {
      addToCart(product);
    }
  };

  return (
    <>
      <Navbar />

      <main className="nm-pants-page">
        {/* HERO */}
        <section className="nm-pants-hero">
          <div className="container nm-pants-hero-content">
            <div className="nm-pants-hero-copy">
              <span className="nm-pants-eyebrow">
                NOVAMART COLLECTION
              </span>

              <h1>
                Find Your
                <span> Perfect Fit.</span>
              </h1>

              <p>
                Explore everyday essentials, comfortable jeans and
                contemporary styles designed for every occasion.
              </p>

              <a href="#pants-products" className="nm-pants-hero-button">
                Explore Collection <span>→</span>
              </a>
            </div>

            <div className="nm-pants-hero-art" aria-hidden="true">
              <span className="nm-pants-art-circle"></span>
              <span className="nm-pants-art-icon">👖</span>
              <span className="nm-pants-art-label">YOUR STYLE. YOUR FIT.</span>
            </div>
          </div>
        </section>

        {/* COLLECTION */}
        <section className="container nm-pants-content" id="pants-products">
          <div className="nm-pants-heading">
            <div>
              <span className="nm-pants-section-label">THE COLLECTION</span>
              <h2>Shop Pants</h2>
              <p>Comfort, quality and style in every step.</p>
            </div>

            <div className="nm-pants-count">
              <strong>{filteredPants.length}</strong>
              <span>Products</span>
            </div>
          </div>

          {/* FILTERS */}
          <div className="nm-pants-toolbar">
            <div className="nm-pants-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                aria-label="Search pants"
                placeholder="Search jeans, trousers, joggers..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              aria-label="Filter by gender"
              value={gender}
              onChange={(event) => setGender(event.target.value)}
            >
              <option value="all">All Collections</option>
              <option value="men">Men</option>
              <option value="women">Women</option>
              <option value="unisex">Unisex</option>
            </select>

            <select
              aria-label="Sort products"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="name">Name: A to Z</option>
              <option value="newest">Newest First</option>
            </select>

            {(search || gender !== "all" || sort !== "featured") && (
              <button
                type="button"
                className="nm-pants-clear"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>

          {/* LOADING */}
          {loading && (
            <div className="nm-pants-state">
              <div className="nm-pants-spinner"></div>
              <h3>Finding your style...</h3>
              <p>Loading the latest NovaMart collection.</p>
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="nm-pants-state nm-pants-error">
              <div className="nm-pants-state-icon">!</div>
              <h3>Collection unavailable</h3>
              <p>{error}</p>

              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                Try Again
              </button>
            </div>
          )}

          {/* PRODUCTS */}
          {!loading && !error && (
            <>
              {filteredPants.length > 0 ? (
                <div className="row g-4 nm-pants-grid">
                  {filteredPants.map((product, index) => (
                    <div
                      className="col-12 col-sm-6 col-lg-4 col-xl-3 nm-pants-grid-item"
                      key={product.id}
                      style={{ "--item-index": index }}
                    >
                      <ProductCard
                        product={product}
                        onAddToCart={handleAddToCart}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="nm-pants-state">
                  <div className="nm-pants-empty-icon">👖</div>
                  <h3>No pants found</h3>
                  <p>
                    {pants.length === 0
                      ? "Pants added to your NovaMart product database will appear here."
                      : "Try another search or change your filters."}
                  </p>

                  <button type="button" onClick={clearFilters}>
                    View All Pants
                  </button>
                </div>
              )}
            </>
          )}

          {/* BOTTOM LINK */}
          {!loading && !error && filteredPants.length > 0 && (
            <div className="nm-pants-bottom">
              <p>Looking for something else?</p>
              <Link to="/shop">Explore All Products <span>→</span></Link>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Pants;
