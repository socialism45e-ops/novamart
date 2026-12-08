
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  useNavigate,
  useSearchParams,
  Link
} from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { useCart } from "../context/CartContext.jsx";
import shoes from "../data/shoes.js";



const FALLBACK_IMAGE =
  "https://placehold.co/600x600?text=NovaMart";

const categoryCards = [
  {
    name: "Shoes",
    category: "shoes",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700",
    description: "Discover stylish footwear"
  },
  {
    name: "Beauty",
    category: "beauty",
    image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=700",
    description: "Beauty and skincare products"
  },
  {
    name: "Fragrances",
    category: "fragrances",
    image: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=700",
    description: "Explore amazing fragrances"
  },
  {
    name: "Furniture",
    category: "furniture",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=700",
    description: "Make your home beautiful"
  },
  {
    name: "Groceries",
    category: "groceries",
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=700",
    description: "Everyday grocery essentials"
  },
  {
    name: "Laptops",
    category: "laptops",
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=700",
    description: "Powerful laptops and technology"
  },
  {
    name: "Smartphones",
    category: "smartphones",
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700",
    description: "Explore the latest phones"
  }
];

function formatProduct(product, source = "api") {
  const isLocalShoe = source === "local";

  const originalPrice = Number(product.price || 0);

  return {
    ...product,

    id: product.id ?? product._id,

    // Keep source identity to avoid collisions.
    productKey: `${source}-${product.id ?? product._id}`,

    name: product.name || product.title || "Product",

    title: product.title || product.name || "Product",

    description: product.description || "",

    image:
      product.image ||
      product.thumbnail ||
      FALLBACK_IMAGE,

    thumbnail:
      product.thumbnail ||
      product.image ||
      FALLBACK_IMAGE,

    // Demo exchange conversion for DummyJSON data only.
    price: isLocalShoe
      ? originalPrice
      : Math.round(originalPrice * 85),

    brand: product.brand || "NovaMart",

    category: product.category || "uncategorized",

    rating: Number(product.rating || 0),

    source
  };
}

