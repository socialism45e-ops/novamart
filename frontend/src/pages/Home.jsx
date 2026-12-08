import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import ProductCard from "../components/ProductCard.jsx";
import CategoryCard from "../components/CategoryCard.jsx";
import SearchBar from "../components/SearchBar.jsx";
import Banner from "../components/Banner.jsx";

import { useCart } from "../context/CartContext.jsx";
import { getProducts } from "../api.js";

// ------------------------------------------------------
// CATEGORIES
// ------------------------------------------------------

const CATEGORIES = [
  { name: "Shirts", icon: "👔", description: "Casual and formal shirts" },
  { name: "Pants", icon: "👖", description: "Jeans and trousers" },
  { name: "Sandals", icon: "🩴", description: "Comfortable everyday footwear" },
  { name: "Shoes", icon: "👟", description: "Sports and casual shoes" },
  { name: "Electronics", icon: "💻", description: "Latest gadgets and devices" },
  { name: "Groceries", icon: "🥑", description: "Everyday essentials" },
  { name: "Women's Fashion", icon: "👗", description: "Fashion and clothing" },
  { name: "Home & Kitchen", icon: "🏠", description: "Make your home better" },
  { name: "Beauty", icon: "💄", description: "Beauty and skincare" },
  { name: "Sports", icon: "⚽", description: "Sports and fitness essentials" },
  { name: "Accessories", icon: "⌚", description: "Everyday accessories" },
  { name: "Bags", icon: "🎒", description: "Backpacks and handbags" },
];

// ------------------------------------------------------
// HELPERS
// ------------------------------------------------------

const normalizeText = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/['’]/g, "")
    .replace(/\s+/g, " ");

const getProductId = (product) => {
  const id = product?._id ?? product?.id;

  if (id === undefined || id === null) return "";

  if (typeof id === "object") {
    return String(id.$oid ?? id.toString?.() ?? "");
  }

  return String(id);
};

const getCategory = (product) => {
  const value =
    product?.categoryName ??
    product?.category_name ??
    product?.category ??
    "";

  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === "object"
          ? item?.name ?? item?.title ?? ""
          : item
      )
      .filter(Boolean)
      .join(" ");
  }

  if (value && typeof value === "object") {
    return (
      value.name ??
      value.title ??
      value.categoryName ??
      ""
    );
  }

  return String(value);
};

const normalizeProduct = (product) => ({
  ...product,
  id: getProductId(product),
  name: product?.name || product?.title || "Unnamed Product",
  price: Number(product?.price ?? product?.selling_price ?? 0),
  image:
    product?.image ||
    product?.image_url ||
    product?.thumbnail ||
    "",
  category: getCategory(product),
  description: product?.description || "",
});

const getProductList = (response) => {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.products)) {
    return response.products;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.data?.products)) {
    return response.data.products;
  }

  if (Array.isArray(response?.data?.results)) {
    return response.data.results;
  }

  throw new Error(
    response?.error ||
      response?.detail ||
      "Invalid product response received from the server."
  );
};

// ------------------------------------------------------
// HOME
// ------------------------------------------------------

