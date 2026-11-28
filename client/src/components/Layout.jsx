
import React, { useState } from 'react';

import {
  Link,
  NavLink,
  useNavigate,
  useLocation
} from 'react-router-dom';

import {
  Search,
  ShoppingCart,
  UserRound,
  Menu,
  X,
  Package,
  LogOut,
  LayoutDashboard,
  Heart,
  Headphones,
  Send
} from 'lucide-react';

import Chatbot from './Chatbot';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../api/client';
import { toast } from 'sonner';

export default function Layout({ children }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const [supportForm, setSupportForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const location = useLocation();
  const navigate = useNavigate();

  const { count } = useCart();
  const { user, isAdmin, logout } = useAuth();

  // Smoothly scroll to the top.
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });
  };

  // Header search.
  const submitSearch = (e) => {
    e.preventDefault();

    navigate(`/products?keyword=${encodeURIComponent(query.trim())}`);
    setOpen(false);
    scrollToTop();
  };

  // Open customer support form.
  const openSupport = () => {
    setSupportForm({
      name: user?.name || '',
      email: user?.email || '',
      subject: '',
      message: ''
    });

    setSupportOpen(true);
  };

  // Close support form.
  const closeSupport = () => {
    if (sending) return;
    setSupportOpen(false);
  };

  // Submit support request.
  const submitSupport = async (e) => {
    e.preventDefault();

    if (
      !supportForm.name.trim() ||
      !supportForm.email.trim() ||
      !supportForm.subject.trim() ||
      !supportForm.message.trim()
    ) {
      toast.error('Please complete all fields.');
      return;
    }

    try {
      setSending(true);

      await api.post('/api/support/contact', {
        name: supportForm.name.trim(),
        email: supportForm.email.trim(),
        subject: supportForm.subject.trim(),
        message: supportForm.message.trim()
      });

      toast.success('Your support request has been sent successfully!');

      setSupportOpen(false);

      setSupportForm({
        name: '',
        email: '',
        subject: '',
        message: ''
      });

    } catch (error) {
      toast.error(
        errorMessage(error) ||
        'Unable to send your message. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  // Common footer navigation handler.
  const handleFooterNavigation = () => {
    setOpen(false);
    scrollToTop();
  };

  return (
    <>
      {/* ================= TOP STRIP ================= */}

      <div className="top-strip">
        Big savings. Better everyday living.
        <span>Free delivery on orders over ₹999</span>
      </div>

      {/* ================= HEADER ================= */}

      <header className="site-header">

        <div className="header-main wrap">

          {/* Mobile Menu */}
          <button
            type="button"
            className="icon-btn mobile-menu"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X /> : <Menu />}
          </button>

          {/* Brand */}
          <Link
            to="/"
            className="brand"
            onClick={handleFooterNavigation}
          >
            <span className="brand-mark">S</span>

            <span>
              shop<span>sphere</span>
              <small>SMART SHOPPING</small>
            </span>
          </Link>

          {/* Search */}
          <form
            className="searchbar"
            onSubmit={submitSearch}
          >
            <Search size={19} />

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for products, brands and more"
              aria-label="Search products"
            />

            <button type="submit">
              Search
            </button>
          </form>

          {/* Header Actions */}
          <div className="header-actions">

            {user ? (
              <div className="account-menu">

                <span className="welcome">
                  Hello, {user.email?.split('@')[0]}
                </span>

                <button
                  type="button"
                  className="action-link"
                  onClick={() => {
                    logout();
                    navigate('/');
                    scrollToTop();
                  }}
                >
                  <LogOut size={17} />
                  <span>Logout</span>
                </button>

              </div>
            ) : (
              <Link
                className="action-link"
                to="/login"
              >
                <UserRound size={20} />
                <span>Login</span>
              </Link>
            )}

            {user && (
              <Link
                className="action-link"
                to="/wishlist"
              >
                <Heart size={19} />
                <span>Wishlist</span>
              </Link>
            )}

            <Link
              className="action-link cart-link"
              to="/cart"
            >
              <ShoppingCart size={21} />
              <span>Cart</span>

              {count > 0 && (
                <b>{count}</b>
              )}
            </Link>

          </div>
        </div>

        {/* ================= NAVIGATION ================= */}

        <nav className={`nav-bar ${open ? 'nav-open' : ''}`}>
          <div className="wrap nav-inner">

            <Link
              className={
                location.pathname === '/products' &&
                !location.search
                  ? 'active'
                  : ''
              }
              to="/products"
              onClick={handleFooterNavigation}
            >
              All products
            </Link>

            <Link
              className={
                location.search.includes('category=Mobiles')
                  ? 'active'
                  : ''
              }
              to="/products?category=Mobiles"
              onClick={handleFooterNavigation}
            >
              Mobiles
            </Link>

            <Link
              className={
                location.search.includes('category=Electronics')
                  ? 'active'
                  : ''
              }
              to="/products?category=Electronics"
              onClick={handleFooterNavigation}
            >
              Electronics
            </Link>

            <Link
              className={
                location.search.includes('category=Fashion')
                  ? 'active'
                  : ''
              }
              to="/products?category=Fashion"
              onClick={handleFooterNavigation}
            >
              Fashion
            </Link>

            <Link
              className={
                location.search.includes('category=Home')
                  ? 'active'
                  : ''
              }
              to="/products?category=Home%20%26%20Kitchen"
              onClick={handleFooterNavigation}
            >
              Home & living
            </Link>

            <NavLink
              to="/orders"
              onClick={handleFooterNavigation}
            >
              <Package size={15} />
              My orders
            </NavLink>

            {user && (
              <NavLink
                to="/wishlist"
                onClick={handleFooterNavigation}
              >
                <Heart size={15} />
                Wishlist
              </NavLink>
            )}

            {isAdmin && (
              <NavLink
                to="/admin"
                onClick={handleFooterNavigation}
              >
                <LayoutDashboard size={15} />
                Admin
              </NavLink>
            )}

          </div>
        </nav>

      </header>

      {/* ================= PAGE CONTENT ================= */}

      <main>
        {children}
      </main>

      {/* ================= AI CHATBOT ================= */}

      <Chatbot />

      {/* ================= FOOTER ================= */}

      <footer className="footer">

        <div className="wrap footer-grid">

          {/* Brand Section */}

          <div className="footer-about">

            <Link
              to="/"
              className="brand footer-brand"
              onClick={handleFooterNavigation}
            >
              <span className="brand-mark">S</span>

              <span>
                shop<span>sphere</span>
              </span>
            </Link>

            <p>
              Thoughtful finds for every day. Discover more,
              spend smarter and enjoy a simpler way to shop.
            </p>

          </div>

          {/* Shop Section */}

          <div className="footer-column">

            <b>Shop</b>

            <Link
              to="/products"
              onClick={handleFooterNavigation}
            >
              All products
            </Link>

            <Link
              to="/cart"
              onClick={handleFooterNavigation}
            >
              Your cart
            </Link>

            <Link
              to="/orders"
              onClick={handleFooterNavigation}
            >
              Track orders
            </Link>

          </div>

          {/* Customer Care */}

          <div className="footer-column">

            <b>Customer care</b>

            <button
              type="button"
              className="footer-link-btn"
              onClick={openSupport}
            >
              Contact support
            </button>

            <Link
              to="/support"
              onClick={handleFooterNavigation}
            >
              Help centre
            </Link>

            <Link
              to="/checkout"
              onClick={handleFooterNavigation}
            >
              Secure checkout
            </Link>

            <Link
              to="/orders"
              onClick={handleFooterNavigation}
            >
              Easy order access
            </Link>

          </div>

          {/* Stay in the Know */}

          <div className="footer-column">

            <b>Stay in the know</b>

            <p>
              New arrivals and good finds, all in one place.
            </p>

            <div className="footer-note">
              Made for everyday shopping <span>♥</span>
            </div>

          </div>

        </div>

        {/* Copyright */}

        <div className="footer-bottom">
          © {new Date().getFullYear()} ShopSphere. All rights reserved.
        </div>

      </footer>

      {/* ================= SUPPORT MODAL ================= */}

      {supportOpen && (

        <div
          className="support-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !sending
            ) {
              closeSupport();
            }
          }}
        >

          <div
            className="support-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="support-title"
          >

            {/* Support Header */}

            <div className="support-header">

              <div>

                <div className="support-icon">
                  <Headphones size={22} />
                </div>

                <h2 id="support-title">
                  Contact support
                </h2>

                <p>
                  We're here to help you with your shopping experience.
                </p>

              </div>

              <button
                type="button"
                className="support-close"
                onClick={closeSupport}
                disabled={sending}
                aria-label="Close support form"
              >
                <X size={21} />
              </button>

            </div>

            {/* Support Form */}

            <form
              className="support-form"
              onSubmit={submitSupport}
            >

              <label>
                Your name

                <input
                  type="text"
                  value={supportForm.name}
                  onChange={(e) =>
                    setSupportForm({
                      ...supportForm,
                      name: e.target.value
                    })
                  }
                  placeholder="Enter your name"
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Email address

                <input
                  type="email"
                  value={supportForm.email}
                  onChange={(e) =>
                    setSupportForm({
                      ...supportForm,
                      email: e.target.value
                    })
                  }
                  placeholder="Enter your email"
                  maxLength={254}
                  required
                />
              </label>

              <label>
                Subject

                <input
                  type="text"
                  value={supportForm.subject}
                  onChange={(e) =>
                    setSupportForm({
                      ...supportForm,
                      subject: e.target.value
                    })
                  }
                  placeholder="What do you need help with?"
                  maxLength={150}
                  required
                />
              </label>

              <label>
                Message

                <textarea
                  value={supportForm.message}
                  onChange={(e) =>
                    setSupportForm({
                      ...supportForm,
                      message: e.target.value
                    })
                  }
                  placeholder="Describe your issue..."
                  rows={4}
                  maxLength={3000}
                  required
                />
              </label>

              <button
                type="submit"
                className="support-submit"
                disabled={sending}
              >
                {sending ? 'Sending...' : 'Send message'}

                {!sending && (
                  <Send size={17} />
                )}
              </button>

            </form>

          </div>

        </div>

      )}

    </>
  );
}
