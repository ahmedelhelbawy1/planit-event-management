import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import './EmailVerification.css';

const EmailVerification = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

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
                <button 
                  onClick={() => navigate('/login')}
                  className="action-btn primary"
                >
                  Go to Login
                </button>
                <button 
                  onClick={() => navigate('/')}
                  className="action-btn secondary"
                >
                  Go to Signup
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default EmailVerification;
