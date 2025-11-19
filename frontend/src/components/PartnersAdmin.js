import React, { useEffect, useState } from 'react';
import { eventAPI } from '../services/api';
import './PartnersAdmin.css';

const PartnersAdmin = () => {
  const [pending, setPending] = useState([]);
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      // load pending applications
      const respPending = await eventAPI.getLoyaltyApplications('pending', token);
      const pendingApps = respPending && respPending.data ? respPending.data.applications || [] : [];

      // load accepted partners
      const respPartners = await eventAPI.getLoyaltyPartners(token, 1, 100, true);
      const partnersData = respPartners && respPartners.data ? respPartners.data.partners || [] : [];

      setPending(pendingApps);
      setPartners(partnersData.filter(p => p.status === 'accepted'));
    } catch (err) {
      console.error(err);
      setError('Failed to load applications or partners');
    } finally {
      setLoading(false);
    }
  };

  const acceptApp = async (id) => {
    if (!window.confirm('Accept this application and create partner?')) return;
    try {
      const token = localStorage.getItem('token');
      await eventAPI.acceptLoyaltyApplication(id, token);
      load();
    } catch (err) {
      console.error(err);
      setError('Failed to accept application');
    }
  };

  const rejectApp = async (id) => {
    const reason = prompt('Enter rejection reason (optional)');
    try {
      const token = localStorage.getItem('token');
      await eventAPI.rejectLoyaltyApplication(id, reason || '', token);
      load();
    } catch (err) {
      console.error(err);
      setError('Failed to reject application');
    }
  };

  return (
    <div className="partners-admin">
      <h2>GUC Loyalty — Management</h2>
      <p className="muted">Review vendor applications for the GUC loyalty program.</p>

      {error && <div className="error">{error}</div>}

      <div className="applications-section">
        <h3>Pending Applications</h3>
        {loading ? <div>Loading...</div> : (
          pending.length ? pending.map(a => (
            <div key={a._id} className="application-card">
              <div><strong>{a.vendorName}</strong> — {a.discountRate}%</div>
              <div>Promo: {a.promoCode || '—'}</div>
              <div>Terms: <small>{a.terms || '—'}</small></div>
              <div style={{ marginTop: 8 }}>
                <button className="btn" onClick={() => acceptApp(a._id)}>Accept</button>
                <button className="btn danger" style={{ marginLeft: 8 }} onClick={() => rejectApp(a._id)}>Reject</button>
              </div>
            </div>
          )) : <div>No pending applications</div>
        )}
      </div>

      <div className="partners-list">
        <h3>Approved Partners</h3>
        {partners.length ? (
          <div className="table header">
            <div className="cell">Vendor</div>
            <div className="cell">Discount</div>
            <div className="cell">Promo</div>
            <div className="cell">Active</div>
          </div>
        ) : <div>No partners yet</div>}

        {partners.map(p => (
          <div className="table row" key={p._id}>
            <div className="cell">{p.vendorName || (p.vendor && (p.vendor.companyName || p.vendor.username)) || '—'}</div>
            <div className="cell">{p.discountRate}%</div>
            <div className="cell">{p.promoCode || '—'}</div>
            <div className="cell">{p.isActive ? 'Yes' : 'No'}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PartnersAdmin;
