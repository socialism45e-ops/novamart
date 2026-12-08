
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import { useCart } from "../context/CartContext.jsx";
import { getProducts } from "../api.js";



const getProductId = (product) => {
  const id = product?._id ?? product?.id;

  if (id && typeof id === "object") {
    return String(id.$oid ?? id.toString?.() ?? "");
  }

  return id == null ? "" : String(id);
};

const getProductImage = (product) =>
  product?.image ||
  product?.image_url ||
  product?.thumbnail ||
  "";

const normalizeProduct = (product) => ({
  ...product,
  id: getProductId(product),
  name: product?.name || product?.title || "Product",
  price: Number(product?.price ?? 0),
  image: getProductImage(product),
  category:
    typeof product?.category === "object"
      ? product.category?.name || product.category?.title || "General"
      : product?.category || product?.categoryName || "General",
  description: product?.description || ""
});

const getProductList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.products)) return response.products;
  if (Array.isArray(response?.results)) return response.results;

  throw new Error(
    response?.error ||
    response?.detail ||
    "Invalid product response from server."
  );
};

function ProductDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(
    location.state?.product
      ? normalizeProduct(location.state.product)
      : null
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState("");
  const [addedMessage, setAddedMessage] = useState("");

  // Load the product from the API when needed.
  useEffect(() => {
    let active = true;

    const loadProduct = async () => {
      const passedProduct = location.state?.product;

      if (
        passedProduct &&
        (
          getProductId(passedProduct) === String(id) ||
          String(passedProduct.id) === String(id) ||
          String(passedProduct._id) === String(id)
        )
      ) {
        if (active) {
          setProduct(normalizeProduct(passedProduct));
          setLoading(false);
          setError("");
        }
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await getProducts();
        const products = getProductList(response);

        const found = products.find(
          (item) => getProductId(item) === String(id)
        );

        if (!active) return;

        if (!found) {
          setProduct(null);
          setError("This product is not available in our catalogue.");
        } else {
          setProduct(normalizeProduct(found));
        }
      } catch (err) {
        if (!active) return;

        console.error("Product details loading error:", err);
        setProduct(null);
        setError(
          err.message || "Unable to load product details. Please try again."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProduct();

    return () => {
      active = false;
    };
  }, [id, location.state]);

  // Reset quantity and selected image when product changes.
  useEffect(() => {
    if (!product) return;

    setQuantity(1);
    setSelectedImage(getProductImage(product));
    setAddedMessage("");
  }, [product]);

  const images = useMemo(() => {
    if (!product) return [];

    const possibleImages = [
      product.image,
      product.image_url,
      product.thumbnail,
      ...(Array.isArray(product.images) ? product.images : [])
    ];

    return [...new Set(possibleImages.filter(
      (image) => typeof image === "string" && image.trim()
    ))];
  }, [product]);

  const stock = Number(
    product?.stock ??
    product?.quantity ??
    product?.inventory ??
    0
  );

  const hasStockInformation =
    product?.stock != null ||
    product?.quantity != null ||
    product?.inventory != null;

  const isOutOfStock = hasStockInformation && stock <= 0;

  const formatPrice = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;

  const originalPrice = Number(
    product?.originalPrice ??
    product?.original_price ??
    0
  );

  const hasDiscount = originalPrice > Number(product?.price || 0);

  const discount = hasDiscount
    ? Math.round(
        ((originalPrice - Number(product.price)) / originalPrice) * 100
      )
    : 0;

  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;

    if (typeof addToCart !== "function") {
      setError("Cart service is currently unavailable.");
      return;
    }

    try {
      // Use the existing CartContext action.
      // Add once for each selected unit.
      for (let index = 0; index < quantity; index += 1) {
        addToCart(product);
      }

      setAddedMessage(
        `${quantity} ${quantity === 1 ? "item" : "items"} added to your cart.`
      );
    } catch (err) {
      console.error("Add to cart error:", err);
      setError("Unable to add this product to your cart.");
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="pd-state-page">
          <div className="pd-loader" />
          <h3>Loading product details</h3>
          <p>Please wait while we prepare your product.</p>
        </main>
        <Footer />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Navbar />
        <main className="pd-state-page">
          <div className="pd-state-icon">⌕</div>
          <span className="pd-eyebrow">NOVAMART COLLECTION</span>
          <h2>Product Not Found</h2>
          <p>
            {error || "We couldn't find this product in our catalogue."}
          </p>
          <Link to="/shop" className="pd-primary-button">
            Explore Products
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const productName = product.name;
  const productImage =
    selectedImage ||
    product.image ||
    "https://placehold.co/700x700?text=NovaMart";

  return (
    <>
      <Navbar />

      <main className="pd-page">
        <div className="container pd-container">

          {/* Breadcrumb */}
          <nav className="pd-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/shop">Shop</Link>
            <span>/</span>
            <span>{product.category}</span>
          </nav>

          {/* Product overview */}
          <section className="pd-product-layout">

            {/* Gallery */}
            <div className="pd-gallery">
              <div className="pd-main-image">
                {hasDiscount && (
                  <span className="pd-discount-badge">
                    {discount}% OFF
                  </span>
                )}

                <img
                  src={productImage}
                  alt={productName}
                  onError={(event) => {
                    event.currentTarget.src =
                      "https://placehold.co/700x700?text=Image+Unavailable";
                  }}
                />
              </div>

              {images.length > 1 && (
                <div className="pd-thumbnails">
                  {images.map((image, index) => (
                    <button
                      type="button"
                      key={`${image}-${index}`}
                      className={
                        selectedImage === image
                          ? "pd-thumbnail active"
                          : "pd-thumbnail"
                      }
                      onClick={() => setSelectedImage(image)}
                      aria-label={`View product image ${index + 1}`}
                    >
                      <img src={image} alt={`${productName} ${index + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product information */}
            <div className="pd-information">
              <span className="pd-category-label">
                {product.category}
              </span>

              <span className="pd-brand">
                {product.brand || "NOVAMART EXCLUSIVE"}
              </span>

              <h1>{productName}</h1>

              {product.rating != null && (
                <div className="pd-rating">
                  <span>★</span>
                  <strong>{Number(product.rating).toFixed(1)}</strong>
                  <small>Customer rating</small>
                </div>
              )}

              <div className="pd-price-area">
                <strong className="pd-price">
                  {formatPrice(product.price)}
                </strong>

                {hasDiscount && (
                  <>
                    <del>{formatPrice(originalPrice)}</del>
                    <span className="pd-saving">
                      Save {discount}%
                    </span>
                  </>
                )}
              </div>

              <div className="pd-divider" />

              <p className="pd-description">
                {product.description ||
                  "Discover quality, comfort and convenience with this product from the NovaMart collection."}
              </p>

              <div className="pd-stock">
                <span className={isOutOfStock ? "pd-stock-dot out" : "pd-stock-dot"} />
                {isOutOfStock
                  ? "Currently out of stock"
                  : hasStockInformation
                    ? `${stock} units available`
                    : "Available in our collection"}
              </div>

              <div className="pd-quantity-area">
                <label htmlFor="pd-quantity">Quantity</label>

                <div className="pd-quantity-control">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((value) => Math.max(1, value - 1))
                    }
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>

                  <span id="pd-quantity">{quantity}</span>

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((value) =>
                        hasStockInformation
                          ? Math.min(Math.max(1, stock), value + 1)
                          : value + 1
                      )
                    }
                    disabled={hasStockInformation && quantity >= stock}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              {error && (
                <div className="pd-error" role="alert">
                  {error}
                </div>
              )}

              {addedMessage && (
                <div className="pd-success" role="status">
                  ✓ {addedMessage}
                </div>
              )}

              <div className="pd-actions">
                <button
                  type="button"
                  className="pd-add-button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                >
                  {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                  <span>→</span>
                </button>

                <Link to="/cart" className="pd-buy-button">
                  View Cart
                </Link>
              </div>

              <div className="pd-benefits">
                <div>
                  <span>↗</span>
                  <p><strong>Easy Shopping</strong><small>Simple ordering experience</small></p>
                </div>
                <div>
                  <span>◇</span>
                  <p><strong>Secure Checkout</strong><small>Shop with confidence</small></p>
                </div>
                <div>
                  <span>♡</span>
                  <p><strong>Customer Support</strong><small>We're here to help</small></p>
                </div>
              </div>
            </div>
          </section>

          {/* Description section */}
          <section className="pd-description-panel">
            <span className="pd-eyebrow">PRODUCT INFORMATION</span>
            <h2>About this product</h2>
            <p>
              {product.description ||
                "Explore this product from the NovaMart collection."}
            </p>

            <div className="pd-detail-row">
              <span>Category</span>
              <strong>{product.category}</strong>
            </div>

            {product.brand && (
              <div className="pd-detail-row">
                <span>Brand</span>
                <strong>{product.brand}</strong>
              </div>
            )}

            <div className="pd-detail-row">
              <span>Product ID</span>
              <strong>{product.id}</strong>
            </div>
          </section>

        </div>
      </main>

      <Footer />
    </>
  );
}

export default ProductDetails;
