import React, { useState } from 'react';
import './BazaarDetailsModal.css';
import RatingSection from './ratings/RatingSection';

const BazaarDetailsModal = ({ bazaar, isOpen, onClose }) => {
  const [generating, setGenerating] = useState(false);
  const [qrUrl, setQrUrl] = useState(null);
  const [qrError, setQrError] = useState('');
  const [maxUses, setMaxUses] = useState(1);
  const [expiresAt, setExpiresAt] = useState('');

  if (!isOpen || !bazaar) return null;

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEventStatus = () => {
    const now = new Date();
    const startDate = new Date(bazaar.startDateTime);
    const endDate = new Date(bazaar.endDateTime);
    const regDeadline = new Date(bazaar.registrationDeadline);

    if (now < regDeadline) {
      return { status: 'registration-open', text: 'Registration Open', color: '#28a745' };
    } else if (now >= startDate && now <= endDate) {
      return { status: 'ongoing', text: 'Ongoing', color: '#007bff' };
    } else if (now > endDate) {
      return { status: 'ended', text: 'Ended', color: '#6c757d' };
    } else {
      return { status: 'registration-closed', text: 'Registration Closed', color: '#dc3545' };
    }
  };

  const status = getEventStatus();
  const hasVendors = bazaar.vendorApplications && bazaar.vendorApplications.length > 0;

  const generateQr = async () => {
    setQrError('');
    setGenerating(true);
    setQrUrl(null);
    try {
      const token = localStorage.getItem('token');
      const body = { maxUses: Number(maxUses) || 1 };
      if (expiresAt) body.expiresAt = expiresAt;
      const resp = await fetch(`http://localhost:4000/api/events/bazaars/${bazaar._id}/qrcode`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(txt || 'Failed to generate QR');
      }
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      setQrUrl(objUrl);
    } catch (err) {
      console.error('QR generation error', err);
      setQrError(err.message || 'Failed to generate QR');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="bazaar-details-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-content">
            <h2>{bazaar.name}</h2>
            <span className="status-badge" style={{ backgroundColor: status.color }}>
              {status.text}
            </span>
          </div>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {/* Bazaar Information */}
          <div className="info-section">
            <h3>Event Information</h3>
            <div className="info-grid">
              <div className="info-item">
                <strong>Location:</strong>
                <span>{bazaar.location}</span>
              </div>
              <div className="info-item">
                <strong>Start Date & Time:</strong>
                <span>{formatDateTime(bazaar.startDateTime)}</span>
              </div>
              <div className="info-item">
                <strong>End Date & Time:</strong>
                <span>{formatDateTime(bazaar.endDateTime)}</span>
              </div>
              <div className="info-item">
                <strong>Registration Deadline:</strong>
                <span>{formatDateTime(bazaar.registrationDeadline)}</span>
              </div>
            </div>
            <div className="description">
              <strong>Description:</strong>
              <p>{bazaar.shortDescription}</p>
            </div>
          </div>

          {/* Vendors Section */}
          <div className="vendors-section">
            <h3>
              Participating Vendors 
              {hasVendors && <span className="vendor-count">({bazaar.vendorApplications.length})</span>}
            </h3>
            {hasVendors ? (
              <div className="vendors-grid">
                {bazaar.vendorApplications.map((application, index) => {
                  const vendor = application.vendor || {};
                  const vendorName = vendor.companyName || 
                                     `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 
                                     'Vendor';
                  const contactName = `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 'N/A';
                  const email = vendor.email || 'N/A';
                  
                  return (
                    <div key={application._id || index} className="vendor-card">
                      <div className="vendor-header" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {vendor.logoUrl && (
                          <img src={(vendor.logoUrl && vendor.logoUrl.startsWith('/')) ? `http://localhost:4000${vendor.logoUrl}` : vendor.logoUrl} alt="Vendor Logo" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <h4 style={{ margin: 0 }}>{vendorName}</h4>
                        </div>
                        <span className="booth-badge">{application.boothSize || 'N/A'}</span>
                      </div>
                      <div className="vendor-details">
                        <p className="vendor-contact">
                          <strong>Contact:</strong> {contactName}
                        </p>
                        <p className="vendor-email">
                          <strong>Email:</strong> {email}
                        </p>
                        <div className="attendees-info">
                          <strong>Attendees:</strong> {application.attendees?.length || 0} person(s)
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="no-vendors">
                <p>No vendors confirmed for this bazaar yet.</p>
              </div>
            )}
          </div>

          {/* Ratings and Reviews Section */}
          <RatingSection eventType="Bazaar" eventId={bazaar._id} />
        </div>

        <div className="modal-footer">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {/* Only show QR generation to Events Office / Admin */}
            {(() => {
              try {
                const rawUser = localStorage.getItem('user');
                const user = rawUser ? JSON.parse(rawUser) : null;
                if (user && (user.userType === 'EventsOffice' || user.userType === 'Admin')) {
                  return (
                    <>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 13, color: '#333' }}>Max Uses</label>
                          <input type="number" min="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} style={{ width: 80, padding: '6px 8px', borderRadius: 6, border: '1px solid #ddd' }} />
                        </div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 13, color: '#333' }}>Expires</label>
                          <input type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid #ddd' }} />
                        </div>
                        <button className="btn" onClick={generateQr} disabled={generating} title="Generate QR for external visitors">
                          {generating ? 'Generating…' : 'Generate QR'}
                        </button>
                      </div>
                    </>
                  );
                }
              } catch (e) {
                return null;
              }
              return null;
            })()}

            <button className="close-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        {qrError && <div style={{ padding: '12px', color: '#c62828' }}>{qrError}</div>}
        {qrUrl && (
          <div className="qr-preview">
            <h4>QR Code (scan to visit)</h4>
            <img src={qrUrl} alt="Event QR" style={{ width: 220, height: 220, objectFit: 'contain', background: '#fff', padding: 8, borderRadius: 8 }} />
            <div style={{ marginTop: 8 }}>
              <a href={qrUrl} download={`${bazaar.name || 'bazaar'}-qrcode.png`} className="btn btn-secondary">Download PNG</a>
              <button onClick={() => { URL.revokeObjectURL(qrUrl); setQrUrl(null); }} className="btn btn-link" style={{ marginLeft: 8 }}>Close QR</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BazaarDetailsModal;

