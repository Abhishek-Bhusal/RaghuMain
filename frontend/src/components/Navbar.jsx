import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useSelector } from 'react-redux';
import '../styles/navbar.css';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [user, navigate]);

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  const renderLinks = () => {
    if (isAdmin) {
      return (
        <>
          <li><Link to="/admin" onClick={handleNavClick}>Dashboard</Link></li>
          <li><Link to="/admin/add-product" onClick={handleNavClick}>Add Product</Link></li>
          <li><Link to="/admin/products" onClick={handleNavClick}>Manage Products</Link></li>
          <li><Link to="/admin/orders" onClick={handleNavClick}>Manage Orders</Link></li>
          <li><Link to="/admin/users" onClick={handleNavClick}>Manage Users</Link></li>
          <li><Link to="/profile" onClick={handleNavClick}>Hi, {user.name}</Link></li>
          <li><button onClick={handleLogout} className="btn-logout">Logout</button></li>
        </>
      );
    }

    if (user) {
      return (
        <>
          <li><Link to="/shop" onClick={handleNavClick}>Shop</Link></li>
          <li><Link to="/cart" onClick={handleNavClick}>Cart ({cartItems.length})</Link></li>
          <li><Link to="/profile" onClick={handleNavClick}>Hi, {user.name}</Link></li>
          <li><button onClick={handleLogout} className="btn-logout">Logout</button></li>
        </>
      );
    }

    return (
      <>
        <li><Link to="/shop" onClick={handleNavClick}>Shop</Link></li>
        <li><Link to="/cart" onClick={handleNavClick}>Cart ({cartItems.length})</Link></li>
        <li><Link to="/login" onClick={handleNavClick}>Login</Link></li>
      </>
    );
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">
          <img src="/WelthoFharmaLogo.png" alt="WelthoPharma" style={{ height: '36px', width: '36px', borderRadius: '12px', objectFit: 'cover', filter: 'drop-shadow(0 2px 16px rgba(20, 184, 166, 0.35))' }} />
          WelthoPharma
        </Link>
      </div>
      <button
        type="button"
        className="navbar-toggle"
        aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={mobileMenuOpen}
        onClick={() => setMobileMenuOpen((prev) => !prev)}
      >
        <span />
        <span />
        <span />
      </button>
      <ul className={`navbar-links ${mobileMenuOpen ? 'open' : ''}`}>
        {renderLinks()}
      </ul>
    </nav>
  );
};

export default Navbar;
