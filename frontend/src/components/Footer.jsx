import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer style={{
      background: 'rgba(6, 14, 24, 0.9)',
      borderTop: '1px solid rgba(148, 163, 184, 0.12)',
      padding: '40px 20px',
      marginTop: 'auto'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '20px'
      }}>
        <div>
          <h3 style={{ color: '#14b8a6', marginBottom: '10px' }}>WelthoPharma</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem' }}>Modern wellness commerce platform.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '20px' }}>
          <Link to="/about" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>About Us</Link>
          <Link to="/return" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Return Policy</Link>
          <Link to="/disclaimer" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Disclaimer</Link>
        </div>
        
        <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
          &copy; {new Date().getFullYear()} WelthoPharma. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
