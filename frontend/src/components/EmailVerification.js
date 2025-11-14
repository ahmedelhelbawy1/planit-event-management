import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import './EmailVerification.css';

const EmailVerification = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [resendEmail, setResendEmail] = useState('');
  const [resendStatus, setResendStatus] = useState({ sending: false, message: '', success: null });

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        const response = await authAPI.verifyEmail(token);
        setMessage({
          type: 'success',
          text: response.message || 'Email verified successfully!'
        });
        
        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/login');
        }, 3000);
        
      } catch (error) {
        setMessage({
          type: 'error',
          text: error.message || 'Email verification failed'
        });
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      verifyEmail();
    } else {
      setMessage({
        type: 'error',
        text: 'Invalid verification link'
      });
      setLoading(false);
    }
  }, [token, navigate]);

  const handleResend = async (e) => {
    e.preventDefault();
    const emailToSend = resendEmail || '';
    if (!emailToSend || !/\S+@\S+/.test(emailToSend)) {
      setResendStatus({ sending: false, message: 'Please enter a valid email address', success: false });
      return;
    }
    setResendStatus({ sending: true, message: '', success: null });
    try {
      const resp = await authAPI.resendVerification(emailToSend);
      setResendStatus({ sending: false, message: resp.message || 'Verification email resent', success: true });
    } catch (err) {
      const msg = err?.message || (typeof err === 'string' ? err : 'Failed to resend');
      setResendStatus({ sending: false, message: msg, success: false });
    }
  };

  return (
    <div className="verification-container">
      <div className="verification-card">
        <div className="verification-icon">
          {loading ? (
            <div className="spinner"></div>
          ) : message.type === 'success' ? (
            <div className="success-icon">✓</div>
          ) : (
            <div className="error-icon">✗</div>
          )}
        </div>
        
        <h2>Email Verification</h2>
        
        {loading ? (
          <p>Verifying your email address...</p>
        ) : (
          <>
            <div className={`verification-message ${message.type}`}>
              {message.text}
            </div>
            
            {message.type === 'success' && (
              <div className="verification-details">
                <p>Your email has been successfully verified!</p>
                <p>Your account is now fully activated and ready to use.</p>
                <p>You can now log in to your account.</p>
                <p className="redirect-text">Redirecting to login page...</p>
              </div>
            )}
            
            {message.type === 'error' && (
              <div className="verification-actions">
                <div style={{ width: '100%', maxWidth: 420 }}>
                  <form onSubmit={handleResend} style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
                    <input
                      type="email"
                      placeholder="Enter your email to resend verification"
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #e1e5e9', flex: 1 }}
                    />
                    <button type="submit" className="action-btn primary" disabled={resendStatus.sending}>
                      {resendStatus.sending ? 'Sending...' : 'Resend'}
                    </button>
                  </form>
                  {resendStatus.message && (
                    <div style={{ marginTop: 12 }} className={`verification-message ${resendStatus.success ? 'success' : 'error'}`}>
                      {resendStatus.message}
                    </div>
                  )}
                  <div style={{ marginTop: 10, display: 'flex', gap: 8, justifyContent: 'center' }}>
                    <button onClick={() => navigate('/login')} className="action-btn secondary">Go to Login</button>
                    <button onClick={() => navigate('/')} className="action-btn secondary">Go to Signup</button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default EmailVerification;
