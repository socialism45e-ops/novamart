import React from "react";

function Banner({
  title = "Big Shopping Sale",
  subtitle = "Discover amazing products at amazing prices.",
  offer = "UP TO 50% OFF",
  buttonText = "Shop Now",
  image = "",
  onShopNow,
}) {
  const bannerStyle = image
    ? {
        backgroundImage: `linear-gradient(90deg, rgba(15,23,42,.92), rgba(15,23,42,.4)), url("${image}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : undefined;

  return (
    <section className="promo-banner" style={bannerStyle}>
      <div className="promo-banner-content">
        {offer && <span className="promo-offer">{offer}</span>}

        <h2>{title}</h2>
        <p>{subtitle}</p>

        <button
          type="button"
          className="btn btn-warning btn-lg banner-button"
          onClick={onShopNow}
          disabled={typeof onShopNow !== "function"}
        >
          {buttonText} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}

export default Banner;