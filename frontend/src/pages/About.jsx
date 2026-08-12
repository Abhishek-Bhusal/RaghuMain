import React from 'react';

const About = () => {
  const containerStyle = {
    maxWidth: '900px',
    margin: '0 auto',
    padding: '40px',
    background: 'linear-gradient(180deg, rgba(14, 22, 36, 0.98), rgba(8, 14, 24, 0.98))',
    borderRadius: '24px',
    border: '1px solid rgba(148, 163, 184, 0.12)',
    boxShadow: '0 24px 70px rgba(2, 6, 23, 0.45)',
    textAlign: 'center'
  };

  const socialBtnStyle = {
    display: 'inline-block',
    margin: '10px',
    padding: '10px 20px',
    background: 'rgba(15, 23, 42, 0.8)',
    color: '#fff',
    borderRadius: '999px',
    textDecoration: 'none',
    transition: 'all 0.3s ease',
    border: '1px solid rgba(148, 163, 184, 0.16)'
  };

  return (
    <div style={containerStyle}>
      <img
        src="/dp.jpg"
        alt="@raghuveer dubey"
        style={{ width: '180px', height: '180px', borderRadius: '50%', objectFit: 'cover', border: '4px solid #14b8a6', marginBottom: '20px', boxShadow: '0 18px 40px rgba(20, 184, 166, 0.25)' }}
      />
      <h2 style={{ fontSize: '2.5rem', marginBottom: '10px', color: '#fff' }}>About Me</h2>
      <h3 style={{ fontSize: '1.5rem', color: '#14b8a6', marginBottom: '15px' }}>Raghuveer Dubey (@raghuveer)</h3>

      <p style={{ color: '#a8b6c6', fontSize: '1.2rem', lineHeight: '1.8', maxWidth: '600px', margin: '0 auto 30px auto' }}>
        <strong>Join the community and grow together!</strong> Welcome to my platform where we build, deploy, and scale highly engineered systems.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px', marginTop: '20px' }}>
        <a href="https://abc.com" target="_blank" rel="noreferrer" style={socialBtnStyle}>🌐 Website</a>
        <a href="https://youtube.com/@abc" target="_blank" rel="noreferrer" style={{ ...socialBtnStyle, background: 'rgba(239, 68, 68, 0.18)', borderColor: 'rgba(239, 68, 68, 0.35)', color: '#fecaca' }}>YouTube</a>
        <a href="https://instagram.com/abc" target="_blank" rel="noreferrer" style={{ ...socialBtnStyle, background: 'rgba(236, 72, 153, 0.18)', borderColor: 'rgba(236, 72, 153, 0.35)', color: '#f9a8d4' }}>Instagram</a>
        <a href="https://www.linkedin.com/in/abc" target="_blank" rel="noreferrer" style={{ ...socialBtnStyle, background: 'rgba(59, 130, 246, 0.18)', borderColor: 'rgba(59, 130, 246, 0.35)', color: '#bfdbfe' }}>LinkedIn</a>
        <a href="https://x.com/abc" target="_blank" rel="noreferrer" style={socialBtnStyle}>✖️ X (Twitter)</a>
        <a href="https://whatsapp.com/channel/abc" target="_blank" rel="noreferrer" style={{ ...socialBtnStyle, background: 'rgba(16, 185, 129, 0.18)', borderColor: 'rgba(16, 185, 129, 0.35)', color: '#a7f3d0' }}>WhatsApp</a>
        <a href="https://linktr.ee/abc" target="_blank" rel="noreferrer" style={socialBtnStyle}>🔗 Linktree</a>
      </div>
    </div>
  );
};

export default About;
