import React from 'react';
import './BazaarDetailsModal.css';

const BazaarDetailsModal = ({ bazaar, isOpen, onClose }) => {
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
                      <div className="vendor-header">
                        <h4>{vendorName}</h4>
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
        </div>

        <div className="modal-footer">
          <button className="close-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default BazaarDetailsModal;

