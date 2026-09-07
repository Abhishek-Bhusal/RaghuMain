import React, { useCallback, useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const AdminCoupons = () => {
  const { user } = useContext(AuthContext);
  const [coupons, setCoupons] = useState([]);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');
  const [form, setForm] = useState({
    code: '', discountType: 'percentage', discountValue: '', minimumOrderAmount: '', maximumDiscountAmount: '', expiresAt: ''
  });

  const loadCoupons = useCallback(async () => {
    const res = await fetch('/api/coupons', { headers: { Authorization: `Bearer ${user.token}` } });
    const data = await res.json();
    if (res.ok) setCoupons(data);
  }, [user]);

  useEffect(() => { if (user) loadCoupons(); }, [user, loadCoupons]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    const res = await fetch('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({
        ...form,
        code: form.code.toUpperCase(),
        minimumOrderAmount: form.minimumOrderAmount || 0,
        maximumDiscountAmount: form.maximumDiscountAmount || undefined,
        expiresAt: new Date(form.expiresAt).toISOString()
      })
    });
    const data = await res.json();
    if (!res.ok) {
      setMessageType('error');
      setMessage(data.message || 'Could not create coupon.');
      return;
    }
    setMessageType('success');
    setMessage('Coupon created successfully.');
    setForm({ code: '', discountType: 'percentage', discountValue: '', minimumOrderAmount: '', maximumDiscountAmount: '', expiresAt: '' });
    loadCoupons();
  };

  const toggleCoupon = async (coupon) => {
    const res = await fetch(`/api/coupons/${coupon._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ isActive: !coupon.isActive })
    });
    if (res.ok) loadCoupons();
  };

  return (
    <div style={containerStyle}>
      <h2 style={{ color: '#14b8a6' }}>Manage Coupons</h2>
      <p style={{ color: '#a8b6c6' }}>Create temporary percentage or fixed discounts with an expiry time.</p>
      {message && <div className={`form-message ${messageType}`} style={{ marginBottom: '16px' }}>{message}</div>}
      <form onSubmit={handleSubmit} style={formStyle}>
        <input required placeholder="Coupon code (e.g. WELCOME10)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} style={inputStyle} />
        <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} style={inputStyle}>
          <option value="percentage">Percentage (%)</option>
          <option value="fixed">Fixed amount (₹)</option>
        </select>
        <input required type="number" min="0.01" step="0.01" placeholder="Discount value" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} style={inputStyle} />
        <input type="number" min="0" step="0.01" placeholder="Minimum order (optional)" value={form.minimumOrderAmount} onChange={(e) => setForm({ ...form, minimumOrderAmount: e.target.value })} style={inputStyle} />
        {form.discountType === 'percentage' && <input type="number" min="0.01" step="0.01" placeholder="Maximum discount (optional)" value={form.maximumDiscountAmount} onChange={(e) => setForm({ ...form, maximumDiscountAmount: e.target.value })} style={inputStyle} />}
        <label style={{ color: '#a8b6c6' }}>Expires at</label>
        <input required type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} style={inputStyle} />
        <button type="submit" className="btn">Create Coupon</button>
      </form>

      <div style={{ overflowX: 'auto', marginTop: '30px' }}>
        <table style={tableStyle}>
          <thead><tr><th style={thStyle}>CODE</th><th style={thStyle}>DISCOUNT</th><th style={thStyle}>EXPIRES</th><th style={thStyle}>STATUS</th><th style={thStyle}>ACTION</th></tr></thead>
          <tbody>
            {coupons.map((coupon) => (
              <tr key={coupon._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <td style={tdStyle}><strong>{coupon.code}</strong></td>
                <td style={tdStyle}>{coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : `₹${coupon.discountValue}`}</td>
                <td style={tdStyle}>{new Date(coupon.expiresAt).toLocaleString()}</td>
                <td style={tdStyle}>{coupon.isActive && new Date(coupon.expiresAt) > new Date() ? 'Active' : 'Inactive'}</td>
                <td style={tdStyle}><button className="btn" onClick={() => toggleCoupon(coupon)} style={{ background: '#3f3f46' }}>{coupon.isActive ? 'Disable' : 'Enable'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const containerStyle = { maxWidth: '1200px', margin: '40px auto', padding: '30px', background: 'linear-gradient(180deg, rgba(14, 22, 36, 0.98), rgba(8, 14, 24, 0.98))', borderRadius: '24px', border: '1px solid rgba(148,163,184,0.12)', color: '#fafafa', boxShadow: '0 24px 70px rgba(2, 6, 23, 0.45)' };
const formStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px', alignItems: 'center', marginTop: '22px' };
const inputStyle = { padding: '12px', background: 'rgba(6, 14, 24, 0.92)', border: '1px solid rgba(148,163,184,0.14)', borderRadius: '14px', color: '#fff', fontSize: '15px', outline: 'none' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const thStyle = { padding: '15px', textAlign: 'left', color: '#a8b6c6', fontSize: '0.9rem' };
const tdStyle = { padding: '15px', textAlign: 'left' };

export default AdminCoupons;
