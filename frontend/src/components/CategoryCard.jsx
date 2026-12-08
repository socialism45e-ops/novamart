import React from "react";
import { useNavigate } from "react-router-dom";

function CategoryCard({ category }) {
  const navigate = useNavigate();

  if (!category) return null;

  const categoryName =
    typeof category === "string"
      ? category
      : category.name || category.title || "Category";

  const categoryImage =
    typeof category === "object" && category !== null
      ? category.image || category.image_url || ""
      : "";

  const categoryIcon =
    typeof category === "object" && category !== null
      ? category.icon || "🛍️"
      : "🛍️";

  const categoryDescription =
    typeof category === "object" && category !== null
      ? category.description || "Explore our collection"
      : "Explore our collection";

  const handleClick = () => {
    const slug = categoryName.trim().toLowerCase();
    navigate(`/category/${encodeURIComponent(slug)}`);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      className="category-card"
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={`Explore ${categoryName}`}
    >
      <div className="category-image">
        {categoryImage ? (
          <img
            src={categoryImage}
            alt={categoryName}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <span className="category-icon" aria-hidden="true">
            {categoryIcon}
          </span>
        )}
      </div>

      <div className="category-info">
        <h5>{categoryName}</h5>
        <p>{categoryDescription}</p>
      </div>
    </div>
  );
}

export default CategoryCard;