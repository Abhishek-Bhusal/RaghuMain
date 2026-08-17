import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const AdminOrders = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [activeStatus, setActiveStatus] = useState('All');

  useEffect(() => {
    const fetchOrders = async () => {
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    };
    fetchOrders();
  }, [user]);

  const statusTabs = ['All', 'Pending', 'Shipped', 'Delivered'];
  const filteredOrders =
    activeStatus === 'All' ? orders : orders.filter((order) => order.status === activeStatus);

  const updateStatus = async (id, status) => {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      setOrders((prev) => prev.map((order) => (order._id === id ? { ...order, status } : order)));
    }
  };

  return (
    <div style={containerStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <h2 style={{ color: '#14b8a6', margin: 0 }}>Manage Orders</h2>
        <div style={tabsWrapStyle}>
          {statusTabs.map((status) => {
            const count = status === 'All' ? orders.length : orders.filter((order) => order.status === status).length;
            const isActive = activeStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setActiveStatus(status)}
                style={{
                  ...tabButtonStyle,
                  background: isActive ? 'linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)' : 'rgba(6, 14, 24, 0.95)',
                  borderColor: isActive ? 'rgba(20,184,166,0.7)' : 'rgba(148,163,184,0.14)',
                  color: '#fff'
                }}
              >
                {status} <span style={tabCountStyle}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p style={{ color: '#a8b6c6', marginBottom: '18px' }}>
        Showing {filteredOrders.length} order{filteredOrders.length === 1 ? '' : 's'} in {activeStatus.toLowerCase()}.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={tableStyle}>
          <thead>
            <tr style={rowStyle}>
              <th style={thStyle}>ORDER ID</th>
              <th style={thStyle}>USER</th>
              <th style={thStyle}>TOTAL</th>
              <th style={thStyle}>DATE</th>
              <th style={thStyle}>STATUS</th>
              <th style={thStyle}>DETAILS</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map(order => (
              <React.Fragment key={order._id}>
                <tr style={rowStyle}>
                  <td style={tdStyle}>{order._id.substring(0, 8)}...</td>
                  <td style={tdStyle}>{order.userId?.name || 'Deleted User'}</td>
                  <td style={tdStyle}>₹{order.totalAmount.toFixed(2)}</td>
                  <td style={tdStyle}>{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td style={tdStyle}>
                    <select 
                      value={order.status} 
                      onChange={(e) => updateStatus(order._id, e.target.value)}
                      style={{ background: 'rgba(6, 14, 24, 0.95)', color: '#fff', padding: '6px', border: '1px solid rgba(148,163,184,0.14)', borderRadius: '12px', outline: 'none' }}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </td>
                  <td style={tdStyle}>
                    <button
                      type="button"
                      onClick={() => setExpandedOrderId(expandedOrderId === order._id ? null : order._id)}
                      style={{
                        background: 'linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)',
                        color: '#fff',
                        padding: '6px 12px',
                        borderRadius: '999px',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {expandedOrderId === order._id ? 'Hide' : 'View'}
                    </button>
                  </td>
                </tr>
                {expandedOrderId === order._id && (
                  <tr>
                    <td colSpan="6" style={{ padding: '0 15px 20px' }}>
                      <div style={detailsCardStyle}>
                        <div style={detailsGridStyle}>
                          <div>
                            <p style={detailsLabelStyle}>Customer</p>
                            <p style={detailsValueStyle}>{order.address?.fullName || order.userId?.name || 'N/A'}</p>
                            <p style={detailsSubtleStyle}>{order.userId?.email || 'No email available'}</p>
                          </div>
                          <div>
                            <p style={detailsLabelStyle}>Shipping Address</p>
                            <p style={detailsValueStyle}>
                              {order.address?.street || 'N/A'}
                              <br />
                              {order.address?.city || 'N/A'}, {order.address?.state || 'N/A'} - {order.address?.postalCode || 'N/A'}
                            </p>
                            <p style={detailsSubtleStyle}>
                              Phone: {order.address?.phone || 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p style={detailsLabelStyle}>Payment</p>
                            <p style={detailsValueStyle}>{order.paymentId || 'No payment ID'}</p>
                            <p style={detailsSubtleStyle}>Status: {order.status}</p>
                          </div>
                        </div>
                        <div style={{ marginTop: '18px' }}>
                          <p style={detailsLabelStyle}>Items</p>
                          <div style={{ display: 'grid', gap: '10px' }}>
                            {(order.items || []).map((item, index) => {
                              const productName = item.productId?.name || item.productId || 'Unknown Product';
                              return (
                                <div key={`${order._id}-${index}`} style={itemRowStyle}>
                                  <span>{productName}</span>
                                  <span>Qty: {item.qty}</span>
                                  <span>₹{Number(item.price).toFixed(2)}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan="6" style={{ padding: '24px 15px', color: '#a8b6c6' }}>
                  No orders found for this status.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const containerStyle = { maxWidth: '1200px', margin: '40px auto', padding: '30px', background: 'linear-gradient(180deg, rgba(14, 22, 36, 0.98), rgba(8, 14, 24, 0.98))', borderRadius: '24px', border: '1px solid rgba(148,163,184,0.12)', color: '#fafafa', boxShadow: '0 24px 70px rgba(2, 6, 23, 0.45)' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const rowStyle = { borderBottom: '1px solid rgba(255,255,255,0.1)' };
const thStyle = { padding: '15px', textAlign: 'left', color: '#a8b6c6', fontSize: '0.9rem' };
const tdStyle = { padding: '15px', textAlign: 'left' };
const detailsCardStyle = {
  background: 'rgba(6, 14, 24, 0.95)',
  border: '1px solid rgba(148,163,184,0.14)',
  borderRadius: '18px',
  padding: '18px',
  marginTop: '10px'
};
const detailsGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: '16px'
};
const detailsLabelStyle = { color: '#14b8a6', fontSize: '0.82rem', fontWeight: '700', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' };
const detailsValueStyle = { color: '#fff', lineHeight: '1.6', fontSize: '0.98rem' };
const detailsSubtleStyle = { color: '#a8b6c6', marginTop: '4px', fontSize: '0.9rem' };
const itemRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: '12px',
  padding: '10px 12px',
  borderRadius: '12px',
  background: 'rgba(255,255,255,0.03)',
  border: '1px solid rgba(148,163,184,0.1)',
  color: '#e2e8f0',
  flexWrap: 'wrap'
};
const tabsWrapStyle = {
  display: 'flex',
  gap: '10px',
  flexWrap: 'wrap'
};
const tabButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  padding: '10px 14px',
  borderRadius: '999px',
  border: '1px solid',
  cursor: 'pointer'
};
const tabCountStyle = {
  minWidth: '24px',
  padding: '2px 8px',
  borderRadius: '999px',
  background: 'rgba(255,255,255,0.12)',
  color: '#fff',
  fontSize: '0.85rem',
  textAlign: 'center'
};

export default AdminOrders;