function Home() {
  const navigate = useNavigate();
  const { addToCart, cartCount } = useCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [retryCount, setRetryCount] = useState(0);

  // ----------------------------------------------------
  // FETCH PRODUCTS
  // ----------------------------------------------------

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getProducts();
      const productList = getProductList(response);

      const formattedProducts = productList
        .filter(
          (product) =>
            product && typeof product === "object"
        )
        .map(normalizeProduct)
        .filter((product) => product.id);

      setProducts(formattedProducts);
    } catch (err) {
      console.error("NovaMart product API error:", err);

      setError(
        err?.message ||
          "Unable to load products. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, retryCount]);

  // ----------------------------------------------------
  // SEARCH, FILTER AND SORT
  // ----------------------------------------------------

  const filteredProducts = useMemo(() => {
    const search = normalizeText(searchTerm);
    const selected = normalizeText(selectedCategory);

    let result = products.filter((product) => {
      const name = normalizeText(product.name);
      const category = normalizeText(product.category);
      const description = normalizeText(product.description);
      const brand = normalizeText(product.brand);

      const matchesSearch =
        !search ||
        name.includes(search) ||
        category.includes(search) ||
        description.includes(search) ||
        brand.includes(search);

      const matchesCategory =
        selected === "all" ||
        category === selected ||
        category.includes(selected);

      return matchesSearch && matchesCategory;
    });

    result = [...result];

    switch (sortBy) {
      case "price-low":
        result.sort((a, b) => a.price - b.price);
        break;

      case "price-high":
        result.sort((a, b) => b.price - a.price);
        break;

      case "name":
        result.sort((a, b) =>
          a.name.localeCompare(b.name)
        );
        break;

      case "newest":
        result.sort(
          (a, b) =>
            new Date(b.createdAt || b.created_at || 0) -
            new Date(a.createdAt || a.created_at || 0)
        );
        break;

      default:
        break;
    }

    return result;
  }, [products, searchTerm, selectedCategory, sortBy]);

  // ----------------------------------------------------
  // CATEGORY SELECTION
  // ----------------------------------------------------

  const scrollToProducts = useCallback(() => {
    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  const handleCategoryClick = useCallback(
    (category) => {
      const name =
        typeof category === "object"
          ? category?.name || category?.title
          : category;

      if (!name) return;

      setSelectedCategory(name);
      setSearchTerm("");
      scrollToProducts();
    },
    [scrollToProducts]
  );

  // ----------------------------------------------------
  // CART
  // ----------------------------------------------------

  const handleAddToCart = useCallback(
    (product) => {
      if (!product) return;

      if (typeof addToCart !== "function") {
        console.error(
          "CartContext addToCart function is unavailable."
        );
        return;
      }

      addToCart(product);
    },
    [addToCart]
  );

  // ----------------------------------------------------
  // CLEAR FILTERS
  // ----------------------------------------------------

  const clearFilters = useCallback(() => {
    setSelectedCategory("All");
    setSearchTerm("");
    setSortBy("featured");
  }, []);

  // ----------------------------------------------------
  // PAGE
  // ----------------------------------------------------

  return (
    <>
      <Navbar />

      <main className="novamart-home">

        {/* HERO SECTION */}
        <section className="nm-hero">
          <div className="nm-hero-glow nm-glow-one" />
          <div className="nm-hero-glow nm-glow-two" />

          <div className="nm-container nm-hero-layout">
            <div className="nm-hero-content">
              <span className="nm-eyebrow">
                <span className="nm-eyebrow-dot" />
                WELCOME TO NOVAMART
              </span>

              <h1>
                Shopping made
                <span> simple.</span>
                <br />
                Living made
                <span> better.</span>
              </h1>

              <p>
                Discover fashion, electronics, groceries and
                everyday essentials — all in one place.
              </p>

              <div className="nm-hero-actions">
                <button
                  type="button"
                  className="nm-primary-btn"
                  onClick={() => navigate("/shop")}
                >
                  Explore Products <span>→</span>
                </button>

                <button
                  type="button"
                  className="nm-secondary-btn"
                  onClick={() =>
                    document
                      .getElementById("categories")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Browse Categories
                </button>
              </div>

              <div className="nm-hero-trust">
                <span>✓ Easy shopping</span>
                <span>✓ Great selection</span>
                <span>✓ Convenient ordering</span>
              </div>
            </div>

            <div className="nm-hero-visual">
              <div className="nm-hero-orbit">
                <div className="nm-hero-shopping-icon">
                  🛍️
                </div>
              </div>

              <div className="nm-floating-card nm-floating-top">
                <span>✨</span>
                <div>
                  <strong>Discover more</strong>
                  <small>Something for everyone</small>
                </div>
              </div>

              <div className="nm-floating-card nm-floating-bottom">
                <span>🛒</span>
                <div>
                  <strong>Happy shopping</strong>
                  <small>Your everyday store</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BENEFITS */}
        <section className="nm-benefits-strip">
          <div className="nm-container nm-benefits-grid">
            <div>
              <span>🚚</span>
              <p>
                <strong>Convenient shopping</strong>
                <small>Shop from anywhere</small>
              </p>
            </div>

            <div>
              <span>🔒</span>
              <p>
                <strong>Secure experience</strong>
                <small>Shop with confidence</small>
              </p>
            </div>

            <div>
              <span>💬</span>
              <p>
                <strong>Customer assistance</strong>
                <small>Here when you need help</small>
              </p>
            </div>

            <div>
              <span>🛍️</span>
              <p>
                <strong>Wide selection</strong>
                <small>Everyday essentials and more</small>
              </p>
            </div>
          </div>
        </section>

        {/* PROMOTIONAL BANNER */}
        <section className="nm-container nm-promo-section">
          <Banner
            title="Mega Shopping Festival"
            subtitle="Discover amazing deals across all categories."
            offer="SPECIAL SHOPPING OFFERS"
            buttonText="Shop Now"
            onShopNow={() => navigate("/shop")}
          />
        </section>

        {/* CATEGORIES */}
        <section
          id="categories"
          className="nm-section nm-categories"
        >
          <div className="nm-container">
            <div className="nm-section-heading">
              <span className="nm-section-label">
                EXPLORE NOVAMART
              </span>

              <h2>
                Shop by <span>Category</span>
              </h2>

              <p>
                Everything you need, thoughtfully organised
                in one place.
              </p>
            </div>

            <div className="nm-category-grid">
              {CATEGORIES.map((category) => (
                <div
                  className="nm-category-item"
                  key={category.name}
                >
                  <CategoryCard
                    category={category}
                    onCategoryClick={handleCategoryClick}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRODUCTS */}
        <section
          id="products"
          className="nm-section nm-products-section"
        >
          <div className="nm-container">
            <div className="nm-products-heading">
              <div className="nm-section-heading nm-heading-left">
                <span className="nm-section-label">
                  THE NOVAMART COLLECTION
                </span>

                <h2>
                  {selectedCategory === "All" ? (
                    <>
                      Find your next <span>favourite</span>
                    </>
                  ) : (
                    selectedCategory
                  )}
                </h2>

                <p>
                  Explore products selected for your everyday
                  needs.
                </p>
              </div>

              <button
                type="button"
                className="nm-cart-shortcut"
                onClick={() => navigate("/cart")}
              >
                <span>🛒</span>
                Cart
                <strong>{cartCount ?? 0}</strong>
              </button>
            </div>

            {/* SEARCH AND SORT */}
            <div className="nm-toolbar">
              <div className="nm-search-wrap">
                <SearchBar onSearch={setSearchTerm} />
              </div>

              <div className="nm-sort-wrap">
                <label htmlFor="nm-product-sort">
                  Sort by
                </label>

                <select
                  id="nm-product-sort"
                  value={sortBy}
                  onChange={(event) =>
                    setSortBy(event.target.value)
                  }
                >
                  <option value="featured">Featured</option>
                  <option value="price-low">
                    Price: Low to High
                  </option>
                  <option value="price-high">
                    Price: High to Low
                  </option>
                  <option value="name">Name: A to Z</option>
                  <option value="newest">Newest First</option>
                </select>
              </div>
            </div>

            {/* CATEGORY FILTERS */}
            <div className="nm-filter-row">
              <button
                type="button"
                className={`nm-filter-chip ${
                  selectedCategory === "All" ? "active" : ""
                }`}
                onClick={() => setSelectedCategory("All")}
              >
                All Products
              </button>

              {CATEGORIES.map((category) => (
                <button
                  type="button"
                  key={category.name}
                  className={`nm-filter-chip ${
                    selectedCategory === category.name
                      ? "active"
                      : ""
                  }`}
                  onClick={() =>
                    handleCategoryClick(category.name)
                  }
                >
                  {category.name}
                </button>
              ))}
            </div>

            {/* PRODUCT COUNT */}
            <div className="nm-results-info">
              <p>
                Showing <strong>{filteredProducts.length}</strong>{" "}
                of <strong>{products.length}</strong> products
              </p>

              {(selectedCategory !== "All" ||
                searchTerm.trim() !== "") && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="nm-clear-filters"
                >
                  Clear filters ×
                </button>
              )}
            </div>

            {/* LOADING */}
            {loading && (
              <div className="nm-product-grid">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    className="nm-skeleton-card"
                    key={index}
                  >
                    <div className="nm-skeleton-image" />
                    <div className="nm-skeleton-line" />
                    <div className="nm-skeleton-line short" />
                    <div className="nm-skeleton-line price" />
                  </div>
                ))}
              </div>
            )}

            {/* ERROR */}
            {!loading && error && (
              <div className="nm-state-card nm-error-state">
                <div className="nm-state-icon">!</div>

                <h3>We couldn't load the products</h3>
                <p>{error}</p>

                <button
                  type="button"
                  className="nm-primary-btn"
                  onClick={() =>
                    setRetryCount((count) => count + 1)
                  }
                >
                  Try Again →
                </button>
              </div>
            )}

            {/* PRODUCT GRID */}
            {!loading && !error && (
              <>
                {filteredProducts.length > 0 ? (
                  <div className="nm-product-grid">
                    {filteredProducts.map((product) => (
                      <div
                        className="nm-product-item"
                        key={product.id}
                      >
                        <ProductCard
                          product={product}
                          onAddToCart={handleAddToCart}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="nm-state-card">
                    <div className="nm-state-icon">⌕</div>

                    <h3>No products found</h3>

                    <p>
                      {products.length === 0
                        ? "Products will appear here after you add them through your admin dashboard."
                        : "Try another search term or select a different category."}
                    </p>

                    <button
                      type="button"
                      className="nm-primary-btn"
                      onClick={clearFilters}
                    >
                      View All Products →
                    </button>
                  </div>
                )}
              </>
            )}

            <div className="nm-cart-bottom">
              <button
                type="button"
                className="nm-secondary-dark-btn"
                onClick={() => navigate("/cart")}
              >
                View Shopping Cart →
              </button>
            </div>
          </div>
        </section>

        {/* WHY NOVAMART */}
        <section className="nm-section nm-why-section">
          <div className="nm-container">
            <div className="nm-section-heading">
              <span className="nm-section-label">
                THE NOVAMART DIFFERENCE
              </span>

              <h2>
                Shopping that works <span>for you.</span>
              </h2>

              <p>
                A simple, convenient way to discover what you need.
              </p>
            </div>

            <div className="nm-why-grid">
              <div className="nm-why-card">
                <div className="nm-why-icon">🚚</div>
                <h3>Convenient Delivery</h3>
                <p>
                  Shop online and enjoy the convenience of
                  doorstep delivery.
                </p>
              </div>

              <div className="nm-why-card">
                <div className="nm-why-icon">🔐</div>
                <h3>Secure Shopping</h3>
                <p>
                  Enjoy a straightforward shopping experience.
                </p>
              </div>

              <div className="nm-why-card">
                <div className="nm-why-icon">💬</div>
                <h3>Customer Support</h3>
                <p>
                  Get assistance whenever you need help with
                  your shopping.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="nm-final-cta">
          <div className="nm-container nm-final-cta-content">
            <div>
              <span>
                YOUR EVERYDAY SHOPPING DESTINATION
              </span>

              <h2>Ready to discover something new?</h2>

              <p>
                Explore the NovaMart collection today.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/shop")}
              className="nm-cta-button"
            >
              Start Shopping →
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Home;