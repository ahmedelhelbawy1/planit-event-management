import React from 'react';
import './BoothDetailsModal.css';

// Booth locations
const BOOTH_LOCATIONS = {
  'north-1': 'North 1',
  'north-2': 'North 2',
  'north-3': 'North 3',
  'east-1': 'East 1',
  'east-2': 'East 2',
  'east-3': 'East 3',
  'south-1': 'South 1',
  'south-2': 'South 2',
  'south-3': 'South 3',
  'west-1': 'West 1',
  'west-2': 'West 2',
  'west-3': 'West 3'
};

const BoothDetailsModal = ({ booth, isOpen, onClose }) => {
  if (!isOpen || !booth) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const vendor = booth.vendor || {};
  const vendorName = vendor.companyName || 
                     `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 
                     'Vendor';
  const contactName = `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 'N/A';
  const email = vendor.email || 'N/A';

  const isActive = () => {
    const now = new Date();
    const start = new Date(booth.startDate);
    const end = new Date(booth.endDate);
    return now >= start && now <= end;
  };

  const getStatus = () => {
    const now = new Date();
    const start = new Date(booth.startDate);
    const end = new Date(booth.endDate);
    
    if (now < start) {
      return { text: 'Upcoming', color: '#ffc107' };
    } else if (now >= start && now <= end) {
      return { text: 'Active', color: '#28a745' };
    } else {
      return { text: 'Ended', color: '#6c757d' };
    }
  };

  const status = getStatus();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="booth-details-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-content">
            <h2>{BOOTH_LOCATIONS[booth.boothLocation] || booth.boothLocation}</h2>
            <span className="status-badge" style={{ backgroundColor: status.color }}>
              {status.text}
            </span>
          </div>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {/* Booth Information */}
          <div className="info-section">
            <h3>Booth Information</h3>
            <div className="info-grid">
              <div className="info-item">
                <strong>Location:</strong>
                <span>{BOOTH_LOCATIONS[booth.boothLocation]}</span>
              </div>
              <div className="info-item">
                <strong>Booth Size:</strong>
                <span>{booth.boothSize}</span>
              </div>
              <div className="info-item">
                <strong>Duration:</strong>
                <span>{booth.duration} week(s)</span>
              </div>
              <div className="info-item">
                <strong>Start Date:</strong>
                <span>{formatDate(booth.startDate)}</span>
              </div>
              <div className="info-item">
                <strong>End Date:</strong>
                <span>{formatDate(booth.endDate)}</span>
              </div>
            </div>
          </div>

          {/* Vendor Information */}
          <div className="vendor-section">
            <h3>Vendor Information</h3>
            <div className="vendor-card">
              <div className="vendor-header">
                <h4>{vendorName}</h4>
                <span className="booth-size-badge">{booth.boothSize}</span>
              </div>
              <div className="vendor-details">
                <p className="vendor-contact">
                  <strong>Contact:</strong> {contactName}
                </p>
                <p className="vendor-email">
                  <strong>Email:</strong> {email}
                </p>
                <div className="attendees-info">
                  <strong>Attendees:</strong> {booth.attendees?.length || 0} person(s)
                  {booth.attendees && booth.attendees.length > 0 && (
                    <div className="attendees-list">
                      {booth.attendees.map((attendee, index) => (
                        <div key={index} className="attendee-item">
                          <span className="attendee-number">{index + 1}</span>
                          <div className="attendee-info">
                            <strong>{attendee.name}</strong>
                            <span>{attendee.email}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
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

export default BoothDetailsModal;


