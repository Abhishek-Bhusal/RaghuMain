import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useSelector } from 'react-redux';
import '../styles/navbar.css';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isAdmin = user?.role === 'admin';

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">
          <img src="/WelthoFharmaLogo.png" alt="WelthoFharma" style={{ height: '36px', width: '36px', borderRadius: '12px', objectFit: 'cover', filter: 'drop-shadow(0 2px 16px rgba(20, 184, 166, 0.35))' }} />
          WelthoFharma
        </Link>
      </div>
      <ul className="navbar-links">
        {isAdmin ? (
          <>
            <li><Link to="/admin">Dashboard</Link></li>
            <li><Link to="/admin/add-product">Add Product</Link></li>
            <li><Link to="/admin/products">Manage Products</Link></li>
            <li><Link to="/admin/orders">Manage Orders</Link></li>
            <li><Link to="/admin/users">Manage Users</Link></li>
            <li><Link to="/profile">Hi, {user.name}</Link></li>
            <li><button onClick={handleLogout} className="btn-logout">Logout</button></li>
          </>
        ) : user ? (
          <>
            <li><Link to="/shop">Shop</Link></li>
            <li><Link to="/cart">Cart ({cartItems.length})</Link></li>
            <li><Link to="/profile">Hi, {user.name}</Link></li>
            <li><button onClick={handleLogout} className="btn-logout">Logout</button></li>
          </>
        ) : (
          <>
            <li><Link to="/shop">Shop</Link></li>
            <li><Link to="/cart">Cart ({cartItems.length})</Link></li>
            <li><Link to="/login">Login</Link></li>
          </>
        )}
      </ul>
    </nav>
  );
};

export default Navbar;
