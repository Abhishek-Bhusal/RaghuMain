import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/auth.css';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  useEffect(() => {
    const pendingEmail = sessionStorage.getItem('pendingPasswordResetEmail') || '';
    setEmail(pendingEmail);
  }, []);

  const readResponse = async (res) => {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return { message: text };
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!email) {
      setMessageType('error');
      setMessage('Please enter your email first.');
      return;
    }

    setRequestingOtp(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await readResponse(res);

      if (res.ok) {
        sessionStorage.setItem('pendingPasswordResetEmail', email);
        setMessageType('success');
        setMessage(data.message || 'Password reset OTP sent to your email.');
      } else {
        setMessageType('error');
        setMessage(data.message || 'Could not send password reset OTP.');
      }
    } catch (error) {
      console.error(error);
      setMessageType('error');
      setMessage('Something went wrong while sending the OTP.');
    } finally {
      setRequestingOtp(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!email || !otp || !newPassword || !confirmPassword) {
      setMessageType('error');
      setMessage('Please fill in all fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessageType('error');
      setMessage('Passwords do not match.');
      return;
    }

    setResettingPassword(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, newPassword })
      });
      const data = await readResponse(res);

      if (res.ok) {
        sessionStorage.removeItem('pendingPasswordResetEmail');
        setMessageType('success');
        setMessage(data.message || 'Password reset successfully. Redirecting to login...');
        setTimeout(() => navigate('/login'), 1200);
      } else {
        setMessageType('error');
        setMessage(data.message || 'Password reset failed.');
      }
    } catch (error) {
      console.error(error);
      setMessageType('error');
      setMessage('Something went wrong while resetting your password.');
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleResetPassword} className="auth-form">
        <h2>Forgot Password</h2>
        {message && <div className={`form-message ${messageType}`}>{message}</div>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="button" className="btn" onClick={handleRequestOtp} disabled={requestingOtp} style={{ background: '#3f3f46' }}>
          {requestingOtp ? 'Sending OTP...' : 'Send Reset OTP'}
        </button>
        <input
          type="text"
          placeholder="Enter OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="New Password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <button type="submit" className="btn" disabled={resettingPassword}>
          {resettingPassword ? 'Resetting...' : 'Reset Password'}
        </button>
        <p>
          Remembered it? <Link to="/login">Back to Login</Link>
        </p>
      </form>
    </div>
  );
};

export default ForgotPassword;
