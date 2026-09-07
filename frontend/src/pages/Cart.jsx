import React, { useContext, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { removeFromCart, addToCart, replaceCart } from '../redux/cartSlice';
import { AuthContext } from '../context/AuthContext';
import '../styles/cart.css';

const Cart = () => {
  const cartItems = useSelector((state) => state.cart.cartItems);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  useEffect(() => {
    const loadCart = async () => {
      try {
        const res = await fetch('/api/cart', {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const savedItems = data.items || [];
          const localItems = JSON.parse(localStorage.getItem('cartItems') || '[]');

          if (savedItems.length === 0 && localItems.length > 0) {
            await Promise.all(localItems.map((item) => fetch('/api/cart', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${user.token}`
              },
              body: JSON.stringify({ productId: item.productId, qty: item.qty })
            })));
            dispatch(replaceCart(localItems));
          } else {
            dispatch(replaceCart(savedItems));
          }
        }
      } catch (error) {
        console.error('Could not load saved cart:', error);
      }
    };

    if (user) loadCart();
  }, [dispatch, user]);

  const handleRemove = async (id) => {
    dispatch(removeFromCart(id));
    try {
      await fetch(`/api/cart/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user.token}` }
      });
    } catch (error) {
      console.error('Could not remove saved cart item:', error);
    }
  };

  const handleUpdateQty = async (item, qty) => {
    if (qty > 0) {
      dispatch(addToCart({ ...item, qty }));
      try {
        await fetch('/api/cart', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user.token}`
          },
          body: JSON.stringify({ productId: item.productId, qty })
        });
      } catch (error) {
        console.error('Could not update saved cart item:', error);
      }
    } else {
      handleRemove(item.productId);
    }
  };

  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);

  return (
    <div className="cart-container">
      <h2>Shopping Cart</h2>
      {cartItems.length === 0 ? (
        <p>Your cart is empty. <Link to="/shop">Go Shopping</Link></p>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cartItems.map((item) => (
              <div key={item.productId} className="cart-item">
                <img src={item.imageUrl} alt={item.name} className="cart-item-image" />
                <div className="cart-item-details">
                  <h4>{item.name}</h4>
                  <p>
                    {Number(item.mrp || item.price) > Number(item.price) && <span className="mrp-price">₹{Number(item.mrp).toFixed(2)}</span>}
                    ₹{Number(item.price).toFixed(2)}
                  </p>
                  <div className="qty-controls">
                    <button onClick={() => handleUpdateQty(item, item.qty - 1)}>-</button>
                    <span>{item.qty}</span>
                    <button onClick={() => handleUpdateQty(item, item.qty + 1)}>+</button>
                  </div>
                  <button onClick={() => handleRemove(item.productId)} className="btn-remove">Remove</button>
                </div>
              </div>
            ))}
          </div>
          <div className="cart-summary">
            <h3>Total: ₹{totalPrice.toFixed(2)}</h3>
            <button onClick={() => navigate('/checkout')} className="btn btn-checkout">Proceed to Checkout</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
