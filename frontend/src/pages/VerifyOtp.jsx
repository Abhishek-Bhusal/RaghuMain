import React, { useContext, useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles/auth.css';

const VerifyOtp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const { login } = useContext(AuthContext);

  useEffect(() => {
    const pendingEmail = location.state?.email || sessionStorage.getItem('pendingVerificationEmail') || '';
    setEmail(pendingEmail);
  }, [location.state]);

  const readResponse = async (res) => {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return { message: text };
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!email || !otp) {
      setMessageType('error');
      setMessage('Please enter your email and OTP.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });
      const data = await readResponse(res);

      if (res.ok) {
        login(data);
        sessionStorage.removeItem('pendingVerificationEmail');
        setMessageType('success');
        setMessage('Email verified successfully. Redirecting...');
        setTimeout(() => navigate('/'), 1000);
      } else {
        setMessageType('error');
        setMessage(data.message || 'OTP verification failed');
      }
    } catch (error) {
      console.error(error);
      setMessageType('error');
      setMessage('Something went wrong while verifying the OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setMessage('');

    if (!email) {
      setMessageType('error');
      setMessage('Please enter your email first.');
      return;
    }

    setResending(true);
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await readResponse(res);

      if (res.ok) {
        sessionStorage.setItem('pendingVerificationEmail', email);
        setMessageType('success');
        setMessage(data.message || 'A new OTP has been sent.');
      } else {
        setMessageType('error');
        setMessage(data.message || 'Could not resend OTP.');
      }
    } catch (error) {
      console.error(error);
      setMessageType('error');
      setMessage('Something went wrong while resending the OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleVerify} className="auth-form">
        <h2>Verify OTP</h2>
        {message && <div className={`form-message ${messageType}`}>{message}</div>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Enter OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          required
        />
        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Verifying...' : 'Verify OTP'}
        </button>
        <button type="button" className="btn" onClick={handleResend} disabled={resending} style={{ background: '#3f3f46' }}>
          {resending ? 'Sending...' : 'Resend OTP'}
        </button>
        <p>Already verified? <Link to="/login">Login</Link></p>
      </form>
    </div>
  );
};

export default VerifyOtp;
