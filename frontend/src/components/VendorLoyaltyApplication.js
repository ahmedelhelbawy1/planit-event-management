import React, { useState } from 'react';
import { eventAPI } from '../services/api';
import './VendorLoyaltyApplication.css';

const VendorLoyaltyApplication = () => {
  const [discountRate, setDiscountRate] = useState(10);
  const [promoCode, setPromoCode] = useState('');
  const [terms, setTerms] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    if (!accepted) {
      setMessage({ type: 'error', text: 'You must accept the terms and conditions' });
      return;
    }
    if (discountRate < 0 || discountRate > 100) {
      setMessage({ type: 'error', text: 'Discount rate must be between 0 and 100' });
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const payload = { discountRate: Number(discountRate), promoCode, terms };
      const resp = await eventAPI.applyForLoyalty(payload, token);
      setMessage({ type: 'success', text: 'Application submitted and is pending approval.' });
    } catch (err) {
      console.error('Apply error', err);
      setMessage({ type: 'error', text: err.message || 'Failed to submit application' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vendor-loyalty-apply">
      <h2>Apply to GUC Loyalty Program</h2>
      <p>Submit your vendor discount proposal. Applications are reviewed by the Events Office.</p>

      {message.text && (
        <div className={`message ${message.type === 'error' ? 'error' : 'success'}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="loyalty-form">
        <div className="form-group">
          <label>Discount Rate (%)</label>
          <input type="number" min="0" max="100" value={discountRate} onChange={(e) => setDiscountRate(e.target.value)} required />
        </div>

        <div className="form-group">
          <label>Promo Code (optional)</label>
          <input type="text" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Terms and Conditions</label>
          <textarea value={terms} onChange={(e) => setTerms(e.target.value)} placeholder="Enter terms, restrictions, or notes" />
        </div>

        <div className="form-group checkbox">
          <label>
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} /> I accept the terms and conditions of this application
          </label>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Submitting…' : 'Submit Application'}</button>
        </div>
      </form>
      <div style={{ marginTop: 12 }}>
        <a href="/loyalty/my-applications">View my applications</a>
      </div>
    </div>
  );
};

export default VendorLoyaltyApplication;