function Shop() {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const { addToCart } = useCart();

  const [products, setProducts] = useState([]);

  const [search, setSearch] = useState(
    searchParams.get("search") || ""
  );

  const [selectedCategory, setSelectedCategory] =
    useState("all");

  const [sort, setSort] = useState("default");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [cartMessage, setCartMessage] = useState("");

  // Keep search synchronized with URL.
  useEffect(() => {
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  // Fetch API products.
  const fetchProducts = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "https://dummyjson.com/products?limit=100",
        { signal }
      );

      if (!response.ok) {
        throw new Error("Unable to load products.");
      }

      const data = await response.json();

      const apiProducts = Array.isArray(data.products)
        ? data.products.map((product) =>
            formatProduct(product, "api")
          )
        : [];

      setProducts(apiProducts);

    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Shop products error:", err);

        setError(
          "Products could not be loaded. Please try again."
        );
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchProducts(controller.signal);

    return () => controller.abort();
  }, [fetchProducts]);

  // Combine local shoes with API products.
  const allProducts = useMemo(() => {
    const localShoes = Array.isArray(shoes)
      ? shoes.map((product) =>
          formatProduct(product, "local")
        )
      : [];

    return [...localShoes, ...products];
  }, [products]);

  // Dynamic category list.
  const categories = useMemo(() => {
    const values = allProducts
      .map((product) => product.category?.toLowerCase())
      .filter(Boolean);

    return [...new Set(values)].sort();
  }, [allProducts]);

  // Filter and sort.
  const filteredProducts = useMemo(() => {
    let result = [...allProducts];

    const searchValue = search.trim().toLowerCase();

    if (searchValue) {
      result = result.filter((product) =>
        `${product.name} ${product.brand} ${product.category}`
          .toLowerCase()
          .includes(searchValue)
      );
    }

    if (selectedCategory !== "all") {
      result = result.filter(
        (product) =>
          product.category?.toLowerCase() === selectedCategory
      );
    }

    if (sort === "low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sort === "name") {
      result.sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    return result;
  }, [allProducts, search, selectedCategory, sort]);

  // Add to global cart.
  const handleAddToCart = (product) => {
    if (typeof addToCart !== "function") {
      setCartMessage("Your cart is currently unavailable.");
      return;
    }

    addToCart(product, 1, null);

    setCartMessage(`${product.name} added to your cart.`);
  };

  // Navigate to category.
  const handleCategoryClick = (category) => {
    navigate(`/category/${category}`);
  };

  // Clear filters.
  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("all");
    setSort("default");
    setCartMessage("");
  };

  return (
    <>
      <Navbar />

      <main className="nm-shop-page">

        {/* HERO */}
        <section className="nm-shop-hero">
          <div className="container nm-shop-hero-inner">

            <div className="nm-shop-hero-content">

              <span className="nm-shop-eyebrow">
                WELCOME TO NOVAMART
              </span>

              <h1>
                Discover Products.
                <span> Enjoy Better Shopping.</span>
              </h1>

              <p>
                Explore everyday essentials, stylish collections
                and quality products in one convenient destination.
              </p>

              <div className="nm-shop-hero-actions">
                <a href="#nm-shop-categories">
                  Explore Categories
                  <span>→</span>
                </a>

                <a href="#nm-shop-products" className="nm-shop-secondary-link">
                  View All Products
                </a>
              </div>

            </div>

            <div className="nm-shop-hero-art" aria-hidden="true">
              <div className="nm-shop-art-circle">
                <span>🛍️</span>
              </div>
              <div className="nm-shop-art-label">
                Your everyday shopping destination
              </div>
            </div>

          </div>
        </section>

        <div className="container nm-shop-container">

          {/* CATEGORY SECTION */}
          <section
            className="nm-shop-categories"
            id="nm-shop-categories"
          >
            <div className="nm-shop-section-heading">
              <div>
                <span>EXPLORE COLLECTIONS</span>
                <h2>Shop by Category</h2>
                <p>
                  Find exactly what you are looking for.
                </p>
              </div>
            </div>

            <div className="nm-shop-category-grid">
              {categoryCards.map((item) => (
                <button
                  type="button"
                  className="nm-shop-category-card"
                  key={item.category}
                  onClick={() =>
                    handleCategoryClick(item.category)
                  }
                >
                  <div className="nm-shop-category-image">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                    />
                  </div>

                  <div className="nm-shop-category-info">
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <span>Explore Collection →</span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* PRODUCTS SECTION */}
          <section
            className="nm-shop-products"
            id="nm-shop-products"
          >
            <div className="nm-shop-section-heading nm-shop-product-heading">
              <div>
                <span>THE NOVAMART STORE</span>
                <h2>Explore All Products</h2>
                <p>
                  Discover products selected for your everyday needs.
                </p>
              </div>

              <span className="nm-shop-result-count">
                {filteredProducts.length} Products
              </span>
            </div>

            {/* TOOLBAR */}
            <div className="nm-shop-toolbar">

              <div className="nm-shop-search">
                <span aria-hidden="true">⌕</span>

                <input
                  type="search"
                  placeholder="Search products, brands..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCartMessage("");
                  }}
                  aria-label="Search products"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value)
                }
                aria-label="Filter by category"
              >
                <option value="all">All Categories</option>

                {categories.map((category) => (
                  <option value={category} key={category}>
                    {category.replace(/-/g, " ")}
                  </option>
                ))}
              </select>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort products"
              >
                <option value="default">Sort: Default</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>

            </div>

            {cartMessage && (
              <p className="nm-shop-cart-message" role="status">
                ✓ {cartMessage}
              </p>
            )}

            {/* LOADING */}
            {loading && (
              <div className="nm-shop-loading">
                <div className="nm-shop-spinner" />
                <p>Loading NovaMart products...</p>
              </div>
            )}

            {/* ERROR */}
            {!loading && error && (
              <div className="nm-shop-error">
                <h3>Unable to load products</h3>
                <p>{error}</p>

                <button
                  type="button"
                  onClick={() => {
                    const controller = new AbortController();
                    fetchProducts(controller.signal);
                  }}
                >
                  Try Again
                </button>
              </div>
            )}

            {/* PRODUCT GRID */}
            {!loading && !error && (
              <div className="nm-shop-product-grid">
                {filteredProducts.map((product) => (
                  <div
                    className="nm-shop-product-item"
                    key={product.productKey}
                  >
                    <ProductCard
                      product={product}
                      onAddToCart={handleAddToCart}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* EMPTY STATE */}
            {!loading &&
              !error &&
              filteredProducts.length === 0 && (
                <div className="nm-shop-empty">
                  <span>⌕</span>
                  <h3>No Products Found</h3>
                  <p>
                    Try another search or choose a different category.
                  </p>

                  <button
                    type="button"
                    onClick={clearFilters}
                  >
                    Clear Filters
                  </button>
                </div>
              )}

          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Shop;
