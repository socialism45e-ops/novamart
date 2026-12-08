import React, { useState } from "react";

function SearchBar({ onSearch }) {
  const [searchTerm, setSearchTerm] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    if (typeof onSearch !== "function") return;

    onSearch(searchTerm.trim());
  };

  const handleClear = () => {
    setSearchTerm("");

    if (typeof onSearch === "function") {
      onSearch("");
    }
  };

  return (
    <form className="novamart-search" onSubmit={handleSubmit} role="search">
      <div className="search-input-wrapper">
        <span className="search-icon" aria-hidden="true">
          🔍
        </span>

        <input
          type="search"
          placeholder="Search for products, brands and more..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          aria-label="Search products"
        />

        {searchTerm && (
          <button
            type="button"
            className="clear-search"
            onClick={handleClear}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}

        <button
          type="submit"
          className="search-button"
          disabled={!searchTerm.trim() || typeof onSearch !== "function"}
        >
          Search
        </button>
      </div>
    </form>
  );
}

export default SearchBar;