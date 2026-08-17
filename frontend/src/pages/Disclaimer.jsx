import React from 'react';

const textualStyle = {
  maxWidth: '900px',
  margin: '0 auto',
  padding: '40px',
  background: 'linear-gradient(180deg, rgba(14, 22, 36, 0.98), rgba(8, 14, 24, 0.98))',
  borderRadius: '24px',
  border: '1px solid rgba(148, 163, 184, 0.12)',
  lineHeight: '1.8',
  color: '#a8b6c6',
  boxShadow: '0 24px 70px rgba(2, 6, 23, 0.45)'
};

const Disclaimer = () => {
  return (
    <div style={textualStyle}>
      <h2 style={{ color: '#fff', marginBottom: '20px', borderBottom: '1px solid rgba(148,163,184,0.14)', paddingBottom: '15px' }}>
        Legal & Site Disclaimer
      </h2>
      
      <p style={{ marginBottom: '20px' }}>
     
      </p>

      <h4 style={{ color: '#14b8a6', marginTop: '25px', marginBottom: '10px' }}>1. Accuracy of Materials</h4>
      <p style={{ marginBottom: '15px' }}>
       
      </p>

      <h4 style={{ color: '#14b8a6', marginTop: '25px', marginBottom: '10px' }}>2. Payment Processing Restrictions</h4>
      <p style={{ marginBottom: '15px' }}>
       
      </p>

      <h4 style={{ color: '#14b8a6', marginTop: '25px', marginBottom: '10px' }}>3. External Binding Links</h4>
      <p style={{ marginBottom: '15px' }}>
       
      </p>

      <p style={{ marginTop: '30px', fontStyle: 'italic', fontSize: '0.9rem' }}>
       
      </p>
    </div>
  );
};

export default Disclaimer;
