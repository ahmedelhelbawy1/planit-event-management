import React, { useState, useEffect } from 'react';
import { loyaltyProgramAPI } from '../services/api';
import './LoyaltyPartners.css';

const LoyaltyPartners = ({ user }) => {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadPartners();
  }, []);

  const loadPartners = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await loyaltyProgramAPI.getLoyaltyPartners(token);
      setPartners(response.data.partners);
    } catch (error) {
      console.error('Error loading partners:', error);
      showMessage('error', 'Failed to load loyalty partners');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const filteredPartners = partners.filter(partner =>
    partner.vendor?.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    partner.promoCode?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const copyPromoCode = (code) => {
    navigator.clipboard.writeText(code);
    showMessage('success', `Promo code "${code}" copied to clipboard!`);
  };

  if (loading) {
    return (
      <div className="loyalty-partners">
        <div className="loading">Loading loyalty partners...</div>
      </div>
    );
  }

  return (
    <div className="loyalty-partners">
      <div className="partners-header">
        <div>
          <h1>🎁 GUC Loyalty Program</h1>
          <p>Exclusive discounts from our partner vendors</p>
        </div>
      </div>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="partners-filters">
        <input
          type="text"
          placeholder="Search by vendor name or promo code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        <div className="partners-count">
          {filteredPartners.length} {filteredPartners.length === 1 ? 'Partner' : 'Partners'} Available
        </div>
      </div>

      {filteredPartners.length === 0 ? (
        <div className="no-partners">
          <div className="no-partners-icon">🏪</div>
          <h3>No Partners Found</h3>
          <p>
            {searchTerm 
              ? 'Try adjusting your search terms'
              : 'No vendors have joined the loyalty program yet'}
          </p>
        </div>
      ) : (
        <div className="partners-grid">
          {filteredPartners.map((partner) => (
            <div key={partner._id} className="partner-card">
              <div className="partner-header">
                <div className="partner-logo">
                  {partner.vendor?.companyName?.charAt(0) || '?'}
                </div>
                <div className="partner-info">
                  <h3>{partner.vendor?.companyName || 'Unknown Vendor'}</h3>
                  <div className="discount-badge">
                    {partner.discountRate}% OFF
                  </div>
                </div>
              </div>

              <div className="partner-body">
                <div className="promo-section">
                  <label>Promo Code</label>
                  <div className="promo-code-container">
                    <span className="promo-code">{partner.promoCode}</span>
                    <button 
                      className="copy-btn"
                      onClick={() => copyPromoCode(partner.promoCode)}
                      title="Copy to clipboard"
                    >
                      📋
                    </button>
                  </div>
                </div>

                <div className="terms-section">
                  <label>Terms & Conditions</label>
                  <div className="terms-content">
                    {partner.termsAndConditions}
                  </div>
                </div>

                <div className="partner-contact">
                  <small>Contact: {partner.vendor?.email}</small>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LoyaltyPartners;

