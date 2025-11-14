import React, { useState } from 'react';
import { authAPI } from '../services/api';
import './SignupForm.css';

const SignupForm = () => {
  const [activeTab, setActiveTab] = useState('guc'); // 'guc' or 'vendor'
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    gucId: '',
    companyName: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({});
  const [lastSignedUpEmail, setLastSignedUpEmail] = useState('');
  const [resendStatus, setResendStatus] = useState({ sending: false, message: '', success: null });

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // Handle tab change
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setFormData({
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
      gucId: '',
      companyName: ''
    });
    setErrors({});
    setMessage({ type: '', text: '' });
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    // Username validation
    if (!formData.username) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters long';
    } else if (formData.username.length > 30) {
      newErrors.username = 'Username must not exceed 30 characters';
    }

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    } else if (activeTab === 'guc' && !formData.email.endsWith('@guc.edu.eg') && !formData.email.endsWith('@student.guc.edu.eg')) {
      newErrors.email = 'GUC users must use @guc.edu.eg or @student.guc.edu.eg email';
    } else if (activeTab === 'vendor' && (formData.email.endsWith('@guc.edu.eg') || formData.email.endsWith('@student.guc.edu.eg'))) {
      newErrors.email = 'Vendors cannot use GUC email';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // GUC-specific validations
    if (activeTab === 'guc') {
      if (!formData.firstName) {
        newErrors.firstName = 'First name is required';
      } else if (formData.firstName.length < 2) {
        newErrors.firstName = 'First name must be at least 2 characters long';
      }

      if (!formData.lastName) {
        newErrors.lastName = 'Last name is required';
      } else if (formData.lastName.length < 2) {
        newErrors.lastName = 'Last name must be at least 2 characters long';
      }

      if (!formData.gucId) {
        newErrors.gucId = 'GUC ID is required';
      } else if (formData.gucId.length < 3) {
        newErrors.gucId = 'GUC ID must be at least 3 characters long';
      }
    }

    // Vendor-specific validations
    if (activeTab === 'vendor') {
      if (!formData.companyName) {
        newErrors.companyName = 'Company name is required';
      } else if (formData.companyName.length < 2) {
        newErrors.companyName = 'Company name must be at least 2 characters long';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      let response;
      
      if (activeTab === 'guc') {
        response = await authAPI.signupGUCUser({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          gucId: formData.gucId
        });
      } else {
        response = await authAPI.signupVendor({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          companyName: formData.companyName
        });
      }

      setMessage({ 
        type: 'success', 
        text: response.data.message,
      });

      // remember the email used so user can resend verification if needed
      if (activeTab === 'guc') setLastSignedUpEmail(formData.email || '');

      // Reset form
      setFormData({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        firstName: '',
        lastName: '',
        gucId: '',
        companyName: ''
      });


    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed. Please try again.';
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

    const handleResendFromSignup = async () => {
      const email = lastSignedUpEmail;
      if (!email) return;
      setResendStatus({ sending: true, message: '', success: null });
      try {
        const resp = await authAPI.resendVerification(email);
        setResendStatus({ sending: false, message: resp.message || 'Verification email resent', success: true });
      } catch (err) {
        const msg = err?.message || (typeof err === 'string' ? err : 'Failed to resend verification');
        setResendStatus({ sending: false, message: msg, success: false });
      }
    };

  return (
    <div className="signup-container">
      <div className="signup-form">
        <h2>Create Account</h2>
        
        {/* Tab Navigation */}
        <div className="tab-navigation">
          <button 
            className={`tab-button ${activeTab === 'guc' ? 'active' : ''}`}
            onClick={() => handleTabChange('guc')}
          >
            GUC User
          </button>
          <button 
            className={`tab-button ${activeTab === 'vendor' ? 'active' : ''}`}
            onClick={() => handleTabChange('vendor')}
          >
            Vendor
          </button>
        </div>

        {/* Tab Content */}
        <div className="tab-content">
          {activeTab === 'guc' && (
            <div className="guc-signup">
              <p className="signup-info">
                Register as a GUC community member. Your role will be assigned by an administrator after review.
              </p>
            </div>
          )}
          
          {activeTab === 'vendor' && (
            <div className="vendor-signup">
              <p className="signup-info">
                Register as a vendor to provide services to the GUC community.
              </p>
            </div>
          )}
        </div>

        {/* Message Display */}
        {message.text && (
          <div className={`message ${message.type}`}>
            {message.text}

            {message.type === 'success' && activeTab === 'guc' && lastSignedUpEmail && (
              <div style={{ marginTop: 12 }}>
                <p style={{ margin: '8px 0', fontSize: 14 }}>Didn't receive the verification email?</p>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', maxWidth: 480 }}>
                  <button type="button" className="submit-button" onClick={handleResendFromSignup} disabled={resendStatus.sending}>
                    {resendStatus.sending ? 'Resending...' : 'Resend Verification Email'}
                  </button>
                  {resendStatus.message && (
                    <div style={{ marginLeft: 8 }} className={`message ${resendStatus.success ? 'success' : 'error'}`}>
                      {resendStatus.message}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Username */}
          <div className="form-group">
            <label htmlFor="username">Username *</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              className={errors.username ? 'error' : ''}
              placeholder="Enter your username"
              required
            />
            {errors.username && <span className="error-text">{errors.username}</span>}
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="email">Email *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={errors.email ? 'error' : ''}
              placeholder={activeTab === 'vendor' ? 'company@example.com' : 'name@student.guc.edu.eg'}
              required
            />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password">Password *</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className={errors.password ? 'error' : ''}
              placeholder="Enter your password"
              required
            />
            {errors.password && <span className="error-text">{errors.password}</span>}
          </div>

          {/* Confirm Password */}
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password *</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className={errors.confirmPassword ? 'error' : ''}
              placeholder="Confirm your password"
              required
            />
            {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
          </div>

          {/* GUC-specific fields */}
          {activeTab === 'guc' && (
            <>
              <div className="form-group">
                <label htmlFor="firstName">First Name *</label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className={errors.firstName ? 'error' : ''}
                  placeholder="Enter your first name"
                  required
                />
                {errors.firstName && <span className="error-text">{errors.firstName}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="lastName">Last Name *</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className={errors.lastName ? 'error' : ''}
                  placeholder="Enter your last name"
                  required
                />
                {errors.lastName && <span className="error-text">{errors.lastName}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="gucId">GUC ID *</label>
                <input
                  type="text"
                  id="gucId"
                  name="gucId"
                  value={formData.gucId}
                  onChange={handleInputChange}
                  className={errors.gucId ? 'error' : ''}
                  placeholder="Enter your GUC ID"
                  required
                />
                {errors.gucId && <span className="error-text">{errors.gucId}</span>}
              </div>
            </>
          )}

          {/* Vendor-specific fields */}
          {activeTab === 'vendor' && (
            <div className="form-group">
              <label htmlFor="companyName">Company Name *</label>
              <input
                type="text"
                id="companyName"
                name="companyName"
                value={formData.companyName}
                onChange={handleInputChange}
                className={errors.companyName ? 'error' : ''}
                placeholder="Enter your company name"
                required
              />
              {errors.companyName && <span className="error-text">{errors.companyName}</span>}
            </div>
          )}

          {/* Submit Button */}
          <button 
            type="submit" 
            className="submit-button"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        {/* Additional Info */}
        <div className="signup-footer">
          <p>
            Already have an account? <a href="/login">Sign in here</a>
          </p>
          {activeTab === 'guc' && (
            <p className="admin-note">
              <strong>Note:</strong> Your account will be reviewed by an administrator who will assign your appropriate role (Student, Staff, Teaching Assistant, or Professor).
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignupForm;