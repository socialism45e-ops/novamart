
import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  RefreshCw,
  Package,
  X,
  Edit2,
} from "lucide-react";
import "./Products.css";

// ======================================================
// API CONFIGURATION
// ======================================================

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const PRODUCT_URL = `${API_URL}/products/`;

const emptyForm = {
  name: "",
  category: "Shirts",
  price: "",
  stock: "",
  description: "",
  image: "",
};

// ======================================================
// HELPERS
// ======================================================

function getProductId(product) {
  const id = product?._id ?? product?.id;

  if (id === undefined || id === null) return "";

  if (typeof id === "object") {
    return String(id.$oid ?? id.toString?.() ?? "");
  }

  return String(id);
}

function getCategoryName(category) {
  if (typeof category === "object" && category !== null) {
    return category.name || category.title || "General";
  }

  return category || "General";
}

function getImage(product) {
  return (
    product?.image ||
    product?.image_url ||
    product?.thumbnail ||
    product?.images?.[0] ||
    "https://placehold.co/60x60?text=Item"
  );
}

async function parseResponse(response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

function getErrorMessage(data, fallback) {
  if (data?.detail) return data.detail;
  if (data?.error) return data.error;

  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(", ")
          : String(value);

        return `${key}: ${message}`;
      })
      .join(" | ") || fallback;
  }

  return fallback;
}

// ======================================================
// CSRF TOKEN
// ======================================================

async function getCsrfToken() {
  const response = await fetch(`${API_URL}/auth/csrf/`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(
      getErrorMessage(data, "Could not get security token.")
    );
  }

  const token =
    data?.csrfToken ||
    data?.csrf_token;

  if (!token) {
    throw new Error(
      "CSRF token was not returned. Check your Django /auth/csrf/ endpoint."
    );
  }

  return token;
}

// ======================================================
// PRODUCTS COMPONENT
// ======================================================

