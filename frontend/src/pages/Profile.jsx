import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Profile = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    const fetchMyOrders = async () => {
      try {
        const res = await fetch('/api/orders/myorders', {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setOrders(Array.isArray(data) ? data : []);
        } else {
          // Token obsolete or 401: clear and bounce
          if (res.status === 401) {
             logout();
             navigate('/login');
          }
          setOrders([]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchMyOrders();
  }, [user, navigate, logout]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const containerStyle = { maxWidth: '1000px', margin: '40px auto', padding: '30px', background: 'linear-gradient(180deg, rgba(14, 22, 36, 0.98), rgba(8, 14, 24, 0.98))', borderRadius: '24px', border: '1px solid rgba(148, 163, 184, 0.12)', color: '#fafafa', boxShadow: '0 24px 70px rgba(2, 6, 23, 0.45)' };
  const badgeStyle = { background: 'rgba(20,184,166,0.12)', color: '#14b8a6', padding: '6px 12px', borderRadius: '999px', fontSize: '0.9rem', fontWeight: 'bold', display: 'inline-block', border: '1px solid rgba(20,184,166,0.2)' };

  if (!user) return null;

  return (
    <div style={containerStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid rgba(148,163,184,0.14)', paddingBottom: '30px', marginBottom: '30px', gap: '20px', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: '2.2rem', marginBottom: '10px' }}>My Profile</h2>
          <p style={{ color: '#a8b6c6', fontSize: '1.2rem', marginBottom: '5px' }}><strong>Name:</strong> {user.name}</p>
          <p style={{ color: '#a8b6c6', fontSize: '1.2rem', marginBottom: '15px' }}><strong>Email:</strong> {user.email}</p>
          <span style={badgeStyle}>Account Type: {user.role.toUpperCase()}</span>
        </div>
        <button onClick={handleLogout} className="btn" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', boxShadow: 'none' }}>Logout</button>
      </div>

      <h3 style={{ color: '#14b8a6', marginBottom: '20px', fontSize: '1.5rem' }}>Order History</h3>
      {loading ? (
        <p style={{ color: '#a8b6c6' }}>Fetching your orders...</p>
      ) : orders.length === 0 ? (
        <div style={{ background: 'rgba(6, 14, 24, 0.9)', padding: '30px', borderRadius: '18px', textAlign: 'center', border: '1px solid rgba(148, 163, 184, 0.12)' }}>
          <p style={{ color: '#a8b6c6', marginBottom: '15px' }}>You haven't placed any orders yet.</p>
          <Link to="/shop" className="btn">Start Shopping</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '20px' }}>
          {orders.map(order => (
            <div key={order._id} style={{ background: 'rgba(6, 14, 24, 0.9)', padding: '20px', borderRadius: '18px', border: '1px solid rgba(148, 163, 184, 0.12)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
              <div>
                <p style={{ color: '#a8b6c6', fontSize: '0.9rem', marginBottom: '5px' }}>Order ID: <span style={{ color: '#fff' }}>{order._id}</span></p>
                <p style={{ color: '#a8b6c6', fontSize: '0.9rem', marginBottom: '5px' }}>Placed On: <span style={{ color: '#fff' }}>{new Date(order.createdAt).toLocaleDateString()}</span></p>
                <p style={{ color: '#a8b6c6', fontSize: '0.9rem' }}>Total: <strong style={{ color: '#22c55e' }}>₹{order.totalAmount.toFixed(2)}</strong></p>
              </div>
              <div>
                <span style={{ 
                  background: order.status === 'Delivered' ? 'rgba(34,197,94,0.12)' : order.status === 'Shipped' ? 'rgba(20,184,166,0.12)' : 'rgba(251,191,36,0.12)', 
                  color: order.status === 'Delivered' ? '#22c55e' : order.status === 'Shipped' ? '#14b8a6' : '#f59e0b',
                  padding: '8px 16px', borderRadius: '999px', fontWeight: 'bold',
                  border: '1px solid rgba(148,163,184,0.12)'
                }}>
                  {order.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Profile;
