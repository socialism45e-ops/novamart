import React from "react";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-12 col-md-6 col-lg-4">
            <Link to="/" className="footer-logo">
              NovaMart<span>.</span>
            </Link>

            <p className="footer-description">
              Your one-stop online shopping destination.
              Discover quality products at amazing prices.
            </p>

            <div className="footer-social">
              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                Facebook
              </a>

              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                Instagram
              </a>

              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
              >
                YouTube
              </a>
            </div>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <h5>Shopping</h5>
            <ul>
              <li><Link to="/shop">All Products</Link></li>
              <li><Link to="/shop">Categories</Link></li>
              <li><Link to="/shop">New Arrivals</Link></li>
              <li><Link to="/shop">Best Sellers</Link></li>
            </ul>
          </div>

          <div className="col-6 col-md-3 col-lg-3">
            <h5>Customer Support</h5>
            <ul>
              <li><Link to="/profile">Contact Us</Link></li>
              <li><Link to="/profile">FAQs</Link></li>
              <li><Link to="/profile">Shipping Policy</Link></li>
              <li><Link to="/profile">Return Policy</Link></li>
            </ul>
          </div>

          <div className="col-12 col-md-6 col-lg-3">
            <h5>My Account</h5>
            <ul>
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/register">Register</Link></li>
              <li><Link to="/orders">My Orders</Link></li>
              <li><Link to="/wishlist">My Wishlist</Link></li>
            </ul>
          </div>
        </div>

        <hr className="footer-divider" />

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} NovaMart. All rights reserved.
          </p>

          <p>Made with ❤️ for better shopping.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;