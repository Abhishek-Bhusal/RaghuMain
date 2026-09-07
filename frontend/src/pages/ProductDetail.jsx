import React, { useContext, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addToCart } from '../redux/cartSlice';
import { AuthContext } from '../context/AuthContext';
import '../styles/product.css';

const ProductDetail = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const dispatch = useDispatch();
  const noticeTimerRef = useRef(null);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await fetch(`/api/products/${id}`);
        const data = await res.json();
        setProduct(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (product) {
      const cartItem = {
        productId: product._id,
        name: product.name,
        price: product.price,
        mrp: product.mrp,
        imageUrl: product.imageUrl,
        qty: 1
      };
      dispatch(addToCart(cartItem));

      try {
        await fetch('/api/cart', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user.token}`
          },
          body: JSON.stringify({ productId: product._id, qty: 1 })
        });
      } catch (error) {
        console.error('Could not save cart item:', error);
      }
      setNotice(`${product.name} added to your cart successfully!`);

      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = window.setTimeout(() => {
        setNotice('');
      }, 3000);
    }
  };

  useEffect(() => {
    return () => window.clearTimeout(noticeTimerRef.current);
  }, []);

  if (loading) return <div style={{ textAlign: 'center', margin: '100px', color: '#14b8a6' }}>Loading Product...</div>;
  if (!product) return <div style={{ textAlign: 'center', margin: '100px', color: '#ef4444' }}>Product Not Found</div>;

  return (
    <div className="product-detail-wrapper" style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      
      {/* Breadcrumb Navigation */}
      <div style={{ color: '#a8b6c6', marginBottom: '20px', fontSize: '0.95rem' }}>
        <Link to="/" style={{ color: '#14b8a6' }}>Home</Link> / <Link to="/shop" style={{ color: '#14b8a6' }}>Shop</Link> / {product.category} / <span style={{ color: '#fff' }}>{product.name}</span>
      </div>

      <div className="product-detail">
        {/* Left Side: Image */}
        <div className="detail-image-container">
          <img src={product.imageUrl} alt={product.name} className="detail-image" />
        </div>

        {/* Right Side: Information Block */}
        <div className="detail-info">
          
          <h2 style={{ fontSize: '2.8rem', marginBottom: '10px' }}>{product.name}</h2>

          <p className="detail-price" style={{ fontSize: '2.5rem', margin: '15px 0' }}>
            {Number(product.mrp || product.price) > Number(product.price) && <span className="mrp-price">₹{Number(product.mrp).toFixed(2)}</span>}
            <strong>₹{Number(product.price).toFixed(2)}</strong>
          </p>

          {/* Description */}
          <div style={{ marginBottom: '25px' }}>
            <h4 style={{ color: '#fff', marginBottom: '10px' }}>Product Description</h4>
            <p style={{ color: '#a8b6c6', lineHeight: '1.8' }}>{product.description}</p>
          </div>

          {/* Cart & Stock Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <button onClick={handleAddToCart} className="btn" style={{ flexGrow: '1', padding: '18px', fontSize: '1.2rem' }}>
              Add to Shopping Cart
            </button>
          </div>

          {notice && (
            <div className="cart-notice" role="status" aria-live="polite">
              {notice}
            </div>
          )}
          
            <p style={{ marginTop: '20px', color: product.stock > 0 ? '#22c55e' : '#ef4444', fontWeight: '600' }}>
              {product.stock > 0 ? `● In Stock (${product.stock} units available)` : `● Temporarily Out of Stock`}
            </p>

        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
