import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../redux/cartSlice';
import { removeFromWishlist } from '../redux/wishlistSlice';
import { AuthContext } from '../context/AuthContext';
import '../styles/product.css';

const Wishlist = () => {
  const wishlistItems = useSelector((state) => state.wishlist.wishlistItems);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const handleQuickAdd = async (item) => {
    dispatch(addToCart({ ...item, qty: 1 }));

    if (!user?.token) {
      navigate('/login');
      return;
    }

    try {
      await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ productId: item.productId, qty: 1 }),
      });
    } catch (error) {
      console.error('Could not add wishlist item to cart:', error);
    }
  };

  return (
    <div className="page-shell">
      <div className="page-head">
        <span className="eyebrow">Wishlist</span>
        <h2>Your saved picks</h2>
        <p>Keep the products you love close. Add them to cart whenever you are ready.</p>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="surface-card empty-state">
          <div className="empty-illustration" />
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart on any product to save it here for later.</p>
          <Link to="/shop" className="btn secondary" style={{ width: 'fit-content' }}>
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
          {wishlistItems.map((item) => (
            <article key={item.productId} className="surface-card reveal-on-scroll" style={{ overflow: 'hidden' }}>
              <Link to={`/product/${item.productId}`} style={{ display: 'grid', gap: '0' }}>
                <img src={item.imageUrl} alt={item.name} loading="lazy" style={{ aspectRatio: '1 / 1', objectFit: 'cover' }} />
                <div style={{ padding: '16px', display: 'grid', gap: '10px' }}>
                  <h3 style={{ fontSize: '1rem' }}>{item.name}</h3>
                  <div className="product-meta">
                    <div className="price">₹{Number(item.price).toFixed(2)}</div>
                    <span className="badge gold">Saved</span>
                  </div>
                </div>
              </Link>
              <div style={{ padding: '0 16px 16px', display: 'grid', gap: '10px' }}>
                <button className="btn" onClick={() => handleQuickAdd(item)}>
                  Add to Cart
                </button>
                <button className="btn secondary" onClick={() => dispatch(removeFromWishlist(item.productId))}>
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
