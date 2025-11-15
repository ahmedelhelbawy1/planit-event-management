import React, { useEffect, useState } from 'react';
import { eventAPI } from '../services/api';
import './LoyaltyPartners.css';

const LoyaltyPartners = () => {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadPartners(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPartners = async (p = 1) => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');
      const resp = await eventAPI.getLoyaltyPartners(token, p, limit, false);
      // eventAPI may return either the inner data object or a wrapper { success, data }
      const data = resp && resp.data ? resp.data : (resp || {});
      setPartners(data.partners || []);
      setPage(data.meta?.page || p);
      setTotalPages(data.meta?.totalPages || 1);
    } catch (err) {
      console.error(err);
      setError('Failed to load partners');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loyalty-page"><h2>GUC Loyalty Partners</h2><p>Loading...</p></div>;
  if (error) return <div className="loyalty-page"><h2>GUC Loyalty Partners</h2><p className="error">{error}</p></div>;

  return (
    <div className="loyalty-page">
      <h2>GUC Loyalty Partners</h2>
      <p>List of participating vendors, discount rates, promo codes and terms.</p>

      {partners.length === 0 ? (
        <p>No partners available.</p>
      ) : (
        <div className="partners-table">
          <div className="row header">
            <div className="cell">Vendor</div>
            <div className="cell">Discount</div>
            <div className="cell">Promo Code</div>
            <div className="cell">Terms</div>
          </div>
          {partners.map(p => (
            <div className="row" key={p._id}>
              <div className="cell">{(p.vendor && (p.vendor.companyName || p.vendor.username)) || p.vendorName}</div>
              <div className="cell">{p.discountRate}%</div>
              <div className="cell">{p.promoCode || '—'}</div>
              <div className="cell">{p.terms ? <details><summary>View</summary><div className="terms">{p.terms}</div></details> : '—'}</div>
            </div>
          ))}
        </div>
      )}

      <div className="pagination-controls">
        <button onClick={() => loadPartners(page - 1)} disabled={page <= 1}>Prev</button>
        <span> Page {page} of {totalPages} </span>
        <button onClick={() => loadPartners(page + 1)} disabled={page >= totalPages}>Next</button>
      </div>
    </div>
  );
};

export default LoyaltyPartners;
