import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';

const EditProduct = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({ name: '', description: '', mrp: '', price: '', category: '', stock: '' });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');

  useEffect(() => {
    const fetchProduct = async () => {
      const res = await fetch(`/api/products/${id}`);
      const data = await res.json();
      setFormData({ name: data.name, description: data.description, mrp: data.mrp || data.price, price: data.price, category: data.category, stock: data.stock });
    };
    fetchProduct();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    if (!formData.name || !formData.description || !formData.mrp || !formData.price || !formData.category || !formData.stock) {
      setMessageType('error');
      setMessage('Please fill in all required product details.');
      return;
    }

    setLoading(true);
    const data = new FormData();
    data.append('name', formData.name);
    data.append('description', formData.description);
    data.append('mrp', formData.mrp);
    data.append('price', formData.price);
    data.append('category', formData.category);
    data.append('stock', formData.stock);
    if (image) data.append('image', image);

    const res = await fetch(`/api/products/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${user.token}` },
      body: data
    });
    setLoading(false);
    if (res.ok) {
      setMessageType('success');
      setMessage('Product updated successfully.');
      setTimeout(() => navigate('/admin/products'), 1200);
    } else {
      setMessageType('error');
      setMessage('Failed to update product.');
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '40px auto', background: 'linear-gradient(180deg, rgba(14, 22, 36, 0.98), rgba(8, 14, 24, 0.98))', padding: '40px', borderRadius: '24px', border: '1px solid rgba(148,163,184,0.12)', boxShadow: '0 24px 70px rgba(2, 6, 23, 0.45)' }}>
      <h2 style={{ color: '#14b8a6', marginBottom: '20px' }}>Edit Product</h2>
      {message && <div className={`form-message ${messageType}`} style={{ marginBottom: '16px' }}>{message}</div>}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <input type="text" placeholder="Product Name" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} style={inputStyle} />
        <textarea placeholder="Description" required rows="4" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} style={inputStyle} />
        <input type="number" min="0.01" step="0.01" placeholder="MRP (original price)" required value={formData.mrp} onChange={(e) => setFormData({...formData, mrp: e.target.value})} style={inputStyle} />
        <input type="number" min="0.01" step="0.01" placeholder="Selling Price" required value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} style={inputStyle} />
        <input type="text" placeholder="Category" required value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} style={inputStyle} />
        <input type="number" placeholder="Stock" required value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})} style={inputStyle} />
        <div style={{ padding: '15px', border: '1px dashed rgba(20,184,166,0.7)', borderRadius: '16px' }}>
          <label style={{ display: 'block', marginBottom: '10px', color: '#a8b6c6' }}>Replace Image (Optional)</label>
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} style={{ color: '#fff' }} />
        </div>
        <button type="submit" disabled={loading} className="btn" style={{ marginTop: '10px' }}>
          {loading ? 'Updating...' : 'Update Product'}
        </button>
      </form>
    </div>
  );
};

const inputStyle = { padding: '12px', background: 'rgba(6, 14, 24, 0.92)', border: '1px solid rgba(148,163,184,0.14)', borderRadius: '14px', color: '#fff', fontSize: '15px', outline: 'none' };
export default EditProduct;
