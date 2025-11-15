import React, { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import './VisitPage.css';

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

export default function VisitPage() {
  const query = useQuery();
  const token = query.get('token');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!token) {
      setError('Missing token in URL.');
      setLoading(false);
      return;
    }

    const fetchVerify = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/events/visit/verify?token=${encodeURIComponent(token)}`);
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(txt || 'Verification failed');
        }
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('visit verify error', err);
        setError(err.message || 'Verification failed');
      } finally {
        setLoading(false);
      }
    };

    fetchVerify();
  }, [token]);

  if (loading) return <div className="visit-page"><div className="loader">Checking token…</div></div>;

  return (
    <div className="visit-page">
      <div className="visit-card">
        {!token && <div className="visit-error">No token provided.</div>}
        {error && <div className="visit-error">{error}</div>}
        {data && (
          <div className="visit-success">
            <h2>{data.event?.name || data.event?.title || 'Event'}</h2>
            <p className="muted">Type: {data.eventType || 'Unknown'}</p>
            {data.remainingUses !== undefined && (
              <p>Remaining uses: {data.remainingUses}</p>
            )}
            <p className="visit-message">{data.message || 'Token is valid.'}</p>
            <div className="visit-actions">
              <Link to={data.event ? `/events/${data.event._id || ''}` : '/'} className="btn btn-primary">View Event</Link>
              <Link to="/" className="btn btn-secondary" style={{ marginLeft: 8 }}>Home</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
