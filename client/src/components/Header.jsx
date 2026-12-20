import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { BagIcon, MenuIcon, CloseIcon } from './Icons.jsx';

const navLinks = [
  { to: '/', label: 'Shop', end: true },
  { to: '/coupons', label: 'Coupons' },
  { to: '/bag', label: 'Bag' },
];

export default function Header() {
  const { cartCount } = useShop();
  const { user, logout, isFirebaseConfigured } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch {
      // ignore
    }
  };

  return (
    <header className="site-header">
      <div className="announcement">
        <div className="announcement-inner">
          <span>Free delivery over ₹999</span>
          <span className="announcement-center">Wear your own rules.</span>
          <span className="announcement-right">Edit 01 / 2026</span>
        </div>
      </div>

      <div className="header-main">
        <div className="header-inner">
          <button
            type="button"
            className="icon-button menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>

          <Link to="/" className="wordmark" aria-label="OFFSCRIPT home">
            OFFSCRIPT<span className="wordmark-dot">.</span>
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <span className="header-note">Unisex / All sizes</span>
            {isFirebaseConfigured ? (
              user ? (
                <div className="auth-nav">
                  <span className="auth-user" title={user.email || ''}>{user.displayName || 'Account'}</span>
                  <button type="button" className="text-button auth-action" onClick={handleLogout}>Logout</button>
                </div>
              ) : (
                <Link to="/login" className="text-button auth-action">Sign in</Link>
              )
            ) : null}
            <Link to="/bag" className="bag-link" aria-label={`Shopping bag, ${cartCount} items`}>
              <BagIcon />
              <span className="bag-label">Bag</span>
              <span className="bag-count" aria-hidden="true">{cartCount}</span>
            </Link>
          </div>
        </div>

        <nav
          id="mobile-navigation"
          className={`mobile-nav${menuOpen ? ' is-open' : ''}`}
          aria-label="Mobile navigation"
          hidden={!menuOpen}
        >
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `mobile-nav-link${isActive ? ' is-active' : ''}`}
            >
              {link.label}
              <span aria-hidden="true">→</span>
            </NavLink>
          ))}
          {isFirebaseConfigured && (
            user ? (
              <button type="button" className="mobile-nav-link mobile-nav-button" onClick={handleLogout}>
                Logout ({user.displayName || user.email || 'Account'})
                <span aria-hidden="true">→</span>
              </button>
            ) : (
              <NavLink to="/login" className={({ isActive }) => `mobile-nav-link${isActive ? ' is-active' : ''}`}>
                Sign in
                <span aria-hidden="true">→</span>
              </NavLink>
            )
          )}
        </nav>
      </div>
    </header>
  );
}
