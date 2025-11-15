import React, { useEffect, useState } from 'react';
import { eventAPI } from '../services/api';
import './VendorLoyaltyApplications.css';

const VendorLoyaltyApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const resp = await eventAPI.getMyLoyaltyApplications(token);
      const data = resp && resp.data ? resp.data.applications || [] : [];
      setApplications(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vendor-loyalty-apps">
      <h2>My Loyalty Applications</h2>
      {loading ? <div>Loading...</div> : (
        error ? <div className="error">{error}</div> : (
          applications.length ? applications.map(a => (
            <div key={a._id} className="application-card">
              <div><strong>Status:</strong> {a.status}</div>
              <div><strong>Discount:</strong> {a.discountRate}%</div>
              <div><strong>Promo:</strong> {a.promoCode || '—'}</div>
              <div><strong>Terms:</strong> <small>{a.terms || '—'}</small></div>
              {a.status === 'rejected' && a.rejectionReason && <div className="rejected">Rejection reason: {a.rejectionReason}</div>}
            </div>
          )) : <div>No applications yet</div>
        )
      )}
    </div>
  );
};

export default VendorLoyaltyApplications;
