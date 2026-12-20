import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="footer-wordmark">OFFSCRIPT.</span>
          <span className="footer-tagline">Wear your own rules.</span>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          <Link to="/">Shop</Link>
          <Link to="/coupons">Coupons</Link>
          <Link to="/bag">Bag</Link>
        </nav>
        <p className="footer-credit">Made with ❤️ by Arsia Hullur</p>
      </div>
    </footer>
  );
}