function Products() {
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);

  // ====================================================
  // LOAD PRODUCTS FROM MONGODB THROUGH DJANGO
  // ====================================================

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(PRODUCT_URL, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Could not load products.")
        );
      }

      const productList = Array.isArray(data)
        ? data
        : Array.isArray(data?.products)
        ? data.products
        : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.data)
        ? data.data
        : null;

      if (!productList) {
        throw new Error(
          "Invalid products API response. Expected a product list."
        );
      }

      setProducts(productList);
    } catch (err) {
      setError(err.message || "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // ====================================================
  // FORM HANDLING
  // ====================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  // ====================================================
  // OPEN ADD FORM
  // ====================================================

  const openAddForm = () => {
    setError("");
    setMessage("");
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  };

  // ====================================================
  // OPEN EDIT FORM
  // ====================================================

  const handleEdit = (product) => {
    const id = getProductId(product);

    if (!id) {
      setError("Product ID is missing. Cannot edit this product.");
      return;
    }

    setError("");
    setMessage("");

    setEditingId(id);

    setForm({
      name: product.name || product.title || "",
      category: getCategoryName(product.category),
      price: String(product.price ?? ""),
      stock: String(product.stock ?? product.quantity ?? ""),
      description: product.description || "",
      image:
        product.image ||
        product.image_url ||
        product.thumbnail ||
        "",
    });

    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ====================================================
  // ADD OR UPDATE PRODUCT
  // ====================================================

  const handleSaveProduct = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    const name = form.name.trim();
    const price = Number(form.price);
    const stock = Number(form.stock);

    if (!name) {
      setError("Please enter a product name.");
      return;
    }

    if (form.price === "" || !Number.isFinite(price) || price < 0) {
      setError("Please enter a valid product price.");
      return;
    }

    if (
      form.stock === "" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setError("Stock must be a valid non-negative whole number.");
      return;
    }

    if (form.image.trim()) {
      try {
        const imageUrl = new URL(form.image.trim());

        if (!["http:", "https:"].includes(imageUrl.protocol)) {
          throw new Error();
        }
      } catch {
        setError("Please enter a valid image URL.");
        return;
      }
    }

    const productData = {
      name,
      category: form.category,
      price,
      stock,
      description: form.description.trim(),
      image: form.image.trim(),
    };

    try {
      setSaving(true);

      const csrfToken = await getCsrfToken();

      const isEditing = Boolean(editingId);

      const url = isEditing
        ? `${PRODUCT_URL}${encodeURIComponent(editingId)}/`
        : PRODUCT_URL;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRFToken": csrfToken,
        },
        body: JSON.stringify(productData),
      });

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data,
            isEditing
              ? "Could not update product."
              : "Could not add product."
          )
        );
      }

      setMessage(
        isEditing
          ? "Product updated successfully."
          : "Product added successfully."
      );

      resetForm();

      await loadProducts();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  // ====================================================
  // DELETE PRODUCT
  // ====================================================

  const handleDelete = async (product) => {
    const id = getProductId(product);

    if (!id) {
      setError("Product ID is missing. Cannot delete this product.");
      return;
    }

    const productName =
      product.name || product.title || "this product";

    if (!window.confirm(`Are you sure you want to delete "${productName}"?`)) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const csrfToken = await getCsrfToken();

      const response = await fetch(
        `${PRODUCT_URL}${encodeURIComponent(id)}/`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRFToken": csrfToken,
          },
        }
      );

      const data = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Could not delete product.")
        );
      }

      setMessage("Product deleted successfully.");

      if (editingId === id) {
        resetForm();
      }

      await loadProducts();
    } catch (err) {
      setError(err.message || "Could not delete product.");
    }
  };

  // ====================================================
  // SEARCH PRODUCTS
  // ====================================================

  const filteredProducts = products.filter((product) => {
    const name = product.name || product.title || "";
    const category = getCategoryName(product.category);

    const searchText = `${name} ${category}`.toLowerCase();

    return searchText.includes(search.trim().toLowerCase());
  });

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="products-page">

      {/* PAGE HEADING */}

      <div className="products-heading">
        <div>
          <h2>All Products</h2>
          <p>Manage the products in your NovaMart store.</p>
        </div>

        <button
          type="button"
          className="products-add-button"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Product
        </button>
      </div>

      {/* SEARCH AND REFRESH */}

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={18} />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by product or category..."
          />
        </div>

        <button
          type="button"
          className="products-refresh"
          onClick={loadProducts}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* ALERT MESSAGES */}

      {error && (
        <div className="products-alert error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="products-alert success" role="status">
          {message}
        </div>
      )}

      {/* ADD / EDIT FORM */}

      {showForm && (
        <div className="products-form-card">

          <div className="products-form-heading">
            <h3>
              {editingId ? "Edit Product" : "Add New Product"}
            </h3>

            <button
              type="button"
              className="products-close"
              onClick={resetForm}
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSaveProduct}>
            <div className="products-form-grid">

              <label>
                Product Name *

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={150}
                  placeholder="Example: Men's Casual Shirt"
                />
              </label>

              <label>
                Category *

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                >
                  <option>Shirts</option>
                  <option>Pants</option>
                  <option>Shoes</option>
                  <option>Electronics</option>
                  <option>Sandals</option>
                  <option>Groceries</option>
                  <option>Accessories</option>
                  <option>Bags</option>
                  <option>Beauty</option>
                  <option>Sports</option>
                  <option>Home & Kitchen</option>
                  <option>Women's Fashion</option>
                </select>
              </label>

              <label>
                Price (₹) *

                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={handleChange}
                  required
                  placeholder="999"
                />
              </label>

              <label>
                Stock Quantity *

                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={handleChange}
                  required
                  placeholder="25"
                />
              </label>

              <label className="full-width">
                Product Image URL

                <input
                  name="image"
                  type="url"
                  value={form.image}
                  onChange={handleChange}
                  placeholder="https://example.com/product.jpg"
                />
              </label>

              <label className="full-width">
                Description

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Describe your product..."
                />
              </label>

            </div>

            {/* FORM BUTTONS */}

            <div className="products-form-actions">

              <button
                type="button"
                className="products-cancel-button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="products-add-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Product"
                  : "Save Product"}
              </button>

            </div>
          </form>
        </div>
      )}

      {/* PRODUCT INVENTORY */}

      <div className="products-table-card">

        <div className="products-table-title">
          <div>
            <h3>Product Inventory</h3>
            <p>
              {filteredProducts.length} products found
            </p>
          </div>

          <Package size={24} />
        </div>

        {loading ? (
          <div className="products-empty">
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="products-empty">
            <Package size={42} />
            <h3>No products found</h3>
            <p>Add a product or change your search.</p>
          </div>
        ) : (
          <div className="products-table-scroll">

            <table className="products-table">

              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product, index) => {
                  const id = getProductId(product);

                  return (
                    <tr key={id || `product-${index}`}>

                      <td>
                        <div className="products-name-cell">

                          <img
                            src={getImage(product)}
                            alt={product.name || product.title || "Product"}
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src =
                                "https://placehold.co/60x60?text=Item";
                            }}
                          />

                          <strong>
                            {product.name ||
                              product.title ||
                              "Unnamed Product"}
                          </strong>

                        </div>
                      </td>

                      <td>
                        {getCategoryName(product.category)}
                      </td>

                      <td>
                        ₹{Number(product.price ?? 0).toLocaleString("en-IN")}
                      </td>

                      <td>
                        {product.stock ?? product.quantity ?? 0}
                      </td>

                      <td>
                        <div className="products-row-actions">

                          <button
                            type="button"
                            className="products-edit-button"
                            onClick={() => handleEdit(product)}
                            title="Edit product"
                            disabled={!id}
                          >
                            <Edit2 size={17} />
                          </button>

                          <button
                            type="button"
                            className="products-delete-button"
                            onClick={() => handleDelete(product)}
                            title="Delete product"
                            disabled={!id}
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Products;
