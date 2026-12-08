import React from "react";
import { Link } from "react-router-dom";

const getProductId = (product) => {
  const id = product?._id ?? product?.id;

  if (id === undefined || id === null) return "";

  if (typeof id === "object") {
    return String(id.$oid ?? id.toString?.() ?? "");
  }

  return String(id);
};

const getProductImage = (product) => {
  const images = Array.isArray(product?.images)
    ? product.images
    : [];

  return (
    product?.image ||
    product?.image_url ||
    product?.thumbnail ||
    images[0] ||
    "https://placehold.co/600x600?text=NovaMart+Product"
  );
};

const getProductCategory = (product) => {
  const category =
    product?.categoryName ??
    product?.category_name ??
    product?.category;

  if (typeof category === "object" && category !== null) {
    return category.name || category.title || "General";
  }

  return category || "General";
};

function ProductCard({ product, onAddToCart }) {
  if (!product) return null;

  const productId = getProductId(product);

  const productName =
    product.name || product.title || "Unnamed Product";

  const productImage = getProductImage(product);
  const category = getProductCategory(product);

  const description =
    product.description || "Discover this product at NovaMart.";

  const price = Number(product.price ?? 0);

  const discount = Math.min(
    100,
    Math.max(
      0,
      Number(product.discountPercentage ?? product.discount ?? 0)
    )
  );

  const originalPrice = Number(
    product.originalPrice ??
      product.original_price ??
      (discount > 0 && price > 0
        ? price / (1 - discount / 100)
        : price)
  );

  // Only mark a product unavailable when stock is explicitly zero or less.
  // Missing stock data should not automatically disable the Add to Cart button.
  const rawStock = product.stock ?? product.quantity;
  const hasStock =
    rawStock === undefined ||
    rawStock === null ||
    Number(rawStock) > 0;

  const showOriginalPrice =
    discount > 0 &&
    Number.isFinite(originalPrice) &&
    originalPrice > price;

  const handleAddToCart = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!productId) {
      console.error("Product ID is missing.");
      return;
    }

    if (!hasStock) {
      window.alert("This product is currently out of stock.");
      return;
    }

    if (typeof onAddToCart !== "function") {
      console.error("Add to cart function is unavailable.");
      return;
    }

    onAddToCart({
      ...product,
      id: productId,
      name: productName,
      price,
      image: productImage,
      category,
    });
  };

  const content = (
    <>
      <div className="product-image-wrapper">
        <img
          src={productImage}
          alt={productName}
          className="product-card-image"
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src =
              "https://placehold.co/600x600?text=Image+Unavailable";
          }}
        />

        {discount > 0 && (
          <span className="product-discount-badge">
            {discount}% OFF
          </span>
        )}

        {!hasStock && (
          <span className="product-stock-badge">
            Out of Stock
          </span>
        )}

        {hasStock && (
          <span className="quick-view-label">
            View Details
          </span>
        )}
      </div>

      <div className="product-card-body">
        <small className="product-category">{category}</small>

        <h5 className="product-name">{productName}</h5>

        <p className="product-description">{description}</p>

        <div className="product-price">
          <span>₹{price.toLocaleString("en-IN")}</span>

          {showOriginalPrice && (
            <del className="text-muted ms-2">
              ₹{originalPrice.toLocaleString("en-IN")}
            </del>
          )}
        </div>

        {hasStock && (
          <span className="view-product">View Product →</span>
        )}
      </div>
    </>
  );

  return (
    <div className="product-card h-100">
      {productId ? (
        <Link
          to={`/product/${encodeURIComponent(productId)}`}
          state={{ product }}
          className="product-card-link"
          aria-label={`View ${productName}`}
        >
          {content}
        </Link>
      ) : (
        content
      )}

      <div className="product-card-actions">
        <button
          type="button"
          className="add-to-cart-btn"
          onClick={handleAddToCart}
          disabled={!hasStock || !productId || typeof onAddToCart !== "function"}
        >
          {hasStock ? "🛒 Add to Cart" : "Out of Stock"}
        </button>
      </div>
    </div>
  );
}

export default ProductCard;